import {readFile} from "node:fs/promises";
import {z} from "zod";

export async function GET(_:Request,{params}:{params:Promise<{file:string}>}){
  const file=z.string().regex(/^[a-f0-9]{64}\.(svg|webp)$/).safeParse((await params).file);
  if(!file.success)return new Response(null,{status:404});
  try{
    const bytes=await readFile(".bank-images/"+file.data);
    return new Response(new Uint8Array(bytes),{headers:{
      "Content-Type":file.data.endsWith(".svg")?"image/svg+xml":"image/webp",
      "Content-Security-Policy":"default-src 'none'; sandbox",
      "X-Content-Type-Options":"nosniff","Cache-Control":"public,max-age=31536000,immutable"
    }});
  }catch{return new Response(null,{status:404})}
}
