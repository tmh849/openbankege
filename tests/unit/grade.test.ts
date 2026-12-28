import {test,expect} from "vitest";
import {matches} from "../../src/lib/grade";
test("проверка кратких ответов",()=>{
  expect(matches("INTEGER","003",3,[])).toBe(true);
  expect(matches("DECIMAL","0,50","0.5",[])).toBe(true);
  expect(matches("DIGIT_SEQUENCE","03","3",[])).toBe(false);
  expect(matches("STRING","ёлка","елка",["ёлка"])).toBe(true);
  expect(matches("INTEGER","",0,[])).toBeNull();
  expect(matches("LONG_TEXT","пример","пример",[])).toBeNull();
});
