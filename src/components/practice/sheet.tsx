import {useRef,useState,useTransition} from "react";
import {Pencil,Eraser,CircleHelp} from "lucide-react";
import {reportTask} from "@/lib/report";
import type {View} from "@/lib/session";
import {Statement} from "./content";
import {Button} from "@/components/ui/button";

export function Sheet({task}:{task:View["tasks"][number]}){
  const [pen,setPen]=useState(false);
  const [strokes,setStrokes]=useState<string[]>([]);
  const pointer=useRef<number|null>(null);
  function point(e:React.PointerEvent<SVGSVGElement>){
    const box=e.currentTarget.getBoundingClientRect();
    return Math.round((e.clientX-box.left)*1000/box.width)+","+Math.round((e.clientY-box.top)*1000/box.height);
  }
  return <>
    <header className="flex items-center gap-2 border-b border-slate-200 px-4 py-3 sm:px-6">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <h2 className="font-semibold sm:text-lg">Задание {task.number}</h2>
        <span className="rounded-lg bg-blue-50 px-2 py-1 text-xs text-blue-700 sm:text-sm">{task.source}{task.source==="Сборник Ященко 2026"&&task.variant?" · "+task.variant:""}</span>
      </div>
      <button type="button" className="grid size-11 place-items-center rounded-lg text-slate-600 aria-pressed:bg-blue-100 aria-pressed:text-blue-700" aria-label="Карандаш" aria-pressed={pen} onClick={()=>setPen(!pen)}><Pencil size={19}/></button>
      <button type="button" className="grid size-11 place-items-center text-slate-600 disabled:opacity-40" aria-label="Стереть пометки" disabled={!strokes.length} onClick={()=>setStrokes([])}><Eraser size={20}/></button>
    </header>
    {pen&&<p className="px-5 pt-3 text-sm text-blue-700">Рисуй поверх условия. Нажми карандаш ещё раз, чтобы выйти.</p>}
    <div className="relative min-h-44 p-5 text-lg leading-relaxed sm:p-8 sm:text-xl">
      <Statement task={task}/>
      <svg className={"absolute inset-0 size-full "+(pen?"touch-none cursor-crosshair":"pointer-events-none")} aria-hidden="true" viewBox="0 0 1000 1000" preserveAspectRatio="none"
        onPointerDown={e=>{
          if(!pen||pointer.current!==null)return;
          pointer.current=e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          const pt=point(e);
          setStrokes(old=>[...old.slice(-199),pt+" "+pt]);
        }} onPointerMove={e=>{
          if(pointer.current!==e.pointerId)return;
          const pt=point(e);
          setStrokes(old=>[...old.slice(0,-1),old[old.length-1]+" "+pt]);
        }} onLostPointerCapture={()=>{pointer.current=null}}>
        {strokes.map((line,i)=><polyline key={i} points={line} fill="none" stroke="#2263d8" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>)}
      </svg>
    </div>
  </>;
}

export function Report({id}:{id:string}){
  const ref=useRef<HTMLDialogElement>(null);
  const [result,setResult]=useState("");
  const [pending,start]=useTransition();
  return <>
    <button type="button" className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-600 hover:text-blue-700" onClick={()=>ref.current?.showModal()}>
      <CircleHelp size={17}/>{result==="ok"?"Сообщение принято":"Сообщить об ошибке"}
    </button>
    <dialog ref={ref} aria-label="Сообщить об ошибке" className="m-auto w-[90vw] max-w-md rounded-xl p-5 backdrop:bg-slate-900/40">
      <form className="space-y-4" onSubmit={e=>{
        e.preventDefault();
        const text=String(new FormData(e.currentTarget).get("comment")??"").trim();
        if(!text){setResult("error");return}
        start(async()=>{
          try{if(await reportTask(id,text)){setResult("ok");ref.current?.close();return}}catch{}
          setResult("error");
        });
      }}>
        <label className="block font-medium">Что неверно в задаче?
          <textarea className="mt-2 block w-full rounded-lg border p-3 font-normal" name="comment" required maxLength={500} rows={4} placeholder="Опиши ошибку без личных данных"/>
        </label>
        {result==="error"&&<p role="alert">Проверь описание и попробуй ещё раз.</p>}
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={()=>ref.current?.close()}>Отмена</Button><Button disabled={pending}>Отправить</Button></div>
      </form>
    </dialog>
  </>;
}
