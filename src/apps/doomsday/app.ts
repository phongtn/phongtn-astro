// @ts-nocheck — ported as-is from the original single-file app; the new
// timeline player (player.ts) is the typed part.
import { db } from "./db";
import { closePlayer, openPlayer } from "./player";
import { eraCrop } from "./eras";
import { MOMENTS } from "./chronicle";
import { closeTrailer, openTrailer, TRAILERS } from "./trailers";
const storyYear=Object.fromEntries(MOMENTS.map(m=>[m.id,m.t??2027]));

const imgSrc = (name) => "/doomsday/img/" + name.replace(/\.jpg$/, "") + ".webp";
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],page=$('#page'),veil=$('#veil'),aside=$('aside'),keys=Object.keys,values=Object.values,byId=l=>Object.fromEntries(l.map(o=>[o.id,o])),uniq=a=>[...new Set(a)],split=s=>s?s.split(' '):[],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),pad=v=>('0'+v).slice(-2),noMark=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,'d'),esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const P=byId(db.people.map(([id,name,real,actor,u,f,t,bio,power,r])=>({id,name,real,actor,u,f,t,bio,power,r:split(r)}))),E=byId(db.ev.map(([id,y,u,w,date,name,c,why,after,r])=>({id,y,u,w:+w,date,name,c:split(c),why,after,r:split(r),f:id,z:0}))),F=keys(E),film=id=>db.films[id][0],filmOrig=id=>db.films[id][3],both=id=>film(id)+(filmOrig(id)!==film(id)?' <i class="orig">('+esc(filmOrig(id))+')</i>':''),year=id=>E[id].y;
db.extra.forEach(([id,f,u,date,name,c,why,after,r],n)=>E[id]={id,f,u,date,name,c:split(c),why,after,r:split(r),z:n<5?0:n===5?1:2,y:year(f),w:E[f].w});
const order=F.flatMap(k=>[k,...keys(E).filter(v=>E[v].f==k&&v!=k)]);
const U={A:['Avengers','#58acff','Earth-616'],X:['X-Men','#ffb655','Earth-10005'],F:['Fantastic Four','#4de8f7','Earth-828'],T:['Loki & TVA','#8df3bc','Ngoài thời gian'],V:['Các thực tại khác','#c195ff','Đa vũ trụ'],S:['Spider-Man','#ff7b86','Các thế giới Nhện'],O:['Bộ Tứ đời trước','#c3cbd9','2005 & 2015'],D:['Doomsday','#70f6ad','Hội tụ']};
const icon={map:'M2 12h20M5 8v8m7-13v18m7-14v10',book:'M12 6C8 3 5 4 2 4v15q5-1 10 1 5-2 10-1V4q-5-1-10 2v14',people:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M8.5 3a4 4 0 100 8 4 4 0 000-8M16 4a4 4 0 010 7m2 4q4 1 4 6',net:'M6 9a3 3 0 100 6 3 3 0 000-6M18 2a3 3 0 100 6 3 3 0 000-6M18 16a3 3 0 100 6 3 3 0 000-6M8 10.5l7-4M8 13.5l7 4',films:'M4 4h16a1 1 0 011 1v14a1 1 0 01-1 1H4a1 1 0 01-1-1V5a1 1 0 011-1M7 4v16M17 4v16M3 12h18M3 8h4m10 0h4M3 16h4m10 0h4',search:'M10.5 3a7.5 7.5 0 100 15 7.5 7.5 0 000-15M16 16l5 5',shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5zM8.5 12l2.5 2.5 4.5-5',down:'M6 9l6 6 6-6',filter:'M3 7h3m4 0h11M3 17h10m4 0h4M8 5a2 2 0 100 4 2 2 0 000-4M15 15a2 2 0 100 4 2 2 0 000-4',plus:'M4 12h16M12 4v16',minus:'M4 12h16',fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M9 9h6v6H9z',full:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',info:'M12 2a10 10 0 100 20 10 10 0 000-20M12 11v6m0-10v.2',x:'M6 6l12 12M6 18L18 6',back:'M20 12H4m7-7l-7 7 7 7',next:'M4 12h16m-7-7 7 7-7 7',out:'M6 18L18 6M6 6h12v12',check:'M4 12l5 5L20 6',play:'M6 4l13 8-13 8z',mouse:'M12 2a7 7 0 00-7 7v6a7 7 0 0014 0V9a7 7 0 00-7-7M12 6v4',right:'M9 5l7 7-7 7',clock:'M12 2a10 10 0 100 20 10 10 0 000-20M12 6v6l4 3'};
const I=k=>'<svg viewBox="0 0 24 24" fill="'+(k=='play'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icon[k]+'"/></svg>',btn=(key,html,cls='btn',title='',style='',extra='')=>'<button type="button" data-k="'+key+'" class="'+cls+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+(extra?' '+extra:'')+' style="'+style+'">'+html+'</button>',ic=(k,n,label)=>btn(k,I(n),'icon',label),img=(id,cls='',alt='')=>'<img class="'+cls+'" alt="'+esc(alt)+'" draggable="false" loading="lazy" decoding="async" src="'+imgSrc(id)+'">',tone=u=>'--a:'+U[u][1],sub=t=>'<small>'+t+'</small>',subcap=(name,y)=>'<small class="subcap"><span>'+name+'</span><b>· '+y+'</b></small>',tag=t=>'<div class="tag">'+t+'</div>',ey=t=>'<div class="eyebrow">'+t+'</div>',muted=t=>'<p class="sub">'+t+'</p>',section=(t,s)=>'<section class="section"><h3>'+t+'</h3>'+s+'</section>',note=(t,s)=>'<p class="note"><strong>'+t+'</strong>'+s+'</p>',row=(a,b)=>'<div class="row between wrap">'+a+b+'</div>',col=(a,c='')=>'<div class="col '+c+'">'+a+'</div>',tabs=(k,list,idx)=>'<div class="tabs" role="group">'+list.map((t,i)=>btn(k+':'+i,t,i==idx?'on':'','','','aria-pressed="'+(i==idx)+'"')).join('')+'</div>',link=(l,url)=>'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+l+' ↗</a>';
function face(k,when){let p=P[k],c=eraCrop(k,when),inside=p.name.split(' ').filter(s=>s!='·').slice(0,2).map(s=>s[0]).join('');if(c){const [f,x,y,w,b=1]=c;inside='<img draggable="false" alt="" style="width:'+100/w+'%;left:50%;top:50%;transform:translate(-'+100*x+'%,-'+100*y+'%);filter:brightness('+b+') saturate(1.11)" src="'+imgSrc(f)+'">'}return '<span class="face" data-who="'+k+'"'+(when!=null?' data-when="'+when+'"':'')+' style="font-size:calc(var(--d) * .36)">'+inside+'</span>'}
const av=(k,d=44,when)=>'<span class="avatar" style="'+tone(P[k].u)+';--d:'+d+'px">'+face(k,when)+'</span>',pills=ids=>'<div class="row wrap dense">'+ids.map(k=>btn('person:'+k,av(k,30)+P[k].name,'personlink')).join('')+'</div>';
let tab=0,mode=1,spoiler=0,filter='',who='',focus='',screen=[],zoom=1,tx=0,ty=0,W,H,WW,HH,small,spots={},read=0,chap=0,watch=0,seen={},notSeen=false,univ='',search='',tier='',conn='dd',rel=true,kind='',phase='',typer='',restoreFocus,backFocus,dtab=0;
try{seen=JSON.parse(localStorage.getItem('avengers-watch-v2')||'{}')}catch{}
const available=k=>E[k]&&E[k].z<=spoiler,ids=()=>order.filter(available),eventsFor=k=>ids().filter(i=>E[i].c.includes(k)||i===P[k].f),children=k=>ids().filter(i=>E[i].r.includes(k)),pages=['Bản đồ','Cốt truyện','Nhân vật','Sự kiện','Trailer'],icons=['map','book','people','net','films'],sp=['Ẩn tiết lộ','Xem trước','Toàn bộ'];
function header(){$('header').innerHTML=btn('nav:0',img('d03','','Avengers: Doomsday'),'brand','Trang đầu')+'<nav aria-label="Điều hướng chính">'+pages.map((n,i)=>btn('nav:'+i,I(icons[i])+n,'navitem '+(i==tab?'on':''),'','',i==tab?'aria-current="page"':'')).join('')+'</nav><div class="row tools">'+btn('shield',I('shield')+'<span class="sp-lbl">'+sp[spoiler]+'</span>','pill sp-pill'+(spoiler?' on':''),'Mức tiết lộ: '+sp[spoiler])+ic('search','search','Tìm kiếm (/)')+'</div>'}
const rand=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
function stars(){
 const bg=$('#bg'),w=innerWidth,h=innerHeight;bg.width=w;bg.height=h;
 const ctx=bg.getContext('2d'),r=rand(881),a=Float32Array.from({length:65536},r),mix=(x,y,f)=>x+(y-x)*f;
 function noise(x,y){let u=Math.floor(x),v=Math.floor(y),k=(u+v*256)&65535;x-=u;y-=v;x=x*x*(3-2*x);y=y*y*(3-2*y);return mix(mix(a[k],a[(k+1)&65535],x),mix(a[(k+256)&65535],a[(k+257)&65535],x),y)}
 const z=document.createElement('canvas');z.width=Math.ceil(w/2);z.height=Math.ceil(h/2);const ct=z.getContext('2d'),px=ct.createImageData(z.width,z.height);
 for(let k=0;k<px.data.length;k+=4){let x=(k/4%z.width)/z.width,y=Math.floor(k/4/z.width)/z.height,n=0,m=1;
 for(let j=0;j<8;j++){n+=(noise(x*5*(1<<j)+30,y*4*(1<<j)+8)-.5)*m;m*=.67}
 let side=Math.max(0,1-Math.hypot((x-.855)*2.32,(y-.54)*1.6)),blue=Math.max(0,1-Math.hypot((x-.28)*1.8,(y-.35)*3)),fog=Math.pow(Math.max(.02,n+.73),2)*(0.13+side*.86+blue*.28);
 px.data.set([16+fog*(16+side*30),16+fog*(14+blue*6),16+fog*(14+blue*8),255],k)}
 ct.putImageData(px,0,0);ctx.drawImage(z,0,0,w,h)
 for(let i=0;i<w*h/385;i++){let x=r()*w,y=r()*h,f=r()**4;ctx.fillStyle='rgba(235,235,235,'+(.07+.5*r())+')';ctx.fillRect(x,y,.52+1.02*f,.52+1.02*f);if(f>.94){flare(ctx,x,y,6+r()*9,'#ffffff',.2)}}
}
function flare(c,x,y,d,color,o=1,stretch=1){c.save();c.translate(x,y);c.scale(stretch,1);let g=c.createRadialGradient(0,0,0,0,0,d);g.addColorStop(0,color);g.addColorStop(.28,color+'66');g.addColorStop(1,color+'00');c.fillStyle=g;c.globalAlpha=o;c.fillRect(-d,-d,d*2,d*2);c.restore()}
function drawLane(c,pts,co,r,end=true){
 flows.push({pts:pts.map(p=>[...p]),co});
 c.save();c.globalCompositeOperation='lighter';
 function path(delta,alpha,lw,dash=false){c.beginPath();let p=pts.map(([x,y],i)=>[x,y+(i==pts.length-1&&end?0:delta*(r()-.5))]);c.moveTo(...p[0]);for(let i=1;i<p.length;i++){let a=p[i-1],b=p[i],dx=(b[0]-a[0])*.45;c.bezierCurveTo(a[0]+dx,a[1],b[0]-dx,b[1],...b)}c.globalAlpha=alpha;c.strokeStyle=co;c.lineWidth=lw;c.setLineDash(dash?[4,9]:[]);c.stroke()}
 const m=small?0.58:1;
 for(let i=0;i<8;i++)path(i*2,.015,Math.pow(1.71,i)*m);
 for(let i=0;i<32;i++)path((r()*68+5)*m,.05+r()*.28,.25+r()*.8);
 path(0,.78,1.65);path(3,.65,.7);path(67*m,.22,.8,true);
 for(let j=1;j<pts.length;j++){const [a,b]=pts[j-1],[x,y]=pts[j];for(let i=0;i<(x-a)*.7;i++){let u=r(),f=u*u*(3-2*u),dx=a+(x-a)*(f+1.35*u*(1-u)*(1-2*u)),dy=b+(y-b)*f+(r()-.5)*r()*62*m;c.fillStyle=co;c.globalAlpha=r()*.7;c.fillRect(dx,dy,r()*2+.3,r()*1.4+.15);if(i%24==0){flare(c,dx,dy,6,co,.8,1.65)}}}
 c.restore();
}
const logo=u=>'<svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="4">'+(u=='T'?'<circle cx="30" cy="30" r="25"/><path stroke-width="4" d="M19 14H41M19 46H41M21 14Q21 26 30 30Q39 34 39 46M39 14Q39 26 30 30Q21 34 21 46"/>':u=='V'?'<circle cx="22" cy="30" r="15"/><circle cx="38" cy="30" r="15"/><circle cx="30" cy="30" r="27" stroke-width="2.5" stroke-dasharray="4 5"/>':u=='D'?'<circle cx="30" cy="30" r="25"/><path stroke-width="5" d="M18 15V45H28Q42 45 42 30Q42 15 28 15Z"/>':u=='A'?'<path d="M12 46A24 24 0 1 1 25 53"/><path fill="currentColor" stroke="none" d="M4 56L32 0H44V30L36 25V11L25 33H36V28L49 37L36 46V41H21L14 56ZM36 49L44 43V52H36Z"/>':u=='X'?'<circle cx="30" cy="30" r="25"/><path stroke-width="8" d="M13 12L47 48M13 48L47 12"/>':'<circle cx="30" cy="30" r="25"/><path stroke-width="5" d="M36 53V10L13 38H55"/>')+'</svg>';
function mapPage(){
 page.innerHTML='<section id="map"><div class="maphead row between"><div>'+ey(isRoad()?'Đường tới Doomsday':mode?'Bản đồ chi tiết':'Bản đồ đa vũ trụ')+'<h1>'+(who?P[who].name:filter?U[filter][0]:road?'Timeline':'Đường tới Doomsday')+'</h1></div><div class="row">'+tabs('view',['Timeline','Tổng quan','Năm phát hành','Cốt truyện'],isRoad()?0:mode+1)+ic('filters','filter','Lọc bản đồ')+'</div></div><div id="viewport"><div id="world"></div></div><div class="foot row between"><div class="row">'+btn('player',I('play')+'Bắt đầu','btn primary','Xem dòng thời gian từ đầu đến cuối')+(who||filter||kind||phase?btn('reset',I('back')+'Về Timeline'):'')+(mode?'<span class="hint">'+I('mouse')+'Kéo để di chuyển · Rê chuột vào nhân vật để xem nhanh'+'</span>':'')+'</div><div class="row"><div class="tabs zoom" role="group" aria-label="Thu phóng bản đồ">'+btn('out',I('minus'),'','Thu nhỏ')+'<button type="button" id="pct" data-k="zoom100" aria-label="Đặt thu phóng 100%" title="Đặt thu phóng 100%">100%</button>'+btn('in',I('plus'),'','Phóng to')+'<i></i>'+btn('fit',I('fit'),'','Vừa khung')+'</div>'+btn('full',I('full'),'icon full','Toàn màn hình')+ic('info','info','Chú giải và nguồn')+'</div></div></section>';
 const v=$('#viewport');W=v.clientWidth;H=v.clientHeight;WW=W;HH=H;small=W<=680;spots={};vt=false;
 if(mode)detail();else overview();if(vt)return;if(focus&&spots[focus]){tx=W/2-spots[focus][0]*zoom;ty=H/2-spots[focus][1]*zoom;focus=''}transform();gestures(v)
}
let flows=[],flowId=0;
/* Dòng chảy: các đốm sáng trôi chậm dọc mỗi tuyến về phía Doomsday. */
function flow(){
 cancelAnimationFrame(flowId);const g=$('#world');if(!g||!flows.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const cv=document.createElement('canvas');cv.className='flow';const d=Math.min(devicePixelRatio||1,1.5);cv.width=WW*d;cv.height=HH*d;cv.style.width=WW+'px';cv.style.height=HH+'px';g.firstChild.after(cv);
 const ctx=cv.getContext('2d');ctx.scale(d,d);
 const lanes=flows.map(({pts,co})=>{let q=[[...pts[0]]];for(let i=1;i<pts.length;i++){let a=pts[i-1],b=pts[i],dx=(b[0]-a[0])*.45;for(let t=1;t<=24;t++){let u=t/24,v=1-u;q.push([v*v*v*a[0]+3*v*v*u*(a[0]+dx)+3*v*u*u*(b[0]-dx)+u*u*u*b[0],v*v*v*a[1]+3*v*v*u*a[1]+3*v*u*u*b[1]+u*u*u*b[1]])}}
  let len=[0];for(let i=1;i<q.length;i++)len.push(len[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));
  const L=len.at(-1),n=Math.max(2,Math.round(L/170));return {q,len,L,co,dots:Array.from({length:n},(_,i)=>(i+Math.random()*.6)/n*L)}});
 const at=(l,s)=>{let i=l.len.findIndex(v=>v>=s);if(i<1)return l.q[0];let f=(s-l.len[i-1])/((l.len[i]-l.len[i-1])||1),a=l.q[i-1],b=l.q[i];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]};
 let last=performance.now();
 const tick=now=>{if(!cv.isConnected)return;const dt=Math.min(.05,(now-last)/1000);last=now;ctx.clearRect(0,0,WW,HH);ctx.globalCompositeOperation='lighter';
  for(const l of lanes){for(let k=0;k<l.dots.length;k++){let s=l.dots[k]=(l.dots[k]+dt*34)%l.L,fade=Math.min(1,s/60,(l.L-s)/90);if(fade<=0)continue;
   let tail=Math.min(s,70),[x,y]=at(l,s),[x0,y0]=at(l,s-tail),g=ctx.createLinearGradient(x0,y0,x,y);g.addColorStop(0,l.co+'00');g.addColorStop(1,l.co);
   ctx.globalAlpha=.85*fade;ctx.strokeStyle=g;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x0,y0);for(let t=s-tail;t<s;t+=8)ctx.lineTo(...at(l,t));ctx.lineTo(x,y);ctx.stroke();
   ctx.globalAlpha=fade;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,1.6,0,6.3);ctx.fill();flare(ctx,x,y,9,l.co,.9*fade)}}
  flowId=requestAnimationFrame(tick)};
 flowId=requestAnimationFrame(tick)
}
function makeCanvas(){const g=$('#world');g.style.width=WW+'px';g.style.height=HH+'px';flows=[];g.innerHTML='<canvas></canvas>';let a=g.firstChild,d=Math.min(devicePixelRatio||1.4,2,12000/WW,9600/HH,Math.sqrt(15e6/WW/HH));a.width=WW*d;a.height=HH*d;a.style.width=WW+'px';a.style.height=HH+'px';let ctx=a.getContext('2d');ctx.scale(d,d);return ctx}
const pos=(x,y,u)=>'left:'+x+'px;top:'+y+'px;'+tone(u)+';';
function overview(){
 const c=makeCanvas(),r=rand(215),dx=small?W*.315:W*.864,dy=small?H*.877:H*.494,
 scale=small?Math.min(W/389,H/478):Math.min(W/1430,H/610,1.36),
 dd=small?80*scale:Math.max(106,191*scale),fs=small?clamp(11.5*scale,9,13):clamp(14*scale,10,18),rows=[
 ['A',['tony','steve','thor','strange','variant'],[85,73,66,76,77],[-2,-22,14,-15,6],['av','eg']],
 ['X',['prof','mag','wolv','cyclops','dead'],[77,70,87,60,73],[0,21,-11,22,-3],['df','dw']],
 ['F',['reed','sue','johnny','ben','galactus'],[88,76,62,67,73],[1,-20,10,-14,2],['fs','visitor']]];
 let s='',ends=['Avengers','Endgame','Trask','Void','First Steps','Franklin'];
 for(let j=0;j<3;j++){
 const mid=!small&&W<=960,teamX=small?18:mid?Math.max(64,W*.072):W*.068,start=small?-10:mid?Math.max(120,W*.125):W*.108,x=small?W*.103:mid?Math.max(162,W*.195):W*.184,step=small?W*.198:mid?(dx-dd*.85-x)/4.1:W*.121;
 const [u,ps,sizes,offset,marks]=rows[j],color=U[u][1],y=H*(small?.111+j*.245:.151+j*.324),coords=ps.map((k,i)=>[x+step*i+(j==1&&!small&&!mid?W*.018:0),y+scale*offset[i]*(small?.35:1)]),pts=[[start,y+2],...coords];
 if(!small)pts.push([W*.769,y+(dy-y)*.66],[dx,dy]);else pts.push([W+12,y]);
 drawLane(c,pts,color,r);
 if(!small)flare(c,teamX+8,y,92*scale,color,.17);
 let title=logo(u)+'<b>'+U[u][0]+'</b><small>'+U[u][2]+'</small>';
 s+=btn('universe:'+u,title,'team','Khám phá '+U[u][0],pos(teamX,small?y-40*scale:y,u)+'--mark:'+(small?21:clamp(45*scale,28,72))+'px;--sz:'+(small?15:clamp(22*scale,13,34))+'px;'+(small?'transform:translateY(-50%)':''));
 coords.forEach(([cx,cy],i)=>{
 let k=ps[i],d=sizes[i]*scale*(small?.615:1),p=P[k],name=(k=='variant'?'Loki · TVA':k=='reed'?'Mr. Fantastic':k=='sue'?'Invisible Woman':p.name);
 if(small){name=({steve:'Cap',strange:'Strange',reed:'Reed',sue:'Sue',johnny:'Johnny',ben:'Ben',prof:'Xavier',wolv:'Logan'}[k]||name)}
 let caption=name+sub(year(p.f));
 s+=btn('person:'+k,'<span class="round">'+face(k)+'</span><span class="cap">'+caption+'</span>','node',p.name+' · '+film(p.f)+' ('+year(p.f)+')',pos(cx,cy,u)+'--d:'+d+'px;--fs:'+fs+'px');
 if((i===1||i===3)&&!small&&W>1010){
 let m=i==1?0:1,k=marks[m];s+=btn('event:'+k,'<i></i><span class="cap">'+ends[j*2+m]+'</span>','gem',E[k].name,pos(cx+step/2,(cy+coords[i+1][1])/2,u))
 }});
 }
 c.globalCompositeOperation='lighter';flare(c,dx,dy,dd*1.25,'#0ae797',.21);flare(c,dx-dd*.53,dy,dd*.33,'#79ffca',.85);flare(c,dx-dd*.53,dy,dd*.025,'#d1ffef',.9,15);
 for(let i=0;i<11;i++){c.beginPath();let a=r()*6.28;c.arc(dx,dy,dd*(.58+i*.019),a,a+r()*4);c.lineWidth=i%3==0?1.3:.6;c.strokeStyle='#67ffb8';c.globalAlpha=.09+r()*.32;c.stroke()}
 for(let i=0;i<330;i++){let a=r()*6.28,m=dd*(.54+.57*r()**2);c.globalAlpha=r()*.87;c.fillStyle='#6bf7b3';c.fillRect(dx+m*Math.cos(a),dy+m*Math.sin(a),1.4,1.4)}
 s+=btn('doom','<span class="round">'+face('doom')+'</span><span class="cap">DOCTOR DOOM</span>','node big','Doctor Doom · Victor von Doom',pos(dx,dy,'D')+'--d:'+dd+'px;--headsize:'+(small?23:clamp(34*scale,20,49))+'px');
 $('#world').insertAdjacentHTML('beforeend',s);flow()
}
const chrono='ca cm im hu im2 th av td im3 ws gg gg2 au am cw bw bp hc ds rg iw aw eg shield wv fa sc et he lt wf qu gg3 bn tb ship nd xf xo x1 x2 x3 tw df xa ph dp dp2 dw lg sm sm2 sm3 asm asm2 ff nw f05 f07 f15 fs visitor escape l1 l2 wi mm portal ms ma dd preview three truth fall end'.split(' ');
let road=true;
const isRoad=()=>mode&&road&&!filter&&!phase&&!kind&&!who;
const sortby=(a,seq)=>a.sort((x,y)=>seq.indexOf(x)-seq.indexOf(y)),core='x1 ca av df iw eg escape shield wv l1 l2 mm portal ma dw fa bn tb ship fs visitor dd preview three truth fall end'.split(' ');
function subset(){return ids().filter(i=>(!filter||E[i].u==filter)&&(!who||eventsFor(who).includes(i))&&(!road||core.includes(i))&&(!kind||(kind=='series'?shows.includes(E[i].f):!shows.includes(E[i].f)))&&(!phase||phaseOf(E[i].f)==phase))}
const roadLoc={x1:[1,3],ca:[1,0],av:[2,0],df:[3,3],iw:[3,0],eg:[4,0],shield:[5,0],escape:[5,1],wv:[5,2],fa:[6,0],bn:[7,0],tb:[8,0],ship:[9,0],l1:[6,1],l2:[7,1],mm:[6,2],portal:[7,2],ma:[8,2],dw:[8,3],fs:[8,4],visitor:[9,4],dd:[11,2],preview:[12,2],three:[13,2],truth:[14,2],fall:[15,2],end:[16,2]};
const roadLabel={x1:'Trường Xavier',ca:'Hẹn khiêu vũ',av:'New York',df:'Quay về 1973',iw:'Cú búng tay',eg:'Trộm thời gian',shield:'Trao khiên',wv:'WandaVision',escape:'Loki trốn thoát',fa:'Sam nhận khiên',bn:'Captain America mới',tb:'New Avengers',ship:'Con tàu số 4',l1:'TVA',l2:'Cây thời gian',mm:'Incursion',portal:'Clea',ma:'Monica',dw:'Void',fs:'Galactus',visitor:'Người lạ',dd:'Doomsday',preview:'Trích đoạn',three:'Ba thế giới',truth:'Trái tim Loki',fall:'Pháo plasma',end:'Battleworld'};
const castOf=k=>E[k].c.filter(id=>P[id]&&id!==roadFace(k));
const roadFace=k=>k==='eg'?'tony':k==='dw'?'dead':k==='l2'?'variant':k==='visitor'?'franklin':k==='portal'?'clea':k==='bn'?'torres':k==='shield'?'steve':k==='ship'?'bucky':k==='wv'?'wanda':E[k].c[0];
/* Timeline dọc cho điện thoại: năm tuyến chạy song song bên trái và hội tụ ở Doomsday. */
let vt=false;
function vroad(list){
 vt=true;$('#map').classList.add('vt');
 const lanes=['A','T','V','X','F'],order=[...lanes,'D'],laneOf=k=>k=='wv'?'V':E[k].u;
 const yr=k=>laneOf(k)=='D'?9999:(parseInt(E[k].y)||9998),items=list.slice().sort((a,b)=>yr(a)-yr(b)||roadLoc[a][0]-roadLoc[b][0]||order.indexOf(laneOf(a))-order.indexOf(laneOf(b)));
 const first={},dd=items.indexOf('dd'),end=dd<0?items.length-1:dd;
 items.forEach((k,i)=>{const u=laneOf(k);if(first[u]===undefined)first[u]=i});
 const legend=lanes.filter(u=>first[u]!==undefined).map(u=>'<span class="vt-chip" style="'+tone(u)+'">'+logo(u)+'<b>'+U[u][0]+'</b><small>'+U[u][2]+'</small></span>').join('');
 const rows=items.map((k,i)=>{
  const u=laneOf(k),e=E[k],big=k=='dd';
  const rail=lanes.map(l=>{const on=first[l]!==undefined&&i>=first[l]&&i<=end;return '<i class="'+[on?'on':'',l==u?'me':'',on&&i==first[l]?'start':'',on&&i==end?'last':''].join(' ')+'" style="'+tone(l)+'"></i>'}).join('');
  const d=dd>=0&&i>=dd?' d'+(i==dd?' dstart':'')+(i==items.length-1?' dlast':''):'';
  return btn('event:'+k,'<span class="vt-rail'+d+'">'+rail+'</span><span class="round" style="'+tone(u)+';--d:'+(big?64:46)+'px">'+face(roadFace(k),storyYear[k]??(+e.y||2026))+'</span><span class="vt-txt"><small style="'+tone(u)+'">'+U[u][2]+'</small><b>'+film(e.f)+'</b><span>'+e.name+' · '+e.y+'</span>'+(castOf(k).length?'<span class="vt-cast">'+castOf(k).slice(0,5).map(p=>av(p,22,storyYear[k]??+e.y)).join('')+(castOf(k).length>5?'<em>+'+(castOf(k).length-5)+'</em>':'')+'</span>':'')+'</span>'+I('next'),'vt-item'+(big?' vt-dd':''),film(e.f)+' — '+e.name+' · '+e.y,tone(u))
 }).join('');
 const more=spoiler<2&&dd>=0?btn('shield','<span class="vt-rail"></span><span class="qmark">?</span><span class="vt-txt"><small style="'+tone('D')+'">Sau Doomsday</small><b>Chuyện gì xảy ra tiếp?</b><span>Có tiết lộ nội dung phim · chạm để xem</span></span>'+I('next'),'vt-item vt-ask','Xem tiếp sau Doomsday (có tiết lộ nội dung)'):'';
 $('#viewport').innerHTML='<div class="vt-wrap"><div class="vt-legend">'+legend+'</div><div class="vt-list">'+rows+more+'</div></div>';
}
function roadMap(list){
 if(small)return vroad(list);
 const loc=roadLoc,label=roadLabel;
 const gap=small?148:145,rh=clamp((H-35)/5,140,181),r=rand(68),x=n=>130+n*gap,y=n=>rh*(.5+n),start=[[x(0)+42,y(0)],[x(4)+10,y(1)],[x(4)-40,y(2)],[x(0)+42,y(3)],[x(7),y(4)]];
 const ask=spoiler<2&&list.includes('dd');WW=x(Math.max(...list.map(i=>loc[i][0]),ask?12:0)+1);HH=rh*5+32;
 const c=makeCanvas();let s='';
 for(let [j,u] of ['A','T','V','X','F','D'].entries()){
 let a=list.filter(k=>(k=='wv'?'V':E[k].u)==u).sort((a,b)=>loc[a][0]-loc[b][0]),pts=a.map(i=>[x(loc[i][0]),y(loc[i][1])]);
 if(!pts.length)continue;
 if(j<5)pts.unshift(start[j]);
 if(j===1)drawLane(c,[[x(4),y(0)],[x(5),y(1)]],U[u][1],r,false);
 if(j!==5)pts.push([x(11),y(2)]);
 if(pts.length>1)drawLane(c,pts,U[u][1],r,false);
 if(j<5)s+=btn('universe:'+u,logo(u)+'<span><b>'+U[u][0]+'</b><small>'+U[u][2]+'</small></span>','keymark lanehead','Chỉ xem tuyến '+U[u][0],pos(start[j][0]-4,start[j][1],u)+'transform:translate(-100%,-50%)');
 for(let k of a){let [a,b]=loc[k],e=E[k],id=roadFace(k);spots[k]=[x(a),y(b)];const cast=castOf(k),yr=storyYear[k]??(+e.y||2026);if(cast.length)s+='<div class="castrow" style="'+pos(x(a),y(b)-(k==='dd'?60:47),u)+'">'+cast.slice(0,4).map(p=>btn('person:'+p,av(p,24,yr),'',P[p].name)).join('')+(cast.length>4?btn('event:'+k,'+'+(cast.length-4),'castmore','Xem thêm '+(cast.length-4)+' nhân vật'):'')+'</div>';s+=btn('event:'+k,'<span class="round">'+face(id,storyYear[k]??(+e.y||2026))+'</span><span class="cap"><b class="t1">'+film(e.f)+'</b>'+subcap(e.name,e.y)+'</span>','node',film(e.f)+' — '+e.name+' · '+e.y,pos(x(a),y(b),u)+'--d:'+(k==='dd'?78:52)+'px;--fs:12px;')}
 }
 if(ask)s+=btn('shield','<span class="qmark">?</span><span class="cap">Sau Doomsday<small>Có tiết lộ</small></span>','node asknode','Xem tiếp sau Doomsday (có tiết lộ nội dung)',pos(x(12),y(2),'D')+'--gap:'+(gap-60)+'px;');
 $('#world').insertAdjacentHTML('beforeend',s);flow();miniMap();if(!tx&&!ty&&zoom===1)zoom=W>950?clamp(Math.min(W/WW,(H-25)/HH),.68,1):clamp((H-8)/HH,.55,1);
}
function detail(){
 let list=subset();if(road&&!filter&&!phase&&!kind&&!who){return roadMap(list)}if(!list.length){$('#world').innerHTML='<div class="empty">Không có mốc phù hợp. '+btn('reset','Xóa bộ lọc','smallbtn')+'</div>';return}
 const groups=who?['all']:keys(U).filter(u=>list.some(i=>E[i].u===u)),rh=clamp(H/groups.length,188,222);
 HH=Math.max(H,groups.length*rh+40);let max=0;
 let arr=groups.map((u,j)=>{let a=list.filter(i=>u=='all'||E[i].u===u);if(mode==2)sortby(a,chrono);
 if(mode==1)a.sort((a,b)=>year(a)-year(b));let x=0,cols=a.map((k,i)=>{x=x+1;max=Math.max(max,x);return x});return {u:u=='all'?P[who].u:u,a,cols,y:HH/2+(j-(groups.length-1)*.5)*rh-12}});
 let gap=groups.length===1?clamp((W-175)/max,small?160:184,259):172;WW=Math.max(W,(max+1)*gap+65);let c=makeCanvas(),s='',r=rand(1999);
 for(let {u,a,cols,y} of arr){let points=a.map((k,i)=>[68+cols[i]*gap,y+(i%2?1:-1)*(groups.length===1?20:4)]);drawLane(c,[[98,y],...points],U[u][1],r,false);s+='<div class="keymark" style="'+pos(69,y-28,u)+'">'+(who?P[who].name:U[u][0])+'</div>';
 points.forEach(([x,y],i)=>{let k=a[i],e=E[k];spots[k]=[x,y];let people=who?[who]:[...e.c].sort((a,b)=>(P[b].f==k)-(P[a].f==k));s+=btn('event:'+k,'<em>'+(mode==1?e.y:e.date)+'</em><i></i><span class="cap"><b class="t1">'+film(e.f)+'</b>'+subcap(e.name,e.y)+'</span>','point '+(k==focus?'sel':''),film(e.f)+' — '+e.name+' · '+e.y,pos(x,y,u));s+='<div class="row" style="position:absolute;transform:translate(-50%,-50%);gap:2px;left:'+x+'px;top:'+(y-(groups.length===1?81:58))+'px">'+people.slice(0,3).map(id=>btn('person:'+id,av(id,groups.length===1?(who?70:43):33,storyYear[k]??+e.y),'',P[id].name)).join('')+(people.length>3?btn('event:'+k,'+'+(people.length-3),'smallbtn'):'')+'</div>'})
 }
 $('#world').insertAdjacentHTML('beforeend',s);
 miniMap()
}
function miniMap(){ let minimap=document.createElement('div');minimap.className='mini';minimap.innerHTML=keys(spots).map(k=>'<i style="'+tone(E[k].u)+';left:'+spots[k][0]*100/WW+'%;top:'+spots[k][1]*100/HH+'%"></i>').join('')+'<b></b>';$('#viewport').append(minimap);minimap.onclick=ev=>{let b=minimap.getBoundingClientRect();tx=W*.5-(ev.clientX-b.left)/b.width*WW*zoom;ty=H*.5-(ev.clientY-b.top)/b.height*HH*zoom;transform()}
}
function transform(){if(!$('#world'))return;tx=WW*zoom<=W?(W-WW*zoom)/2:clamp(tx,W-WW*zoom,0);ty=HH*zoom<=H?(H-HH*zoom)/2:clamp(ty,H-HH*zoom,0);$('#world').style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';$('#pct').textContent=Math.round(zoom*100)+'%';if($('.mini b'))$('.mini b').style.cssText='left:'+Math.max(0,-tx*100/(WW*zoom))+'%;top:'+Math.max(0,-ty*100/(HH*zoom))+'%;width:'+Math.min(100,W*100/(WW*zoom))+'%;height:'+Math.min(100,H*100/(HH*zoom))+'%'}
function scaleAt(n,x=W/2,y=H/2){n=clamp(n,Math.max(.35,Math.min(.68,W/WW,H/HH)),3.5);tx=x-(x-tx)*n/zoom;ty=y-(y-ty)*n/zoom;zoom=n;transform()}
let dragged=false;
function gestures(v){
 const pts=new Map(),dist=()=>{let [a,b]=values(Object.fromEntries(pts));return Math.hypot(a[0]-b[0],a[1]-b[1])};
 v.onwheel=e=>{e.preventDefault();let b=v.getBoundingClientRect();if(mode&&!e.ctrlKey&&!e.metaKey){if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||HH*zoom<=H)tx-=e.deltaX||e.deltaY;else ty-=e.deltaY;transform()}else scaleAt(zoom*Math.pow(1.0016,-e.deltaY),e.clientX-b.left,e.clientY-b.top)};
 v.onpointerdown=e=>{dragged=false;pts.set(e.pointerId,[e.clientX,e.clientY]);if(e.target.closest('button'))return;v.setPointerCapture(e.pointerId)};
 v.onpointermove=e=>{if(!pts.has(e.pointerId))return;let [x,y]=pts.get(e.pointerId),dx=e.clientX-x,dy=e.clientY-y;if(!dragged&&Math.hypot(dx,dy)<5)return;dragged=true;v.setPointerCapture(e.pointerId);let d=pts.size==2?dist():0;pts.set(e.pointerId,[e.clientX,e.clientY]);if(d){let b=v.getBoundingClientRect(),[a,g]=[...pts.values()];scaleAt(zoom*dist()/d,(a[0]+g[0])/2-b.left,(a[1]+g[1])/2-b.top)}else{tx+=dx;ty+=dy;transform()}};
 v.onpointerup=v.onpointercancel=e=>pts.delete(e.pointerId);v.onpointerleave=e=>{if(!v.hasPointerCapture(e.pointerId))pts.delete(e.pointerId)};
 v.addEventListener('click',e=>{if(dragged){e.stopPropagation();dragged=false}},true);
 v.onmouseover=e=>{let a=e.target.closest('.node');if(!a)return;let c=a.style.getPropertyValue('--a');all('.node,.team,.gem').forEach(b=>b.classList.toggle('dim',c!=U.D[1]&&b.style.getPropertyValue('--a')!=c&&!b.classList.contains('big')))};
 v.onmouseout=e=>{if(e.target.closest('.node'))all('.dim').forEach(b=>b.classList.remove('dim'))}
}
const shows=split('wv fa l1 wi he ms l2'),phaseOf=k=>{if(['X','O','S'].includes(E[k].u)&&!['nw','dw'].includes(k))return 'Khác';return F.indexOf(k)<=F.indexOf('av')?'1':F.indexOf(k)<=F.indexOf('am')?'2':F.indexOf(k)<=F.indexOf('ff')?'3':F.indexOf(k)<=F.indexOf('wf')?'4':F.indexOf(k)<=F.indexOf('tb')?'5':'6'};
const sel=(id,options,v)=>'<select aria-label="'+options[0][1]+'" id="'+id+'">'+options.map(([k,n])=>'<option value="'+k+'" '+(v==k?'selected':'')+'>'+n+'</option>').join('')+'</select>',opts=[['','Mọi tuyến'],...keys(U).map(k=>[k,U[k][0]])],sections=(list,fn)=>list.map(fn).join(''),line=(key,h,d='',v='',color='')=>btn(key,v+'<div class="grow"><b>'+h+'</b>'+sub(d)+'</div>'+I('right'),'lineitem','',color),eline=k=>line('event:'+k,film(E[k].f),E[k].name+' · '+E[k].date,'<b style="color:var(--a)">'+year(k)+'</b>',tone(E[k].u)),dur=m=>[Math.floor(m/60)&&Math.floor(m/60)+' giờ',m%60&&m%60+' phút'].filter(Boolean).join(' ')||'0 phút',poster=k=>img(k,'cover',film(k)),watched=k=>btn('seen:'+k,I(seen[k]?'check':'plus')+(seen[k]?'Đã xem':'Đánh dấu đã xem'),'btn check '+(seen[k]?'on':''),'','','aria-pressed="'+!!seen[k]+'"'),castline=k=>line('person:'+k,P[k].name,P[k].real+' · '+U[P[k].u][0],av(k),tone(P[k].u));
const sourceLinks={
 disney:['Disney Movies','https://movies.disney.com/avengers-doomsday'],encore:['Tuổi Trẻ News · Endgame tái chiếu','https://news.tuoitre.vn/avengers-endgame-returns-to-vietnam-cinemas-with-new-footage-ahead-of-doomsday-103260904201853547.htm'],hall:['Disney · Comic-Con','https://thewaltdisneycompany.com/news/marvel-studios-comic-con-2026/'],ew:['GamesRadar · Giải thích kết phim','https://www.gamesradar.com/entertainment/marvel-movies/avengers-doomsday-ending-explained/'],deaths:['Variety · Nhân vật qua đời','https://variety.com/lists/avengers-doomsday-cast-deaths-thor-ant-man/'],fandom:['MCU Wiki (Fandom) · Avengers: Doomsday','https://marvelcinematicuniverse.fandom.com/wiki/Avengers:_Doomsday'],wrap:['Tom’s Guide · Diễn biến và cảnh hậu danh đề','https://www.tomsguide.com/entertainment/movies/avengers-doomsday-ending-and-post-credits-scene-explained-what-it-means-for-secret-wars'],bio:['Marvel Database · Victor von Doom','https://marvel.fandom.com/wiki/Victor_von_Doom_(Earth-616)'],comic:['Doctor Doom · Tài liệu đối chiếu','https://en.wikipedia.org/wiki/Doctor_Doom'],wars:['Secret Wars (2015)','https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book)'],visitor:['EW · Franklin','https://ew.com/the-fantastic-four-first-steps-post-credits-scene-explained-11778070'],ship:['EW · Con tàu','https://ew.com/thunderbolts-post-credits-scene-avengers-doomsday-explained-11725457'],fs:['Disney · First Steps','https://thewaltdisneycompany.com/news/fantastic-four-first-steps-cast/'],df:['EW · Lịch sử X-Men','https://ew.com/movies/2019/06/06/x-men-timeline-explained/'],l2:['EW · Loki','https://ew.com/tv/loki-season-2-finale-explained/'],mm:['TheWrap · Illuminati','https://www.thewrap.com/doctor-strange-2-illuminati-characters-reed-richards/']};
