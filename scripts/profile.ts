import {PrismaClient} from "@prisma/client";
import {installProfile} from "../prisma/profile-bank";
const db=new PrismaClient();
async function main(){
  const subject=await db.subject.findUniqueOrThrow({where:{slug:"math-profile"}});
  await installProfile(db,subject.id,true);
  console.log("Профильная математика · номера 1–19 и подтипы обновлены");
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>db.$disconnect());
