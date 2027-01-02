import {createHash} from "node:crypto";
import type {PrismaClient} from "@prisma/client";
import {collection} from "../prisma/yashchenko";
import {lessons} from "./variant-three";
import {bookDiagram} from "../src/lib/book-diagrams";

const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
// Identify the exact imported text, illustration and answer key. Leave editorial changes alone.
const originals=[
  "100ba3d8ce3a8a5239eae1aa9095afcc515969d705f6d4b7c5e20ddfae4760dd",
  "868c92924d85625ad5f8ce6d411f468c4766f55a4086431e90640bbe23828cbf",
  "1db5f26bf0c465015fa91bcb8bc37887274f092c41e81090d597fc69bf1818bb",
  "72b71cb633dcce7ba209892648526fc6b59c8a83e2957517ae4760ce260283f0",
  "4c415a1f10a1317f5cd49359b88440a006c72c9064f2a70e53633bfd3a1fbcb0",
  "d86e12aba4a1adc100f9c3deeb79870bcbff9e267310ef135cb2754041a489ff",
  "86f4f0b0f854780a9348edac7d148e5cbf37b559cc1b95074ae93185f991be94",
  "2685289603469b9b4a2a74b5601bce28ff74cda517aa459505dc18060c219bf0",
  "b3dda87b3c4065aa54f3a173d01b94202ad53c3f8a3f08f09e1c9a3067b8bf06",
  "5ea68a7711dd5e57112fa9e171f711bb651855cd7d783de1a7789d200d072cbb",
  "23a0d2ef68cdc3267d832059c65c31916c301607e42add0ae1283399b843348f",
  "7180c7bbc2a921b29303378640b96b04abbb37f1fc03115efa4e939c04c613a3",
  "9ae5cbd8911a76ea670e1390e4b76c0eb36f5774bb7a8f319547738d8712a95d",
  "fbccb59b366af804df4a0847b308faaafde9d179564e4c878620e69a02a5eebe",
  "2ba607a230447b2181b41efc8fec90b2ee0d010ea70f5fc33f4bda8d302501b9",
  "04fc9728f579640eb2d0700bc0b901cb708ad9aafab254d686b7fb580e387141",
  "421cfbda89e9d66a60e5389cb8eb473d058038c8d5bc926f68d46514cf3e0010",
  "4149fb4254ffdfeb4cfa9bb566d96fba968c11c49eb36cbf9e11aa4eb2b8f623",
  "bbd127fe8cf1dd69506f4e3394c9f4c914b3cf686ec6ef8d889c82c947e3a0e0",
];

export async function installLessons(db:PrismaClient){
  const source=await db.source.findUnique({where:{slug:collection.slug}});
  if(!source)return;
  const count=await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    const tasks=await tx.task.findMany({where:{sourceId:source.id,status:"PUBLISHED",externalId:{startsWith:"ya26-v03-"}},include:{answerKey:true,taskNumber:true}});
    let changed=0;
    for(const t of tasks){
      const k=t.answerKey,n=t.taskNumber.number,i=n-1;
      const code="v03-"+String(n).padStart(2,"0");
      if(!k||t.externalId!=="ya26-"+code||!lessons[i])continue;
      if(hash(JSON.stringify([t.statementMarkdown,t.statementImages,k.correctAnswer,k.acceptedAnswers,k.solutionMarkdown,k.solutionImages]))!==originals[i])continue;
      const statementMarkdown=n===17?t.statementMarkdown.replace("около $ABPD$ можно описать","в четырёхугольник $ABPD$ можно вписать"):t.statementMarkdown;
      const lesson=lessons[i];
      if(n===17&&statementMarkdown===t.statementMarkdown)throw Error("Проверьте условие №17");
      const contentHash=hash((statementMarkdown+(Array.isArray(t.statementImages)?t.statementImages.join("|"):"")).normalize("NFC").replace(/\s+/g," "));
      await tx.task.update({where:{id:t.id,updatedAt:t.updatedAt},data:{statementMarkdown,contentHash}});
      await tx.taskAnswerKey.update({where:{id:k.id,updatedAt:k.updatedAt},data:{
        solutionMarkdown:lesson.solutionMarkdown,correctAnswer:lesson.answer,
        solutionImages:bookDiagram(code)?["diagram:"+code]:[]
      }});
      changed++;
    }
    if(changed)await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:source.id,metadata:{count:changed,format:"lessons-v03"}}});
    return changed;
  },{timeout:30000});
  console.log("Ященко · вариант 3 · обновлено разборов:",count);
}
