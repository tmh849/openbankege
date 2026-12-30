import { describe, expect, test } from "vitest";
import { randomUUID } from "node:crypto";
import { type Catalog, type PracticeConfig, practiceConfigSchema, validateAvailability, numberCount, taskWord } from "../../src/lib/practice-config";

const [subjectId, sourceId, source2, taskNumberId, otherNumber] = Array.from({length:5},()=>randomUUID());
const subject = { id:subjectId, slug:"test",name:"Тест", taskNumbers:[{id:taskNumberId,number:1,title:"Тема",topic:null}] };
const source = {id:sourceId,slug:"first",name:"Банк 1"};
const row = {subjectId,sourceId,taskNumberId,count:20};
const catalog: Catalog = {
  subjects:[subject], sources:[source,{id:source2,slug:"second",name:"Банк 2"}],
  counts:{all:[row,{...row,sourceId:source2,count:10}],excludeCorrect:[{...row,count:12}],mistakes:[{...row,count:4}],new:[{...row,count:2}]},
};
const config: PracticeConfig = {subjectId,sourceIds:[sourceId],quantities:[{taskNumberId,count:5}],timeMode:"LIMIT",timeLimitMinutes:235,order:"number",filter:"all",feedback:"end"};

describe("настройки тренировки",()=>{
  test("агрегирует только выбранные банки и фильтр",()=>{
    expect(numberCount(catalog,subjectId,[sourceId,source2],taskNumberId,"all")).toBe(30);
    expect(numberCount(catalog,subjectId,[sourceId],taskNumberId,"new")).toBe(2);
  });
  test("проверяет доступность после фильтрации",()=>{
    expect(validateAvailability(catalog,config)).toBeNull();
    expect(validateAvailability(catalog,{...config,filter:"new"})).toContain("2");
    expect(validateAvailability(catalog,{...config,quantities:[{taskNumberId:otherNumber,count:1}]})).not.toBeNull();
  });
  test("отклоняет повторы, дробные значения и неправильный таймер",()=>{
    expect(practiceConfigSchema.safeParse(config).success).toBe(true);
    expect(practiceConfigSchema.safeParse({...config,sourceIds:[sourceId,sourceId]}).success).toBe(false);
    expect(practiceConfigSchema.safeParse({...config,quantities:[{taskNumberId,count:1.5}]}).success).toBe(false);
    expect(practiceConfigSchema.safeParse({...config,timeMode:"NONE"}).success).toBe(false);
    expect(practiceConfigSchema.safeParse({...config,quantities:[]}).success).toBe(false);
    expect(practiceConfigSchema.safeParse({...config,timeLimitMinutes:0}).success).toBe(false);
    expect(practiceConfigSchema.safeParse({...config,quantities:[{taskNumberId,count:1},{taskNumberId,count:2}]}).success).toBe(false);
  });
  test("русские окончания",()=>{
    expect([1,2,5,11,21,24].map(taskWord)).toEqual(["задача","задачи","задач","задач","задача","задачи"]);
  });
});

test("подтип ограничивает доступное количество без потери неразмеченных задач",()=>{
  const counts={...catalog.counts,all:[row,{...row,subtype:"Корни",count:3}]};
  const data={...catalog,counts};
  expect(numberCount(data,subjectId,[sourceId],taskNumberId,"all")).toBe(23);
  expect(numberCount(data,subjectId,[sourceId],taskNumberId,"all","Корни")).toBe(3);
  expect(validateAvailability(data,{...config,quantities:[{taskNumberId,count:4,subtype:"Корни"}]})).toContain("только 3");
});
