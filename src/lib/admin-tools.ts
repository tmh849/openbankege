import {z} from "zod";
import {createHash,randomUUID} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import sharp from "sharp";
import {prisma} from "./prisma";
import {BankError} from "./bank-write";

const id=z.uuid();
const name=z.string().trim().min(1).max(100);
export const operations=z.discriminatedUnion("op",[
  z.strictObject({op:z.literal("image"),base64:z.string().min(12).max(4194304).base64()}),
  z.strictObject({op:z.literal("bank"),id:id.optional(),name}),
  z.strictObject({op:z.enum(["hide","show","delete"]),id}),
  z.strictObject({op:z.literal("report"),id,status:z.enum(["OPEN","REVIEWING","RESOLVED","REJECTED"])}),
  z.strictObject({op:z.literal("bulk"),rows:z.array(z.strictObject({id,updatedAt:z.iso.datetime()})).min(1).max(100),
    change:z.enum(["archive","restore","modify"]),difficulty:z.int().min(1).max(5).optional(),topic:name.optional()}),
]);
export async function manage(actorId:string,p:z.infer<typeof operations>){
  if(p.op==="image"){
    const input=Buffer.from(p.base64,"base64");
    if(!["89504e47","ffd8ff","52494646"].some(prefix=>input.subarray(0,4).toString("hex").startsWith(prefix)))throw new BankError("Выберите PNG, JPEG или WebP");
    let bytes:Buffer;
    try{
      const image=sharp(input,{limitInputPixels:24000000});
      const info=await image.metadata();
      if(!["png","jpeg","webp"].includes(info.format)||Number(info.pages)>1)throw Error();
      bytes=await image.rotate().resize(2200,2200,{fit:"inside",withoutEnlargement:true}).webp({quality:92}).toBuffer();
    }catch{throw new BankError("Не удалось прочитать рисунок. Допускаются PNG, JPEG и WebP до 24 Мп.")}
    const file=createHash("sha256").update(bytes).digest("hex")+".webp";
    await mkdir(".bank-images",{recursive:true});
    await writeFile(".bank-images/"+file,bytes);
    return {path:"/media/"+file};
  }
  return prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    let entityId:string|undefined;
    let entityType="Source";
    let action:string=p.op.toUpperCase();
    if(p.op==="bank"){
      if(await tx.source.findFirst({where:{name:{equals:p.name,mode:"insensitive"},...(p.id?{id:{not:p.id}}:{})}}))
        throw new BankError("Такое название уже занято");
      const source=p.id?await tx.source.update({where:{id:p.id},data:{name:p.name}})
        :await tx.source.create({data:{name:p.name,slug:"custom-"+randomUUID()}});
      action=p.id?"RENAME":"CREATE";entityId=source.id;
    }else if(p.op==="report"){
      entityType="TaskReport";entityId=p.id;
      await tx.taskReport.update({where:{id:p.id},data:{status:p.status}});
    }else if(p.op==="bulk"){
      entityType="Task";action=p.change.toUpperCase();
      const archived=p.change==="restore";
      const rows=await tx.task.findMany({where:{externalId:{not:null},status:archived?"ARCHIVED":"PUBLISHED",OR:p.rows.map(r=>({id:r.id,updatedAt:new Date(r.updatedAt)}))},select:{id:true,contentHash:true,topics:true}});
      if(rows.length!==p.rows.length)throw new BankError("Список изменился. Обновите задания и повторите выбор.");
      if(archived){
        const hashes=rows.map(r=>r.contentHash);
        if(new Set(hashes).size!==rows.length||await tx.task.count({where:{status:"PUBLISHED",contentHash:{in:hashes}}}))throw new BankError("Обнаружены дубликаты. Восстановите задачи по отдельности.");
      }
      if(p.change==="modify"){
        if(!p.topic&&!p.difficulty)throw new BankError("Укажите тему или сложность");
        for(const row of rows)await tx.task.update({where:{id:row.id},data:{
          difficulty:p.difficulty,topics:p.topic?[...new Set([...row.topics,p.topic])]:undefined
        }});
      }else await tx.task.updateMany({where:{id:{in:rows.map(r=>r.id)}},data:{status:archived?"PUBLISHED":"ARCHIVED"}});
    }else{
      entityId=p.id;
      if(p.op==="delete"){
        if(await tx.task.count({where:{sourceId:p.id}}))throw new BankError("В банке есть задачи. Его можно отключить.");
        await tx.source.delete({where:{id:p.id}});
      }else await tx.source.update({where:{id:p.id},data:{isActive:p.op==="show"}});
    }
    await tx.auditLog.create({data:{entityId,actorId,entityType,action,metadata:p.op==="bulk"?{count:p.rows.length,ids:p.rows.map(r=>r.id)}:{}}});
    return {ok:true};
  },{timeout:20000});
}
