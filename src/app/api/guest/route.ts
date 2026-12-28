import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { currentGuest } from "@/lib/guest";
import { createGuestToken, guestCookieName } from "@/lib/guest-token";

export async function POST(request: Request) {
  const app = z.url().parse(process.env.APP_URL);
  const origin = new URL(app).origin;
  if (request.headers.get("origin") !== origin) {
    return new Response(null, { status: 403 });
  }
  const guest = await currentGuest();
  const id = guest?.id ?? randomUUID();
  const token = await createGuestToken(id);
  if (!guest) await prisma.user.create({ data: { id } });

  const response = NextResponse.redirect(new URL("/", origin), 303);
  response.cookies.set(guestCookieName, token, {
    httpOnly: true, secure: origin.startsWith("https:"),
    sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
