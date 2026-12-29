import katex from "katex";
import Image from "next/image";
import {useRef} from "react";

function inline(text:string){
  return text.split(/(\$[^$\n]+\$)/g).map((chunk,i)=>{
    if(i%2===0)return chunk;
    try{
      const html=katex.renderToString(chunk.slice(1,-1),{trust:false,maxExpand:500,maxSize:10,strict:"error"});
      return <span key={i} className="inline-block max-w-full overflow-x-auto align-middle" dangerouslySetInnerHTML={{__html:html}}/>;
    }catch{return chunk}
  });
}

function Diagram({src}:{src:string}){
  const dialog=useRef<HTMLDialogElement>(null);
  const img=<Image src={src} width={360} height={270} unoptimized alt="Чертёж к задаче" className="h-auto w-full object-contain"/>;
  return <>
    <button type="button" className="block w-full max-w-xs cursor-zoom-in" aria-label="Увеличить чертёж" onClick={()=>dialog.current?.showModal()}>{img}</button>
    <dialog ref={dialog} className="m-auto w-[94vw] max-w-3xl rounded-xl backdrop:bg-black/50">
      <button type="button" className="block w-full" aria-label="Закрыть чертёж" onClick={()=>dialog.current?.close()}>{img}</button>
    </dialog>
  </>;
}

export function Content({text,images=[]}:{text:string;images?:string[]}){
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
      blocks.push(<div key={i} className="overflow-x-auto"><table className="w-full max-w-md text-left text-base">
        <thead className="bg-blue-50"><tr>{headers.map((c,j)=><th className="border p-2" key={j}>{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r,j)=><tr key={j}>{r.map((c,k)=><td key={k} className="border p-2">{inline(c)}</td>)}</tr>)}</tbody>
      </table></div>);
    }else blocks.push(<p className="whitespace-pre-wrap break-words" key={i}>{inline(line)}</p>);
  }
  return <div className="min-w-0 space-y-3">{blocks}{images.map(src=><Diagram key={src} src={src}/>)}</div>;
}

export function Statement({task}:{task:{statement:string;images:string[];pdf:string|null}}){
  return <div className="space-y-3">
    <Content text={task.statement} images={task.images}/>
    {task.pdf&&<a className="text-blue-700 underline" href={task.pdf} target="_blank" rel="noopener noreferrer">Открыть вариант 2025 года в PDF ↗</a>}
  </div>;
}
