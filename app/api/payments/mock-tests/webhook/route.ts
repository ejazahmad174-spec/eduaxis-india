import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";
import { notifyStudentOfRefund } from "@/lib/refund-notifications";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const webhookSecret = process.env.RAZORPAY_MOCK_TEST_WEBHOOK_SECRET;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const keyId = process.env.RAZORPAY_MOCK_TEST_KEY_ID;
    const keySecret = process.env.RAZORPAY_MOCK_TEST_KEY_SECRET;
    if (!webhookSecret || !supabaseUrl || !serviceKey || !keyId || !keySecret) {
      return NextResponse.json({ error: "Mock-test live webhook configuration is incomplete." }, { status: 500 });
    }

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");
    if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
      return NextResponse.json({ error: "Missing or invalid webhook signature." }, { status: 400 });
    }
    const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
    const expectedBuffer = Buffer.from(expected, "hex");
    const receivedBuffer = Buffer.from(signature, "hex");
    if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return NextResponse.json({ error: "Invalid mock-test webhook signature." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });

    if (event.event === "payment.failed" || event.event === "payment.captured") {
      const entity = event?.payload?.payment?.entity;
      if (!entity?.id || !entity?.order_id) return NextResponse.json({ error: "Payment details are missing." }, { status: 400 });

      const { data: order, error } = await db.from("payment_orders")
        .select("id,amount_paise,currency,razorpay_order_id,razorpay_payment_id,status")
        .eq("razorpay_order_id", entity.order_id).maybeSingle();
      if (error) return NextResponse.json({ error: "Could not look up the mock-test order." }, { status: 500 });
      if (!order) return NextResponse.json({ received: true });

      if (event.event === "payment.failed") {
        if (order.status === "pending") {
          const { error: updateError } = await db.from("payment_orders").update({ status: "failed" }).eq("id", order.id).eq("status", "pending");
          if (updateError) return NextResponse.json({ error: "Could not record payment failure." }, { status: 500 });
        }
        return NextResponse.json({ received: true });
      }

      const payment = await razorpay.payments.fetch(entity.id);
      if (payment.status !== "captured" || payment.order_id !== entity.order_id ||
          payment.amount !== Number(order.amount_paise) || payment.currency !== order.currency ||
          (order.razorpay_payment_id && order.razorpay_payment_id !== payment.id) || order.status === "refunded") {
        return NextResponse.json({ error: "Captured payment did not match the mock-test order." }, { status: 400 });
      }
      const { error: activationError } = await db.rpc("activate_mock_test_purchase", {
        p_payment_order_id: order.id, p_razorpay_payment_id: payment.id,
      });
      if (activationError) {
        console.error("Mock-test webhook activation failed:", activationError);
        return NextResponse.json({ error: "Could not activate the mock-test purchase." }, { status: 500 });
      }
      return NextResponse.json({ received: true, success: true });
    }

    if (event.event === "refund.processed" || event.event === "refund.failed") {
      const entity = event?.payload?.refund?.entity;
      if (!entity?.id || !entity?.payment_id || !entity?.amount) return NextResponse.json({ error: "Refund details are missing." }, { status: 400 });
      const refund = await razorpay.refunds.fetch(entity.id);
      const status = event.event === "refund.failed" ? "failed" : "processed";
      if (refund.id !== entity.id || refund.payment_id !== entity.payment_id ||
          refund.amount !== Number(entity.amount) || refund.status !== status) {
        return NextResponse.json({ error: "Refund could not be independently verified." }, { status: 400 });
      }
      const { data: order, error } = await db.from("payment_orders")
        .select("id,student_id,mock_test_id").eq("razorpay_payment_id", refund.payment_id).maybeSingle();
      if (error) return NextResponse.json({ error: "Could not find the original mock-test payment." }, { status: 500 });
      if (!order) return NextResponse.json({ received: true });

      const actionId = refund.notes?.eduaxis_refund_action_id;
      if (status === "failed") {
        const update = typeof actionId === "string"
          ? await db.from("admin_refund_actions").update({ status, razorpay_refund_id: refund.id, provider_error: "Razorpay marked this refund as failed.", updated_at: new Date().toISOString() }).eq("id", actionId)
          : await db.from("admin_refund_actions").update({ status, razorpay_refund_id: refund.id, provider_error: "Razorpay marked this refund as failed.", updated_at: new Date().toISOString() }).eq("razorpay_refund_id", refund.id);
        if (update.error) return NextResponse.json({ error: "Refund failure audit could not be recorded." }, { status: 500 });
      } else {
        const { data: result, error: refundError } = await db.rpc("process_mock_test_refund", {
          p_refund_id: refund.id, p_payment_id: refund.payment_id, p_amount_paise: refund.amount,
        });
        if (refundError || !result?.success) {
          console.error("Mock-test refund processing failed:", refundError);
          return NextResponse.json({ error: "Refund recording failed. Retry required." }, { status: 500 });
        }
        const update = typeof actionId === "string"
          ? await db.from("admin_refund_actions").update({ status, razorpay_refund_id: refund.id, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", actionId)
          : await db.from("admin_refund_actions").update({ status, razorpay_refund_id: refund.id, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("razorpay_refund_id", refund.id);
        if (update.error) return NextResponse.json({ error: "Refund audit reconciliation failed." }, { status: 500 });
      }

      const [student, test] = await Promise.all([
        db.from("profiles").select("email").eq("id", order.student_id).maybeSingle(),
        db.from("mock_tests").select("title").eq("id", order.mock_test_id).maybeSingle(),
      ]);
      if (student.error || test.error) return NextResponse.json({ error: "Refund notification details could not be loaded." }, { status: 500 });
      await notifyStudentOfRefund(db, {
        studentId: order.student_id, studentEmail: student.data?.email || null,
        refundId: refund.id, status, amountPaise: Number(refund.amount),
        productTitle: test.data?.title || "Mock Test", categoryLabel: "Mock Test", orderReference: order.id,
      });
      return NextResponse.json({ received: true, success: true });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Mock-test Razorpay webhook error:", error);
    return NextResponse.json({ error: "Unable to process the mock-test webhook." }, { status: 500 });
  }
}
