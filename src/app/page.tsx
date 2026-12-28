import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowRight, Layers3 } from "lucide-react";
import { currentGuest } from "@/lib/guest";
import { getCatalog, getStats } from "@/lib/catalog";
import { taskWord } from "@/lib/practice-config";
import { Button } from "@/components/ui/button";
import { SubjectIcon } from "@/components/subject-icon";
import { Stats } from "@/components/statistics";

export default async function HomePage() {
  const guest = await currentGuest();
  const [catalog, stats] = await Promise.all([getCatalog(guest?.id), guest ? getStats(guest.id) : undefined]);
  const count = catalog.counts.all.reduce((sum, row) => sum + row.count, 0);
  const recent=guest?await prisma.practiceSession.findMany({where:{userId:guest.id},orderBy:{startedAt:"desc"},take:8,
    select:{id:true,status:true,subject:{select:{name:true}},startedAt:true,timeLimitSeconds:true}}):[];
  return <>
    <div className="page-title"><div><h1>Подготовка к ЕГЭ</h1><p>Выбери задания и собери тренировку под свой темп.</p></div></div>
    {!!recent.length&&<section className="panel mb-5 p-4"><h2 className="font-semibold">Последние тренировки</h2>
      {recent.map(s=><Link className="flex flex-wrap justify-between gap-2 py-3" key={s.id} href={"/practice/run?id="+s.id}>
        <span>{s.subject.name} · {s.startedAt.toLocaleString("ru-RU")}</span>
        <strong className="text-blue-700">{s.status==="ACTIVE"&&(!s.timeLimitSeconds||Date.now()<+s.startedAt+s.timeLimitSeconds*1000)?"Продолжить":"Открыть разбор"}</strong>
      </Link>)}</section>}
    <section className="welcome-panel">
      <div className="welcome-content">
        <h2>Собери свою тренировку</h2>
        <p>Выбирай банки задач, номера и время. Тренируйся в удобном темпе.</p>
        <Button asChild size="lg" className="welcome-button"><Link href="/practice">Создать тренировку <ArrowRight/></Link></Button>
      </div>
      <div className="welcome-meta">
        <div className="welcome-count"><span>В банке сейчас</span><strong>{count}</strong><span>{taskWord(count)} для тренировки</span></div>
        <div className="welcome-count-divider"/>
        <div className="welcome-meta-row"><span>Предметы · {catalog.subjects.length}</span><span>Банки · {catalog.sources.length}</span></div>
      </div>
    </section>
    <section className="dashboard-section" aria-labelledby="subjects-title">
      <div className="section-heading"><h2 id="subjects-title">Предметы</h2><span>{catalog.subjects.length} доступно</span></div>
      <div className="subject-grid">
        {catalog.subjects.map(subject => {
          const total = catalog.counts.all.filter(r => r.subjectId === subject.id).reduce((sum,r) => sum+r.count,0);
          const numbers = new Set(catalog.counts.all.filter(r => r.subjectId === subject.id).map(r=>r.taskNumberId)).size;
          return <Link key={subject.id} className="subject-card" href={`/practice?subject=${encodeURIComponent(subject.slug)}`}>
            <SubjectIcon slug={subject.slug}/>
            <div className="subject-card-info"><h3>{subject.name}</h3><span>{total} {taskWord(total)} · {numbers} {numbers === 1 ? "номер" : "ном."}</span></div>
            <ArrowRight className="card-arrow" size={20}/>
          </Link>;
        })}
        {!catalog.subjects.length && <p className="muted">Предметы пока отсутствуют.</p>}
      </div>
      <p className="source-note"><Layers3 size={16}/> Сейчас используются авторские демонстрационные задания. Официальные банки пока не подключены.</p>
    </section>
    <section className="dashboard-section" aria-labelledby="stats-title">
      <div className="section-heading"><h2 id="stats-title">Мой прогресс</h2><Link className="text-link" href="/profile">Статистика <ArrowRight size={16}/></Link></div>
      <Stats stats={stats}/>
      {!guest && <div className="login-prompt"><span>Вход в гостевой профиль сохранит историю тренировок на этом устройстве.</span><form action="/api/guest" method="post"><Button variant="outline" type="submit">Войти как гость</Button></form></div>}
      {guest && stats?.finished === 0 && <p className="source-note">Здесь появятся данные после завершения первой тренировки.</p>}
    </section>
  </>;
}
