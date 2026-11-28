-- One ₹99 payment unlocks every premium mock test in a BSEB Class XII subject bundle.
-- Bundle ownership is stored on the paid order by exam_category, so future tests
-- added to the same subject are automatically covered without another purchase.

ALTER TABLE public.payment_orders
  ADD COLUMN IF NOT EXISTS bundle_exam_category text;

COMMENT ON COLUMN public.payment_orders.bundle_exam_category IS
  'Non-null for a subject-level mock-test bundle purchase. A paid order unlocks all published and future paid tests with the matching exam_category.';

-- Keep the existing per-test pending-order guard for legacy/non-bundle tests,
-- and add a separate pending-order guard for subject bundles.
DROP INDEX IF EXISTS public.payment_orders_one_pending_per_student_test;

CREATE UNIQUE INDEX payment_orders_one_pending_per_student_test
  ON public.payment_orders (student_id, mock_test_id)
  WHERE status = 'pending'
    AND bundle_exam_category IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS payment_orders_one_pending_per_student_bundle
  ON public.payment_orders (student_id, bundle_exam_category)
  WHERE status = 'pending'
    AND bundle_exam_category IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_payment_orders_active_mock_test_bundles
  ON public.payment_orders (student_id, bundle_exam_category)
  WHERE status = 'paid'
    AND razorpay_payment_id IS NOT NULL
    AND bundle_exam_category IS NOT NULL;

-- For a bundle order, the same verified payment order itself is the entitlement.
-- Do not create a separate purchase row for only the anchor test: bundle access is
-- evaluated against bundle_exam_category by start_mock_test().
CREATE OR REPLACE FUNCTION public.activate_mock_test_purchase(
  p_payment_order_id uuid,
  p_razorpay_payment_id text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
    v_order public.payment_orders%ROWTYPE;
    v_purchase public.mock_test_purchases%ROWTYPE;
    v_previous_order_status text;
BEGIN
    IF p_payment_order_id IS NULL
       OR p_razorpay_payment_id IS NULL
       OR btrim(p_razorpay_payment_id) = '' THEN
        RAISE EXCEPTION 'Invalid payment details.';
    END IF;

    SELECT *
    INTO v_order
    FROM public.payment_orders
    WHERE id = p_payment_order_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Payment order not found.';
    END IF;

    IF v_order.status = 'refunded' THEN
        RAISE EXCEPTION 'This payment order has been refunded.';
    END IF;

    IF v_order.razorpay_payment_id IS NOT NULL
       AND v_order.razorpay_payment_id <> p_razorpay_payment_id THEN
        RAISE EXCEPTION 'Payment ID does not match the existing record.';
    END IF;

    IF v_order.bundle_exam_category IS NOT NULL THEN
        -- ₹99 is the server-defined BSEB Class XII subject-bundle amount.
        IF v_order.amount_paise <> 9900 OR v_order.currency <> 'INR' THEN
            RAISE EXCEPTION 'The subject bundle payment amount is invalid.';
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.mock_tests t
            WHERE t.id = v_order.mock_test_id
              AND t.exam_category = v_order.bundle_exam_category
              AND t.access_type = 'paid'
        ) THEN
            RAISE EXCEPTION 'The subject bundle anchor test is invalid.';
        END IF;

        UPDATE public.payment_orders
        SET status = 'paid',
            razorpay_payment_id = p_razorpay_payment_id,
            paid_at = COALESCE(paid_at, NOW())
        WHERE id = p_payment_order_id;

        RETURN jsonb_build_object(
            'success', true,
            'message', 'Subject bundle payment confirmed. All current and future premium tests in this subject are unlocked.',
            'already_activated', v_order.status = 'paid',
            'bundle_exam_category', v_order.bundle_exam_category
        );
    END IF;

    -- Preserve the original single-test purchase activation behaviour.
    UPDATE public.payment_orders
    SET status = 'paid',
        razorpay_payment_id = p_razorpay_payment_id,
        paid_at = COALESCE(paid_at, NOW())
    WHERE id = p_payment_order_id;

    SELECT *
    INTO v_purchase
    FROM public.mock_test_purchases
    WHERE student_id = v_order.student_id
      AND mock_test_id = v_order.mock_test_id
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
        IF v_purchase.payment_order_id = p_payment_order_id THEN
            RETURN jsonb_build_object(
                'success', true,
                'message', 'Purchase already activated.',
                'already_activated', true
            );
        END IF;

        SELECT status
        INTO v_previous_order_status
        FROM public.payment_orders
        WHERE id = v_purchase.payment_order_id;

        IF v_previous_order_status IS DISTINCT FROM 'refunded' THEN
            RETURN jsonb_build_object(
                'success', true,
                'message', 'Payment recorded. Student already owns this test.',
                'already_owned', true,
                'requires_review', true
            );
        END IF;

        -- Preserve the refunded payment order as history, but point the
        -- entitlement row at the newly verified purchase.
        UPDATE public.mock_test_purchases
        SET payment_order_id = p_payment_order_id,
            purchased_at = NOW()
        WHERE id = v_purchase.id;

        RETURN jsonb_build_object(
            'success', true,
            'message', 'New payment confirmed and test access reactivated.',
            'already_activated', false,
            'repurchased', true
        );
    END IF;

    INSERT INTO public.mock_test_purchases (
        student_id,
        mock_test_id,
        payment_order_id
    )
    VALUES (
        v_order.student_id,
        v_order.mock_test_id,
        p_payment_order_id
    )
    ON CONFLICT DO NOTHING;

    SELECT *
    INTO v_purchase
    FROM public.mock_test_purchases
    WHERE payment_order_id = p_payment_order_id;

    IF FOUND THEN
        RETURN jsonb_build_object(
            'success', true,
            'message', 'Payment confirmed and test access activated.',
            'already_activated', false
        );
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'message', 'Payment recorded, but purchase activation needs review.',
        'requires_review', true
    );
