"use client";
import {useId,useRef,useState,useTransition} from "react";
import {Trash2} from "lucide-react";
import {deleteTraining} from "@/lib/delete-training";
import {Button} from "@/components/ui/button";

export function DeleteTraining({id,title,active}:{id:string;title:string;active:boolean}){
  const dialog=useRef<HTMLDialogElement>(null);
  const label=useId();
  const [pending,start]=useTransition();
  const [error,setError]=useState(false);

  function remove(){
    if(pending)return;
    setError(false);
    start(async()=>{
      try{
        if(!await deleteTraining(id)){setError(true);return}
        try{localStorage.removeItem("practice:"+id)}catch{}
        dialog.current?.close();
      }catch{setError(true)}
    });
  }

  return <div>
    <button type="button" className="flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700" title="Удалить тренировку" aria-label={"Удалить тренировку "+title} aria-haspopup="dialog" onClick={()=>{
      setError(false);
      dialog.current?.showModal();
    }}><Trash2 size={18}/></button>
    <dialog ref={dialog} aria-labelledby={label} aria-describedby={label+"-description"}
      onCancel={event=>{if(pending)event.preventDefault()}}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-5 text-inherit shadow-xl backdrop:bg-slate-950/45">
      <h3 id={label} className="text-xl font-semibold">Удалить тренировку?</h3>
      <div id={label+"-description"} className="space-y-3 py-4">
        <p className="font-medium">{title}</p>
        <p className="muted text-sm">{active?"Ответы будут удалены. Продолжить тренировку будет нельзя.":"Ответы и результаты будут удалены из статистики. Восстановить их будет нельзя."}</p>
      </div>
      {error&&<p role="alert" className="pb-3 text-sm text-red-700">Не удалось удалить тренировку. Попробуй ещё раз.</p>}
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" disabled={pending} onClick={()=>dialog.current?.close()}>Отмена</Button>
        <Button type="button" className="bg-red-600 hover:bg-red-700" disabled={pending} onClick={remove}>{pending?"Удаляем…":"Удалить"}</Button>
      </div>
    </dialog>
  </div>;
}
