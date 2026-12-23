// Escape ordinary text. Only the local, untrusted TeX renderer supplies markup.
const formulaCache=new Map();
// Chemistry written as \ce{2H2 + O2 -> 2H2O}, which the formula renderer has no command for.
const chemTex=x=>"\\mathrm{"+x.replace(/\^\{?(\d*[+-])\}?/g,"^{$1}").replace(/([A-Za-z)\]])(\d+)/g,"$1_{$2}").replace(/<=>/g,"\\rightleftharpoons ").replace(/<->/g,"\\leftrightarrow ").replace(/->/g,"\\rightarrow ").replace(/ /g,"\\ ")+"}";
// **Strong**, *stressed* and `code`, on text that is already escaped.
const emphasise=html=>html.replace(/`([^`\n]+)`/g,"<code>$1</code>").replace(/\*\*(?!\s)([^*\n]+?)(?<!\s)\*\*/g,"<strong>$1</strong>").replace(/(?<![\w*])\*(?![\s*])([^*\n]+?)(?<![\s*])\*(?![\w*])/g,"<em>$1</em>");
function formulaMarkup(source,display){
 const key=(display?"D":"I")+source;
 if(formulaCache.has(key))return formulaCache.get(key);
 if(!source.trim()||source.length>2500)return "";
 try{
  source=source.replace(/\\ce\{((?:[^{}]|\{[^{}]*\})+)\}/g,(_,x)=>chemTex(x));
  const value=prismKatex.renderToString(source.trim(),{output:"mathml",displayMode:display,trust:false,throwOnError:true,maxExpand:250,maxSize:12,strict:"ignore"});
  const html=`<span style="display:${display?"block":"inline-block"};vertical-align:middle;max-width:100%;overflow-x:auto;padding:.14em .04em;font-size:1.12em" class="prism-math">${value}</span>`;
  if(formulaCache.size>=300)formulaCache.delete(formulaCache.keys().next().value);
  formulaCache.set(key,html);return html;
 }catch{return "";}
}
function typeset(text,anki=false){
 const original=String(text??""),plain=anki?x=>x:esc,made=[];
 const pattern=/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$(?!\d)|\\(?:frac|dfrac|tfrac)\{(?:[^{}\n]|\{[^{}\n]*\})+\}\{(?:[^{}\n]|\{[^{}\n]*\})+\}|\\ce\{(?:[^{}\n]|\{[^{}\n]*\})+\}|\\(?:sqrt|mathbf|mathbb|mathcal|mathrm|vec|hat|bar|overline)\{[^{}\n]+\}|\\(?:alpha|beta|gamma|delta|epsilon|theta|lambda|mu|rho|sigma|tau|phi|omega|pi|infty|forall|exists|rightarrow|Rightarrow|leftrightarrow|Leftrightarrow|rightleftharpoons|implies|iff|therefore|neg|land|lor|vdash|models|equiv|in|notin|subset|subseteq|cup|cap|emptyset|partial|nabla|times|div|pm|leq|geq|neq|approx|propto|cdot|Delta|Sigma|Omega|sum|int)\b|(?<![\w\\])(?:[a-zA-Z]|\d+)(?:[\^_](?:\{[^{}\n]+\}|-?\d+|[A-Za-z]))+(?!\w)/g;
 function render(formula,block,raw){
  const markup=formulaMarkup(formula,block);
  if(!markup)return plain(raw);
  if(anki)return block?"\\["+formula+"\\]":"\\("+formula+"\\)";
  made.push(markup);return "\uE000"+(made.length-1)+"\uE001"; // Held back, so stars inside a formula aren't read as emphasis.
 }
 if(original.length<250&&!/\\[\[(]/.test(original)&&/^[\w\\{}()+\-*/^.,=<>_ \t|:\[\]]+$/.test(original)&&/\\(?:frac|sqrt|int|sum|lim|prod)\b|[a-zA-Z0-9][_^]/.test(original)&&!/\b[a-z]{4,}\b/i.test(original.replace(/\\[a-z]+/gi,"")))return finish(render(original,false,original));
 let out="",end=0;
 for(const m of original.matchAll(pattern)){
  out+=plain(original.slice(end,m.index));
  out+=render(m[1]??m[2]??m[3]??m[4]??m[0],m[1]!=null||m[2]!=null,m[0]);
  end=m.index+m[0].length;
 }
 return finish(out+plain(original.slice(end)));
 function finish(html){return anki?html.replace(/\*\*(?!\s)([^*\n]+?)\*\*/g,"$1"):emphasise(html).replace(/\uE000(\d+)\uE001/g,(_,i)=>made[i]);}
}
