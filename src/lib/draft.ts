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
