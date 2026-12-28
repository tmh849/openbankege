import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { guestCookieName, verifyGuestToken } from "./guest-token";

export async function currentGuest() {
  const token = (await cookies()).get(guestCookieName)?.value;
  const id = token && await verifyGuestToken(token).catch(() => null);
  if (!id) return null;
  return prisma.user.findFirst({
    where: { id, isGuest: true, role: "STUDENT" },
    select: { id: true },
  });
}
