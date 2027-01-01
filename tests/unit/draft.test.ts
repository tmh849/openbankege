import {test,expect} from "vitest";
import {randomUUID} from "node:crypto";
import {cleanAnswer,actionSchemaClient,scoreColor} from "../../src/lib/draft";

test("ответ остаётся однострочным, сервер отклоняет запрещённые символы",()=>{
  const valid=(answer:string)=>actionSchemaClient.safeParse([{id:randomUUID(),answer,marked:false}]).success;
  expect(cleanAnswer("Ё A\r\nя1,2.3+_@✅")).toBe("ЁAя1,23");
  expect(valid("ЁAя1,23")).toBe(true);
  expect(valid("")).toBe(true);
  expect(valid("-1")).toBe(true);
  expect(cleanAnswer("−71")).toBe("-71");
  for(const sample of ["--1","1-2","-ф","1.5","a b","a\nb","a\tb","_","✅"]) expect(valid(sample)).toBe(false);
});

test("цвет баллов по проценту выполнения",()=>{
  for(const n of [0,39])expect(scoreColor(n)).toBe("text-red-600");
  for(const n of [40,79,80])expect(scoreColor(n)).toBe("text-yellow-600");
  for(const n of [81,100])expect(scoreColor(n)).toBe("text-emerald-700");
});
