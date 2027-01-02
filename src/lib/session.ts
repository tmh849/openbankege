import {bookDiagram} from "./book-diagrams";
import {workedSolution} from "./worked-solution";
import {imagePath} from "./bank-format";
import {matches} from "./grade";
import { randomInt } from "node:crypto";
import {actionSchemaClient} from "./draft";
import { z } from "zod";
import { prisma } from "./prisma";
import { eligible } from "./catalog";
import type { PracticeConfig } from "./practice-config";

function shuffle<T>(list:T[]) {
  for(let i=list.length-1;i>0;i--){
    const j=randomInt(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}

export async function startPractice(userId:string, config:PracticeConfig){
  const pool=await prisma.task.findMany({
    where:{AND:[eligible(userId,config.filter),...(config.original?[{source:{slug:"yashchenko-2027"},externalId:{startsWith:"ya26-v"+String(config.original).padStart(2,"0")+"-"}}]:[]),{subjectId:config.subjectId,sourceId:{in:config.sourceIds},
      OR:config.quantities.map(q=>({taskNumberId:q.taskNumberId,subtype:q.subtype}))}]},
    select:{id:true,externalId:true,sourceId:true,taskNumberId:true,taskNumber:{select:{number:true}}}
  });
  const selected:typeof pool=[];
  for(const q of config.quantities){
    const choices=pool.filter(t=>t.taskNumberId===q.taskNumberId&&(!config.original||t.externalId==="ya26-v"+String(config.original).padStart(2,"0")+"-"+String(t.taskNumber.number).padStart(2,"0")));
    if(choices.length<q.count) return null;
    selected.push(...shuffle(choices).slice(0,q.count));
  }
  if(config.order==="shuffle")shuffle(selected);
  else selected.sort((a,b)=>a.taskNumber.number-b.taskNumber.number);
  const session=await prisma.practiceSession.create({data:{
    userId,subjectId:config.subjectId,config,mode:config.timeMode,
    timeLimitSeconds:config.timeLimitMinutes ? config.timeLimitMinutes*60:null,
    sessionTasks:{create:selected.map((t,i)=>({taskId:t.id,position:i+1,
      ...(i===0?{state:"OPENED" as const,openedAt:new Date()}:{} )}))}
  },select:{id:true}});
  return session.id;
}

export const actionSchema=z.strictObject({
  id:z.uuid(), action:z.enum(["sync","finish","pause","resume","assess"]),
  grade:z.strictObject({id:z.uuid(),points:z.int().min(0).max(4)}).optional(),
  position:z.int().positive().optional(),
  edits:actionSchemaClient.default([])
}).refine(v=>v.action==="assess"?!!v.grade&&!v.edits.length&&!v.position:!v.grade);
export type Action=z.infer<typeof actionSchema>;

export async function sessionView(userId:string,input:Action){
  return prisma.$transaction(async db=>{
    const locked=await db.$queryRaw<{id:string}[]>`SELECT id FROM "PracticeSession" WHERE id=${input.id}::uuid AND "userId"=${userId}::uuid AND "hiddenAt" IS NULL FOR UPDATE`;
    if(!locked.length)return null;
    const s=await db.practiceSession.findUniqueOrThrow({where:{id:input.id},include:{
      subject:{select:{name:true,slug:true}},pauses:true,
      sessionTasks:{orderBy:{position:"asc"},include:{
        attempts:{orderBy:{createdAt:"desc"},take:1,select:{id:true,userAnswer:true,score:true}},
        task:{select:{statementMarkdown:true,statementImages:true,answerType:true,taskNumber:{select:{number:true,maxScore:true}},source:{select:{name:true}},year:true,variantInfo:true}}
      }}
    }});
    const now=new Date(), rows=s.sessionTasks;
    const deadline=s.timeLimitSeconds?s.startedAt.getTime()+s.timeLimitSeconds*1000:null;
    const expired=deadline!==null && +now>=deadline+5000;
    const at=new Date(Math.min(+now,deadline??Infinity));
    const pause=s.pauses.find(p=>!p.resumedAt);
    let paused=!!pause;
    let current=rows.reduce((last,r)=> +(r.openedAt??0)>+(last.openedAt??0)?r:last);
    const target=input.position?rows[input.position-1]:current;
    const byId=new Map(rows.map(r=>[r.id,r]));
    if(!target||input.edits.some(e=>!byId.has(e.id)||(e.answer.startsWith("-")&&byId.get(e.id)?.task.answerType!=="DECIMAL")||byId.get(e.id)?.task.answerType==="LONG_TEXT"))return null;
    if(input.action==="assess"){
      const grade=input.grade!;
      const row=byId.get(grade.id);
      if(!row||s.status==="ACTIVE"||row.task.answerType!=="LONG_TEXT"||grade.points>row.task.taskNumber.maxScore)return null;
      const data={status:"SELF_ASSESSED" as const,score:grade.points,isCorrect:grade.points===row.task.taskNumber.maxScore,answeredAt:now};
      const previous=row.attempts[0];
      const saved=previous?await db.attempt.update({where:{id:previous.id},data}):
        await db.attempt.create({data:{sessionTaskId:row.id,...data}});
      row.attempts=[saved];
      await db.sessionTask.update({where:{id:row.id},data:{state:"ANSWERED"}});
    }
    const config=(s.config??{}) as Record<string,import("@prisma/client").Prisma.InputJsonValue>;
    const confirmed=new Set(z.array(z.string()).catch([]).parse(config.confirmedIds));
    const wasActive=s.status==="ACTIVE";
    if(wasActive){
      if(!expired && !paused){
        for(const edit of input.edits){
          const row=byId.get(edit.id)!;
          const data={userAnswer:edit.answer,answeredAt:edit.confirmed&&edit.answer?now:null};
          const previous=row.attempts[0];
          if(edit.confirmed && edit.answer)confirmed.add(row.id);
          else confirmed.delete(row.id);
          const saved=previous?await db.attempt.update({where:{id:previous.id},data})
          :await db.attempt.create({data:{sessionTaskId:row.id,...data}});
          row.attempts=[saved];
          row.state=confirmed.has(row.id)?"ANSWERED":"OPENED";
          row.markedForReview=edit.marked;
          await db.sessionTask.update({where:{id:row.id},data:{state:row.state,markedForReview:edit.marked}});
        }
        if(input.edits.length)await db.practiceSession.update({where:{id:s.id},data:{config:{...config,confirmedIds:[...confirmed]}}});
      }
      const ending=expired||input.action==="finish";
      const stopping=input.action==="pause"&&s.mode==="STOPWATCH";
      if(!paused && (ending||stopping||target!==current)){
        current.timeSpentSeconds+=Math.max(0,Math.floor((+at-+(current.openedAt??at))/1000));
        await db.sessionTask.update({where:{id:current.id},data:{timeSpentSeconds:current.timeSpentSeconds,openedAt:null}});
        if(!ending && stopping){
          await db.sessionPause.create({data:{sessionId:s.id,pausedAt:now}});
          paused=true;
          await db.sessionTask.update({where:{id:current.id},data:{openedAt:now}});
        } else if(!ending){
          current=target;
          if(current.state==="NOT_OPENED")current.state="OPENED";
          await db.sessionTask.update({where:{id:current.id},data:{openedAt:now,state:current.state}});
        }
      }
      if(pause && (input.action==="resume"||ending)){
        await db.sessionPause.update({where:{id:pause.id},data:{resumedAt:now}});
        if(!ending)await db.sessionTask.update({where:{id:current.id},data:{openedAt:now}});
        paused=false;
      }
      if(ending){
        // Drafts are available only during practice. Finalize before computing grades.
        const drafts=rows.filter(r=>!confirmed.has(r.id)&&r.attempts.length);
        if(drafts.length){
          const ids=drafts.map(r=>r.id);
          await db.attempt.deleteMany({where:{sessionTaskId:{in:ids}}});
          await db.sessionTask.updateMany({where:{id:{in:ids}},data:{state:"OPENED"}});
          for(const row of drafts)row.attempts=[];
        }
        s.status=expired||(+now>=(deadline??Infinity))?"EXPIRED":"FINISHED";
        s.endedAt=at;
        await db.practiceSession.update({where:{id:s.id},data:{status:s.status,endedAt:at}});
      }
    }
    const end=+(s.endedAt??at);
    const elapsed=Math.max(0,end-+s.startedAt-s.pauses.reduce((sum,p)=>sum+ +(p.resumedAt??now)- +p.pausedAt,0));
    const tasks=rows.map(r=>({id:r.id,position:r.position,number:r.task.taskNumber.number,
      images:z.array(imagePath).catch([]).parse(r.task.statementImages),
      statement:r.task.statementMarkdown,type:r.task.answerType,source:r.task.source.name,year:r.task.year,variant:r.task.variantInfo,
      confirmed:confirmed.has(r.id),maxScore:r.task.taskNumber.maxScore,marked:r.markedForReview,opened:r.state!=="NOT_OPENED",answer:String(r.attempts[0]?.userAnswer??""),spent:r.timeSpentSeconds}));
    const solutions:Record<string,{answer:string;solution:string;figure?:string;correct:boolean|null;score:number;assessed:boolean}>={};
    if(s.status==="FINISHED"||s.status==="EXPIRED"){
      const keys=await db.taskAnswerKey.findMany({where:{taskId:{in:rows.map(r=>r.taskId)}},
        select:{taskId:true,correctAnswer:true,acceptedAnswers:true,solutionImages:true,solutionMarkdown:true}});
      const index=new Map(keys.map(k=>[k.taskId,k]));
      let totalScore=0;
      for(const row of rows){
        const key=index.get(row.taskId);
        const attempt=row.attempts[0];
        const answer=String(attempt?.userAnswer??"");
        const manual=row.task.answerType==="LONG_TEXT";
        const assessed=manual&&attempt?.score!=null;
        const correct=manual?(assessed?attempt.score===row.task.taskNumber.maxScore:null):matches(row.task.answerType,answer,key?.correctAnswer,key?.acceptedAnswers);
        const score=manual?(attempt?.score??0):correct?row.task.taskNumber.maxScore:0;
        totalScore+=score;
        solutions[row.id]={...workedSolution(row.task.statementMarkdown,String(key?.correctAnswer??"Нет эталона"),key?.solutionMarkdown??"Разбор пока недоступен"),correct,score,assessed};
        const picture=Array.isArray(key?.solutionImages)?key.solutionImages[0]:null;
        if(typeof picture==="string"&&picture.startsWith("data:image/webp;base64,"))solutions[row.id].figure=picture;
        if(typeof picture==="string"&&picture.startsWith("diagram:"))solutions[row.id].figure=bookDiagram(picture.slice(8));
        if(wasActive && attempt && correct!==null){
          await db.attempt.update({where:{id:attempt.id},data:{isCorrect:correct,score,status:correct?"CORRECT":"INCORRECT"}});
        }
      }
      if(wasActive||input.action==="assess")await db.practiceSession.update({where:{id:s.id},data:{totalScore}});
    }
    return {id:s.id,subject:s.subject.name,subjectSlug:s.subject.slug,mode:s.mode,status:s.status,elapsed,paused,deadline,now:+now,
      current:current.position,tasks,...(s.status==="ACTIVE"?{}:{solutions})};
  },{timeout:20000});
}
export type View=NonNullable<Awaited<ReturnType<typeof sessionView>>>;
