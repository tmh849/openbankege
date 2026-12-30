"use client";
import {subtypesFor} from "@/lib/math-profile";
import {Editor} from "./editor";
import {Banks,Bulk,Coverage,Inbox,type Reports} from "./sections";
import {useEffect,useState} from "react";
import {Archive,ArrowLeft,Download,LogOut,Plus,Upload,LockKeyhole} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Content} from "@/components/practice/content";
import {parseBatch,sample,type Batch,type Entry} from "@/lib/bank-format";

export type Edit={id:string;updatedAt:string};
type Row=Edit&{difficulty:number;subtype:string|null;topics:string[];statementMarkdown:string;externalId:string;source:{name:string};subject:{name:string};taskNumber:{number:number}};
export type Catalog={
  unresolved:number;totals:{subjectId:string;taskNumberId:string;sourceId:string;_count:{_all:number}}[];
  rows:Row[];count:number;
  subjects:{id:string;name:string;slug:string;taskNumbers:{id:string;number:number;title:string;answerType:Entry["type"]}[]}[];
  sources:{id:string;isActive:boolean;_count:{tasks:number};name:string;slug:string;url?:string;license?:string}[];
  log:{id:string;action:string;createdAt:string;metadata?:{count?:number}}[]
};
type Preview={ticket:string;batch:Batch};
const initial={page:0,subject:"",source:"",query:"",archive:false,number:0};
const control="block min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal disabled:bg-slate-100";
const actions:Record<string,string>={CREATE:"Создание банка",RENAME:"Переименование банка",HIDE:"Отключение банка",SHOW:"Включение банка",DELETE:"Удаление банка",REPORT:"Статус жалобы",MODIFY:"Групповая правка",IMPORT:"Публикация",EDIT:"Редактирование",RESTORE:"Восстановление",ARCHIVE:"Архивирование"};
const blank=():Entry=>({...sample.tasks[0],statement:"",answer:"",solution:"",externalId:""});

