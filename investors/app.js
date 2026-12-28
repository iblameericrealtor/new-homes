/* Fixer & Flip Opportunities · Eric's Investor CompMap (investors/) */
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const H=window.HOMES, MD=window.MAPDATA;
const PH="+17607663369";
const fmt=n=>(n<0?"-":"")+"$"+Math.round(Math.abs(n)).toLocaleString("en-US");
const k$=n=>{const a=Math.abs(n),s=n<0?"-":"";return a>=999500?s+"$"+(a/1e6).toFixed(2).replace(/\.?0+$/,"")+"M":s+"$"+Math.round(a/1000)+"K";};
const pct=(n,d=0)=>(isFinite(n)?n.toFixed(d):"0")+"%";
const num=v=>{const n=parseFloat(String(v).replace(/[^0-9.\-]/g,""));return isFinite(n)?n:0;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const TYPE={reo:"Bank-owned",ss:"Short sale",prob:"Probate / court sale",fix:"Fixer",pend:"Pending"};
const TCOL={reo:"var(--reo)",ss:"var(--ss)",prob:"var(--prob)",fix:"var(--fix)",pend:"var(--pend)"};
const TCOLHEX={reo:"#0f7a64",ss:"#2463c7",prob:"#7a45b8",fix:"#b4540b",pend:"#6b7280"};
const TBG={reo:"#e4f3ee",ss:"#e6eefb",prob:"#f1e9fb",fix:"#fdeedd",pend:"#eef0f2"};
const AREA={cv:"Coachella Valley",yv:"Yucca Valley",jt:"Joshua Tree"};
const typeName=h=>(h.id==="pimlico"?"Court-ordered sale":TYPE[h.t])+(h.hold?" · On hold":h.ot?" · Offer target":"");
const isOff=h=>h.t==="pend"||!!h.hold;
const isActive=h=>!isOff(h);
// ---------- assumptions (editable in calculator, saved on device)
const DEF={rate:10.9,pts:2,ltc:90,rfin:100,arvcap:70,fees:1500,months:6,tax:1.1,util:400,bc:1.5,sc:7,rl:30,rm:55,rh:85,cont:10,fin:"hm",draws:4,tgt:30000,tgtroc:0,arvs:"base"};
const A=Object.assign({},DEF);
try{const s=JSON.parse(localStorage.getItem("ff-assume")||"null");if(s)Object.assign(A,s);}catch(e){}
const save=()=>{try{localStorage.setItem("ff-assume",JSON.stringify(A));}catch(e){}};
const RL={light:"Light",medium:"Medium",heavy:"Heavy"};
const RR={light:"$25–40",medium:"$45–65",heavy:"$75–100"};
const FMR=[1692,1777,2201,2912,3514];
// ---------- per-home math
const ASOFD=new Date("2026-12-28T12:00");
const ARVS={cons:"Conservative",base:"Base",opt:"Optimistic"};
function arvSet(h){ const C=h.comps||[]; if(C.length<3||!h.sf) return {n:C.length,conf:"Insufficient data",cw:["Fewer than 3 verified nearby sales"]};
  const ps=C.map(c=>c[1]/c[3]), top=ps.slice().sort((a,b)=>b-a).slice(0,3), topAvg=top.reduce((a,b)=>a+b,0)/3;
  // weighted average of every comp: closer, newer and similar-size sales count more
  let sw=0,sv=0; C.forEach((c,i)=>{ const mo=(ASOFD-new Date(c[2]+"T12:00"))/2.63e9, w=1/(0.5+c[4])*1/(1+mo/6)*1/(1+3*Math.abs(c[3]-h.sf)/h.sf); sw+=w; sv+=w*ps[i]; });
  const wavg=sv/sw, r=v=>Math.round(v/1000)*1000;
  const srt=ps.slice().sort((a,b)=>a-b), hm2=srt.length>>1, medv=srt.length%2?srt[hm2]:(srt[hm2-1]+srt[hm2])/2;
  const base=r(wavg*h.sf), cons=r(Math.min(base*0.92,medv*h.sf)), opt=r(Math.max(base*1.03,topAvg*h.sf));
  const mean=ps.reduce((a,b)=>a+b,0)/ps.length, cv=Math.sqrt(ps.reduce((a,b)=>a+(b-mean)**2,0)/ps.length)/mean;
  const mi=C.reduce((a,c)=>a+c[4],0)/C.length, oldest=Math.max(...C.map(c=>(ASOFD-new Date(c[2]+"T12:00"))/2.63e9)), sz=C.reduce((a,c)=>a+Math.abs(c[3]-h.sf)/h.sf,0)/C.length;
  const cw=[]; let p=0;
  if(C.length>=5){p+=1;cw.push([`${C.length} verified sales`,1]);} else cw.push([`Only ${C.length} verified sales`,0]);
  const a=cv<0.12?2:cv<0.2?1:0; p+=a; cw.push([`Sales ${a==2?"agree closely":a==1?"vary some":"vary a lot"} on $/sqft (±${Math.round(cv*100)}%)`,a]);
  const b=mi<=0.6?2:mi<=1.5?1:0; p+=b; cw.push([`Average ${mi.toFixed(1)} mi away`,b]);
  const d=oldest<=6.5?1:0; p+=d; cw.push([d?"All sold in the last 6 months":`Oldest sale ${Math.round(oldest)} months ago`,d]);
  const e=sz<=0.2?1:0; p+=e; cw.push([`Size within ${Math.round(sz*100)}% of this home on average`,e]);
  const conf=p>=6?"High":p>=4?"Medium":"Low";
  return {n:C.length,base,cons,opt,wavg:Math.round(wavg),topAvg:Math.round(topAvg),mean:Math.round(mean),med:Math.round(medv),mi,conf,cp:p,cw}; }
const CONFC={High:"#0f7a64",Medium:"#b7791f",Low:"#b42318","Insufficient data":"#6b7280"};
function rehabOf(h){ return Math.round(h.sf*A[{light:"rl",medium:"rm",heavy:"rh"}[h.rehab]]/1000)*1000; }
function flip(o){ // o: price, rehab, arv, months, hoa, mr
  const price=Math.max(0,o.price), rehab=Math.max(0,o.rehab), arv=Math.max(0,o.arv), m=Math.max(1,o.months), hm=A.fin!=="cash";
  const cont=rehab*Math.max(0,A.cont)/100;
  let lp=hm?price*A.ltc/100:0, lr=hm?rehab*A.rfin/100:0;
  const cap=arv*A.arvcap/100; let capped=false;
  if(lp+lr>cap){ capped=true; const k=cap/(lp+lr||1); lp*=k; lr*=k; }
  const loan=lp+lr;
  const pts=hm?loan*A.pts/100:0, fees=hm&&loan>0?A.fees:0;
  const intP=lp*A.rate/100/12*m, intR=lr*A.rate/100/12*m*0.5;
  const interest=intP+intR;
  const buyC=price*A.bc/100, sellC=arv*A.sc/100;
  const hold=(price*A.tax/100/12+A.util+(o.hoa||0)+(o.mr||0)/12)*m;
  const down=price-lp, rehabCash=rehab-lr;
  const cash=down+rehabCash+cont+pts+fees+buyC+hold+interest;
  const closeCash=down+pts+fees+buyC, peak=cash+(hm&&lr>0?lr/Math.max(1,A.draws):0);
  const gross=arv-price, spread=arv-price-rehab;
  const profit=spread-cont-buyC-sellC-pts-fees-interest-hold;
  const total=price+rehab+cont+buyC+pts+fees+interest+hold+sellC;
  return {hoaM:o.hoa||0,mrY:o.mr||0,price,rehab,cont,arv,m,hm,lp,lr,loan,cap,capped,pts,fees,intP,intR,interest,buyC,sellC,hold,down,rehabCash,cash,closeCash,peak,gross,spread,total,profit,margin:arv>0?profit/arv*100:0,roi:cash>0?profit/cash*100:0,ann:cash>0?profit/cash*100*12/m:0};
}
// reverse math: bisection (profit rises with ARV and falls with price)
function solve(fn,lo,hi){ if(!(fn(hi)>=0)) return null; if(fn(lo)>=0) return lo; for(let i=0;i<50;i++){ const md=(lo+hi)/2; fn(md)>=0?hi=md:lo=md; } return hi; }
function beResale(o){ const v=solve(a=>flip({...o,arv:a}).profit,0,Math.max(o.arv,o.price+o.rehab)*3+1e5); return v==null?null:Math.ceil(v/100)*100; }
function bePrice(o){ const v=solve(p=>-flip({...o,price:p}).profit,0,o.arv); return v==null?null:Math.floor(v/100)*100; }
function maoOf(o){ const ok=p=>{ const f=flip({...o,price:p}); return f.profit>=A.tgt&&(!(A.tgtroc>0)||f.roi>=A.tgtroc); };
  if(!ok(0)) return null; let lo=0,hi=o.arv; if(ok(hi)) return Math.floor(hi/1000)*1000; for(let i=0;i<50;i++){ const md=(lo+hi)/2; ok(md)?lo=md:hi=md; } return Math.floor(lo/500)*500;
}
function calcHome(h){ const S=arvSet(h), arv=S.base?S[A.arvs]||S.base:null, rehab=rehabOf(h);
  h.as=S; h.arv=arv; h.rcost=rehab; h.psf=Math.round(h.p/h.sf);
  if(arv){ const o={price:h.p,rehab,arv,months:A.months,hoa:h.hoa,mr:0}; h.f=flip(o); h.mao=Math.round((arv*0.7-rehab)/1000)*1000; h.arvpsf=Math.round(arv/h.sf);
    h.maoT=maoOf(o); h.beP=bePrice(o); h.beR=beResale(o); h.fC=flip({...o,arv:S.cons}); h.fO=flip({...o,arv:S.opt}); }
  else { h.f=null; h.mao=null; h.arvpsf=null; h.maoT=h.beP=h.beR=h.fC=h.fO=null; }
  h.sc=score(h); }
function score(h){ const pts=[];
  if(isOff(h)) return h.hold?{v:null,pts:[["On hold: not scored until it is back on the market",0]],why:"On hold in the MLS. It may come back on the market."}:{v:null,pts:[["Pending: shown for reference only",0]],why:"Pending. Shown so you can see what is selling."};
  const cut=h.op>h.p?(h.op-h.p)/h.op:0, neg=h.dom>=120||cut>=0.05?"High":h.dom>=60||cut>0?"Some":"Low";
  if(!h.f) return {v:null,neg,pts:[["Not enough verified nearby sales to estimate a resale value",0]],why:"Not scored: not enough verified sales to estimate resale value."};
  { const m=h.f.profit/h.arv*100;
    const p=m>=20?4:m>=15?3:m>=10?2:m>=5?1:m>=0?0:m>=-10?-2:-3;
    pts.push([`Profit after hard money is ${pct(m)} of resale value`,p]); }
  if(h.as.conf==="Low") pts.push(["Low ARV confidence (nearby sales disagree or are far)",-1]);
  if(h.fC&&h.fC.profit<0&&h.f.profit>0) pts.push([`Loses ${k$(-h.fC.profit)} if it resells at the conservative ARV`,-1]);
  const nl=h.dom>=120?`${h.dom} days on market (seller may take less)`:h.op>h.p?`Price already cut ${k$(h.op-h.p)}`:null;
  if(nl) pts.push(h.f.profit>=0&&!(h.fC&&h.fC.profit<0)?[nl,1]:[nl+(h.f.profit<0?". Not counted: it loses money at list":". Not counted: it loses money at the conservative ARV"),0]);
  if(h.dom<=10) pts.push(["Brand new listing (expect competition)",0]);
  const cx=[]; if(h.t==="ss") cx.push("lender approval"); if(/court|Court/.test((h.risks||[]).join()))cx.push("court approval");
  if(/[Tt]enant|Occupied/.test((h.risks||[]).join())) cx.push("occupied"); if(/Cash only/.test((h.risks||[]).join())) cx.push("cash only");
  if(h.hoa>=300) cx.push("high HOA"); if(/Records show|permit/i.test((h.risks||[]).join())) cx.push("permit question");
  if(cx.length) pts.push([`Complications: ${cx.join(", ")}`,-Math.min(2,cx.length)]);
  if(h.bd<3) pts.push(["Under 3 bedrooms (smaller resale market)",-1]);
  let v=5; pts.forEach(p=>v+=p[1]); v=Math.max(1,Math.min(10,v));
  const top=pts.slice().sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))[0];
  return {v,neg,pts,why:top?top[0]:""}; }
const scoreCol=v=>v==null?"#6b7280":v>=7?"#0f7a64":v>=5?"#b7791f":"#b42318";
function recalcAll(){ H.forEach(calcHome); }
recalcAll();
// ---------- links
const fullAddr=h=>`${h.a}, ${h.c}, CA ${h.z}`;
const gmap=h=>"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(fullAddr(h));
const zillow=h=>h.zpid?`https://www.zillow.com/homedetails/${h.zpid}_zpid/`:"https://www.zillow.com/homes/"+fullAddr(h).replace(/[^A-Za-z0-9 ]/g,"").trim().replace(/\s+/g,"-")+"_rb/";
const sms=b=>`sms:${PH}?&body=${encodeURIComponent(b)}`;
const discSms=h=>sms(`Hi Eric, I'm looking at ${fullAddr(h)} on your Fixer & Flip map. Asking ${fmt(h.p)}${h.maoT!=null?(h.maoT<h.p?`, and my max offer for ${fmt(A.tgt)} profit shows ${fmt(h.maoT)}`:`, and it shows ${fmt(A.tgt)}+ profit at list`):""}${h.f?` (est. net profit at list ${fmt(h.f.profit)})`:""}. Can we talk about an offer?`);
const showSms=h=>sms(`Hi Eric, I saw your Fixer & Flip map. I'd like to see ${fullAddr(h)} (asking ${fmt(h.p)}). When can I tour it?`);
// ---------- filters
const F={area:null,type:null,price:null};
const priceBand=p=>p<350000?"lo":p<700000?"mid":"hi";
const FAV=new Set((()=>{try{return JSON.parse(localStorage.getItem("ff-fav")||"[]");}catch(e){return [];}})());
const saveFav=()=>{try{localStorage.setItem("ff-fav",JSON.stringify([...FAV]));}catch(e){}};
const G={nw:false,mp:"",mc:"",ms:"",ac:"",act:false,cut:false,fav:false,sort:"score"};
const CLN={fix:"Needs work",upd:"Mostly updated",unk:"As-is, condition not described"};
const clB=h=>h.cl?`<span class="clb cl-${h.cl}">${CLN[h.cl]}</span>`:"";
const advOn=()=>!!(G.nw||G.mp||G.mc||G.ms||G.ac||G.act||G.cut||G.fav);
const pass0=h=>(!F.area||h.area===F.area||(F.area==="hd"&&(h.area==="yv"||h.area==="jt")))&&(!F.type||h.t===F.type||(F.type==="reo"&&h.t==="pend"))&&(!F.price||priceBand(h.p)===F.price);
const pass=h=>pass0(h)&&(!G.mp||(h.f&&h.f.profit>=+G.mp))&&(!G.mc||(h.f&&h.f.cash<=+G.mc))&&(!G.ms||(h.sc.v!=null&&h.sc.v>=+G.ms))&&(!G.ac||(G.ac==="High"?h.as.conf==="High":h.as.conf==="High"||h.as.conf==="Medium"))&&(!G.act||isActive(h))&&(!G.cut||h.op>h.p)&&(!G.fav||FAV.has(h.id))&&(!G.nw||h.cl==="fix");
const SORTS={score:(a,b)=>(b.sc.v??-1)-(a.sc.v??-1)||((b.f?b.f.profit:-1e9)-(a.f?a.f.profit:-1e9)),profit:(a,b)=>(b.f?b.f.profit:-1e9)-(a.f?a.f.profit:-1e9),gap:(a,b)=>((a.maoT==null?1e9:a.p-a.maoT)-(b.maoT==null?1e9:b.p-b.maoT)),roi:(a,b)=>(b.f?b.f.roi:-1e9)-(a.f?a.f.roi:-1e9),cash:(a,b)=>(a.f?a.f.cash:1e9)-(b.f?b.f.cash:1e9),plo:(a,b)=>a.p-b.p,dom:(a,b)=>b.dom-a.dom,new:(a,b)=>a.dom-b.dom};
function wireAdv(){ const m={"f-mp":"mp","f-mc":"mc","f-ms":"ms","f-ac":"ac","f-sort":"sort"}, c={"f-nw":"nw","f-act":"act","f-cut":"cut","f-fav":"fav"};
  Object.entries(m).forEach(([id,k])=>$(id).addEventListener("change",e=>{G[k]=e.target.value; if(sel&&!pass(H$(sel))) select(null); refresh();}));
  Object.entries(c).forEach(([id,k])=>$(id).addEventListener("change",e=>{G[k]=e.target.checked; if(sel&&!pass(H$(sel))) select(null); refresh();}));
  $("f-reset").onclick=()=>{ Object.assign(G,{nw:false,mp:"",mc:"",ms:"",ac:"",act:false,cut:false,fav:false,sort:"score"}); Object.assign(F,{area:null,type:null,price:null});
    Object.keys(m).forEach(id=>$(id).value=G[m[id]]); Object.keys(c).forEach(id=>$(id).checked=false);
    document.querySelectorAll(".chip[data-f]").forEach(x=>x.setAttribute("aria-pressed","false")); select(null); fitTo(H); refresh(); }; }
