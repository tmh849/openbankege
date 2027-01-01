import {registerCollection} from "./yashchenko";
import {installPracticum} from "../prisma/practicum";
import {installFull} from "../prisma/full";
import {installProfile} from "./profile-bank";
import { PrismaClient, AnswerType, TaskStatus } from "@prisma/client";
import { createHash } from "node:crypto";

const prisma = new PrismaClient();
const subjects = [
  { slug: "math-profile", name: "Математика (профильный уровень)" },
  { slug: "russian", name: "Русский язык" },
];
const sources = [
  { slug: "fipi-demo", name: "Учебный банк 1", license: "Тестовые данные; не официальный контент" },
  { slug: "statgrad-demo", name: "Учебный банк 2", license: "Тестовые данные; не официальный контент" },
  { slug: "past-exams-demo", name: "Учебный банк 3", license: "Тестовые данные; не официальный контент" },
];
function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }

async function main() {
  await registerCollection(prisma);
  const subjectRows = [];
  for (const subject of subjects) subjectRows.push(await prisma.subject.upsert({
    where: { slug: subject.slug }, update: { name: subject.name, isActive: true }, create: subject,
  }));
  const sourceRows = [];
  for (const source of sources) sourceRows.push(await prisma.source.upsert({
    where: { slug: source.slug }, update: {}, create: source,
  }));

  for (const subject of subjectRows) {
    if(subject.slug==="math-profile"){await installProfile(prisma,subject.id);await installFull(prisma,subject.id);await installPracticum(prisma,subject.id); continue;}
    const number = await prisma.taskNumber.upsert({
      where: { subjectId_number: { subjectId: subject.id, number: 1 } },
      update: { title: subject.slug === "russian" ? "Орфоэпические нормы" : "Вычисления и преобразования", answerType: AnswerType.INTEGER },
      create: {
        subjectId: subject.id, number: 1,
        title: subject.slug === "russian" ? "Орфоэпические нормы" : "Вычисления и преобразования",
        topic: subject.slug === "russian" ? "Орфоэпия" : "Числа и вычисления",
        answerType: AnswerType.INTEGER,
      },
    });
    for (let bankIndex = 0; bankIndex < sourceRows.length; bankIndex++) {
      const source = sourceRows[bankIndex];
      for (let i = 1; i <= 20; i++) {
        const words = ["звонИт", "тОрты", "свЁкла", "красИвее", "каталОг", "шАрфы", "договОр", "бАнты", "алфавИт", "баловАть"];
        const wrong = ["звОнит", "тортЫ", "свеклА", "красивЕе", "катАлог", "шарфЫ", "дОговор", "бантЫ", "алфАвит", "бАловать"];
        const n = bankIndex * 20 + i - 1;
        const a = n % 10;
        const b = (a + 1 + Math.floor(n / 10)) % 10;
        const c = (a + 7) % 10;
        const choices = [wrong[b], wrong[c]];
        choices.splice(n % 3, 0, words[a]);
        const statement = "В каком слове ударение указано верно? Запишите номер. " + choices.map((w,j) => (j+1) + ") " + w).join("  ");
        const answer = String(n % 3 + 1);
        const solutionMarkdown = `Верно — ${words[a]}. В остальных словах ударение ставится так — ${words[b]}, ${words[c]}.`;
        const taskNumberId = number.id;
        const contentHash = hash(statement);
        const task = await prisma.task.upsert({
          where: { sourceId_externalId: { sourceId: source.id, externalId: `${subject.slug}-${i}` } },
          update: {},
          create: {
            subjectId: subject.id, taskNumberId, sourceId: source.id,
            externalId: `${subject.slug}-${i}`, statementMarkdown: statement,
            answerType: AnswerType.INTEGER, contentHash, status: TaskStatus.PUBLISHED,
          },
        });
        await prisma.taskAnswerKey.upsert({
          where: { taskId: task.id },
          update: {},
          create: { taskId: task.id, correctAnswer: answer, acceptedAnswers: [answer], solutionMarkdown },
        });
      }
    }
  }
  console.log("Профильная математика — 96 авторских задач и 8 заданий по материалам ЕГЭ. Русский язык — 60 задач.");
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
