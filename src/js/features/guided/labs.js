// Hands-on models that each suit one subject. visuals/special.js offers them only where they fit. The general diagrams cover the rest.
const labCatalogue=[
 ["Tax incidence & elasticity",/tax|elasticity|welfare|demand/i,"Which side bears more tax when demand becomes less elastic?","Unit tax",0,5,.5,2,"Demand slope",1,4,.25,2],
 ["Tangent & integral",/calculus|derivative|differentiat|integral/i,"How does doubling x change slope and area?","x",0,4,.1,2],
 ["Confidence interval",/confidence interval|sampling|statistics|probability/i,"What happens to the interval width if sample size quadruples?","Sample size",4,100,1,16,"Known σ",1,5,.5,3],
 ["Forces on a block",/force|vector|newton|mechanics/i,"When will acceleration reverse?","Right force (N)",0,10,1,7,"Left force (N)",0,10,1,3],
 ["Feedback loop",/feedback|regulation|homeostasis/i,"Will an initial deviation decay, persist or grow?","Feedback gain",-1.5,1.5,.1,.8],
 ["Logic circuit & truth table",/logic|circuit|boolean/i,"For which inputs is A AND NOT B true?","A",0,1,1,1,"B",0,1,1,0],
 ["Payoff matrix",/game theory|prisoner|nash|strateg/i,"Which response maximises your payoff against each column?","Row defects",0,1,1,0,"Column defects",0,1,1,1],
 ["Triangle construction",/geometry|triangle|pythagor/i,"How does the hypotenuse change when one leg doubles?","Base",1,8,.5,4,"Height",1,6,.5,3],
 ["Spatial heat map",/geograph|spatial|urban|climate/i,"Does a district average conceal the hottest location?","Cell grouping",1,3,1,1,"Tree cooling (°C)",0,4,.5,2]
];
function labDrawing(i,a,b){
 const blue="#2758bb",teal="#007967",ink="#172b4d",rust="#b34928";
 const fmt=x=>+x.toFixed(3);
 const line=(x,y,X,Y,color=ink,w=2)=>`<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${color}" stroke-width="${w}"/>`;
 const label=(x,y,t,color=ink,size=17)=>`<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" fill="${color}">${esc(String(t))}</text>`;
 const dot=(x,y,color=teal)=>`<circle cx="${x}" cy="${y}" r="6" fill="${color}"/>`;
 const box=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${color}"/>`;
 const poly=(p,fill="none",stroke=blue)=>`<polyline points="${p.map(z=>z.join(",")).join(" ")}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
 const axis=line(55,310,558,310)+line(55,310,55,40);
 let g="",answer="";
 if(i===0){
  const q=(10-a)/(1+b),old=10/(1+b),X=v=>55+54*v,Y=p=>310-22*p;
  g=axis+label(55,28,"Price")+label(493,335,"Quantity")+label(318,30,`Demand P = 10 − ${b}Q · Supply P = Q`);
  g+=box(X(0),Y(q+a),54*q,22*a,"#c4e5dc")+poly([[X(q),Y(q)],[X(q),Y(q+a)],[X(old),Y(old)],[X(q),Y(q)]],"#ffd6bd",rust);
  g+=line(X(0),Y(10),X(Math.min(9,10/b)),Y(Math.max(0,10-b*9)),blue,3)+line(X(0),Y(0),X(9),Y(9),teal,3)+line(X(0),Y(a),X(7),Y(7+a),rust,3)+dot(X(q),Y(q+a),rust)+dot(X(q),Y(q));
  g+=label(300,380,`Q = ${fmt(q)} · Buyer pays ${fmt(q+a)} · Seller keeps ${fmt(q)}`);
  answer=`At the original equilibrium |demand elasticity| = ${fmt(1/b)}. Buyers bear ${fmt(a*b/(1+b))} per unit and sellers ${fmt(a/(1+b))}. Green rectangle = tax revenue ${fmt(q*a)}. Orange triangle = lost surplus ${fmt(a*(old-q)/2)}. Steeper inverse demand puts more burden on buyers.`;
 }else if(i===1){
  const X=x=>55+120*x,Y=y=>310-15*y;
  const points=n=>Array.from({length:61},(_,j)=>[X(j*n/60),Y((j*n/60)**2)]);
  g=axis+poly([...points(a),[X(a),310]],"#c4e5dc",teal)+poly(points(4))+label(320,35,"f(x) = x²");
  const l=a/2,r=Math.min(4,a+1);
  g+=line(X(l),Y(0),X(r),Y(2*a*r-a*a),rust,3)+dot(X(a),Y(a*a))+label(X(a),334,a)+label(300,380,`Slope ${fmt(2*a)} · Area from 0 to x = ${fmt(a**3/3)}`);
  answer="The derivative is 2x and the integral is x³/3. Doubling x doubles the slope and multiplies the area by eight.";
 }else if(i===2){
  const se=b/Math.sqrt(a),h=1.96*se;
  g=axis+label(310,30,"Sampling distribution · known population σ");
  const pts=Array.from({length:241},(_,j)=>[60+2*j,305-225*Math.exp(-.5*((j-120)/22/se)**2)]);
  g+=poly(pts)+line(300-h*44,310,300+h*44,310,teal,8)+dot(300,310,blue)+label(300,342,"0")+label(300,380,`95% interval around mean 0 · [${fmt(-h)}, ${fmt(h)}]`);
  answer="For independent normal observations, the margin is 1.96σ/√n. Four times the sample size halves the width. The repeated-sampling procedure covers the true mean about 95% of the time.";
 }else if(i===3){
  g=box(240,145,120,90,"#c4e5dc")+label(300,196,"2 kg")+line(50,236,550,236);
  for(const [x,y,X,Y,t] of [[360,190,360+18*a,190,a+" N"],[240,190,240-18*b,190,b+" N"],[300,145,300,50,"Normal"],[300,235,300,330,"Weight"]]){
   const dx=Math.sign(X-x),dy=Math.sign(Y-y);
   if(dx||dy)g+=line(x,y,X,Y,blue,4)+poly([[X-12*dx+6*dy,Y-12*dy+6*dx],[X,Y],[X-12*dx-6*dy,Y-12*dy-6*dx]]);
   g+=label(X,Y+(dy>0?24:-15),t);
  }
  answer=`Take right as positive. Horizontal acceleration = (${a} − ${b}) / 2 = ${fmt((a-b)/2)} m/s². Vertical forces balance. Arrows use separate horizontal and vertical scales.`;
 }else if(i===4){
  const xs=Array.from({length:9},(_,k)=>a**k),scale=110/Math.max(1,...xs.map(Math.abs));
  g=label(300,30,"Deviation → multiply by gain → next deviation ↺")+line(35,190,560,190)+poly(xs.map((v,k)=>[50+k*62,190-v*scale]));
  xs.forEach((v,k)=>g+=dot(50+k*62,190-v*scale)+label(50+k*62,336,k));
  answer=`x₀ = 1, x₈ = ${fmt(xs[8])}. Magnitude ${Math.abs(a)<1?"decays":Math.abs(a)>1?"grows":"stays constant"}. Negative gain alternates sign. The vertical scale adjusts to the series.`;
 }else if(i===5){
  g=label(85,65,"A = "+a)+label(85,132,"B = "+b)+line(126,60,305,60)+line(126,127,180,127)+box(180,102,80,50,"#f9d8bf")+label(220,134,"NOT")+line(260,127,305,127)+box(305,42,110,106,"#c4e5dc")+label(360,101,"AND")+line(415,94,480,94)+label(510,99,Number(a&&!b));
  g+=label(300,192,"A          B          Output");
  for(let j=0;j<4;j++)g+=box(175,204+j*42,250,39,j===2*a+b?"#c4e5dc":"#eef1f8")+label(240,229+j*42,j>>1)+label(300,229+j*42,j%2)+label(366,229+j*42,+(j===2));
  answer="Only A = 1 and B = 0 makes both inputs to AND true.";
 }else if(i===6){
  g=label(300,30,"Payoffs · (row, column)")+label(260,90,"Cooperate")+label(430,90,"Defect")+label(94,164,"Cooperate")+label(94,278,"Defect");
  ["3, 3","0, 5","5, 0","1, 1"].forEach((t,j)=>{const x=180+j%2*170,y=110+Math.floor(j/2)*114;g+=box(x,y,160,104,j===2*a+b?"#b6e1d6":"#edf1fa")+label(x+80,y+59,t,ink,24);});
  answer="In this one-shot game defection dominates for both players. Mutual defection is a Nash equilibrium even though both would prefer mutual cooperation.";
 }else if(i===7){
  g=poly([[60,310-41*b],[60,310],[60+41*a,310],[60,310-41*b]],"#e1f3f0")+label(60+20.5*a,340,a)+label(35,310-20.5*b,b)+label(105+20.5*a,290-20.5*b,fmt(Math.hypot(a,b)));
  answer=`The hypotenuse is √(${a}² + ${b}²). Area = ${fmt(a*b/2)} square units.`;
 }else{
  g=label(300,25,"Illustrative city · north ↑ · temperature °C");
  const d=54*a,temps=[];
  for(let y=0;y<6;y+=a)for(let x=0;x<6;x+=a){
   let sum=0;
   for(let v=y;v<y+a;v++)for(let u=x;u<x+a;u++)sum+=34-Math.abs(u-2)-Math.abs(v-3)-(u<3?b:0);
   const temp=sum/(a*a);temps.push(temp);
   g+=box(138+x*54,44+y*54,d-2,d-2,temp>31?"#f6ad85":temp>29?"#f8dfb2":"#b5e1d5")+label(138+x*54+d/2,49+y*54+d/2,+temp.toFixed(1));
  }
  answer=`Highest displayed mean ${fmt(Math.max(...temps))}°C. The western half has simulated shade. Aggregating cells can conceal hot spots.`;
 }
 return {svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 405" role="img" aria-label="${esc(labCatalogue[i][0])}" style="width:100%;background:#fff;border-radius:12px;font-family:Arial">${g}</svg>`,answer};
}
function labPanel(i){
 const x=labCatalogue[i],v=labDrawing(i,x[7],x[12]);
 const range=k=>`<label class="field">${esc(x[k])}<input type="range" data-lab="${i}" min="${x[k+1]}" max="${x[k+2]}" step="${x[k+3]}" value="${x[k+4]}"><output>${x[k+4]}</output></label>`;
 return `<p>${esc(x[2])}</p><div data-illustration>${v.svg}</div>${range(3)}${x[8]?range(8):""}<details><summary>Check your prediction</summary><p data-outcome>${esc(v.answer)}</p></details>`;
}
document.addEventListener("input",e=>{
 if(!e.target.matches?.("[data-lab]"))return;
 const box=e.target.closest("[data-lab-box]"),[a,b]=box.querySelectorAll("[data-lab]"),v=labDrawing(+a.dataset.lab,+a.value,+b?.value);
 e.target.nextElementSibling.textContent=e.target.value;
 box.querySelector("[data-illustration]").innerHTML=v.svg;box.querySelector("[data-outcome]").textContent=v.answer;
});