document.querySelectorAll(".chip[data-f]").forEach(b=>b.addEventListener("click",()=>{
  const f=b.dataset.f,v=b.dataset.v; F[f]=F[f]===v?null:v;
  document.querySelectorAll(`.chip[data-f="${f}"]`).forEach(x=>x.setAttribute("aria-pressed",String(F[f]===x.dataset.v)));
  if(f==="area"){ fitTo(H.filter(pass)); } else { const vis=H.filter(pass); if(vis.length) fitTo(vis); }
  if(sel&&!pass(H.find(h=>h.id===sel))) select(null);
  refresh(); }));
function refresh(){ const vis=H.filter(pass);
  const nAdv=[G.nw,G.mp,G.mc,G.ms,G.ac,G.act,G.cut,G.fav].filter(Boolean).length; const ab=$("advn"); if(ab) ab.textContent=nAdv?` (${nAdv} on)`:"";
  $("f-reset").hidden=!(F.area||F.type||F.price||nAdv||G.sort!=="score");
  $("fcount").textContent=(F.area||F.type||F.price||advOn())?`Showing ${vis.length} of ${H.length} homes.${vis.length?"":" Try loosening a filter."} Tap Reset all to show everything.`:(H.length-H.filter(isActive).length?`Showing all ${H.length} homes (${[H.filter(isActive).length+" for sale",H.filter(h=>h.t==="pend").length?H.filter(h=>h.t==="pend").length+" pending":"",H.filter(h=>h.hold).length?H.filter(h=>h.hold).length+" on hold":""].filter(Boolean).join(", ")}).`:`Showing all ${H.length} homes.`);
  drawTags(); renderList(); renderChart(); renderStats(); }
// ---------- hero summary
(()=>{const act=H.filter(isActive), ps=act.map(h=>h.p);
  const n={cv:0,yv:0,jt:0}; act.forEach(h=>n[h.area]++);
  $("heroSum").textContent=`${act.length} for sale · ${k$(Math.min(...ps))}–${k$(Math.max(...ps))}`;
  $("hpCv").textContent=`Coachella Valley ${n.cv}`;$("hpHd").textContent=`High Desert ${n.yv+n.jt}`;
  document.querySelectorAll(".hpill").forEach(b=>{b.title="Show only these homes";b.onclick=()=>{const c=document.querySelector(`.chip[data-f="area"][data-v="${b.dataset.hv}"]`);if(c){c.click();c.scrollIntoView({block:"center",behavior:"smooth"});}};});})();

