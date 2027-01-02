// Профильная математика, ЕГЭ-2026. Индекс — первичный балл.
// https://ege.skysmart.ru/exams/score-conversion
const math2026 = [
  0,6,11,17,22,27,34,40,46,52,58,64,70,72,74,76,78,
  80,82,84,86,88,90,92,94,95,96,97,98,99,100,100,100
];

export function secondaryScore(subject:string,tasks:{number:number;maxScore:number}[],points:number){
  if(subject!=="math-profile"||tasks.length!==19||new Set(tasks.map(t=>t.number)).size!==19)return null;
  if(tasks.some(t=>!Number.isInteger(t.number)||t.number<1||t.number>19)||
     tasks.reduce((sum,t)=>sum+t.maxScore,0)!==32)return null;
  return math2026[points]??null;
}
