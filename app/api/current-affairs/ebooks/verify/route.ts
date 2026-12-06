import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";
export const runtime = "nodejs";
export async function POST(request: Request) {
 try {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,secret=process.env.SUPABASE_SERVICE_ROLE_KEY,keyId=process.env.RAZORPAY_MOCK_TEST_KEY_ID,keySecret=process.env.RAZORPAY_MOCK_TEST_KEY_SECRET;
  if(!url||!pub||!secret||!keyId||!keySecret) return NextResponse.json({error:"Payment configuration is incomplete."},{status:500});
  const bearer=request.headers.get("authorization")||"",token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
  if(!token) return NextResponse.json({error:"Please log in again."},{status:401});
  const authClient=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await authClient.auth.getUser(token);
  if(authError||!auth.user||auth.user.is_anonymous) return NextResponse.json({error:"A permanent student login is required."},{status:401});
  const body=await request.json(),orderId=body?.razorpay_order_id,paymentId=body?.razorpay_payment_id,signature=body?.razorpay_signature;
  if(typeof orderId!=="string"||typeof paymentId!=="string"||typeof signature!=="string"||!/^[a-f0-9]{64}$/i.test(signature)) return NextResponse.json({error:"Payment details are incomplete or invalid."},{status:400});
  const expected=createHmac("sha256",keySecret).update(orderId+"|"+paymentId).digest("hex"),a=Buffer.from(expected,"hex"),b=Buffer.from(signature,"hex");
  if(a.length!==b.length||!timingSafeEqual(a,b)) return NextResponse.json({error:"Payment signature verification failed."},{status:400});
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:record,error:recordError}=await admin.from("current_affairs_ebook_payment_orders").select("*").eq("razorpay_order_id",orderId).eq("user_id",auth.user.id).single();
  if(recordError||!record) return NextResponse.json({error:"eBook payment order not found for this account."},{status:404});
  if(record.status==="refunded") return NextResponse.json({error:"This payment has been refunded."},{status:409});
  if(record.razorpay_payment_id&&record.razorpay_payment_id!==paymentId) return NextResponse.json({error:"This order is already linked to another payment."},{status:409});
  const razorpay=new Razorpay({key_id:keyId,key_secret:keySecret}),payment=await razorpay.payments.fetch(paymentId);
  if(payment.order_id!==orderId||payment.amount!==Number(record.amount_paise)||payment.currency!==record.currency) return NextResponse.json({error:"Payment details do not match the order."},{status:400});
  if(payment.status!=="captured") return NextResponse.json({error:"Payment has not been captured yet.",paymentStatus:payment.status},{status:409});
  const {data:activation,error:activationError}=await admin.rpc("activate_current_affairs_ebook_purchase",{p_payment_order_id:record.id,p_razorpay_payment_id:paymentId});
  if(activationError||!activation?.success) { console.error("eBook activation failed:",activationError||activation); return NextResponse.json({error:"Payment was received, but eBook access activation needs attention. Please contact support.",paymentConfirmed:true},{status:500}); }
  return NextResponse.json({success:true,message:activation.message});
 } catch(error) { console.error("eBook verification error:",error); return NextResponse.json({error:"Unable to verify payment right now."},{status:500}); }
}
