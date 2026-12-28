import { CheckCircle2, ListChecks, Target } from "lucide-react";
import type { getStats } from "@/lib/catalog";

export function Stats({ stats }: { stats?: Awaited<ReturnType<typeof getStats>> }) {
  const items = [
    { label: "Тренировки", value: stats?.finished ?? "—", Icon: ListChecks },
    { label: "Решено задач", value: stats?.answered ?? "—", Icon: CheckCircle2 },
    { label: "Верных ответов", value: stats?.percent == null ? "—" : stats.percent + "%", Icon: Target },
  ];
  return <div className="stats-grid">
    {items.map(({label, value, Icon}) => <div className="stat-card" key={label}>
      <Icon aria-hidden="true" size={20} strokeWidth={1.8}/><strong>{value}</strong><span>{label}</span>
    </div>)}
  </div>;
}
