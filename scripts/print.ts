import {installLessons} from "./install-lessons";
import {createHash} from "node:crypto";
import {readdirSync,existsSync,readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {homedir} from "node:os";

import {PrismaClient} from "@prisma/client";
import {z} from "zod";
import {collection} from "../prisma/yashchenko";

import katex from "katex";
import {fractionTex} from "../src/lib/formula";
const db=new PrismaClient();
const sha=(data:string|Buffer)=>createHash("sha256").update(data).digest("hex");
const name="yashchenko-text.json";
const digest="81dcaf5bc4b6bac9295fced21374e9a3a43b24f44c5dc476dae24311e7778385";
const auto=process.argv[2]==="--auto";

function locate(){
  if(!auto&&process.argv[2])return process.argv[2];
  const folders=[".","private-banks",join(homedir(),"Downloads"),join(homedir(),"Загрузки")];
  for(const folder of folders){
    if(!existsSync(folder))continue;
    for(const f of readdirSync(folder,{withFileTypes:true})){
      if(f.isFile()&&/^yashchenko-text(?: ?\(\d+\))?\.json$/i.test(f.name)){
        const path=join(folder,f.name);
        if(sha(readFileSync(path))===digest)return path;
      }
    }
  }
}

async function main(){
  const file=locate();
  if(!file){
    const message="Для печатных условий Ященко положите проверенный файл "+name+" рядом с package.json.";
    if(auto)return console.info(message);
    throw Error(message);
  }
  const raw=readFileSync(file);
  if(sha(raw)!==digest)throw Error("Проверьте версию файла "+name);
  const hash=z.string().regex(/^[a-f0-9]{64}$/);
  const rows=z.array(z.tuple([z.int().min(2).max(36),z.int().min(1).max(19),z.string().min(8),
    z.string(),hash,z.union([hash,z.literal("")])])).length(648).parse(JSON.parse(raw.toString("utf8")));
  const source=await db.source.findUnique({where:{slug:collection.slug}});
  if(!source){
    if(auto)return console.info("Сборник Ященко ещё не установлен.");
    throw Error("Сначала установите сборник через npm run db:yashchenko");
  }
  const sourceId=source.id;
  const filter={sourceId,status:"PUBLISHED" as const};
  mkdirSync(".bank-images",{recursive:true});
  const count=await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    const tasks=await tx.task.findMany({where:filter,select:{id:true,externalId:true,statementMarkdown:true,statementImages:true,updatedAt:true}});
    const byId=new Map(tasks.map(t=>[t.externalId,t]));
    let changed=0;
    for(const [v,n,statementMarkdown,svg,original,previous] of rows){
      const externalId="ya26-v"+String(v).padStart(2,"0")+"-"+String(n).padStart(2,"0");
      const t=byId.get(externalId);
      if(!t||!Array.isArray(t.statementImages))continue;
      const image=t.statementImages.join("|");
      const statementImages:string[]=[];
      if(svg){
        const path=sha(svg)+".svg";
        const target=join(".bank-images",path);
        if(!existsSync(target)||sha(readFileSync(target))!==sha(svg))writeFileSync(target,svg);
        statementImages.push("/media/"+path);
      }
      const printed=t.statementMarkdown===statementMarkdown;
      if(printed&&image===statementImages.join("|"))continue;
      const oldScan=t.statementMarkdown==="Вариант "+v+" · Задание №"+n&&image==="/media/"+original+".webp";
      const oldPrint=printed&&(image==="/media/"+original+".webp"||image===(previous?"/media/"+previous+".webp":""));
      if(!oldScan&&!oldPrint)continue;
      if(statementMarkdown.split("$").length%2===0)throw Error("Ошибка формулы "+externalId);
      for(const [,tex] of statementMarkdown.matchAll(/\$([^$\n]+)\$/g))
        katex.renderToString(fractionTex(tex),{strict:"error",trust:false,maxExpand:500,maxSize:10});
      const contentHash=sha((statementMarkdown+statementImages.join("|")).normalize("NFC").replace(/\s+/g," "));
      changed+=(await tx.task.updateMany({where:{...filter,id:t.id,updatedAt:t.updatedAt},
        data:{statementMarkdown,statementImages,contentHash}})).count;
    }
    if(changed)await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:sourceId,metadata:{count:changed,format:"text-svg"}}});
    return changed;
  },{timeout:120000});
  const published=await db.task.findMany({where:filter,select:{statementMarkdown:true,statementImages:true}});
  const scans=published.filter(t=>/^Вариант \d+ · Задание №\d+$/.test(t.statementMarkdown)).length;
  console.log("Ященко · опубликовано:",published.length,"· обновлено:",count,"· осталось сканов условий:",scans);
  if(scans)throw Error("Обнаружены изменённые задания со сканами. Проверьте их в админке.");
}
main().then(()=>installLessons(db)).catch(e=>{console.error(e.message);if(!auto)process.exitCode=1}).finally(()=>db.$disconnect());
