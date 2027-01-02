import {useEffect,useRef,useState,useTransition} from "react";
import {Pencil,Eraser,Trash2,CircleHelp} from "lucide-react";
import {reportTask} from "@/lib/report";
import type {View} from "@/lib/session";
import {Statement} from "./content";
import {Button} from "@/components/ui/button";

type Tool="pen"|"eraser";
type Point={x:number;y:number};
type Stroke={tool:Tool;points:Point[]};
export type Notes=Map<string,Stroke[]>;

// Store relative positions so the ink can be replayed after a resize or task change.
function paint(canvas:HTMLCanvasElement,tool:Tool,from:Point,to:Point){
  const ctx=canvas.getContext("2d");
  if(!ctx)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  ctx.globalCompositeOperation=tool==="eraser"?"destination-out":"source-over";
  ctx.strokeStyle="#2263d8";
  ctx.lineWidth=tool==="eraser"?24:2.5;
  ctx.lineCap="round";
  ctx.beginPath();
  ctx.moveTo(from.x*w,from.y*h);
  ctx.lineTo(to.x*w,to.y*h);
  ctx.stroke();
}

export function Sheet({task,notes}:{task:View["tasks"][number];notes:Notes}){
  const [tool,setTool]=useState<Tool|null>(null);
  const [hasNotes,setHasNotes]=useState(()=>notes.has(task.id));
  const canvas=useRef<HTMLCanvasElement>(null);
  const pointer=useRef<{id:number;stroke:Stroke}|null>(null);
  useEffect(()=>{
    const layer=canvas.current!;
    const redraw=()=>{
      const scale=Math.min(window.devicePixelRatio||1,2);
      layer.width=Math.round(layer.clientWidth*scale);
      layer.height=Math.round(layer.clientHeight*scale);
      for(const {tool,points} of notes.get(task.id)??[]){
        points.forEach((p,i)=>paint(layer,tool,points[i-1]??p,p));
      }
    };
    const observer=new ResizeObserver(redraw);
    observer.observe(layer);
    return ()=>observer.disconnect();
  },[notes,task.id]);
  function point(e:React.PointerEvent<HTMLCanvasElement>){
    const box=e.currentTarget.getBoundingClientRect();
    return {x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height};
  }
  function move(e:React.PointerEvent<HTMLCanvasElement>){
    const active=pointer.current;
    if(!active||active.id!==e.pointerId)return;
    const {points,tool}=active.stroke;
    const last=points[points.length-1],next=point(e);
    if(last.x===next.x&&last.y===next.y)return;
    paint(e.currentTarget,tool,last,next);
    points.push(next);
  }
  function clear(){
    pointer.current=null;
    notes.delete(task.id);
    const layer=canvas.current!;
    layer.getContext("2d")?.clearRect(0,0,layer.width,layer.height);
    setHasNotes(false);
    if(tool==="eraser")setTool(null);
  }
  const style="grid size-11 shrink-0 place-items-center rounded-lg text-slate-600 disabled:opacity-40 aria-pressed:bg-blue-100 aria-pressed:text-blue-700";
  return <>
    <header className="flex flex-wrap items-center justify-between gap-1 border-b border-slate-200 px-3 py-2 sm:px-6">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        <h2 className="font-semibold sm:text-lg">Задание {task.number}</h2>
        <span className="max-w-full break-words rounded-lg bg-blue-50 px-2 py-1 text-xs text-blue-700 sm:text-sm">{task.source}{task.source==="Сборник Ященко 2026"&&task.variant?" · "+task.variant:""}</span>
      </div>
      <div role="group" aria-label="Пометки" className="flex">
        <button type="button" className={style} title="Карандаш" aria-label="Карандаш" aria-pressed={tool==="pen"} onClick={()=>setTool(tool==="pen"?null:"pen")}><Pencil size={19}/></button>
        <button type="button" className={style} title="Ластик" aria-label="Ластик" disabled={!hasNotes} aria-pressed={tool==="eraser"} onClick={()=>setTool(tool==="eraser"?null:"eraser")}><Eraser size={20}/></button>
        <button type="button" className={style+" enabled:hover:text-red-600"} title="Удалить все пометки на этом задании" aria-label="Удалить все пометки" disabled={!hasNotes} onClick={clear}><Trash2 size={19}/></button>
      </div>
    </header>
    {tool&&<p className="px-5 pt-3 text-sm text-blue-700">{tool==="pen"?"Рисуй поверх условия. Нажми карандаш ещё раз, чтобы выйти.":"Проведи ластиком по пометкам. Корзина удалит все пометки на этом задании."}</p>}
    <div className="relative min-h-44 p-5 text-lg leading-relaxed sm:p-8 sm:text-xl">
      <Statement task={task}/>
      <canvas ref={canvas} aria-hidden="true" className={"absolute inset-0 size-full "+(tool?"touch-none cursor-crosshair":"pointer-events-none")}
        onPointerDown={e=>{
          if(!tool||pointer.current||e.button!==0)return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p=point(e);
          const stroke={tool,points:[p]};
          pointer.current={id:e.pointerId,stroke};
          const strokes=notes.get(task.id)??[];
          strokes.push(stroke);
          notes.set(task.id,strokes);
          paint(e.currentTarget,tool,p,p);
          setHasNotes(true);
        }}
        onPointerMove={move}
        onPointerUp={e=>{move(e);if(pointer.current?.id===e.pointerId)pointer.current=null}}
        onLostPointerCapture={e=>{if(pointer.current?.id===e.pointerId)pointer.current=null}}/>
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
