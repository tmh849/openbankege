import { History } from "@/components/history";
import Link from "next/link";
import { ArrowRight, UserRound, ShieldCheck } from "lucide-react";
import { currentGuest } from "@/lib/guest";
import { getStats } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Stats } from "@/components/statistics";

export default async function ProfilePage() {
  const guest = await currentGuest();
  const stats = guest ? await getStats(guest.id) : undefined;
  return <>
    <div className="page-title"><div><h1>Моя статистика</h1><p>Личный прогресс подготовки.</p></div></div>
    <section className="profile-card panel">
      <span className="avatar profile-avatar"><UserRound size={27}/></span>
      <div className="profile-info"><h2>{guest ? "Гость №" + guest.id.slice(0,8) : "Вход без регистрации"}</h2><p>{guest ? "Гостевой профиль" : "Создай профиль, чтобы сохранять прогресс"}</p></div>
      <form action="/api/guest?next=profile" method="post"><Button variant={guest ? "outline" : "default"}>{guest ? "Продлить вход на 30 дней" : "Войти как гость"}</Button></form>
    </section>
    <div className="profile-security"><ShieldCheck size={19}/><p>Прогресс хранится на сервере. Гостевой доступ действует 30 дней с последнего входа или продления. Очистка cookie приведёт к потере доступа к этому профилю.</p></div>
    <section className="dashboard-section"><div className="section-heading"><h2>Общий прогресс</h2></div><Stats stats={stats}/></section>
    <section className="dashboard-section"><div className="section-heading"><h2>История тренировок</h2></div>
      {guest&&stats?.finished?<History userId={guest.id}/>:<div className="panel empty-panel"><h3>{guest ? "Пока нет завершённых тренировок" : "Войди, чтобы сохранять историю"}</h3><p>Подбери задания для своей тренировки.</p><Button asChild><Link href="/practice">Создать тренировку <ArrowRight/></Link></Button></div>}
    </section>
  </>;
}
