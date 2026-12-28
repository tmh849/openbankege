"use client";
import {useState,useTransition} from "react";
import {Trash2} from "lucide-react";
import {deleteTraining} from "@/lib/delete-training";

export function DeleteTraining({id,title}:{id:string;title:string}){
  const [pending,start]=useTransition();
  const [error,setError]=useState(false);
  return <div>
    <button disabled={pending} className="flex size-11 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-700" title="Удалить тренировку" aria-label={"Удалить тренировку "+title} onClick={()=>{
      if(!confirm("Удалить тренировку «"+title+"»? Ответы и результаты будут удалены из статистики. Отменить удаление нельзя."))return;
      setError(false);
      start(async()=>{
        try{
          if(!await deleteTraining(id)){setError(true);return}
          try{localStorage.removeItem("practice:"+id)}catch{}
        }catch{setError(true)}
      });
    }}><Trash2 size={18}/></button>
    {error&&<span role="alert" className="text-sm text-red-700">Не удалось удалить. Обнови страницу.</span>}
  </div>;
}
