import {fourth,fifth} from "./next-lessons";
import {createHash} from "node:crypto";
import type {PrismaClient} from "@prisma/client";
import {collection} from "../prisma/yashchenko";
import {lessons} from "./variant-three";
import {bookDiagram} from "../src/lib/book-diagrams";

const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
// Identify the exact imported text, illustration and answer key. Leave editorial changes alone.
const originals:Record<string,string[]>={v03:[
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
],v04:[
  "8084c3cc5a103a8f2cff82b4f857e79f8d95c90f985fab0d1a5ba94d9543e740",
  "a3eb7045b670a1bb94b3a64d18ec7e0e23d13b7ab4d2e42dabd0b71592ece4dc",
  "265e71cc828154654e85a67fd2c02601f40e455c5d966af82a4de78de3f69dff",
  "6ea7eb138b011174525e8745b5644509e63844eb9d73898f08c661639956c38c",
  "747a488171cca7e6ffd0488ad05faa6c25fe0d84939abe37520df9ac0537941f",
  "eec395fe7574f6c2cb594c9bbdadf4bb78b1cafc0124062378187d33f377d196",
  "622b1ea10a77db9b87fc5da40e403e77d9557b288126780a31c959980f73e7c7",
  "fd4f48110d828830fddb6c1d9c96bbd95ac5192985bc2d6dd55e16a134d9b41e",
  "1c694a656f7c5a70003abbe71615c3c575adc43835a266a974b0610f67fb1dc9",
  "d126204c2448a48679bf00836c0e4bb14ad60a04c74ac0333294ba489437a6fe",
  "4fb5e298a05d8fbd63477f3394c040b1e3d9381daba201a9f2b99c2d2c354997",
  "0f815278bd7f0c90c36655bc5a1916ff41d844d54a73dad24f6ae182e17d82d8",
  "fe55935e09b6b586bd6695f651b9c96083a2a16f88d138a3dff844496347225d",
  "8548ef7508194b29d7425ae1f8df509652862040c78c0d9e35a11adc1e50f267",
  "f91a99a72eb15aad5fba4d7b15c825099fba5bc944e902aae632cf3f96b6bd7c",
  "df80ab098c8697129ea891b9233ad89f3f8bdfb67ae4dec056033067204dfbd1",
  "00b16f99107d95ed070a143c2cf485a4035983f821d128e65a283e6c6150af0b",
  "a6264de8812f257f29c3bcf1bc347b320f8721bfe36a29fbf76024327709e050",
  "ac917d5eaa4b5cde5727dbe6c54c9986477327a3aa1c977c0b7f2c4891a5fc32"
],v05:[
  "66b416f6d7f12a788de5347401bd5b4392f733316e94e7b7a78578c3919ef2a6",
  "adc720086ecb2216eef232bb7d2573379639c301bd63a391811bbdd1d498910b",
  "443543bdf3412478396a15a3f48d6c24eeea3c89b8cc934cbca7cc9a73a30f8c",
  "fc82929c470b59da1d6f6cfe73cf3c0a393a7e621852278d9ff6665417013b63",
  "fa1df7c97c535f39dd8dc83395a55d3120c65b89ec534a45dd1ae64deb6a4830",
  "966ec3cddda17249f41e5ef9cc3cce2880f39261242c3a162573fe2bcfd8a0c2",
  "0a40da2d6a10382c5e083cc441c982acc271bf3e342fcd5e9220811d8dc0b0f8",
  "c58594c1b5b3bee36c20db255a9e5cedb0486f1f16d66d110b5d32561aade476",
  "3f2ff02a007e8f6594ec32ff5c5654f80461014fd129e9be7f669ea5991912fd",
  "5c0631a06ee9bf67f961fe740be85c3f329c94dbc2b97be4f4f3d09dc6501632",
  "240d2a76c8757cdfe11cc449f1cd109efe36ea61cb0e521a10eef4c4eaf29d83",
  "d1821dc86377c6b0a8145e05f354868d353395405529f16a6a38c3ce7c096670",
  "d3db72cca97bebe598df7a017cd9fb803502e5f8c138ec0cf6a869586d9fa307",
  "1cd6863d4140163a6ae4c04d8e447e2572b299b79195078433c8cd78c2b1f266",
  "c347c1ff9c7945acdbbab13a65bdbe0b4830a9eea39b288f35876fc6573f1651",
  "c4b4e4a64c27734a17e288aca58b8d61a726acc46fee25484c75b7be346b08fb",
  "90d41c2edbefd071a08184b7c2448457273cc1235c8ed1980d34b7db1b4cb786",
  "56bfaeff536e434c2f350f97fb6ba55ed073de7ef9ca5395cb549ef38d6ad051",
  "250bcd5bfed52763930ca5e7335ea2d1fd3a0d14a4966f0249927c39c3a7f7b5"
]};
const books:Record<string,typeof fourth>={v03:lessons,v04:fourth,v05:fifth};

export async function installLessons(db:PrismaClient){
  const source=await db.source.findUnique({where:{slug:collection.slug}});
  if(!source)return;
  const count=await db.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(421071)`;
    const tasks=await tx.task.findMany({where:{sourceId:source.id,status:"PUBLISHED",OR:Object.keys(books).map(v=>({externalId:{startsWith:"ya26-"+v+"-"}}))},include:{answerKey:true,taskNumber:true}});
    let changed=0;
    for(const t of tasks){
      const k=t.answerKey,n=t.taskNumber.number,i=n-1;
      const variant=t.externalId?.slice(5,8)??"";
      const code=variant+"-"+String(n).padStart(2,"0");
      if(!k||t.externalId!=="ya26-"+code||!books[variant]?.[i])continue;
      if(hash(JSON.stringify([t.statementMarkdown,t.statementImages,k.correctAnswer,k.acceptedAnswers,k.solutionMarkdown,k.solutionImages]))!==originals[variant][i])continue;
      const correctWording=code==="v03-17";
      const statementMarkdown=correctWording?t.statementMarkdown.replace("около $ABPD$ можно описать","в четырёхугольник $ABPD$ можно вписать"):t.statementMarkdown;
      const lesson=books[variant][i];
      if(correctWording&&statementMarkdown===t.statementMarkdown)throw Error("Проверьте условие №17");
      const contentHash=hash((statementMarkdown+(Array.isArray(t.statementImages)?t.statementImages.join("|"):"")).normalize("NFC").replace(/\s+/g," "));
      await tx.task.update({where:{id:t.id,updatedAt:t.updatedAt},data:{statementMarkdown,contentHash}});
      await tx.taskAnswerKey.update({where:{id:k.id,updatedAt:k.updatedAt},data:{
        solutionMarkdown:lesson.solutionMarkdown,correctAnswer:lesson.answer,
        solutionImages:bookDiagram(code)?["diagram:"+code]:[]
      }});
      changed++;
    }
    if(changed)await tx.auditLog.create({data:{action:"IMPORT",entityType:"Source",entityId:source.id,metadata:{count:changed,format:"lessons-v03-v05"}}});
    return changed;
  },{timeout:30000});
  console.log("Ященко · варианты 3–5 · обновлено разборов:",count);
}
