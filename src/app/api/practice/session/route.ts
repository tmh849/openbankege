import { currentGuest } from "@/lib/guest";
import { actionSchema,sessionView } from "@/lib/session";

export async function POST(request:Request){
  if(!process.env.APP_URL||request.headers.get("origin")!==new URL(process.env.APP_URL).origin)
    return new Response(null,{status:403});
  const guest=await currentGuest();
  if(!guest)return new Response(null,{status:401});
  const input=actionSchema.safeParse(await request.json().catch(()=>null));
  if(!input.success)return new Response(null,{status:400});
  const result=await sessionView(guest.id,input.data);
  return result?Response.json(result,{headers:{"Cache-Control":"no-store"}}):new Response(null,{status:404});
}
