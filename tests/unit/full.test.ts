import {test,expect} from "vitest";
import katex from "katex";
import {completeBank} from "../../prisma/full";
import {profile} from "../../src/lib/math-profile";

test("полные варианты — 57 прототипов с решениями и критериями",()=>{
  const rows=completeBank();
  expect(rows).toHaveLength(285);
  expect(new Set(rows.map(t=>t.statement.trim())).size).toBe(285);
  expect(new Set(rows.map(t=>t.externalId)).size).toBe(285);
  for(const meta of profile){
    const tasks=rows.filter(t=>t.number===meta.number);
    expect(tasks).toHaveLength(15);
    expect(new Set(tasks.map(t=>t.subtype)).size).toBe(3);
    for(const t of tasks){
      expect(meta.subtypes).toContain(t.subtype);
      expect(t.solution).toBeTruthy();
      if(meta.isPartTwo)expect(t.solution.split("• ").length-1).toBe(meta.maxScore);
      else expect(t.answer).toMatch(/^\d+(,\d+)?$/);
      for(const line of [t.statement,t.solution].join("\n").split("\n")){
        const pieces=line.split("$");
        expect(pieces.length%2).toBe(1);
        for(let i=1;i<pieces.length;i+=2)katex.renderToString(pieces[i],{strict:"error",trust:false});
      }
    }
  }
});
