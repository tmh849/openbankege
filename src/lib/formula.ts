// Convert simple quotients inside math only. Preserve units, URLs and author-supplied TeX.
export function fractionTex(tex:string){
  if(!tex.includes("/"))return tex;
  const atom=String.raw`(?:\\sqrt(?:\{[^{}]+\}|\d)|\\pi(?![a-z])|[a-zA-Z]+|\d+(?:[.,]\d+)?|\([^()]+\))(?:\^(?:\{[^{}]+\}|[a-zA-Z0-9]))?`;
  const quotient=new RegExp(String.raw`(^|[=+\-({,<>\s])((?:\\pi\s+x|\d+\\sqrt\d|${atom}))/(${atom})(?=$|[^a-zA-Z0-9/])`,"g");
  return tex.replace(quotient,(_,before,top,bottom)=>before+"\\frac{"+top+"}{"+bottom+"}");
}
