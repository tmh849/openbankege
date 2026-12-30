import {expect,test} from "vitest";
import katex from "katex";
import {practicum} from "../../prisma/practicum";
import {completeBank} from "../../prisma/full";
import {training,guide,reserve} from "../../prisma/profile-bank";
import {profile} from "../../src/lib/math-profile";
import {workedSolution} from "../../src/lib/worked-solution";

const tasks=practicum();
test("В практикуме 68 подтипов без повторяющихся условий",()=>{
  const statements=new Set([...training(),...guide(),reserve,...completeBank()].map(t=>t.statement.trim()));
  expect(tasks).toHaveLength(544);
  for(const t of tasks){
    expect(statements.has(t.statement.trim())).toBe(false);
    statements.add(t.statement.trim());
    expect(t.solution.split("• ").length-1).toBe(t.number>12?profile[t.number-1].maxScore:0);
  }
  for(let n=1;n<=19;n++){
    const group=tasks.filter(t=>t.number===n);
    const kinds=new Set(group.map(t=>t.subtype));
    expect(kinds.size).toBe(n>12?8:1);
    for(const kind of kinds)expect(group.filter(t=>t.subtype===kind)).toHaveLength(8);
  }
});
test("Разметка формул и чертежи практикума",()=>{
  for(const t of tasks){
    for(const text of [t.statement,t.answer,t.solution]){
      expect(text.split("$").length%2).toBe(1);
      for(const match of text.matchAll(/\$([^$]+)\$/g))katex.renderToString(match[1],{throwOnError:true});
    }
    if([1,3,14,17].includes(t.number)){
      const result=workedSolution(t.statement,t.answer,t.solution);
      expect(result.figure).toMatch(/^data:image\/svg/);
    }
  }
},60000);
test("Проверка графика платежей и перебор двузначных чисел",()=>{
  for(const t of tasks){
    const k=t.k;
    if(t.number===16&&t.kind===4){
      const x=Number(t.answer);
      expect(((100*k*1.2-65*k)*1.2-x)*1.2-x).toBeCloseTo(0);
    }
    if(t.number===19&&t.kind===0){
      let count=0;
      for(let n=11;n<=99;n++){
        if(n%10&&n-Number(String(n).split("").reverse().join(""))===9*(k-1))count++;
      }
      expect(t.answer.endsWith("в) "+count+".")).toBe(true);
    }
  }
});
