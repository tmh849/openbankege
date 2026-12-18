export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 px-5 py-12">
      <p className="text-sm font-semibold text-blue-700">Платформа подготовки к ЕГЭ</p>
      <h1 className="text-3xl font-bold tracking-tight">Тренируйся. Анализируй. Улучшай результат.</h1>
      <p className="text-slate-600">
        Каркас проекта создан. На следующем этапе появятся выбор предметов, банков и настройка прорешки.
      </p>
      <form action="/api/guest" method="post">
        <button className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white" formMethod="post">
          Создать гостевой аккаунт
        </button>
      </form>
    </main>
  );
}
