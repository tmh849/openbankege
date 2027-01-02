"use client";
import {secondaryScore} from "@/lib/exam-score";
import {Sheet,Report,type Notes} from "./sheet";
import {Content,Statement,Diagram} from "./content";
import {ArrowLeft,ChevronDown,Clock3,Check,X} from "lucide-react";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
import {Button} from "@/components/ui/button";
import type {Action,View} from "@/lib/session";
import {actionSchemaClient,cleanAnswer,scoreColor} from "@/lib/draft";

type Edits=Record<string,Action["edits"][number]>;
function clock(ms:number){
  const n=Math.max(0,Math.floor(ms/1000));
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,"0")).join(":");
}
export function Runner({initial}:{initial:View}){
  const [notes]=useState<Notes>(()=>new Map());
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
        const acknowledged=data.status!=="ACTIVE"||snapshot.every(e=>data.tasks.some(t=>t.id===e.id && t.answer===e.answer && t.marked===e.marked && t.confirmed===!!e.confirmed));
        if(acknowledged){
          for(const e of snapshot)if(dirty.current[e.id]===e)delete dirty.current[e.id];
          persist();
        }
        setDraft({...dirty.current});
        start.current=performance.now();setTick(0);setView(data);
        if(!acknowledged)setMessage("Сервер не подтвердил сохранение.");
        else if(Object.keys(dirty.current).length)setMessage("Сохраняем…");
        else if(snapshot.length || target)setMessage(snapshot.some(e=>e.confirmed)?"Сохранено":"");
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
    persist();setDraft({...dirty.current});setMessage("");
    clearTimeout(debounce.current);debounce.current=setTimeout(()=>send(),500);
  }
  function move(n:number){
    clearTimeout(debounce.current);setNotice("");setEditing(false);setPosition(n);send("sync",n);
  }
  function save(){
    if(locked||saved)return;
    if(edit.answer.startsWith("-")&&!/^-\d+(,\d+)?$/.test(edit.answer)){setNotice("Введите число после минуса. ");return}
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
  const finishDialog=useRef<HTMLDialogElement>(null);
  const missing=view.tasks.filter(t=>t.type!=="LONG_TEXT"&&!(draft[t.id]??t).confirmed).map(t=>t.position);
  function finish(){
    if(locked)return;
    if(missing.length){
      finishDialog.current?.showModal();
      return;
    }
    complete();
  }
  function complete(){
    if(locked)return;
    finishDialog.current?.close();
    clearTimeout(debounce.current);
    send("finish");
  }
  if(done)return <Results view={view} update={setView}/>;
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
        const recorded=t.confirmed&&!draft[t.id];
        return <button key={t.id} disabled={locked} title={t.type==="LONG_TEXT"?"Самопроверка":item.marked?"Пропущено":recorded?"Ответ сохранён":item.answer?"Ответ не сохранён":"Без ответа"} aria-current={position===t.position?"step":undefined}
          className={"task-index"+(recorded?" recorded":"")}
          onClick={()=>move(t.position)}>{t.position}</button>
      })}</nav>
      <article className="overflow-hidden rounded-2xl border border-slate-200 bg-[#f7faff]">
        <Sheet key={task.id} task={task} notes={notes}/>
        <div className="flex flex-wrap items-end justify-between gap-3 p-5 pt-2 sm:px-8 sm:pb-7">
        {task.type==="LONG_TEXT"?<>
          <p className="w-full max-w-3xl rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 leading-relaxed text-slate-700">После завершения варианта вы сможете сверить своё решение с образцом и выставить баллы.</p>
          <div className="flex flex-wrap gap-2">
            {position>1&&<Button variant="outline" disabled={locked} onClick={()=>move(position-1)}>Назад</Button>}
            {position===view.tasks.length?<Button disabled={locked} onClick={finish}>Завершить</Button>:<Button disabled={locked} onClick={()=>move(position+1)}>Далее</Button>}
          </div>
        </>:<form className="min-w-0 space-y-2" onSubmit={e=>{e.preventDefault();save()}}>
          <label htmlFor="answer" className="block font-semibold">Твой ответ</label>
          <div className="flex flex-wrap items-center gap-2">
          <input key={task.id} id="answer" type="text" autoComplete="off" autoCapitalize="none" spellCheck={false}
            placeholder="Введите ответ…" className="w-52 min-w-0 max-w-full flex-auto rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 text-base focus:bg-white read-only:bg-slate-100" disabled={locked} readOnly={saved} maxLength={8000}
            aria-describedby="answer-format" value={edit.answer}
            onChange={e=>{
              const raw=e.currentTarget.value;
              const answer=cleanAnswer(task.type==="DECIMAL"?raw:raw.replace(/^[-−]/,""));
              setNotice(raw===answer?"":"Недопустимые символы удалены. ");
              if(answer!==edit.answer)change(answer,false);
            }}/>
            {saved&&<Button type="button" variant="outline" disabled={locked} onClick={()=>{
              setEditing(true);setMessage("");
              document.getElementById("answer")?.focus();
            }}>Изменить</Button>}
            <Button type="submit" className={saved?"bg-gray-200 text-gray-700 disabled:opacity-100":"bg-blue-600 hover:bg-blue-700"}
              disabled={locked||saved||!edit.answer}>{saved?"Сохранено":"Сохранить"}</Button>
          </div>
          <p id="answer-format" className={notice?"text-sm text-red-700":"sr-only"}>{notice}Буквы, цифры и запятые без пробелов.{task.type==="DECIMAL"?" Перед числом допустим минус.":""}</p>
        </form>}
        <Report key={task.id} id={task.id}/>
        </div>
      </article>
      {task.type!=="LONG_TEXT"&&<div className="flex justify-between"><Button variant="outline" disabled={locked||position===1} onClick={()=>move(position-1)}>Назад</Button>
        <Button type="button" variant="outline" disabled={locked} onClick={()=>{if(!edit.answer||confirm("Удалить введённый ответ и пропустить задачу?"))skip()}}>Пропустить</Button>
        {position===view.tasks.length
          ?<Button className="bg-gray-600 hover:bg-gray-700" disabled={locked} onClick={finish}>Завершить</Button>
          :<Button disabled={locked} onClick={()=>move(position+1)}>Далее</Button>}</div>}
    </>}
    <dialog ref={finishDialog} aria-labelledby="finish-title" aria-describedby="finish-description"
      className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl bg-white p-5 text-inherit shadow-xl backdrop:bg-slate-950/45 sm:p-6">
      <h2 id="finish-title" className="text-xl font-semibold">Не все задачи решены</h2>
      <div id="finish-description" className="space-y-3 py-4">
        <p className="max-h-[30dvh] overflow-y-auto rounded-lg bg-slate-50 p-3 font-medium">Без сохранённого ответа — № {missing.join(", ")}</p>
        <p className="muted text-sm">Если завершить тренировку сейчас, эти задачи не принесут баллов.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" className="bg-blue-600 px-2 hover:bg-blue-700" disabled={locked} onClick={()=>{
          finishDialog.current?.close();
          if(missing.length&&missing[0]!==position)move(missing[0]);
        }}>Продолжить</Button>
        <Button type="button" className="bg-gray-200 px-2 text-gray-800 hover:bg-gray-300" disabled={locked} onClick={complete}>Завершить</Button>
      </div>
    </dialog>
    <p role="status">{remaining!==null&&remaining<=0?"Время вышло. Завершаем…":message}</p>
  </section>;
}

