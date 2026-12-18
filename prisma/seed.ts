import { PrismaClient, AnswerType, TaskStatus } from "@prisma/client";
import { createHash } from "node:crypto";

const prisma = new PrismaClient();
const subjects = [
  { slug: "math-profile", name: "Математика (профильный уровень)" },
  { slug: "russian", name: "Русский язык" },
];
const sources = [
  { slug: "fipi-demo", name: "ФИПИ — демонстрационный банк", license: "Тестовые данные; не официальный контент" },
  { slug: "statgrad-demo", name: "СтатГрад — демонстрационный банк", license: "Тестовые данные; не официальный контент" },
  { slug: "past-exams-demo", name: "ЕГЭ прошлых лет — демонстрационный банк", license: "Тестовые данные; не официальный контент" },
];
function hash(value: string) { return createHash("sha256").update(value).digest("hex"); }

async function main() {
  const subjectRows = [];
  for (const subject of subjects) subjectRows.push(await prisma.subject.upsert({
    where: { slug: subject.slug }, update: { name: subject.name, isActive: true }, create: subject,
  }));
  const sourceRows = [];
  for (const source of sources) sourceRows.push(await prisma.source.upsert({
    where: { slug: source.slug }, update: { name: source.name, license: source.license, isActive: true }, create: source,
  }));

  for (const subject of subjectRows) {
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
        const statement = subject.slug === "russian"
          ? `Тестовая задача ${i}. Выберите слово, в котором верно поставлено ударение. (Демонстрационный контент.)`
          : `Тестовая задача ${i}. Вычислите значение выражения ${i} + ${bankIndex + 2}. (Демонстрационный контент.)`;
        const answer = subject.slug === "russian" ? "1" : String(i + bankIndex + 2);
        const contentHash = hash(`${subject.slug}:${source.slug}:${i}:${statement}`);
        const task = await prisma.task.upsert({
          where: { sourceId_externalId: { sourceId: source.id, externalId: `${subject.slug}-${i}` } },
          update: { statementMarkdown: statement, contentHash, status: TaskStatus.PUBLISHED },
          create: {
            subjectId: subject.id, taskNumberId: number.id, sourceId: source.id,
            externalId: `${subject.slug}-${i}`, statementMarkdown: statement,
            answerType: AnswerType.INTEGER, contentHash, status: TaskStatus.PUBLISHED,
          },
        });
        await prisma.taskAnswerKey.upsert({
          where: { taskId: task.id },
          update: { correctAnswer: answer, acceptedAnswers: [answer], solutionMarkdown: `Демонстрационный разбор: ответ ${answer}.` },
          create: { taskId: task.id, correctAnswer: answer, acceptedAnswers: [answer], solutionMarkdown: `Демонстрационный разбор: ответ ${answer}.` },
        });
      }
    }
  }
  console.log(`Seed complete: ${subjectRows.length} subjects, ${sourceRows.length} banks, ${subjectRows.length * sourceRows.length * 20} demo tasks.`);
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