END;
$function$;

-- Grant a paid bundle access to any published premium test with the same
-- exam_category. This includes tests uploaded after the student's payment.
CREATE OR REPLACE FUNCTION public.start_mock_test(p_mock_test_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
DECLARE
    v_student_id uuid;
    v_test public.mock_tests%ROWTYPE;
    v_attempt public.mock_test_attempts%ROWTYPE;
    v_total_marks numeric(8,2);
    v_questions jsonb;
    v_saved_answers jsonb;
    v_has_purchase boolean := false;
    v_resumed boolean := false;
BEGIN
    v_student_id := auth.uid();

    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Please log in to start the test.';
    END IF;

    SELECT *
    INTO v_test
    FROM public.mock_tests
    WHERE id = p_mock_test_id
      AND status = 'published';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'This test is unavailable.';
    END IF;

    IF v_test.duration_minutes IS NULL OR v_test.duration_minutes <= 0 THEN
        RAISE EXCEPTION 'The test duration is not configured correctly.';
    END IF;

    IF v_test.access_type = 'paid' THEN
        SELECT (
            EXISTS (
                SELECT 1
                FROM public.mock_test_purchases p
                JOIN public.payment_orders po
                  ON po.id = p.payment_order_id
                WHERE p.student_id = v_student_id
                  AND p.mock_test_id = p_mock_test_id
                  AND po.student_id = v_student_id
                  AND po.mock_test_id = p_mock_test_id
                  AND po.bundle_exam_category IS NULL
                  AND po.status = 'paid'
                  AND po.razorpay_payment_id IS NOT NULL
            )
            OR EXISTS (
                SELECT 1
                FROM public.payment_orders bundle_order
                WHERE bundle_order.student_id = v_student_id
                  AND bundle_order.bundle_exam_category = v_test.exam_category
                  AND bundle_order.status = 'paid'
                  AND bundle_order.razorpay_payment_id IS NOT NULL
            )
        )
        INTO v_has_purchase;

        IF NOT v_has_purchase THEN
            RAISE EXCEPTION 'Please purchase this test or its subject bundle before starting.';
        END IF;
    ELSIF v_test.access_type <> 'free' THEN
        RAISE EXCEPTION 'This test is unavailable.';
    END IF;

    SELECT COALESCE(SUM(marks), 0)
    INTO v_total_marks
    FROM public.mock_test_questions
    WHERE mock_test_id = p_mock_test_id;

    IF v_total_marks <= 0 THEN
        RAISE EXCEPTION 'This test does not have any questions yet.';
    END IF;

    -- Serialise start requests for the same student and test so a refresh or
    -- double-click cannot create two concurrent attempts.
    PERFORM pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtext(v_student_id::text),
        pg_catalog.hashtext(p_mock_test_id::text)
    );

    SELECT *
    INTO v_attempt
    FROM public.mock_test_attempts
    WHERE mock_test_id = p_mock_test_id
      AND student_id = v_student_id
      AND status = 'in_progress'
    ORDER BY started_at DESC
    LIMIT 1
    FOR UPDATE;

    IF FOUND THEN
        v_resumed := true;
    ELSE
        INSERT INTO public.mock_test_attempts (
            mock_test_id,
            student_id,
            total_marks,
            status,
            expires_at
        )
        VALUES (
            p_mock_test_id,
            v_student_id,
            v_total_marks,
            'in_progress',
            clock_timestamp() + (v_test.duration_minutes * INTERVAL '1 minute')
        )
        RETURNING * INTO v_attempt;
    END IF;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', q.id,
                'question_text', q.question_text,
                'question_text_hi', COALESCE(q.question_text_hi, q.question_text),
                'options', q.options,
                'options_hi', COALESCE(q.options_hi, q.options),
                'marks', q.marks,
                'sort_order', q.sort_order
            )
            ORDER BY q.sort_order
        ),
        '[]'::jsonb
    )
    INTO v_questions
    FROM public.mock_test_questions q
    WHERE q.mock_test_id = p_mock_test_id;

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'question_id', a.question_id,
                'selected_option', a.selected_option
            )
            ORDER BY q.sort_order
        ),
        '[]'::jsonb
    )
    INTO v_saved_answers
    FROM public.mock_test_answers a
    JOIN public.mock_test_questions q
      ON q.id = a.question_id
     AND q.mock_test_id = p_mock_test_id
    WHERE a.attempt_id = v_attempt.id
      AND a.selected_option IS NOT NULL;

    RETURN jsonb_build_object(
        'attempt_id', v_attempt.id,
        'test_title', v_test.title,
        'test_title_hi', COALESCE(v_test.title_hi, v_test.title),
        'instructions', v_test.instructions,
        'instructions_hi', COALESCE(v_test.instructions_hi, v_test.instructions),
        'duration_minutes', v_test.duration_minutes,
        'total_marks', v_attempt.total_marks,
        'negative_marking', v_test.negative_marking,
        'expires_at', v_attempt.expires_at,
        'remaining_seconds', GREATEST(
            0,
            CEIL(EXTRACT(EPOCH FROM (v_attempt.expires_at - clock_timestamp())))
        )::integer,
        'resumed', v_resumed,
        'saved_answers', v_saved_answers,
        'questions', v_questions
    );
END;
$function$;
