import {collection} from "../../prisma/yashchenko";
import {subtypesFor} from "./math-profile";
import {createHash} from "node:crypto";
import {existsSync} from "node:fs";
import katex from "katex";
import type {Prisma} from "@prisma/client";
import {prisma} from "./prisma";
import {parseBatch,type Entry} from "./bank-format";

export class BankError extends Error {}
function fail(message:string):never{throw new BankError(message)}
export function fingerprint(statement:string,images:string[]){
  return createHash("sha256").update((statement.trim()+images.join("|")).normalize("NFC").replace(/\s+/g," ")).digest("hex");
}
function checkTask(t:Entry){
  for(const image of t.images)if(!existsSync(image.startsWith("/media/")?".bank-images/"+image.slice(7):"public"+image))fail("Нет файла "+image);
  for(const text of [t.statement,t.solution]){
    if(text.includes("\0"))fail("Недопустимый символ");
    for(const line of text.split("\n")){
      const parts=line.split("$");
      if(parts.length%2===0)fail("Незакрытая формула");
      for(let i=1;i<parts.length;i+=2){
        try{katex.renderToString(parts[i],{trust:false,strict:"error",maxExpand:500,maxSize:10})}
        catch{fail("Ошибка в формуле "+parts[i].slice(0,60))}
      }
    }
  }
  if(t.type==="LONG_TEXT"){
    if(t.subject!=="math-profile"||t.number<13||!t.solution.includes("Критерии"))fail("Добавьте в решение раздел «Критерии» для самопроверки");
    return;
  }
  if(t.type==="DECIMAL")t.answer=t.answer.replace(".",",");
  if(t.type!=="DECIMAL"&&!/^[\p{L}\p{Nd},]+$/u.test(t.answer))fail("Ответ нельзя ввести в поле ученика");
  if(["INTEGER","DIGIT_SEQUENCE"].includes(t.type)&&!/^\d+$/.test(t.answer))fail("Нужны только цифры");
  if(t.type==="DECIMAL"&&!/^-?\d+(,\d+)?$/.test(t.answer))fail("Нужен числовой ответ");
  if(t.subject==="math-profile"&&t.number<=12&&t.type==="INTEGER")t.type="DECIMAL";
}
type Edit={id:string;updatedAt:string};
const names:Record<string,string>={[collection.slug]:collection.name,"author":"Авторский банк","fipi":"Открытый банк ФИПИ","past-exams":"ЕГЭ прошлых лет"};

