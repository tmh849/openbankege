import {test,expect} from "vitest";
import {training,guide,validate} from "../../prisma/profile-bank";
import {cleanAnswer} from "../../src/lib/draft";

test("банк профиля и ключи открытого варианта",()=>{
  const rows=training();
  expect(rows).toHaveLength(96);
  validate([...rows,...guide()]);
  for(const row of [...rows,...guide()])expect(cleanAnswer(row.answer)).toBe(row.answer);
  for(let n=1;n<=12;n++)expect(rows.filter(t=>t.number===n)).toHaveLength(8);
  expect(guide().map(r=>r.answer)).toEqual(["21","15","32","0,125","0,875","105","14"]);
  expect(()=>validate([rows[0],rows[0]])).toThrow();
  expect(()=>validate([{...rows[0],solution:"$x"}])).toThrow();
});

test("числовые ответы всех восьми подборок по номерам 1–12",()=>{
  const keys=[
    [7.5,9,45,.15,.19,5,3,7,5,6,18,3],
    [24,20,128,.15,.32,2,12,24,4,16,4,8],
    [12.5,29,175,.25,.51,13,27,9,7,10,26,5],
    [36,30,360,.2,.48,4,18,50,6,24,6,10],
    [17.5,57,441,.35,.75,39,243,11,9,14,34,7],
    [48,40,768,.25,.48,6,24,84,8,32,8,12],
    [22.5,93,891,.45,.91,137,2187,13,11,18,42,9],
    [60,50,1400,.3,.32,8,30,126,10,40,10,14]
  ];
  expect(training().map(t=>Number(t.answer.replace(",",".")))).toEqual(keys.flat());
});

import {profile,subtypesFor} from "../../src/lib/math-profile";

test("профиль — 19 номеров, 32 балла, подтипы без повторов",()=>{
  expect(profile).toHaveLength(19);
  expect(profile.reduce((sum,n)=>sum+n.maxScore,0)).toBe(32);
  expect(profile.filter(n=>n.isPartTwo).map(n=>n.maxScore)).toEqual([2,3,2,2,3,4,4]);
  for(const n of profile){
    expect(n.answerType).toBe(n.number<=12?"DECIMAL":"LONG_TEXT");
    expect(n.topic).toBeTruthy();
    expect(n.subtypes.length).toBeGreaterThan(1);
    expect(new Set(n.subtypes).size).toBe(n.subtypes.length);
  }
  expect(subtypesFor("russian",1)).toEqual([]);
});
