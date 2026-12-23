const figureTypes={polynomial:"Linear or quadratic function",probability:"Probability tree",normal:"Standard normal area",process:"Process",causal:"Causal chain",argument:"Argument",timeline:"Timeline",compare:"Comparison",tree:"Decision tree",market:"Supply and demand",ceiling:"Price ceiling",floor:"Price floor",frontier:"Production possibilities",bars:"Bar chart",line:"Line chart",scatter:"Scatter plot",venn:"Overlapping sets",matrix:"Matrix"};
const plotLimit=(v,lo,hi)=>Math.min(hi,Math.max(lo,Number(v)||0));
function parseFigure(raw,b,manual=false){
 if(!raw||!Object.hasOwn(figureTypes,raw.kind))return null;
 const kind=raw.kind,items=(Array.isArray(raw.items)?raw.items:[]).slice(0,6).filter(v=>hasText(v?.label)).map(x=>({label:x.label.trim().slice(0,38),value:typeof x.value==="number"?x.value:null,note:asText(x.note).slice(0,360),dx:plotLimit(x.dx,-65,65),dy:plotLimit(x.dy,-32,32)}));
 const model=Object.hasOwn(modelFields,kind);
 if(model){
  const topics={normal:/normal distribution|standard normal|z.score|gaussian/i,polynomial:/quadratic|parabola|linear function|polynomial/i,probability:/probability|bayes|conditional odds/i};
  if(!manual&&(!topics[kind].test(taughtText(b))||modelFields[kind].some(([k,,lo,hi])=>!Number.isFinite(raw[k])||raw[k]<lo||raw[k]>hi)))return null;
 }else if(econPlots.includes(kind)){
  if(!manual&&!preferredEcon(b))return null;
 }else if(dataPlots.includes(kind)){
  if(items.length<2||items.some(t=>!Number.isFinite(t.value)||Math.abs(t.value)>1e12||kind==="scatter"&&!Number.isFinite(Number(t.label))))return null;
  if(!manual&&items.some(t=>!taughtText(b).includes(String(t.value))||!norm(taughtText(b)).includes(norm(t.label))))return null;
 }else if(items.length<2||["tree","venn"].includes(kind)&&items.length!==3||kind==="matrix"&&items.length%2)return null;
 if(!manual&&!model&&!isPlot(kind)&&!items.some(x=>topicWords(x.label).some(w=>norm(taughtText(b)).includes(w))))return null;
 return {kind,...(model?modelOptions(kind,raw):{}),paired:kind==="market"&&raw.paired===true,items,axisX:asText(raw.axisX).slice(0,36),axisY:asText(raw.axisY).slice(0,36),position:plotLimit(raw.position??50,0,100),control:plotLimit(raw.control??(kind==="ceiling"?-2:2),-3,3),title:asText(raw.title).slice(0,85)||figureTypes[kind],caption:asText(raw.caption).slice(0,420),section:Math.round(plotLimit(raw.section,1,Math.max(1,b.sections?.length||1))),demand:Math.round(plotLimit(raw.demand,-3,3)),supply:Math.round(plotLimit(raw.supply,-3,3))};
}
function figureSvg(f,limit=6,hide=false){
 if(f.paired)return pairedMarket(f,hide);
 const ink="#202947",teal="#007965",purple="#6653b7",items=f.items,N=items.length;
 const textAt=(x,y,s,color=ink,size=16)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}" font-weight="600">${esc(s)}</text>`;
 const line=(x,y,X,Y,c=ink,extra="")=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="2.5" ${extra}/>`;
 let h=405,edges="",nodes="";
 if(Object.hasOwn(modelFields,f.kind))nodes=modelPlot(f,hide);
 else if(isPlot(f.kind))nodes=plotContent(f,hide,limit);
 else{
  const wide=["compare","matrix"].includes(f.kind),branch=["argument","tree"].includes(f.kind),venn=f.kind==="venn";
  h=venn||branch?306:(wide?Math.ceil(N/2):N)*96+48;
  const slots=items.map((t,i)=>{
   let x=300,y=70+i*96,w=396;
   if(wide){x=i%2?435:165;w=242;y=70+96*Math.floor(i/2);}
   if(branch){const root=f.kind==="tree"?i===0:i===N-1;
    x=root?300:(i+(f.kind==="tree"?-.5:.5))*600/(N-1);y=root?(f.kind==="tree"?68:235):(f.kind==="tree"?235:68);w=root?310:Math.min(245,600/(N-1)-12);}
   if(venn){x=[141,459,300][i];y=[145,145,175][i];w=128;}
   return {x:plotLimit(x+t.dx,w/2+5,595-w/2),y:plotLimit(y+t.dy,55,h-55),w};
  });
  if(venn)edges=`<circle cx="222" cy="150" r="142" fill="#dcd8fd" stroke="${purple}" stroke-width="2"/><circle cx="378" cy="150" r="142" fill="#83ddc8" fill-opacity=".55" stroke="${teal}" stroke-width="2"/>`;
  items.slice(0,limit).forEach((t,i)=>{
   const {x,y,w}=slots[i],c=i%2?teal:purple;
   if(!wide&&!venn&&i){
     const prev=slots[f.kind==="tree"?0:i-1],last=f.kind==="argument"?slots[N-1]:slots[i];
     if(f.kind!=="argument"||limit>=N)edges+=line(prev.x,prev.y+36,last.x,last.y-39,"#767f98",f.kind==="timeline"?"":'marker-end="url(#prismArrow)"');
   }
   const chars=Math.max(9,Math.floor((w-14)/9));
   let words=t.label.split(/\s+/).flatMap(s=>s.match(new RegExp(".{1,"+chars+"}","gu"))||[]),lines=[];
   for(const word of words){if(lines.length&&lines.at(-1).length+word.length+1<=chars)lines[lines.length-1]+=" "+word;else lines.push(word);}
   if(hide)lines=[String(i+1)];
   const font=lines.length>3?11:Math.min(16,Math.floor((w-12)/Math.max(...lines.map(s=>s.length))*1.45));
   nodes+=`<g data-fig-node="${i}" role="button" tabindex="0" aria-label="${hide?"Item "+(i+1):esc(t.label)}" style="cursor:grab"><rect x="${x-w/2}" y="${y-36}" width="${w}" height="72" rx="12" fill="${venn?"transparent":i%2?"#e0f5ee":"#efecff"}" stroke="${venn?"none":c}" stroke-width="1.6"/>${lines.map((s,j)=>textAt(x,y+font*.35+(j-(lines.length-1)/2)*(font+2),s,ink,font)).join("")}</g>`;
  });
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 ${h}" width="600" height="${h}" font-family="Segoe UI,Arial,sans-serif" role="group" aria-label="${esc(f.title)}"><defs><marker id="prismArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#767f98"/></marker></defs><rect width="600" height="${h}" rx="16" fill="#fafaff"/>${edges}${nodes}</svg>`;
}
function figureHtml(f){
 const graph=econPlots.includes(f.kind);
 return `<figure class="studyFigure stack" id="studyFigure"><figcaption><strong>${esc(f.title)}</strong></figcaption><div id="figureDraw">${figureSvg(f)}</div>
 ${Object.hasOwn(modelFields,f.kind)?modelInputs(f):f.kind==="frontier"?`<label>Allocation<input type="range" data-shift="position" min="0" max="100" value="${f.position}"><output>${f.position}</output></label>`:graph?`<p class="small muted">Illustrative linear curves. Dashed lines show the original position. Positive values shift right.</p>${(f.kind==="market"?["demand","supply"]:["demand","supply","control"]).map(k=>`<label class="row">${k==="demand"?"Demand":k==="supply"?"Supply":"Price control"}<input type="range" data-shift="${k}" min="-3" max="3" value="${f[k]}"><output>${f[k]}</output></label>`).join("")}`:`<label class="row">Reveal<input type="range" id="figLimit" min="1" max="${f.items.length}" value="${f.items.length}"></label>`}
 <label class="check"><input type="checkbox" id="hideFig">Hide labels for recall</label>
 <p class="small" id="figNotice" aria-live="polite">${esc(f.caption)}</p>
 <div class="row"><button class="link" data-act="figure-save" data-format="svg">Save SVG</button><button class="link" data-act="figure-save" data-format="png">Save PNG</button></div></figure>`;
}
function currentUnit(){
 const c=courses()[0];return [c,c?.lessons[c.at]];
}
actions["remove-figure"]=()=>{const [c,u]=currentUnit();if(!u||courseWorking)return;delete u.body.diagram;rememberCourse(c);guidedRender();};
function redrawFigure(f){
 $("figureDraw").innerHTML=figureSvg(f,+$("figLimit")?.value||6,$("hideFig").checked);
}
$("guidedView").addEventListener("input",e=>{
 const t=e.target;if(!t.closest("#studyFigure"))return;
 const [c,u]=currentUnit(),f=u?.body?.diagram;if(!f)return;
 if(t.dataset.shift){f[t.dataset.shift]=+t.value;t.nextElementSibling.textContent=t.value;rememberCourse(c);}
 $("figNotice").textContent=$("hideFig").checked?"Predict each label before revealing it.":f.kind==="frontier"?`Illustrative output · X ${Math.round(100*Math.sin(f.position*Math.PI/200))}, Y ${Math.round(100*Math.cos(f.position*Math.PI/200))}`:f.paired?`A · Price ${direction(f.demand)}, quantity ${direction(f.demand)}. B · Price ${direction(-f.supply)}, quantity ${direction(f.supply)}.`:f.kind==="market"?`Compared with the original equilibrium, price ${direction(f.demand-f.supply)} and quantity ${direction(f.demand+f.supply)}.`:f.caption;
 redrawFigure(f);
 function direction(x){return x===0?"is unchanged":x>0?"rises":"falls";}
});
let draggingFigure=null;
$("guidedView").addEventListener("pointerdown",e=>{
 const node=e.target.closest("[data-fig-node]");if(!node)return;
 const svg=node.ownerSVGElement;svg.setPointerCapture(e.pointerId);
 draggingFigure={i:+node.dataset.figNode,x:e.clientX,y:e.clientY,s:600/svg.getBoundingClientRect().width};
});
$("guidedView").addEventListener("pointercancel",()=>draggingFigure=null);
$("guidedView").addEventListener("pointerup",e=>{
 const d=draggingFigure;draggingFigure=null;
 if(!d||!$("figureDraw"))return;
 const [c,u]=currentUnit(),f=u.body.diagram,t=f.items[d.i];
 if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<5){$("figNotice").textContent=t.note||t.label;return;}
 t.dx=plotLimit(t.dx+(e.clientX-d.x)*d.s,-65,65);t.dy=plotLimit(t.dy+(e.clientY-d.y)*d.s,-32,32);
 rememberCourse(c);redrawFigure(f);
});
$("guidedView").addEventListener("keydown",e=>{
 if(e.target.matches("[data-fig-node]")&&[" ","Enter"].includes(e.key)){e.preventDefault();const t=currentUnit()[1].body.diagram.items[+e.target.dataset.figNode];$("figNotice").textContent=t.note||t.label;}
});
actions["figure-save"]=async el=>{
 const xml=new XMLSerializer().serializeToString($("figureDraw").firstElementChild);
 if(el.dataset.format==="svg")return download("prism-diagram.svg",xml,"image/svg+xml");
 const img=new Image(),canvas=document.createElement("canvas");
 img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(xml);
 try{await img.decode();canvas.width=img.width*2;canvas.height=img.height*2;canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
 const a=document.createElement("a");a.href=canvas.toDataURL("image/png");a.download="prism-diagram.png";a.click();}catch{toast("PNG unavailable. Choose SVG.",true);}
};
