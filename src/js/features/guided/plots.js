const dataPlots=["bars","line","scatter"];
const econPlots=["market","ceiling","floor","frontier"];
const isPlot=k=>dataPlots.includes(k)||econPlots.includes(k);
function preferredEcon(b,u={}){
 const focus=[u.name,u.goal,b.title].join(" "),s=taughtText(b);
 const control=t=>/price ceiling|rent control|maximum price/i.test(t)?"ceiling":/price floor|minimum price|minimum wage/i.test(t)?"floor":/production possibilit|production frontier/i.test(t)?"frontier":null;
 if(control(focus))return control(focus);
 if(/demand/i.test(focus+' '+s)&&/supply/i.test(focus+' '+s)&&/price|quantity|equilibrium/i.test(s)){
  if(/shift|movement|equilibrium|supply and demand|demand and supply/i.test(focus)||/shift|movement along/i.test(s))return "market";
  return control(s)||"market";
 }
 return control(focus);
}
function pairedMarket(f,hide){
 const graph=(demand,supply,y,name)=>`<g transform="translate(0 ${y})"><text x="300" y="20" font-size="18" text-anchor="middle" fill="#172b4d">${name}</text><g transform="translate(0 24)">${plotContent({...f,demand,supply},hide,6)}</g></g>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 850" width="600" height="850" role="img" aria-label="Independent demand and supply shifts">${graph(f.demand,0,0,"A · Supply fixed")}${graph(0,f.supply,425,"B · Demand fixed")}</svg>`;
}
function plotContent(f,hide,limit){
 const ink="#172b4d",blue="#365bc4",green="#007967",red="#af4126",gray="#8692a6";
 const line=(x,y,a,b,c=gray,w=1,d="")=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${d||"none"}"/>`;
 const dot=(x,y,c=ink,r=5)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="white" stroke-width="2" fill="${c}"/>`;
 const label=(x,y,t,c=ink,anchor="middle",size=15)=>hide?"":`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-weight="600" text-anchor="${anchor}">${esc(String(t))}</text>`;
 const grid=Array.from({length:5},(_,i)=>line(78,48+60*i,560,48+60*i,"#e1e6f0")).join("");
 let s=grid+line(78,28,78,308,ink,2)+line(78,308,560,308,ink,2);
 if(dataPlots.includes(f.kind)){
   const values=f.items.map(t=>t.value),max=Math.max(...values,0),min=Math.min(...values,0),span=max-min||1;
   const Y=v=>288-(v-min)*240/span,X=i=>78+482*(i+.5)/values.length;
   s+=label(78,20,f.axisY||"Value",ink,"start")+label(319,389,f.axisX||"");
   for(let i=0;i<=4;i++)s+=label(68,293-60*i,Number((min+i*span/4).toPrecision(3)),gray,"end",12);
   s+=line(78,Y(0),560,Y(0),ink,1.5);
   const xs=f.items.map(t=>Number(t.label)),lo=Math.min(...xs),hi=Math.max(...xs);
   f.items.slice(0,limit).forEach((v,i)=>{
    const x=f.kind==="scatter"?100+430*(xs[i]-lo)/(hi-lo||1):X(i),y=Y(v.value);
    if(f.kind==="bars")s+=`<rect x="${x-24}" y="${Math.min(y,Y(0))}" width="48" height="${Math.abs(y-Y(0))}" fill="${v.value<0?red:blue}" rx="4"/>`;
    else{if(f.kind==="line"&&i)s+=line(X(i-1),Y(values[i-1]),x,y,blue,3);s+=dot(x,y,green,6);}
    s+=label(x,y-10,v.value,ink,"middle",13);
    if(f.kind!=="scatter")s+=label(x,332,v.label.slice(0,11),ink,"middle",12)+label(x,347,v.label.slice(11,22),ink,"middle",12);
   });
   if(f.kind==="scatter")s+=label(100,330,lo)+label(530,330,hi);
   return s;
 }
 if(f.kind==="frontier"){
  const a=f.position*Math.PI/200,x=78+440*Math.sin(a),y=308-260*Math.cos(a);
  return s+`<path d="M78 48 A440 260 0 0 1 518 308 L78 308Z" fill="#d6eee9" fill-opacity=".6"/><path d="M78 48 A440 260 0 0 1 518 308" stroke="${green}" stroke-width="4" fill="none"/>`+line(78,y,x,y,green,1.5,"5 5")+line(x,y,x,308,green,1.5,"5 5")+dot(x,y)+label(78,20,f.axisY||"Good B",ink,"start")+label(552,338,f.axisX||"Good A",ink,"end")+label(220,229,"Feasible",green)+label(464,70,"Unattainable",red)+label(300,383,"Move along the frontier to see the trade-off");
 }
 const a=f.demand,b=f.supply,x=316+17*(a+b),y=168+10*(b-a);
 const curve=(sign,v,c,dashed=false)=>{
  const dx=h=>Math.min(540,Math.max(96,316+(h-168+v*20)*sign*1.7));
  const A=dx(36),B=dx(300),Y=t=>168+sign*(t-316)/1.7-v*20;
  return line(A,Y(A),B,Y(B),c,dashed?2:3.5,dashed?"7 6":"");
 };
 s+=label(78,20,"Price",ink,"start")+label(560,338,"Quantity",ink,"end");
 if(a||b)s+=curve(1,0,gray,true)+curve(-1,0,gray,true)+dot(316,168,gray);
 s+=curve(1,a,blue)+curve(-1,-b,green)+line(78,y,x,y,gray,1.5,"4 4")+line(x,y,x,308,gray,1.5,"4 4")+dot(x,y,ink,6)+label(x+14,y-12,"E")+label(64,y+5,"P*")+label(x,330,"Q*");
 if(f.kind!=="market"){
  const z=168-20*f.control,l=316+1.7*(z-168+20*a),r=316-1.7*(z-168-20*b),bind=f.kind==="ceiling"?z>y:z<y;
  s+=line(78,z,555,z,red,2,"7 4")+label(550,z-8,f.kind==="ceiling"?"Cap":"Floor",red,"end");
  if(bind)s+=line(l,z,r,z,red,5)+dot(l,z,red)+dot(r,z,red)+label((l+r)/2,z-11,l>r?"Shortage":"Surplus",red);
  else s+=label(320,360,"Non-binding",red);
 }
 return s+line(170,382,200,382,blue,4)+label(211,387,"Demand",blue,"start")+line(327,382,357,382,green,4)+label(368,387,"Supply",green,"start");
}
