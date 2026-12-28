import { z } from "zod";
import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = "ege_guest";
const ISSUER = "ege-platform";
const AUDIENCE = "ege-platform-web";

function secretKey() {
  const value = process.env.GUEST_TOKEN_SECRET;
  if (!value || value.startsWith("replace-with-") || value.length < 32) throw new Error("GUEST_TOKEN_SECRET must contain at least 32 characters");
  return new TextEncoder().encode(value);
}

export async function createGuestToken(userId: string) {
  return new SignJWT({ sub: userId, kind: "guest" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secretKey());
}

export async function verifyGuestToken(token: string) {
  const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"], requiredClaims: ["exp"], issuer: ISSUER, audience: AUDIENCE });
  if (payload.kind !== "guest" || typeof payload.sub !== "string") return null;
  return z.uuid().parse(payload.sub);
}

export const guestCookieName = COOKIE_NAME;
