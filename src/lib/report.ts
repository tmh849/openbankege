"use server";
import {z} from "zod";
import {currentGuest} from "./guest";
import {prisma} from "./prisma";

export async function reportTask(id:string,description:string){
  const guest=await currentGuest();
  const data=z.strictObject({id:z.uuid(),description:z.string().trim().min(1).max(500)}).safeParse({id,description});
  if(!guest||!data.success)return false;
  const task=await prisma.sessionTask.findFirst({where:{id,session:{userId:guest.id,hiddenAt:null}},select:{taskId:true}});
  if(!task)return false;
  const where={taskId:task.taskId,userId:guest.id,status:"OPEN" as const};
  const existing=await prisma.taskReport.findFirst({where,select:{id:true}});
  if(existing)await prisma.taskReport.update({where:{id:existing.id},data:{comment:data.data.description}});
  else await prisma.taskReport.create({data:{...where,reason:"Ошибка в задании",comment:data.data.description}});
  return true;
}
