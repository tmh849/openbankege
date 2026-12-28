import type {AnswerType} from "@prisma/client";

export function matches(type:AnswerType, answer:string, correct:unknown, alternatives:unknown){
  if(!answer||type==="LONG_TEXT"||correct==null)return null;
  function normalize(value:unknown){
    const text=String(value).trim();
    if(type==="INTEGER"||type==="DECIMAL"){
      return text.replace(",",".").replace(/^0+(?=\d)/,"").replace(/(\.\d*?)0+$/,"$1").replace(/\.$/,"");
    }
    if(type==="NUMBER_SET"||type==="MULTIPLE_CHOICE")
      return text.split(",").map(item=>item.trim()).sort().join(",");
    return text;
  }
  return [correct,...(Array.isArray(alternatives)?alternatives:[])].some(v=>normalize(v)===normalize(answer));
}
