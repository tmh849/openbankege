import {createHash} from "node:crypto";
import type {PrismaClient} from "@prisma/client";
import katex from "katex";

import {profile} from "../src/lib/math-profile";
export const titles=profile.map(n=>n.title);
const f=String.raw;
const decimal=(n:number)=>String(Number(n.toFixed(8))).replace(".",",");
export type Problem={number:number;variant:string;statement:string;answer:string;solution:string;image?:string};
export function training(){
  const rows:Problem[]=[];
  for(let i=1;i<=8;i++){
    const add=(number:number,statement:string,answer:number,solution:string,image?:string)=>{
      rows.push({number,statement,answer:decimal(answer),solution,variant:"Вариант "+i,...(image?{image}:{})});
    };
    const a=i+2,b=i+4,c=i+6;
    if(i%2){
      add(1,f`В прямоугольном треугольнике $ABC$ угол $C$ прямой, $AC=${3*a}$, $BC=${4*a}$. Найдите длину медианы $CM$.`,2.5*a,
        f`По теореме Пифагора $AB=\sqrt{${3*a}^2+${4*a}^2}=${5*a}$. Медиана к гипотенузе равна её половине. Значит, $CM=\frac{${5*a}}{2}=${decimal(2.5*a)}$.`,"/math/median.svg");
      add(2,f`Найдите скалярное произведение векторов $\vec a=(${a};-2)$ и $\vec b=(${b};3)$.`,a*b-6,
        f`Складываем произведения соответствующих координат. Получаем $\vec a\cdot\vec b=${a}\cdot${b}-2\cdot3=${a*b-6}$.`);
      add(3,f`У конуса радиус основания равен $${a}$, высота равна $${3*b}$. Найдите $V/\pi$, где $V$ — объём конуса.`,a*a*b,
        f`Объём конуса равен трети произведения площади основания на высоту. Поэтому $\frac V\pi=\frac{${a}^2\cdot${3*b}}3=${a*a*b}$.`);
      add(4,`В коробке 20 одинаковых на ощупь жетонов. Состав указан в таблице. Какова вероятность наугад достать синий жетон?\n|Цвет|Количество|\n|---|---|\n|Синий|${a}|\n|Белый|${20-a}|`,a/20,
        f`У каждого из 20 жетонов одинаковый шанс. Синих жетонов ${a}, поэтому $P=\frac{${a}}{20}=${decimal(a/20)}$.`);
      add(5,`Вероятность попадания при одном броске равна ${decimal(i/10)}. Броски независимы. Какова вероятность хотя бы одного попадания за два броска?`,1-(1-i/10)**2,
        f`Противоположное событие — два промаха. Один промах имеет вероятность $${decimal(1-i/10)}$. Для двух независимых бросков получаем $P=1-${decimal(1-i/10)}^2=${decimal(1-(1-i/10)**2)}$.`);
      add(6,f`Решите уравнение $\log_2(x-${a})=${i}$.`,a+2**i,
        f`По определению логарифма $x-${a}=2^{${i}}=${2**i}$. Отсюда $x=${a+2**i}$. Аргумент логарифма положителен.`);
      add(7,f`Найдите значение $\frac{3^{${a}}\cdot 3^{${b}}}{3^{${c}}}$.`,3**i,
        f`При умножении степеней складываем показатели, при делении вычитаем. Получаем $3^{${a}+${b}-${c}}=3^{${i}}=${3**i}$.`);
      add(8,f`Найдите угловой коэффициент касательной к графику $y=x^2-${a}x+1$ в точке с абсциссой $${b}$.`,2*b-a,
        f`Коэффициент равен значению производной в точке касания. Из $y'=2x-${a}$ получаем $y'(${b})=2\cdot${b}-${a}=${2*b-a}$.`);
      add(9,f`Путь тела в метрах задан формулой $s=\frac{at^2}{2}$. Ускорение равно $${2*a}$ м/с². Через сколько секунд тело пройдёт $${a*b*b}$ м?`,b,
        f`Подставим данные. Получим $${a}t^2=${a*b*b}$, значит $t^2=${b*b}$. Время положительно, поэтому $t=${b}$ с.`);
      add(10,`Первый насос наполняет бассейн за ${3*a} ч, второй за ${6*a} ч. За сколько часов они наполнят пустой бассейн вместе?`,2*a,
        f`За час насосы заполняют $\frac1{${3*a}}+\frac1{${6*a}}=\frac1{${2*a}}$ бассейна. На весь объём потребуется ${2*a} ч.`);
      add(11,f`Прямая $y=kx+${a}$ проходит через точку $(2;${2*b+a})$. Найдите значение функции при $x=3$.`,3*b+a,
        f`Из условия $2k+${a}=${2*b+a}$, откуда $k=${b}$. Теперь $y(3)=3\cdot${b}+${a}=${3*b+a}$.`);
      add(12,f`Найдите точку минимума функции $y=x^3-${3*a*a}x+4$.`,a,
        f`Производная $y'=3(x-${a})(x+${a})$. В точке $-${a}$ знак меняется с плюса на минус, а в точке $${a}$ с минуса на плюс. Минимум достигается при $x=${a}$.`);
    }else{
      add(1,f`В окружности с центром $O$ меньшая дуга $AB$ равна $${12*a}^\circ$. Точка $C$ лежит на большей дуге. Найдите угол $ACB$ в градусах.`,6*a,
        f`Вписанный угол опирается на меньшую дугу. Его величина равна половине дуги, то есть $${12*a}/2=${6*a}$ градусов.`);
      add(2,f`Даны точки $A=(2;-1)$ и $B=(${3*a+2};${4*a-1})$. Найдите длину вектора $\overrightarrow{AB}$.`,5*a,
        f`Вычитаем координаты начала из координат конца. Получаем $(${3*a};${4*a})$. Длина равна $\sqrt{${3*a}^2+${4*a}^2}=${5*a}$.`);
      add(3,`У правильной четырёхугольной пирамиды сторона основания равна ${a}, высота равна ${3*c}. Найдите объём пирамиды.`,a*a*c,
        f`Основание — квадрат площади $${a}^2$. Объём равен $V=\frac13\cdot${a}^2\cdot${3*c}=${a*a*c}$.`);
      add(4,`На фестиваль приехали 40 команд. Из них ${b} представляют один город. Порядок выступлений определяют жребием. Какова вероятность, что первой выступит команда из этого города?`,b/40,
        f`Первой с одинаковой вероятностью может оказаться каждая команда. Из 40 исходов подходят ${b}. Вероятность равна $\frac{${b}}{40}=${decimal(b/40)}$.`);
      add(5,`Каждый из двух независимых датчиков срабатывает с вероятностью ${decimal(i/10)}. Найдите вероятность того, что сработает ровно один датчик.`,2*i*(10-i)/100,
        f`Есть два несовместных случая. В каждом один датчик срабатывает, второй нет. Складываем вероятности $2\cdot${decimal(i/10)}\cdot${decimal(1-i/10)}=${decimal(2*i*(10-i)/100)}$.`);
      add(6,f`Найдите корень уравнения $\sqrt{3x+${a*a-3*i}}=${a}$.`,i,
        f`Обе части неотрицательны. После возведения в квадрат $3x+${a*a-3*i}=${a*a}$. Тогда $3x=${3*i}$ и $x=${i}$.`);
      add(7,f`Вычислите $\sqrt{${a*a*3}}\cdot\sqrt{3}$.`,3*a,
        f`Оба подкоренных числа положительны. Объединим корни $\sqrt{${a*a*9}}=${3*a}$.`);
      add(8,f`Функция $F$ — первообразная $f(x)=2x+3$. Найдите $F(${a})-F(1)$.`,a*a+3*a-4,
        f`Любая первообразная имеет вид $F(x)=x^2+3x+C$. Константы при вычитании сокращаются. Получаем $${a*a}+\, ${3*a}-4=${a*a+3*a-4}$.`);
      add(9,f`По формуле $P=I^2R$ определяют мощность в ваттах. Сопротивление равно $${b}$ Ом, мощность $${a*a*b}$ Вт. Найдите положительную силу тока в амперах.`,a,
        f`Делим мощность на сопротивление. Получаем $I^2=\frac{${a*a*b}}{${b}}=${a*a}$. Положительный корень равен ${a} А.`);
      add(10,`Путешественник проехал половину пути со скоростью ${3*a} км/ч, вторую половину со скоростью ${6*a} км/ч. Найдите среднюю скорость за весь путь в км/ч.`,4*a,
        f`Пусть каждая половина пути равна ${6*a} км. На первую уйдёт 2 ч, на вторую 1 ч. Средняя скорость равна $\frac{${12*a}}3=${4*a}$ км/ч.`);
      add(11,f`Графики $y=\frac{${a*a}}x$ и $y=x$ пересекаются в двух точках. Найдите абсциссу правой точки.`,a,
        f`В точке пересечения $x^2=${a*a}$. Корни равны $\pm${a}$. У правой точки абсцисса больше, поэтому берём ${a}.`);
      add(12,f`Найдите наименьшее значение функции $y=x^2-${2*a}x+${a*a+c}$ на отрезке $[0;12]$.`,c,
        f`Выделим квадрат $y=(x-${a})^2+${c}$. Точка $x=${a}$ лежит на отрезке. Квадрат там равен нулю, поэтому минимум равен ${c}.`);
    }
  }
  return rows;
}

