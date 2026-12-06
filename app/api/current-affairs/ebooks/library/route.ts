import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
export const runtime = "nodejs";
export async function GET(request: Request) {
 try {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,secret=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!pub||!secret) return NextResponse.json({error:"Library service is not configured."},{status:500});
  const bearer=request.headers.get("authorization")||"",token=bearer.startsWith("Bearer ")?bearer.slice(7):"";
  if(!token) return NextResponse.json({error:"Please log in to view your library."},{status:401});
  const authClient=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}}),{data:auth,error:authError}=await authClient.auth.getUser(token);
  if(authError||!auth.user||auth.user.is_anonymous) return NextResponse.json({error:"A permanent student login is required."},{status:401});
  const admin=createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data:purchases,error}=await admin.from("current_affairs_ebook_purchases").select("id,purchased_at,resource_id,payment_order_id").eq("user_id",auth.user.id).order("purchased_at",{ascending:false});
  if(error) return NextResponse.json({error:"Could not load your eBook library."},{status:500});
  const rows=[];
  for(const purchase of purchases||[]) {
   const [{data:resource},{data:order}]=await Promise.all([
    admin.from("current_affairs_resources").select("id,title,title_hi,description,description_hi,section_type,resource_type,month,year,cover_image_url,price,status").eq("id",purchase.resource_id).maybeSingle(),
    admin.from("current_affairs_ebook_payment_orders").select("status").eq("id",purchase.payment_order_id).maybeSingle()
   ]);
   if(resource?.status==="published"&&order?.status==="paid") rows.push({...purchase,resource});
  }
  return NextResponse.json({library:rows});
 } catch(error) { console.error("eBook library error:",error); return NextResponse.json({error:"Unable to load your library."},{status:500}); }
}
