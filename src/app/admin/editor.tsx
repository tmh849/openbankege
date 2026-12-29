import {useRef,useState} from "react";
import {ImagePlus,X} from "lucide-react";
import {Content} from "@/components/practice/content";
import {Button} from "@/components/ui/button";
import {imagePath,type Entry} from "@/lib/bank-format";

const shapes=[
  {name:"Дробь",labels:["Числитель","Знаменатель"],tex:(a:string,b:string)=>"\\frac{"+a+"}{"+b+"}"},
  {name:"Корень",labels:["Под корнем"],tex:(a:string)=>"\\sqrt{"+a+"}"},
  {name:"Степень",labels:["Основание","Показатель"],tex:(a:string,b:string)=>"{"+a+"}^{"+b+"}"},
  {name:"Индекс",labels:["Символ","Индекс"],tex:(a:string,b:string)=>"{"+a+"}_{"+b+"}"},
  {name:"Логарифм",labels:["Основание","Аргумент"],tex:(a:string,b:string)=>"\\log_{"+a+"}("+b+")"},
  {name:"Вектор",labels:["Обозначение"],tex:(a:string)=>"\\overrightarrow{"+a+"}"},
  {name:"Выражение",labels:["Формула"],tex:(a:string)=>a}
];
const field="w-full min-w-0 rounded-lg border border-slate-300 bg-white p-3 text-base";
function FormulaText({label,value,update}:{label:string;value:string;update:(s:string)=>void}){
  const area=useRef<HTMLTextAreaElement>(null);
  const [open,setOpen]=useState(false);
  const [shape,setShape]=useState(0);
  const [left,setLeft]=useState("");
  const [right,setRight]=useState("");
  const template=shapes[shape];
  const formula=template.tex(left||"a",right||"b");
  function insert(){
    const node=area.current!;
    const start=node.selectionStart,end=node.selectionEnd;
    const before=value.slice(0,start);
    const inside=(before.split("\n").at(-1)!.split("$").length%2===0);
    const mark=inside?"":"$";
    const text=mark+formula+mark;
    update(before+text+value.slice(end));
    setOpen(false);
    requestAnimationFrame(()=>{node.focus();node.setSelectionRange(start+text.length,start+text.length)});
  }
  return <div className="space-y-2 sm:col-span-2">
    <div className="flex items-center justify-between"><label htmlFor={label}>{label}</label>
      <button type="button" className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-700" aria-expanded={open} aria-label={"Формула — "+label} onClick={()=>{
        const node=area.current!;
        setLeft(value.slice(node.selectionStart,node.selectionEnd).replaceAll("$",""));setRight("");setOpen(!open);
      }}>ƒx Формула</button>
    </div>
    <textarea id={label} ref={area} className={field} rows={4} value={value} onChange={e=>update(e.target.value)}/>
    {open&&<div className="space-y-3 rounded-xl bg-slate-50 p-3">
      <select aria-label="Вид формулы" className={field} value={shape} onChange={e=>setShape(+e.target.value)}>{shapes.map((s,i)=><option value={i} key={s.name}>{s.name}</option>)}</select>
      <div className="grid gap-2 sm:grid-cols-2">{template.labels.map((part,i)=><label key={part}>{part}
        <input className={field} value={i?right:left} onChange={e=>(i?setRight:setLeft)(e.target.value.replaceAll("$",""))}/></label>)}</div>
      <div className="flex flex-wrap items-center justify-between gap-3"><Content text={"$"+formula+"$"}/>
        <Button type="button" disabled={!left.trim()||(template.labels.length>1&&!right.trim())} onClick={insert}>Вставить формулу</Button>
      </div>
    </div>}
  </div>;
}

export function Editor({entry,setEntry,upload}:{entry:Entry;setEntry:(e:Entry)=>void;upload:(file:File)=>void}){
  return <>
    <FormulaText label="Условие" value={entry.statement} update={statement=>setEntry({...entry,statement})}/>
    <div className="sm:col-span-2 space-y-2">
      <label className="flex items-center gap-2 font-medium"><ImagePlus size={18}/>Рисунок к условию
        <input aria-label="Загрузить рисунок" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={entry.images.length>=8}
          onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)upload(file)}}/>
      </label>
      <p className="muted text-sm">Нажмите «Рисунок к условию», чтобы выбрать PNG, JPEG или WebP до 3 МБ. До 8 файлов. Не загружайте сюда решения.</p>
      {entry.images.map((image,i)=><div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3" key={image+i}>
        <span className="truncate text-sm">{i+1}. {image}</span>
        <Button type="button" variant="ghost" aria-label={"Убрать рисунок "+(i+1)} onClick={()=>setEntry({...entry,images:entry.images.filter((_,j)=>i!==j)})}><X/></Button>
      </div>)}
      <details><summary className="cursor-pointer text-sm text-blue-700">Указать пути вручную</summary>
        <input aria-label="Пути к рисункам" className={field} value={entry.images.join(",")} onChange={e=>setEntry({...entry,images:e.target.value?e.target.value.split(",").map(s=>s.trim()):[]})}/>
      </details>
    </div>
    <label className="sm:col-span-2">Правильный ответ<input className={field} value={entry.answer} onChange={e=>setEntry({...entry,answer:e.target.value})}/></label>
    <FormulaText label="Решение" value={entry.solution} update={solution=>setEntry({...entry,solution})}/>
    <div className="min-w-0 space-y-3 rounded-xl border border-blue-100 bg-blue-50/50 p-4 sm:col-span-2">
      <h2 className="font-semibold">Предпросмотр · задание {entry.number}</h2>
      <Content text={entry.statement||"Введите условие"} images={entry.images.filter(v=>imagePath.safeParse(v).success)}/>
      <div className="border-t border-blue-100 pt-3 text-sm text-slate-600">После завершения тренировки</div>
      <p className="break-all font-semibold text-emerald-700">Ответ — {entry.answer||"…"}</p>
      <Content text={entry.solution||"Добавьте решение"}/>
    </div>
  </>;
}
