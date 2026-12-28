import Link from "next/link";
import {prisma} from "@/lib/prisma";
import {DeleteTraining} from "./delete-training";

export async function History({userId,recent=false}:{userId:string;recent?:boolean}){
  const rows=await prisma.practiceSession.findMany({
    where:{userId,hiddenAt:null},
    orderBy:{startedAt:"desc"},take:recent?8:undefined,
    select:{id:true,status:true,subject:{select:{name:true}},startedAt:true,timeLimitSeconds:true}
  });
  if(!rows.length)return recent?null:<div className="panel empty-panel"><h3>История пока пуста</h3><Link className="text-link" href="/practice">Создать тренировку</Link></div>;
  return <section className="panel mb-5 divide-y divide-slate-100 px-4">
    {recent&&<div className="flex flex-wrap justify-between gap-2 py-4"><h2 className="font-semibold">Последние тренировки</h2><Link className="text-blue-700" href="/profile">Вся история</Link></div>}
    {rows.map(s=>{
      const title=s.subject.name+" · "+s.startedAt.toLocaleString("ru-RU",{timeZone:"Europe/Moscow"});
      const active=s.status==="ACTIVE";
      return <div key={s.id} className="flex items-center gap-2">
        <Link className="flex flex-1 flex-wrap justify-between gap-2 py-4" href={"/practice/run?id="+s.id}>
          <span>{title}</span>
          <strong className="text-blue-700">{active&&(!s.timeLimitSeconds||Date.now()<+s.startedAt+s.timeLimitSeconds*1000)?"Продолжить":"Открыть разбор"}</strong>
        </Link>
        <DeleteTraining id={s.id} title={title} active={active}/>
      </div>
    })}
  </section>;
}
