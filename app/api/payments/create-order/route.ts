
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
import { BSEB_CLASS_XII_BUNDLE_PRICE, BSEB_CLASS_XII_SERIES, BSEB_CLASS_XII_PLANNED_PREMIUM_TESTS } from "@/lib/mock-test-series";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const razorpayKeyId = process.env.RAZORPAY_MOCK_TEST_KEY_ID;
    const razorpayKeySecret = process.env.RAZORPAY_MOCK_TEST_KEY_SECRET;

    if (
      !supabaseUrl ||
      !supabaseKey ||
      !serviceKey ||
      !razorpayKeyId ||
      !razorpayKeySecret
    ) {
      return NextResponse.json(
        { error: "Payment configuration is incomplete." },
        { status: 500 }
      );
    }

    // Authenticate the student.
    const authorization = request.headers.get("authorization");
    const token = authorization?.startsWith("Bearer ")
      ? authorization.slice(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "Please log in to purchase this test." },
        { status: 401 }
      );
    }

    const authClient = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: userData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !userData.user) {
      return NextResponse.json(
        { error: "Your login session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    // Guest sessions may try free content, but must not create or verify paid orders.
    if (userData.user.is_anonymous) {
      return NextResponse.json({ error: "Please use a permanent student account to make a purchase." }, { status: 403 });
    }

    const body = await request.json();
    if (body.bundleExamCategory != null && body.mockTestId != null) {
      return NextResponse.json(
        { error: "Choose either a subject bundle or an individual test." },
        { status: 400 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // BSEB Class XII subject series are sold as one fixed-price bundle.
    // The server, not the browser or each test's legacy price field, decides the amount.
    if (typeof body.bundleExamCategory === "string") {
      const bundleExamCategory = body.bundleExamCategory;
      const series = BSEB_CLASS_XII_SERIES.find(
        (item) => item.examCategory === bundleExamCategory
      );

      if (!series) {
        return NextResponse.json(
          { error: "This subject bundle is not available for purchase." },
          { status: 400 }
        );
      }

      const { data: publishedPaidTests, error: bundleTestsError } = await adminClient
        .from("mock_tests")
        .select("id,title,created_at")
        .eq("exam_category", bundleExamCategory)
        .eq("access_type", "paid")
        .eq("status", "published")
        .order("created_at", { ascending: true });

      if (bundleTestsError) {
        console.error("Could not load the premium tests for the bundle:", bundleTestsError);
        return NextResponse.json(
          { error: "Could not check the published tests in this bundle." },
          { status: 500 }
        );
      }

      if (!publishedPaidTests?.length) {
        return NextResponse.json(
          { error: "This subject does not have any published premium tests yet." },
          { status: 409 }
        );
      }

      const anchorTest = publishedPaidTests[0];
      const amountPaise = Math.round(BSEB_CLASS_XII_BUNDLE_PRICE * 100);

      const { data: activeBundleOrder, error: activeBundleError } = await adminClient
        .from("payment_orders")
        .select("id")
        .eq("student_id", userData.user.id)
        .eq("bundle_exam_category", bundleExamCategory)
        .eq("status", "paid")
        .not("razorpay_payment_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (activeBundleError) {
        console.error("Bundle purchase lookup failed:", activeBundleError);
        return NextResponse.json(
          { error: "Could not check whether you already own this bundle." },
          { status: 500 }
        );
      }

      if (activeBundleOrder) {
        return NextResponse.json(
          { error: "You have already purchased this subject's complete premium bundle.", alreadyPurchased: true },
          { status: 409 }
        );
      }

      const razorpay = new Razorpay({
        key_id: razorpayKeyId,
        key_secret: razorpayKeySecret,
      });

      const { data: pendingBundle, error: pendingBundleError } = await adminClient
        .from("payment_orders")
        .select("id,amount_paise,currency,razorpay_order_id,status")
        .eq("student_id", userData.user.id)
        .eq("bundle_exam_category", bundleExamCategory)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pendingBundleError) {
        console.error("Pending bundle order lookup failed:", pendingBundleError);
        return NextResponse.json(
          { error: "Could not check your existing bundle checkout." },
          { status: 500 }
        );
      }

      if (pendingBundle) {
        if (!pendingBundle.razorpay_order_id) {
          return NextResponse.json(
            { error: "Your bundle checkout is already being prepared. Please retry in a few seconds; you will not be charged twice." },
            { status: 409 }
          );
        }

        if (Number(pendingBundle.amount_paise) !== amountPaise || pendingBundle.currency !== "INR") {
          return NextResponse.json(
            { error: "An earlier bundle checkout has a different amount. Please contact support before retrying." },
            { status: 409 }
          );
        }

        try {
          const existingOrder = await razorpay.orders.fetch(pendingBundle.razorpay_order_id);
          if (existingOrder.status === "created" || existingOrder.status === "attempted") {
            return NextResponse.json({
              orderId: existingOrder.id,
              amount: existingOrder.amount,
              currency: existingOrder.currency,
              keyId: razorpayKeyId,
              productTitle: series.subject + " Premium Test Series (" + BSEB_CLASS_XII_PLANNED_PREMIUM_TESTS + " tests)",
            });
          }

          return NextResponse.json(
            { error: "An earlier bundle payment is no longer open. Refresh your purchase status before trying again." },
            { status: 409 }
          );
        } catch (error) {
          console.error("Existing Razorpay bundle order lookup failed:", error);
          return NextResponse.json(
            { error: "Could not verify your existing bundle checkout. Please try again later." },
            { status: 502 }
          );
        }
      }

      const { data: paymentRecord, error: recordError } = await adminClient
        .from("payment_orders")
        .insert({
          student_id: userData.user.id,
          mock_test_id: anchorTest.id,
          bundle_exam_category: bundleExamCategory,
          amount_paise: amountPaise,
          currency: "INR",
          status: "pending",
        })
        .select("id")
        .single();

      if (recordError || !paymentRecord) {
        if (recordError?.code === "23505") {
          return NextResponse.json(
            { error: "A bundle checkout is already being prepared. Please wait a few seconds and retry; you will not be charged twice." },
            { status: 409 }
          );
        }
        console.error("Bundle payment record creation failed:", recordError);
        return NextResponse.json(
          { error: "Could not create the bundle payment record." },
          { status: 500 }
        );
      }

      try {
        const productTitle = series.subject + " Premium Test Series (" + BSEB_CLASS_XII_PLANNED_PREMIUM_TESTS + " tests)";
        const order = await razorpay.orders.create({
          amount: amountPaise,
          currency: "INR",
          receipt: paymentRecord.id,
          notes: {
            student_id: userData.user.id,
            mock_test_id: anchorTest.id,
            bundle_exam_category: bundleExamCategory,
            bundle_test_count: String(BSEB_CLASS_XII_PLANNED_PREMIUM_TESTS),
            payment_record_id: paymentRecord.id,
          },
        });

        const { error: updateError } = await adminClient
          .from("payment_orders")
          .update({ razorpay_order_id: order.id })
          .eq("id", paymentRecord.id)
          .eq("status", "pending");

        if (updateError) {
          console.error("Saving Razorpay bundle order ID failed:", updateError);
          await adminClient
            .from("payment_orders")
            .update({ status: "failed" })
            .eq("id", paymentRecord.id)
            .eq("status", "pending");
          return NextResponse.json(
            { error: "Razorpay created the bundle order, but EduAxis could not save its reference. Please retry; no checkout was opened." },
            { status: 500 }
          );
        }

        return NextResponse.json({
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
          keyId: razorpayKeyId,
          productTitle,
        });
      } catch (error) {
        console.error("Razorpay bundle order creation failed:", error);
        await adminClient
          .from("payment_orders")
          .update({ status: "failed" })
          .eq("id", paymentRecord.id)
          .eq("status", "pending");
        return NextResponse.json(
          { error: "Razorpay could not create the bundle payment order." },
          { status: 502 }
        );
      }
    }

    // Existing non-bundle mock tests (for example Bihar SLET) remain individually purchasable.
    const mockTestId = body.mockTestId;
    if (
      typeof mockTestId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mockTestId)
    ) {
      return NextResponse.json(
        { error: "Invalid mock test." },
        { status: 400 }
      );
    }

    // Fetch the published test and its server-side price.
    const { data: test, error: testError } = await adminClient
      .from("mock_tests")
      .select("id, title, price, access_type, status, exam_category")
      .eq("id", mockTestId)
      .single();

    if (testError || !test || test.status !== "published") {
      return NextResponse.json(
        { error: "This mock test is not available." },
        { status: 404 }
      );
    }

    if (test.access_type !== "paid") {
      return NextResponse.json(
        { error: "This test is free. No payment is required." },
        { status: 400 }
      );
    }

    if (BSEB_CLASS_XII_SERIES.some((series) => series.examCategory === test.exam_category)) {
      return NextResponse.json(
        { error: "This BSEB subject is sold as one ₹99 premium bundle. Please use the subject bundle purchase button." },
        { status: 409 }
      );
    }

    const price = Number(test.price);

    if (!Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: "The price for this test is not configured correctly." },
        { status: 400 }
      );
    }

    const amountPaise = Math.round(price * 100);

    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      return NextResponse.json(
        { error: "The payment amount is invalid." },
        { status: 400 }
      );
    }

    // Only a successfully paid order with an active purchase link grants
    // access. A purchase row linked to a refunded order is historical only.
    const { data: activePaidOrder, error: paidOrderError } =
      await adminClient
        .from("payment_orders")
        .select("id")
        .eq("student_id", userData.user.id)
        .eq("mock_test_id", mockTestId)
        .eq("status", "paid")
        .not("razorpay_payment_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (paidOrderError) {
      console.error("Paid order lookup failed:", paidOrderError);
      return NextResponse.json(
        { error: "Could not check your payment history." },
        { status: 500 }
      );
    }

    if (activePaidOrder) {
      const { data: activePurchase, error: purchaseError } =
        await adminClient
          .from("mock_test_purchases")
          .select("id")
          .eq("student_id", userData.user.id)
          .eq("mock_test_id", mockTestId)
          .eq("payment_order_id", activePaidOrder.id)
          .maybeSingle();

      if (purchaseError) {
        console.error("Active purchase lookup failed:", purchaseError);
        return NextResponse.json(
          { error: "Could not verify your test access." },
          { status: 500 }
        );
      }

      if (activePurchase) {
        return NextResponse.json(
          { error: "You have already purchased this test." },
          { status: 409 }
        );
      }

      return NextResponse.json(
        {
          error:
            "A payment for this test is already recorded, but access activation needs attention. Please contact support before making another payment.",
        },
        { status: 409 }
      );
    }

    const razorpay = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });

    // Reuse the latest pending Razorpay order when it is still open.
    const { data: pendingRecord, error: pendingError } =
      await adminClient
        .from("payment_orders")
        .select("id, amount_paise, currency, razorpay_order_id, status")
        .eq("student_id", userData.user.id)
        .eq("mock_test_id", mockTestId)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (pendingError) {
      console.error("Pending order lookup failed:", pendingError);
      return NextResponse.json(
        { error: "Could not check existing payment orders." },
        { status: 500 }
      );
    }

    if (pendingRecord && !pendingRecord.razorpay_order_id) {
      // Another request may have reserved the pending order and still be
      // waiting for Razorpay to return its order ID. Do not create a second
      // order during this short window.
      return NextResponse.json(
        {
          error:
            "A checkout request is already being prepared for this test. Please wait a few seconds and try again.",
        },
        { status: 409 }
      );
    }

    if (pendingRecord?.razorpay_order_id) {
      if (
        Number(pendingRecord.amount_paise) !== amountPaise ||
        pendingRecord.currency !== "INR"
      ) {
        return NextResponse.json(
          {
            error:
              "An earlier payment order has a different price. Please contact support.",
          },
          { status: 409 }
        );
      }

      try {
        const existingOrder = await razorpay.orders.fetch(
          pendingRecord.razorpay_order_id
        );

        if (
          existingOrder.status === "created" ||
          existingOrder.status === "attempted"
        ) {
          return NextResponse.json({
            orderId: existingOrder.id,
            amount: existingOrder.amount,
            currency: existingOrder.currency,
            keyId: razorpayKeyId,
            testTitle: test.title,
          });
        }

        // A paid or otherwise closed order must not be replaced blindly.
        return NextResponse.json(
          {
            error:
              "An earlier payment order is no longer open. Please refresh your purchase status or contact support before trying again.",
          },
          { status: 409 }
        );
      } catch (error) {
        console.error("Existing Razorpay order lookup failed:", error);

        return NextResponse.json(
          {
            error:
              "Could not verify your existing payment order. Please try again later.",
          },
          { status: 502 }
        );
      }
    }

    // Create a new internal payment record.
    const { data: paymentRecord, error: recordError } =
      await adminClient
        .from("payment_orders")
        .insert({
          student_id: userData.user.id,
          mock_test_id: mockTestId,
          amount_paise: amountPaise,
          currency: "INR",
          status: "pending",
        })
        .select("id")
        .single();

    if (recordError || !paymentRecord) {
      // A concurrent checkout request may have inserted the one allowed
      // pending order after our initial lookup. The unique database index
      // prevents duplicate payment orders; ask the browser to retry so it
      // can reuse the order created by the winning request.
      if (recordError?.code === "23505") {
        return NextResponse.json(
          {
            error:
              "A checkout request for this test is already in progress. Please wait a few seconds and try again; you will not be charged twice by this retry.",
          },
          { status: 409 }
        );
      }

      console.error("Payment record creation failed:", recordError);
      return NextResponse.json(
        { error: "Could not create the payment record." },
        { status: 500 }
      );
    }

    try {
      // Create the Razorpay order using the server-calculated amount.
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: "INR",
        receipt: paymentRecord.id,
        notes: {
          student_id: userData.user.id,
          mock_test_id: mockTestId,
          payment_record_id: paymentRecord.id,
        },
      });

      // Save the Razorpay order ID in Supabase.
      const { error: updateError } = await adminClient
        .from("payment_orders")
        .update({ razorpay_order_id: order.id })
        .eq("id", paymentRecord.id)
        .eq("status", "pending");

      if (updateError) {
        console.error("Saving Razorpay order ID failed:", updateError);

        // Release the pending-order uniqueness guard so a later request
        // can retry safely. The Razorpay order is not returned to the client.
        const { error: releaseError } = await adminClient
          .from("payment_orders")
          .update({ status: "failed" })
          .eq("id", paymentRecord.id)
          .eq("status", "pending");

        if (releaseError) {
          console.error("Could not release failed payment reservation:", releaseError);
        }

        return NextResponse.json(
          {
            error:
              "Razorpay created an order, but EduAxis could not save its reference. No checkout was opened. Please retry; contact support if the issue continues.",
          },
          { status: 500 }
        );
      }

      return NextResponse.json({
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: razorpayKeyId,
        testTitle: test.title,
      });
    } catch (error) {
      console.error("Razorpay order creation failed:", error);

      await adminClient
        .from("payment_orders")
        .update({ status: "failed" })
        .eq("id", paymentRecord.id)
        .eq("status", "pending");

      return NextResponse.json(
        { error: "Razorpay could not create the payment order." },
        { status: 502 }
      );
    }
  } catch (error) {
    console.error("Create payment order error:", error);

    return NextResponse.json(
      { error: "An unexpected payment error occurred." },
      { status: 500 }
    );
  }
}
