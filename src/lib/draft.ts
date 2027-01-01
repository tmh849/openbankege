import {z} from "zod";

export function cleanAnswer(value:string) {
  const prefix=/^[-−]/.test(value)?"-":"";
  const body=value.replace(/[^\p{L}\p{Nd},]/gu, "");
  return /^\d*(,\d*)?$/.test(body)?prefix+body:body;
}

export const actionSchemaClient=z.array(z.strictObject({
  id:z.uuid(),
  answer:z.string().max(8000).refine(value=>cleanAnswer(value)===value),
  marked:z.boolean(),
  confirmed:z.boolean().optional(),
}).refine(e=>!e.confirmed||!e.answer.startsWith("-")||/^-\d+(,\d+)?$/.test(e.answer))).max(500);

export function scoreColor(percent:number){
  if(percent>80)return "text-emerald-700";
  if(percent>=40)return "text-yellow-600";
  return "text-red-600";
}
