import { startPractice } from "@/lib/session";
import { NextResponse } from "next/server";
import { currentGuest } from "@/lib/guest";
import { getCatalog } from "@/lib/catalog";
import { practiceConfigSchema, validateAvailability } from "@/lib/practice-config";

export async function POST(request: Request) {
  const app = process.env.APP_URL;
  const response = (data: object, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (!app || request.headers.get("origin") !== new URL(app).origin) return response({ error: "Запрос отклонён." }, 403);
  const guest = await currentGuest();
  if (!guest) return response({ error: "Гостевой вход истёк. Войдите снова." }, 401);
  const raw = await request.text();
  if (raw.length > 65000) return response({ error: "Слишком большой запрос." }, 413);
  let candidate: unknown;
  try { candidate = JSON.parse(raw); } catch { return response({ error: "Некорректный запрос." }, 400); }
  const parsed = practiceConfigSchema.safeParse(candidate);
  if (!parsed.success) return response({ error: "Проверьте настройки тренировки." }, 400);
  const catalog = await getCatalog(guest.id);
  const error = validateAvailability(catalog, parsed.data);
  if (error) return response({ error }, 409);

  if (parsed.data.feedback !== "end") return response({error:"Доступна проверка в конце."},400);
  const id = await startPractice(guest.id, parsed.data);
  if (!id) return response({error:"Количество задач изменилось. Обнови страницу."},409);
  return response({ok:true,id,config:parsed.data});
}
