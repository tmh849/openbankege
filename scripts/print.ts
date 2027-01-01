import {createHash} from "node:crypto";
import {existsSync,readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {homedir} from "node:os";
import {gunzipSync} from "node:zlib";
import {PrismaClient} from "@prisma/client";
import {z} from "zod";
import {collection} from "../prisma/yashchenko";

import katex from "katex";
import {fractionTex} from "../src/lib/formula";
const db=new PrismaClient();
const sha=(data:string|Buffer)=>createHash("sha256").update(data).digest("hex");
const name="yashchenko-print.json.gz";
const digest="32ca4351f87a4bf82467e5430cb49ee6ac249caf97a38b77247c0d832e7e1498";
const file=process.argv[2]||[name,join("private-banks",name),join(homedir(),"Downloads",name)].find(existsSync);

async function main(){
  if(!file)throw Error("Поместите "+name+" в папку загрузок или укажите путь к файлу.");
  const raw=readFileSync(file);
  if(sha(raw)!==digest)throw Error("Проверьте версию файла "+name);
  const rows=z.array(z.tuple([z.int().min(2).max(36),z.int().min(1).max(19),z.string().min(8),z.base64(),z.string().regex(/^[a-f0-9]{64}$/)]))
    .parse(JSON.parse(gunzipSync(raw,{maxOutputLength:16000000}).toString("utf8")));
  for(const [v,n,s] of rows){
    if(s.split("$").length%2===0)throw Error("Ошибка формулы "+v+" / "+n);
    for(const [,tex] of s.matchAll(/\$([^$\n]+)\$/g))
      katex.renderToString(fractionTex(tex),{strict:"error",trust:false,maxExpand:500,maxSize:10});
  }
  const source=await db.source.findUniqueOrThrow({where:{slug:collection.slug}});
  const sourceId=source.id;
  mkdirSync(".bank-images",{recursive:true});
  await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    if(!await tx.task.count({where:{sourceId,externalId:"ya26-v36-19"}}))
      throw Error("Сначала установите сборник через npm run db:yashchenko");
    let count=0;
    for(const [v,n,statementMarkdown,image,oldImage] of rows){
      const externalId="ya26-v"+String(v).padStart(2,"0")+"-"+String(n).padStart(2,"0");
      const where={sourceId,externalId,status:"PUBLISHED" as const,statementMarkdown:v===2?statementMarkdown:"Вариант "+v+" · Задание №"+n};
      const current=await tx.task.findFirst({where,select:{id:true,statementImages:true,contentHash:true}});
      if(!current||!Array.isArray(current.statementImages)||current.statementImages.length!==1||current.statementImages[0]!=="/media/"+oldImage+".webp")continue;
      const hash=(s:string)=>sha(s.normalize("NFC").replace(/\s+/g," "));
      if(hash(where.statementMarkdown+current.statementImages[0])!==current.contentHash)continue;
      const statementImages:string[]=[];
      if(image){
        const bytes=Buffer.from(image,"base64"),path=sha(bytes)+".webp";
        const target=join(".bank-images",path);
        if(!existsSync(target)||sha(readFileSync(target))!==sha(bytes))writeFileSync(target,bytes);
        statementImages.push("/media/"+path);
      }
      count+=(await tx.task.updateMany({where:{...where,id:current.id,contentHash:current.contentHash},
        data:{statementMarkdown,statementImages,contentHash:hash(statementMarkdown+statementImages.join("|"))}})).count;
    }
    if(count)await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:sourceId,metadata:{count,format:"text"}}});
    return count;
  },{timeout:120000}).then(count=>console.log("Обновлено заданий",count,"· условий в файле",rows.length));
}
main().catch(e=>{console.error(e.message);process.exitCode=1}).finally(()=>db.$disconnect());
