import {randomUUID} from "node:crypto";
import assert from "node:assert/strict";
import {prisma} from "../src/lib/prisma";
import {sessionView} from "../src/lib/session";

async function check(){
  const task=await prisma.task.findFirstOrThrow({where:{status:"PUBLISHED",answerKey:{isNot:null}}});
  const guest=await prisma.user.create({data:{}});
  try{
    for(const mode of ["STOPWATCH","LIMIT"] as const){
      const session=await prisma.practiceSession.create({data:{
        userId:guest.id,subjectId:task.subjectId,config:{},mode,
        startedAt:new Date(Date.now()-90000),timeLimitSeconds:mode==="LIMIT"?60:null,
        sessionTasks:{create:{taskId:task.id,position:1,state:"OPENED",openedAt:new Date(Date.now()-90000)}}
      },include:{sessionTasks:true}});
      const input={id:session.id,action:"sync" as const,edits:[{id:session.sessionTasks[0].id,answer:"77",marked:false,confirmed:true}]};
      assert.equal(await sessionView(randomUUID(),input),null);
      const view=await sessionView(guest.id,input);
      assert(view);
      if(mode==="LIMIT"){
        assert.equal(view.status,"EXPIRED");
        assert.equal(view.tasks[0].answer,"");
        assert(view.solutions?.[view.tasks[0].id].solution);
      }else{
        assert(!("solutions" in view));
        const paused=await sessionView(guest.id,{...input,action:"pause"});
        assert(paused?.paused);
        const resumed=await sessionView(guest.id,{...input,action:"resume",edits:[]});
        assert(resumed&&!resumed.paused);
        assert.equal(resumed.tasks[0].answer,"77");
        await sessionView(guest.id,{...input,action:"finish"});
        const closed=await sessionView(guest.id,{...input,edits:[{...input.edits[0],answer:"88"}]});
        assert.equal(closed?.tasks[0].answer,"77");
      }
    }
    const key=await prisma.taskAnswerKey.findUniqueOrThrow({where:{taskId:task.id}});
    const timed=await prisma.practiceSession.create({data:{
      userId:guest.id,subjectId:task.subjectId,config:{},mode:"LIMIT",timeLimitSeconds:60,
      sessionTasks:{create:{taskId:task.id,position:1,state:"OPENED",openedAt:new Date()}}
    },include:{sessionTasks:true}});
    const draft={id:timed.sessionTasks[0].id,answer:String(key.correctAnswer),marked:false};
    const active=await sessionView(guest.id,{id:timed.id,action:"sync",edits:[draft]});
    assert.equal(active?.tasks[0].answer,draft.answer);
    await prisma.practiceSession.update({where:{id:timed.id},data:{startedAt:new Date(Date.now()-90000)}});
    const expired=await sessionView(guest.id,{id:timed.id,action:"sync",edits:[]});
    assert.equal(expired?.status,"EXPIRED");
    assert.equal(expired?.tasks[0].answer,"");
    assert.equal(expired?.solutions?.[draft.id].correct,null);
    assert.equal(expired?.solutions?.[draft.id].score,0);
    assert.equal(await prisma.attempt.count({where:{sessionTaskId:draft.id}}),0);
    console.log("Session checks passed");
  }finally{await prisma.user.delete({where:{id:guest.id}})}
}
check().finally(()=>prisma.$disconnect());
