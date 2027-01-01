import {registerCollection} from "../prisma/yashchenko";
import {installPracticum} from "../prisma/practicum";
import {installFull} from "../prisma/full";
import {PrismaClient} from "@prisma/client";
import {installProfile} from "../prisma/profile-bank";
const db=new PrismaClient();
async function main(){
  await registerCollection(db);
  const subject=await db.subject.findUniqueOrThrow({where:{slug:"math-profile"}});
  await installProfile(db,subject.id,true);
  await installFull(db,subject.id);
  console.log("Практикум · добавлено задач",await installPracticum(db,subject.id));
  console.log("Профильная математика · номера 1–19 и подтипы обновлены");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
