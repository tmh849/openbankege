import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {PrismaClient} from "@prisma/client";
import katex from "katex";
import {existsSync} from "node:fs";
import {z} from "zod";

const text=z.string().trim().min(1);
const record=z.strictObject({
  subject:text,number:z.int().positive(),title:text,externalId:text,
  year:z.int().min(2001).max(new Date().getFullYear()).optional(),variant:text.optional(),
  type:z.enum(["INTEGER","DECIMAL","STRING","DIGIT_SEQUENCE","LONG_TEXT"]),
  images:z.array(z.string().regex(/^\/math\/[a-z0-9-]+\.(svg|png|webp)$/)).max(8).default([]),statement:text,answer:text,solution:text,reviewed:z.literal(true)
});
const schema=z.strictObject({
  source:z.enum(["fipi","past-exams"]),url:z.url({protocol:/^https$/}),license:text,
  tasks:z.array(record).min(1)
});
const data=schema.parse(JSON.parse(readFileSync(process.argv[2],"utf8")));
const db=new PrismaClient();
const write=process.argv[3]==="--publish";
const ids=new Set(), hashes=new Set();
try{
  const subjects=await db.subject.findMany({include:{taskNumbers:true}});
  const existing=await db.source.findUnique({where:{slug:data.source}});
  if(existing&&(existing.license!==data.license||existing.url!==data.url))throw Error("Проверьте источник и условия использования");
  const rows=data.tasks.map(t=>{
    if(data.source==="past-exams"&&(!t.year||!t.variant))throw Error("Нужны год и вариант");
    const subject=subjects.find(s=>s.slug===t.subject);
    if(!subject)throw Error("Неизвестный предмет "+t.subject);
    for(const image of t.images)if(!existsSync("public"+image))throw Error("Нет файла "+image);
    for(const content of [t.statement,t.solution]){
      const parts=content.split("$");
      if(parts.length%2===0)throw Error("Незакрытая формула "+t.externalId);
      for(let i=1;i<parts.length;i+=2)katex.renderToString(parts[i],{trust:false,strict:"error",maxExpand:500,maxSize:10});
    }
    if(t.subject==="math-profile"&&t.number<=12){
      if(!["INTEGER","DECIMAL"].includes(t.type)||!/^\d+([.,]\d+)?$/.test(t.answer))throw Error("Ответ нельзя ввести в текущем поле "+t.externalId);
      if(t.type==="INTEGER"&&!/^\d+$/.test(t.answer))throw Error("Нужен целый ответ");
      t.type="DECIMAL";
    }
    const number=subject.taskNumbers.find(n=>n.number===t.number);
    if(number&&(number.title!==t.title||number.answerType!==t.type))throw Error("Конфликт с номером в каталоге "+t.number);
    if(t.type==="INTEGER"&&!/^-?\d+$/.test(t.answer))throw Error("Нужен целый ответ");
    if(t.type==="DECIMAL"&&!/^-?\d+([.,]\d+)?$/.test(t.answer))throw Error("Нужен числовой ответ");
    if(t.type==="DIGIT_SEQUENCE"&&!/^\d+$/.test(t.answer))throw Error("Нужна последовательность цифр");
    const hash=createHash("sha256").update((t.statement+t.images.join("|")).replace(/\s+/g," ")).digest("hex");
    if(ids.has(t.externalId)||hashes.has(hash))throw Error("Повтор в файле "+t.externalId);
    ids.add(t.externalId);hashes.add(hash);
    return {t,hash,subjectId:subject.id};
  });
  const conflicts=await db.task.count({where:{OR:[{contentHash:{in:[...hashes]}},{source:{slug:data.source},externalId:{in:[...ids]}}]}});
  if(conflicts)throw Error("Совпадений с базой: "+conflicts);
  if(write)await db.$transaction(async tx=>{
    const source=existing??await tx.source.create({data:{slug:data.source,name:data.source==="fipi"?"Открытый банк ФИПИ":"ЕГЭ прошлых лет",url:data.url,license:data.license}});
    for(const {t,hash,subjectId} of rows){
      const number=await tx.taskNumber.upsert({where:{subjectId_number:{subjectId,number:t.number}},update:{},
        create:{subjectId,number:t.number,title:t.title,answerType:t.type,isPartTwo:t.type==="LONG_TEXT"}});
      if(number.title!==t.title||number.answerType!==t.type)throw Error("Несовместимые номера");
      await tx.task.create({data:{subjectId,taskNumberId:number.id,sourceId:source.id,externalId:t.externalId,
        statementMarkdown:t.statement,statementImages:t.images,contentHash:hash,year:t.year,variantInfo:t.variant,status:"PUBLISHED",
        answerType:t.type,answerKey:{create:{correctAnswer:t.answer,solutionMarkdown:t.solution}}}});
    }
    await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:source.id,metadata:{count:rows.length}}});
  },{timeout:120000});
  console.log(write?"Добавлено":"Проверено без записи",rows.length);
}finally{await db.$disconnect()}
