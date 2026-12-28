"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentGuest } from "./guest";
import { prisma } from "./prisma";

export async function deleteTraining(value:string) {
  const guest=await currentGuest();
  const id=z.uuid().safeParse(value);
  if(!guest||!id.success)return false;
  const result=await prisma.practiceSession.deleteMany({
    where:{id:id.data,userId:guest.id,status:{in:["FINISHED","EXPIRED"]}}
  });
  if(!result.count)return false;
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/practice/run");
  return true;
}
