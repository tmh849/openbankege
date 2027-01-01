"use client";

import {profile} from "@/lib/math-profile";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, ArrowLeft, ArrowRight, Check, ChevronRight, Clock3, Hourglass, Minus, Plus, SlidersHorizontal, TimerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SubjectIcon } from "@/components/subject-icon";
import {
  bankCount, numberCount, taskWord, describeTime, filterLabels, practiceConfigSchema, validateAvailability, filters,
  type Catalog, type HistoryFilter, type PracticeConfig,
} from "@/lib/practice-config";

const stepNames = ["Предмет", "Банки", "Задания", "Настройки", "Сводка"];
const headings = ["Выбери предмет", "Выбери банки задач", "Настрой количество задач", "Условия тренировки", "Проверь настройки"];
const descriptions = [
  "С какого предмета начнём?",
  "Можно выбрать несколько источников.",
  "Укажи, сколько задач взять по каждому номеру.",
  "Выбери порядок заданий, время и режим тренировки.",
  "Убедись, что подборка соответствует твоей цели.",
];
const timeModes = [
  { value: "LIMIT", title: "Таймер", description: "Ограничение по времени", Icon: Hourglass },
  { value: "STOPWATCH", title: "Секундомер", description: "Считаем время вверх", Icon: Clock3 },
  { value: "NONE", title: "Без времени", description: "Решай в своём темпе", Icon: TimerOff },
] as const;

