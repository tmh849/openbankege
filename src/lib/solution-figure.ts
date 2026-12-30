// Only built-in templates and numeric labels are used to make these private solution images.
const blue="#205ad4",green="#08795d",ink="#233551",orange="#a54e12";
export function solutionFigure(code:string,k:number){
  const paths:string[]=[],labels:string[]=[];
  function line(d:string,stroke=ink,fill="none",dash=false){
    paths.push(`<path d="${d}" stroke="${stroke}" stroke-width="2.3" stroke-linejoin="round" fill="${fill}" ${dash?'stroke-dasharray="6 5"':""}/>`);
  }
  function dot(x:number,y:number,r=4,fill=blue,stroke=blue){
    paths.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`);
  }
  function label(x:number,y:number,text:string|number,color=ink,size=20){
    labels.push(`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}">${String(text).replaceAll("&","&amp;").replaceAll("<","&lt;")}</text>`);
  }
  function points(names:string,coords:number[]){
    names.split(" ").forEach((name,i)=>label(coords[2*i],coords[2*i+1],name));
  }
  function prism(){
    line("M86 262V104H310V262ZM86 104L170 46H394L310 104M394 46V204L310 262");
    line("M86 262L170 204H394M170 204V46",ink,"none",true);
    points("A B C D A₁ B₁ C₁ D₁",[69,281,320,286,412,208,156,194,61,103,298,94,413,44,154,35]);
  }
  switch(code){
    case "guide1":
      line("M50 248L142 64L234 248Z",ink,"#ffeacc");
      line("M142 64H418L326 248H234Z",ink,"#dbe9ff");
      line("M142 64V248M142 234H156V248",blue,"none",true);
      line("M142 64L234 248",blue);
      line("M110 240V256M280 240V256");
      points("A B C D E H",[35,267,134,48,431,53,338,267,234,273,142,273]);
      label(123,155,"h",blue);label(169,220,7,orange,24);label(292,157,21,blue,28);
      label(227,307,"AE = ED",ink,17);
      break;
    case "14-0":
      line("M86 262L394 204V46L86 104Z",blue,"#dceaff");
      prism();
      line("M170 204L310 262",green);line("M240 233V75",blue,"none",true);dot(240,233);
      label(236,259,"O");label(197,291,k,green);label(63,189,k,green);
      break;
    case "14-2":
      line("M86 262L394 204V46L86 104Z",blue,"#dceaff");
      prism();line("M86 262L394 204V46L86 104Z",blue);
      line("M86 248L101 245V259",blue);
      label(196,289,3*k);label(365,259,4*k);label(60,190,k);
      label(237,181,"AC = "+5*k,blue);
      break;
    case "14-1":
      line("M50 267H325L430 191L155 191Z",ink,"#e8effa");
      line("M240 36L50 267M240 36L325 267M240 36L430 191");
      line("M240 36L155 191M50 267L430 191M155 191L325 267",ink,"none",true);
      line("M240 36L187.5 267L240 229Z",blue,"#cee1ff");
      line("M240 212L230 219V236",blue);dot(240,229);
      points("A B C D S M O",[36,287,338,286,446,193,138,183,240,26,187,294,257,214]);
      label(258,143,k,blue);label(262,303,"OM = "+k,blue,16);label(117,303,"AB = "+2*k,green,16);
      break;
    case "17-0":case "1-0":
      line("M60 155L240 20L420 155L240 290Z",ink,"#edf4ff");
      line("M60 155H420M240 20V290",ink,"none",true);
      if(code==="17-0"){
        dot(240,155,108,"none",green);
        line("M240 155L175.2 68.6",blue);
        line("M183.2 62.6L189.2 70.6L181.2 76.6",blue);
        label(162,61,"H",blue);label(194,124,"r",blue);
        points("A B C D",[240,16,39,161,240,314,441,161]);
      }else points("A B C D",[240,16,39,161,240,314,441,161]);
      dot(240,155);label(255,176,"O");
      label(260,97,3*k,green);label(165,180,4*k,green);label(122,74,5*k,blue);
      break;
    case "17-1":
      line("M55 250L127 106L415 250Z",ink,"#e3efff");
      line("M127 106V250M127 237H140V250M120 120L134 127L141 113",blue);
      points("A H B C",[40,268,127,275,432,268,126,91]);
      label(91,273,k);label(270,273,4*k);label(152,192,2*k,blue);
      break;
    case "17-2":
      dot(266,170,116,"#edf4ff",ink);
      line("M121 170L173.2 100.4L382 170Z",blue,"#d8e6ff");
      line("M150 170L173.2 100.4M266 170L173.2 100.4",green);
      line("M166 110L175.6 117.2L182.8 107.6",green);
      points("P A B T O",[104,175,130,201,399,176,160,91,266,193]);
      label(122,139,3*k,blue);label(256,308,"PA = "+k+" · AB = "+8*k,ink,17);
      break;
    case "guide3":case "3-0":
      prism();
      if(code==="guide3"){
        for(const y of [75,233])paths.push(`<ellipse cx="240" cy="${y}" rx="120" ry="28" fill="#cfe5ff" fill-opacity=".7" stroke="${blue}" stroke-width="2"/>`);
        line("M120 75V233M360 75V233M240 75H352",blue);label(293,67,"r = 2",blue,16);
        label(193,293,4);label(60,188,2);label(370,258,4);
      }else{
        line("M86 262L394 46",blue);
        label(211,147,k+"√3",blue);label(195,291,k);label(64,183,k);
      }
      break;
    case "1-1":
      line("M40 251L130 75H340L390 251Z",ink,"#edf4ff");
      line("M85 163H365",blue);line("M130 75V251M130 238H143V251",green,"none",true);
      label(235,60,3*k);label(215,279,5*k);label(235,152,4*k,blue);label(146,215,7,green);
      break;
    case "1-2":
      line("M45 241L278.83 106L405 241Z",ink,"#eaf3ff");line("M279 106V241M279 228H292V241",blue);
      label(146,166,3*k);label(219,270,4*k);label(135,226,"30°");label(253,195,"h",blue);
      break;
    case "median":
      line("M76 46V256H356Z",ink,"#edf4ff");line("M76 242H90V256M76 256L216 151",blue);
      dot(216,151);points("A B C M",[67,34,376,269,56,275,232,140]);
      label(48,158,3*k);label(215,284,4*k);label(169,92,5*k);label(171,231,5*k/2,blue);
      break;
    case "15-0":case "15-1":case "15-2":{
      line("M36 172H445L434 166M445 172L434 178");
      const outer=code==="15-0",log=code==="15-1";
      line(outer?"M36 172H138M337 172H427":"M138 172H337",blue);
      dot(138,172,6,"white");dot(337,172,6,outer||log?blue:"white");
      label(138,204,outer?-k:log?k:1);label(337,204,log?k+4:k);
      label(447,198,"x");
      if(!log){label(84,150,"+");label(238,150,"−");label(382,150,"+")}
      label(240,105,outer?"Дробь ≥ 0":log?"0 < x − "+k+" ≤ 4":"Произведение < 0",blue);
      label(240,253,"Синим отмечены решения",green,17);
      break;
    }
    case "reserve":
      line("M97 268H265L338 98L94 33Z",ink,"#eff5ff");
      dot(198,166,102,"none",green);
      for(const [x,y] of [[198,268],[292,206],[224,67],[96,167]]){
        line(`M198 166L${x} ${y}`,blue,"none",true);dot(x,y,3);
      }
      points("A B C D",[80,285,279,290,357,95,83,27]);
      label(183,291,10);label(331,192,11);label(219,45,15);label(69,162,"14",blue);
      break;
    case "even1":{
      const angle=Math.PI*k/30,x=116*Math.sin(angle),y=156+116*Math.cos(angle);
      dot(240,156,116,"#f7faff",ink);
      line(`M${240-x} ${y}L240 40L${240+x} ${y}`,ink);
      line(`M${240-x} ${y}A116 116 0 0 0 ${240+x} ${y}`,green);
      line(`M${240-x} ${y}L240 156L${240+x} ${y}`,blue,"none",true);
      dot(240,156,3);label(225,153,"O");label(240,28,"C");
      label(222-x,y+13,"A");label(258+x,y+13,"B");
      label(240,301,12*k+"°",green);label(240,124,6*k+"°",blue,17);
      break;
    }
    case "odd3":
      line("M109 244L240 27L371 244",ink,"#eff5ff");
      paths.push(`<ellipse cx="240" cy="244" rx="131" ry="38" fill="#dbeafe" stroke="${ink}" stroke-width="2"/>`);
      line("M240 27V244H371M240 231H253V244",blue);
      label(195,177,"h = "+3*(k+2),blue);label(303,234,"r = "+k,blue);
      break;
    case "even3":
      line("M50 267H325L430 191L155 191Z",ink,"#dbeafe");
      line("M240 35L50 267M240 35L325 267M240 35L430 191");
      line("M240 35L155 191M50 267L430 191M155 191L325 267",ink,"none",true);
      line("M240 35V229",blue);dot(240,229);label(202,180,"h = "+3*(k+4),blue);
      label(185,292,k);label(400,248,k);label(146,240,"S = "+k*k,green,17);
      break;
    case "12-1":{
      line("M48 22V278H450M42 32L48 22L54 32M440 272L450 278L440 284");
      label(27,29,"y");label(455,301,"x");
      const curve=Array.from({length:300},(_,i)=>{
        const x=0.16+i*0.012;
        return [48+105*x,278-39*(x+1/x)].join(" ");
      });
      line("M"+curve.join("L"),blue);
      line("M48 200H153V278",green,"none",true);dot(153,200,4,green,green);
      label(25,206,2*k,green);label(153,302,k,green);
      label(240,232,"("+k+", "+2*k+")",green);
      break;
    }
    case "18-2":{
      dot(240,160,103,"#f1f6ff",ink);
      line("M38 160H442M240 15V305",ink);
      label(452,168,"x");label(255,24,"y");
      for(const sign of [-1,1]){
        const x=240+sign*103/Math.SQRT2,y=160+sign*103/Math.SQRT2;
        line(`M${x-62} ${y+62}l124 -124`,blue);
        line(`M240 160L${x} ${y}`,green);dot(x,y);
      }
      label(290,116,"r = "+k,green);label(164,44,"a > 0",blue,16);label(311,283,"a < 0",blue,16);
      break;
    }
    case "3-1":
      paths.push(`<ellipse cx="93" cy="80" rx="66" ry="25" fill="#dbeafe" stroke="${ink}" stroke-width="2"/><ellipse cx="93" cy="236" rx="66" ry="25" fill="#dbeafe" stroke="${ink}" stroke-width="2"/>`);
      line("M27 80V236M159 80V236");line("M93 80H159",blue);
      line("M182 159H222M213 150L222 159L213 168",green);
      line("M244 80H448V236H244Z",blue,"#e8f2ff");
      label(124,67,k,blue,17);label(91,161,"h = "+3*k);
      label(346,66,2*k+"π",blue);label(346,164,"S = "+6*k*k+"π",blue);
      label(346,264,"Высота "+3*k,green,17);
      break;
    case "3-2":
      dot(82,148,45,"#eff5ff",ink);dot(324,148,109,"#eff5ff",ink);
      for(const [x,r] of [[82,45],[324,109]]){
        paths.push(`<ellipse cx="${x}" cy="148" rx="${r}" ry="${r/4}" fill="none" stroke="${blue}" stroke-dasharray="4 3" stroke-width="2"/>`);
        line(`M${x} 148h${r}`,blue);dot(x,148);
      }
      label(104,130,"r",blue);label(376,135,k+"r",blue);
      label(82,287,"V");label(324,287,k+"³ · V",green);
      break;
    case "p1-0":{
      const t=k*Math.PI/30,r=92;
      const x=150+r*Math.cos(t),dy=r*Math.sin(t),px=150+r/Math.cos(t);
      dot(150,160,r,"#eff5ff",ink);
      line(`M150 160L${x} ${160-dy}L${px} 160L${x} ${160+dy}Z`,blue);
      points("A B O P",[x+7,146-dy,x+7,187+dy,131,166,px+17,166]);
      label(151,290,"∠AOB = "+12*k+"°",green);
      break;
    }
    case "p3-0":
      prism();line("M86 262L240 75L310 262M170 204L240 75L394 204",blue);
      line("M240 75V233",green,"none",true);dot(240,75);label(260,157,3*k,green);label(196,291,3*k);
      break;
    case "p14-0":
      prism();line("M86 262L394 204V46Z",blue);
      label(198,288,3*k);label(362,259,4*k);label(419,133,5*k);
      label(247,223,"AC = "+5*k,blue);break;
    case "p14-1":
      prism();line("M86 262L310 104L170 46Z",blue);
      line("M310 262L394 46",green);label(200,287,k);break;
    case "p14-2":
      line("M60 272H320L420 200H160Z",ink,"#edf4ff");
      line("M240 32L60 272M240 32L320 272M240 32L420 200");
      line("M240 32L160 200M240 32V236",ink,"none",true);
      line("M150 152H280L330 116H200Z",blue,"#cbe1ff");
      points("S A B C D",[240,24,44,287,335,290,438,205,147,193]);
      label(204,293,2*k);label(259,199,12,green);label(240,142,k,blue,17);break;
    case "p14-3":
      line("M86 262H343L200 195ZM86 262V104H343V262M86 104L200 37L343 104M200 37V195");
      line("M86 262L200 37L343 262Z",blue);
      points("A B C A₁ B₁ C₁",[72,281,361,280,218,191,65,100,357,102,197,27]);
      label(212,290,3*k);label(220,137,4*k);label(122,215,4*k);break;
    case "p14-4":
      for(const y of [65,239])paths.push(`<ellipse cx="240" cy="${y}" rx="165" ry="48" stroke="${ink}" stroke-width="2" fill="#eef5ff"/>`);
      line("M75 65V239M405 65V239");
      line("M108 94H372V268H108Z",blue,"#cbe1ff88");
      line("M108 268L240 239V268",green);dot(240,239);
      points("A B O H",[94,277,386,277,240,229,240,292]);
      label(135,180,2*k);label(155,242,5*k,green);label(261,257,3*k,green,16);break;
    case "p14-5":
      paths.push(`<ellipse cx="240" cy="235" rx="167" ry="54" stroke="${ink}" stroke-width="2" fill="#eef5ff"/>`);
      line("M73 235L240 29L407 235");
      line("M115 271L240 29L365 271Z",blue,"#dbeafe88");
      line("M240 29V271M115 271L240 235",green,"none",true);dot(240,235);
      points("S A B O M",[240,22,101,289,378,287,257,233,240,300]);
      label(258,157,3*k,green);label(165,239,4*k,green);label(175,310,3*k,blue);break;
    case "p14-6":
      prism();line("M310 262L170 204L86 104Z",blue,"#dbeafe88");
      line("M86 262L189 190",green,"none",true);
      label(195,290,k);break;
    case "p14-7":
      prism();line("M86 262L394 204M310 104L170 46",blue);
      line("M240 233V75",green);dot(240,233);dot(240,75);dot(86,183);
      points("O O₁ M",[233,257,250,66,66,187]);label(260,157,k,green);break;
    case "p17-0":case "p17-1":case "p17-5":case "p17-6":
      line("M84 32V260H388Z",ink,"#edf4ff");line("M84 246H98V260");
      points("A C B",[71,28,69,279,406,277]);
      label(49,157,3*k);label(276,291,4*k);
      if(code==="p17-0"){
        line("M84 260L214.29 129.71",blue);label(225,122,"L",blue);
      }else if(code==="p17-1"){
        line("M84 146L236 260",blue);points("M N",[66,142,236,278]);
      }else if(code==="p17-5"){
        dot(160,184,76,"none",blue);dot(205.6,123.2);
        line("M84 184H160V260M160 184L205.6 123.2",green);label(219,116,"T");
      }else{
        line("M84 32L236 260M388 260L84 146",blue);dot(185.33,184);
        points("M N G",[236,278,67,140,183,165]);
      }
      break;
    case "p17-2":
      line("M50 267L140 54H320L410 267Z",ink,"#eef5ff");
      line("M140 54H320L230 125Z",blue,"#cbe1ff");
      line("M50 267L320 54M140 54L410 267",blue);
      points("A B C D O",[39,280,133,41,326,41,423,280,230,151]);
      label(230,85,k*k);label(230,294,6*k);label(232,41,3*k);break;
    case "p17-3":{
      // Coordinates relative to P in units of k. Both chords have endpoint product 6.
      dot(240,160,36*Math.sqrt(12.5),"#eef5ff",ink);
      line("M114 142H366M150 70V250",blue);dot(150,142);
      points("A B C D P",[103,140,381,143,141,59,136,267,134,166]);
      label(128,130,k);label(253,130,6*k);label(167,108,2*k);label(169,203,3*k,green);break;
    }
    case "p17-4":
      dot(240,159,135,"#eef5ff",ink);
      line("M159 267H321V51H159ZM159 267L321 51M159 51L321 267",ink);
      line("M240 159V267",blue);dot(240,159);
      points("A B C D M O",[144,281,338,281,339,47,143,46,240,288,256,166]);
      label(135,161,4*k);label(106,309,"AB = "+3*k,green,15);break;
    case "p17-7":
      dot(165,168,121,"#edf4ff",ink);dot(297,83,36,"#edf4ff",ink);
      line("M165 47H297V83H165Z",blue);line("M165 47V168L297 83",green);
      points("O Q A B H",[150,184,310,102,165,36,297,36,145,91]);
      label(137,130,k*k-1,green);label(343,65,1);
      label(334,280,"Схема без масштаба",ink,15);
      break;
    default:return undefined;
  }
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="320" viewBox="0 0 480 320"><rect width="480" height="320" rx="14" fill="#fff"/>${paths.join("")}<g font-family="Arial, sans-serif">${labels.join("")}</g></svg>`;
  return "data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64");
}
