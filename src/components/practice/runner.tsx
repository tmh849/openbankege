"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import type {Action,View} from "@/lib/session";
import {actionSchemaClient,cleanAnswer} from "@/lib/draft";

type Edits=Record<string,Action["edits"][number]>;
function clock(ms:number){
  const n=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,"0")).join(":");
}
export function Runner({initial}:{initial:View}){
  const [view,setView]=useState(initial);
  const [position,setPosition]=useState(initial.current);
  const [draft,setDraft]=useState<Edits>({});
  const [message,setMessage]=useState("");
  const [tick,setTick]=useState(0);
  const [editing,setEditing]=useState(false);
  const [notice,setNotice]=useState("");
  const [busy,setBusy]=useState(false);
  const start=useRef(0),dirty=useRef<Edits>({}),queue=useRef(Promise.resolve());
  const key="practice:"+initial.id;
  const done=view.status!=="ACTIVE";
  const remaining=view.deadline===null?null:view.deadline-view.now-tick;
  const locked=busy||view.paused||(remaining!==null&&remaining<=0);
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(Object.values(dirty.current)))}
    catch{setMessage("Браузер не разрешил локальное сохранение.")}
  }
  function send(action:Action["action"]="sync",target?:number){
    if(action!=="sync")setBusy(true);
    if(target)setMessage("Сохраняем…");
    queue.current=queue.current.then(async()=>{
      const snapshot=Object.values(dirty.current);
      try{
        const response=await fetch("/api/practice/session",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({id:initial.id,action,position:target,edits:snapshot}),signal:AbortSignal.timeout(10000)});
        if(!response.ok){
          setMessage(response.status===401?"Гостевой вход истёк. Ответ не сохранён.":response.status===400?"Проверь символы в ответе.":"Сервер не подтвердил сохранение. Попробуй ещё раз.");
          return;
        }
        const data:View=await response.json();
        const acknowledged=snapshot.every(e=>data.tasks.some(t=>t.id===e.id && t.answer===e.answer && t.marked===e.marked && t.confirmed===!!e.confirmed));
        if(acknowledged){
          for(const e of snapshot)if(dirty.current[e.id]===e)delete dirty.current[e.id];
          persist();
        }
        setDraft({...dirty.current});
        start.current=performance.now();setTick(0);setView(data);
        if(!acknowledged)setMessage("Сервер не подтвердил сохранение.");
        else if(Object.keys(dirty.current).length)setMessage("Сохраняем…");
        else if(snapshot.length || target)setMessage("Сохранено");
      }catch{setMessage("Нет связи с сервером. Повторим сохранение при подключении.")}
      finally{if(action!=="sync")setBusy(false)}
    });
  }
  useEffect(()=>{
    if(done)return;
    start.current=performance.now();
    try{
      const cached=actionSchemaClient.safeParse(JSON.parse(localStorage.getItem(key)??"[]"));
      if(cached.success)for(const e of cached.data)if(initial.tasks.some(t=>t.id===e.id))dirty.current[e.id]=e;
      setDraft({...dirty.current});
    }catch{}
    const sync=()=>send();
    sync();
    const timer=setInterval(()=>setTick(performance.now()-start.current),250);
    const retry=setInterval(sync,15000);
    window.addEventListener("online",sync);
    return ()=>{clearInterval(timer);clearInterval(retry);window.removeEventListener("online",sync)};
    // One synchronization loop per session, including after offline edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[done]);
  useEffect(()=>{
    if(done||remaining===null)return;
    const timeout=setTimeout(()=>send(),Math.max(100,remaining+5100));
    return ()=>clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[view]);
  const debounce=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  useEffect(()=>()=>clearTimeout(debounce.current),[]);
  const task=view.tasks[position-1];
  const edit=draft[task.id]??task;
  const saved=task.confirmed&&!draft[task.id]&&!editing;
  function change(answer:string,marked:boolean){
    dirty.current[task.id]={id:task.id,answer,marked};
    persist();setDraft({...dirty.current});setMessage("Сохраняем…");
    clearTimeout(debounce.current);debounce.current=setTimeout(()=>send(),500);
  }
  function move(n:number){
    clearTimeout(debounce.current);setNotice("");setEditing(false);setPosition(n);send("sync",n);
  }
  function save(){
    if(locked||saved)return;
    setEditing(false);
    clearTimeout(debounce.current);
    const answer=cleanAnswer(edit.answer);
    if(!answer&&!task.answer&&!draft[task.id])return;
    dirty.current[task.id]={id:task.id,answer,marked:false,confirmed:!!answer};
    persist();setDraft({...dirty.current});setMessage("Сохраняем…");
    send();
  }
  function skip(){
    if(locked)return;
    change("",true);
    clearTimeout(debounce.current);
    if(position<view.tasks.length)move(position+1);
    else {setEditing(false);send();}
  }
  function finish(){
    const missing=view.tasks.filter(t=>!(draft[t.id]??t).answer.trim()).map(t=>t.position);
    if(missing.length&&!confirm("Не все задачи решены. Без ответа — № "+missing.join(", ")+".\nЗавершить тренировку?"))return;
    clearTimeout(debounce.current);
    send("finish");
  }
  if(done)return <Results view={view}/>;
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">Задача {position} из {view.tasks.length}</h1>
      {view.mode!=="NONE"&&<strong className="text-xl tabular-nums">{clock(remaining??(view.elapsed+(view.paused?0:tick)))}</strong>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      {view.mode==="STOPWATCH"&&<Button disabled={busy} variant="outline" onClick={()=>send(view.paused?"resume":"pause")}>{view.paused?"Продолжить":"Пауза"}</Button>}
    </div>
    {view.paused?<p>Секундомер на паузе</p>:<>
      <nav aria-label="Задачи" className="flex flex-wrap gap-2">{view.tasks.map(t=>{
        const item=draft[t.id]??t;
        return <button key={t.id} disabled={locked} title={item.marked?"Пропущено":item.answer?"Есть ответ":"Без ответа"} aria-current={position===t.position?"step":undefined}
          className={"size-11 rounded-lg border "+(position===t.position?"ring-2 ring-blue-600 ":"")+(item.marked?"bg-amber-100":item.answer.trim()?"bg-sky-100":t.opened?"bg-slate-100":"bg-white")}
          onClick={()=>move(t.position)}>{t.position}</button>
      })}</nav>
      <article className="panel space-y-5 p-5">
        <p className="muted text-sm">№{task.number} · {task.source}</p>
        <p className="whitespace-pre-wrap text-lg">{task.statement}</p>
        <form className="space-y-3" onSubmit={e=>{e.preventDefault();save()}}>
          <label htmlFor="answer" className="block">Твой ответ</label>
          <input key={task.id} id="answer" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false}
            className="block w-full rounded-lg border p-3 text-base" disabled={locked} readOnly={saved} maxLength={8000}
            aria-describedby="answer-format" value={edit.answer}
            onChange={e=>{
              const raw=e.currentTarget.value;
              const answer=cleanAnswer(raw);
              setNotice(raw===answer?"":"Недопустимые символы удалены. ");
              if(answer!==edit.answer)change(answer,false);
            }}/>
          <p id="answer-format" className="muted text-sm">{notice}Только буквы, цифры и запятые без пробелов.</p>
          <div className="flex flex-wrap justify-between gap-2">
            <Button type="button" variant="outline" disabled={locked} onClick={skip}>Пропустить</Button>
            {saved&&<Button type="button" variant="outline" disabled={locked} onClick={()=>{
              setEditing(true);setMessage("");
              document.getElementById("answer")?.focus();
            }}>Изменить</Button>}
            <Button type="submit" className={saved?"bg-gray-200 text-gray-700 disabled:opacity-100":""}
              disabled={locked||saved||!edit.answer}>{saved?"Сохранено":"Сохранить"}</Button>
          </div>
          {edit.answer&&<small className="muted block">«Пропустить» удалит ответ на эту задачу.</small>}
        </form>
      </article>
      <div className="flex justify-between"><Button variant="outline" disabled={locked||position===1} onClick={()=>move(position-1)}>Назад</Button>
        {position===view.tasks.length
          ?<Button className="bg-gray-600 hover:bg-gray-700" disabled={locked} onClick={finish}>Завершить</Button>
          :<Button disabled={locked} onClick={()=>move(position+1)}>Далее</Button>}</div>
    </>}
    <p role="status">{remaining!==null&&remaining<=0?"Время вышло. Завершаем…":message}</p>
  </section>;
}

function Results({view}:{view:View}){
  const {tasks,solutions}=view;
  if(!solutions)return null;
  const count=tasks.length;
  const correct=tasks.filter(t=>solutions[t.id].correct).length;
  const wrong=tasks.filter(t=>solutions[t.id].correct===false).length;
  const empty=tasks.filter(t=>!t.answer).length;
  const pending=count-correct-wrong-empty;
  const points=tasks.reduce((sum,t)=>sum+solutions[t.id].score,0);
  const max=tasks.reduce((sum,t)=>sum+t.maxScore,0);
  const numbers=[...new Set(tasks.map(t=>t.number))].sort((a,b)=>a-b);
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-semibold">{view.status==="EXPIRED"?"Время вышло":"Тренировка завершена"}</h1>
      <strong className="text-xl tabular-nums">Время {clock(view.elapsed)}</strong>
    </div>
    <div className="panel space-y-3 p-5">
      <h2 className="font-semibold">{view.subject} · {points} из {max} баллов</h2>
      <p>Верно — {correct} из {count} ({Math.round(correct/count*100)}%) · Ошибок — {wrong} · Без ответа — {empty}</p>
      {pending>0&&<p>Ожидают проверки — {pending}</p>}
      <p>Среднее время на задачу — {clock(view.elapsed/count)}</p>
      <details>
        <summary className="cursor-pointer">Верные ответы по номерам ЕГЭ</summary>
        {numbers.map(n=>{
          const group=tasks.filter(t=>t.number===n);
          return <p key={n}>№{n} — {group.filter(t=>solutions[t.id].correct).length} из {group.length}</p>
        })}
      </details>
    </div>
    <div className="panel divide-y divide-slate-200">
      {tasks.map(t=>{
        const result=solutions[t.id];
        const status=!t.answer?"Без ответа":result.correct===null?"Не проверено":result.correct?"Верно":"Неверно";
        return <article key={t.id} className="space-y-2 p-4">
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
            <h2 className="font-semibold">{t.position}. Задание №{t.number}</h2>
            <p className="break-all">Твой ответ — {t.answer||"нет ответа"}</p>
            <p className="break-all">Правильный ответ — {result.answer}</p>
            <strong className={result.correct?"text-emerald-700":result.correct===false?"text-red-700":"text-slate-600"}>{status}</strong>
          </div>
          <p className="muted text-sm">{clock(t.spent*1000)} · {result.score} из {t.maxScore} баллов · {[t.source,t.year,t.variant].filter(Boolean).join(" · ")}</p>
          <details>
            <summary className="cursor-pointer py-2 font-medium text-indigo-700">Решение</summary>
            <p className="whitespace-pre-wrap break-words">{t.statement}</p>
            <p className="mt-3 whitespace-pre-wrap break-words">{result.solution}</p>
          </details>
        </article>
      })}
    </div>
    <Button asChild><Link href="/practice">Новая тренировка</Link></Button>
  </section>;
}