export function Builder({ catalog, initialSubject }: { catalog: Catalog; initialSubject?: string }) {
  const preselected = catalog.subjects.find(s => s.slug === initialSubject);
  const [step, setStep] = useState(preselected ? 1 : 0);
  const [subjectId, setSubjectId] = useState(preselected?.id ?? "");
  const [sourceIds, setSourceIds] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [timeMode, setTimeMode] = useState<PracticeConfig["timeMode"]>("LIMIT");
  const [minutes, setMinutes] = useState("235");
  const [order, setOrder] = useState<PracticeConfig["order"]>("number");
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [feedback, setFeedback] = useState<PracticeConfig["feedback"]>("end");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  
  const headingRef = useRef<HTMLHeadingElement>(null);
  const didMount = useRef(false);

  useEffect(() => {
    if (didMount.current) headingRef.current?.focus({ preventScroll: true });
    else didMount.current = true;
  }, [step]);

  const subject = catalog.subjects.find(s => s.id === subjectId);
  const availableBanks = catalog.sources.filter(s => bankCount(catalog, subjectId, s.id) > 0);
  const numbers = subject?.taskNumbers ?? [];
  const [kinds,setKinds]=useState<Record<string,string>>({});
  const maxFor = (id:string,kind=kinds[id])=>numberCount(catalog,subjectId,sourceIds,id,filter,kind);
  const isProfile=subject?.slug==="math-profile";
  const valueFor = (id: string) => quantities[id] ?? "0";
  const validInteger = (v: string) => /^\d+$/.test(v) && Number.isSafeInteger(Number(v));
  const parsedCount = (id: string) => validInteger(valueFor(id)) ? Number(valueFor(id)) : 0;
  const total = numbers.reduce((sum, n) => sum + parsedCount(n.id), 0);
  const invalidQuantity = numbers.some(n => (valueFor(n.id) !== "" && !validInteger(valueFor(n.id))) || parsedCount(n.id) > maxFor(n.id));
  const validQuantity = total > 0 && !invalidQuantity;
  const validTime = timeMode !== "LIMIT" || (validInteger(minutes) && Number(minutes) >= 1 && Number(minutes) <= 1440);
  const chosenBanks = catalog.sources.filter(s => sourceIds.includes(s.id));
  const maxTotal = numbers.reduce((sum, n) => sum + maxFor(n.id), 0);
  const [original,setOriginal]=useState<number>();
  const [edition,setEdition]=useState(0);
  const book=chosenBanks.find(s=>s.slug==="yashchenko-2027");
  const variants=catalog.originals??[];
  const missingNumbers=numbers.filter(n=>!numberCount(catalog,subjectId,sourceIds,n.id,"all"));
  const ready=numbers.length===19&&!missingNumbers.length;
  function createVariant(v?:number){
    if(v?(!book||!variants.includes(v)):!ready)return;
    setOriginal(v);
    setKinds({});setFilter("all");setOrder("number");
    setQuantities(Object.fromEntries(numbers.map(n=>[n.id,"1"])));
    go(3);
  }
  const config: PracticeConfig = {
    original, subjectId, sourceIds:original&&book?[book.id]:sourceIds,
    quantities: numbers.filter(n => parsedCount(n.id) > 0).map(n => ({ taskNumberId: n.id, ...(kinds[n.id]?{subtype:kinds[n.id]}:{}), count: parsedCount(n.id) })),
    timeMode, timeLimitMinutes: timeMode === "LIMIT" ? Number(minutes) : null,
    order, filter, feedback,
  };

  function go(next: number) {
    if(next<3)setOriginal(undefined);
    setError("");  setStep(next);
    if (window.innerWidth < 768) window.scrollTo({top: 0, behavior: "auto"});
  }

  function selectSubject(id: string) {
    if (id !== subjectId) { setSubjectId(id); setSourceIds([]); setQuantities({});setKinds({}); }
    setError("");
  }

  function fixQuantities() {
    setQuantities(Object.fromEntries(numbers.map(n => [n.id, String(Math.min(parsedCount(n.id), maxFor(n.id)))])));
    setError("");
  }

  const canNext = step === 0 ? Boolean(subject) : step === 1 ? sourceIds.length > 0 : step === 2 ? validQuantity : validQuantity && validTime;

  async function prepare() {
    if (pending) return;
    const parsed = practiceConfigSchema.safeParse(config);
    if (!parsed.success) { setError("Проверь, что выбраны задачи и правильно указано время."); return; }
    const invalid = validateAvailability(catalog, parsed.data);
    if (invalid) { setError(invalid); return; }
    setPending(true); setError("");
    try {
      const response = await fetch("/api/practice/prepare", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data),
      });
      const result = await response.json() as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !result.ok) { setError(result.error ?? "Не удалось подготовить тренировку."); return; }
      window.location.assign("/practice/run?id=" + encodeURIComponent(result.id!));
    } catch { setError("Не удалось связаться с сервером. Попробуй ещё раз."); }
    finally { setPending(false); }
  }

  const bookPicker=isProfile&&book?<section className="book-picker" aria-label="Варианты из сборника">
    <h2><BookOpen size={21} aria-hidden/>Сборник Ященко 2026</h2>
    <p>Выбери полный вариант из сборника. Все 19 заданий будут в том же порядке, что и в книге.</p>
    {variants.length?<div className="book-controls">
      <label>
        <select aria-label="Вариант из сборника" value={edition||variants[0]} onChange={e=>setEdition(Number(e.target.value))}>
          {variants.map(v=><option key={v} value={v}>Вариант {v}</option>)}
        </select>
        <ChevronDown size={18} aria-hidden/>
      </label>
      <Button type="button" onClick={()=>createVariant(edition||variants[0])}>Открыть вариант <ArrowRight size={17}/></Button>
    </div>:<p>Полных вариантов пока нет.</p>}
  </section>:null;

  return <>
    <Link href="/" className="back-link"><ArrowLeft size={17}/> На главную</Link>
    <div className="page-title"><div><h1>Новая тренировка</h1><p>Собери свою подборку заданий ЕГЭ.</p></div></div>
    <nav className="stepper" aria-label="Шаги настройки">
      {stepNames.map((name, i) => <button type="button" className={`step ${i === step ? "current" : i < step ? "done" : ""}`} disabled={i > step || pending} aria-current={i === step ? "step" : undefined} key={name} onClick={() => go(i)}>
        <span className="step-index">{i < step ? <Check size={16}/> : i+1}</span><span className="step-name">{name}</span>{i < 4 && <ChevronRight className="step-chevron" size={16}/>}
      </button>)}
    </nav>
    <div className="builder-grid">
      <section className="panel builder-panel">
        <>
          <div className="builder-heading"><span className="step-kicker">Шаг {step + 1} из 5</span><h2 tabIndex={-1} ref={headingRef}>{headings[step]}</h2><p>{descriptions[step]}</p></div>
          {step === 0 && <fieldset className="choices" aria-label="Предмет">
            {catalog.subjects.map(s => {
              const count = catalog.counts.all.filter(r => r.subjectId === s.id).reduce((sum,r) => sum+r.count,0);
              return <label className={`choice subject-choice ${s.id === subjectId ? "selected" : ""}`} key={s.id}>
                <SubjectIcon slug={s.slug}/><span className="choice-text"><strong>{s.name}</strong><small>{count} {taskWord(count)} в банках</small></span>
                <input type="radio" name="subject" checked={s.id === subjectId} onChange={() => selectSubject(s.id)}/>
              </label>;
            })}
            {!catalog.subjects.length && <p className="muted">Предметы пока отсутствуют.</p>}
          </fieldset>}
          {step === 1 && <>
            <div className="selection-bar"><span>{sourceIds.length} из {availableBanks.length} выбрано</span><div><button type="button" onClick={() => setSourceIds(availableBanks.map(s => s.id))}>Выбрать все</button><button type="button" onClick={() => setSourceIds([])}>Сбросить</button></div></div>
            <fieldset className="choices" aria-label="Банки задач">
              {availableBanks.map(s => <label key={s.id} className={`choice ${sourceIds.includes(s.id) ? "selected" : ""}`}>
                <input type="checkbox" checked={sourceIds.includes(s.id)} onChange={e => setSourceIds(ids => e.target.checked ? [...ids,s.id] : ids.filter(id => id !== s.id))}/>
                <span className="choice-text"><strong>{s.name}</strong><small>{bankCount(catalog, subjectId, s.id)} {taskWord(bankCount(catalog, subjectId, s.id))}</small></span>
              </label>)}
              {!availableBanks.length && <p className="muted">Для выбранного предмета пока нет доступных задач.</p>}
            </fieldset>
            <p className="helper-text">{subject?.slug==="math-profile"?"Условия, чертежи и ответы доступны прямо в тренировке.":"Здесь показаны активные банки с опубликованными задачами."}</p>
          </>}
          {step === 2 && <>
            {bookPicker}
            <div className="selection-bar"><span><strong>Выбрано {total}</strong> из {maxTotal}</span><div><button type="button" onClick={() => setQuantities(Object.fromEntries(numbers.map(n => [n.id,String(maxFor(n.id))])))}>Взять все</button><button type="button" onClick={() => {setQuantities({});setKinds({})}}>Сбросить</button></div></div>
            <div className="numbers-list">
              {numbers.map(n => {
                const max = maxFor(n.id), count = parsedCount(n.id), value = valueFor(n.id);
                const tooMany = count > max, malformed = value !== "" && !validInteger(value);
                const errorId = `qty-error-${n.id}`;
                const info=isProfile?profile[n.number-1]:undefined;
                return <div key={n.id} className="number-row">
                  {info&&(n.number===1||n.number===13)&&<h3 className="w-full text-sm font-semibold text-blue-800">{n.number===1?"Часть 1 · Краткий ответ":"Часть 2 · Развёрнутый ответ"}</h3>}
                  <div className="number-main"><span className="number-tag">{n.number}</span><div><label htmlFor={`qty-${n.id}`}><strong>{n.title}</strong></label><small>{n.topic ? n.topic + " · " : ""}{info?.isPartTwo?"до "+info.maxScore+" баллов · доступно "+max:"доступно "+max}</small></div></div>
                  {<div className="quantity-control">
                    <button type="button" className="quantity-button" aria-label={`Уменьшить количество задания №${n.number}`} disabled={count <= 0} onClick={() => setQuantities(q => ({...q,[n.id]:String(Math.max(0,count-1))}))}><Minus size={17}/></button>
                    <input id={`qty-${n.id}`} aria-label={`Количество задач №${n.number}`} aria-invalid={tooMany || malformed} aria-describedby={tooMany || malformed ? errorId : undefined} inputMode="numeric" value={value}
                      onChange={e => setQuantities(q => ({...q,[n.id]:e.target.value}))}/>
                    <button type="button" className="quantity-button" aria-label={`Увеличить количество задания №${n.number}`} disabled={count >= max} onClick={() => setQuantities(q => ({...q,[n.id]:String(count+1)}))}><Plus size={17}/></button>
                  </div>}
                  {info&&(
                    <select className="min-h-11 w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm" aria-label={"Подтип задания №"+n.number}
                      value={kinds[n.id]??""} onChange={e=>{
                        const kind=e.target.value;
                        setKinds(prev=>({...prev,[n.id]:kind}));
                      }}>
                      <option value="">Все подтипы · {maxFor(n.id,"")}</option>
                      {info.subtypes.map(kind=>{
                        const available=maxFor(n.id,kind);
                        return <option key={kind} value={kind} disabled={!available}>{kind} · {available}</option>;
                      })}
                    </select>)}
                  {(tooMany || malformed) && <div className="quantity-error" id={errorId} role="alert">{tooMany ? `Доступно только ${max}.` : "Укажи целое неотрицательное число."} <button type="button" onClick={() => setQuantities(q => ({...q,[n.id]:String(tooMany ? max : 0)}))}>{tooMany ? "Поставить максимум" : "Сбросить"}</button></div>}
                </div>;
              })}
              {!numbers.length && <p className="muted">Номера заданий пока не добавлены.</p>}
            </div>
            <p className="helper-text">Нулевое количество означает, что этот номер не войдёт в подборку.</p>
          </>}
          {step === 3 && <div className="settings-stack">
            <fieldset><legend>Режим времени</legend><div className="time-grid">
              {timeModes.map(({value, title, description, Icon}) => <label className={`time-choice ${timeMode === value ? "selected" : ""}`} key={value}>
                <input type="radio" name="timeMode" checked={timeMode === value} onChange={() => setTimeMode(value)}/>
                <Icon size={20}/><strong>{title}</strong><small>{description}</small>
              </label>)}
            </div>
            {timeMode === "LIMIT" && <div className="time-input-row"><div><label htmlFor="minutes">Лимит времени</label><small>235 минут — 3 часа 55 минут</small></div><div className="time-input"><input id="minutes" inputMode="numeric" value={minutes} onChange={e => setMinutes(e.target.value)} aria-invalid={!validTime}/><span>мин</span></div></div>}
            {!validTime && <p className="error-text" role="alert">Укажи целое число от 1 до 1440 минут.</p>}
            </fieldset>
            <fieldset disabled={!!original}><legend>Порядок заданий</legend><div className="segmented">
              {([["number","По номерам"],["shuffle","Перемешать"]] as const).map(([v,label]) => <label key={v}><input type="radio" name="order" checked={order === v} onChange={() => setOrder(v)}/><span>{label}</span></label>)}
            </div></fieldset>
            <fieldset disabled={!!original}><legend>Какие задачи включать</legend><div className="choices compact-choices">
              {filters.map(v => <label key={v} className={`choice ${filter === v ? "selected" : ""}`}><input type="radio" name="historyFilter" checked={filter === v} onChange={() => setFilter(v)}/><span className="choice-text"><strong>{filterLabels[v]}</strong></span></label>)}
            </div>
            <p className="helper-text">Учитываются предыдущие тренировки гостевого профиля. Новыми считаются задачи, которые ещё не открывались.</p>
            {!validQuantity && <div className="notice warning" role="alert"><p>С выбранным фильтром доступно {maxTotal} {taskWord(maxTotal)}. Измени количество или фильтр.</p><div className="notice-actions"><button type="button" onClick={fixQuantities}>Применить доступный максимум</button><button type="button" onClick={() => go(2)}>К количеству</button></div></div>}
            </fieldset>
            <fieldset><legend>Показ ответа</legend><div className="choices compact-choices">
              {([["end","Только в конце"],["immediate","Сразу после ответа (позже)"]] as const).map(([v,label]) => <label key={v} className={`choice ${feedback === v ? "selected" : ""}`}><input type="radio" name="feedback" disabled={v === "immediate"} checked={feedback === v} onChange={() => setFeedback(v)}/><span className="choice-text"><strong>{label}</strong></span></label>)}
            </div></fieldset>
          </div>}
          {step === 4 && <div className="review">
            <div className="review-row"><div><span>Предмет</span><strong>{subject?.name ?? "—"}</strong></div><button type="button" onClick={() => go(0)}>Изменить</button></div>
            <div className="review-row"><div><span>Банки задач</span><ul>{chosenBanks.filter(s=>!original||s===book).map(s => <li key={s.id}>{s.name}</li>)}</ul></div><button type="button" onClick={() => go(1)}>Изменить</button></div>
            <div className="review-row"><div><span>Задания</span><ul>{numbers.filter(n => parsedCount(n.id) > 0).map(n => <li key={n.id}>№{n.number} · {kinds[n.id]&&kinds[n.id]+" · "}{parsedCount(n.id)} {taskWord(parsedCount(n.id))}</li>)}</ul></div><button type="button" onClick={() => go(2)}>Изменить</button></div>
            <div className="review-row"><div><span>Условия</span><strong>{describeTime(timeMode, config.timeLimitMinutes)} · {order === "number" ? "По номерам" : "Перемешать"}</strong><p>{filterLabels[filter]} · {feedback === "end" ? "Ответы в конце" : "Ответы сразу"}</p></div><button type="button" onClick={() => go(3)}>Изменить</button></div>
            <div className="notice"><SlidersHorizontal size={19}/><p>Краткие ответы подтвердите кнопкой «Сохранить». Задачи второй части решайте на бумаге и оцените после завершения.</p></div>
          </div>}
          {error && <p className="notice warning" role="alert">{error}</p>}
          <div className="wizard-actions">
            {step > 0 ? <Button type="button" variant="outline" onClick={() => go(step-1)} disabled={pending}><ArrowLeft/> Назад</Button> : <Button asChild variant="outline"><Link href="/"><ArrowLeft/> Назад</Link></Button>}
            {step < 4 ? <Button type="button" disabled={!canNext} onClick={() => go(step+1)}>Далее <ArrowRight/></Button> : <Button type="button" disabled={!canNext || pending} onClick={prepare}>{pending ? "Проверяем…" : "Начать тренировку"} <ArrowRight/></Button>}
          </div>
        </>
      </section>
      <div className="summary-stack space-y-4">
      <aside className="panel summary-panel" aria-label="Текущая подборка">
        <h2>Твоя подборка</h2>
        <div className="summary-total" aria-live="polite"><strong>{total}</strong><span>{taskWord(total)} выбрано</span></div>
        <dl className="summary-details">
          <div><dt>Предмет</dt><dd>{subject?.name ?? "Не выбран"}</dd></div>
          <div><dt>Банки</dt><dd>{original?"Сборник Ященко 2026 · Вариант "+original:sourceIds.length || "Не выбраны"}</dd></div>
          <div><dt>Время</dt><dd>{describeTime(timeMode, config.timeLimitMinutes)}</dd></div>
          <div><dt>Порядок</dt><dd>{order === "number" ? "По номерам" : "Перемешать"}</dd></div>
        </dl>
        <div className="summary-note"><Clock3 size={17}/><span>Время начнёт отсчитываться только после старта тренировки.</span></div>
      </aside>
      {step===2&&isProfile&&<section className="panel space-y-3 p-5" aria-label="Случайный вариант">
        <h2 className="font-semibold">Случайный вариант</h2>
        <p className="text-sm leading-relaxed text-slate-600">19 заданий, по одному каждого номера. При старте случайно выберем задачи из ваших банков. Количество и фильтры сбросятся.</p>
        {!ready&&<p className="text-sm text-amber-800">В выбранных банках не хватает заданий № {missingNumbers.map(n=>n.number).join(", ")}. Выбери дополнительные банки.</p>}
        <Button type="button" className="w-full" disabled={!ready} onClick={()=>createVariant()}>Создать вариант</Button>
        <p className="text-xs text-slate-500">Дальше можно настроить время.</p>
      </section>}
      </div>
    </div>
  </>;
}
