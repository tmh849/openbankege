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
    const mathNumbers = subject.slug === "math-profile"
      ? await Promise.all([
        { number: 2, title: "Линейные уравнения", topic: "Алгебра" },
        { number: 3, title: "Проценты", topic: "Вычисления" },
      ].map(({ number, title, topic }) => prisma.taskNumber.upsert({
        where: { subjectId_number: { subjectId: subject.id, number } },
        update: { title, topic, answerType: AnswerType.INTEGER },
        create: { subjectId: subject.id, number, title, topic, answerType: AnswerType.INTEGER },
      })))
      : [];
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
        const russian = subject.slug === "russian";
        let statement = russian
          ? "В каком слове ударение указано верно? Запишите номер. " + choices.map((w,j) => (j+1) + ") " + w).join("  ")
          : `Вычислите (${i} + ${bankIndex+2}) × ${bankIndex+3}.`;
        let answer = String(russian ? n % 3 + 1 : (i+bankIndex+2)*(bankIndex+3));
        let solutionMarkdown = russian
          ? `Верно — ${words[a]}. В остальных словах ударение ставится так — ${words[b]}, ${words[c]}.`
          : `Сначала складываем числа в скобках и получаем ${i+bankIndex+2}. Умножаем на ${bankIndex+3} и получаем ${answer}.`;
        let taskNumberId = number.id;
        if (!russian && i >= 9 && i <= 14) {
          taskNumberId = mathNumbers[0].id;
          const coefficient = bankIndex + 2;
          const offset = i + bankIndex;
          const x = i * 2 + bankIndex;
          const rhs = coefficient * x + offset;
          statement = `Решите уравнение ${coefficient}x + ${offset} = ${rhs}.`;
          answer = String(x);
          solutionMarkdown = `Перенесём ${offset} в правую часть: ${coefficient}x = ${rhs - offset}. Разделим обе части на ${coefficient}: x = ${answer}.`;
        } else if (!russian && i >= 15) {
          taskNumberId = mathNumbers[1].id;
          const percent = 5 * (bankIndex + 1);
          const base = i * 100;
          statement = `Найдите ${percent}% от числа ${base}.`;
          answer = String(base * percent / 100);
          solutionMarkdown = `Разделим ${base} на 100 и умножим на ${percent}. Получим ${answer}.`;
        }
        const contentHash = hash(statement);
        const task = await prisma.task.upsert({
          where: { sourceId_externalId: { sourceId: source.id, externalId: `${subject.slug}-${i}` } },
          update: { taskNumberId, statementMarkdown: statement, contentHash, status: TaskStatus.PUBLISHED },
          create: {
            subjectId: subject.id, taskNumberId, sourceId: source.id,
            externalId: `${subject.slug}-${i}`, statementMarkdown: statement,
            answerType: AnswerType.INTEGER, contentHash, status: TaskStatus.PUBLISHED,
          },
        });
        await prisma.taskAnswerKey.upsert({
          where: { taskId: task.id },
          update: { correctAnswer: answer, acceptedAnswers: [answer], solutionMarkdown },
          create: { taskId: task.id, correctAnswer: answer, acceptedAnswers: [answer], solutionMarkdown },
        });
      }
    }
  }
  console.log(`Seed complete: ${subjectRows.length} subjects, ${sourceRows.length} banks, ${subjectRows.length * sourceRows.length * 20} demo tasks.`);
}
main().catch((error: unknown) => { console.error(error); process.exitCode = 1; }).finally(async () => prisma.$disconnect());