// =================== MAP ===================
const LAT0=33.95, LON0=-116.37, KX=111320*Math.cos(LAT0*Math.PI/180), KY=110540;
const wx=lon=>(lon-LON0)*KX, wy=lat=>(LAT0-lat)*KY;
// decode features into world coords
function dec(a,start){ const out=new Float32Array((a.length-start)); let x=0,y=0; for(let i=start,j=0;i<a.length;i+=2,j+=2){ x+=a[i]; y+=a[i+1]; out[j]=wx(x/1e5); out[j+1]=wy(y/1e5);} return out; }
function bb(arr){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(let i=0;i<arr.length;i+=2){const x=arr[i],y=arr[i+1]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;} return [x0,y0,x1,y1]; }
const ROADS=MD.roads.map(r=>{const c=dec(r,2);return {k:r[0],n:r[1]>=0?MD.names[r[1]]:"",c,b:bb(c)};});
const POLYS=MD.polys.map(p=>{const rings=p[1].map(r=>dec(r,0));return {k:p[0],rings,b:bb(rings[0])};});
const LINES=MD.lines.map(l=>{const c=dec(l,1);return {c,b:bb(c)};});
const LBL=MD.labels.map(l=>({k:l[0],n:l[1],x:wx(l[2]),y:wy(l[3])}));
H.forEach(h=>{h.x=wx(h.lon);h.y=wy(h.lat);});
const GX=window.GEO||{}; const gpoly=k=>(GX[k]||[]).map(r=>dec(r,0));
const JT=gpoly("jtnp"), SS=gpoly("salton"), SRSJ=gpoly("srsj");
const SHIELDS=(GX.shields||[]).map(([t,n,lo,la])=>({t,n,x:wx(lo),y:wy(la)}));
const TER=new Image(); let terOK=false; TER.onload=()=>{terOK=true;draw();}; TER.src="terrain.jpg?v="+(window.VER||"1");
const TOWNS=[["Palm Springs",-116.535,33.83,1],["Cathedral City",-116.465,33.80,1],["Desert Hot Springs",-116.50,33.965,1],["Palm Desert",-116.375,33.735,1],["Indio",-116.215,33.72,1],["La Quinta",-116.31,33.66,1],["Coachella",-116.175,33.68,1],["Yucca Valley",-116.43,34.118,1],["Joshua Tree",-116.315,34.135,1],["Thousand Palms",-116.39,33.825,1],["Rancho Mirage",-116.415,33.76,0],["Indian Wells",-116.34,33.71,0],["Bermuda Dunes",-116.285,33.745,0],["Twentynine Palms",-116.054,34.136,1],["Morongo Valley",-116.58,34.05,0],["Thermal",-116.14,33.64,0],["Mecca",-116.077,33.572,0],["Sky Valley",-116.35,33.89,0]];
const RANGES=[["San Jacinto Mountains",-116.70,33.79],["Santa Rosa Mountains",-116.42,33.555],["Little San Bernardino Mountains",-116.34,33.975],["San Bernardino Mountains",-116.74,34.19],["Joshua Tree National Park",-116.08,33.92,1],["Salton Sea",-115.93,33.43,2]];
function rings(rs,fill,stroke,dash,lw){ if(!rs.length) return; ctx.beginPath(); rs.forEach(r=>{ for(let i=0;i<r.length;i+=2){ const x=(r[i]-view.cx)*view.s+W/2,y=(r[i+1]-view.cy)*view.s+Ht/2; i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.closePath(); });
  if(fill){ ctx.fillStyle=fill; ctx.fill("evenodd"); } if(stroke){ ctx.setLineDash(dash||[]); ctx.strokeStyle=stroke; ctx.lineWidth=lw||1; ctx.stroke(); ctx.setLineDash([]); } }
function shield(t,n,x,y){ const w=n.length>2?26:22, h=18; ctx.save(); ctx.translate(x,y);
  if(t==="I"){ ctx.beginPath(); ctx.moveTo(-w/2,-h/2); ctx.lineTo(w/2,-h/2); ctx.lineTo(w/2,h/4); ctx.quadraticCurveTo(w/2,h/2+2,0,h/2+3); ctx.quadraticCurveTo(-w/2,h/2+2,-w/2,h/4); ctx.closePath(); ctx.fillStyle="#1f4fa3"; ctx.fill(); ctx.lineWidth=1.5; ctx.strokeStyle="#fff"; ctx.stroke(); ctx.fillStyle="#c8102e"; ctx.fillRect(-w/2+1,-h/2+1,w-2,4); }
  else { ctx.beginPath(); ctx.roundRect?ctx.roundRect(-w/2,-h/2,w,h,5):ctx.rect(-w/2,-h/2,w,h); ctx.fillStyle="#2a7a4b"; ctx.fill(); ctx.lineWidth=1.5; ctx.strokeStyle="#fff"; ctx.stroke(); }
  ctx.fillStyle="#fff"; ctx.font="800 10px Inter,Arial,sans-serif"; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText(n,0,t==="I"?2:0.5); ctx.restore(); }
const wrap=$("mapwrap"), cv=$("cv"), ctx=cv.getContext("2d"), ov=$("ov");
let W=0,Ht=0,DPR=1;
const view={s:0.01,cx:0,cy:0}; window.__view=view; // s = px per meter, center in world meters
const toS=(x,y)=>[(x-view.cx)*view.s+W/2,(y-view.cy)*view.s+Ht/2];
const toW=(sx,sy)=>[(sx-W/2)/view.s+view.cx,(sy-Ht/2)/view.s+view.cy];
const MINS=0.004, MAXS=1.6;
function resize(){ const r=wrap.getBoundingClientRect(); W=r.width; Ht=r.height; DPR=Math.min(2.5,window.devicePixelRatio||1);
  cv.width=Math.round(W*DPR); cv.height=Math.round(Ht*DPR); ov.setAttribute("viewBox",`0 0 ${W} ${Ht}`); }
let baseS=0.01;
const zoomedIn=()=>view.s>baseS*1.3;
const oneFinger=()=>isFS()||zoomedIn();
function syncTouch(){ const on=zoomedIn()&&!isFS(); wrap.style.touchAction=oneFinger()?"none":"pan-y"; const b=$("mpan"); if(b) b.hidden=!on; }
function fitTo(list,pad){ if(!list.length) list=H; if(!W) resize();
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; list.forEach(h=>{x0=Math.min(x0,h.x);x1=Math.max(x1,h.x);y0=Math.min(y0,h.y);y1=Math.max(y1,h.y);});
  const p=pad||70; const sx=(W-2*p)/Math.max(400,x1-x0), sy=(Ht-2*p-30)/Math.max(400,y1-y0);
  view.s=Math.max(MINS,Math.min(0.06,Math.min(sx,sy))); view.cx=(x0+x1)/2; view.cy=(y0+y1)/2+12/view.s; clampView(); baseS=view.s; draw(); }
const CSS=getComputedStyle(document.documentElement);
const cssv=v=>CSS.getPropertyValue(v).trim();
const PC=[cssv("--golf"),cssv("--park"),cssv("--school"),cssv("--comm"),cssv("--water")];
let raf=0; function draw(){ if(!raf) raf=requestAnimationFrame(()=>{raf=0;paint();drawTags();}); }
function visible(b,m){ const [a,c]=toS(b[0],b[1]),[d,e]=toS(b[2],b[3]); return !(d<-m||a>W+m||e<-m||c>Ht+m); }
function path(arr){ ctx.beginPath(); for(let i=0;i<arr.length;i+=2){ const x=(arr[i]-view.cx)*view.s+W/2, y=(arr[i+1]-view.cy)*view.s+Ht/2; i?ctx.lineTo(x,y):ctx.moveTo(x,y);} }
function clampView(){ const c=GX.clamp; if(!c||!W) return; const x0=wx(c[0]),x1=wx(c[2]),y0=wy(c[3]),y1=wy(c[1]);
  const smin=Math.max(W/(x1-x0),Ht/(y1-y0)); if(view.s<smin) view.s=smin;
  const hw=W/2/view.s, hh=Ht/2/view.s; view.cx=Math.min(x1-hw,Math.max(x0+hw,view.cx)); view.cy=Math.min(y1-hh,Math.max(y0+hh,view.cy)); }
function paint(){
  clampView();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  ctx.fillStyle=cssv("--map"); ctx.fillRect(0,0,W,Ht);
  const s=view.s;
  if(terOK&&GX.ext){ const [a,b]=toS(wx(GX.ext[0]),wy(GX.ext[3])),[c,d]=toS(wx(GX.ext[2]),wy(GX.ext[1])); ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality="high"; ctx.globalAlpha=s>0.05?0.8:1; ctx.drawImage(TER,a,b,c-a,d-b); ctx.globalAlpha=1; }
  rings(JT,"rgba(118,158,92,.14)","rgba(78,128,66,.6)",[7,4],1.6);
  if(s<0.03) rings(SRSJ,null,"rgba(120,100,70,.35)",[3,4],1.2);
  rings(SS,cssv("--water"),"#8dbbd6",null,1);
  // land tints
  POLYS.forEach(p=>{ if(!visible(p.b,20)) return; if(p.k!==0&&s<0.012) return;
    ctx.beginPath(); p.rings.forEach(r=>{ for(let i=0;i<r.length;i+=2){ const x=(r[i]-view.cx)*s+W/2,y=(r[i+1]-view.cy)*s+Ht/2; i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.closePath(); });
    ctx.fillStyle=PC[p.k]; ctx.fill("evenodd"); });
  // washes
  if(s>0.008){ ctx.strokeStyle=cssv("--washln"); ctx.lineWidth=Math.min(3,1+s*8); ctx.lineCap="round"; ctx.lineJoin="round";
    LINES.forEach(l=>{ if(!visible(l.b,10)) return; path(l.c); ctx.stroke(); }); }
  // roads: casing then fill
  const showLocal=s>=0.022, showTrack=s>=0.06;
  const wid=k=>{ const z=Math.min(1,Math.max(0,(s-0.004)/0.1)); return [[3.2+z*5],[2.2+z*4],[1.2+z*3.4],[0.8+z*3],[0.6+z*1.6]][k][0]; };
  const roadsV=ROADS.filter(r=>(r.k<=1||(r.k<=3&&showLocal)||(r.k===4&&showTrack))&&visible(r.b,10));
  for(let pass2=0;pass2<2;pass2++){ for(let k=4;k>=0;k--){ const w=wid(k); if(k>=2&&!showLocal) continue;
      ctx.strokeStyle=pass2===0?(k<=1?cssv("--majorcase"):k===4?"#e7dcc6":cssv("--casing")):(k===0?cssv("--hwy"):k===1?cssv("--major"):k===4?"#f7f1e4":cssv("--street"));
      ctx.lineWidth=pass2===0?w+1.6:w; if(k===4&&pass2===1) ctx.setLineDash([4,3]); else ctx.setLineDash([]);
      roadsV.forEach(r=>{ if(r.k!==k) return; path(r.c); ctx.stroke(); }); } }
  ctx.setLineDash([]);
  // area labels
  ctx.textAlign="center"; ctx.textBaseline="middle";
  if(s>=0.03){ ctx.font=`italic 600 ${Math.min(12,9+s*6)}px Inter,system-ui,sans-serif`;
    const LR=[]; LBL.forEach(l=>{ const [x,y]=toS(l.x,l.y); if(x<30||x>W-30||y<12||y>Ht-12) return; const lw=ctx.measureText(l.n).width, al=ctx.textAlign, lx=al==="center"?x-lw/2:al==="right"?x-lw:x, r={x:lx-3,y:y-11,w:lw+6,h:15}; if(LR.some(q=>r.x<q.x+q.w&&r.x+r.w>q.x&&r.y<q.y+q.h&&r.y+r.h>q.y)) return; LR.push(r); ctx.fillStyle=l.k===4?"#4f87a8":l.k===2?"#8a7420":l.k===3?"#9a5b52":"#5d8a4a"; ctx.globalAlpha=.85; ctx.fillText(l.n,x,y); ctx.globalAlpha=1; }); }
  // street labels: longest on-screen piece per name
  const best={};
  roadsV.forEach(r=>{ if(!r.n) return; if(r.k>=2&&s<0.09) return; if(r.k<=1&&s<0.012) return;
    for(let i=2;i<r.c.length;i+=2){ const [ax,ay]=toS(r.c[i-2],r.c[i-1]),[bx,by]=toS(r.c[i],r.c[i+1]); const L=Math.hypot(bx-ax,by-ay);
      if(ax<0||bx<0||ax>W||bx>W||ay<0||by<0||ay>Ht||by>Ht) continue; if(!best[r.n]||L>best[r.n].L) best[r.n]={ax,ay,bx,by,L,k:r.k}; } });
  ctx.fillStyle=cssv("--stext");
  const used=[];
  Object.entries(best).sort((a,b)=>a[1].k-b[1].k||b[1].L-a[1].L).forEach(([n,g])=>{ const fs=g.k<=1?10.5:9.5; ctx.font=`600 ${fs}px Inter,system-ui,sans-serif`; const tw=ctx.measureText(n).width; if(g.L<tw+8) return;
    const mx=(g.ax+g.bx)/2,my=(g.ay+g.by)/2; if(used.some(u=>Math.hypot(u[0]-mx,u[1]-my)<60)) return; used.push([mx,my]);
    let ang=Math.atan2(g.by-g.ay,g.bx-g.ax); if(ang>Math.PI/2)ang-=Math.PI; if(ang<-Math.PI/2)ang+=Math.PI;
    ctx.save(); ctx.translate(mx,my); ctx.rotate(ang); ctx.lineWidth=3; ctx.strokeStyle="rgba(255,255,255,.85)"; ctx.strokeText(n,0,0); ctx.fillText(n,0,0); ctx.restore(); });
  // scale bar
  const mpx=1/s; let mi=[0.1,0.25,0.5,1,2,5,10].find(m=>m*1609.34/mpx>60)||10; const bw=mi*1609.34*s;
  ctx.strokeStyle="#5f6b64"; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(12,Ht-14); ctx.lineTo(12+bw,Ht-14); ctx.moveTo(12,Ht-18); ctx.lineTo(12,Ht-10); ctx.moveTo(12+bw,Ht-18); ctx.lineTo(12+bw,Ht-10); ctx.stroke();
  ctx.fillStyle="#5f6b64"; ctx.font="600 10px Inter,system-ui,sans-serif"; ctx.textAlign="left"; ctx.fillText((mi<1?mi+" mi":mi+(mi===1?" mile":" miles")),12,Ht-24);
  // north arrow
  syncTouch();
  ctx.save(); ctx.translate(W-24,24); ctx.fillStyle="#5f6b64"; ctx.beginPath(); ctx.moveTo(0,-12); ctx.lineTo(6,6); ctx.lineTo(0,2); ctx.lineTo(-6,6); ctx.closePath(); ctx.fill(); ctx.textAlign="center"; ctx.font="700 10px Inter,sans-serif"; ctx.fillText("N",0,17); ctx.restore();
}
let MM="price";
function tagText(h){ if(MM==="profit") return isOff(h)?[h.hold?"On hold":"Pending",`list ${k$(h.p)}`]:h.f?[`${h.f.profit<0?"−":""}${k$(Math.abs(h.f.profit))}`,`net profit · list ${k$(h.p)}`]:["No comps",`list ${k$(h.p)}`];
  if(MM==="mao") return isOff(h)?[h.hold?"On hold":"Pending",`list ${k$(h.p)}`]:h.f?[h.maoT==null?"No price":h.maoT>=h.p?"Works at list":k$(h.maoT),h.maoT!=null&&h.maoT>=h.p?`ceiling ${k$(h.maoT)} · list ${k$(h.p)}`:`max offer · list ${k$(h.p)}`]:["No comps",`list ${k$(h.p)}`];
  if(MM==="score") return [h.sc.v==null?"Not scored":`${h.sc.v}/10`,`Deal Score · ${k$(h.p)}`];
  return [k$(h.p),`${h.sf.toLocaleString()} sf · $${h.psf}/sf`]; }
// ---------- tags (SVG overlay): full tag -> price pill -> dot, never overlapping
const NS="http://www.w3.org/2000/svg";
const el=(t,a,p)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(p)p.appendChild(e);return e;};
let sel=null;
function toast(m){ let t=document.getElementById("toast"); if(!t){ t=document.createElement("div"); t.id="toast"; t.setAttribute("role","status"); t.style.cssText="position:fixed;left:50%;bottom:96px;transform:translateX(-50%);background:#1d2420;color:#fff;padding:10px 14px;border-radius:10px;font-size:.88rem;z-index:99;max-width:90vw;text-align:center;box-shadow:0 6px 20px rgba(0,0,0,.3)"; document.body.appendChild(t); } t.textContent=m; t.hidden=false; clearTimeout(t._t); t._t=setTimeout(()=>t.hidden=true,2200); }
function privHTML(h){ const P=window.PRIV&&window.PRIV[h.id]; if(!P) return "";
  const row=(k,v)=>v?`<div><b>${k}:</b> ${esc(v)}</div>`:"";
  return `<div class="privbox"><div class="pvh">Private, agent only</div>${P.mls?row("MLS #",P.mls):""}${row("Listing agent",P.agent?(P.agent+(P.office?", "+P.office:"")):"")}${P.phone?`<div><b>Agent phone:</b> <a href="tel:${P.phone.replace(/[^0-9]/g,"")}">${esc(P.phone)}</a></div>`:""}${row("Showing",P.show)}${row("Private remarks",P.priv)}${row("Eric's notes",P.note)}<div class="fine">${esc(P.src)}</div></div>`; }
function drawTags(){
  if(!W) return; ov.innerHTML="";
  const vis=H.filter(pass);
  const items=vis.map(h=>{const [x,y]=toS(h.x,h.y);return {h,x,y};}).filter(o=>o.x>-20&&o.x<W+20&&o.y>-20&&o.y<Ht+20);
  const pri=o=>o.h.id===sel?-100:isOff(o.h)?50:-(o.h.sc.v||0);
  items.sort((a,b)=>pri(a)-pri(b));
  const placed=[];
  const zc=document.querySelector(".zoomctl").getBoundingClientRect(), wr=wrap.getBoundingClientRect();
  placed.push({x:zc.left-wr.left-4,y:zc.top-wr.top-4,w:zc.width+8,h:zc.height+8});
  placed.push({x:W-44,y:4,w:40,h:40}); const mp=$("mpan"); if(mp&&!mp.hidden) placed.push({x:6,y:6,w:mp.offsetWidth+8,h:mp.offsetHeight+8}); placed.push({x:4,y:Ht-38,w:120,h:34});
  const pop=$("pop"); if(!pop.hidden){ const pr=pop.getBoundingClientRect(); placed.push({x:pr.left-wr.left,y:pr.top-wr.top,w:pr.width,h:pr.height}); }
  const dots=items.map(o=>[o.x,o.y]);
  const TS=view.s<0.06; ctx.font="800 13px Archivo,Arial,sans-serif";
  const towns=TS?TOWNS.map(([n,lo,la,maj])=>{ const [x,y]=toS(wx(lo),wy(la)); const w=ctx.measureText(n).width+6; return {n,x,y,maj,r:{x:x-w/2,y:y-10,w,h:18}}; }).filter(t=>t.x>t.r.w/2&&t.x<W-t.r.w/2&&t.y>12&&t.y<Ht-12):[];
  let useTowns=true; const tagR=[];
  const hitTown=r=>useTowns&&towns.some(t=>t.maj&&r.x<t.r.x+t.r.w&&r.x+r.w>t.r.x&&r.y<t.r.y+t.r.h&&r.y+r.h>t.r.y);
  const clash=(r,self)=>hitTown(r)||r.x<2||r.y<2||r.x+r.w>W-2||r.y+r.h>Ht-2||placed.some(q=>r.x<q.x+q.w+3&&r.x+r.w+3>q.x&&r.y<q.y+q.h+3&&r.y+r.h+3>q.y)||dots.some(([x,y],i)=>i!==self&&x>r.x-6&&x<r.x+r.w+6&&y>r.y-6&&y<r.y+r.h+6);
  const D16=[]; for(let i=0;i<16;i++){const t=-Math.PI/2+i*Math.PI/8;D16.push([Math.cos(t),Math.sin(t)]);}
  const spot=(x,y,w,h,steps,self,pad=0)=>{ for(const d of steps) for(const [ux,uy] of D16){ const r={x:x+ux*(d+w/2)-w/2,y:y+uy*(d+h/2)-h/2,w,h}; if(!clash({x:r.x,y:r.y-pad,w:r.w+pad,h:r.h+pad},self)) return r; } return null; };
  const gN=el("g",{"pointer-events":"none"},ov), gL=el("g",{},ov), gD=el("g",{},ov), gT=el("g",{},ov);
  let nShort=0,nDot=0;
  items.forEach((o,i)=>{ const h=o.h, on=h.id===sel, col=TCOLHEX[h.t], bg=TBG[h.t];
    const [l1,l2]=tagText(h);
    const w=Math.max(l1.length*8.2,l2.length*5.6)+16, hh=34;
    const bp=h.sc.v!=null?10:0; let r=spot(o.x,o.y,w,hh,[12,22,34,48,64],i,bp), compact=false;
    if(!r&&on) r=spot(o.x,o.y,w,hh,[80,100,130],i,bp);
    const cw=l1.length*7.4+14;
    if(!r){ r=spot(o.x,o.y,cw,22,[9,16,26,38],i); compact=!!r; }
    if(!r){ useTowns=false; r=spot(o.x,o.y,cw,22,[9,16,26],i); compact=!!r; useTowns=true; }
    if(r){ placed.push(compact?r:{x:r.x,y:r.y-bp,w:r.w+bp,h:r.h+bp}); tagR.push(placed[placed.length-1]); if(compact) nShort++;
      const bx=Math.max(r.x,Math.min(o.x,r.x+r.w)), by=Math.max(r.y,Math.min(o.y,r.y+r.h));
      el("line",{x1:o.x,y1:o.y,x2:bx,y2:by,stroke:col,"stroke-width":1.3,opacity:.85},gL);
      const g=el("g",{class:"tag",tabindex:0,role:"button","aria-label":`${h.a}, ${fmt(h.p)}, ${typeName(h)}`},gT);
      const filled=on||!isOff(h);
      el("rect",{x:r.x,y:r.y,width:r.w,height:r.h,rx:compact?r.h/2:6,fill:on?col:(isOff(h)?bg:"#fff"),stroke:on?"#f2b33d":col,"stroke-width":on?3:2,"stroke-dasharray":isOff(h)&&!on?"4 3":"",filter:""},g);
      if(!compact&&!on) el("rect",{x:r.x,y:r.y,width:5,height:r.h,rx:2,fill:col},g);
      const tc=on?"#fff":col;
      if(compact){ const t=el("text",{x:r.x+r.w/2,y:r.y+r.h/2+4.3,"text-anchor":"middle","font-size":12,"font-weight":800,fill:tc},g); t.textContent=l1; }
      else { const t=el("text",{x:r.x+r.w/2+2,y:r.y+15,"text-anchor":"middle","font-size":13.5,"font-weight":800,fill:on?"#fff":"#1d2420","font-family":"Archivo,Arial,sans-serif"},g); t.textContent=l1;
        const t2=el("text",{x:r.x+r.w/2+2,y:r.y+28,"text-anchor":"middle","font-size":10,"font-weight":600,fill:tc},g); t2.textContent=l2; }
      if(h.sc.v!=null&&!compact){ const sx=r.x+r.w, sy=r.y; el("circle",{cx:sx,cy:sy,r:9,fill:scoreCol(h.sc.v),stroke:"#fff","stroke-width":1.5},g); const st=el("text",{x:sx,y:sy+3.6,"text-anchor":"middle","font-size":10,"font-weight":800,fill:"#fff"},g); st.textContent=h.sc.v; }
      g.addEventListener("click",e=>{e.stopPropagation(); if(moved) return; select(h.id);});
      g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(h.id);}});
    } else nDot++;
    el("circle",{cx:o.x,cy:o.y,r:on?8:r?5:6.5,fill:isOff(h)?"#fff":col,stroke:on?"#f2b33d":isOff(h)?col:"#fff","stroke-width":on?3:2},gD);
    const hit=el("circle",{cx:o.x,cy:o.y,r:14,fill:"transparent"},gD); hit.style.cursor="pointer"; hit.addEventListener("click",e=>{e.stopPropagation(); if(moved) return; select(h.id);});
  });
  const shownT=[]; towns.sort((a,b)=>b.maj-a.maj).forEach(t=>{ let r=null;
    for(const [ox,oy] of (t.maj?[[0,0],[0,16],[0,-16],[0,30],[0,-30],[45,0],[-45,0],[30,18],[-30,18],[30,-18],[-30,-18],[0,44],[0,-44],[60,0],[-60,0],[50,30],[-50,30],[50,-30],[-50,-30],[0,58],[0,-58]]:[[0,0],[0,14],[0,-14]])){ const c={x:t.r.x+ox,y:t.r.y+oy,w:t.r.w,h:t.r.h}; const ov2=q=>c.x<q.x+q.w&&c.x+c.w>q.x&&c.y<q.y+q.h&&c.y+c.h>q.y;
      if(c.x<2||c.x+c.w>W-2||c.y<2||c.y+c.h>Ht-2) continue;
      if(placed.some(ov2)||shownT.some(ov2)||(dots.some(([x,y])=>x>c.x-8&&x<c.x+c.w+8&&y>c.y-8&&y<c.y+c.h+8))) continue; r=c; break; }
    if(!r) return; shownT.push(r);
    const tx=el("text",{x:r.x+r.w/2,y:r.y+13.5,"text-anchor":"middle","font-size":t.maj?13:11.5,"font-weight":800,"font-family":"Archivo,Arial,sans-serif",fill:t.maj?"#24524e":"#4d6f6b",stroke:"#fff","stroke-width":3.5,"stroke-linejoin":"round","paint-order":"stroke"},gN); tx.textContent=t.n; });
  if(view.s<0.05){ ctx.font="italic 600 11px Inter,Arial,sans-serif";
    RANGES.forEach(([n,lo,la,k])=>{ const [x,y]=toS(wx(lo),wy(la)); const t=k?n:n.toUpperCase(); const w=ctx.measureText(t).width*(k?1.05:1.2)+8, r={x:x-w/2,y:y-9,w,h:16};
      if(r.x<4||r.x+r.w>W-4||r.y<4||r.y+r.h>Ht-4) return; const ov2=q=>r.x<q.x+q.w&&r.x+r.w>q.x&&r.y<q.y+q.h&&r.y+r.h>q.y;
      if(placed.some(ov2)||shownT.some(ov2)) return; shownT.push(r);
      const tx=el("text",{x,y:y+4,"text-anchor":"middle","font-size":k?12:11,"font-style":"italic","font-weight":k?700:600,"letter-spacing":k?0:1.6,"font-family":"Inter,Arial,sans-serif",fill:k===2?"#3f7ea3":k===1?"#3f6e35":"#7a6040",stroke:"rgba(255,255,255,.75)","stroke-width":3,"stroke-linejoin":"round","paint-order":"stroke"},gN); tx.textContent=t; }); }
  if(view.s<0.09){ const done=[]; SHIELDS.forEach(h=>{ const [x,y]=toS(h.x,h.y); const w=h.n.length>2?26:22, r={x:x-w/2-2,y:y-11,w:w+4,h:23};
      if(r.x<4||r.x+r.w>W-4||r.y<4||r.y+r.h>Ht-4) return; if(done.some(q=>Math.hypot(q[0]-x,q[1]-y)<70)) return;
      const ov2=q=>r.x<q.x+q.w&&r.x+r.w>q.x&&r.y<q.y+q.h&&r.y+r.h>q.y; if(placed.some(ov2)||shownT.some(ov2)) return; done.push([x,y]); shownT.push(r);
      const g=el("g",{transform:`translate(${x},${y})`},gN);
      if(h.t==="I"){ el("path",{d:`M${-w/2},-9 H${w/2} V4 Q${w/2},11 0,12 Q${-w/2},11 ${-w/2},4 Z`,fill:"#1f4fa3",stroke:"#fff","stroke-width":1.5},g); el("rect",{x:-w/2+1,y:-8,width:w-2,height:4,fill:"#c8102e"},g); }
      else el("rect",{x:-w/2,y:-9,width:w,height:18,rx:5,fill:"#2a7a4b",stroke:"#fff","stroke-width":1.5},g);
      const t=el("text",{x:0,y:h.t==="I"?6:4,"text-anchor":"middle","font-size":10,"font-weight":800,"font-family":"Inter,Arial,sans-serif",fill:"#fff"},g); t.textContent=h.n; }); }
  $("mhint").textContent=nDot?`Crowded here, so some tags show just the price and ${nDot} ${nDot===1?"home is a dot":"homes are dots"}. Zoom in or tap a dot.`:nShort?"Crowded here, so some tags show just the price. Zoom in for sqft and $/sqft.":"Tap any tag or dot for details. The circle on each tag is its Deal Score.";
}
// ---------- gestures: one finger scrolls the page, two fingers move the map
let drag=null, moved=false;
function zoomAt(f,sx,sy){ const [x,y]=toW(sx,sy); view.s=Math.max(MINS,Math.min(MAXS,view.s*f)); const [x2,y2]=toW(sx,sy); view.cx+=x-x2; view.cy+=y-y2; draw(); }
const isFS=()=>$("sec-map").classList.contains("fs");
wrap.addEventListener("touchstart",e=>{ if(e.target.closest&&e.target.closest("#pop")){ drag=null; return; } moved=false;
  if(e.touches.length===2){ e.preventDefault(); startTouch(e); }
  else if(e.touches.length===1&&oneFinger()){ startTouch(e); }
  else if(e.touches.length===1){ nudgeT=setTimeout(()=>{},0); touch1={x:e.touches[0].clientX,y:e.touches[0].clientY,t:Date.now()}; } },{passive:false});