export const guideUrl="https://synergy.ru/assets/upload/news/articles_ege/ege/"+encodeURIComponent("2025 открытый вариант")+"/matematika_prof_metadata.pdf";
export function guide():Problem[]{
  const rows:[number,string,string][]=[
    [1,"21",f`Высота треугольника ABE равна высоте параллелограмма, а основание вдвое короче. Его площадь составляет четверть всей площади, то есть 7. У оставшейся трапеции площадь $28-7=21$.`],
    [2,"15",f`Складываем векторы по координатам и получаем $(4;-3)$. У второго выражения координаты $(14-2;7+4)=(12;11)$. Скалярное произведение равно $4\cdot12-3\cdot11=15$.`],
    [3,"32",f`Окружность основания касается всех четырёх сторон прямоугольника. Поэтому основание коробки — квадрат со стороной $2r=4$. Высота равна 2. Объём равен $4^2\cdot2=32$.`],
    [4,"0,125",f`Нужна единственная последовательность из трёх исходов жеребьёвки — проигрыш, выигрыш и проигрыш. Вероятность каждого равна половине. Перемножаем и получаем $(1/2)^3=0{,}125$.`],
    [5,"0,875",f`Исключим случай, когда откажут все три лампы. По независимости вероятность этого события равна $0{,}5^3=0{,}125$. Вычитаем её из единицы и получаем $0{,}875$.`],
    [9,"105",f`Подстановка даёт $16t^2+60t-154=0$. После деления на 2 получаем $(4t-7)(2t+11)=0$. Положительный корень равен $7/4$ часа. Умножаем на 60 и получаем 105 минут.`],
    [10,"14",f`За один час выполняется доля заказа $\frac1{42}+\frac1{21}=\frac3{42}=\frac1{14}$. Следовательно, на весь заказ уйдёт 14 часов.`]
  ];
  const statements:Record<number,string>={
    1:f`Параллелограмм $ABCD$ имеет площадь 28. Сторону $AD$ разделили пополам точкой $E$. Вычислите площадь четырёхугольника $EBCD$.`,
    2:f`Для $\vec a=(2;1)$ и $\vec b=(2;-4)$ вычислите $(\vec a+\vec b)\cdot(7\vec a-\vec b)$.`,
    3:f`Цилиндр высотой 2 и радиусом 2 касается всех шести граней прямоугольного параллелепипеда. Чему равен объём этого параллелепипеда?`,
    4:"Перед каждой из трёх игр жребий с равными шансами определяет, какая команда подаёт первой. Жеребьёвки независимы. Какова вероятность, что наша команда получит первую подачу ровно во второй игре, а в первой и третьей начнёт соперник?",
    5:"Три лампы работают независимо друг от друга. Каждая с вероятностью 0,5 выйдет из строя за год. С какой вероятностью к концу года останется хотя бы одна исправная лампа?",
    9:f`Расстояние от города в километрах через $t$ часов движения равно $s=60t+16t^2$. За сколько минут мотоциклист удалится от города на 154 км?`,
    10:"Два мастера работают с постоянной скоростью. На весь заказ первому нужно 42 часа, второму — 21 час. Сколько часов займёт работа, если они начнут одновременно и будут работать вместе?"
  };
  return rows.map(([number,answer,solution])=>({number,answer,solution,variant:"Открытый вариант",statement:statements[number],
    image:number===1?"/math/trapezoid.svg":number===3?"/math/cylinder.svg":undefined}));
}

