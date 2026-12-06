-- Current Affairs premium eBook catalogue and purchase entitlements.
ALTER TABLE public.current_affairs_resources
  ADD COLUMN IF NOT EXISTS access_type text NOT NULL DEFAULT 'free'
    CHECK (access_type IN ('free','paid')),
  ADD COLUMN IF NOT EXISTS price numeric(10,2) NOT NULL DEFAULT 0
    CHECK (price >= 0),
  ADD COLUMN IF NOT EXISTS cover_image_url text,
  ADD COLUMN IF NOT EXISTS sample_file_url text,
  ADD COLUMN IF NOT EXISTS file_path text,
  ADD COLUMN IF NOT EXISTS exam_categories text[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS idx_current_affairs_resources_store
  ON public.current_affairs_resources (status, access_type, section_type, created_at DESC);

CREATE TABLE IF NOT EXISTS public.current_affairs_ebook_payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  resource_id uuid NOT NULL REFERENCES public.current_affairs_resources(id) ON DELETE RESTRICT,
  amount_paise bigint NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  razorpay_order_id text UNIQUE,
  razorpay_payment_id text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS current_affairs_ebook_one_pending_order
  ON public.current_affairs_ebook_payment_orders(user_id, resource_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_current_affairs_ebook_orders_user
  ON public.current_affairs_ebook_payment_orders(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.current_affairs_ebook_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  resource_id uuid NOT NULL REFERENCES public.current_affairs_resources(id) ON DELETE RESTRICT,
  payment_order_id uuid NOT NULL UNIQUE REFERENCES public.current_affairs_ebook_payment_orders(id) ON DELETE RESTRICT,
  purchased_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, resource_id)
);

ALTER TABLE public.current_affairs_ebook_payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.current_affairs_ebook_purchases ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students view own Current Affairs ebook orders" ON public.current_affairs_ebook_payment_orders;
CREATE POLICY "Students view own Current Affairs ebook orders"
ON public.current_affairs_ebook_payment_orders FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Students view own Current Affairs ebook purchases" ON public.current_affairs_ebook_purchases;
CREATE POLICY "Students view own Current Affairs ebook purchases"
ON public.current_affairs_ebook_purchases FOR SELECT TO authenticated
USING ((SELECT auth.uid()) = user_id);

REVOKE ALL ON public.current_affairs_ebook_payment_orders FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.current_affairs_ebook_purchases FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.current_affairs_ebook_payment_orders TO authenticated;
GRANT SELECT ON public.current_affairs_ebook_purchases TO authenticated;
GRANT ALL ON public.current_affairs_ebook_payment_orders TO service_role;
GRANT ALL ON public.current_affairs_ebook_purchases TO service_role;

CREATE OR REPLACE FUNCTION public.activate_current_affairs_ebook_purchase(
  p_payment_order_id uuid,
  p_razorpay_payment_id text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $$
DECLARE
  v_order public.current_affairs_ebook_payment_orders%ROWTYPE;
  v_purchase public.current_affairs_ebook_purchases%ROWTYPE;
  v_previous_status text;
BEGIN
  IF p_payment_order_id IS NULL OR p_razorpay_payment_id IS NULL OR btrim(p_razorpay_payment_id) = '' THEN
    RAISE EXCEPTION 'Invalid payment details.';
  END IF;

  SELECT * INTO v_order FROM public.current_affairs_ebook_payment_orders
  WHERE id = p_payment_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'eBook payment order not found.'; END IF;
  IF v_order.status = 'refunded' THEN RAISE EXCEPTION 'This payment has been refunded.'; END IF;
  IF v_order.razorpay_payment_id IS NOT NULL AND v_order.razorpay_payment_id <> p_razorpay_payment_id THEN
    RAISE EXCEPTION 'Payment ID does not match the order.';
  END IF;

  UPDATE public.current_affairs_ebook_payment_orders
  SET status='paid', razorpay_payment_id=p_razorpay_payment_id,
      paid_at=COALESCE(paid_at,now()), updated_at=now()
  WHERE id=p_payment_order_id;

  SELECT * INTO v_purchase FROM public.current_affairs_ebook_purchases
  WHERE user_id=v_order.user_id AND resource_id=v_order.resource_id FOR UPDATE;

  IF FOUND THEN
    IF v_purchase.payment_order_id=p_payment_order_id THEN
      RETURN jsonb_build_object('success',true,'already_activated',true,'message','eBook access is already active.');
    END IF;
    SELECT status INTO v_previous_status FROM public.current_affairs_ebook_payment_orders
    WHERE id=v_purchase.payment_order_id;
    IF v_previous_status IS DISTINCT FROM 'refunded' THEN
      RETURN jsonb_build_object('success',false,'requires_review',true,'message','An active purchase already exists.');
    END IF;
    UPDATE public.current_affairs_ebook_purchases
    SET payment_order_id=p_payment_order_id,purchased_at=now() WHERE id=v_purchase.id;
    RETURN jsonb_build_object('success',true,'repurchased',true,'message','eBook access reactivated.');
  END IF;

  INSERT INTO public.current_affairs_ebook_purchases(user_id,resource_id,payment_order_id)
  VALUES(v_order.user_id,v_order.resource_id,v_order.id)
  ON CONFLICT(user_id,resource_id) DO NOTHING;

  SELECT * INTO v_purchase FROM public.current_affairs_ebook_purchases
  WHERE user_id=v_order.user_id AND resource_id=v_order.resource_id;
  IF FOUND AND v_purchase.payment_order_id=p_payment_order_id THEN
    RETURN jsonb_build_object('success',true,'already_activated',false,'message','Payment confirmed and eBook added to My Library.');
  END IF;
  RETURN jsonb_build_object('success',false,'requires_review',true,'message','Purchase activation needs manual review.');
END;
$$;

REVOKE ALL ON FUNCTION public.activate_current_affairs_ebook_purchase(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.activate_current_affairs_ebook_purchase(uuid,text) TO service_role;

-- Paid eBooks use a private bucket. Free PDFs continue using the existing public bucket.
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('current-affairs-ebooks','current-affairs-ebooks',false,20971520,ARRAY['application/pdf'])
ON CONFLICT(id) DO UPDATE SET public=false,file_size_limit=20971520,allowed_mime_types=ARRAY['application/pdf'];

DROP POLICY IF EXISTS "Admins can upload current affairs eBooks" ON storage.objects;
CREATE POLICY "Admins can upload current affairs eBooks"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='current-affairs-ebooks' AND is_admin());
