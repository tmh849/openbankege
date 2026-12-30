import {test,expect} from "@playwright/test";

test("Практикум — выбор подтипа и самопроверка после завершения",async({page})=>{
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/practice?subject=math-profile");
  await button("Войти как гость").click();
  await page.getByRole("checkbox",{name:/Практикум · профиль/}).check();
  await button("Далее").click();
  await page.getByLabel("Подтип задания №17",{exact:true}).selectOption("Диагонали трапеции и подобие");
  await page.getByLabel("Количество задач №17",{exact:true}).fill("1");
  await button("Далее").click();
  await button("Далее").click();
  await button("Начать тренировку").click();
  await expect(page.locator("article")).toContainText(/трапеци/i);
  await expect(page.getByText(/Критерии самопроверки/)).toHaveCount(0);
  await expect(page.locator("img[src^='data:image/svg']")).toHaveCount(0);
  await button("Завершить").click();
  await button("Решение задачи 1").click();
  await expect(page.getByText(/Критерии самопроверки/).first()).toBeVisible();
  await expect(button("Увеличить чертёж решения")).toBeVisible();
  await expect(page.locator(".katex-error")).toHaveCount(0);
});
