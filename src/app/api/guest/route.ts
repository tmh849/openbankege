import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createGuestToken, guestCookieName, verifyGuestToken } from "@/lib/guest-token";

const responseSchema = z.object({ ok: z.literal(true), guest: z.literal(true) });

export async function POST() {
  const cookieStore = await cookies();
  const existing = cookieStore.get(guestCookieName)?.value;

  if (existing) {
    const existingUserId = await verifyGuestToken(existing).catch(() => null);
    if (existingUserId) {
      const user = await prisma.user.findFirst({
        where: { id: existingUserId, isGuest: true },
        select: { id: true },
      });
      if (user) return NextResponse.json(responseSchema.parse({ ok: true, guest: true }));
    }
  }

  const user = await prisma.user.create({ data: { isGuest: true, role: "STUDENT" }, select: { id: true } });
  const token = await createGuestToken(user.id);
  const response = NextResponse.json(responseSchema.parse({ ok: true, guest: true }));

  response.cookies.set(guestCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}
