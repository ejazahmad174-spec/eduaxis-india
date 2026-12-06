import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function GET(request: Request) {
 try {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!pub||!secret) return NextResponse.json({error:"Download service is not configured."},{status:500});
  const bearer=request.headers.get("authorization")||"",token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
  if(!token) return NextResponse.json({error:"Please log in to access this PDF."},{status:401});
  const authClient=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}}),{data:auth,error:authError}=await authClient.auth.getUser(token);
  if(authError||!auth.user||auth.user.is_anonymous) return NextResponse.json({error:"A permanent student login is required."},{status:401});
  const id=new URL(request.url).searchParams.get("resourceId");
  if(!id||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return NextResponse.json({error:"Invalid resource."},{status:400});
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:resource,error}=await admin.from("current_affairs_resources").select("id,title,status,access_type,file_path,file_url").eq("id",id).single();
  if(error||!resource||resource.status!=="published") return NextResponse.json({error:"This resource is not available."},{status:404});
  if(resource.access_type==="paid") {
   const {data:purchase,error:purchaseError}=await admin.from("current_affairs_ebook_purchases").select("id,payment_order_id").eq("user_id",auth.user.id).eq("resource_id",id).maybeSingle();
   if(purchaseError) return NextResponse.json({error:"Could not verify your purchase."},{status:500});
   if(!purchase) return NextResponse.json({error:"Purchase this eBook to download it."},{status:403});
   const {data:order}=await admin.from("current_affairs_ebook_payment_orders").select("status").eq("id",purchase.payment_order_id).maybeSingle();
   if(order?.status!=="paid") return NextResponse.json({error:"Your purchase is not active."},{status:403});
  }
  if(resource.file_path) {
   const bucket=resource.access_type==="paid"?"current-affairs-ebooks":"current-affairs-pdfs";
   const {data:signed,error:signedError}=await admin.storage.from(bucket).createSignedUrl(resource.file_path,300,{download:true});
   if(signedError||!signed?.signedUrl) return NextResponse.json({error:"Could not create a secure download link."},{status:500});
   return NextResponse.json({url:signed.signedUrl});
  }
  if(resource.access_type==="free"&&resource.file_url?.startsWith("https://")) return NextResponse.json({url:resource.file_url});
  return NextResponse.json({error:"The PDF file is not available."},{status:404});
 } catch(error) { console.error("eBook download error:",error); return NextResponse.json({error:"Unable to prepare the download."},{status:500}); }
}
