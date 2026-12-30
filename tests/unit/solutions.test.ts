import {test,expect} from "vitest";
import katex from "katex";
import {training,guide,reserve} from "../../prisma/profile-bank";
import {completeBank} from "../../prisma/full";
import {workedSolution} from "../../src/lib/worked-solution";
import {fractionTex} from "../../src/lib/formula";

test("все авторские формулы и разборы без косых дробных черт",()=>{
  const examples=[...training(),...guide(),reserve,...completeBank()];
  expect(examples).toHaveLength(389);
  for(const t of examples){
    const r=workedSolution(t.statement.trim(),t.answer,t.solution);
    expect(r.solution,t.statement).toContain("Шаг 2");
    if(t.number>=13){
      expect(r.solution).toContain("Критерии самопроверки");
      expect(r.solution).toContain("Шаг 3");
    }
    if([14,15,17].includes(t.number))expect(r.figure).toMatch(/^data:image/);
    for(const line of [t.statement,r.answer,r.solution].join("\n").split("\n")){
      const parts=line.split("$");
      expect(parts.length%2,line).toBe(1);
      for(let i=1;i<parts.length;i+=2){
        const tex=fractionTex(parts[i]);
        expect(tex,line).not.toContain("/");
        katex.renderToString(tex,{strict:"error",trust:false});
      }
    }
  }
},60000);
test("пользовательский разбор сохраняется",()=>{
  const t=guide()[0];
  expect(workedSolution(t.statement,t.answer,"Моё решение")).toEqual({answer:"21",solution:"Моё решение"});
  expect(fractionTex("y=x+25/x")).toBe("y=x+\\frac{25}{x}");
});

test("чертежи для всех встроенных задач по планиметрии и стереометрии",async()=>{
  const {default:sharp}=await import("sharp");
  const rows=[...training(),...guide(),reserve,...completeBank()].filter(t=>[1,3,14,17].includes(t.number));
  for(const t of rows){
    const r=workedSolution(t.statement.trim(),t.answer,t.solution);
    expect(r.figure,t.statement).toBeTruthy();
    const meta=await sharp(Buffer.from(r.figure!.split(",")[1],"base64")).metadata();
    expect(meta.width).toBe(480);
  }
},60000);
