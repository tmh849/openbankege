import Link from "next/link";
import { ArrowLeft, ArrowRight, UserRound } from "lucide-react";
import { z } from "zod";
import { currentGuest } from "@/lib/guest";
import { getCatalog } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Builder } from "@/components/practice/builder";

export default async function PracticePage({searchParams}: {searchParams: Promise<{subject?: string | string[]}>}) {
  const params = await searchParams;
  const parsed = z.string().regex(/^[a-z0-9-]{1,100}$/).safeParse(params.subject);
  const subject = parsed.success ? parsed.data : undefined;
  const guest = await currentGuest();
  if (!guest) return <>
    <Link href="/" className="back-link"><ArrowLeft size={17}/> На главную</Link>
    <div className="page-title"><div><h1>Новая тренировка</h1><p>Выбери параметры и подготовь подборку задач.</p></div></div>
    <section className="panel sign-in-panel">
      <span className="avatar profile-avatar"><UserRound size={28}/></span>
      <h2>Продолжи как гость</h2><p>Создадим профиль для этого браузера, чтобы сохранять результаты. Email и пароль не нужны.</p>
      <form action={`/api/guest?next=practice${subject ? "&subject=" + encodeURIComponent(subject) : ""}`} method="post"><Button size="lg">Войти как гость <ArrowRight/></Button></form>
    </section>
  </>;
  const catalog = await getCatalog(guest.id);
  return <Builder key={subject ?? "default"} catalog={catalog} initialSubject={subject}/>;
}
