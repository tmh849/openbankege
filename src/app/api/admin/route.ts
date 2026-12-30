import {manage,operations} from "@/lib/admin-tools";
import {createHash,timingSafeEqual} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {SignJWT,jwtVerify} from "jose";
import {z} from "zod";
import {prisma} from "@/lib/prisma";
import {writeBank,BankError} from "@/lib/bank-write";

const cookie="ege_admin";
const edit=z.strictObject({id:z.uuid(),updatedAt:z.iso.datetime()});
const input=z.discriminatedUnion("action",[
  z.strictObject({action:z.literal("manage"),change:operations}),
  z.strictObject({action:z.literal("reports"),page:z.int().min(0).max(100000),closed:z.boolean()}),
  z.strictObject({action:z.literal("login"),key:z.string().max(120)}),
  z.strictObject({action:z.literal("logout")}),
  z.strictObject({action:z.literal("list"),page:z.int().min(0).max(100000),query:z.string().max(160),subject:z.string().max(100),source:z.string().max(100),archive:z.boolean(),number:z.int().min(0).max(999)}),
  z.strictObject({action:z.literal("read"),id:z.uuid()}),
  z.strictObject({action:z.enum(["archive","restore"]),...edit.shape}),
  z.strictObject({action:z.enum(["preview","publish"]),batch:z.unknown(),edit:edit.optional(),ticket:z.string().max(1500).optional()}),
]);
function reply(body:object,status=200){
  return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
}
const error=(message:string,status=400)=>reply({error:message},status);
export async function POST(request:NextRequest){
  const origin=process.env.APP_URL;
  if(!origin||request.headers.get("origin")!==new URL(origin).origin||
     !["localhost","127.0.0.1","[::1]"].includes(new URL(origin).hostname)||
     request.headers.get("host")!==new URL(origin).host)return error("Доступ только с локального сайта",403);
  const key=process.env.ADMIN_KEY;
  if(!key||!/^[a-f0-9]{64}$/.test(key))return error("Сначала выполните npm run admin:key и перезапустите сайт.",403);
  const secret=Buffer.from(key,"hex");
  if(Number(request.headers.get("content-length"))>5000000)return error("Файл слишком большой",413);
  const raw=await request.text();
  if(Buffer.byteLength(raw)>5000000)return error("Файл слишком большой",413);
  let body:unknown;
  try{body=JSON.parse(raw)}catch{return error("Неверный JSON")}
  const parsed=input.safeParse(body);
  if(!parsed.success)return error("Проверьте параметры");
  const p=parsed.data;
  const options={httpOnly:true,sameSite:"strict" as const,path:"/api/admin",secure:origin.startsWith("https:")};
  if(p.action==="logout"){
    const response=reply({ok:true});
    response.cookies.set(cookie,"",{...options,maxAge:0});
    return response;
  }
  if(p.action==="login"){
    if(!/^[a-f0-9]{64}$/.test(p.key)||!timingSafeEqual(secret,Buffer.from(p.key,"hex")))return error("Неверный ключ",401);
    const email="local-admin@openbankege.invalid";
    const admin=await prisma.user.upsert({where:{email},update:{},create:{email,isGuest:false,role:"ADMIN"}});
    if(admin.role!=="ADMIN"||admin.isGuest)return error("Нет прав администратора",403);
    const token=await new SignJWT({}).setProtectedHeader({alg:"HS256"}).setAudience("admin").setSubject(admin.id).setExpirationTime("2h").sign(secret);
    const response=reply({ok:true});
    response.cookies.set(cookie,token,{...options,maxAge:7200});
    return response;
  }
  const session=await jwtVerify(request.cookies.get(cookie)?.value??"",secret,{audience:"admin",algorithms:["HS256"],requiredClaims:["exp","sub"]}).catch(()=>null);
  const actorId=session?.payload.sub;
  if(!actorId||!await prisma.user.findFirst({where:{id:actorId,role:"ADMIN",isGuest:false},select:{id:true}}))return error("Войдите в панель",401);
  try{
    if(p.action==="manage")return reply(await manage(actorId,p.change));
    if(p.action==="reports"){
      const where={status:{in:p.closed?["RESOLVED" as const,"REJECTED" as const]:["OPEN" as const,"REVIEWING" as const]}};
      const [count,items]=await Promise.all([prisma.taskReport.count({where}),prisma.taskReport.findMany({
        where,take:15,skip:p.page*15,orderBy:{createdAt:"desc"},
        select:{id:true,comment:true,reason:true,status:true,createdAt:true,task:{select:{id:true,status:true,externalId:true,statementMarkdown:true,taskNumber:{select:{number:true}}}}}
      })]);
      return reply({count,items});
    }
    if(p.action==="list"){
      const where={status:p.archive?"ARCHIVED" as const:"PUBLISHED" as const,externalId:{not:null},
        ...(p.subject?{subject:{slug:p.subject}}:{}),...(p.source?{source:{slug:p.source}}:{}),
        ...(p.number?{taskNumber:{number:p.number}}:{}),
        ...(p.query?{OR:[{statementMarkdown:{contains:p.query,mode:"insensitive" as const}},{externalId:{contains:p.query,mode:"insensitive" as const}}]}:{})};
      const [subjects,sources,count,rows,log,totals,unresolved]=await Promise.all([
        prisma.subject.findMany({where:{isActive:true},select:{id:true,slug:true,name:true,taskNumbers:{select:{id:true,number:true,title:true,answerType:true},orderBy:{number:"asc"}}},orderBy:{name:"asc"}}),
        prisma.source.findMany({select:{id:true,isActive:true,_count:{select:{tasks:true}},slug:true,name:true,license:true,url:true},orderBy:{name:"asc"}}),
        prisma.task.count({where}),
        prisma.task.findMany({where,take:15,skip:p.page*15,orderBy:[{updatedAt:"desc"},{id:"asc"}],select:{id:true,updatedAt:true,difficulty:true,topics:true,subtype:true,statementMarkdown:true,externalId:true,source:{select:{name:true}},subject:{select:{name:true}},taskNumber:{select:{number:true}}}}),
        prisma.auditLog.findMany({orderBy:{createdAt:"desc"},take:8,select:{id:true,action:true,createdAt:true,metadata:true}}),
        prisma.task.groupBy({by:["subjectId","taskNumberId","sourceId"],where:{status:"PUBLISHED",taskNumber:{isPartTwo:false},subject:{isActive:true},source:{isActive:true},answerKey:{is:{solutionMarkdown:{not:""}}}},_count:{_all:true}}),
        prisma.taskReport.count({where:{status:{in:["OPEN","REVIEWING"]}}}),
      ]);
      return reply({subjects,sources,count,rows,log,totals,unresolved});
    }
    if(p.action==="read"){
      const t=await prisma.task.findFirst({where:{id:p.id,status:"PUBLISHED",externalId:{not:null}},include:{subject:true,taskNumber:true,source:true,answerKey:true}});
      if(!t?.answerKey)return error("Задача недоступна",404);
      return reply({edit:{id:t.id,updatedAt:t.updatedAt},source:t.source.slug,entry:{
        subtype:t.subtype??undefined,externalId:t.externalId,subject:t.subject.slug,number:t.taskNumber.number,title:t.taskNumber.title,
        year:t.year??undefined,variant:t.variantInfo??undefined,type:t.answerType,statement:t.statementMarkdown,
        images:t.statementImages,answer:String(t.answerKey.correctAnswer),solution:t.answerKey.solutionMarkdown,reviewed:true
      }});
    }
    if(p.action==="preview"||p.action==="publish"){
      const digest=createHash("sha256").update(JSON.stringify([p.batch,p.edit])).digest("hex");
      if(p.action==="preview"){
        const result=await writeBank(p.batch,false,actorId,p.edit);
        const ticket=await new SignJWT({digest}).setProtectedHeader({alg:"HS256"}).setAudience("preview").setSubject(actorId).setExpirationTime("15m").sign(secret);
        return reply({...result,ticket});
      }
      const preview=await jwtVerify(p.ticket??"",secret,{audience:"preview",subject:actorId,algorithms:["HS256"]}).catch(()=>null);
      if(preview?.payload.digest!==digest)return error("Повторите проверку перед публикацией");
      return reply(await writeBank(p.batch,true,actorId,p.edit));
    }
    if(p.action==="archive"||p.action==="restore"){
      const archive=p.action==="archive";
      await prisma.$transaction(async tx=>{
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
        const row=await tx.task.findFirst({where:{id:p.id,externalId:{not:null},updatedAt:new Date(p.updatedAt),status:archive?"PUBLISHED":"ARCHIVED"}});
        if(!row)throw new BankError("Запись изменилась. Обновите список");
        if(!archive&&await tx.task.count({where:{contentHash:row.contentHash,status:"PUBLISHED"}}))throw new BankError("Такая задача уже опубликована");
        await tx.task.update({where:{id:p.id},data:{status:archive?"ARCHIVED":"PUBLISHED"}});
        await tx.auditLog.create({data:{actorId,action:p.action.toUpperCase(),entityType:"Task",entityId:p.id}});
      });
      return reply({ok:true});
    }
    return error("Неизвестная команда");
  }catch(e){return e instanceof BankError?error(e.message):error("Операция не выполнена. Проверьте данные и соединение с базой.",500)}
}
