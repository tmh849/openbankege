import {test,expect} from "@playwright/test";

test("дроби, построения и шаги решения на узком экране",async({page})=>{
  test.setTimeout(110000);
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  await page.goto("/practice?subject=math-profile");
  await button("Войти как гость").click();
  await page.getByRole("checkbox",{name:/Полные варианты/}).check();
  await button("Далее").click();
  for(const [n,kind] of [[12,"Неравенство средних"],[14,"Площадь диагонального сечения"]] as const){
    await page.getByLabel("Подтип задания №"+n,{exact:true}).selectOption(kind);
    await page.getByLabel("Количество задач №"+n,{exact:true}).fill("1");
  }
  await button("Далее").click();
  await button("Далее").click();
  await button("Начать тренировку").click();
  await expect(page.locator("article .mfrac").first()).toBeVisible();
  async function checkLayout(){
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
    expect(await page.locator("article .task-formula:visible").evaluateAll(nodes=>nodes.every(node=>{
      const css=getComputedStyle(node);
      const box=node.closest("article")!.getBoundingClientRect();
      return css.overflowX==="visible"&&css.overflowY==="visible"&&Array.from(node.querySelectorAll(".katex-html > .base")).every(b=>{
        const r=b.getBoundingClientRect();
        return r.left>=box.left-1&&r.right<=box.right+1;
      });
    }))).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  await checkLayout();
  await button("Далее").click();
  await expect(page.getByText(/В прямоугольном параллелепипеде/)).toBeVisible();
  await expect(page.locator("img[src^='data:image/svg']")).toHaveCount(0);
  await checkLayout();
  await button("Завершить").click();
  await page.getByRole("dialog",{name:"Не все задачи решены"}).getByRole("button",{name:"Завершить"}).click();
  await button("Решение задачи 2").click();
  await expect(page.getByText(/Шаг 5/)).toBeVisible();
  const figure=button("Увеличить чертёж решения");
  await expect.poll(()=>figure.locator("img").evaluate(e=>(e as HTMLImageElement).naturalWidth)).toBe(480);
  await checkLayout();
  await figure.click();
  await button("Закрыть чертёж").click();
  await page.setViewportSize({width:320,height:680});
  await checkLayout();
  await page.setViewportSize({width:1280,height:840});
  await checkLayout();
});
