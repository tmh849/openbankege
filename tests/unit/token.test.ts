import { randomUUID, randomBytes } from "node:crypto";
import { test, expect, vi, afterEach } from "vitest";
import { createGuestToken, verifyGuestToken } from "../../src/lib/guest-token";

afterEach(() => { vi.unstubAllEnvs(); vi.useRealTimers(); });

test("ID сохраняется, срок действия ограничен", async () => {
  vi.stubEnv("GUEST_TOKEN_SECRET", randomBytes(32).toString("hex"));
  vi.useFakeTimers();
  const id = randomUUID();
  const token = await createGuestToken(id);
  expect(await verifyGuestToken(token)).toBe(id);
  vi.setSystemTime(Date.now() + 31 * 86400000);
  await expect(verifyGuestToken(token)).rejects.toThrow();
});

test("подпись другого сервера не принимается", async () => {
  vi.stubEnv("GUEST_TOKEN_SECRET", randomBytes(32).toString("hex"));
  const token = await createGuestToken(randomUUID());
  vi.stubEnv("GUEST_TOKEN_SECRET", randomBytes(32).toString("hex"));
  await expect(verifyGuestToken(token)).rejects.toThrow();
});