const refs=ids=>'<div class="source">'+ids.map(i=>link(...sourceLinks[i])).join(' ')+'</div>';
function src(k){let e=E[k];return section('Nguồn đối chiếu',muted('Tác phẩm gốc · '+film(e.f)+' ('+e.y+'). Liên kết ngoài có thể tiết lộ nội dung.')+(e.f=='dd'?refs(e.z==2?['ew','wrap','deaths','fandom']:e.z?['encore']:['disney','hall']):'<div class="source">'+link('Tóm tắt và danh sách vai diễn',db.films[e.f][2])+(['A','T','V','F','D'].includes(E[e.f].u)||['nw','dw'].includes(e.f)?link('MCU Wiki (Fandom)','https://marvelcinematicuniverse.fandom.com/wiki/'+encodeURIComponent(filmOrig(e.f).replace(/ · Mùa \d/,'').replaceAll(' ','_'))):'')+'</div>'+refs(sourceLinks[k]?[k]:[])))}
function eventView(k){let e=E[k],f=e.f,links=children(k),subevents=ids().filter(i=>E[i].f==f&&i!=k),source=k==f?'Phát hành '+year(f):'Mốc bổ sung';return '<div class="row" style="gap:19px"><div style="width:99px;flex:none">'+poster(f)+'</div>'+col(tag(U[e.u][0])+'<h2>'+film(f)+'</h2>'+muted('<b style="color:#fff">'+e.name+'</b> · '+e.date+'<br>'+filmOrig(f)+' · '+year(f)+' · '+(shows.includes(f)?'≈ ':'')+dur(db.films[f][1])),'dense')+'</div>'+(TRAILERS[f]?btn('trailer:'+f,I('play')+'Xem trailer','btn primary','','align-self:flex-start'):'')+tag(k=='dd'?'Tóm tắt chính thức':k=='preview'?'Trích đoạn chính thức':'Đã diễn ra trong phim')+'<p>'+e.why+'</p>'+note('Điều cần nhớ',e.after)+(k=='dd'&&spoiler<2?btn('shield','<span class="qmark">?</span>Xem tiếp sau Doomsday','btn reveal','Có tiết lộ nội dung Avengers: Doomsday'):'')+watched(f)+section('Nhân vật liên quan',pills(e.c))+(subevents.length?section('Cùng tác phẩm',col(subevents.map(eline).join(''),'dense')):'')+section('Lần theo sự kiện',col(btn('conn:'+k,I('net')+'Xem nguyên nhân và hệ quả')+btn('locate:'+k,I('map')+'Định vị trên bản đồ')+(e.r.length?muted('Trước đó')+e.r.filter(available).map(eline).join(''):'')+(links.length?muted('Tiếp theo')+links.map(eline).join(''):''),'dense'))+src(k)}
function profile(k){let p=P[k],l=eventsFor(k),files=uniq(l.map(i=>E[i].f)),last=l[l.length-1],cr=db.crop[k],multi={prof:'Các diễn viên thể hiện Charles ở hai độ tuổi trong loạt phim X-Men. Hãy phân biệt với Charles của Earth-838.',wolv:'Logan trong phim năm 2017 và Wolverine đồng hành cùng Wade là hai phiên bản khác nhau.',tony:'Robert Downey Jr. cũng đóng Victor von Doom. Hai vai diễn có tiểu sử riêng.',bruce:'Edward Norton và Mark Ruffalo thể hiện cùng một Bruce Banner.',john05:'Chris Evans cũng đóng Steve Rogers trong MCU.',mag:'Michael Fassbender và Ian McKellen đóng Erik ở những giai đoạn khác nhau.'};
return '<div class="row" style="gap:18px">'+av(k,101)+col(tag(U[p.u][0]+' · '+p.t)+'<h2>'+p.name+'</h2>'+muted(p.real+'<br>'+p.actor),'dense')+'</div>'+line('event:'+p.f,'Ra mắt · '+year(p.f),film(p.f))+'<p>'+p.bio+'</p>'+section('Sức mạnh và giới hạn','<p>'+p.power+'</p>')+(multi[k]?note('Phân biệt phiên bản',multi[k]):'')+btn('follow:'+k,I('map')+'Theo dõi trên bản đồ','btn primary')+section('Các mối liên hệ',pills(p.r))+section('Dấu mốc đã chọn · '+files.length+' tác phẩm',col(l.map(eline).join(''),'dense'))+section('Liên hệ với Doomsday',muted(core.includes(last)||l.some(i=>core.includes(i))?'Xem các mốc quan trọng có nhân vật này trên đường tới điểm hội tụ.':'Đây là tuyến bổ trợ để hiểu nhân vật hoặc phân biệt các phiên bản. Sự có mặt trong hồ sơ không xác nhận vai diễn trong Doomsday.')+l.filter(i=>core.includes(i)).slice(-2).map(eline).join(''))+src(p.f)+(cr&&db.credit[cr[0]]?'<div class="source">'+link('Hình minh họa',db.credit[cr[0]])+'</div>':'')}
const frame=(title,summary,content,actions='')=>'<div class="main col">'+row(col(ey(summary)+'<h1>'+title+'</h1>','dense'),actions)+content+'</div>';
function storyPage(){
 const [t,short,seq,q,body]=db.story[chap],a=split(seq);if(chap==11)a.push(...['preview','three','truth','fall','end'].filter(available));
 let list='<div class="col dense chapters">'+db.story.map(([h],i)=>btn('chapter:'+i,'<b style="color:var(--m)">'+pad(i+1)+'</b><b>'+h+'</b>','pick '+(i==chap?'on':''))).join('')+'</div>';
 let s='<div class="cinema" style="background-image:linear-gradient(90deg,#041016 0%,#051219b0 40%,transparent 80%),url('+imgSrc(['b06','hav02','za08','hend02','zl11','zwv02','zwol02','hff21','hmm01','b16','zt04','b31'][chap])+')">'+tag('Chương '+pad(chap+1)+' / 12')+'<h2>'+t+'</h2></div><div class="track"><div style="width:'+100*(chap+1)/12+'%"></div></div><p>'+short+'</p>';
 if(read>0)s+=note(q,body)+pills(uniq(a.flatMap(i=>E[i].c)).slice(0,7));
 if(chap==9)s+=btn('doom',I('out')+'Hồ sơ Doctor Doom');
 if(chap==11&&spoiler<2)s+=btn('shield','<span class="qmark">?</span>Xem tiếp sau Doomsday','btn reveal','Có tiết lộ nội dung Avengers: Doomsday');
 if(read==2)s+=a.map(i=>'<div class="card col">'+eline(i)+'<p>'+E[i].why+'</p>'+muted(E[i].after)+'</div>').join('');
 else s+=col(a.map(eline).join(''),'dense');
 s+=row(chap?btn('chapter:'+(chap-1),I('back')+'Chương trước'):btn('road','Bản đồ rút gọn'),btn(chap==11?'nav:4':'chapter:'+(chap+1),(chap==11?'Chọn phim':'Tiếp theo')+I('next'),'btn primary'));
 page.innerHTML=frame('Cốt truyện','Từ khởi đầu đến hội tụ','<div class="flex2">'+list+col(s,'card story')+'</div>',tabs('read',['5 phút','15 phút','Chuyên sâu'],read));let cp=$('.chapters');cp.scrollLeft=cp.children[chap].offsetLeft-cp.offsetLeft;
}
const input=(id,hint,q='')=>'<input class="grow" id="'+id+'" type="search" placeholder="'+hint+'" aria-label="'+hint+'" value="'+esc(q)+'">',empty='<p class="empty">Chưa tìm thấy kết quả phù hợp.</p>',match=(s,q)=>noMark(s).includes(noMark(q.trim())),matchP=(p,q)=>match([p.name,p.real,p.actor,film(p.f),filmOrig(p.f),year(p.f),U[p.u][0]].join(' '),q);
function peoplePage(){page.innerHTML=frame('Hồ sơ nhân vật',keys(P).length+' hồ sơ · Tách riêng các phiên bản','<div class="screens">'+input('pquery','Tìm tên, diễn viên, năm ra mắt…',search)+sel('pu',opts,univ)+sel('tier',[['','Mọi vai trò'],...['S+','S','A','B','C'].map(x=>[x,'Nhóm '+x])],tier)+'</div><div id="peoplegrid" class="grid"></div>',btn('doom',I('out')+'Doctor Doom','btn primary'));peopleResults()}
function peopleResults(){let list=values(P).filter(p=>matchP(p,search)&&(!univ||univ==p.u)&&(!tier||p.t==tier)).sort((a,b)=>['S+','S','A','B','C'].indexOf(a.t)-['S+','S','A','B','C'].indexOf(b.t));$('#peoplegrid').innerHTML=list.map(p=>btn('person:'+p.id,av(p.id,({['S+']:110,S:96,A:82,B:70,C:59})[p.t])+'<b>'+p.name+'</b>'+sub(U[p.u][0]+' · '+year(p.f)),'card col','',tone(p.u))).join('')||empty}
let watchq='',wu='',wt='',wp='';
function filmsPage(){
 page.innerHTML=frame('Trailer','Lộ trình xem trước Doomsday','<div class="screens">'+input('filmq','Tìm phim hoặc năm…',watchq)+sel('wu',opts,wu)+sel('wt',[['','Phim và loạt phim'],['series','Loạt phim'],['movie','Phim điện ảnh']],wt)+sel('wp',phaseOptions,wp)+'</div><div id="progress"></div><div class="grid" id="posters"></div>',tabs('watch',['Cốt lõi','Đề xuất','Tất cả'],watch));filmResults()
}
const phaseOptions=[['','Mọi giai đoạn'],...split('1 2 3 4 5 6 Khác').map(x=>[x,x=='Khác'?'Ngoài MCU':'MCU · Giai đoạn '+x])];
function filmResults(){
 let a=F.filter(i=>(E[i].w?E[i].w<=watch+1:watch===2)&&match(film(i)+' '+filmOrig(i)+' '+year(i),watchq)&&(!wu||E[i].u==wu)&&(!wt||shows.includes(i)==(wt=='series'))&&(!wp||phaseOf(i)==wp)),left=a.filter(i=>!seen[i]),done=a.length-left.length;
 $('#progress').innerHTML=col(row('<b>'+done+' / '+a.length+' đã xem</b>'+sub('Còn '+(left.length?'khoảng '+dur(left.reduce((s,k)=>s+db.films[k][1],0)):'0 phút')+' · Thời lượng loạt phim là ước tính.'),btn('unseen',I(notSeen?'check':'filter')+'Chỉ hiện chưa xem','chip '+(notSeen?'on':''),'','','aria-pressed="'+notSeen+'"'))+'<div class="track"><div style="width:'+(100*done/(a.length||1))+'%"></div></div>','dense');
 $('#posters').innerHTML=(notSeen?left:a).map(i=>'<div class="poster">'+btn('event:'+i,poster(i)+'<b>'+film(i)+'</b>'+(filmOrig(i)!==film(i)?sub(filmOrig(i)):'')+sub(year(i)+' · '+(shows.includes(i)?'≈ ':'')+dur(db.films[i][1])),'col dense','Mở '+film(i),'text-align:left')+(TRAILERS[i]?btn('trailer:'+i,I('play')+'Xem trailer','btn trailer'):'')+watched(i)+'</div>').join('')||empty
}
const thematic={dd:['mm','eg','ma'],fs:['mm','f05','f15'],nw:['wi','l1'],ma:['mm','dw'],df:['eg'],l2:['mm'],visitor:['ship'],dw:['l2'],lg:['df'],qu:['l1'],av:['x1'],x1:['xf'],ff:['mm'],nd:['x1'],tb:['bn']};
function connectionPage(){
 let e=E[conn],related=uniq([...(thematic[conn]||[]),...keys(thematic).filter(i=>thematic[i].includes(conn))]).filter(available);
 const thumb=(k,cls)=>img(E[k].f,cls,film(E[k].f)),edge=(k,back)=>btn('conn:'+k,'<div class="evrow">'+thumb(k,'evthumb')+'<div class="col dense">'+tag(year(k)+' · '+U[E[k].u][0])+'<h3>'+E[k].name+'</h3>'+sub(film(E[k].f))+muted(back?E[k].after:E[k].why)+'</div></div>','card col','','text-align:left;'+tone(E[k].u));
 const side=(a,b)=>col(tag(b?'Điều gì dẫn tới đây?':'Điều gì xảy ra sau đó?')+(a.length?a.map(k=>edge(k,b)).join(''):muted(b?'Điểm khởi đầu trong phạm vi đã chọn.':'Không có mốc tiếp theo ở mức tiết lộ này.')),'dense');
 page.innerHTML=frame('Sự kiện','Nguyên nhân và hệ quả','<div class="row wrap">'+sel('conn',ids().map(k=>[k,year(k)+' · '+E[k].name]),conn)+(conn!=='dd'?btn('conn:dd','Về Doomsday','chip'):'')+'</div><div class="graph">'+side(e.r.filter(available),true)+'<div class="arr">'+I('next')+'</div>'+col('<div class="evhead">'+thumb(conn,'evposter')+'<div class="col dense">'+tag(e.date)+'<h2>'+e.name+'</h2>'+subcap(film(e.f),year(conn))+'</div></div><p>'+e.why+'</p>'+note('Hệ quả',e.after)+btn('event:'+conn,'Đọc hồ sơ '+I('out')),'card mid')+'<div class="arr">'+I('next')+'</div>'+side(children(conn),false)+'</div>'+(related.length?section('Liên hệ chủ đề',muted('Các mốc để so sánh. Chưa có căn cứ coi đây là quan hệ nhân quả trực tiếp.')+'<div class="row wrap" style="margin-top:10px">'+related.map(k=>btn('conn:'+k,E[k].name,'chip','','border-style:dashed')).join('')+'</div>'):'')+muted('Mũi tên chỉ tiền đề hoặc diễn biến tiếp nối. Chọn một thẻ hai bên để đưa mốc đó vào giữa và tiếp tục lần theo câu chuyện.'),btn('road',I('map')+'Bản đồ rút gọn'))
}
function doomNet(){
 const items=spoiler==2?['steve','variant','peggy','thor','reed','wanda']:['sue','franklin','reed','doom05','doom15','tony'],labels=spoiler==2?['Steve','Loki','Peggy','Thor','Reed','Wanda']:['Sue','Franklin','Reed','Doom 2005','Doom 2015','Tony Stark'];
 const xy=[[15,18],[50,9],[85,18],[15,75],[50,84],[85,75]];
 return '<div class="orb"><svg viewBox="0 0 100 100" preserveAspectRatio="none">'+xy.map(([x,y],i)=>'<path d="M50 46L'+x+' '+y+'" stroke="#7afec5" opacity=".58" stroke-width=".45" '+(i>=3&&!(spoiler==2)?'stroke-dasharray="1 1"':'')+'/>').join('')+'</svg>'+items.map((k,i)=>btn('person:'+k,av(k)+'<span class="cap">'+labels[i]+'</span>','node',P[k].name,'left:'+xy[i][0]+'%;top:'+xy[i][1]+'%')).join('')+btn('compare:doom',av('doom')+'<span class="cap">Doom</span>','node center','Victor von Doom','left:50%;top:46%')+'</div>'
}
function doomView(){
 let s='<div class="banner" style="--im:url('+imgSrc('doom')+')"><div>'+tag('Victor von Doom')+'<h2>DOCTOR<br>DOOM</h2></div></div>'+tabs('dtab',['Điện ảnh','Truyện tranh','Doomsday'],dtab);
 if(dtab==0)s+=tag('Earth-828 · Robert Downey Jr.')+doomNet()+muted(spoiler==2?'Các nhân vật trực tiếp liên quan đến kế hoạch của Victor.':'Nét liền nối tới gia đình Richards. Nét đứt dùng để so sánh các phiên bản hoặc diễn viên.')+note('Bắt đầu từ chiếc mặt nạ','Trong First Steps, Sue bước vào phòng và thấy một người lạ bên Franklin. Hãy để ý chiếc mặt nạ trong tay ông. Cảnh này chỉ đặt ra câu hỏi về mối quan tâm của Doom với đứa trẻ.')+eline('visitor')+section('Ba Victor trên màn ảnh',col(['doom05','doom15','doom'].map(k=>line('compare:'+k,P[k].actor+' · '+year(P[k].f),P[k].bio,av(k,53))).join(''),'dense'))+section('Cùng diễn viên, hai vai diễn',muted('Tony Stark và Victor von Doom đều do Robert Downey Jr. thủ vai. Đừng dùng ký ức hoặc quá khứ của Tony để suy ra tiểu sử Victor.')+pills(['tony','franklin','sue','reed']))+btn('follow:doom',I('map')+'Hành trình điện ảnh của Doom','btn primary')+refs(['fs','visitor','hall']);
 if(dtab==1)s+=tag('Comics · Tuyến tham khảo riêng')+note('Fantastic Four #5 · 1962','Stan Lee và Jack Kirby giới thiệu Doom như một đối thủ có thể thách thức Reed Richards cả về trí tuệ lẫn tham vọng.')+section('Từ Latveria đến chiếc mặt nạ','<p>Victor lớn lên trong một gia đình Romani bị đàn áp. Mẹ ông, Cynthia, mất linh hồn vào tay Mephisto. Cha ông, Werner, chết khi bảo vệ con. Khao khát cứu mẹ khiến Victor học cả khoa học lẫn huyền thuật.</p>')+section('Sai số mà Reed nhìn thấy','<p>Ở đại học, Reed cảnh báo về phép tính trong thiết bị liên lạc với thế giới bên kia. Victor phớt lờ và tai nạn để lại sẹo. Ông học cùng các tu sĩ, rèn giáp, mang mặt nạ rồi trở về giành ngôi ở Latveria.</p>')+section('Sức mạnh đến từ đâu?','<p>Giáp hỗ trợ bay, trường lực và vũ khí năng lượng. Robot Doombot thay ông xuất hiện ở nhiều nơi. Phép thuật mở ra những cách đối phó mà kỹ thuật đơn thuần không làm được. Điểm yếu thường là lòng kiêu hãnh, đặc biệt khi phải thừa nhận Reed có lời giải tốt hơn.</p>')+section('God Emperor Doom · Secret Wars (2015)','<p>Cùng Doctor Strange và Molecule Man, Doom giành quyền năng từ Beyonders. Ông chắp những phần còn lại của nhiều thế giới thành Battleworld và cai trị nó. Reed thách thức niềm tin rằng chỉ có Doom mới xứng đáng quyết định vận mệnh tất cả.</p>')+muted('Đọc tiếp · Fantastic Four Annual #2, Doctor Strange & Doctor Doom: Triumph and Torment, Secret Wars (2015) #1–9. Những tình tiết trên thuộc truyện tranh.')+refs(['bio','comic','wars']);
 if(dtab==2)s+=(spoiler<2?btn('shield','<span class="qmark">?</span>Xem tiếp sau Doomsday','btn reveal','Có tiết lộ nội dung Avengers: Doomsday'):'')+note('Bốn câu hỏi khi xem','Reed tin vào điều gì ở khoa học? Loki đang giữ gì? Steve đã chọn cuộc đời nào? Một người sẵn sàng đánh đổi bao nhiêu để giữ gia đình?')+pills(['reed','variant','steve','franklin'])+['visitor','ship','dd','preview','three','truth','fall','end'].filter(available).map(eline).join('')+(spoiler===2?section('Phương tiện và động cơ','<p>Victor từng cùng Reed chế tạo pháo plasma và giữ một trong hai chìa khóa. Ông giết Loki để lấy Trái tim Thế giới (World Heart) của cây thời gian, rồi khai thác niềm tin của Reed để đưa pháo tới ba thế giới. Ông đổ lỗi cho Steve vì vụ nổ từ chuyến du hành của Steve và Peggy tới Earth-828 đã giết vợ con mình, Valeria và Malachi. Mất mát ấy biến mong muốn cứu vãn thành ý muốn nắm toàn quyền: một thế giới duy nhất, Battleworld, do Doom cai trị.</p>')+pills(['thor','variant','steve','peggy','scott'])+refs(['ew','wrap','deaths','fandom']):muted('Các mốc tiếp theo được ẩn theo lựa chọn của bạn.'));
 return s
}
function filters(){
 return '<h2>Lọc dòng thời gian</h2>'+muted('Lọc theo tác phẩm hoặc chọn bản rút gọn để theo dõi các điểm phân nhánh và hội tụ.')+sel('route',opts,filter)+sel('phase',phaseOptions,phase)+sel('kind',[['','Mọi loại tác phẩm'],['movie','Phim điện ảnh'],['series','Loạt phim']],kind)+btn('toggleRoad',I(road?'check':'map')+'Chỉ giữ đường tới Doomsday','btn '+(road?'primary':''),'','','aria-pressed="'+road+'"')+muted(subset().length+' mốc phù hợp'+(who?' · Đang theo dõi '+P[who].name:''))+btn('apply','Xem bản đồ','btn primary')+btn('clearFilters','Xóa mọi bộ lọc')
}
function spPanel(){
 const desc=[['Ẩn tiết lộ','Chỉ hiện các phim trước Doomsday và tóm tắt chính thức.'],['Xem trước','Mở thêm trích đoạn chính thức chiếu kèm đợt tái chiếu Endgame (không lộ kết phim).'],['Toàn bộ','Mở đầy đủ diễn biến, động cơ của Doom, các bước ngoặt và kết phim Avengers: Doomsday.']];
 return '<div class="warnbox"><span class="qmark big">'+(spoiler==2?'✓':'!')+'</span><h2>Cảnh báo tiết lộ nội dung</h2></div><p>Phần tiếp theo kể các diễn biến sau Avengers: Doomsday: động cơ của Doom, các bước ngoặt và kết phim. Nếu chưa xem phim, bạn nên dừng lại ở đây.</p><div class="col dense">'+desc.map(([t,d],i)=>btn('spoiler:'+i,'<div class="grow"><b>'+t+'</b>'+sub(d)+'</div>'+(spoiler==i?I('check'):I('right')),'lineitem'+(spoiler==i?' on':''),'',tone(i==2?'D':i==1?'T':'A'),'aria-pressed="'+(spoiler==i)+'"')).join('')+'</div><div class="row wrap">'+(spoiler<2?btn('spoiler:2','Tôi hiểu, xem tiếp','btn primary'):btn('spoiler:0','Ẩn nội dung tiết lộ','btn'))+btn('back','Để sau','btn')+'</div>'+muted('Bạn có thể đổi lại mức tiết lộ bất cứ lúc nào từ biểu tượng khiên trên thanh đầu trang.')
}
function info(){return '<h2>Cách đọc bản đồ</h2>'+note('Tổng quan','Ba tuyến hội tụ vào chuyên đề Doctor Doom. Năm dưới tên là năm ra mắt của phiên bản trên màn ảnh. Khoảng cách giữa các chân dung không biểu thị số năm.')+muted('Chạm biểu tượng nhóm để mở riêng một tuyến. Hình thoi là mốc phim. Vòng lớn hơn biểu thị vai trò nổi bật trong câu chuyện, không phải sức mạnh. Chữ viết tắt thay cho ảnh chưa có.')+section('Hai trình tự',col('<p><b>Năm phát hành</b> xếp các mốc theo thời điểm khán giả biết đến chúng. Kéo bản đồ hoặc chọn trên bản đồ nhỏ để di chuyển.</p><p><b>Cốt truyện</b> xếp theo diễn biến trong từng tuyến. Các nhánh thay đổi lịch sử X-Men được đọc sau bước ngoặt 1973. TVA và những chuyến du hành không có một năm chung. Không đối chiếu năm bằng vị trí dọc giữa các thế giới.</p>'))+section('Phạm vi dữ liệu',muted('Cập nhật 21/12/2026, sau khi phim ra rạp ngày 18/12/2026 · 66 tác phẩm, 111 hồ sơ và 76 mốc khi mở toàn bộ. Mã Earth gắn với trục chính của nhóm. Cỡ S+ đến C biểu thị mức độ liên quan do người biên soạn đánh giá. Các bản phim Fox, các biến thể và tuyến MCU được chú thích riêng. Danh sách xuất hiện chọn những mốc có ý nghĩa, không tính mọi vai khách mời.'))+section('Nguồn và hình ảnh',refs(['disney','hall','df','l2','fs','visitor','ship','mm'])+muted('Bản tra cứu dành cho người hâm mộ. Các đường sáng trên bản rút gọn nối những mốc nên xem cùng nhau. Chúng không khẳng định quan hệ nhân quả hoặc thời điểm va chạm. Ảnh thuộc các chủ sở hữu tương ứng, lấy từ Disney Movies, Wikimedia và TMDB. Tên phim theo tên phát hành tại Việt Nam, kèm tên gốc. Mỗi mốc ghi tác phẩm gốc và nguồn đối chiếu. Các liên kết cần mạng và có thể tiết lộ nội dung.')+'<details class="source"><summary>Danh mục hình minh họa</summary>'+keys(db.credit).filter(i=>db.credit[i]).map(k=>link(db.films[k]?film(k):((values(P).find(p=>db.crop[p.id]?.[0]==k)||{}).name||k),db.credit[k])).join(' ')+'</details>')+muted('Phím tắt · / tìm kiếm · Esc quay lại · + và − thu phóng · phím mũi tên di chuyển.')}
let sq='';
function searchResults(){let q=sq.trim(),l=q?values(P).filter(p=>matchP(p,q)).map(p=>castline(p.id)).join('')+ids().filter(k=>match([E[k].name,E[k].date,E[k].y,film(E[k].f),filmOrig(E[k].f),E[k].why,E[k].after].join(' '),q)).map(eline).join(''):muted('Gợi ý')+['doom','variant','reed'].map(castline).join('')+['df','mm','visitor','dd'].map(eline).join('');$('#res').innerHTML=l||empty}
let inPop=false;
function syncModalState(){
 const veilOpen=!veil.hidden,pl=$('#player'),plOpen=!!pl;
 $('#root').inert=veilOpen||plOpen;
 if(pl)pl.inert=veilOpen;
 document.body.style.overflow=(veilOpen||plOpen)?'hidden':'';
}
function currentHash(){
 if(screen.length)return '#'+screen.at(-1);
 if($('#player'))return '#player';
 if(tab===1)return chap?'#story:'+(chap+1):'#story';
 if(tab===2)return '#people';
 if(tab===3)return conn&&conn!=='dd'?'#events:'+conn:'#events';
 if(tab===4)return '#trailers';
 return who?'#follow:'+who:filter?'#universe:'+filter:mode===0?'#overview':mode===2?'#chrono':!road?'#release':'';
}
function syncHash(replace=false){
 if(inPop)return;
 const h=currentHash(),cur=location.hash==='#'?'':location.hash;
 if(h===cur)return;
 const url=location.pathname+location.search+h;
 if(replace)history.replaceState(null,'',url);else history.pushState(null,'',url);
}
function show(key,replace=false){
 let [k,id]=key.split(':'),body='',title='Hồ sơ đa vũ trụ',color='D';
 if(k=='person'&&id=='doom'){k='doom';key='doom'}
 if(k=='event'){if(!available(id))return;body=eventView(id);color=E[id].u;title='Sự kiện'}
 if(k=='person'||k=='compare'){if(!P[id])return;body=profile(id);title='Hồ sơ nhân vật';color=P[id].u}
 if(k=='search'){title='Tìm trong đa vũ trụ';body=input('searchAll','Nhân vật, diễn viên, phim, sự kiện…',sq)+'<div class="col dense" id="res"></div>'}
 if(k=='info'){body=info();title='Cách đọc bản đồ'}if(k=='doom'){body=doomView();title='Chuyên đề Doctor Doom'}
 if(k=='shield'){body=spPanel();title='Tiết lộ nội dung'}if(k=='filters'){body=filters();title='Lọc dòng thời gian'}
 if(!body)return;
 if(!screen.length)restoreFocus=document.activeElement;
 if(!replace)screen.push(key);else if(screen.length)screen[screen.length-1]=key;else screen.push(key);
 veil.hidden=false;syncModalState();aside.setAttribute('aria-label',title);aside.style.setProperty('--a',U[color][1]);aside.innerHTML='<div class="bar row between">'+(screen.length>1?ic('back','back','Quay lại'):'')+tag(title)+ic('close','x','Đóng')+'</div>'+col(body,'inside');aside.scrollTop=0;aside.focus({preventScroll:true});if(k=='search'){searchResults();$('#searchAll').focus()}
 syncHash(replace);
}
function closePane(){if(veil.hidden&&!screen.length)return;veil.hidden=true;screen=[];aside.innerHTML='';syncModalState();if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});syncHash(false)}
function back(){screen.pop();if(screen.length)show(screen.at(-1),true);else closePane()}
function draw(top=true){header();[mapPage,storyPage,peoplePage,connectionPage,filmsPage][tab]();if(top)window.scrollTo(0,0)}
function clearMap(){mode=0;kind=phase=filter=who=focus='';road=false;zoom=1;tx=ty=0}
function openMap(type,id=''){closePane();clearMap();tab=0;mode=1;if(type=='reset'||type=='road')road=true;if(type=='overview')mode=0;if(type=='follow')who=id;if(type=='universe')filter=id;if(type=='locate'){filter=E[id].u;focus=id}draw();syncHash(false)}
let hideNote;
function toast(t){let n=$('#note');n.textContent=t;n.hidden=false;clearTimeout(hideNote);hideNote=setTimeout(()=>n.hidden=true,2700)}
async function action(key){
 const [k,id]=key.split(':'),i=+id;
 if(['doom','person','event','info','shield','filters','compare','search'].includes(k)){if(k=='search')sq='';if(k=='doom'||id=='doom')dtab=0;show(key);return}
 if(k=='player'){closePane();return player()}if(k=='close')return closePane();if(k=='back')return back();
 if(k=='nav'){closePane();if(i===0){clearMap();mode=1;road=true}tab=i;draw();syncHash(false);return}
 if(k=='trailer'){openTrailer(id,film(id));return}
 if(k=='dtab'){dtab=i;show('doom',true);return}
 if(k=='spoiler'){
 spoiler=i;if(!available(conn))conn='dd';screen=screen.filter(s=>!s.startsWith('event:')||available(s.split(':')[1]));draw(false);back();toast(i==2?'Đã mở toàn bộ nội dung sau Doomsday':i==1?'Đã mở mức Xem trước (trích đoạn chính thức)':'Đã ẩn nội dung sau Doomsday');return}
 if(k=='mode'||k=='view'){if(k=='view'&&i===0)return openMap('road');const m=k=='view'?i-1:i;if(!m)clearMap();mode=m;road=false;zoom=1;tx=ty=0;mapPage();syncHash(true);return}
 if(k=='toggleRoad'){road=!road;if(!tab)mapPage();show('filters',true);return}
 if(k=='clearFilters'){filter=phase=kind=who=focus='';road=true;mode=1;zoom=1;tx=ty=0;if(!tab)mapPage();show('filters',true);toast('Đã đặt lại mọi bộ lọc');return}
 if(k=='apply'){closePane();mode=mode||1;zoom=1;tx=ty=0;mapPage();syncHash(true);return}
 if(['reset','road','overview','follow','universe','locate'].includes(k))return openMap(k,id);
 if(k=='in'||k=='out')return scaleAt(zoom*(k=='in'?1.3:1/1.3));
 if(k=='zoom100')return scaleAt(1);
 if(k=='fit'){const fitAll=Math.min(W/WW,H/HH),target=fitAll<.36?clamp((H-16)/HH,.45,1):fitAll;if(Math.abs(zoom-target)<.02){zoom=1;tx=ty=0}else{zoom=target;tx=fitAll<.36?0:(W-WW*zoom)/2;ty=(H-HH*zoom)/2}transform();return}
 if(k=='full'){try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen()}catch{toast('Trình duyệt này không hỗ trợ toàn màn hình.')}return}
 if(k=='conn'){closePane();tab=3;conn=id;draw();syncHash(false);return}
 if(k=='chapter'||k=='read'){if(k=='chapter')chap=i;else read=i;storyPage();window.scrollTo(0,0);syncHash(k=='read');return}
 if(k=='watch'){watch=i;filmsPage();return}if(k=='unseen'){notSeen=!notSeen;filmResults();return}
 if(k=='seen'){seen[id]=!seen[id];try{localStorage.setItem('avengers-watch-v2',JSON.stringify(seen))}catch{toast('Tiến độ chỉ được lưu trong phiên này.')}if(tab===4)filmResults();if(screen.length){let y=aside.scrollTop;show(screen.at(-1),true);aside.scrollTop=y}return}
}
document.addEventListener('click',e=>{if(e.target===veil)return closePane();let el=e.target.closest('[data-k]');if(el)action(el.dataset.k)});
document.addEventListener('input',e=>{let {id,value:v}=e.target;if(id=='searchAll'){sq=v;searchResults()}if(id=='pquery'){search=v;peopleResults()}if(id=='filmq'){watchq=v;filmResults()}});
document.addEventListener('change',e=>{let {id,value:v}=e.target;switch(id){case'pu':univ=v;return peopleResults();case'tier':tier=v;return peopleResults();case'route':filter=v;who='';break;case'phase':phase=v;break;case'kind':kind=v;break;case'conn':conn=v;connectionPage();syncHash(false);return;case'wu':wu=v;return filmResults();case'wt':wt=v;return filmResults();case'wp':wp=v;return filmResults();default:return}if(!tab)mapPage();show('filters',true)});
document.addEventListener('keydown',e=>{if(e.key=='Escape'&&screen.length){e.preventDefault();back();return}if(e.target.matches('input,select'))return;if(e.key=='/'){e.preventDefault();action('search')}if(screen.length||tab)return;
 let steps={ArrowDown:[0,-110],ArrowUp:[0,110],ArrowLeft:[110,0],ArrowRight:[-110]};if(steps[e.key]){e.preventDefault();tx+=steps[e.key][0];ty+=steps[e.key][1]||0;transform()}if('+-='.includes(e.key)&&!e.ctrlKey&&!e.metaKey)action(e.key=='-'?'out':'in')});