let touch1=null,nudgeT=0;
function startTouch(e){ const r=wrap.getBoundingClientRect(); const ts=[...e.touches].map(t=>[t.clientX-r.left,t.clientY-r.top]);
  if(ts.length===2) drag={two:true,d:Math.hypot(ts[0][0]-ts[1][0],ts[0][1]-ts[1][1]),mx:(ts[0][0]+ts[1][0])/2,my:(ts[0][1]+ts[1][1])/2};
  else drag={two:false,mx:ts[0][0],my:ts[0][1],x0:ts[0][0],y0:ts[0][1]}; }
wrap.addEventListener("touchmove",e=>{ if(e.target.closest&&e.target.closest("#pop")) return; const r=wrap.getBoundingClientRect();
  if(e.touches.length===2||(drag&&!drag.mouse&&e.touches.length===1)){ e.preventDefault(); if(!drag||drag.two!==(e.touches.length===2)) startTouch(e);
    const ts=[...e.touches].map(t=>[t.clientX-r.left,t.clientY-r.top]);
    if(ts.length===2){ const d=Math.hypot(ts[0][0]-ts[1][0],ts[0][1]-ts[1][1]), mx=(ts[0][0]+ts[1][0])/2, my=(ts[0][1]+ts[1][1])/2;
      view.cx-=(mx-drag.mx)/view.s; view.cy-=(my-drag.my)/view.s; zoomAt(d/drag.d,mx,my); drag.d=d; drag.mx=mx; drag.my=my; }
    else { view.cx-=(ts[0][0]-drag.mx)/view.s; view.cy-=(ts[0][1]-drag.my)/view.s; drag.mx=ts[0][0]; drag.my=ts[0][1]; draw(); }
    if(ts.length===2||Math.hypot(ts[0][0]-(drag.x0??ts[0][0]),ts[0][1]-(drag.y0??ts[0][1]))>8) moved=true; }
  else if(e.touches.length===1&&touch1&&!oneFinger()){ const dx=Math.abs(e.touches[0].clientX-touch1.x), dy=Math.abs(e.touches[0].clientY-touch1.y); if(dx>24&&dx>dy) showNudge(); } },{passive:false});
wrap.addEventListener("touchend",e=>{ if(e.touches.length===0){ drag=null; touch1=null; } else if(drag) startTouch(e); });
function showNudge(){ const n=$("mnudge"); n.classList.add("on"); clearTimeout(n._t); n._t=setTimeout(()=>n.classList.remove("on"),1600); }
// mouse: drag to pan, wheel zooms only with ctrl (trackpad pinch) or in full screen
wrap.addEventListener("mousedown",e=>{ if(e.button||(e.target.closest&&e.target.closest("#pop"))) return; drag={mx:e.clientX,my:e.clientY,mouse:true}; moved=false; });
window.addEventListener("mousemove",e=>{ if(!drag||!drag.mouse) return; const dx=e.clientX-drag.mx, dy=e.clientY-drag.my; if(Math.abs(dx)+Math.abs(dy)>3) moved=true; view.cx-=dx/view.s; view.cy-=dy/view.s; drag.mx=e.clientX; drag.my=e.clientY; draw(); });
window.addEventListener("mouseup",()=>{ if(drag&&drag.mouse) drag=null; });
wrap.addEventListener("wheel",e=>{ if(!(e.ctrlKey||isFS())) return; e.preventDefault(); const r=wrap.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?0.01:0.0025)),e.clientX-r.left,e.clientY-r.top); },{passive:false});
ov.addEventListener("click",()=>{ if(!moved&&sel) select(null); });
$("zin").onclick=()=>{ // zoom toward the homes on screen so "+" never lands on empty desert
  const h0=sel&&H$(sel); let px=W/2,py=Ht/2;
  if(h0){ [px,py]=toS(h0.x,h0.y); }
  else { const on=H.filter(pass).map(h=>toS(h.x,h.y)).filter(([x,y])=>x>0&&x<W&&y>0&&y<Ht);
    if(on.length){ const near=on.map(p=>[p,Math.hypot(p[0]-W/2,p[1]-Ht/2)]).sort((a,b)=>a[1]-b[1]).slice(0,Math.max(1,Math.ceil(on.length/2))).map(a=>a[0]);
      px=near.reduce((s,p)=>s+p[0],0)/near.length; py=near.reduce((s,p)=>s+p[1],0)/near.length; } }
  const [wx,wy]=toW(px,py); view.s=Math.max(MINS,Math.min(MAXS,view.s*1.6)); view.cx=wx; view.cy=wy; draw(); }; $("zout").onclick=()=>zoomAt(1/1.6,W/2,Ht/2);
$("zreset").onclick=()=>{ select(null); fitTo(H.filter(pass)); };
$("mpan").onclick=e=>{ e.stopPropagation(); select(null); fitTo(H.filter(pass)); };
function setFS(on){ $("sec-map").classList.toggle("fs",on); document.documentElement.classList.toggle("fs-lock",on); $("zfs").setAttribute("aria-label",on?"Exit full screen":"Full screen map");
  setTimeout(()=>{ const c=[view.cx,view.cy]; resize(); view.cx=c[0]; view.cy=c[1]; draw(); },30); }
$("zfs").onclick=()=>setFS(!isFS()); $("fsdone").onclick=()=>setFS(false);
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&isFS()) setFS(false); });
window.addEventListener("resize",()=>{ const c=[view.cx,view.cy]; resize(); view.cx=c[0]; view.cy=c[1]; draw(); });