export const reserve:Problem={
  number:1,variant:"Резерв",statement:f`В четырёхугольник $ABCD$ вписана окружность, $AB=10$, $BC=11$ и $CD=15$. Найдите четвёртую сторону четырёхугольника.`,
  image:"/math/incircle.svg",answer:"14",
  solution:f`Из каждой вершины к окружности проведены две касательные. Отрезки от вершины до точек касания равны. Поэтому суммы противоположных сторон одинаковы. Из $AB+CD=BC+AD$ получаем $AD=10+15-11=14$.`
};

export function validate(rows:Problem[]){
  const seen=new Set<string>();
  for(const row of rows){
    const normalized=row.statement.trim().replace(/\s+/g," ");
    if(row.number>12||!titles[row.number-1]||!normalized||seen.has(normalized)||!row.solution.trim()||!/^\d+(,\d+)?$/.test(row.answer))
      throw Error("Проверьте "+row.variant+" №"+row.number);
    seen.add(normalized);
    for(const text of [row.statement,row.solution]){
      const parts=text.split("$");
      if(parts.length%2===0)throw Error("Незакрытая формула");
      for(let j=1;j<parts.length;j+=2)katex.renderToString(parts[j],{trust:false,strict:"error"});
    }
  }
}

export async function installProfile(db:PrismaClient,subjectId:string,catalogOnly=false){
  const banks=[
    {slug:"profile-original",name:"Авторские задачи · часть 1",url:null,rows:training(),year:null},
    {slug:"profile-guide-2025",name:"ЕГЭ 2025 · адаптированные задания",url:guideUrl,rows:guide(),year:2025},
    {slug:"profile-reserve-2023",name:"ЕГЭ 2023 (резерв)",url:null,rows:[reserve],year:2023}
  ];
  validate(banks.flatMap(b=>b.rows));
  await db.$transaction(async tx=>{
    if(!catalogOnly)await tx.task.updateMany({where:{subjectId,source:{slug:{in:["fipi-demo","statgrad-demo","past-exams-demo"]}},status:"PUBLISHED"},data:{status:"ARCHIVED"}});
    const numbers=[];
    for(const {number,title,topic,answerType,isPartTwo,maxScore} of profile){
      const fields={title,topic,answerType,isPartTwo,maxScore};
      const current=await tx.taskNumber.findUnique({where:{subjectId_number:{subjectId,number}},include:{_count:{select:{tasks:true}}}});
      if(current?._count.tasks&&(current.maxScore!==maxScore||current.isPartTwo!==isPartTwo))
        throw Error("Проверьте существующие задания под номером "+number+" перед изменением баллов");
      numbers.push(await tx.taskNumber.upsert({where:{subjectId_number:{subjectId,number}},update:fields,create:{subjectId,number,...fields}}));
    }
    for(const {slug,name,url,rows,year} of banks){
      const source=catalogOnly?await tx.source.findUnique({where:{slug}}):await tx.source.upsert({where:{slug},update:{},create:{slug,name,url,license:year?"Авторские разборы":"Авторские задачи OpenBankEGE"}});
      if(!source)continue;
      for(const row of rows){
        const externalId=slug+"-"+row.variant+"-"+row.number;
        const contentHash=createHash("sha256").update(row.statement.replace(/\s+/g," ")).digest("hex");
        const kind=slug==="profile-original"?(Number(row.variant.split(" ")[1])%2?0:1):
          slug==="profile-reserve-2023"?2:({1:3,2:0,3:5,4:1,5:0,9:0,10:0} as Record<number,number>)[row.number];
        const subtype=profile[row.number-1].subtypes[kind];
        if(!subtype)throw Error("Нет подтипа "+externalId);
        await tx.task.updateMany({where:{subjectId,sourceId:source.id,externalId,statementMarkdown:row.statement,subtype:null,taskNumberId:numbers[row.number-1].id},data:{subtype}});
        if(catalogOnly)continue;
        const fields={subtype,subjectId,sourceId:source.id,externalId,contentHash,taskNumberId:numbers[row.number-1].id,
          statementMarkdown:row.statement,statementImages:row.image?[row.image]:[],variantInfo:row.variant,year,
          answerType:"DECIMAL" as const,status:"PUBLISHED" as const};
        const key={correctAnswer:row.answer,solutionMarkdown:row.solution};
        await tx.task.upsert({where:{sourceId_externalId:{sourceId:source.id,externalId}},
          create:{...fields,answerKey:{create:key}},update:{}});
      }
    }
  },{timeout:60000});
}
