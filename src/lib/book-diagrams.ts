const drawings:Record<string,[number,string,string]>={
  "v04-01":[235,`<path d="M37 190L93 62H373L317 190Z" fill="#e1eafe"/>
    <path d="M93 62L177 190L373 62" stroke="#2555ba"/>
    <path d="M59 123l12 5M107 183v14M247 183v14M339 123l12 5"/>`,
    "A 24 210 B 87 49 C 385 56 D 322 212 E 177 216"],
  "v04-14":[350,`<path d="M40 318V138L150 48H410V228L300 318Z M40 138H300V318 M300 138L410 48"/>
    <path d="M40 318L150 228V48M150 228H410M300 318L150 228" stroke-dasharray="6 6" stroke="#68778e"/>
    <path d="M170 318L300 241L373.33 78L323.33 48L150 151L95 273Z" fill="#abc7ff" fill-opacity=".52" stroke="#2555ba"/>
    <path d="M40 138L410 228" stroke="#b45309" stroke-dasharray="6 4"/>
    <path d="M170 318L323.33 48" stroke="#2555ba" stroke-dasharray="5 5"/>`,
    "A 26 337 B 309 341 C 426 236 D 138 219 A₁ 23 132 B₁ 281 132 C₁ 417 39 D₁ 140 38 N 170 342 K 323 37"],
  "v04-17":[450,`<circle cx="225" cy="308" r="100" stroke="#2555ba" fill="#e1eafe"/>
    <path d="M225 408L285 228L225 48L165 228Z M165 228H285"/>
    <path d="M225 48V408M165 228L261 156M225 308L285 228" stroke-dasharray="6 5"/>
    <path d="M319 273L285 228L230 155" stroke="#08795d"/>
    <circle cx="225" cy="308" r="3" fill="#2555ba"/>`,
    "A 225 432 B 298 223 C 225 35 D 151 222 M 278 152 H 227 187 O 209 316 P′ 338 280"],
  "v05-01":[255,`<path d="M45 210L180.2 52L365 210Z" fill="#e1eafe"/>
    <path d="M45 210L205 73.1" stroke="#2555ba"/>
    <path d="M170 64L182 74L192 62"/>`,"A 32 225 B 219 68 C 378 228 H 175 39 13 87 120 20 205 237"],
  "v05-14":[360,`<path d="M45 270L225 35L405 220L285 326Z M225 35L285 326"/>
    <path d="M45 270L165 164L405 220M165 164L225 35M165 164L285 326M225 35V245" stroke-dasharray="6 5" stroke="#68778e"/>
    <path d="M45 270L225 35L405 220Z" fill="#abc7ff" fill-opacity=".4"/>
    <path d="M165 164L255 180.5M105 191.67L225 175" stroke="#2555ba"/>
    <circle cx="225" cy="175" r="3" fill="#2555ba"/>`,
    "S 225 27 A 34 287 B 291 348 C 418 225 D 151 161 O 222 266 N 211 163 K 272 182 L 90 188"],
  "v05-17":[320,`<path d="M45 215L135 95H315L405 215Z"/>
    <g fill="#e1eafe" stroke="#2555ba"><circle cx="165" cy="155" r="60"/><circle cx="285" cy="155" r="60"/></g>
    <path d="M285 155L333 119M285 95V215M285 155H165" stroke="#08795d"/>
    <path d="M45 215L225 256.25L315 95M225 70V270" stroke-dasharray="6 5" stroke="#b45309"/>
    <circle cx="333" cy="119" r="3" fill="#08795d"/>`,
    "A 28 227 B 125 82 C 321 82 D 420 224 T 349 117 O 226 292 r 301 126"],
  "v03-01":[200,`<path d="M40 156L101 40H409L348 156Z"/>
    <path d="M40 156L101 40L172 156Z" fill="#dbeafe" stroke="#2555ba"/>
    <path d="M65 94l11 6M106 149v14"/>`,"A 28 178 B 93 30 C 417 34 D 359 177 E 170 180 3t 103 181 4t 260 181"],
  "v03-14":[350,`<path d="M40 318V138L150 48H410V228L300 318Z M40 138H300V318 M300 138L410 48"/>
    <path d="M40 318L150 228V48M150 228H410M300 318L150 228" stroke-dasharray="6 6" stroke="#68778e"/>
    <path d="M170 318L300 210L336.67 108L236.67 48L150 120L95 273Z" fill="#abc7ff" fill-opacity=".52" stroke="#2555ba"/>
    <path d="M40 138L410 228" stroke="#b45309" stroke-dasharray="6 4"/>
    <path d="M170 318L236.67 48" stroke="#2555ba" stroke-dasharray="5 5"/>`,
    "A 26 337 B 309 341 C 426 236 D 138 219 A₁ 23 132 B₁ 281 132 C₁ 417 39 D₁ 140 38 N 170 342 K 237 37"],
  "v03-17":[450,`<path d="M220 405L290 220L220 35L150 220Z" stroke="#68778e"/>
    <path d="M220 35V405M150 220H290M150 220L255 127.5" stroke-dasharray="6 5" stroke="#68778e"/>
    <path d="M220 405L290 220L220 140.6L150 220Z" fill="#c6dbff" fill-opacity=".42" stroke="#2555ba"/>
    <circle cx="220" cy="232.2" r="60.96" fill="#fff" fill-opacity=".5" stroke="#08795d"/>
    <path d="M220 232.2L277 253.8M220 232.2L265.7 191.9" stroke="#08795d"/>
    <g stroke="none" fill="#08795d"><circle cx="220" cy="232.2" r="3"/>
    <circle cx="277" cy="253.8" r="3.5"/><circle cx="163" cy="253.8" r="3.5"/>
    <circle cx="265.7" cy="191.9" r="3.5"/><circle cx="174.3" cy="191.9" r="3.5"/></g>
    <circle cx="228.75" cy="150.6" r="3" fill="#172338"/>`,
    "A 220 432 B 307 227 C 220 25 D 133 227 M 271 124 P 207 132 H 251 162 r 250 260"]
};

export function bookDiagram(code:string){
  const drawing=drawings[code];
  if(!drawing)return;
  const [height,body,points]=drawing;
  const labels=points.replace(/(\S+) (\d+) (\d+)/g,'<text x="$2" y="$3">$1</text>');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="450" height="${height}" viewBox="0 0 450 ${height}"><g fill="none" stroke="#172338" stroke-width="2.2" stroke-linejoin="round">${body}</g><g font-family="serif" font-size="21" font-style="italic" text-anchor="middle" fill="#172338">${labels}</g></svg>`;
  return "data:image/svg+xml;base64,"+Buffer.from(svg).toString("base64");
}
