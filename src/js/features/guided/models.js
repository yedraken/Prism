// Fixed mathematical families. Parameters are numbers, never expressions to execute.
const modelFields={
 polynomial:[["a","Quadratic coefficient",-3,3,.25,1],["b","Linear coefficient",-5,5,.25,0],["c","Intercept",-5,5,.25,0]],
 probability:[["prior","P(A)",0,1,.01,.4],["hit","P(B | A)",0,1,.01,.8],["other","P(B | not A)",0,1,.01,.2]],
 normal:[["z","Upper bound z",-4,4,.1,1]]
};
function modelOptions(kind,raw){
 return Object.fromEntries(modelFields[kind].map(([key,,lo,hi,,fallback])=>[key,Number.isFinite(raw[key])?plotLimit(raw[key],lo,hi):fallback]));
}
function modelInputs(f){
 return modelFields[f.kind].map(([key,label,min,max,step])=>`<label class="row">${label}<input type="range" min="${min}" max="${max}" step="${step}" value="${f[key]}" data-shift="${key}"><output>${f[key]}</output></label>`).join("");
}
function modelPlot(f,hide){
 const label=(x,y,t)=>hide?"":`<text x="${x}" y="${y}" text-anchor="middle" fill="#172b4d" font-size="17">${esc(String(t))}</text>`;
 const path=(d,color="#365bc4",fill="none")=>`<path d="${d}" fill="${fill}" stroke="${color}" stroke-width="3"/>`;
 if(f.kind==="probability"){
  let tree=label(300,28,"Multiply along each path");
  const fmt=n=>+n.toFixed(4);
  [f.prior,1-f.prior].forEach((p,i)=>{
   const y=120+160*i,q=i?f.other:f.hit;
   tree+=path(`M24 200L170 ${y}`)+label(227,y+6,(i?"¬A":"A")+" · "+fmt(p));
   [q,1-q].forEach((v,j)=>{
    const h=y+(j?40:-40);
    tree+=path(`M285 ${y}L372 ${h}`,"#007967")+label(473,h+5,(j?"¬B":"B")+" · "+fmt(v)+" → "+fmt(p*v));
   });
  });
  return tree+label(300,388,"P(B) = "+fmt(f.prior*f.hit+(1-f.prior)*f.other));
 }
 const normal=f.kind==="normal",X=x=>300+x*65;
 const fn=x=>normal?Math.exp(-x*x/2)/Math.sqrt(2*Math.PI):f.a*x*x+f.b*x+f.c;
 const xs=Array.from({length:321},(_,i)=>i/40-4),ys=xs.map(fn);
 const hi=normal?0.45:Math.max(1,...ys),lo=normal?0:Math.min(-1,...ys),Y=y=>340-270*(y-lo)/(hi-lo);
 const points=xs.map((x,i)=>X(x)+","+Y(ys[i]));
 let s="";
 if(normal){
  const z=f.z,n=2000,width=(z+8)/n;
  let p=0;
  for(let i=0;i<n;i++)p+=width*fn(-8+(i+.5)*width);
  s+=path(`M40 340L${points.slice(0,Math.floor((z+4)*40)+1).join(" ")} L${X(z)} ${Y(fn(z))}V340Z`,"#007967","#cdeae6");
  s+=label(300,34,`Standard normal · P(Z ≤ ${z}) ≈ ${p.toFixed(5)}`);
 }else s+=label(300,34,`y = ${f.a}x² + ${f.b}x + ${f.c}`.replaceAll("+ -","− "));
 s+=path(`M40 ${Y(0)}H560 M300 60V340`,"#8692a6")+path("M"+points.join(" "));
 for(let i=-4;i<=4;i+=2)s+=label(X(i),Y(0)+21,i);
 return s+label(260,65,+hi.toFixed(3))+label(260,340,+lo.toFixed(3))+label(300,393,normal?"z":"x");
}
