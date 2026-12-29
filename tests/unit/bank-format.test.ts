import {test,expect} from "vitest";
import {parseBatch,sample} from "../../src/lib/bank-format";

test("шаблон принимается, пустые решения и непроверенные задачи отклоняются",()=>{
  expect(parseBatch(sample).data).toEqual(sample);
  for(const change of [{reviewed:false},{answer:" "},{solution:""},{images:["/math/../.env"]},{externalId:""},{number:-1}]){
    const checked=parseBatch({...sample,tasks:[sample.tasks[0],{...sample.tasks[0],...change}]});
    expect(checked.error).toContain("Задача 2");
  }
  expect(parseBatch({...sample,tasks:[]}).data).toBeUndefined();
  expect(parseBatch({...sample,tasks:Array(501).fill(sample.tasks[0])}).data).toBeUndefined();
});
