import { notFound } from "next/navigation";
import { z } from "zod";
import { currentGuest } from "@/lib/guest";
import { sessionView } from "@/lib/session";
import { Runner } from "@/components/practice/runner";

export default async function Run({searchParams}:{searchParams:Promise<{id?:string}>}){
  const guest=await currentGuest();
  const id=z.uuid().safeParse((await searchParams).id);
  if(!guest||!id.success)notFound();
  const view=await sessionView(guest.id,{id:id.data,action:"sync",edits:[]});
  if(!view)notFound();
  return <Runner key={view.id} initial={view}/>;
}