function Results({view,update}:{view:View;update:(v:View)=>void}){
  const [saving,setSaving]=useState("");
  const [failed,setFailed]=useState("");
  async function assess(id:string,points:number){
    if(saving)return;
    setSaving(id);setFailed("");
    try{
      const response=await fetch("/api/practice/session",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({id:view.id,action:"assess",grade:{id,points}}),signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw Error();
      update(await response.json());
    }catch{setFailed(id)}finally{setSaving("")}
  }
  const [expanded,setExpanded]=useState<Record<string,boolean>>({});
  const {tasks,solutions}=view;
  if(!solutions)return null;
  const count=tasks.length;
  const correct=tasks.filter(t=>solutions[t.id].correct).length;
  const wrong=tasks.filter(t=>solutions[t.id].correct===false).length;
  const empty=tasks.filter(t=>t.type!=="LONG_TEXT"&&!t.answer).length;
  const pending=count-correct-wrong-empty;
  const points=tasks.reduce((sum,t)=>sum+solutions[t.id].score,0);
  const max=tasks.reduce((sum,t)=>sum+t.maxScore,0);
  const numbers=[...new Set(tasks.map(t=>t.number))].sort((a,b)=>a-b);
  const secondary=secondaryScore(view.subjectSlug,tasks,points);
  const percent=max?Math.round(points/max*100):0;
  const columns="grid grid-cols-[1.4rem_minmax(0,1fr)_minmax(0,1.35fr)_3.5rem_4rem] sm:grid-cols-[3rem_1fr_1fr_1fr_6rem_6rem] items-center gap-1 text-center px-2 sm:px-5";
  return <section className="training-results space-y-5">
    <Link href="/" className="inline-flex items-center gap-2 font-medium text-blue-700"><ArrowLeft size={18}/>Назад</Link>
    <div className="rounded-2xl border border-blue-100 bg-white p-4 sm:p-7">
      <h1 className="text-xl font-bold sm:text-2xl">{view.subject}</h1>
      {view.status==="EXPIRED"&&<p>Время вышло</p>}
      <div aria-live="polite" className={"my-5 grid grid-cols-2 gap-x-2 gap-y-4 tabular-nums "+(secondary===null?"sm:grid-cols-3":"lg:grid-cols-4")}>
        <div><p className="muted text-sm">Первичный балл</p><strong className={"text-3xl sm:text-4xl "+scoreColor(percent)}>{points}</strong><span className="text-lg text-slate-500"> / {max}</span></div>
        {secondary!==null&&<div><p className="muted text-sm">Вторичный балл</p><strong className={"text-3xl sm:text-4xl "+scoreColor(secondary)}>{secondary}</strong><span className="text-lg text-slate-500"> / 100</span></div>}
        <div><p className="muted text-sm">Выполнение</p><strong className="text-3xl sm:text-4xl">{percent}%</strong></div>
        <div className={secondary===null?"col-span-2 flex items-center gap-2 sm:col-span-1 sm:block":""}><p className="muted flex items-center gap-1 text-sm"><Clock3 size={16}/>Время выполнения</p><strong className="text-xl sm:text-3xl">{clock(view.elapsed)}</strong></div>
      </div>
      {secondary!==null&&<p className="muted mb-3 text-sm">Шкала ЕГЭ-2026{pending>0?" · Предварительный результат":""}</p>}
      {pending>0&&<p className="mb-4 rounded-xl bg-blue-50 p-3 text-blue-900">Осталось проверить — {pending}. Откройте решение и выставьте баллы.</p>}
      <details className="border-t border-slate-200 pt-3 text-sm">
        <summary className="cursor-pointer text-blue-700">Подробная статистика</summary>
        <p className="py-2">Верно — {correct} · Ошибок — {wrong} · Без ответа — {empty}</p>
        {pending>0&&<p>Ожидают проверки — {pending}</p>}
        <p>Среднее время на задачу — {clock(view.elapsed/count)}</p>
        {numbers.map(n=>{
          const group=tasks.filter(t=>t.number===n);
          return <p key={n}>Задание №{n} — верно {group.filter(t=>solutions[t.id].correct).length} из {group.length}</p>
        })}
      </details>
    </div>
    <div className="grid grid-cols-2 gap-2">
      <Button asChild className="whitespace-normal text-center"><Link href="/practice">Новая тренировка</Link></Button>
      <Button asChild variant="outline"><Link href="/profile">Статистика</Link></Button>
    </div>
    <h2 className="pb-3 pt-2 text-xl font-semibold">Краткая сводка</h2>
    <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-blue-100 bg-white">
      <div className={columns+" bg-slate-50 py-3 text-[11px] min-[370px]:text-xs text-slate-600 sm:text-sm"}>
        <span>№</span><span className="hidden sm:block">Задание ЕГЭ</span><span>Мой ответ</span><span>Правильный ответ</span><span>Время</span><span>Решение</span>
      </div>
      {tasks.map(t=>{
        const result=solutions[t.id];
        const color=result.correct?"text-emerald-700":result.correct===false?"text-red-700":"text-slate-500";
        const open=!!expanded[t.id];
        const panelId="solution-"+t.id;
        return <article key={t.id}>
            <div className={columns+" py-2 text-sm tabular-nums sm:text-base"}>
              <span className="font-medium">{t.position}</span>
              <span className="hidden sm:block">№ {t.number}</span>
              {t.type==="LONG_TEXT"?<span className="col-span-2 text-sm font-medium text-blue-800">{result.assessed?"Самопроверка · "+result.score+" / "+t.maxScore:"Выставить баллы →"}</span>:<>
              <span className={"flex min-w-0 items-center justify-center gap-0.5 font-semibold "+color}>
                <span className="sr-only">{!t.answer?"Без ответа":result.correct===null?"Не проверено":result.correct?"Верно":"Неверно"}</span>
                {result.correct?<Check size={14} className="shrink-0"/>:result.correct===false?<X size={14} className="shrink-0"/>:null}
                <span className="break-all">{t.answer||"—"}</span>
              </span>
              <span className="break-all font-semibold text-emerald-700">{result.answer}</span></> }
              <span className="text-xs sm:text-sm">{clock(t.spent*1000).slice(t.spent<3600?3:0)}</span>
              <button type="button" aria-label={"Решение задачи "+t.position} aria-expanded={open} aria-controls={panelId}
                className="flex size-11 items-center justify-center justify-self-center rounded-lg text-blue-700 hover:bg-blue-50"
                onClick={()=>setExpanded(prev=>({...prev,[t.id]:!prev[t.id]}))}>
                <ChevronDown aria-hidden="true" size={18} className={open?"rotate-180":""}/>
              </button>
            </div>
            <div id={panelId} hidden={!open} className="space-y-3 bg-blue-50/60 p-4 sm:p-6">
              <p className="muted text-sm">Задание №{t.number} · Полученные баллы — {result.score}/{t.maxScore} · {[t.source,t.year,t.variant].filter(Boolean).join(" · ")}</p>
              <Statement task={t}/>
              <h3 className="font-semibold">Решение</h3>
              {open&&result.figure&&<Diagram src={result.figure} scan={result.figure.startsWith("data:image/webp")} solution/>}
              {open&&<Content text={result.solution}/>}
              {t.type==="LONG_TEXT"&&<fieldset className="space-y-2 rounded-xl bg-white p-3" disabled={!!saving}>
                <legend className="font-semibold">Самопроверка · до {t.maxScore} баллов</legend>
                <div className="break-words text-emerald-700"><Content text={"Ответ: "+result.answer}/></div>
                <div className="flex flex-wrap gap-2">{Array.from({length:t.maxScore+1},(_,i)=>
                  <button type="button" className="size-11 rounded-xl border border-blue-200 font-semibold text-blue-800 aria-pressed:bg-blue-700 aria-pressed:text-white" key={i} aria-pressed={result.assessed&&result.score===i} onClick={()=>assess(t.id,i)}>{i}</button>)}</div>
                <p role="status" className="text-sm">{failed===t.id?"Не удалось сохранить. Повторите выбор.":saving===t.id?"Сохраняем…":result.assessed?"Баллы сохранены. Можно изменить оценку.":"Выберите балл по критериям выше."}</p>
              </fieldset>}
            </div>
        </article>
      })}
    </div>
  </section>;
}
