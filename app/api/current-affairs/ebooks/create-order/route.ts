import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
export const runtime = "nodejs";
export async function POST(request: Request) {
 try {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL, pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, secret=process.env.SUPABASE_SERVICE_ROLE_KEY, keyId=process.env.RAZORPAY_MOCK_TEST_KEY_ID, keySecret=process.env.RAZORPAY_MOCK_TEST_KEY_SECRET;
  if(!url||!pub||!secret||!keyId||!keySecret) return NextResponse.json({error:"Payment configuration is incomplete."},{status:500});
  const bearer=request.headers.get("authorization")||"", token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
  if(!token) return NextResponse.json({error:"Please log in to purchase this eBook."},{status:401});
  const authClient=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:auth,error:authError}=await authClient.auth.getUser(token);
  if(authError||!auth.user) return NextResponse.json({error:"Your login session is invalid."},{status:401});
  if(auth.user.is_anonymous) return NextResponse.json({error:"Please use a permanent student account to purchase an eBook."},{status:403});
  const body=await request.json(), resourceId=body?.resourceId;
  if(typeof resourceId!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resourceId)) return NextResponse.json({error:"Invalid eBook selection."},{status:400});
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:resource,error:resourceError}=await admin.from("current_affairs_resources").select("id,title,access_type,price,status").eq("id",resourceId).single();
  if(resourceError||!resource||resource.status!=="published") return NextResponse.json({error:"This eBook is not available."},{status:404});
  if(resource.access_type!=="paid"||Number(resource.price)<=0) return NextResponse.json({error:"This resource is free."},{status:400});
  const {data:existing,error:existingError}=await admin.from("current_affairs_ebook_purchases").select("id,payment_order_id").eq("user_id",auth.user.id).eq("resource_id",resourceId).maybeSingle();
  if(existingError) return NextResponse.json({error:"Could not check your eBook library."},{status:500});
  if(existing) {
   const {data:oldOrder}=await admin.from("current_affairs_ebook_payment_orders").select("status").eq("id",existing.payment_order_id).maybeSingle();
   if(oldOrder?.status==="paid") return NextResponse.json({error:"You already own this eBook.",alreadyPurchased:true},{status:409});
  }
  const amountPaise=Math.round(Number(resource.price)*100);
  if(!Number.isSafeInteger(amountPaise)||amountPaise<=0) return NextResponse.json({error:"The eBook price is invalid."},{status:400});
  const razorpay=new Razorpay({key_id:keyId,key_secret:keySecret});
  const {data:pending,error:pendingError}=await admin.from("current_affairs_ebook_payment_orders").select("id,amount_paise,currency,razorpay_order_id").eq("user_id",auth.user.id).eq("resource_id",resourceId).eq("status","pending").order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(pendingError) return NextResponse.json({error:"Could not check an earlier checkout."},{status:500});
  if(pending?.razorpay_order_id) {
   if(Number(pending.amount_paise)!==amountPaise||pending.currency!=="INR") return NextResponse.json({error:"An earlier checkout has a different price."},{status:409});
   const old=await razorpay.orders.fetch(pending.razorpay_order_id);
   if(old.status==="created"||old.status==="attempted") return NextResponse.json({orderId:old.id,amount:old.amount,currency:old.currency,keyId,productTitle:resource.title});
   return NextResponse.json({error:"An earlier checkout is closed. Refresh and try again."},{status:409});
  }
  if(pending) return NextResponse.json({error:"A checkout is already being prepared. Retry in a few seconds."},{status:409});
  const {data:record,error:recordError}=await admin.from("current_affairs_ebook_payment_orders").insert({user_id:auth.user.id,resource_id:resourceId,amount_paise:amountPaise,currency:"INR",status:"pending"}).select("id").single();
  if(recordError||!record) return NextResponse.json({error:"Could not reserve the eBook checkout. Please retry."},{status:409});
  try {
   const order=await razorpay.orders.create({amount:amountPaise,currency:"INR",receipt:record.id,notes:{user_id:auth.user.id,resource_id:resourceId,payment_record_id:record.id,product_type:"current_affairs_ebook"}});
   const {error:saveError}=await admin.from("current_affairs_ebook_payment_orders").update({razorpay_order_id:order.id,updated_at:new Date().toISOString()}).eq("id",record.id).eq("status","pending");
   if(saveError) throw saveError;
   return NextResponse.json({orderId:order.id,amount:order.amount,currency:order.currency,keyId,productTitle:resource.title});
  } catch(error) {
   await admin.from("current_affairs_ebook_payment_orders").update({status:"failed",updated_at:new Date().toISOString()}).eq("id",record.id);
   console.error("eBook order creation failed:",error);
   return NextResponse.json({error:"Could not create the Razorpay checkout."},{status:502});
  }
 } catch(error) { console.error("eBook checkout error:",error); return NextResponse.json({error:"Unable to start checkout right now."},{status:500}); }
}
