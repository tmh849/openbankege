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
    where:{AND:[eligible(userId,config.filter),{subjectId:config.subjectId,sourceId:{in:config.sourceIds},
      taskNumberId:{in:config.quantities.map(q=>q.taskNumberId)}}]},
    select:{id:true,taskNumberId:true,taskNumber:{select:{number:true}}}
  });
  const selected:typeof pool=[];
  for(const q of config.quantities){
    const choices=pool.filter(t=>t.taskNumberId===q.taskNumberId);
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
  id:z.uuid(), action:z.enum(["sync","finish","pause","resume"]),
  position:z.int().positive().optional(),
  edits:actionSchemaClient.default([])
});
export type Action=z.infer<typeof actionSchema>;

export async function sessionView(userId:string,input:Action){
  return prisma.$transaction(async db=>{
    const locked=await db.$queryRaw<{id:string}[]>`SELECT id FROM "PracticeSession" WHERE id=${input.id}::uuid AND "userId"=${userId}::uuid FOR UPDATE`;
    if(!locked.length)return null;
    const s=await db.practiceSession.findUniqueOrThrow({where:{id:input.id},include:{
      subject:{select:{name:true}},pauses:true,
      sessionTasks:{orderBy:{position:"asc"},include:{
        attempts:{orderBy:{createdAt:"desc"},take:1,select:{id:true,userAnswer:true}},
        task:{select:{statementMarkdown:true,answerType:true,taskNumber:{select:{number:true}},source:{select:{name:true}},year:true,variantInfo:true}}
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
    if(!target||input.edits.some(e=>!byId.has(e.id)))return null;
    if(s.status==="ACTIVE"){
      if(!expired && !paused){
        for(const edit of input.edits){
          const row=byId.get(edit.id)!;
          const data={userAnswer:edit.answer,answeredAt:edit.answer.trim()?now:null};
          const previous=row.attempts[0];
          if(previous)await db.attempt.update({where:{id:previous.id},data});
          else await db.attempt.create({data:{sessionTaskId:row.id,...data}});
          row.attempts=[{id:previous?.id??"",userAnswer:edit.answer}];
          row.state=edit.answer.trim()?"ANSWERED":"OPENED";
          row.markedForReview=edit.marked;
          await db.sessionTask.update({where:{id:row.id},data:{state:row.state,markedForReview:edit.marked}});
        }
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
        s.status=expired||(+now>=(deadline??Infinity))?"EXPIRED":"FINISHED";
        s.endedAt=at;
        await db.practiceSession.update({where:{id:s.id},data:{status:s.status,endedAt:at}});
      }
    }
    const end=+(s.endedAt??at);
    const elapsed=Math.max(0,end-+s.startedAt-s.pauses.reduce((sum,p)=>sum+ +(p.resumedAt??now)- +p.pausedAt,0));
    const tasks=rows.map(r=>({id:r.id,position:r.position,number:r.task.taskNumber.number,
      statement:r.task.statementMarkdown,type:r.task.answerType,source:r.task.source.name,year:r.task.year,variant:r.task.variantInfo,
      marked:r.markedForReview,opened:r.state!=="NOT_OPENED",answer:String(r.attempts[0]?.userAnswer??""),spent:r.timeSpentSeconds}));
    const solutions:Record<string,{answer:string;solution:string}>={};
    if(s.status==="FINISHED"||s.status==="EXPIRED"){
      const keys=await db.taskAnswerKey.findMany({where:{taskId:{in:rows.map(r=>r.taskId)}},
        select:{taskId:true,correctAnswer:true,solutionMarkdown:true}});
      const index=new Map(keys.map(k=>[k.taskId,k]));
      for(const row of rows){
        const key=index.get(row.taskId);
        if(key)solutions[row.id]={answer:String(key.correctAnswer),solution:key.solutionMarkdown};
      }
    }
    return {id:s.id,subject:s.subject.name,mode:s.mode,status:s.status,elapsed,paused,deadline,now:+now,
      current:current.position,tasks,...(s.status==="ACTIVE"?{}:{solutions})};
  },{timeout:20000});
}
export type View=NonNullable<Awaited<ReturnType<typeof sessionView>>>;
