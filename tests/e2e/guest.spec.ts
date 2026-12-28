import { test, expect } from "@playwright/test";

test("гость сохраняется при перезагрузке и продлении", async ({page,context}) => {
  await page.goto("/");
  await page.getByText("Войти как гость").click();
  const heading = page.locator("h1");
  await expect(heading).toHaveText(/^Гость №[a-f0-9]{8}$/);
  const title = await heading.innerText();
  expect((await context.cookies()).find(c=>c.name === "ege_guest")?.httpOnly).toBe(true);
  await page.reload();
  await expect(heading).toHaveText(title);
  await page.getByText("Продлить вход на 30 дней").click();
  await expect(heading).toHaveText(title);
  await context.clearCookies();
  await page.reload();
  await expect(heading).toHaveText("Вход без регистрации");
});

test("чужой Origin отклоняется", async ({request}) => {
  const res = await request.post("/api/guest",{headers:{Origin:"https://example.org"}});
  expect(res.status()).toBe(403);
});
