import {fourth,fifth} from "../../scripts/next-lessons";
import {expect,test} from "vitest";
import katex from "katex";
import {lessons} from "../../scripts/variant-three";
import {fractionTex} from "../../src/lib/formula";
import {profile} from "../../src/lib/math-profile";
import {bookDiagram} from "../../src/lib/book-diagrams";

for(const [v,items] of [lessons,fourth,fifth].entries())test("Вариант "+(3+v)+" — разбор каждого номера и шкалы самопроверки",()=>{
  expect(items).toHaveLength(19);
  for(const [i,l] of items.entries()){
    const s=l.solutionMarkdown;
    expect(s).toContain("Шаг 2.");
    expect(Boolean(l.answer)).toBe(i>=12);
    expect(s.match(/^• /gm)?.length??0).toBe(i>=12?profile[i].maxScore:0);
    for(const line of (s+"\n"+(l.answer??"")).split("\n")){
      expect(line.split("$").length%2).toBe(1);
      for(const [,tex] of line.matchAll(/\$([^$]+)\$/g))
        katex.renderToString(fractionTex(tex),{strict:"error",trust:false});
    }
  }
  for(const n of ["01","14","17"])expect(bookDiagram("v0"+(3+v)+"-"+n)).toMatch(/^data:image\/svg\+xml;base64,/);
});