export default function Admin(){
  const [tab,setTab]=useState("Задания");
  const [reports,setReports]=useState<Reports>({count:0,items:[]});
  const [closed,setClosed]=useState(false);
  const [reportPage,setReportPage]=useState(0);
  const [selected,setSelected]=useState<string[]>([]);
  const [data,setData]=useState<Catalog>();
  const [filter,setFilter]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [mode,setMode]=useState<"list"|"form"|"import">("list");
  const [entry,setEntry]=useState(blank);
  const [source,setSource]=useState("author");
  const [edit,setEdit]=useState<Edit>();
  const [preview,setPreview]=useState<Preview>();
  const [raw,setRaw]=useState("");
  const [index,setIndex]=useState(0);
  const [checked,setChecked]=useState(false);

  function reset(){
    setTab("Задания");setSelected([]);setReports({count:0,items:[]});setEdit(undefined);setPreview(undefined);setMode("list");setRaw("");setEntry(blank());setSource("author");
    setIndex(0);setChecked(false);setMessage("");setError("");
  }
  async function api<T,>(payload:object):Promise<T>{
    const response=await fetch("/api/admin",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store"});
    if(response.status===401){reset();setData(undefined)}
    const result=await response.json();
    if(!response.ok)throw Error(result.error||"Ошибка запроса");
    return result;
  }
  async function run(fn:()=>Promise<void>){
    setBusy(true);setError("");setMessage("");
    try{await fn()}catch(e){setError(e instanceof Error?e.message:"Не удалось выполнить операцию")}
    finally{setBusy(false)}
  }
  async function list(params=initial){
    const result=await api<Catalog>({action:"list",...params});
    if(!result.rows.length&&params.page>0)return list({...params,page:0});
    setSelected([]);setData(result);setFilter(params);
  }
  useEffect(()=>{
    void run(()=>list());
    // On mount only. Requests after login use the current filters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const notice=<>{error&&error!=="Войдите в панель"&&<p role="alert" className="whitespace-pre-line break-words rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
    {message&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{message}</p>}</>;
  if(!data)return <section className="panel mx-auto mt-8 max-w-md space-y-5 p-6">
    <LockKeyhole className="text-blue-700"/>
    <h1 className="text-2xl font-semibold">Управление заданиями</h1>
    <p className="muted text-sm">Для входа выполни в папке проекта <code>npm run admin:key</code>. При первом создании ключа перезапусти сайт.</p>
    <form className="space-y-4" onSubmit={e=>{
      e.preventDefault();
      const key=String(new FormData(e.currentTarget).get("key")).trim();
      void run(async()=>{await api({action:"login",key});await list()});
    }}>
      <label className="block">Ключ администратора<input type="password" autoComplete="current-password" name="key" className={control} required/></label>
      <Button className="w-full" disabled={busy}>Войти в панель</Button>
    </form>{notice}
  </section>;

  const numbers=data.subjects.find(s=>s.slug===entry.subject)?.taskNumbers??[];
  const subtypes=subtypesFor(entry.subject,entry.number);
  const sourceInfo=data.sources.find(s=>s.slug===source);
  async function loadReports(page:number,closed:boolean):Promise<void>{
    const inbox=await api<Reports>({action:"reports",page,closed});
    if(page&&!inbox.items.length)return loadReports(0,closed);
    setClosed(closed);setReports(inbox);setReportPage(page);
  }
  function manage(change:object,message:string){
    void run(async()=>{
      await api({action:"manage",change});
      await list(tab==="Банки"?initial:filter);
      if(tab==="Жалобы")await loadReports(reportPage,closed);
      setMessage(message);
    });
  }
  function upload(file:File){
    void run(async()=>{
      if(file.size>3145728)throw Error("Размер файла превышает 3 МБ");
      const base64=await new Promise<string>((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result).split(",")[1]);
        reader.onerror=()=>reject(Error("Не удалось прочитать файл"));
        reader.readAsDataURL(file);
      });
      const {path}=await api<{path:string}>({action:"manage",change:{op:"image",base64}});
      if(entry.images.includes(path))throw Error("Рисунок уже добавлен");
      setEntry({...entry,images:[...entry.images,path]});
    });
  }
  function open(row:{id:string}){
    void run(async()=>{
      const record=await api<{edit:Edit;entry:Entry;source:string}>({action:"read",id:row.id});
      reset();setEntry(record.entry);setSource(record.source);setEdit(record.edit);setMode("form");window.scrollTo(0,0);
    });
  }
  function toggle(row:Row){
    if(!confirm(filter.archive?"Вернуть задачу в тренировки?":"Убрать задачу из новых тренировок? Её можно будет восстановить из архива."))return;
    void run(async()=>{
      await api({action:filter.archive?"restore":"archive",id:row.id,updatedAt:row.updatedAt});
      await list(filter);setMessage(filter.archive?"Задача восстановлена":"Задача в архиве");
    });
  }
  function validate(){
    void run(async()=>{
      let payload:unknown;
      if(mode==="import"){
        try{payload=JSON.parse(raw.replace(/^\uFEFF/,""))}catch{throw Error("Не удалось прочитать JSON. Проверьте кавычки и запятые.")}
      }else payload={source,tasks:[entry],url:sourceInfo?.url??undefined,license:sourceInfo?.license??undefined};
      const parsed=parseBatch(payload);
      if(!parsed.data)throw Error(parsed.error);
      const result=await api<{ticket:string}>({action:"preview",batch:parsed.data,edit});
      setPreview({batch:parsed.data,ticket:result.ticket});setIndex(0);setChecked(false);
      window.scrollTo(0,0);
    });
  }
  function publish(){
    if(!preview||!checked)return;
    void run(async()=>{
      const result=await api<{count:number}>({action:"publish",...preview,edit});
      reset();await list();setMessage("Опубликовано задач — "+result.count);window.scrollTo(0,0);
    });
  }
  const task=preview?.batch.tasks[index];
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{mode==="list"?"Банк заданий":preview?"Предпросмотр":mode==="import"?"Импорт задач":edit?"Редактирование":"Новая задача"}</h1>
      <Button variant="ghost" disabled={busy} onClick={()=>void run(async()=>{await api({action:"logout"});reset();setData(undefined)})}><LogOut/>Выйти</Button>
    </div>
    {notice}
    <fieldset disabled={busy} className="space-y-4">
      {mode==="list"&&<nav aria-label="Управление" className="flex flex-wrap gap-1 border-b border-slate-200 pb-2">
        {["Задания","Банки","Жалобы","Статистика"].map(name=><button type="button" className="rounded-lg px-3 py-3 text-sm font-medium text-slate-600 aria-pressed:bg-blue-100 aria-pressed:text-blue-800" key={name} aria-pressed={tab===name} onClick={()=>{
          setError("");setMessage("");setTab(name);setSelected([]);
          if(name==="Жалобы")void run(()=>loadReports(0,false));
        }}>{name}{name==="Жалобы"&&data.unresolved>0?" · "+data.unresolved:""}</button>)}
      </nav>}
      {tab==="Банки"?<Banks data={data} manage={manage}/>:tab==="Статистика"?<Coverage data={data}/>:tab==="Жалобы"?<Inbox reports={reports} page={reportPage} closed={closed} load={(p,c)=>void run(()=>loadReports(p,c))} manage={manage} open={id=>open({id})}/>:mode==="list"?<>
        <div className="flex flex-wrap gap-2">
          <Button onClick={()=>{reset();setMode("form");setEntry({...blank(),externalId:crypto.randomUUID()})}}><Plus/>Добавить задачу</Button>
          <Button variant="outline" onClick={()=>{reset();setMode("import")}}><Upload/>Импорт JSON</Button>
          <Button variant="outline" onClick={()=>void run(()=>list({...initial,archive:!filter.archive}))}><Archive/>{filter.archive?"К опубликованным":"Архив"}</Button>
        </div>
        <form className="panel grid gap-3 p-4 sm:grid-cols-2" onSubmit={e=>{e.preventDefault();void run(()=>list({...filter,page:0}))}}>
          <select aria-label="Предмет" className={control} value={filter.subject} onChange={e=>setFilter({...filter,subject:e.target.value})}><option value="">Все предметы</option>{data.subjects.map(s=><option key={s.slug} value={s.slug}>{s.name}</option>)}</select>
          <select aria-label="Банк" className={control} value={filter.source} onChange={e=>setFilter({...filter,source:e.target.value})}><option value="">Все банки</option>{data.sources.map(s=><option value={s.slug} key={s.slug}>{s.name}</option>)}</select>
          <input className={control} placeholder="Условие или ID" aria-label="Поиск" maxLength={160} value={filter.query} onChange={e=>setFilter({...filter,query:e.target.value})}/>
          <div className="flex gap-2">
            <input className={control} type="number" placeholder="№ ЕГЭ" min={1} max={999} aria-label="Номер ЕГЭ" value={filter.number||""} onChange={e=>setFilter({...filter,number:Number(e.target.value)})}/>
            <Button>Найти</Button><Button type="button" variant="ghost" onClick={()=>void run(()=>list({...initial,archive:filter.archive}))}>Сбросить</Button>
          </div>
        </form>
        {!!data.rows.length&&<Bulk manage={manage} selected={data.rows.filter(r=>selected.includes(r.id)).map(({id,updatedAt})=>({id,updatedAt}))} archive={filter.archive} all={selected.length===data.rows.length} select={()=>setSelected(selected.length===data.rows.length?[]:data.rows.map(r=>r.id))}/>}
        <div className="panel divide-y divide-slate-100">
          <h2 className="p-4 font-semibold">{filter.archive?"В архиве":"Опубликовано"} · {data.count}</h2>
          {data.rows.map(r=><article key={r.id} className="flex flex-wrap items-center gap-3 p-4">
            <input type="checkbox" aria-label={"Выбрать "+r.externalId} checked={selected.includes(r.id)} onChange={()=>setSelected(prev=>prev.includes(r.id)?prev.filter(id=>id!==r.id):[...prev,r.id])}/>
            <div className="min-w-0 flex-[1_1_300px]"><p className="text-sm text-blue-700">№ {r.taskNumber.number} · {r.source.name}</p>
              <p className="line-clamp-2 break-words py-1">{r.statementMarkdown}</p>
              <small className="muted break-all">{r.subject.name} · {r.subtype&&r.subtype+" · "}Сложность {r.difficulty} из 5 · {r.topics.length?r.topics.join(", ")+" · ":""}{r.externalId}</small>
            </div>
            <div className="flex">{!filter.archive&&<Button variant="outline" onClick={()=>open(r)}>Изменить</Button>}
            <Button variant="ghost" onClick={()=>toggle(r)}>{filter.archive?"Восстановить":"В архив"}</Button></div>
          </article>)}
          {!data.count&&<p className="muted p-5">Нет заданий по этим условиям.</p>}
        </div>
        <div className="flex items-center justify-between">
          <Button variant="outline" disabled={!filter.page} onClick={()=>void run(()=>list({...filter,page:filter.page-1}))}>Назад</Button>
          <span>{filter.page+1} / {Math.max(1,Math.ceil(data.count/15))}</span>
          <Button variant="outline" disabled={(filter.page+1)*15>=data.count} onClick={()=>void run(()=>list({...filter,page:filter.page+1}))}>Далее</Button>
        </div>
        <details className="panel p-4"><summary className="cursor-pointer">Последние изменения</summary>
          {data.log.map(l=><p key={l.id} className="py-2 text-sm">{new Date(l.createdAt).toLocaleString("ru-RU")} · {actions[l.action]??l.action} {l.metadata?.count??""}</p>)}
        </details>
      </>:<>
        <Button variant="ghost" onClick={()=>{if(preview){setPreview(undefined);setError("")}else reset()}}><ArrowLeft/>{preview?"К редактированию":"К списку"}</Button>
        {preview&&task?<div className="panel space-y-4 p-5">
          <h2 className="font-semibold">Проверено задач — {preview.batch.tasks.length}</h2>
          <p className="muted text-sm">Проверены формат и совпадения. Сверьте правильность ответов и решений самостоятельно.</p>
          <select className={control} aria-label="Просмотр задания" value={index} onChange={e=>setIndex(Number(e.target.value))}>{preview.batch.tasks.map((t,i)=><option value={i} key={t.externalId}>{i+1}. № {t.number} · {t.title} · {t.externalId}</option>)}</select>
          <Content text={task.statement} images={task.images}/>
          <p className="break-all font-semibold text-emerald-700">Ответ — {task.answer}</p>
          <Content text={task.solution}/>
          <label className="flex gap-2"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>Условия, ответы, решения и право публикации проверены</label>
          <Button disabled={!checked||busy} onClick={publish}>Опубликовать</Button>
        </div>:<>
          {mode==="import"?<div className="panel space-y-4 p-5">
            <p>До 500 задач в одном JSON-файле. При ошибке не будет опубликовано ни одной задачи.</p>
            <a className="inline-flex items-center gap-2 text-blue-700" download="tasks.json" href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(sample,null,2))}><Download size={18}/>Скачать шаблон</a>
            <input className={control} aria-label="Выбрать файл" type="file" accept=".json,application/json" onChange={e=>{
              const file=e.target.files?.[0];if(!file)return;
              setRaw("");void run(async()=>{if(file.size>4500000)throw Error("Максимум 4,5 МБ");setRaw(await file.text())});
            }}/>
            <textarea className={control+" font-mono text-sm"} aria-label="JSON" placeholder="Или вставьте JSON сюда" value={raw} rows={12} onChange={e=>setRaw(e.target.value)}/>
          </div>:<div className="panel grid gap-4 p-4 sm:grid-cols-2">
            <label>Предмет<select className={control} value={entry.subject} onChange={e=>{
              const subject=e.target.value,n=data.subjects.find(s=>s.slug===subject)?.taskNumbers[0];
              if(n)setEntry({...entry,subject,number:n.number,subtype:undefined,title:n.title,type:n.answerType});
            }}>{data.subjects.map(s=><option value={s.slug} key={s.slug}>{s.name}</option>)}</select></label>
            <label>Номер и тема<select className={control} value={entry.number} onChange={e=>{
              const n=numbers.find(n=>n.number===Number(e.target.value));
              if(n)setEntry({...entry,number:n.number,subtype:undefined,title:n.title,type:n.answerType});
            }}>{numbers.map(n=><option value={n.number} key={n.number}>№ {n.number} · {n.title}</option>)}</select></label>
            {!!subtypes.length&&<label className="sm:col-span-2">Подтип задания<select className={control} value={entry.subtype??""} onChange={e=>setEntry({...entry,subtype:e.target.value||undefined})}>
              <option value="">Не указан</option>{subtypes.map(s=><option key={s}>{s}</option>)}
            </select></label>}
            {entry.type==="LONG_TEXT"&&<p className="sm:col-span-2 rounded-lg bg-amber-50 p-3">Часть 2 · развёрнутый ответ. Публикация будет доступна после добавления самопроверки.</p>}
            <label>Банк<select className={control} value={source} disabled={!!edit} onChange={e=>setSource(e.target.value)}>
              {!data.sources.some(s=>s.slug==="author")&&<option value="author">Авторский банк</option>}
              {data.sources.filter(s=>s.isActive||s.slug===source).map(s=><option disabled={!s.isActive} key={s.slug} value={s.slug}>{s.name}{!s.isActive?" (отключён)":""}</option>)}
            </select></label>
            <label>Внешний ID<input className={control} disabled={!!edit} value={entry.externalId} onChange={e=>setEntry({...entry,externalId:e.target.value})}/></label>
            <label>Год<input className={control} type="number" value={entry.year??""} onChange={e=>setEntry({...entry,year:Number(e.target.value)||undefined})}/></label>
            <label>Вариант<input className={control} value={entry.variant??""} onChange={e=>setEntry({...entry,variant:e.target.value||undefined})}/></label>
            <Editor entry={entry} setEntry={setEntry} upload={upload}/>
          </div>}
          <Button onClick={validate} disabled={busy||mode==="import"&&!raw.trim()||mode==="form"&&entry.type==="LONG_TEXT"}>Проверить и посмотреть</Button>
        </>}
      </>}
    </fieldset>
  </section>;
}
