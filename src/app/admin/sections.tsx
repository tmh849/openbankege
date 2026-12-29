import {useState} from "react";
import type {Catalog,Edit} from "./page";
import {Button} from "@/components/ui/button";

export type Reports={count:number;items:{id:string;comment:string;reason:string;status:string;createdAt:string;task:{id:string;status:string;externalId:string|null;statementMarkdown:string;taskNumber:{number:number}}}[]};
type Manage=(change:object,message:string)=>void;
const field="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-base";
export function Banks({data,manage}:{data:Catalog;manage:Manage}){
  const [name,setName]=useState("");
  const [editing,setEditing]=useState("");
  const [title,setTitle]=useState("");
  return <section className="space-y-4">
    <form className="panel flex gap-2 p-4" onSubmit={e=>{e.preventDefault();manage({op:"bank",name},"Банк создан");setName("")}}>
      <input className={field} placeholder="Название нового банка" aria-label="Название банка" maxLength={100} value={name} onChange={e=>setName(e.target.value)}/>
      <Button disabled={!name.trim()}>Создать</Button>
    </form>
    <div className="panel divide-y divide-slate-100">{data.sources.map(s=>
      <article key={s.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0 flex-[1_1_260px]">
          {editing===s.id?<input aria-label="Новое название" className={field} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/>:<h2 className="break-words font-semibold">{s.name}</h2>}
          <p className="muted text-sm">{s.isActive?"Доступен":"Отключён"} · Записей с архивом — {s._count.tasks}</p>
          <code className="break-all text-xs">{s.slug}</code>
        </div>
        <div className="flex flex-wrap gap-2">
          {editing===s.id?<><Button disabled={!title.trim()} onClick={()=>{manage({op:"bank",id:s.id,name:title},"Название обновлено");setEditing("")}}>Сохранить</Button><Button variant="ghost" onClick={()=>setEditing("")}>Отмена</Button></>:<>
            <Button variant="outline" onClick={()=>{setEditing(s.id);setTitle(s.name)}}>Переименовать</Button>
            <Button variant="ghost" onClick={()=>{
              if(s.isActive&&!confirm("Убрать банк из новых тренировок?"))return;
              manage({op:s.isActive?"hide":"show",id:s.id},s.isActive?"Банк отключён":"Банк включён");
            }}>{s.isActive?"Отключить":"Включить"}</Button>
            {!s._count.tasks&&<Button className="text-red-700" variant="ghost" onClick={()=>{if(confirm("Удалить пустой банк «"+s.name+"»?"))manage({op:"delete",id:s.id},"Банк удалён")}}>Удалить</Button>}
          </>}
        </div>
      </article>)}</div>
  </section>;
}
export function Coverage({data}:{data:Catalog}){
  const [bank,setBank]=useState("");
  const totals=data.totals.filter(row=>!bank||row.sourceId===bank);
  return <section className="space-y-4">
    <select aria-label="Банк для статистики" className={field} value={bank} onChange={e=>setBank(e.target.value)}>
      <option value="">Все активные банки</option>{data.sources.filter(s=>s.isActive).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
    <p className="muted text-sm">Доступно для тренировки · {totals.reduce((a,t)=>a+t._count._all,0)} задач</p>
    {data.subjects.map(s=>{
      const list=s.taskNumbers.map(n=>({...n,count:totals.filter(t=>t.taskNumberId===n.id).reduce((a,t)=>a+t._count._all,0)}));
      const max=Math.max(1,...list.map(n=>n.count));
      return <div key={s.id} className="panel space-y-3 p-4">
        <h2 className="font-semibold">{s.name} · {list.reduce((a,n)=>a+n.count,0)}</h2>
        {list.map(n=><div key={n.id} className="grid grid-cols-[minmax(0,1.5fr)_1fr_3rem] items-center gap-2 text-sm">
          <span>№ {n.number} · {n.title}</span>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600" style={{width:100*n.count/max+"%"}}/></div>
          <strong className="text-right tabular-nums">{n.count}</strong>
        </div>)}
      </div>;
    })}
  </section>;
}
export function Inbox({reports,page,closed,load,open,manage}:{reports:Reports;page:number;closed:boolean;load:(page:number,closed:boolean)=>void;open:(id:string)=>void;manage:Manage}){
  const statuses:Record<string,string>={OPEN:"Новая",REVIEWING:"В работе",RESOLVED:"Исправлена",REJECTED:"Отклонена"};
  return <section className="space-y-3">
    <div className="flex items-center justify-between"><h2 className="font-semibold">{closed?"Закрытые":"На проверке"} · {reports.count}</h2><Button variant="outline" onClick={()=>load(0,!closed)}>{closed?"На проверке":"Закрытые"}</Button></div>
    {!reports.items.length&&<p className="panel p-5">Здесь пока нет жалоб.</p>}
    {reports.items.map(r=><article key={r.id} className="panel space-y-3 p-4">
      <p className="muted text-sm">№ {r.task.taskNumber.number} · {new Date(r.createdAt).toLocaleString("ru-RU")}</p>
      <p className="line-clamp-3 break-words">{r.task.statementMarkdown}</p>
      <p className="break-words rounded-lg bg-amber-50 p-3">{r.comment||r.reason}</p>
      <div className="flex flex-wrap gap-2">
        {r.task.status==="PUBLISHED"&&r.task.externalId?<Button variant="outline" onClick={()=>open(r.task.id)}>Открыть задачу</Button>:<span>Архивная версия</span>}
        <select className={field+" max-w-48"} aria-label="Статус жалобы" value={r.status} onChange={e=>manage({op:"report",id:r.id,status:e.target.value},"Статус обновлён")}>
          {Object.entries(statuses).map(([v,n])=><option key={v} value={v}>{n}</option>)}
        </select>
      </div>
    </article>)}
    {reports.count>15&&<div className="flex justify-between"><Button disabled={!page} onClick={()=>load(page-1,closed)}>Назад</Button><Button disabled={(page+1)*15>=reports.count} onClick={()=>load(page+1,closed)}>Далее</Button></div>}
  </section>;
}
export function Bulk({selected,all,archive,select,manage}:{selected:Edit[];all:boolean;archive:boolean;select:()=>void;manage:Manage}){
  const [difficulty,setDifficulty]=useState("");
  const [topic,setTopic]=useState("");
  return <div className="flex flex-wrap items-center gap-2">
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={all} onChange={select}/>Вся страница</label>
    {!!selected.length&&<>
      <strong className="text-sm">Выбрано · {selected.length}</strong>
      {!archive&&<>
        <select className={field+" max-w-40"} aria-label="Сложность" value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="">Сложность</option>{[1,2,3,4,5].map(d=><option key={d}>{d}</option>)}</select>
        <input className={field+" max-w-44"} value={topic} aria-label="Добавить тему" placeholder="Добавить тему" maxLength={100} onChange={e=>setTopic(e.target.value)}/>
        <Button disabled={!difficulty&&!topic.trim()} onClick={()=>{
          if(confirm("Изменить выбранные задачи ("+selected.length+")?"))manage({op:"bulk",rows:selected,change:"modify",difficulty:Number(difficulty)||undefined,topic:topic.trim()||undefined},"Задания обновлены");
        }}>Применить</Button>
      </>}
      <Button variant="outline" onClick={()=>{
        if(confirm((archive?"Восстановить":"Архивировать")+" выбранные задачи ("+selected.length+")?"))manage({op:"bulk",rows:selected,change:archive?"restore":"archive"},archive?"Задания восстановлены":"Задания в архиве");
      }}>{archive?"Восстановить выбранные":"Архивировать выбранные"}</Button>
    </>}
  </div>;
}
