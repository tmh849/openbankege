import type {PrismaClient} from "@prisma/client";

export const collection={slug:"yashchenko-2027",name:"Сборник Ященко 2026",
  description:"Локальный импорт заданий. Год издания указан в каждом варианте."};
export async function registerCollection(db:PrismaClient){
  await db.source.upsert({where:{slug:collection.slug},update:{name:collection.name},create:collection});
}