let renderTimer;window.addEventListener('resize',()=>{clearTimeout(renderTimer);renderTimer=setTimeout(()=>{stars();if(!tab)mapPage()},110)});
stars();draw();

function player(){hover.hidden=true;openPlayer({card:personCard,spoiler:()=>spoiler,setSpoiler:n=>{spoiler=n;if(!available(conn))conn='dd';header()},open:key=>{if(key.startsWith('person:')&&key.endsWith(':doom')){dtab=0}show(key)},syncModal:syncModalState,onClose:()=>syncHash(false)});syncHash(false)}
function applyHash(){
 inPop=true;
 try{
  const raw=decodeURIComponent(location.hash.slice(1));
  if(!raw){closePlayer();closePane();clearMap();tab=0;mode=1;road=true;draw();return}
  if(raw==='player'){closePane();if(!$('#player'))player();return}
  const [k,id='']=raw.split(':');
  if(['doom','person','event','info','shield','filters','compare','search'].includes(k)){
   if((k==='person'||k==='compare')&&!P[id])return;
   if(k==='event'&&!available(id))return;
   if(screen.length>1&&screen.at(-2)===raw){screen.pop();show(raw,true)}
   else{screen=[];show(raw)}
   return;
  }
  closePlayer();closePane();
  if(k==='story'){tab=1;chap=clamp((+id||1)-1,0,db.story.length-1);draw()}
  else if(k==='people'){tab=2;draw()}
  else if(k==='events'){tab=3;conn=available(id)?id:'dd';draw()}
  else if(k==='trailers'){tab=4;draw()}
  else if(k==='overview')openMap('overview');
  else if(k==='release'){clearMap();tab=0;mode=1;road=false;draw()}
  else if(k==='chrono'){clearMap();tab=0;mode=2;road=false;draw()}
  else if(k==='follow'&&P[id])openMap('follow',id);
  else if(k==='universe'&&U[id])openMap('universe',id);
 }finally{inPop=false}
}
window.addEventListener('popstate',()=>{if(closeTrailer())return;applyHash()});
/* Thẻ xem nhanh khi rê chuột vào chân dung nhân vật. */
const hover=document.createElement('div');hover.id='hovercard';hover.hidden=true;hover.setAttribute('role','tooltip');document.body.append(hover);
const doomCard=[{bio:'Victor von Doom của Earth-828, thiên tài khoa học ngang Reed Richards. Lần đầu xuất hiện ở cảnh giữa danh đề Bộ Tứ Siêu Đẳng: Bước Đi Đầu Tiên (2025): ông ngồi bên bé Franklin, tay cầm chiếc mặt nạ kim loại.',power:'Theo truyện tranh: khoa học, bộ giáp và phép thuật. Phim chỉ tiết lộ nguồn sức mạnh của ông trong Doomsday (mở mức tiết lộ Toàn bộ).'},{bio:'Victor von Doom của Earth-828, từng cùng Reed chế tạo pháo plasma. Ông đổ lỗi cho Steve về vụ nổ đã giết vợ con mình là Valeria và Malachi, rồi muốn tự tay định đoạt mọi thế giới.',power:'Trí tuệ và bộ giáp; pháo plasma cùng Reed chế tạo (ông giữ một trong hai chìa khóa); Trái tim Thế giới lấy được sau khi giết Loki. Dùng James làm vật hiến tế, ông hợp nhất Earth-616 và Earth-828 thành Battleworld.'}];
function personCard(k,when){
 let p=P[k];if(!p)return '';if(k==='doom')p={...p,...doomCard[spoiler==2?1:0]};const f=p.f&&db.films[p.f]?p.f:'',fy=f&&E[f]?E[f].y:'';
 const first=f?'<div class="hc-row"><span>Xuất hiện đầu</span><b>'+film(f)+(fy?' · '+fy:'')+'</b></div>':'';
 return '<div class="hc" style="'+tone(p.u)+'"><div class="hc-top"><span class="avatar" style="'+tone(p.u)+';--d:64px">'+face(k,when)+'</span><div><div class="hc-tag">'+U[p.u][0]+' · '+U[p.u][2]+'</div><h4>'+p.name+'</h4><p>'+(p.real&&p.real!==p.name?p.real+' · ':'')+p.actor+'</p></div></div>'+first+'<p class="hc-bio">'+p.bio+'</p>'+(p.power?'<p class="hc-power"><b>Năng lực</b> '+p.power+'</p>':'')+'<p class="hc-more">Bấm để mở hồ sơ</p></div>'}
function placeCard(x,y){const r=hover.getBoundingClientRect(),m=12;let l=x+18,t=y+18;if(l+r.width>innerWidth-m)l=x-r.width-18;if(t+r.height>innerHeight-m)t=Math.max(m,innerHeight-r.height-m);hover.style.left=Math.max(m,l)+'px';hover.style.top=t+'px'}
let hoverKey='';
document.addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return;
 const el=e.target.closest?.('[data-who]');
 if(!el||!P[el.dataset.who]){if(hoverKey){hover.hidden=true;hoverKey=''}return}
 const key=el.dataset.who+'@'+(el.dataset.when||'');
 if(key!==hoverKey){hoverKey=key;hover.style.setProperty('--a',U[P[el.dataset.who].u][1]);hover.innerHTML=personCard(el.dataset.who,el.dataset.when?+el.dataset.when:undefined);hover.hidden=false}
 placeCard(e.clientX,e.clientY)},{passive:true});
document.addEventListener('pointerdown',()=>{hover.hidden=true;hoverKey=''},true);
if(new URLSearchParams(location.search).has('play'))player();else if(location.hash.length>1)applyHash();