export async function writeBank(raw:unknown,write:boolean,actorId?:string,edit?:Edit){
  const parsed=parseBatch(raw);
  if(!parsed.data)fail(parsed.error!);
  const data=parsed.data;
  if(edit&&data.tasks.length!==1)fail("Выберите одну задачу");
  const errors:string[]=[];
  const ids=new Set<string>(), hashes=new Set<string>();
  const rows=data.tasks.map((t,i)=>{
    const hash=fingerprint(t.statement,t.images);
    try{
      if(t.subject==="math-profile"&&t.number>19)fail("Для профиля доступны номера 1–19");
      if(t.subject==="math-profile"&&t.number>=13&&t.type!=="LONG_TEXT")fail("Для второй части выберите развёрнутый ответ");
      if(t.subtype&&!subtypesFor(t.subject,t.number).includes(t.subtype))fail("Подтип не соответствует номеру задания");
      checkTask(t);
      if(data.source==="past-exams"&&(!t.year||!t.variant))fail("Укажите год и вариант");
      if(ids.has(t.externalId))fail("Повтор ID "+t.externalId);
      if(hashes.has(hash))fail("Повтор условия в пакете");
      ids.add(t.externalId);hashes.add(hash);
    }catch(e){if(!(e instanceof BankError))throw e;errors.push("№ "+(i+1)+" — "+e.message)}
    return {t,hash};
  });
  if(errors.length)fail(errors.slice(0,15).join("\n"));
  return prisma.$transaction(async tx=>{
    if(write)await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    const source=await tx.source.findUnique({where:{slug:data.source}});
    if(!source&&!Object.hasOwn(names,data.source))fail("Банк не найден");
    if(source&&!source.isActive)fail("Банк отключён");
    if(["past-exams","fipi"].includes(data.source)){
      if(!data.url||!data.license)fail("Укажите URL и основание публикации");
      if(source&&(source.license!==data.license||source.url!==data.url))fail("Источник или условия использования не совпадают");
    }
    const original=edit?await tx.task.findUnique({where:{id:edit.id},include:{answerKey:true}}):null;
    if(edit&&(!original||original.status!=="PUBLISHED"||original.updatedAt.toISOString()!==edit.updatedAt))
      fail("Запись изменилась. Откройте её заново");
    if(original&&(original.sourceId!==source?.id||original.externalId!==rows[0].t.externalId))fail("Источник и внешний ID изменять нельзя");
    const subjects=await tx.subject.findMany({where:{isActive:true},include:{taskNumbers:true}});
    const catalog=new Map<string,{title:string;type:string}>();
    const prepared=rows.map(({t,hash},i)=>{
      const subject=subjects.find(s=>s.slug===t.subject);
      if(!subject)fail("№ "+(i+1)+" — неизвестный предмет");
      const num=subject.taskNumbers.find(n=>n.number===t.number);
      if(!num&&t.subject==="math-profile")fail("Обновите справочник профильной математики");
      const key=subject.id+"/"+t.number;
      const expected=num?{title:num.title,type:num.answerType}:catalog.get(key);
      if(expected&&(expected.title!==t.title||expected.type!==t.type))fail("№ "+(i+1)+" — ожидается «"+expected.title+"», "+expected.type);
      catalog.set(key,{title:t.title,type:t.type});
      return {t,hash,subjectId:subject.id};
    });
    const conflicts=await tx.task.findMany({where:{
      ...(edit?{id:{not:edit.id}}:{}),
      OR:[{contentHash:{in:[...hashes]},status:{not:"ARCHIVED"}},{source:{slug:data.source},externalId:{in:[...ids]}}]
    },select:{externalId:true,contentHash:true},take:10});
    if(conflicts.length)fail("Совпадения с базой — "+conflicts.map(c=>c.externalId??c.contentHash.slice(0,8)).join(", "));
    if(!write)return {count:rows.length};
    const bank=source??await tx.source.create({data:{slug:data.source,name:names[data.source],url:data.url,license:data.license??"Авторские задания"}});
    if(original){
      await tx.task.update({where:{id:original.id},data:{status:"ARCHIVED",externalId:null}});
    }
    const taskIds:string[]=[];
    for(const {t,hash,subjectId} of prepared){
      const number=await tx.taskNumber.upsert({where:{subjectId_number:{subjectId,number:t.number}},update:{},
        create:{subjectId,number:t.number,title:t.title,answerType:t.type}});
      const task=await tx.task.create({data:{subjectId,taskNumberId:number.id,sourceId:bank.id,externalId:t.externalId,
        statementMarkdown:t.statement,statementImages:t.images,contentHash:hash,year:t.year,variantInfo:t.variant,status:"PUBLISHED",
        subtype:t.subtype,topics:original?.topics??[],difficulty:original?.difficulty??2,answerType:t.type,
        answerKey:{create:{correctAnswer:t.answer,solutionMarkdown:t.solution,
          acceptedAnswers:original?.answerKey?.correctAnswer===t.answer?original.answerKey.acceptedAnswers as Prisma.InputJsonValue:[]}}
      },select:{id:true}});
      taskIds.push(task.id);
    }
    await tx.auditLog.create({data:{actorId,action:edit?"EDIT":"IMPORT",entityType:"Source",entityId:bank.id,
      metadata:{count:rows.length,taskIds,previous:edit?.id??null}}});
    return {count:rows.length};
  },{timeout:120000});
}
