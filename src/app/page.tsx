import { currentGuest } from "@/lib/guest";
import { prisma } from "@/lib/prisma";

export default async function HomePage() {
  const guest = await currentGuest();
  const finished = guest ? await prisma.practiceSession.count({
    where: { userId: guest.id, status: { in: ["FINISHED", "EXPIRED"] } }
  }) : 0;
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-5 py-10">
      <header className="mb-6 flex items-center gap-3 font-bold">
        <span className="rounded-xl bg-blue-700 p-3 text-white">ЕГЭ</span> Открытый банк
      </header>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
        <h1 className="text-3xl font-bold tracking-tight">
          {guest ? "Гость №" + guest.id.slice(0,8) : "Вход без регистрации"}
        </h1>
        {guest && <p className="mt-5 rounded-xl bg-blue-50 p-4 text-blue-900">Завершено тренировок — {finished}</p>}
        <p className="my-5 leading-relaxed text-slate-600">
          Прогресс хранится на сервере. Этот браузер узнает вас по cookie в течение 30 дней после входа. Если удалить cookie, доступ к истории потеряется.
        </p>
        <form action="/api/guest" method="post">
          <button className="w-full rounded-xl bg-blue-700 px-4 py-4 font-semibold text-white hover:bg-blue-800">
            {guest ? "Продлить вход на 30 дней" : "Войти как гость"}
          </button>
        </form>
      </section>
      <p className="mt-5 text-sm text-slate-500">Тестовая версия · Тренировки появятся позже</p>
    </main>
  );
}
