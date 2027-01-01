import { z } from "zod";

export const filters = ["all", "excludeCorrect", "mistakes", "new"] as const;
export type HistoryFilter = (typeof filters)[number];
export type CatalogSource = { id: string; slug: string; name: string };
export type CatalogNumber = { id: string; number: number; title: string; topic: string | null };
export type CatalogSubject = { id: string; slug: string; name: string; taskNumbers: CatalogNumber[] };
export type CountRow = { subjectId: string; sourceId: string; taskNumberId: string; subtype?:string|null; count: number };
export type Catalog = { originals?:number[]; subjects: CatalogSubject[]; sources: CatalogSource[]; counts: Record<HistoryFilter, CountRow[]> };

export const practiceConfigSchema = z.strictObject({
  subjectId: z.uuid(),original:z.int().min(1).max(36).optional(),
  sourceIds: z.array(z.uuid()).min(1).max(200).refine(ids => new Set(ids).size === ids.length, "Выберите уникальные банки"),
  quantities: z.array(z.strictObject({ taskNumberId: z.uuid(), subtype:z.string().trim().min(1).max(200).optional(), count: z.number().int().positive().max(100000) }))
    .min(1).max(200).refine(rows => new Set(rows.map(r => r.taskNumberId)).size === rows.length, "Номера заданий повторяются"),
  timeMode: z.enum(["LIMIT", "STOPWATCH", "NONE"]),
  timeLimitMinutes: z.number().int().min(1).max(1440).nullable(),
  order: z.enum(["number", "shuffle"]),
  filter: z.enum(filters),
  feedback: z.enum(["end", "immediate"]),
}).refine(c => c.timeMode === "LIMIT" ? c.timeLimitMinutes !== null : c.timeLimitMinutes === null, {
  message: "Укажите лимит времени только в режиме таймера", path: ["timeLimitMinutes"],
});

export type PracticeConfig = z.infer<typeof practiceConfigSchema>;

export function bankCount(catalog: Catalog, subjectId: string, sourceId: string, filter: HistoryFilter = "all") {
  return catalog.counts[filter].reduce((total, row) => total + (row.subjectId === subjectId && row.sourceId === sourceId ? row.count : 0), 0);
}

export function numberCount(catalog: Catalog, subjectId: string, sourceIds: string[], taskNumberId: string, filter: HistoryFilter, subtype?:string) {
  const selected = new Set(sourceIds);
  return catalog.counts[filter].reduce((total, row) => total + (
    row.subjectId === subjectId && selected.has(row.sourceId) && row.taskNumberId === taskNumberId && (!subtype || subtype===row.subtype) ? row.count : 0), 0);
}

export function validateAvailability(catalog: Catalog, config: PracticeConfig): string | null {
  const subject = catalog.subjects.find(s => s.id === config.subjectId);
  if (!subject) return "Этот предмет недоступен.";
  if (config.sourceIds.some(id => !catalog.sources.some(s => s.id === id) || bankCount(catalog, config.subjectId, id) === 0)) {
    return "Один из выбранных банков недоступен для этого предмета.";
  }
  if(config.original && (subject.slug!=="math-profile" || !catalog.originals?.includes(config.original) ||
    config.sourceIds.length!==1 || !catalog.sources.some(s=>s.id===config.sourceIds[0]&&s.slug==="yashchenko-2027") ||
    config.order!=="number" || config.filter!=="all" || config.quantities.length!==19 ||
    config.quantities.some(q=>q.count!==1||q.subtype)))return "Вариант недоступен. Обновите список банков.";
  for (const row of config.quantities) {
    const number = subject.taskNumbers.find(n => n.id === row.taskNumberId);
    if (!number) return "Номер задания не относится к выбранному предмету.";
    const max = numberCount(catalog, config.subjectId, config.sourceIds, row.taskNumberId, config.filter,row.subtype);
    if (row.count > max) return `Для задания №${number.number} доступно только ${max}. Вернитесь к настройке количества.`;
  }
  return null;
}

export const filterLabels: Record<HistoryFilter, string> = {
  all: "Все задачи",
  excludeCorrect: "Исключить решённые верно",
  mistakes: "Только задачи с ошибками",
  new: "Только новые",
};
export const timeLabels = { LIMIT: "Таймер", STOPWATCH: "Секундомер", NONE: "Без времени" } as const;

export function describeTime(mode: PracticeConfig["timeMode"], minutes: number | null) {
  if (mode !== "LIMIT" || !minutes) return timeLabels[mode];
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} ч` : "", rest ? `${rest} мин` : ""].filter(Boolean).join(" ");
}

export function taskWord(count: number) {
  return count % 100 >= 11 && count % 100 <= 14 ? "задач" : count % 10 === 1 ? "задача" : [2,3,4].includes(count % 10) ? "задачи" : "задач";
}
