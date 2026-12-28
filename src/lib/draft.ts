import {z} from "zod";

export function cleanAnswer(value:string) {
  return value.replace(/[^\p{L}\p{Nd},]/gu, "");
}

export const actionSchemaClient=z.array(z.strictObject({
  id:z.uuid(),
  answer:z.string().max(8000).refine(value=>cleanAnswer(value)===value),
  marked:z.boolean(),
  confirmed:z.boolean().optional(),
})).max(500);

export function scoreColor(percent:number){
  if(percent>80)return "text-emerald-700";
  if(percent>=40)return "text-yellow-600";
  return "text-red-600";
}