// ---------- explain dialog
function openX(title,html){ $("xdt").textContent=title; $("xdb").innerHTML=html; const d=$("xd"); if(!d.open) d.showModal(); }
document.querySelectorAll("dialog").forEach(d=>{ d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-close]")) d.close(); }); });
const H$=id=>H.find(h=>h.id===id);
function factsHTML(h){ const f=[["Beds / baths",h.bd!=null?`${h.bd} / ${h.ba}`:""],["Sqft",h.sf?h.sf.toLocaleString():""],["$/sqft","$"+h.psf],["Lot",h.lot?(h.lot>=43560?(h.lot/43560).toFixed(2)+" ac":h.lot.toLocaleString()+" sf"):""],["Year built",h.yr||""],["Pool",h.pool||""],["Garage",h.gar||""],["Days on market",h.dom!=null?h.dom:""],["HOA",h.hoa?fmt(h.hoa)+"/mo":"None"]];
  return '<div class="facts">'+f.map(([k,v])=>`<div><b>${k}</b>${v===""?'<span class="nv">Blank</span>':esc(v)}</div>`).join("")+"</div>"; }
function flipBoxes(h){ if(!h.f) return `<p class="fine">No flip numbers: ${h.land?"this is a land and cabin play with no like-for-like sales nearby.":"not enough nearby sales."}</p>`;
  const f=h.f; return `<div class="flip4">
   <button type="button" class="fx" data-x="rehab" data-h="${h.id}"><span class="k">Rehab</span><span class="v">${k$(h.rcost)}</span></button>
   <button type="button" class="fx" data-x="arv" data-h="${h.id}"><span class="k">ARV${A.arvs!=="base"?" ("+ARVS[A.arvs].slice(0,4)+".)":""}</span><span class="v">${k$(h.arv)}</span><span class="rg">${k$(h.as.cons)}–${k$(h.as.opt)}</span></button>
   <button type="button" class="fx ${f.spread>=0?"g":"r"}" data-x="spread" data-h="${h.id}"><span class="k">Spread after rehab</span><span class="v">${k$(f.spread)}</span></button>
   <button type="button" class="fx ${f.profit>=0?"g":"r"}" data-x="profit" data-h="${h.id}"><span class="k">Est. net profit</span><span class="v">${k$(f.profit)}</span></button></div>
   ${maoRow(h)}
   ${offerBox(h)}`; }
const OFF={};
function offerCalc(h,p){ return flip({price:p,rehab:h.rcost,arv:h.arv,months:A.months,hoa:h.hoa,mr:0}); }
function offerRes(h,p){ const f=offerCalc(h,p), d=f.profit-h.f.profit, c=v=>`color:${v>=0?"var(--good)":"var(--bad)"}`;
  return `<div class="or"><div><span>Net profit<span class="ci" role="button" tabindex="0" data-x="oprofit" data-h="${h.id}" aria-label="What is net profit?">i</span></span><b style="${c(f.profit)}">${f.profit<0?"−":""}${k$(Math.abs(f.profit))}</b></div><div><span>Return<span class="ci" role="button" tabindex="0" data-x="oroi" data-h="${h.id}" aria-label="What is return?">i</span></span><b>${pct(f.roi)}</b></div><div><span>Cash needed<span class="ci" role="button" tabindex="0" data-x="ocash" data-h="${h.id}" aria-label="What is cash needed?">i</span></span><b>${k$(f.cash)}</b></div></div>
  <div class="on">${p<h.p?`${k$(h.p-p)} (${Math.round((h.p-p)/h.p*100)}%) under list adds ${k$(d)} profit. `:p>h.p?`${k$(p-h.p)} over list. `:"At list price. "}${f.profit>=A.tgt?`Clears your ${k$(A.tgt)} target.`:f.profit>=0?`Under your ${k$(A.tgt)} target.`:"Loses money at this price."} <a href="${sms(`Hi Eric, I'm thinking about offering ${fmt(p)} on ${fullAddr(h)} (asking ${fmt(h.p)}). Your map shows about ${fmt(f.profit)} net profit at that price. Can we talk?`)}">Text Eric this offer ›</a></div>`; }
function offerBox(h){ const p=OFF[h.id]||h.p;
  return `<div class="offerbox" data-ob="${h.id}"><div class="ot"><span>Try your own offer</span><span class="ci" role="button" tabindex="0" data-x="offer" data-h="${h.id}" aria-label="How the offer box works">i</span></div>
  <input data-offer="${h.id}" inputmode="numeric" value="${money(p)}" aria-label="Your offer price for ${esc(h.a)}">
  <div class="oc"><button type="button" data-oset="list" data-h="${h.id}">List</button><button type="button" data-oset="5" data-h="${h.id}">−5%</button><button type="button" data-oset="10" data-h="${h.id}">−10%</button>${h.maoT!=null&&h.maoT<h.p?`<button type="button" data-oset="mao" data-h="${h.id}">Max offer</button>`:""}</div>
  <div class="ores">${offerRes(h,p)}</div></div>`; }
function setOffer(id,p,fromInput){ const h=H$(id); if(!h||!h.f) return; p=Math.max(0,Math.min(1e8,Math.round(p))); OFF[id]=p;
  document.querySelectorAll(`[data-ob="${id}"]`).forEach(b=>{ const i=b.querySelector("[data-offer]"); if(!fromInput||i!==document.activeElement) i.value=money(p); b.querySelector(".ores").innerHTML=offerRes(h,p); }); }
document.addEventListener("input",e=>{ const i=e.target.closest("[data-offer]"); if(!i) return; const d=i.value.replace(/\D/g,"").slice(0,9); const f=d?money(+d):""; if(f!==i.value){ i.value=f; try{i.setSelectionRange(f.length,f.length);}catch(_){} } if(d) setOffer(i.dataset.offer,+d,true); });
document.addEventListener("click",e=>{ const b=e.target.closest("[data-oset]"); if(!b) return; e.stopPropagation(); const h=H$(b.dataset.h), v=b.dataset.oset; setOffer(h.id,v==="list"?h.p:v==="mao"?h.maoT:Math.round(h.p*(1-v/100)/500)*500); });
function confChip(h){ const c=h.as.conf; return `<span class="conf" style="--cc:${CONFC[c]}">${c==="Insufficient data"?c:c+" confidence"}</span>`; }
function maoRow(h){ const m=h.maoT, d=m==null?null:h.p-m;
  return `<button type="button" class="maorow" data-x="mao" data-h="${h.id}"><span class="mk">Max offer for ${k$(A.tgt)} profit${A.tgtroc>0?` and ${A.tgtroc}% return`:""}</span>
   <span class="mv">${m==null?"Doesn't work at any price":fmt(m)}</span>
   <span class="md ${d==null||d>0?"neg":"pos"}">${d==null?"":d>0?`${k$(d)} (${Math.round(d/h.p*100)}%) under list`:`Clears your target at list. This is a ceiling, not a suggested offer`}</span>
   <span class="ml">ARV ${confChip(h)} · Low-ARV profit <b style="color:${h.fC.profit>=0?"var(--good)":"var(--bad)"}">${k$(h.fC.profit)}</b> · Break-even resale ${k$(h.beR)}</span><span class="go">›</span></button>`; }
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const dfmt=d=>{ if(!d) return ""; const [y,m,dd]=d.split("-").map(Number); return `${MON[m-1]} ${dd}, ${y}`; };
function tlSum(h){ const t=h.tl||[], cuts=t.filter((e,i)=>i>0&&e[0]<t[i-1][0]).length, drop=(t[0]?t[0][0]:h.p)-h.p;
  return cuts>0?`${cuts} price cut${cuts>1?"s":""}, −${k$(drop)} (${Math.round(drop/t[0][0]*100)}%)`:"No price cuts"; }
function tlStrip(h){ const t=h.tl||[]; return `<button type="button" class="tlstrip" data-x="tl" data-h="${h.id}"><span>Listed ${dfmt(t[0]&&t[0][1])}</span><span class="${t.some((e,i)=>i>0&&e[0]<t[i-1][0])?"cut":""}">${tlSum(h)}</span><span>${h.dom} days on market</span><span class="go">Timeline ›</span></button>`; }
function tlHTML(h){ const t=h.tl||[]; let prev=null;
  return `<ol class="tl">${t.map((e,i)=>{ const [p,d,l]=e; const ch=prev!=null?p-prev:0; prev=p;
    return `<li class="${i&&ch<0?"cut":"lst"}"><span class="td">${d?dfmt(d):"Date not published"}</span><span class="tt"><b>${l==="Listed"?"Listed at":l==="Price cut"?"Price cut to":l+" at"} ${fmt(p)}</b>${ch?` <span class="neg">−${fmt(-ch)}</span>`:""}</span></li>`; }).join("")}
    <li class="now"><span class="td">${window.ASOF}</span><span class="tt"><b>Now ${fmt(h.p)}</b> · ${h.dom} days on market${h.hold?" · on hold":h.t==="pend"?" · pending":""}</span></li></ol>`; }
function scoreBtn(h){ const v=h.sc.v; return `<button type="button" class="score" data-x="score" data-h="${h.id}"><span class="sb" style="background:${scoreCol(v)}">${v==null?"—":v+"/10"}</span><span class="sr">${esc(h.sc.why)} ›</span></button>`; }
document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("ci")){ e.preventDefault(); e.target.click(); } });
document.addEventListener("click",e=>{ const b=e.target.closest("[data-x]"); if(!b) return; e.stopPropagation(); if(b.classList.contains("ci")) e.preventDefault(); const h=b.dataset.h?H$(b.dataset.h):null; EXPL[b.dataset.x]&&EXPL[b.dataset.x](h); });
const compZ=(c,h)=>"https://www.zillow.com/homes/"+(c[0]+" "+(c[5]||h.c+" CA "+h.z)).replace(/[^A-Za-z0-9 ]/g,"").trim().replace(/\s+/g,"-")+"_rb/";
const compsTable=h=>`<table class="mini"><tr><th>Sold nearby</th><th class="r">Price</th><th class="r">Sqft</th><th class="r">$/sf</th><th class="r">Mi</th></tr>${h.comps.map((c,i)=>{const top=topIdx(h).includes(i);return `<tr><td><a class="clink" href="${compZ(c,h)}" target="_blank" rel="noopener" aria-label="See ${esc(c[0])} on Zillow">${esc(c[0])}<br><span class="cdt">${new Date(c[2]+"T12:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}</span></a></td><td class="r">${k$(c[1])}</td><td class="r">${c[3].toLocaleString()}</td><td class="r">${top?"<b>":""}$${Math.round(c[1]/c[3])}${top?"</b>":""}</td><td class="r">${c[4]}</td></tr>`;}).join("")}</table>`;
const topIdx=h=>h.comps.map((c,i)=>[c[1]/c[3],i]).sort((a,b)=>b[0]-a[0]).slice(0,3).map(x=>x[1]);
const EXPL={
 oprofit:h=>{ const p=OFF[h.id]||h.p, f=offerCalc(h,p); openX("Net profit at your offer",`<div class="bigv">${fmt(f.profit)}</div><p><b>What it means:</b> what you'd keep after the flip sells, once every cost is paid: purchase, rehab, contingency, loan costs, holding and selling.</p><p><b>Example:</b> buy ${esc(h.a)} at ${fmt(p)}, sell at ${fmt(f.arv)}, and you'd net about ${fmt(f.profit)}.</p>${brkHTML(f)}<p class="mut">Uses the calculator's loan terms, ${A.months} months and the ${ARVS[A.arvs].toLowerCase()} ARV. An estimate, not a guarantee.</p>`); },
 oroi:h=>{ const p=OFF[h.id]||h.p, f=offerCalc(h,p); openX("Return on your cash",`<div class="bigv">${pct(f.roi)}</div><p><b>What it means:</b> net profit divided by the cash you put in. It shows how hard your own money works.</p><p><b>Example:</b> ${fmt(f.profit)} profit ÷ ${fmt(f.cash)} cash = ${pct(f.roi)} in about ${A.months} months.</p><p class="mut">With hard money you put in less cash, so the return looks higher than an all-cash buy of the same home.</p>`); },
 ocash:h=>{ const p=OFF[h.id]||h.p, f=offerCalc(h,p); openX("Cash needed",`<div class="bigv">${fmt(f.cash)}</div><p><b>What it means:</b> the money that comes out of your own pocket from closing to sale. The lender covers the rest.</p><p><b>How it adds up at ${fmt(p)}:</b></p>${cashItems(f)}`); },
 arv:h=>{ const S=h.as;
  openX("ARV (after-repair value)",`<div class="bigv">${k$(S.cons)} to ${k$(S.opt)}</div><p><b>What it means:</b> what ${esc(h.a)} could sell for once it's fixed up. Every number on this page uses the <b>${ARVS[A.arvs].toLowerCase()}</b> ARV (${fmt(h.arv)}). Switch it in the calculator.</p>${scenHTML(h)}
  <p><b>Base:</b> a weighted average of all ${S.n} nearby sales, <b>$${S.wavg}/sqft</b> × ${h.sf.toLocaleString()} sqft. Closer, newer and similar-size sales count more.<br><b>Conservative:</b> the lower of base minus 8% or the median sale ($${S.med}/sqft).<br><b>Optimistic:</b> the top 3 sales ($${S.topAvg}/sqft, in bold below), for a flip finished as well as the best homes nearby.</p>
  <p><b>Confidence: ${S.conf}</b></p><table class="mini">${S.cw.map(c=>`<tr><td>${esc(c[0])}</td><td class="r"><b>+${c[1]}</b></td></tr>`).join("")}<tr><th>Points (6+ High, 4–5 Medium, 0–3 Low)</th><th class="r">${S.cp}/7</th></tr></table>
  <p class="mut">All ${S.n} sales average $${S.mean}/sqft (median $${S.med}). We can't verify each sale's condition, style or renovation quality, so no adjustments are made for them. Check photos before you trust any one sale.</p>${compsTable(h)}<p class="fine">Tap a blue address to see that sale on Zillow, with photos.</p>`); },
 mao:h=>{ const f=h.f; openX("Max offer and break-even",`<div class="bigv">${h.maoT==null?"No price works":fmt(h.maoT)}</div>
  <p><b>The highest price you can pay and still clear ${fmt(A.tgt)} profit${A.tgtroc>0?` and a ${A.tgtroc}% return on cash`:""}</b>, with the calculator's loan terms, ${A.months} months, a ${A.cont}% rehab contingency and the ${ARVS[A.arvs].toLowerCase()} ARV (${fmt(h.arv)}). Financing costs and the loan cap are recalculated at each price.</p>
  ${offerHTML(h)}
  <p class="mut">Set your own target profit and return in the calculator and every home updates. The 70% rule is a quick rule of thumb only: it ignores your loan costs and holding time.</p><button type="button" class="btn" data-calc="${h.id}">Open in the calculator</button>`); },
 rehab:h=>openX("Rehab estimate",`<div class="bigv">${fmt(h.rcost)}</div><p><b>Level: ${RL[h.rehab]}</b> (typical ${RR[h.rehab]}/sqft). We use $${A[{light:"rl",medium:"rm",heavy:"rh"}[h.rehab]]}/sqft × ${h.sf.toLocaleString()} sqft.</p><p><b>Why ${RL[h.rehab].toLowerCase()}:</b> ${esc(h.cond)} Built ${h.yr||"year not verified"}.</p><ul class="risks"><li><b>Light:</b> paint, flooring, fixtures, landscaping.</li><li><b>Medium:</b> kitchen, baths, flooring, some systems.</li><li><b>Heavy:</b> roof, plumbing, electrical, HVAC, layout changes.</li></ul><p class="mut">Walk it with your own bids. You can change the $/sqft for each level in the calculator.</p>`),
 spread:h=>{const f=h.f;openX("Spread after rehab",`<div class="bigv">${fmt(f.spread)}</div>${DEFS}<div class="brk"><span>ARV</span><span>${fmt(h.arv)}</span><span>− Purchase (list price)</span><span>${fmt(h.p)}</span><span class="t">Gross spread</span><span class="t">${fmt(f.gross)}</span><span>− Rehab estimate</span><span>${fmt(h.rcost)}</span><span class="t">Spread after rehab</span><span class="t">${fmt(f.spread)}</span><span>− Contingency, loan, holding, buying and selling</span><span>${fmt(f.spread-f.profit)}</span><span class="t">Est. net profit</span><span class="t">${fmt(f.profit)}</span></div><p><b>70% rule (rule of thumb only):</b> ${fmt(h.arv)} × 70% − ${fmt(h.rcost)} = <b>${fmt(h.mao)}</b>. List is ${h.p<=h.mao?k$(h.mao-h.p)+" under":k$(h.p-h.mao)+" over"} that. For a real number, use the max offer, which counts your actual loan and holding costs.</p>`);},
 profit:h=>{const f=h.f;openX(f.hm?"Estimated net profit with hard money":"Estimated net profit, all cash",`<div class="bigv">${fmt(f.profit)}</div>${brkHTML(f)}<p class="mut">Buying at list with the calculator's loan terms (${f.hm?`${A.rate}% interest, ${A.pts} points, `:"all cash, "}${A.months} months, ${A.cont}% rehab contingency, ${ARVS[A.arvs].toLowerCase()} ARV). Change them in the calculator and every home updates.</p><button type="button" class="btn" data-calc="${h.id}">Open in the calculator</button>`);},
 score:h=>{const s=h.sc, v=s.v; const BANDS=[[9,10,"Excellent","Big profit margin after hard money, few complications","#0f7a64"],[7,8,"Strong","Solid margin, worth a close look","#2f8f6b"],[5,6,"Fair","Thin margin or some complications, needs a lower offer","#b7791f"],[3,4,"Weak","Little or no profit at list price","#c2541b"],[1,2,"Poor","Loses money at list price","#b42318"]];
  const segs=Array.from({length:10},(_,k)=>`<span style="background:${k+1<=(v||0)?scoreCol(k+1):"#e5e7e3"}"></span>`).join("");
  openX("Deal Score",`<div class="bigv" style="color:${scoreCol(v)}">${v==null?"Not scored":v+" out of 10"}</div>
  ${v==null?"":`<div class="scbar">${segs}</div><div class="scax"><span>1 weakest</span><span>10 best deal</span></div>`}
  <table class="mini scb">${BANDS.map(b=>`<tr class="${v!=null&&v>=b[0]&&v<=b[1]?"on":""}"><td><b style="color:${b[4]}">${b[0]}–${b[1]} ${b[2]}</b><br><span class="mut">${b[3]}</span></td></tr>`).join("")}</table>
  <p style="margin:10px 0 4px"><b>How this home got ${v==null?"its label":v}</b>. Every home starts at 5, then:</p>
  <table class="mini">${s.pts.map(p=>`<tr><td>${esc(p[0])}</td><td class="r"><b>${p[1]>0?"+":""}${p[1]}</b></td></tr>`).join("")}<tr><th>Deal Score</th><th class="r">${v==null?"—":v+"/10"}</th></tr></table>
  ${s.neg?`<p><b>Negotiation room: ${s.neg}</b> <span class="mut">(scored separately from the money. ${s.neg==="High"?"120+ days on market or a 5%+ price cut.":s.neg==="Some"?"60+ days on market or a price cut.":"New or no cuts yet."})</span></p>`:""}
  <p class="mut">Profit points: 20%+ of resale value adds 4, 15% adds 3, 10% adds 2, 5% adds 1, a loss takes off 2 or 3. Low ARV confidence takes off 1, and so does losing money at the conservative ARV. Long time on market or a price cut adds 1, but only when the deal makes money at list and at the conservative ARV. Short sale approval, occupied, high HOA or permit questions take off up to 2. The score updates when you change the calculator's loan terms.</p>`);},
 skey:()=>{ const BANDS=[[9,10,"Excellent","Big profit margin after hard money, few complications","#0f7a64"],[7,8,"Strong","Solid margin, worth a close look","#2f8f6b"],[5,6,"Fair","Thin margin or some complications, needs a lower offer","#b7791f"],[3,4,"Weak","Little or no profit at list price","#c2541b"],[1,2,"Poor","Loses money at list price","#b42318"]];
  const segs=Array.from({length:10},(_,k)=>`<span style="background:${scoreCol(k+1)}"></span>`).join("");
  openX("Deal Score, 1 to 10",`<div class="bigv">10 is the best deal, 1 is the weakest</div><div class="scbar">${segs}</div><div class="scax"><span>1 weakest</span><span>10 best deal</span></div>
  <table class="mini scb">${BANDS.map(b=>`<tr><td><b style="color:${b[4]}">${b[0]}–${b[1]} ${b[2]}</b><br><span class="mut">${b[3]}</span></td></tr>`).join("")}</table>
  <p>Every home starts at 5. The profit left after hard money costs moves it most: 20%+ of resale value adds 4, 15% adds 3, 10% adds 2, 5% adds 1, and a loss takes off 2 or 3. Low ARV confidence or a loss at the conservative ARV takes off 1. A long time on market or a price cut adds 1, only if the deal makes money at list and at the conservative ARV. Short sale approval, occupied, high HOA or permit questions take off up to 2.</p><p class="mut">Tap any home's score to see how it got its number.</p>`);},
 rent:h=>{const r=FMR[Math.min(4,h.bd)];openX("HUD reference rent",`<div class="bigv">${fmt(r)}/mo</div><p><b>A reference, not a rent you can count on.</b> Check local rental listings for what the home can actually rent for.</p><p><b>Source:</b> HUD FY2026 Fair Market Rent, Riverside–San Bernardino–Ontario metro, ${h.bd||0}-bedroom. That is roughly what a housing voucher can cover. Open-market rents in the High Desert often run lower, so check local rentals.</p>${rentHTML(h,true)}`);},
tl:h=>openX("Price history and timeline",`<div class="bigv">${tlSum(h)}</div>${tlHTML(h)}<p>${h.dom>=120?"A long time on the market and price cuts usually mean the seller is more open to a lower offer.":h.dom<=14?"A new listing, so expect other offers. Cuts haven't had time to happen yet.":"Watch for the next price cut. Sellers often cut again after 30 to 60 more days."}</p><p class="fine">From this listing's public price history as of ${window.ASOF}. Days on market is the listing page's count. Some earlier cut dates aren't published.</p>`),
 dom:h=>openX("Days on market",`<div class="bigv">${h.dom} days</div><p>From the public listing page as of ${window.ASOF}. ${h.dom>=120?"A long run usually means the seller is more flexible on price.":h.dom<=10?"Brand new, so expect other offers.":""}</p>`),
};
const DEFS=`<ul class="risks defs"><li><b>Gross spread</b> = ARV − purchase price</li><li><b>Spread after rehab</b> = ARV − purchase price − rehab</li><li><b>Est. net profit</b> = ARV − every estimated cost (rehab, contingency, loan, holding, buying and selling)</li></ul>`;
function cashItems(f){ const r=[];
  r.push(["§","Paid at closing"]);
  r.push([f.hm?`Down payment (${fmt(f.price)} price − ${fmt(f.lp)} purchase loan${f.capped?`, loan capped at ${A.arvcap}% of ARV`:` at ${A.ltc}% of price`})`:`Purchase price (all cash)`,f.down]);
  if(f.hm) r.push([`Loan points (${A.pts}% of the ${fmt(f.loan)} loan: ${fmt(f.lp)} purchase + ${fmt(f.lr)} rehab)`,f.pts]);
  if(f.hm&&f.fees) r.push([`Lender fees`,f.fees]);
  r.push([`Buyer closing costs (${A.bc}% of price)`,f.buyC]);
  r.push(["=","At closing",f.closeCash]);
  r.push(["§","Paid during the project"]);
  if(f.rehabCash>0) r.push([f.hm?`Rehab the loan doesn't cover (${100-A.rfin}% of ${fmt(f.rehab)})`:`Rehab (${fmt(f.rehab)})`,f.rehabCash]);
  r.push([`Rehab contingency (${A.cont}% of ${fmt(f.rehab)} rehab)`,f.cont]);
  if(f.hm) r.push([`Loan interest (${A.rate}% for ${f.m} mo; rehab draws counted half the time)`,f.interest]);
  r.push([`Holding costs (tax ${A.tax}%/yr, utilities ${fmt(A.util)}/mo${f.hoaM?`, HOA ${fmt(f.hoaM)}/mo`:""}${f.mrY?`, Mello-Roos ${fmt(f.mrY)}/yr`:""}, ${f.m} mo)`,f.hold]);
  r.push(["=","During the project",f.cash-f.closeCash]);
  // make the shown lines add up exactly: the last line of each group absorbs rounding
  const R=Math.round, cut=[r.findIndex(x=>x[0]==="="&&x[1]==="At closing"), r.findIndex(x=>x[0]==="="&&x[1]==="During the project")];
  r[cut[0]][2]=R(f.closeCash); r[cut[1]][2]=R(f.cash)-R(f.closeCash);
  [[1,cut[0]],[cut[0]+2,cut[1]]].forEach(([a,b])=>{ let t=0; for(let i=a;i<b-1;i++) t+=R(r[i][1]); r[b-1][1]=r[b][2]-t; });
  return `<div class="brk">${r.map(x=>x[0]==="§"?`<span style="grid-column:1/-1;font-weight:800;margin-top:6px">${x[1]}</span>`:x[0]==="="?`<span><b>${x[1]}</b></span><span><b>${fmt(x[2])}</b></span>`:`<span>${x[0]}</span><span>${fmt(x[1])}</span>`).join("")}<span style="border-top:1.5px solid currentColor;padding-top:4px"><b>Total cash needed</b></span><span style="border-top:1.5px solid currentColor;padding-top:4px"><b>${fmt(f.cash)}</b></span></div>
  <p class="mut">Not in cash needed: the lender's money (${fmt(f.loan)}) and selling costs (${fmt(f.sellC)}), which come out of the sale. ${f.hm&&f.lr>0?`Peak cash is ${fmt(f.peak)}: you front 1 of ${A.draws} rehab draws (${fmt(f.lr/Math.max(1,A.draws))}) before the lender pays it back.`:""}</p>`; }
function cashHTML(f){ return `<div class="brk"><span>Cash at closing</span><span>${fmt(f.closeCash)}</span><span>Total cash in the deal</span><span><b>${fmt(f.cash)}</b></span><span>Peak cash${f.hm&&f.lr>0?` (fronting 1 of ${A.draws} rehab draws before the lender pays it back)`:""}</span><span><b>${fmt(f.peak)}</b></span><span>Total project cost</span><span>${fmt(f.total)}</span><span>Profit margin (of ARV)</span><span>${pct(f.margin)}</span><span>Return on cash</span><span>${pct(f.roi)}</span></div>`; }
function offerHTML(h){ const d=h.maoT==null?null:h.p-h.maoT;
  return `<div class="brk"><span>Asking price</span><span>${fmt(h.p)}</span><span>Max offer for ${fmt(A.tgt)} profit${A.tgtroc>0?` and ${A.tgtroc}% return`:""}</span><span><b>${h.maoT==null?"No price works":fmt(h.maoT)}</b></span>${d==null?"":`<span>${d>0?"Price cut needed":"Ceiling is above asking (not a suggested offer)"}</span><span>${d>0?"":"+"}${fmt(Math.abs(d))} (${Math.round(Math.abs(d)/h.p*100)}%)</span>`}<span>Break-even purchase price (profit $0)</span><span>${h.beP==null?"None":fmt(h.beP)}</span><span>Break-even resale price</span><span>${h.beR==null?"—":fmt(h.beR)}</span><span>70% rule (rule of thumb)</span><span>${fmt(h.mao)}</span></div>`; }
function sensHTML(o){ const rows=[["Your numbers",{}],["ARV −5%",{arv:o.arv*0.95}],["ARV −10%",{arv:o.arv*0.9}],["ARV −15%",{arv:o.arv*0.85}],["Rehab +10%",{rehab:o.rehab*1.1}],["Rehab +20%",{rehab:o.rehab*1.2}],["Rehab +30%",{rehab:o.rehab*1.3}],["3 more months",{months:o.months+3}],["6 more months",{months:o.months+6}],["Rate +2 points",{rate:2}],["All bad: ARV −10%, rehab +20%, 3 more months",{arv:o.arv*0.9,rehab:o.rehab*1.2,months:o.months+3}]];
  const r0=A.rate; const out=rows.map(([l,m])=>{ if(m.rate) A.rate=r0+m.rate; const f=flip({...o,...m}); A.rate=r0; const c=f.profit>=A.tgt?"sg":f.profit>=0?"sa":"sr";
    return `<tr><td>${l}</td><td class="r ${c}">${f.profit<0?"−":""}${fmt(Math.abs(f.profit))}</td><td class="r">${pct(f.roi)}</td><td class="r">${fmt(f.peak)}</td></tr>`; }).join("");
  return `<table class="mini sens"><tr><th>What if</th><th class="r">Net profit</th><th class="r">Return</th><th class="r">Peak cash</th></tr>${out}</table><p class="fine"><span class="sk sg"></span>clears your ${k$(A.tgt)} target <span class="sk sa"></span>makes money, under target <span class="sk sr"></span>loses money. Loan, interest, holding and cash are recalculated for each line.</p>`; }
function scenHTML(h){ const S=h.as; if(!S.base) return ""; const row=(k,v,f)=>`<tr class="${A.arvs===k?"on":""}"><td><b>${ARVS[k]}</b>${A.arvs===k?" (in use)":""}</td><td class="r">${fmt(v)}</td><td class="r" style="color:${f.profit>=0?"var(--good)":"var(--bad)"}"><b>${k$(f.profit)}</b></td></tr>`;
  const o={price:h.p,rehab:h.rcost,months:A.months,hoa:h.hoa,mr:0};
  return `<table class="mini scen"><tr><th>ARV</th><th class="r">Resale</th><th class="r">Profit at list</th></tr>${row("cons",S.cons,flip({...o,arv:S.cons}))}${row("base",S.base,flip({...o,arv:S.base}))}${row("opt",S.opt,flip({...o,arv:S.opt}))}</table>`; }
function brkHTML(f){ return `<div class="brk"><span>ARV (resale)</span><span>${fmt(f.arv)}</span><span>− Purchase</span><span>${fmt(f.price)}</span><span>− Rehab</span><span>${fmt(f.rehab)}</span><span>− Rehab contingency (${A.cont}%, your cash)</span><span>${fmt(f.cont)}</span><span>− Buying closing (${A.bc}%)</span><span>${fmt(f.buyC)}</span>${f.hm?`<span>− Points (${A.pts}% of ${k$(f.loan)} loan)</span><span>${fmt(f.pts)}</span><span>− Lender fees</span><span>${fmt(f.fees)}</span><span>− Interest, ${f.m} mo (rehab draws average half out)</span><span>${fmt(f.interest)}</span>`:`<span>− Loan costs (all cash)</span><span>$0</span>`}<span>− Taxes, insurance, utilities, HOA</span><span>${fmt(f.hold)}</span><span>− Selling costs (${A.sc}%)</span><span>${fmt(f.sellC)}</span><span class="t">Est. net profit</span><span class="t">${fmt(f.profit)}</span></div>`; }
function rentHTML(h,full){ const rent=FMR[Math.min(4,h.bd)], tax=h.p*A.tax/100/12, ins=125, maint=rent*0.08, vac=rent*0.05, mgmt=rent*0.08, hoa=h.hoa||0;
  const noi=(rent-ins-maint-vac-mgmt-hoa)*12-h.p*A.tax/100; const cap=noi/h.p*100;
  const cash=h.p*0.25+h.p*0.03; const loan=h.p*0.75, r=7.0/100/12, pi=loan*r/(1-Math.pow(1+r,-360)); const cf=noi/12-pi; const coc=cf*12/cash*100;
  const boxes=`<div class="rent3"><button type="button" class="fx" data-x="rent" data-h="${h.id}"><span class="k">HUD rent (ref.)</span><span class="v">${k$(rent)}/mo</span></button><div class="fx" style="cursor:default"><span class="k">Cap rate</span><span class="v">${pct(cap,1)}</span></div><div class="fx ${cf>=0?"g":"r"}" style="cursor:default"><span class="k">Cash flow</span><span class="v">${fmt(cf)}/mo</span></div></div>`;
  if(!full) return boxes;
  return `<div class="brk"><span>Rent</span><span>${fmt(rent)}</span><span>− Vacancy 5%, repairs 8%, management 8%</span><span>${fmt(vac+maint+mgmt)}</span><span>− Insurance (est.)</span><span>${fmt(ins)}</span><span>− Property tax (${A.tax}%/yr)</span><span>${fmt(tax)}</span>${hoa?`<span>− HOA</span><span>${fmt(hoa)}</span>`:""}<span class="t">Net operating income</span><span class="t">${fmt(noi/12)}/mo</span><span>Cap rate (NOI ÷ price)</span><span>${pct(cap,1)}</span><span>− Mortgage, 25% down, 7.0%, 30 yr</span><span>${fmt(pi)}</span><span class="t">Cash flow</span><span class="t">${fmt(cf)}/mo</span><span>Cash-on-cash (25% down + 3% closing)</span><span>${pct(coc,1)}</span></div><p class="mut">Hold numbers use HUD Fair Market Rent as a reference, not achievable rent, and assume the home is bought at list and rented after light work. Estimates only.</p>`; }

// ---------- pop card
function select(id){ sel=sel===id?null:id; const h=sel?H$(sel):null; const pop=$("pop");
  document.querySelectorAll(".deal").forEach(d=>d.classList.toggle("on",d.dataset.id===sel));
  if(!h){ pop.hidden=true; draw(); return; }
  if(view.s<0.05){ view.s=0.05; }
  view.cx=h.x; view.cy=h.y+(Ht*0.18)/view.s;
  pop.innerHTML=`<div class="ph"><div><div class="pk" style="color:${TCOL[h.t]}">${typeName(h)}${isOff(h)?"":" · "+AREA[h.area]}</div><div class="pa">${esc(h.a)}</div><div class="pc">${esc(h.c)}, CA ${h.z}</div>${clB(h)}</div><div class="phb"><button type="button" class="psh" data-share="${h.id}" aria-label="Share this home"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg><span>Share</span></button><button class="x" aria-label="Close details">×</button></div></div>
   <div class="pp">${fmt(h.p)}</div>${scoreBtn(h)}
   ${tlStrip(h)}
   ${factsHTML(h)}
   <div class="why"><b>Why it's a deal:</b> ${esc(h.why)}</div>
   ${flipBoxes(h)}
   ${privHTML(h)}
   <div class="btns"><a class="btn z" href="${zillow(h)}" target="_blank" rel="noopener">Zillow</a><a class="btn g" href="${gmap(h)}" target="_blank" rel="noopener">Google Maps</a>
   ${isActive(h)?`<a class="btn show" href="${showSms(h)}">Request a showing</a>`:""}
   <button type="button" class="btn ghost" data-goto="${h.id}">Full analysis ↓</button><button type="button" class="btn ghost" data-calc="${h.id}">Run in calculator</button></div>`;
  pop.hidden=false; pop.classList.remove("top"); pop.scrollTop=0;
  pop.querySelector(".x").onclick=e=>{e.stopPropagation();select(null);};
  if(getComputedStyle(pop).position==="fixed"){ // phone bottom sheet: keep the home visible in the map area above it
    const wr=wrap.getBoundingClientRect(), top=Math.max(0,wr.top), vis=Math.min(wr.bottom,pop.getBoundingClientRect().top)-top;
    if(vis>80){ const ty=(top-wr.top)+vis/2; view.cx=h.x; view.cy=h.y-(ty-Ht/2)/view.s; } }
  draw(); }
document.addEventListener("click",e=>{ const g=e.target.closest("[data-goto]"); if(g){ if(isFS()) setFS(false); if(sel&&g.closest("#pop")) select(null); const d=document.querySelector(`.deal[data-id="${g.dataset.goto}"]`); if(d){ d.querySelector("details.more").open=true; d.scrollIntoView({behavior:"smooth",block:"start"}); } }
  const c=e.target.closest("[data-calc]"); if(c){ if(isFS()) setFS(false); $("xd").open&&$("xd").close(); if(sel) select(null); loadCalc(c.dataset.calc); $("sec-calc").scrollIntoView({behavior:"smooth",block:"start"}); }
  const m=e.target.closest("[data-map]"); if(m){ $("sec-map").scrollIntoView({behavior:"smooth",block:"start"}); sel=null; select(m.dataset.map); } });

// ---------- stats
function renderStats(){ const v=H.filter(h=>pass(h)&&isActive(h)), fl=v.filter(h=>h.f);
  if(!v.length){ $("sec-stats").innerHTML=""; return; }
  const med=a=>{const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2;};
  const best=fl.slice().sort((a,b)=>b.f.profit-a.f.profit)[0], top=v.slice().sort((a,b)=>(b.sc.v||0)-(a.sc.v||0))[0];
  const disc=fl.length?Math.round(med(fl.map(h=>(1-h.p/h.arv)*100))):0;
  $("sec-stats").innerHTML=`
   <button type="button" class="stat" data-x="s-psf"><span class="k">Median list $/sqft</span><span class="v">$${Math.round(med(v.map(h=>h.psf)))}<small>/sqft</small></span><span class="n">${v.length} distressed homes</span></button>
   <button type="button" class="stat" data-x="s-disc"><span class="k">Median discount to ARV</span><span class="v">${disc}%</span><span class="n">List price vs. resale value</span></button>
   <button type="button" class="stat" data-x="s-best"><span class="k">Highest est. net profit</span><span class="v">${best?k$(best.f.profit):"—"}</span><span class="n">${best?esc(best.a):""}</span></button>
   <button type="button" class="stat" data-x="s-top"><span class="k">Top Deal Score</span><span class="v">${top.sc.v}/10</span><span class="n">${esc(top.a)}</span></button>`;
  EXPL["s-psf"]=()=>openX("Median list $/sqft",`<div class="bigv">$${Math.round(med(v.map(h=>h.psf)))}/sqft</div><p>The middle asking price per sqft of the ${v.length} active homes shown. Half ask more, half ask less.</p>${rowsHTML(v.slice().sort((a,b)=>a.psf-b.psf),h=>"$"+h.psf+"/sf")}`);
  EXPL["s-disc"]=()=>openX("Median discount to ARV",`<div class="bigv">${disc}%</div><p>For each home: 1 − list price ÷ ARV. A 30% discount means the asking price is 30% below the estimated resale value. The 70% rule wants about 30% plus rehab.</p>${rowsHTML(fl.slice().sort((a,b)=>a.p/a.arv-b.p/b.arv),h=>Math.round((1-h.p/h.arv)*100)+"%")}`);
  EXPL["s-best"]=()=>openX("Highest estimated profit",`<p>Estimated profit after rehab, hard money costs, holding and selling, buying at list.</p>${rowsHTML(fl.slice().sort((a,b)=>b.f.profit-a.f.profit),h=>k$(h.f.profit))}`);
  EXPL["s-top"]=()=>openX("Deal Scores",`<p>1 to 10. Profit margin matters most, then time on market and complications. Tap a home to see it on the map.</p>${rowsHTML(v.slice().sort((a,b)=>(b.sc.v||0)-(a.sc.v||0)),h=>h.sc.v==null?"Not scored":h.sc.v+"/10")}`); }
const rowsHTML=(list,val)=>`<div style="display:flex;flex-direction:column;gap:4px">${list.map(h=>`<button type="button" class="btn ghost" style="justify-content:space-between" data-map="${h.id}" onclick="document.getElementById('xd').close()"><span>${esc(h.a)}, ${esc(h.c)}</span><b>${val(h)}</b></button>`).join("")}</div>`;

// ---------- deal list
const cmpSet=new Set();
function renderList(){ const v=H.filter(pass); const nA=v.filter(h=>!isOff(h)).length; const dt=$("dealsT"); if(dt) dt.textContent=`All ${nA} ${nA===1?"property":"properties"}: full deal analysis`; v.sort(SORTS[G.sort]||SORTS.score);
  $("dlist").innerHTML=v.map(h=>`<article class="deal${h.id===sel?" on":""}" data-id="${h.id}" style="--tc:${TCOL[h.t]}">
   <div class="dh"><div><div class="dt">${typeName(h)} · ${AREA[h.area]}</div><button type="button" class="da" data-map="${h.id}">${esc(h.a)}</button>${clB(h)}<div class="dc">${esc(h.c)} · ${h.bd} bd · ${h.ba} ba · ${h.sf.toLocaleString()} sqft · $${h.psf}/sf</div></div><div class="dp">${fmt(h.p)}${h.op>h.p?`<small>cut ${k$(h.op-h.p)}</small>`:""}</div></div>
   ${scoreBtn(h)}
   ${tlStrip(h)}
   ${flipBoxes(h)}
   <details class="more"><summary>Full analysis, price history, comps and condition</summary>
     <div style="display:flex;flex-direction:column;gap:9px;padding-top:4px">
     <p style="margin:0;font-size:.86rem"><b>Description:</b> ${esc(h.desc)}</p>
     <p style="margin:0;font-size:.86rem"><b>Condition:</b> ${esc(h.cond)}</p>
     <div class="why"><b>Why it's a deal:</b> ${esc(h.why)}</div>
     <div><b style="font-size:.86rem">Price history and timeline</b>${tlHTML(h)}</div>
     ${factsHTML(h)}
     ${h.f?`<div><b style="font-size:.86rem">Flip with hard money</b>${brkHTML(h.f)}</div>
     ${cashHTML(h.f)}
     <div><b style="font-size:.86rem">Offer math</b>${offerHTML(h)}</div>
     <div><b style="font-size:.86rem">ARV scenarios</b> ${confChip(h)}${scenHTML(h)}</div>
     <details class="sensd"><summary>What if? Stress test this deal</summary>${sensHTML({price:h.p,rehab:h.rcost,arv:h.arv,months:A.months,hoa:h.hoa,mr:0})}</details>
     <div><b style="font-size:.86rem">ARV comps</b> <span class="fine">(all are weighted into the base ARV; bold = top 3, the optimistic case)</span>${compsTable(h)}</div>`:""}
     <div><b style="font-size:.86rem">If you hold it as a rental</b> <span class="fine">(uses HUD reference rent, not a verified market rent)</span>${rentHTML(h,false)}</div>
     ${privHTML(h)}
     <div><b style="font-size:.86rem">Risks to check</b><ul class="risks">${(h.risks||[]).map(r=>`<li>${esc(r)}</li>`).join("")}<li>Flood zone, permits and septic or sewer on every home.</li></ul></div>
     </div></details>
   <div class="btns"><a class="btn z" href="${zillow(h)}" target="_blank" rel="noopener">Zillow</a><a class="btn g" href="${gmap(h)}" target="_blank" rel="noopener">Google Maps</a>
   ${isActive(h)?`<a class="btn show" href="${showSms(h)}">Request a showing</a><a class="btn disc" href="${discSms(h)}">Discuss this deal with Eric</a>`:""}</div>
   <div class="tools"><button type="button" class="btn ghost ${FAV.has(h.id)?"on":""}" data-fav="${h.id}" aria-pressed="${FAV.has(h.id)}">${FAV.has(h.id)?"★ Saved":"☆ Save"}</button><button type="button" class="btn ghost" data-share="${h.id}">Share</button><button type="button" class="btn ghost" data-print="${h.id}">Print / PDF</button></div>
   <div class="row2" style="justify-content:space-between;align-items:center"><label class="cmpck"><input type="checkbox" data-cmp="${h.id}" ${cmpSet.has(h.id)?"checked":""}>Compare</label><button type="button" class="btn ghost" data-calc="${h.id}">Run in calculator</button></div>
   </article>`).join("")||'<p class="fine">No homes match these filters. Tap Reset all to show everything.</p>';
  $("dlist").querySelectorAll("[data-cmp]").forEach(c=>c.addEventListener("change",()=>{ if(c.checked){ if(cmpSet.size>=3){ c.checked=false; toast("Compare up to 3 homes at a time. Uncheck one first."); return; } cmpSet.add(c.dataset.cmp);} else cmpSet.delete(c.dataset.cmp); cmpBar(); })); }
function cmpBar(){ const b=$("cmpbar"); b.hidden=cmpSet.size<2; b.textContent=`Compare ${cmpSet.size} homes`; }
$("cmpbar").onclick=()=>{ const L=[...cmpSet].map(H$);
  const rows=[["§","Investment"],["Asking price",h=>h.p,fmt,"min"],["Max offer / ceiling (your target)",h=>h.maoT,fmt],["Price cut needed",h=>h.f?(h.maoT==null?null:Math.max(0,h.p-h.maoT)):null,fmt,"min"],["Est. net profit",h=>h.f?h.f.profit:null,fmt,"max"],["Profit at low ARV (downside)",h=>h.fC?h.fC.profit:null,fmt,"max"],["Worst case (ARV −10%, rehab +20%, +3 mo)",h=>h.f?(()=>flip({price:h.p,rehab:h.rcost*1.2,arv:h.arv*0.9,months:A.months+3,hoa:h.hoa,mr:0}).profit)():null,fmt,"max"],["Return on cash",h=>h.f?h.f.roi:null,v=>pct(v),"max"],["Cash needed",h=>h.f?h.f.cash:null,fmt,"min"],["Peak cash",h=>h.f?h.f.peak:null,fmt,"min"],["ARV (in use)",h=>h.arv,fmt],["ARV range",h=>h.f?`${k$(h.as.cons)}–${k$(h.as.opt)}`:null],["ARV confidence",h=>h.as.conf],["Rehab (level)",h=>h.f?`${k$(h.rcost)} (${RL[h.rehab]})`:null],["Deal Score",h=>h.sc.v,v=>v+"/10","max"],["Negotiation room",h=>h.sc.neg],["Key risk",h=>(h.risks||[])[0]||null],
   ["§","Spreads"],["Gross spread (ARV − price)",h=>h.f?h.f.gross:null,fmt,"max"],["Spread after rehab",h=>h.f?h.f.spread:null,fmt,"max"],["70% rule (rule of thumb)",h=>h.mao,fmt],["Break-even resale",h=>h.beR,fmt,"min"],
   ["§","Property"],["Type",h=>typeName(h)],["Area",h=>AREA[h.area]],["Beds / baths",h=>`${h.bd} / ${h.ba}`],["Sqft",h=>h.sf,v=>v.toLocaleString()],["List $/sqft",h=>h.psf,v=>"$"+v,"min"],["Lot",h=>h.lot,v=>v>=43560?(v/43560).toFixed(2)+" ac":v.toLocaleString()+" sf"],["Year built",h=>h.yr,v=>v],["Pool",h=>h.pool],["Garage",h=>h.gar],["Days on market",h=>h.dom,v=>v],["HOA",h=>h.hoa,v=>v?fmt(v)+"/mo":"None","min"],["Condition",h=>CLN[h.cl]+". "+h.cond],["Rent (HUD reference)",h=>FMR[Math.min(4,h.bd)],v=>fmt(v)+"/mo"]];
  $("cmpdt").textContent=`Compare ${L.length} homes`;
  $("cmpdb").innerHTML=`<table class="cmpt"><thead><tr><th></th>${L.map(h=>`<th>${esc(h.a)}<br><span class="fine">${esc(h.c)}</span></th>`).join("")}</tr></thead><tbody>${rows.map(([l,g,f,b])=>{ if(l==="§") return `<tr class="sec"><td colspan="${L.length+1}">${g}</td></tr>`; const vals=L.map(g); const nums=vals.filter(v=>typeof v==="number"); const bv=b&&nums.length>1?(b==="max"?Math.max(...nums):Math.min(...nums)):null;
     return `<tr><td>${l}</td>${vals.map(v=>`<td class="${v!=null&&v===bv?"best":""}">${v==null||v===""?'<span class="fine">Blank</span>':esc(f?f(v):v)}${v!=null&&v===bv?" ★":""}</td>`).join("")}</tr>`; }).join("")}</tbody></table><p class="fine">★ marks the better value only where better is clear: lower price, cost and cash, higher profit and return. Lot size, year built and days on market aren't starred because bigger or newer isn't always better for a flip. Flip numbers use the calculator's settings. Blank means not verified.</p>`;
  $("cmpd").showModal(); };

document.addEventListener("click",e=>{
  const fv=e.target.closest("[data-fav]"); if(fv){ const id=fv.dataset.fav; FAV.has(id)?FAV.delete(id):FAV.add(id); saveFav(); toast(FAV.has(id)?"Saved on this device. Use More filters › Saved only to see them.":"Removed from saved."); refresh(); return; }
  const sh=e.target.closest("[data-share]"); if(sh){ const h=H$(sh.dataset.share), url=location.href.split("#")[0]+"#h="+h.id, t=`Check out this fixer: ${h.a}, ${h.c}, ${fmt(h.p)} on Eric's Fixer & Flip map`;
    if(navigator.share) navigator.share({title:t,text:t,url}).catch(()=>{}); else if(navigator.clipboard) navigator.clipboard.writeText(url).then(()=>toast("Link copied")).catch(()=>toast(url)); else toast(url); return; }
  const pr=e.target.closest("[data-print]"); if(pr){ printReport(H$(pr.dataset.print)); return; } });
function printReport(h){ let b=$("printbox"); if(!b){ b=document.createElement("div"); b.id="printbox"; document.body.appendChild(b); }
  const f=h.f; b.innerHTML=`<div class="pr-hd"><div><div class="pr-k">Fixer &amp; Flip deal analysis</div><h1>${esc(h.a)}</h1><div>${esc(h.c)}, CA ${esc(h.z)} · ${typeName(h)} · ${h.bd} bd · ${h.ba} ba · ${h.sf.toLocaleString()} sqft</div></div><div class="pr-p">${fmt(h.p)}<small>Deal Score ${h.sc.v==null?"not scored":h.sc.v+"/10"}</small></div></div>
  <p><b>Description:</b> ${esc(h.desc)}</p><p><b>Condition:</b> ${esc(h.cond)}</p>
  ${factsHTML(h)}
  ${f?`<h2>Flip math (${f.hm?"hard money":"all cash"}, ${A.months} months)</h2>${brkHTML(f)}${cashHTML(f)}<h2>Offer math</h2>${offerHTML(h)}<h2>ARV scenarios · ${h.as.conf} confidence</h2>${scenHTML(h)}<h2>Stress test</h2>${sensHTML({price:h.p,rehab:h.rcost,arv:h.arv,months:A.months,hoa:h.hoa,mr:0})}<h2>Nearby sales used for ARV</h2>${compsTable(h)}`:"<p>No flip numbers: not enough verified nearby sales.</p>"}
  <h2>Price history</h2>${tlHTML(h)}
  <h2>Assumptions</h2><p class="fine">${f&&f.hm?`${A.rate}% interest, ${A.pts} points, ${A.ltc}% of purchase and ${A.rfin}% of rehab financed, loan capped at ${A.arvcap}% of ARV, ${fmt(A.fees)} lender fees, ${A.draws} rehab draws. `:"All cash. "}Rehab ${fmt(h.rcost)} plus ${A.cont}% contingency. Buying costs ${A.bc}%, selling costs ${A.sc}%, property tax ${A.tax}%/yr, insurance and utilities ${fmt(A.util)}/mo. ${ARVS[A.arvs]} ARV. Target profit ${fmt(A.tgt)}.</p>
  <div class="pr-ft"><b>Eric Cuahuizo</b> · The Obsidian Group · Brokered by eXp Realty · CA DRE #02439244 · 760-766-3369<br>Data as of ${window.ASOF}. Based on public listing pages and records. Estimates are not guarantees. Verify independently. Blank means not verified.</div>`;
  document.body.classList.add("printing"); const done=()=>{ document.body.classList.remove("printing"); window.removeEventListener("afterprint",done); };
  window.addEventListener("afterprint",done); try{ window.print(); }catch(e){ done(); toast("Printing isn't available here. Open the map in Safari or Chrome to print."); } setTimeout(()=>{ if(!matchMedia("print").matches) done(); },1500); }
// ---------- chart: list $/sf vs ARV $/sf
const medS=a=>{const b=a.slice().sort((x,y)=>x-y),m=b.length>>1;return b.length%2?b[m]:(b[m-1]+b[m])/2;};
function renderChart(){ const v=H.filter(h=>pass(h)&&h.f&&!isOff(h)).map(h=>({h,ps:h.arvpsf-h.psf,tot:h.arv-h.p})).sort((a,b)=>b.ps-a.ps);
  const box=$("spread"); if(!v.length){ box.innerHTML=`<p class="fine">No homes with ARV in this filter.</p>`; $("spTop").innerHTML=""; return; }
  const mx=Math.ceil(Math.max(...v.map(o=>Math.max(o.h.psf,o.h.arvpsf)))/100)*100, P=x=>(x/mx*100).toFixed(2)+"%";
  const b=v[0], neg=v.filter(o=>o.ps<=0).length;
  $("spTop").innerHTML=`<button type="button" class="spstat" data-x="sp-row" data-h="${b.h.id}"><span class="k">Biggest gross spread</span><b>+$${b.ps}/sf</b><span>${esc(b.h.a)} · ${k$(b.tot)} total</span></button>
   <div class="spstat"><span class="k">Median gross spread</span><b>${(()=>{const m=medS(v.map(o=>o.ps));return (m>=0?"+$":"−$")+Math.abs(Math.round(m))+"/sf";})()}</b><span>${v.length} homes${neg?` · ${neg} with no spread at list`:""}</span></div>`;
  let ticks=""; for(let t=0;t<=mx;t+=100) ticks+=`<span style="left:${P(t)}">$${t}</span>`;
  box.innerHTML=`<div class="spaxis">${ticks}</div>`+v.map(({h,ps,tot})=>{ const lo=Math.min(h.psf,h.arvpsf), hi=Math.max(h.psf,h.arvpsf), ok=ps>0;
    return `<button type="button" class="sprow${h.id===sel?" on":""}" data-x="sp-row" data-h="${h.id}" aria-label="${esc(h.a)}: list $${h.psf} per sqft, resale $${h.arvpsf} per sqft">
      <span class="spt"><b>${esc(h.a)}</b><span class="${ok?"spv":"spv neg"}">${ok?`+$${ps}/sf · ${k$(tot)} gross spread`:"No spread at list price"}</span></span>
      <span class="sptrk"><span class="spbar ${ok?"":"neg"}" style="left:${P(lo)};width:calc(${P(hi)} - ${P(lo)})"></span><span class="spd l" style="left:${P(h.psf)}"></span><span class="spd a" style="left:${P(h.arvpsf)}"></span></span></button>`; }).join("");
}
EXPL["sp-why"]=()=>openX("Why the spread matters",`${DEFS}<p><b>The gross spread is the gap between what a home asks and what fixed-up homes nearby sold for.</b> It's the only money available to pay for everything a flip costs:</p>
 <ul class="risks" style="font-size:.9rem;gap:4px"><li><b>Rehab</b>, usually $30 to $85 per sqft here depending on how much work it needs.</li><li><b>Hard money</b>: points, interest and lender fees, often 5% to 8% of the loan over a 6-month flip.</li><li><b>Buying and selling</b>: about 1.5% to buy and 7% to sell (commissions, escrow, title, transfer tax).</li><li><b>Your profit.</b></li></ul>
 <p><b>Quick check:</b> spread per sqft − rehab per sqft = what's left for costs and profit. Example: a $100/sf spread on 1,500 sqft is $150,000 to work with. A medium rehab at $55/sf uses $82,500, and loan, buying and selling costs often take another $50,000 to $60,000, which leaves little profit.</p>
 <p><b>Why contractors should care:</b> a big spread leaves room for a full rehab and still a profit. Doing the work yourself turns part of the rehab budget into your margin. A small spread means the deal only works at a lower offer.</p>
 <p><b>No spread at list price</b> (red) means the asking $/sqft is at or above recent resale $/sqft. It only pencils if you negotiate the price down.</p>
 <p class="fine">Resale $/sqft uses the ARV in use (base: weighted average of the nearby sales). The calculator can switch to the conservative ARV. Tap any row to see its numbers.</p>`);
EXPL["sp-row"]=h=>{ if(!h) return; const ps=h.arvpsf-h.psf, tot=h.arv-h.p, rc=h.rcost||0, left=tot-rc;
  openX(h.a,`<div class="bigv" style="color:${ps>0?"var(--good)":"var(--bad)"}">${ps>0?`+$${ps}/sqft`:"No spread at list price"}</div>
  <div class="brk"><span>Asking</span><span>$${h.psf}/sf · ${fmt(h.p)}</span><span>Resale value (ARV)</span><span>$${h.arvpsf}/sf · ${fmt(h.arv)}</span><span><b>Gross spread</b></span><span><b>${ps>=0?"+":"−"}$${Math.abs(ps)}/sf · ${fmt(tot)}</b></span>
  <span>− Rehab estimate</span><span>${fmt(rc)}</span><span>Spread after rehab (left for contingency, loan, closing, selling and profit)</span><span><b>${fmt(left)}</b></span>
  <span>Est. net profit</span><span style="color:${h.f.profit>=0?"var(--good)":"var(--bad)"}"><b>${fmt(h.f.profit)}</b></span></div>
  <p class="fine">${esc(h.sf.toLocaleString())} sqft. Gross spread is resale value minus list price. Profit buys at list with the calculator's loan terms.</p>
  <div class="btns"><button type="button" class="btn g" id="spmap">Show on map</button><button type="button" class="btn g" data-x="sp-why">Why this matters</button></div>`);
  const m=$("spmap"); if(m) m.onclick=()=>{ $("xd").close(); $("sec-map").scrollIntoView({behavior:"smooth",block:"start"}); sel=null; select(h.id); }; };

// ---------- calculator explanations (tap the i)
let CS=null;
const CIX={
 home:["Home","Pick any home on the map to load its list price, rehab estimate and ARV. Then change any number.",c=>`Loaded now: ${calcH?esc(calcH.a):"your own numbers"}.`],
 price:["Purchase price","What you pay for the home. Start at list, then try your offer. Every result below updates.",c=>`At ${fmt(c.o.price)} you'd net ${fmt(c.f.profit)}. Try ${fmt(Math.round(c.o.price*0.95/1000)*1000)} (5% less) and watch profit go up.`],
 rehab:["Rehab budget","Your cost to fix the home: materials, labor and permits. We start from the home's rehab level × sqft.",c=>`${fmt(c.o.rehab)} here. If your contractor bid comes in at ${fmt(c.o.rehab*1.2)} (20% more), profit drops by about ${fmt(c.o.rehab*0.2*(1+A.cont/100))}.`],
 arvs:["ARV to use","Which resale value to run: Conservative (lower), Base (weighted average of nearby sales) or Optimistic (top 3 sales).",c=>"Use Conservative to stress test. If a deal still works there, it has a cushion."],
 arv:["Resale value (ARV)","After-repair value: what the home should sell for once it's fixed, based on nearby sales.",c=>`At ${fmt(c.o.arv)}, selling costs are ${fmt(c.f.sellC)} (${A.sc}%). Every $10,000 lower ARV takes about ${fmt(10000*(1-A.sc/100))} off profit.`],
 cont:["Rehab contingency","Extra cash set aside for surprises behind walls: plumbing, electrical, termite. Paid by you, not the lender.",c=>`${A.cont}% of ${fmt(c.o.rehab)} = ${fmt(c.f.cont)}.`],
 months:["Months to finish and sell","From closing until the flip sells and closes. Interest and holding costs run every month.",c=>`${c.o.months} months costs ${fmt(c.f.interest+c.f.hold)} in interest and holding, about ${fmt((c.f.interest+c.f.hold)/c.o.months)} a month.`],
 fin:["How you pay","Hard money loan: you put a little down and pay points and interest. All cash: no loan costs, but much more cash in the deal.",c=>`With ${c.f.hm?"hard money":"all cash"}, cash in the deal is ${fmt(c.f.cash)}.`],
 rate:["Interest rate","Yearly interest on the hard money loan, paid monthly (interest only).",c=>`${A.rate}% on ${fmt(c.f.loan)} for ${c.o.months} months ≈ ${fmt(c.f.interest)} (rehab money is drawn over time, so it counts about half).`],
 pts:["Points","An upfront lender fee. 1 point = 1% of the loan, paid at closing.",c=>`${A.pts} points on ${fmt(c.f.loan)} = ${fmt(c.f.pts)}.`],
 ltc:["Loan-to-cost on purchase","The share of the purchase price the lender covers. You pay the rest as a down payment.",c=>`${A.ltc}% of ${fmt(c.o.price)} = ${fmt(c.f.lp)} loan, so ${fmt(c.f.down)} down.`],
 rfin:["Rehab financed","The share of the rehab budget the lender pays, released in draws as work gets done.",c=>`${A.rfin}% of ${fmt(c.o.rehab)} = ${fmt(c.f.lr)} from the lender.`],
 arvcap:["Max loan, % of ARV","Lenders also cap the total loan at a share of the resale value, whichever is lower.",c=>`Cap: ${A.arvcap}% of ${fmt(c.o.arv)} = ${fmt(c.f.cap)}. ${c.f.capped?"This deal hits the cap, so you bring more cash.":"This deal is under the cap."}`],
 fees:["Lender fees","Flat fees for underwriting, processing and the appraisal or valuation.",c=>`${fmt(A.fees)} added to your costs and cash.`],
 draws:["Rehab draws","The lender pays rehab in chunks after inspections. Usually you pay the contractor first and get paid back, so you front one draw.",c=>`${fmt(c.f.lr)} ÷ ${A.draws} draws ≈ ${fmt(c.f.lr/Math.max(1,A.draws))} you may need to front. That's why peak cash is higher.`],
 tax:["Property tax","California is about 1.1% of the price per year, paid while you own it.",c=>`${A.tax}% × ${fmt(c.o.price)} ÷ 12 ≈ ${fmt(c.o.price*A.tax/100/12)} a month.`],
 util:["Insurance + utilities","Vacant-home or builder's risk insurance, plus power, water and gas during the rehab.",c=>`${fmt(A.util)} × ${c.o.months} months = ${fmt(A.util*c.o.months)}.`],
 hoa:["HOA","Monthly homeowners association dues, if any.",c=>`${fmt(c.o.hoa)} a month × ${c.o.months} months = ${fmt(c.o.hoa*c.o.months)}.`],
 mr:["Mello-Roos","A yearly special tax in some newer areas. Most fixers here have none.",c=>`${fmt(c.o.mr)} a year.`],
 bc:["Buying closing costs","Escrow, title and lender closing costs when you buy.",c=>`${A.bc}% of ${fmt(c.o.price)} = ${fmt(c.f.buyC)}.`],
 sc:["Selling costs","Agent commissions, escrow, title and transfer tax when you sell the finished flip.",c=>`${A.sc}% of ${fmt(c.o.arv)} = ${fmt(c.f.sellC)}.`],
 tgt:["Target profit","The least profit you'd accept. It sets the max offer on every home.",c=>`Target ${fmt(A.tgt)}: the max offer on this home is ${c.mao==null?"none (no price works)":fmt(c.mao)}.`],
 tgtroc:["Target return on cash","Optional. The least return on the cash you put in. Leave at 0 to ignore it.",c=>A.tgtroc>0?`Max offer must also return ${A.tgtroc}% on cash.`:"Off right now."],
 "r-profit":["Est. net profit","Resale value minus every cost: purchase, rehab, contingency, loan costs, holding, buying and selling.",c=>`${fmt(c.o.arv)} − ${fmt(c.f.total)} total cost = ${fmt(c.f.profit)}.`],
 "r-cash":["Cash you need","All the cash you put in over the whole project: down payment, closing, points and fees, contingency, interest and holding.",c=>`${fmt(c.f.cash)} total. How it adds up:${cashItems(c.f)}`],
 "r-roi":["Return on cash","Profit ÷ cash you put in. Shows how hard your money works.",c=>`${fmt(c.f.profit)} ÷ ${fmt(c.f.cash)} = ${pct(c.f.roi)}.`],
 "r-ann":["Annualized","Return on cash × 12 ÷ months, a simple way to compare deals of different lengths. Not a promised yearly return.",c=>`${pct(c.f.roi)} × 12 ÷ ${c.o.months} = ${pct(c.f.ann)}.`],
 "r-peak":["Peak cash","The most cash you'll have in at one time, including a rehab draw you pay before the lender pays you back.",c=>`${fmt(c.f.cash)} + one draw ${c.f.hm?fmt(c.f.peak-c.f.cash):"$0"} = ${fmt(c.f.peak)}. Have at least this much ready.`],
 "r-mao":["Max offer for your target","The highest price that still clears your target profit, with loan costs recalculated at each price.",c=>c.mao==null?`No price clears ${fmt(A.tgt)} with these numbers.`:`Pay up to ${fmt(c.mao)} and still make ${fmt(A.tgt)}. ${c.mao<c.o.price?`That's ${fmt(c.o.price-c.mao)} below your current price.`:`That's above your current price: a ceiling for underwriting, not a suggested offer.`}`],
 "r-bep":["Break-even purchase","The price where profit hits $0. Paying more than this loses money.",c=>c.bep==null?"No price breaks even.":`${fmt(c.bep)}.`],
 "r-ber":["Break-even resale","The lowest the finished flip can sell for without losing money, at your price.",c=>c.ber==null?"—":`${fmt(c.ber)}, which is ${fmt(c.o.arv-c.ber)} (${Math.round((c.o.arv-c.ber)/c.o.arv*100)}%) under your ARV. That's your cushion.`]};
Object.entries(CIX).forEach(([k,[t,d,ex]])=>{ EXPL["ci-"+k]=()=>{ if(!CS) runCalc(); openX(t,`<p>${d}</p><div class="why"><b>Example with your numbers:</b> ${ex(CS)}</div><p class="fine">Change any number in the calculator and every home on the map updates.</p>`); }; });
EXPL.offer=h=>openX("Try your own offer",`<p>Type any price, or tap List, −5%, −10% or Max offer. Profit, return and cash update instantly for <b>${esc(h.a)}</b>, using the calculator's loan terms and the ${ARVS[A.arvs].toLowerCase()} ARV.</p><div class="why"><b>Example:</b> at list (${fmt(h.p)}) you'd net ${fmt(h.f.profit)}. At ${fmt(Math.round(h.p*0.9/500)*500)} (10% less) you'd net ${fmt(offerCalc(h,Math.round(h.p*0.9/500)*500).profit)}.</div><p class="mut">Tap "Text Eric this offer" to send him the price you're thinking about. Nothing is submitted until you talk.</p>`);
// ---------- calculator
const CI={price:"h-price",rehab:"h-rehab",arv:"h-arv",cont:"h-cont",draws:"h-draws",tgt:"h-tgt",tgtroc:"h-tgtroc",months:"h-months",rate:"h-rate",pts:"h-pts",ltc:"h-ltc",rfin:"h-rfin",arvcap:"h-arvcap",fees:"h-fees",tax:"h-tax",util:"h-util",hoa:"h-hoa",mr:"h-mr",bc:"h-bc",sc:"h-sc"};
const money=n=>"$"+Math.round(n).toLocaleString("en-US");
const setV=(k,v)=>{const e=$(CI[k]); e.value=e.hasAttribute("data-money")?money(v):v;};
let calcH=null;
const AK=["months","rate","pts","ltc","rfin","arvcap","fees","tax","util","bc","sc","cont","draws","tgt","tgtroc"];
const LIM={months:[1,24],rate:[0,30],pts:[0,10],ltc:[0,100],rfin:[0,100],arvcap:[0,100],fees:[0,1e5],tax:[0,5],util:[0,1e4],bc:[0,10],sc:[0,15],cont:[0,50],draws:[1,12],tgt:[0,1e7],tgtroc:[0,500],price:[0,1e8],rehab:[0,1e7],arv:[0,1e8],hoa:[0,1e4],mr:[0,1e5]};
function fillAssume(){ AK.forEach(k=>setV(k,A[k])); $("h-fin").value=A.fin; $("h-arvs").value=A.arvs; }
function loadCalc(id){ const h=H$(id)||H.filter(x=>x.f).sort((a,b)=>b.sc.v-a.sc.v)[0]; calcH=h; $("h-home").value=h.id;
  setV("price",h.p); setV("rehab",h.rcost||0); setV("arv",(h.as&&h.as[A.arvs])||h.arv||h.p); setV("hoa",h.hoa||0); setV("mr",0); runCalc(); }
$("h-home").innerHTML=H.filter(h=>h.f).map(h=>`<option value="${h.id}">${esc(h.a)}, ${esc(h.c)} (${k$(h.p)})</option>`).join("");
$("h-home").addEventListener("change",e=>loadCalc(e.target.value));
function runCalc(){ const g=k=>{ let v=num($(CI[k]).value); if(!isFinite(v)) v=k in DEF?DEF[k]:0; const L=LIM[k]; return L?Math.min(L[1],Math.max(L[0],v)):v; };
  AK.forEach(k=>A[k]=g(k)); A.fin=$("h-fin").value; A.arvs=$("h-arvs").value; save();
  const o={price:g("price"),rehab:g("rehab"),arv:g("arv"),months:g("months"),hoa:g("hoa"),mr:g("mr")}, f=flip(o);
  const mao=maoOf(o), bep=bePrice(o), ber=beResale(o); CS={o,f,mao,bep,ber};
  $("r-peak").textContent=fmt(f.peak); $("r-mao").textContent=mao==null?"No price works":fmt(mao); $("r-bep").textContent=bep==null?"None":fmt(bep); $("r-ber").textContent=ber==null?"—":fmt(ber);
  $("r-sens").innerHTML=sensHTML(o);
  $("r-profit").textContent=fmt(f.profit); $("r-profit").style.color=f.profit>=0?"var(--good)":"var(--bad)";
  $("r-cash").textContent=fmt(f.cash); $("r-roi").textContent=pct(f.roi); $("r-ann").textContent=pct(f.ann);
  $("r-brk").innerHTML=brkHTML(f)+`<span style="grid-column:1/-1;font-weight:800;margin-top:8px">Loan and cash</span><span>Loan on purchase</span><span>${fmt(f.lp)}</span><span>Loan for rehab (paid in draws)</span><span>${fmt(f.lr)}</span><span>Total loan${f.capped?` (capped at ${A.arvcap}% of ARV)`:""}</span><span>${fmt(f.loan)}</span><span>Down payment</span><span>${fmt(f.down)}</span><span>Rehab you pay yourself</span><span>${fmt(f.rehabCash)}</span><span>Points + fees + buying closing</span><span>${fmt(f.pts+f.fees+f.buyC)}</span><span>Rehab contingency (${A.cont}%)</span><span>${fmt(f.cont)}</span><span>Interest + holding (paid monthly)</span><span>${fmt(f.interest+f.hold)}</span><span>Cash at closing</span><span>${fmt(f.closeCash)}</span><span class="t">Total cash you need</span><span class="t">${fmt(f.cash)}</span><span>Peak cash${f.hm&&f.lr>0?` (fronting 1 of ${A.draws} draws)`:""}</span><span><b>${fmt(f.peak)}</b></span><span>Total project cost</span><span>${fmt(f.total)}</span><span>Profit margin (of ARV)</span><span>${pct(f.margin)}</span>`;
  $("calcFor").textContent=calcH?`Loaded with ${calcH.a}, ${calcH.c}. Change any number.`:"Type your own numbers.";
  $("calcFine").innerHTML=`${(()=>{const d=AK.filter(k=>A[k]!==DEF[k]); return d.length?`<b>Using your saved settings on this device</b> (${d.slice(0,3).map(k=>`${({months:"months",rate:"rate",pts:"points",ltc:"loan-to-cost",rfin:"rehab financed",arvcap:"ARV cap",fees:"lender fees",tax:"tax",util:"utilities",bc:"buy costs",sc:"sell costs",cont:"contingency",draws:"draws",tgt:"target profit",tgtroc:"target return"})[k]}: ${A[k]}, default ${DEF[k]}`).join("; ")}${d.length>3?"; …":""}). Tap Reset assumptions to go back to the defaults. `:"";})()}Estimate only, not a loan offer. Default loan terms are typical published California fix-and-flip terms (about 10% to 11% interest, 1 to 2 points, up to 90% of purchase and 100% of rehab, checked ${window.ASOF}). Lenders also cap the loan at a share of ARV. Interest is interest-only; rehab draws are assumed to be half drawn on average. Most lenders pay draws back after inspection, so peak cash adds one draw you front. The contingency is your cash, not financed. Annualized is a simple × 12 ÷ months figure, not a promised yearly return. Selling costs cover commissions, escrow, title and transfer tax. Ask your lender for real terms.`;
  recalcAll(); renderList(); renderChart(); renderStats(); drawTags(); }
Object.values(CI).forEach(id=>{ const e=$(id); e.addEventListener("input",()=>{ if(e.hasAttribute("data-money")){ const d=e.value.replace(/\D/g,"").slice(0,9); const f=d?money(+d):""; if(f!==e.value){ e.value=f; try{e.setSelectionRange(f.length,f.length);}catch(_){}} } clearTimeout(e._t); e._t=setTimeout(runCalc,180); }); });
$("h-fin").addEventListener("change",runCalc);
$("h-arvs").addEventListener("change",()=>{ A.arvs=$("h-arvs").value; if(calcH&&calcH.as&&calcH.as[A.arvs]) setV("arv",calcH.as[A.arvs]); runCalc(); });
$("h-reset").onclick=()=>{ AK.concat(["fin","arvs"]).forEach(k=>A[k]=DEF[k]); fillAssume(); if(calcH&&calcH.as&&calcH.as.base) setV("arv",calcH.as.base); runCalc(); };
$("m-l").textContent=`$${A.rl}`; $("m-m").textContent=`$${A.rm}`; $("m-h").textContent=`$${A.rh}`;

// ---------- text Eric + more + quick nav
const HI="Hi Eric, I saw your Fixer & Flip map. ";
const OPTS=[["Send you my buying criteria",HI+"My buy box: areas ___, max price ___, rehab level (light / medium / heavy) ___, cash or hard money ___, target profit ___. Please send me deals that fit."],["Get a custom analysis on a home",HI+"Can you run a custom analysis on this address: "],["Set up showings",HI+"I'd like to see a few of these homes. When works for you?"],["Help me make an offer",HI+"I want to talk about making an offer on one of these."],["Send me new deals",HI+"Can you send me new distressed listings like these as they come up?"],["Hard money lender referral",HI+"Can you connect me with a hard money lender for a flip?"],["Something else",HI+"I have a question: "]];
$("txl").innerHTML=OPTS.map(o=>`<a href="${sms(o[1])}"><b>${o[0]}</b>${esc(o[1])}</a>`).join("")+`<p class="fine">Opens your text app with the message ready. Prefer to talk? <a href="tel:${PH}">Call 760-766-3369</a>.</p>`;
document.querySelectorAll("[data-txt]").forEach(a=>a.addEventListener("click",e=>{ e.preventDefault();
  if(a.dataset.txt==="hm"&&calcH){ location.href=sms(`${HI}I ran ${fullAddr(calcH)} in the calculator at ${$("h-price").value}. Can we talk about it?`); return; }
  $("txd").showModal(); }));
document.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>$(b.dataset.go).scrollIntoView({behavior:"smooth",block:"start"})));
const MORE=[["sec-stats","Summary","Tap any stat"],["sec-chart","Spread chart","List vs. resale, and why it matters"],["sec-method","How the numbers work","ARV, rehab, score"],["sec-contact","Contact Eric","Call or card"]];
$("morg").innerHTML=MORE.map(m=>`<button type="button" data-mg="${m[0]}">${m[1]}<small>${m[2]}</small></button>`).join("");
$("morg").addEventListener("click",e=>{ const b=e.target.closest("[data-mg]"); if(!b) return; $("mored").close(); $(b.dataset.mg).scrollIntoView({behavior:"smooth",block:"start"}); });
$("qmore").onclick=()=>$("mored").showModal();

// ---------- start
wireAdv();
document.querySelectorAll("[data-mm]").forEach(b=>b.addEventListener("click",()=>{ MM=b.dataset.mm; document.querySelectorAll("[data-mm]").forEach(x=>x.setAttribute("aria-pressed",String(x===b))); drawTags(); }));
fillAssume(); resize(); fitTo(H); refresh(); loadCalc(null);
const openHash=()=>{ const hm=/^#h=([\w-]+)/.exec(location.hash); if(hm&&H$(hm[1])) setTimeout(()=>{ $("sec-map").scrollIntoView({block:"start"}); select(hm[1]); },300); };
if(document.body.classList.contains("gated")) addEventListener("ff-open",openHash,{once:true}); else openHash();
})();
