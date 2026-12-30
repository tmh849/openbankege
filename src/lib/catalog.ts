import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import { filters, type Catalog, type CountRow, type HistoryFilter } from "@/lib/practice-config";

export async function getCatalog(userId?: string): Promise<Catalog> {
  const [subjects, sources] = await Promise.all([
    prisma.subject.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true, taskNumbers: {
        orderBy: { number: "asc" }, select: { id: true, number: true, title: true, topic: true },
      }},
    }),
    prisma.source.findMany({
      where: { isActive: true }, orderBy: { name: "asc" },
      select: { id: true, slug: true, name: true },
    }),
  ]);

  const group = async (where: Prisma.TaskWhereInput): Promise<CountRow[]> => {
    const rows = await prisma.task.groupBy({
      by: ["subjectId", "sourceId", "taskNumberId", "subtype"], where, _count: { _all: true },
    });
    return rows.map(({ subjectId, sourceId, taskNumberId, subtype, _count }) => ({subjectId, sourceId, taskNumberId, subtype, count: _count._all}));
  };
  const all = await group(eligible(userId,"all"));
  const counts = userId
    ? Object.fromEntries(await Promise.all(filters.map(async filter => [filter, filter === "all" ? all : await group(eligible(userId,filter))] as const))) as Catalog["counts"]
    : { all, excludeCorrect: all, mistakes: [], new: all };
  return { subjects, sources, counts };
}

export async function getStats(userId: string) {
  const session: Prisma.PracticeSessionWhereInput = { userId, status: { in: ["FINISHED", "EXPIRED"] } };
  const [finished, answered, graded, correct] = await Promise.all([
    prisma.practiceSession.count({ where: session }),
    prisma.sessionTask.count({ where: { session, attempts: { some: { answeredAt: { not: null } } } } }),
    prisma.sessionTask.count({ where: { session, attempts: { some: { isCorrect: { not: null } } } } }),
    prisma.sessionTask.count({ where: { session, attempts: { some: { isCorrect: true } } } }),
  ]);
  return { finished, answered, percent: graded > 0 ? Math.round(correct / graded * 100) : null };
}

export function eligible(userId: string | undefined, filter: HistoryFilter): Prisma.TaskWhereInput {
  const base: Prisma.TaskWhereInput = {
    status: "PUBLISHED", taskNumber:{isPartTwo:false}, subject: { isActive: true }, source: { isActive: true },
    answerKey: { is: { solutionMarkdown: { not: "" } } },
  };
  const relevantSession: Prisma.PracticeSessionWhereInput = {
    userId, status: { in: ["FINISHED", "EXPIRED"] },
  };
  const graded = (isCorrect: boolean): Prisma.SessionTaskWhereInput => ({
    session: relevantSession,
    attempts: { some: { isCorrect } },
  });
  const condition: Record<HistoryFilter, Prisma.TaskWhereInput> = {
    all: {},
    excludeCorrect: { sessionTasks: { none: graded(true) } },
    mistakes: { sessionTasks: { some: graded(false) } },
    new: { sessionTasks: { none: { session: { userId }, state: { not: "NOT_OPENED" } } } },
  };
  return { AND: [base, condition[filter]] };
}
