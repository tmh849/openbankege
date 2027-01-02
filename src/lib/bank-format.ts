import {z} from "zod";

export const text=z.string().trim().min(1,"Заполните поле").max(200).refine(v=>!v.includes("\0"));
export const imagePath=z.string().regex(/^\/(math\/[a-z0-9-]+\.(svg|png|webp)|media\/[a-f0-9]{64}\.(svg|webp))$/,"Нужен путь /math/имя.svg, .png или .webp");
export const entry=z.strictObject({
  subject:text,subtype:text.optional(),number:z.int().min(1).max(999),title:text,externalId:text,
  year:z.int().min(2001).max(new Date().getFullYear()+1).optional(),variant:text.optional(),
  type:z.enum(["INTEGER","DECIMAL","STRING","DIGIT_SEQUENCE","LONG_TEXT","MULTIPLE_CHOICE","NUMBER_SET"]),
  images:z.array(imagePath).max(8).default([]),
  statement:z.string().trim().min(1).max(16000),answer:z.string().trim().min(1).max(8000),
  solution:z.string().trim().min(1).max(32000),reviewed:z.literal(true)
});
export const batch=z.strictObject({
  source:text.regex(/^[a-z0-9-]+$/),url:z.url({protocol:/^https$/}).optional(),license:text.optional(),
  tasks:z.array(entry).min(1).max(500)
});
export type Entry=z.infer<typeof entry>;
export type Batch=z.infer<typeof batch>;
export const sample:Batch={source:"author",tasks:[{
  subject:"math-profile",number:6,title:"Уравнения",externalId:"example-006-1",
  type:"DECIMAL",statement:"Найдите корень уравнения $5x+3=38$.",images:[],
  answer:"7",solution:"Вычтем 3 из обеих частей. Получим $5x=35$. Делим на 5 и получаем $x=7$.",reviewed:true
}]};
export function parseBatch(raw:unknown){
  const check=batch.safeParse(raw);
  if(!check.success){
    const issue=check.error.issues[0];
    const [field,index,key]=issue.path;
    return {error:(typeof index==="number"?"Задача "+(index+1)+", поле "+String(key??field):String(field??"JSON"))+" — "+issue.message};
  }
  return {data:check.data};
}
