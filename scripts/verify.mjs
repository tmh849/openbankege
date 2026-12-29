import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
try {
  const tasks = await db.task.findMany({
    where: {
      source: { slug: { in: ["fipi-demo","statgrad-demo","past-exams-demo","profile-original","profile-guide-2025","profile-reserve-2023"] } },
      subject: { slug: { in: ["math-profile","russian"] } },
      status: "PUBLISHED",
    },
    select: { source:{select:{slug:true}},subjectId:true, sourceId:true, contentHash:true, answerKey:{select:{id:true}} },
  });
  assert.equal(tasks.length, 164);
  assert.equal(new Set(tasks.map(t => t.contentHash)).size, 164);
  assert(tasks.every(t => t.answerKey));
  const groups = Object.groupBy(tasks, t => t.subjectId + "/" + t.sourceId);
  assert.equal(Object.keys(groups).length, 6);
  for (const group of Object.values(groups)) assert.equal(group.length,({"profile-original":96,"profile-guide-2025":7,"profile-reserve-2023":1})[group[0].source.slug]??20);

  const rollback = new Error("rollback test data");
  try {
    await db.$transaction(async tx => {
      const guest = await tx.user.create({data:{}});
      const practice = await tx.practiceSession.create({data:{
        userId:guest.id, subjectId:tasks[0].subjectId, mode:"NONE",
        config:{}, status:"FINISHED", endedAt:new Date(Date.now()+1000), totalScore:0,
      }});
      // Simulate the database change after email verification. No login endpoint.
      const user = await tx.user.update({
        where:{id:guest.id}, data:{isGuest:false,email:guest.id+"@example.invalid",
          emailVerified:new Date(),convertedAt:new Date()},include:{sessions:true},
      });
      assert.equal(user.sessions[0].id, practice.id);
      throw rollback;
    });
  } catch (error) {
    if (error !== rollback) throw error;
  }
  console.log("164 unique tasks, 6 groups, 164 keys, guest history preserved");
} finally {
  await db.$disconnect();
}
