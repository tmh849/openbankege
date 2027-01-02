import {test,expect} from "vitest";
import {secondaryScore} from "../../src/lib/exam-score";
import {profile} from "../../src/lib/math-profile";

test("Перевод первичных баллов полного варианта по шкале ЕГЭ-2026",()=>{
  const score=(n:number)=>secondaryScore("math-profile",profile,n);
  expect([0,1,3,4,5,6,12,24,29,30,31,32].map(score)).toEqual([0,6,17,22,27,34,70,94,99,100,100,100]);
  expect(score(33)).toBeNull();
  expect(score(-1)).toBeNull();
  expect(secondaryScore("russian",profile,10)).toBeNull();
  expect(secondaryScore("math-profile",profile.slice(0,12),12)).toBeNull();
  expect(secondaryScore("math-profile",[profile[1],...profile.slice(1)],12)).toBeNull();
});
