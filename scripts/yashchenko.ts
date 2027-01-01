import {createHash,randomUUID} from "node:crypto";
import {existsSync,readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {homedir} from "node:os";
import {gunzipSync} from "node:zlib";
import {PrismaClient, type Prisma} from "@prisma/client";
import {z} from "zod";
import {entry} from "../src/lib/bank-format";
import {collection,registerCollection} from "../prisma/yashchenko";

const db=new PrismaClient();
const sha=(data:string|Buffer)=>createHash("sha256").update(data).digest("hex");
const name="yashchenko-2026.json.gz";
const digest="7a2f85d20956756f6084abf059396afab2609a8df4cb400ad761dbc6e55a6884";
const file=process.argv[2]||[name,join("private-banks",name),join(homedir(),"Downloads",name)].find(existsSync);
const format=z.strictObject({
  second:z.array(entry).length(19),first:z.array(entry).length(19),
  tasks:z.array(z.tuple([z.int().min(2).max(36),z.int().min(1).max(19),z.base64(),z.string().min(1)])).length(665)
});

async function main(){
  if(!file)throw Error("Поместите "+name+" в папку проекта или укажите путь к файлу.");
  const bytes=readFileSync(file);
  if(sha(bytes)!==digest)throw Error("Файл сборника повреждён или имеет другую версию.");
  const {first,second,tasks}=format.parse(JSON.parse(gunzipSync(bytes,{maxOutputLength:120000000}).toString("utf8")));
  const subject=await db.subject.findUniqueOrThrow({where:{slug:"math-profile"},include:{taskNumbers:true}});
  const numbers=new Map(subject.taskNumbers.map(n=>[n.number,n]));
  if(numbers.size!==19)throw Error("Сначала выполните npm run db:profile");
  mkdirSync(".bank-images",{recursive:true});
  await registerCollection(db);
  const source=await db.source.findUniqueOrThrow({where:{slug:collection.slug}});
  const rows:Prisma.TaskCreateManyInput[]=[],keys:Prisma.TaskAnswerKeyCreateManyInput[]=[];
  const printed=new Set([7,11,17,21,27,31]);
  for(let i=0;i<684;i++){
    const v=Math.floor(i/19)+1,n=i%19+1,meta=numbers.get(n)!;
    const externalId="ya26-v"+String(v).padStart(2,"0")+"-"+String(n).padStart(2,"0");
    const id=randomUUID(),long=n>12;
    const item=(v===2?second:first)[n-1];
    let statement=item.statement,images=item.images,answer=item.answer,solution=item.solution;
    const solutionImages:string[]=[],acceptedAnswers:string[]=[];
    if(v>2||(v===2&&[8,11].includes(n))){
      const [variant,number,encoded,key]=tasks[i-19];
      if(variant!==v||number!==n)throw Error("Неверный порядок заданий");
      const data=Buffer.from(encoded,"base64"),path=sha(data)+".webp";
      const target=join(".bank-images",path);
      if(!existsSync(target)||sha(readFileSync(target))!==sha(data))writeFileSync(target,data);
      images=["/media/"+path];
      if(v>2){
      statement="Вариант "+v+" · Задание №"+n;
      if(long){
        solutionImages.push("data:image/webp;base64,"+key);
        answer="См. ключ к заданию";
        solution=printed.has(v)?"Ответ, решение и критерии из сборника приведены выше.":"Ответ из сборника приведён выше.\nКритерии самопроверки\n"+[
          "Проверьте отдельно общее решение и отбор корней. Убедитесь, что все ограничения выполнены.",
          "Проверьте обоснование построения и доказательство пункта а). Сверьте вычисления и результат пункта б).",
          "Сверьте область определения, знаки на интервалах и включение граничных точек.",
          "Проверьте математическую модель, последовательность вычислений и единицы измерения.",
          "Проверьте доказательство пункта а) и обоснование всех построений и вычислений в пункте б).",
          "Убедитесь, что исследованы все случаи, включая вырожденные и граничные значения параметра.",
          "Проверьте каждый подпункт. Для экстремума нужны обоснование границы и пример её достижения."
        ][n-13]+" Это памятка для самопроверки. Подробного разбора нет.";
      }else{
        answer=key;
        if(!/^-?\d+(,\d+)?$/.test(answer))throw Error("Ошибка ключа "+externalId);
        if(n===4&&v>=35)acceptedAnswers.push("-"+answer);
        solution="Ответ из сборника — "+[answer,...acceptedAnswers].join(" или ")+".";
      }
    }
    }
    rows.push({id,externalId,subjectId:subject.id,sourceId:source.id,taskNumberId:meta.id,
      statementMarkdown:statement,statementImages:images,year:2026,variantInfo:"Вариант "+v,
      answerType:meta.answerType,status:"PUBLISHED",difficulty:long?4:2,subtype:v<=2?item.subtype:null,
      contentHash:sha((statement+images.join("|")).normalize("NFC").replace(/\s+/g," "))});
    keys.push({taskId:id,correctAnswer:answer,acceptedAnswers,solutionMarkdown:solution,solutionImages});
  }
  await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    const existing=await tx.task.findMany({where:{sourceId:source.id},select:{externalId:true}});
    const seen=new Set(existing.map(r=>r.externalId));
    const add=rows.filter(t=>!seen.has(t.externalId??null));
    const ids=new Set(add.map(t=>t.id));
    await tx.task.createMany({data:add});
    for(let i=0;i<keys.length;i+=40)await tx.taskAnswerKey.createMany({data:keys.slice(i,i+40).filter(k=>ids.has(k.taskId))});
    if(add.length)await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:source.id,metadata:{count:add.length}}});
    return add.length;
  },{timeout:120000}).then(count=>console.log(collection.name+" · добавлено заданий",count));
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
