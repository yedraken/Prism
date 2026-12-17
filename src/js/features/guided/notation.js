// Escape ordinary text. Only the local, untrusted TeX renderer supplies markup.
const formulaCache=new Map();
function formulaMarkup(source,display){
 const key=(display?"D":"I")+source;
 if(formulaCache.has(key))return formulaCache.get(key);
 if(!source.trim()||source.length>2500)return "";
 try{
  const value=prismKatex.renderToString(source.trim(),{output:"mathml",displayMode:display,trust:false,throwOnError:true,maxExpand:250,maxSize:12,strict:"ignore"});
  const html=`<span style="display:${display?"block":"inline-block"};vertical-align:middle;max-width:100%;overflow-x:auto;padding:.14em .04em;font-size:1.12em" class="prism-math">${value}</span>`;
  if(formulaCache.size>=300)formulaCache.delete(formulaCache.keys().next().value);
  formulaCache.set(key,html);return html;
 }catch{return "";}
}
function typeset(text,anki=false){
 const original=String(text??""),plain=anki?x=>x:esc;
 const pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)|\\(?:frac|dfrac|tfrac)\{(?:[^{}\n]|\{[^{}\n]*\})+\}\{(?:[^{}\n]|\{[^{}\n]*\})+\}|\\(?:sqrt|mathbf|mathbb|vec|hat|bar)\{[^{}\n]+\}|\\(?:alpha|beta|gamma|theta|lambda|mu|sigma|pi|infty|forall|exists|rightarrow|implies|neg|land|lor|partial|times|leq|geq|neq|approx|cdot|Delta|Sigma)\b|(?<![\w\\])(?:[a-zA-Z]|\d+)(?:[\^_](?:\{[^{}\n]+\}|-?\d+|[A-Za-z]))+(?!\w)/g;
 function render(formula,block,raw){
  const markup=formulaMarkup(formula,block);
  if(!markup)return plain(raw);
  return anki?(block?"\\["+formula+"\\]":"\\("+formula+"\\)"):markup;
 }
 if(original.length<250&&!/\\[\[(]/.test(original)&&/^[\w\\{}()+\-*/^.,=<>_ \t|:\[\]]+$/.test(original)&&/\\(?:frac|sqrt|int|sum|lim|prod)\b|[a-zA-Z0-9][_^]/.test(original)&&!/\b[a-z]{4,}\b/i.test(original.replace(/\\[a-z]+/gi,"")))return render(original,false,original);
 let out="",end=0;
 for(const m of original.matchAll(pattern)){
  out+=plain(original.slice(end,m.index));
  out+=render(m[1]??m[2]??m[3]??m[4]??m[0],m[1]!=null||m[2]!=null,m[0]);
  end=m.index+m[0].length;
 }
 return out+plain(original.slice(end));
}
