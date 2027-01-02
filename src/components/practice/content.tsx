import katex from "katex";
import Image from "next/image";
import {fractionTex} from "@/lib/formula";
import {useEffect,useRef,useState} from "react";

function inline(text:string){
  return text.split(/(\$[^$\n]+\$)/g).map((chunk,i)=>{
    if(i%2===0)return chunk;
    try{
      const html=katex.renderToString(fractionTex(chunk.slice(1,-1)),{trust:false,maxExpand:500,maxSize:10,strict:"error"});
      return <span key={i} className="task-formula" dangerouslySetInnerHTML={{__html:html}}/>;
    }catch{return chunk}
  });
}

export function Diagram({src,solution=false,scan=false}:{src:string;solution?:boolean;scan?:boolean}){
  const [zoom,setZoom]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const img=<Image src={src} width={450} height={420} unoptimized alt={scan?(solution?"Ответ из сборника":"Условие задания из сборника"):solution?"Построения и обозначения к решению":"Чертёж к задаче"} className="h-auto w-full object-contain"/>;
  if(scan)return <>
    <button type="button" className="my-3 block w-full cursor-zoom-in" onClick={()=>{setZoom(false);dialog.current?.showModal()}}>
      {img}<span className="text-sm text-blue-700">Увеличить {solution?"ответ":"условие"}</span>
    </button>
    <dialog ref={dialog} className="m-auto max-h-[92dvh] w-[96vw] max-w-6xl rounded-xl backdrop:bg-black/50">
      <div className="sticky top-0 z-10 flex justify-between bg-white p-2 text-sm text-blue-700">
        <button type="button" className="p-3" onClick={()=>setZoom(!zoom)}>{zoom?"По ширине":"Увеличить ×2"}</button>
        <button type="button" className="p-3" onClick={()=>dialog.current?.close()}>Закрыть</button>
      </div>
      <div className="overflow-auto max-h-[76dvh]"><div style={{width:zoom?"200%":"100%"}}>{img}</div></div>
    </dialog>
  </>;
  return <>
    <button type="button" className="mx-auto my-6 block w-full max-w-md cursor-zoom-in" aria-label={solution?"Увеличить чертёж решения":"Увеличить чертёж"} onClick={()=>dialog.current?.showModal()}>{img}</button>
    <dialog ref={dialog} className="m-auto w-[94vw] max-w-3xl rounded-xl backdrop:bg-black/50">
      <button type="button" className="block w-full" aria-label="Закрыть чертёж" onClick={()=>dialog.current?.close()}>{img}</button>
    </dialog>
  </>;
}

export function Content({text,images=[]}:{text:string;images?:string[]}){
  const root=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const el=root.current;
    if(!el)return;
    let last=-1;
    const fit=()=>{
      const width=el.clientWidth;
      if(!width||last===width)return;
      last=width;
      // Move the entire expression to a fresh line before reducing its size.
      const formulas=el.querySelectorAll<HTMLElement>(".task-formula");
      for(const formula of formulas)formula.style.fontSize="";
      const sizes=Array.from(formulas,f=>[f,f.getBoundingClientRect().width,Math.min(width,f.parentElement?.clientWidth??width)] as const);
      for(const [f,w,max] of sizes)if(w>max-8&&max>8)f.style.fontSize=((max-8)/w)+"em";
    };
    const observer=new ResizeObserver(fit);
    fit();
    observer.observe(el);
    void document.fonts.ready.then(()=>{last=-1;fit()});
    return ()=>observer.disconnect();
  },[text]);
  const blocks=[];
  const lines=text.split(/\r?\n/);
  const cells=(s:string)=>s.trim().slice(1,-1).split("|").map(c=>c.trim());
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(line.startsWith("|")&&/^\|(?:\s*-{3,}\s*\|)+$/.test(lines[i+1]??"")){
      const headers=cells(line);
      const rows=[];
      i++;
      while(lines[i+1]?.startsWith("|"))rows.push(cells(lines[++i]));
      blocks.push(<div key={i} className="min-w-0"><table className="w-full max-w-md table-fixed break-words text-left text-base">
        <thead className="bg-blue-50"><tr>{headers.map((c,j)=><th className="border p-2" key={j}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k} className="border p-2">{inline(c)}</td>)}</tr>)}</tbody>
      </table></div>);
    }else blocks.push(<p className={line.startsWith("Шаг ")||line==="Критерии самопроверки"?"pt-2 font-semibold text-slate-900":"whitespace-pre-wrap break-words"} key={i}>{inline(line)}</p>);
  }
  return <div ref={root} className="min-w-0 space-y-3">{blocks}{images.map(src=><Diagram key={src} src={src}/>)}</div>;
}

export function Statement({task}:{task:{statement:string;images:string[]}}){
  if(/^Вариант [0-9]+ · Задание №[0-9]+$/.test(task.statement)&&task.images.length)
    return <div className="space-y-3 text-base">
      <p>Печатное условие ещё не установлено. Поместите <code>yashchenko-text.json</code> рядом с <code>package.json</code> и перезапустите сайт через <code>npm run dev</code>.</p>
      <details><summary className="cursor-pointer text-blue-700">Открыть исходный скан</summary>
        {task.images.map(src=><Diagram key={src} src={src} scan/>)}
      </details>
    </div>;
  return <div className="space-y-3">
    <Content text={task.statement} images={task.images}/>
  </div>;
}
