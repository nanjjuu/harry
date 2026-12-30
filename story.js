/* 이야기 장면(견본). 관리자실의 이야기 작업실을 열거나 주소 뒤에 ?story 를 붙였을 때만 불러와요.
   스타듀밸리의 이벤트처럼 도트 방에서 캐릭터가 걷고 말해요. 보던 화면 위에 덮여 열리고, 끝나면 그대로 돌아가요.
   장면은 글로 된 대본을 parse()가 읽어서 만들어요. 대본 쓰는 법은 sample()과 이야기 작업실(story-desk.js)에 있어요.
   여기 대사는 느낌을 보려고 넣은 임시 문장이에요. 진짜 대본은 이 파일에 적으면 안 돼요. 누구나 열어볼 수 있어요. */
(()=>{
const K=window.StoryKit,W=320,H=200;if(!K||!document.createElement('canvas').getContext)return;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 표정: 꾸민 얼굴에서 눈, 눈썹, 입만 잠깐 바꿔요
const FACE={기본:{},미소:{eyes:3,mouth:1},놀람:{eyes:0,brow:2,mouth:2,o:1},의심:{eyes:2,brow:3,mouth:3}};
const face=(p,x)=>{const {o,...v}=FACE[x]||{};return `<svg viewBox="3 3 43 43" shape-rendering="crispEdges" aria-hidden="true">${K.rects({...p,...v})}${o?'<path fill="#8a3a36" d="M23 33h3v4h-3z"/><path fill="#5a1f22" d="M24 34h1v2h-1z"/>':''}</svg>`};

/* ───────── 도서관 그림 ───────── */
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const BOOK=['#8d3b2a','#b0562c','#4a5b86','#33415f','#5c7a45','#c08a3e','#6d2b2f','#7a6a8c','#d8b98a'];
function shelf(g,x,y,seed){const r=rnd(seed*7919+3),R=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};K.spr(g,'case0',x,y);
 for(const [a,b,w,h] of [[3,13,11,11],[17,13,12,11],[32,13,11,11],[3,28,17,9],[3,39,17,7],[24,28,19,5],[24,35,19,5],[24,42,19,4]])for(let i=a;i<a+w-1;){const n=r()<.35?1:2,t=Math.min(h-1,h-(r()*h*.4|0)),c=BOOK[r()*BOOK.length|0];if(r()<.1){i+=2;continue}
  R(i,b+h-t,n,t,c);if(n===2)R(i,b+h-t,1,t,'rgba(255,240,200,.18)');if(t>5&&r()<.5)R(i,b+h-t+2,n,1,'#e2b665');i+=n}}
function backdrop(){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),R=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h)};
 R(0,0,W,H,'#120b12');for(let y=62;y<H;y+=32)for(let x=0;x<W;x+=16)K.spr(g,'fl_dark',x,y);
 for(let x=0;x<W;x+=32)K.spr(g,'wall_wood',x,14);R(0,10,W,4,'#410909');R(0,11,W,2,'#6b2a1a');
 [4,50,96,178,224,270].forEach((x,i)=>shelf(g,x,13,i+1));
 // 달이 보이는 아치창
 R(143,12,34,50,'#2a1512');for(let i=0;i<9;i++)R(147+(i<4?4-i:0),16+i,26-(i<4?8-i*2:0),1,'#1d2a55');R(147,25,26,30,'#1d2a55');R(147,40,26,15,'#2b3d72');
 for(const [x,y] of [[150,30],[155,22],[169,34],[166,44],[152,46]])R(x,y,1,1,'#fff4cf');
 g.fillStyle='#fff1c4';g.beginPath();g.arc(166,26,4.2,0,7);g.fill();R(159,16,2,39,'#5a2a1c');R(147,34,26,2,'#5a2a1c');R(145,55,30,3,'#8a4a2a');
 R(0,64,W,2,'rgba(20,4,8,.45)');
 for(const x of [112,160])K.spr(g,'rug_o',x,104);for(const x of [112,160])K.spr(g,'rug_o',x,134);
 R(0,60,4,H,'#410909');R(W-4,60,4,H,'#410909');return c}
// 여럿을 앞뒤 순서대로 겹쳐 그려요. [바닥 y, 그리기]
const PROPS=[[88,(g)=>K.spr(g,'plant_e',6,59)],[88,(g)=>K.spr(g,'plant_e',298,59)],
 [142,(g)=>{g.fillStyle='rgba(0,0,0,.3)';g.fillRect(16,140,46,4);shelf(g,16,90,21)}],[142,(g)=>{g.fillStyle='rgba(0,0,0,.3)';g.fillRect(258,140,46,4);shelf(g,258,90,22)}],
 [122,(g)=>{K.spr(g,'table',136,90);K.spr(g,'bstack',141,82);K.spr(g,'books_r',156,83);K.spr(g,'candle',173,79)}],
 [100,(g)=>K.spr(g,'lamp',92,70)],[100,(g)=>K.spr(g,'lamp',216,70)],[186,(g)=>K.spr(g,'stand',30,166)],[186,(g)=>K.spr(g,'bstack2',33,158)]];
const LAMPS=[[176,78,62,1],[98,76,46],[222,76,46]];

/* ───────── 머리 위 표시 ───────── */
const BUB={'!':['.xx.','.xx.','.xx.','....','.xx.'],'?':['xxx.','..xx','.xx.','....','.xx.'],'…':['.....','.....','x.x.x','.....','.....'],'♪':['..xx','..x.','..x.','xxx.','xxx.']},BC={'!':'#c0392b','?':'#33415f','…':'#4a3528','♪':'#7a4a8c'};
function bubble(g,x,y,m,t){const up=Math.min(1,t/140),b=Math.round((1-up)*4-(t<300?Math.sin(t/300*Math.PI)*3:0)),a=BUB[m],w=a[0].length;x=Math.round(x)-6;y=Math.round(y)-14+b;
 g.fillStyle='#2b1a14';g.fillRect(x,y-1,13,13);g.fillRect(x-1,y,15,11);g.fillStyle='#fff6df';g.fillRect(x,y,13,11);g.fillStyle='#2b1a14';g.fillRect(x+5,y+12,3,1);g.fillRect(x+6,y+13,1,1);g.fillStyle='#fff6df';g.fillRect(x+6,y+11,1,1);
 g.fillStyle=BC[m];a.forEach((r,j)=>[...r].forEach((c,i)=>{if(c==='x')g.fillRect(x+6-(w>>1)+i,y+3+j,1,1)}))}

/* ───────── 장면 재생 ───────── */
let live=null;
// 뒤로 가기는 이야기만 닫아요. 보던 화면은 그대로예요 (index.html의 onBack이 불러요)
K.close=()=>live?(live.close(),true):K.desk?(K.desk(),true):false;
class Stop extends Error{}
// steps 장면 동작들, cast 나오는 사람들, from 이 줄부터 보기, onEnd 닫힌 뒤 할 일
function open({steps,cast,from=0,endNote,backLabel='보던 화면으로 돌아가기',onEnd}){if(live)return;const args=arguments[0],who={},picked=[],before=document.activeElement;
 const box=el('div','story',`<canvas></canvas><div class="s-veil"></div><p class="s-only" hidden><i></i>나만 본 장면</p>
  <div class="s-title"><small></small><b></b></div><button class="s-skip" type="button">건너뛰기</button>
  <div class="s-talk" hidden><div class="s-text"><strong></strong><p aria-live="polite"></p><span class="s-next" aria-hidden="true"></span></div><div class="s-face"></div></div>
  <div class="s-pick" hidden></div><div class="s-end" hidden></div>`);
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','이야기 장면');box.tabIndex=-1;document.body.append(box);document.body.classList.add('in-story');
 const $=q=>box.querySelector(q),cv=$('canvas'),g=cv.getContext('2d'),back=backdrop(),dark=document.createElement('canvas');dark.width=W;dark.height=H;const dg=dark.getContext('2d');
 const st=live={box,night:.58,want:.58,cam:[160,110],look:null,fast:false,dead:false,book:null,spark:null,step:null,at:{}};
 let last=performance.now(),raf=0;const dust=Array.from({length:22},(_,i)=>{const r=rnd(i*331+17);return [r()*W,r()*H,r()*6.28,.3+r()*.7]});
 cast.forEach(p=>who[p.name]={p,art:K.art(p),x:160,y:226,dir:1,step:0,to:null,mark:null,on:false});
 function draw(now){raf=requestAnimationFrame(draw);const dt=Math.min(50,now-last)/16.67;last=now;
  for(const k in who){const a=who[k];if(!a.to)continue;const [tx,ty]=a.to[0],dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy),v=(a.run?1.9:1.05)*dt;if(d<=v){a.x=tx;a.y=ty;a.to.shift();if(!a.to.length){a.to=null;a.done?.()}}else{a.x+=dx/d*v;a.y+=dy/d*v;a.step+=dt;a.dir=Math.abs(dx)>Math.abs(dy)?dx<0?2:3:dy<0?1:0}}
  const dpr=Math.min(2,devicePixelRatio||1),vw=box.clientWidth,vh=box.clientHeight,pw=Math.round(vw*dpr),ph=Math.round(vh*dpr);if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
  const k=Math.min(Math.max(vw/W,vh/H),vw/152)*dpr,vis=[pw/k,ph/k],f=st.look?[who[st.look].x,who[st.look].y-8]:[160,112],e=calm()?1:1-Math.pow(.93,dt);st.cam[0]+=(f[0]-st.cam[0])*e;st.cam[1]+=(f[1]-st.cam[1])*e;
  const cx=vis[0]>=W?(W-vis[0])/2:Math.max(0,Math.min(W-vis[0],st.cam[0]-vis[0]/2)),cy=vis[1]>=H?-(vis[1]-H)*.3:Math.max(0,Math.min(H-vis[1],st.cam[1]-vis[1]/2));
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#0b0710';g.fillRect(0,0,pw,ph);g.setTransform(k,0,0,k,-cx*k,-cy*k);g.imageSmoothingEnabled=false;g.save();g.beginPath();g.rect(0,0,W,H);g.clip();g.drawImage(back,0,0);
  const E=PROPS.map(([y,fn])=>[y,()=>fn(g)]);
  for(const n in who){const a=who[n];if(!a.on)continue;E.push([a.y,()=>{const x=Math.round(a.x),y=Math.round(a.y),mv=!!a.to,bob=mv&&Math.floor(a.step/7)%2?1:0;g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x-6,y-1,12,3);g.fillRect(x-4,y-2,8,5);
   const [rw,pal]=K.pose(a.art,a.dir,a.step,bob);rw.forEach((s,j)=>{for(let i=0;i<s.length;i++){const c=pal[s[i]];if(c){g.fillStyle=c;g.fillRect(x-7+i,y-22-bob+j,1,1)}}})}])}
  if(st.book){const b=st.book,t=Math.min(1,(now-b.t)/520),y=66+34*t*t-(t===1?0:0);E.push([t===1?100:70,()=>{g.save();g.translate(196,y);g.rotate(calm()?0:t*4.7);K.spr(g,'bstack',-5,-7);g.restore()}])}
  E.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
  if(st.spark){const s=Math.floor(now/160)%4,[x,y]=st.spark;g.fillStyle='#ffe58a';g.fillRect(x,y,4,2);g.fillRect(x+3,y-1,2,4)}
  // 어둠을 깔고 불빛이 닿는 곳만 걷어내요
  st.night+=(st.want-st.night)*(calm()?1:1-Math.pow(.92,dt));dg.globalCompositeOperation='source-over';dg.clearRect(0,0,W,H);dg.fillStyle=`rgba(9,8,34,${st.night})`;dg.fillRect(0,0,W,H);dg.globalCompositeOperation='destination-out';
  const fl=calm()?0:Math.sin(now/130)*1.6+Math.sin(now/57),on=st.candle===false?LAMPS.filter(l=>!l[3]):LAMPS,L=st.want>.85?[]:on;
  const pool=(x,y,r,a)=>{const q=dg.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,`rgba(0,0,0,${a})`);q.addColorStop(.55,`rgba(0,0,0,${a*.55})`);q.addColorStop(1,'rgba(0,0,0,0)');dg.fillStyle=q;dg.fillRect(x-r,y-r,r*2,r*2)};
  L.forEach(([x,y,r])=>pool(x,y,r+fl+14,.95));pool(160,40,40,.5);for(const n in who)if(who[n].on)pool(who[n].x,who[n].y-10,20,.42);g.drawImage(dark,0,0);
  g.globalCompositeOperation='lighter';L.forEach(([x,y,r])=>{const q=g.createRadialGradient(x,y,1,x,y,r+fl);q.addColorStop(0,'rgba(255,176,84,.42)');q.addColorStop(1,'rgba(255,150,60,0)');g.fillStyle=q;g.fillRect(x-r-4,y-r-4,r*2+8,r*2+8)});
  g.fillStyle='rgba(120,150,255,.05)';g.beginPath();g.moveTo(147,30);g.lineTo(173,30);g.lineTo(206,150);g.lineTo(126,150);g.fill();
  if(!calm())for(const d of dust){d[2]+=.01*dt;d[1]-=.05*d[3]*dt;if(d[1]<20)d[1]=H-10;g.fillStyle=`rgba(255,220,150,${.12+.12*Math.sin(d[2]*3)})`;g.fillRect(Math.round(d[0]+Math.sin(d[2])*6),Math.round(d[1]),1,1)}
  if(st.spark){const s=.5+.5*Math.sin(now/200),[x,y]=st.spark;g.fillStyle=`rgba(255,240,170,${s})`;g.fillRect(x+1,y-4,1,9);g.fillRect(x-3,y,9,1)}
  g.globalCompositeOperation='source-over';for(const n in who){const a=who[n];if(a.on&&a.mark&&now-a.mark[1]<1300)bubble(g,a.x,a.y-24,a.mark[0],now-a.mark[1])}
  g.restore()}
 raf=requestAnimationFrame(draw);
 if(args.record){
  const exit=el('button','ch-exit','수첩으로');exit.type='button';exit.dataset.end='1';box.append(exit);
 }
 /* 한 동작이 끝날 때까지 기다려요. 건너뛰면 바로 끝나고, 닫으면 멈춰요 */
 const hold=ms=>new Promise((ok,no)=>{if(st.dead)return no(new Stop);if(st.fast)return ok();const t=setTimeout(done,ms);function done(){clearTimeout(t);st.go=st.halt=null;ok()}st.go=done;st.halt=()=>{clearTimeout(t);no(new Stop)}});
 const talk=$('.s-talk'),txt=$('.s-text p'),nm=$('.s-text strong'),fc=$('.s-face');
 const line=(name,html,text,cls='')=>new Promise((ok,no)=>{if(st.dead)return no(new Stop);if(st.fast)return ok();talk.className='s-talk '+cls;talk.hidden=false;nm.textContent=name;nm.hidden=!name;fc.innerHTML=html;fc.hidden=!html;
  const ch=[...text],end=calm()?ch.length:0;let i=end;txt.innerHTML='';const seen=el('span'),rest=el('span','s-rest',esc(text));txt.append(seen,rest);const put=()=>{seen.textContent=ch.slice(0,i).join('');rest.textContent=ch.slice(i).join('');talk.classList.toggle('full',i>=ch.length)};put();
  const t=setInterval(()=>{if(i<ch.length){i++;put()}},30),fin=f=>{clearInterval(t);st.tap=st.go=st.halt=null;f()};st.tap=()=>{if(i<ch.length){i=ch.length;put()}else fin(ok)};st.go=()=>fin(ok);st.halt=()=>fin(()=>no(new Stop))});
 const hush=()=>{talk.hidden=true};
 const D={
  secret(flag){hush();$('.s-only').hidden=!flag;box.classList.toggle('alone',flag)},
  async question(prompt){
   hush();st.fast=st.ahead=false;
   const panel=$('.s-pick'),roll=prompt.kind==='roll';
   async function choose(html){
    if(st.dead)throw new Stop;
    panel.innerHTML=html;panel.hidden=false;panel.querySelector('button').focus({preventScroll:true});
    const value=await new Promise((ok,no)=>{st.choose=ok;st.halt=()=>no(new Stop)});
    st.choose=st.halt=null;return value;
   }
   const button=(i,t)=>'<button type="button" data-i="'+i+'">'+esc(t)+'</button>';
   let i;
   if(roll)i=await choose('<div class="ch-ask">'+esc(prompt.name)+' 판정 · '+(prompt.threshold??50)+' 이하가 나오면 성공<br>한 번만 굴릴 수 있어요.</div>'+button(0,'주사위 굴리기'));
   else for(;;){
    i=await choose(prompt.options.map((o,j)=>button(j,o.label)).join(''));
    const o=prompt.options[i],info=o.effect?args.record.scope(o.effect):'한 번 정하면 되돌릴 수 없어요.';
    const yes=await choose('<div class="ch-ask">'+esc(o.label)+'<br>'+esc(info)+'</div>'+button(1,'이대로 확정')+button(0,'다시 고르기'));
    if(yes)break;
   }
   panel.innerHTML='<div class="ch-ask">기록하는 중…</div>';
   const next=await args.record.decide(prompt.turn,i);
   if(st.dead)throw new Stop;
   panel.hidden=true;box.focus({preventScroll:true});await run(next);
  },
  async walk(...m){hush();const run=m.at(-1)==='뛰기'&&m.pop();await Promise.all(m.map(([k,...path])=>new Promise((ok,no)=>{const a=who[k];if(!path.length)return ok();a.on=true;a.run=!!run;const end=path.at(-1);if(st.dead)return no(new Stop);if(st.fast||calm()){[a.x,a.y]=end;a.dir=a.y>200?0:1;a.to=null;return ok()}a.to=path.map(p=>[...p]);a.done=ok})));if(st.dead)throw new Stop},
  // 등장, 이동, 퇴장. 책상은 돌아서 가고, 같은 자리에 누가 있으면 옆에 서요
  async go(list){st.look=null;const taken=[];const m=list.map(([k,how,to])=>{const a=who[k];if(how==='퇴장')return a.on?[k,[Math.max(130,Math.min(190,a.x)),Math.max(a.y,150)],[160,232]]:[k];
    let [x,y]=SPOT[to];const busy=()=>[...Object.values(who).filter(o=>o!==a&&o.on&&!list.some(l=>who[l[0]]===o)).map(o=>[o.x,o.y]),...taken].some(([p,q])=>Math.abs(p-x)<15&&Math.abs(q-y)<10);for(let i=0;i<8&&busy();i++)x+=x<160?-19:19;taken.push([x,y]);
    if(!a.on){a.x=Math.max(120,Math.min(200,x));a.y=226}
    const hit=(p,q)=>{for(let i=1;i<20;i++){const u=p[0]+(q[0]-p[0])*i/20,v=p[1]+(q[1]-p[1])*i/20;if(u>128&&u<194&&v>97&&v<129)return true}return false};
    if(!hit([a.x,a.y],[x,y]))return [k,[x,y]];const sx=(a.x+x)/2<161?120:202;return [k,...(a.x>128&&a.x<194?[[sx,Math.max(a.y,134)]]:[]),[sx,y],[x,y]]});
   if(list.every(l=>l[1]==='퇴장'))m.push('뛰기');await D.walk(...m);for(const [k,how] of list)if(how==='퇴장')who[k].on=false},
  look(k,d){hush();who[k].dir={앞:0,뒤:1,왼쪽:2,오른쪽:3}[d]},
  mark(k,m){hush();if(!st.fast)(k==='모두'?Object.values(who).filter(a=>a.on):[who[k]]).forEach(a=>a.mark=[m,performance.now()])},
  say(k,x,t){st.look=who[k].on?k:null;const me=who[k];if(me.on)for(const o of Object.values(who))if(o!==me&&o.on&&!o.to&&Math.abs(o.x-me.x)>8)o.dir=o.x<me.x?3:2;if(me.dir===1)me.dir=0;return line(who[k].p.name,face(who[k].p,x),t)},
  note(t){return line('','',t,'note')},
  async only(steps){hush();$('.s-only').hidden=false;box.classList.add('alone');await hold(700);await run(steps);box.classList.remove('alone');$('.s-only').hidden=true},
  light(v,candle){hush();st.want=v;st.candle=candle},drop(){hush();st.look=null;if(!st.book)st.book={t:performance.now()-(st.fast?999:0)}},spark(p){hush();st.spark=p},wait:hold,see(k){hush();st.look=k||null},
  async title(a,b){const t=$('.s-title');t.querySelector('small').textContent=a;t.querySelector('b').textContent=b;box.classList.add('titled');await hold(2300);box.classList.remove('titled');await hold(500)},
  async pick(list){hush();if(st.ahead)return run(list[toward(list.map(l=>l[1]))][1]);st.fast=st.ahead=false;const p=$('.s-pick');p.innerHTML=list.map(([t],i)=>`<button type="button" data-i="${i}">${esc(t)}</button>`).join('');p.hidden=false;p.querySelector('button').focus({preventScroll:true});
   const i=await new Promise((ok,no)=>{if(st.dead)return no(new Stop);st.choose=ok;st.halt=()=>no(new Stop)});st.choose=st.halt=null;p.hidden=true;box.focus({preventScroll:true});picked.push(list[i][0]);await run(list[i][1])},
  // 판정: 100면 주사위. 지금은 50 이하면 성공이에요
  async roll(name,good,bad){hush();if(st.ahead)return run([good,bad][toward([good,bad])]);st.fast=st.ahead=false;const p=$('.s-pick');p.innerHTML=`<p class="s-roll">✷ ${esc(name)} 판정 ✷</p><button type="button" data-i="0">주사위 굴리기</button>`;p.hidden=false;p.querySelector('button').focus({preventScroll:true});
   await new Promise((ok,no)=>{if(st.dead)return no(new Stop);st.choose=ok;st.halt=()=>no(new Stop)});st.choose=st.halt=null;const n=args.forceRoll||1+Math.floor(Math.random()*100),win=n<=50;p.innerHTML=`<p class="s-roll">✷ ${esc(name)} 판정 ✷</p><b class="s-dice" role="status"></b>`;const b=p.querySelector('b');box.focus({preventScroll:true});
   if(!calm())for(let i=0;i<9;i++){b.textContent=1+Math.floor(Math.random()*100);await hold(70)}b.innerHTML=`${n}<small>${win?'성공':'실패'}</small>`;await hold(1300);p.hidden=true;picked.push(`${name} 판정 ${win?'성공':'실패'}`);await run(win?good:bad)},
  async fade(){hush();box.classList.add('out');await hold(900)}};
 async function run(steps){for(const step of steps){const [k,...a]=step;if(st.dead)throw new Stop;if(st.ahead&&step.line>=from)st.fast=st.ahead=false;if(args.record&&!st.fast&&['say','note'].includes(k))args.record.mark(step.line);await D[k](...a)}}
 // 고른 줄까지 건너뛸 때는 그 줄이 있는 갈래로 저절로 들어가요
 const reach=q=>q.some(s=>s.line>=from||s[0]==='only'&&reach(s[1])||s[0]==='pick'&&s[1].some(l=>reach(l[1]))||s[0]==='roll'&&(reach(s[2])||reach(s[3]))),toward=b=>Math.max(0,b.findIndex(reach));
 const close=st.close=()=>{if(st.dead)return;st.dead=true;st.halt?.();for(const k in who)who[k].done?.();cancelAnimationFrame(raf);removeEventListener('keydown',key,true);document.body.classList.remove('in-story');box.classList.add('bye');setTimeout(()=>box.remove(),calm()?0:350);live=null;before?.focus?.({preventScroll:true});owl();onEnd?.()};
 const skip=()=>{if(st.choose||!$('.s-end').hidden)return;st.fast=true;for(const k in who){const a=who[k];if(a.to){[a.x,a.y]=a.to.at(-1);a.to=null;a.done?.()}}st.go?.()};
 function key(e){e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();return close()}if(e.key==='Tab'){const b=[...box.querySelectorAll('button')].filter(x=>x.offsetParent);if(!b.length)return;e.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();return}
  if(st.choose&&/^Arrow/.test(e.key)){e.preventDefault();const b=[...$('.s-pick').querySelectorAll('button')],i=b.indexOf(document.activeElement);b[(i+(/Up|Left/.test(e.key)?-1:1)+b.length)%b.length].focus();return}
  if((e.key===' '||e.key==='Enter')&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)st.tap?.()}}
addEventListener('keydown',key,true);
 box.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return st.tap?.();if(b.matches('.s-skip'))return skip();if(b.dataset.i)return st.choose?.(+b.dataset.i);if(b.dataset.end==='again'&&args.record){close();args.record.replay();return}if(b.dataset.end==='again'){close();setTimeout(()=>open(args),calm()?0:360)}else if(b.dataset.end)close()});
 box.focus({preventScroll:true});
 st.ahead=st.fast=from>0;
 (async()=>{try{await run(steps);if(st.dead)throw new Stop;if(args.record){await args.record.finish();if(st.dead)throw new Stop;$('.ch-exit').hidden=true}st.fast=false;await D.fade();$('.s-skip').hidden=true;const e=$('.s-end');e.innerHTML=`<small>장면 끝</small><b>${esc(args.record?'기록을 확인했어요':picked.join(', ')||'다 봤어요')}</b><p>${esc(endNote||'')}</p><button type="button" data-end="1">${backLabel}</button><button type="button" class="q" data-end="again">다시 보기</button>`;e.hidden=false;e.querySelector('button').focus({preventScroll:true})}catch(x){if(!(x instanceof Stop)){console.error(x);close();args.record?.failed(x)}}})()}

/* ───────── 대본 읽기 ───────── */
const SPOT={'왼쪽':[112,150],'가운데':[160,148],'오른쪽':[204,150],'왼쪽 뒤':[88,126],'오른쪽 뒤':[222,126],'책상 앞':[150,134],'책상 왼쪽':[118,114],'책상 오른쪽':[206,110],'창가':[160,82]};
const FX={'촛불 꺼짐':['light',.74,false],'촛불 켜짐':['light',.58,true],'불 꺼짐':['light',.93],'불 켜짐':['light',.58,true],'책 떨어짐':['drop'],'반짝임':['spark',[150,119]],'반짝임 끝':['spark',null]};
// viewer가 보는 화면만 만들어요. 못 읽은 줄은 errs에 [줄 번호, 까닭]으로 모아요
function parse(text,names,viewer){const L=text.split('\n'),errs=[],by=[...names].sort((a,b)=>b.length-a.length);let i=0,mine=0;
 const bad=(t,n=i)=>{errs.push([n,t])},name=t=>by.find(n=>t.startsWith(n)&&/^(\s|\(|:|：|$)/.test(t.slice(n.length)));
 function block(end,out){for(;i<L.length;i++){const t=L[i].trim(),add=(...s)=>{s.line=i;out.push(s)};let m;if(!t||t.startsWith('//')||/^[>#*]$/.test(t))continue;if(end(t))return true;
  if(m=/^#\s*(.+)$/.exec(t)){const [a,b]=m[1].split('/').map(x=>x.trim());add('title',b?a:'',b||a)}
  else if(m=/^>\s*(.+)$/.exec(t))add('note',m[1]);
  else if(m=/^\[(.+)만 보기\]$/.exec(t)){const n=m[1].trim(),at=i,sub=[];if(!names.includes(n))bad(`나오는 사람 중에 없는 이름이에요: ${n}`);i++;if(!block(x=>x==='[모두 보기]',sub))bad(`'[모두 보기]'로 닫아 주세요`,at);const s=['only',sub];s.line=at;if(n===viewer){mine++;out.push(s)}}
  else if(t==='[선택]'||(m=/^\[판정\s+(.+)\]$/.exec(t))){const at=i,list=[],fin=m?'[판정 끝]':'[선택 끝]',what=m?.[1];i++;while(i<L.length&&!L[i].trim())i++;while(i<L.length&&L[i].trim().startsWith('-')){const sub=[],lab=L[i].trim().slice(1).trim();if(!lab)bad('선택지 글을 적어 주세요');i++;block(x=>x.startsWith('-')||x==='[선택 끝]'||x==='[판정 끝]'||x==='[모두 보기]',sub);list.push([lab||'…',sub])}
   if(L[i]?.trim()!==fin){bad(`'${fin}'으로 닫아 주세요`,at);i--}if(what){if(list.length!==2||!['성공','실패'].every(k=>list.some(l=>l[0]===k)))bad('판정에 성공과 실패를 각각 한 번씩 넣어 주세요.',at);const s=['roll',what,...['성공','실패'].map(k=>list.find(l=>l[0]===k)?.[1]||[])];s.line=at;out.push(s)}else if(!list.length)bad(`'- 선택지'를 한 줄에 하나씩 적어 주세요`,at);else{const s=['pick',list];s.line=at;out.push(s)}}
  else if(t.startsWith('*')){let u=t.slice(1).trim(),same=false;if(u.startsWith('같이 ')){same=true;u=u.slice(3).trim()}
   if(m=/^효과\s+(.+)$/.exec(u))FX[m[1]]?add(...FX[m[1]]):bad(`'${m[1]}' 효과는 없어요. ${Object.keys(FX).join(', ')} 중에 골라 주세요`);
   else if(m=/^쉼\s*([\d.]+)?/.exec(u))add('wait',Math.min(10,+m[1]||1)*1000);
   else{const n=/^모두\s/.test(u)?'모두':name(u);if(!n){bad(`나오는 사람 중에 없는 이름이에요: ${u.split(' ')[0]}`);continue}const [how,...x]=u.slice(n.length).trim().split(/\s+/),to=x.join(' ');
    if(how==='등장'||how==='이동'||how==='퇴장'){if(how!=='퇴장'&&!SPOT[to]){bad(`'${to||'빈칸'}' 자리는 없어요. ${Object.keys(SPOT).join(', ')} 중에 골라 주세요`);continue}if(n==='모두'&&how!=='퇴장'){bad('모두는 퇴장만 할 수 있어요');continue}
     const go=(n==='모두'?names:[n]).map(k=>[k,how,to]),p=out.at(-1);if(same&&p?.[0]==='go')p[1].push(...go);else add('go',go)}
    else if(how==='보기'&&['앞','뒤','왼쪽','오른쪽'].includes(to)){for(const k of n==='모두'?names:[n])add('look',k,to)}
    else if(how==='표시'){const k=to==='...'?'…':to;BUB[k]?add('mark',n,k):bad('표시는 !, ?, …, ♪ 중에 골라 주세요')}
    else bad(`모르는 동작이에요: ${how||'빈칸'}. 등장, 이동, 퇴장, 보기, 표시 중에 골라 주세요`)}}
  else{const n=name(t);m=n&&/^(?:\(([^)]*)\))?\s*[:：]\s*(.*)$/.exec(t.slice(n.length));if(!m)bad(/[:：]/.test(t)?`나오는 사람 중에 없는 이름이에요: ${t.split(/[:：(]/)[0]}`:"대사는 '이름: 말'처럼 적어 주세요");else if(m[1]&&!FACE[m[1].trim()])bad(`'${m[1]}' 표정은 없어요. ${Object.keys(FACE).join(', ')} 중에 골라 주세요`);else if(m[2])add('say',n,(m[1]||'기본').trim(),m[2])}}
  return false}
 const steps=[];block(()=>false,steps);return {steps,errs,mine}}

/* ───────── 견본 대본. 임시 대사예요 ───────── */
const sample=([a,b,c,d])=>`# 어느 밤, 열 시 / 도서관
* ${a} 등장 가운데
* ${a} 보기 왼쪽
* 쉼 0.4
* ${a} 보기 오른쪽
* 쉼 0.4
* ${a} 보기 앞
${a}: 여기 맞지? 왜 아무도 없어.
* ${b} 등장 왼쪽
${b}(미소): ${a}~! 나 방금 복도에서 걸릴 뻔했잖아. 심장 떨어지는 줄!
* ${c} 등장 오른쪽
* 같이 ${d} 등장 오른쪽 뒤
${d}(의심): 촛불이 반쯤 녹았어. 누가 한 시간은 앉아 있었다는 뜻이야.
* ${c} 표시 ?
* 쉼 0.8
${c}: …난 아닌데.

* 효과 촛불 꺼짐
* 효과 책 떨어짐
* 쉼 0.6
* 모두 보기 뒤
* 모두 표시 !
* 쉼 1.1
${b}(놀람): 봤어? 봤지? 쟤 혼자 떨어졌어!
${d}: 조용. 내가 볼게.
* ${d} 이동 책상 오른쪽
* ${d} 보기 왼쪽
* 효과 반짝임

[${a}만 보기]
> 책상 밑에서 작은 열쇠가 반짝여요. 다른 셋은 아직 못 봤어요.
[선택]
- 친구들에게 말한다
  ${a}(놀람): 저기 봐. 책상 밑에 뭐가 있어!
  * ${b} 표시 !
  * ${c} 표시 !
  * 쉼 0.7
  * ${b} 이동 책상 왼쪽
  * 효과 반짝임 끝
  ${b}: 와, 열쇠다! 이거 주운 사람이 임자야?
- 몰래 주머니에 넣는다
  * ${a} 이동 책상 앞
  * ${a} 보기 뒤
  * 쉼 0.4
  * 효과 반짝임 끝
  * ${a} 표시 …
  * 쉼 0.9
  ${c}(의심): 너 뭐 해?
  ${a}(미소): 신발 끈 풀려서.
  * ${c} 표시 …
  * 쉼 0.9
[선택 끝]
[모두 보기]

* 효과 반짝임 끝
* ${d} 표시 !
* 쉼 0.5
${d}(놀람): 발소리. 불 꺼!
* 효과 불 꺼짐
* 쉼 0.7
* 모두 퇴장`;
Object.assign(K,{open,parse,sample,face,FACE,SPOT,FX,MARKS:Object.keys(BUB)});
const play=()=>{const cast=K.cast(),names=cast.map(p=>p.name);open({steps:parse(sample(names),names,names[0]).steps,cast,endNote:'견본이라 선택은 저장되지 않아요.'})};

/* ───────── 부엉이. 어느 화면에 있든 찾아와요 ───────── */
const OWL=['..x......x..','..xxxxxxxx..','.xbbbbbbbbx.','.xbwwbbwwbx.','xbbwkbbkwbbx','xbbwwyywwbbx','xdbbbyybbbdx','xddbllllbddx','xddllbllbddx','.xdlbllblddx','.xxllllllxx.','...xxxxxx...','...y.yy.y...'],OC={x:'#2b1a14',b:'#9a6a43',d:'#6e4529',l:'#e3c79a',w:'#fff6df',k:'#1b1018',y:'#e9a93a'};
let bird=null;
function owl(){if(!K.owlOn||live||K.desk||!K.ready()){if(bird)bird.hidden=true;return}
 if(!bird){bird=el('button','story-owl',`<svg viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true">${OWL.map((r,y)=>[...r].map((c,x)=>OC[c]?`<path fill="${OC[c]}" d="M${x} ${y}h1v1h-1z"/>`:'').join('')).join('')}</svg><span>이야기가 도착했어요</span>`);bird.type='button';bird.addEventListener('click',e=>{e.stopPropagation();bird.hidden=true;play()});document.body.append(bird)}
 bird.hidden=false}
K.owl=owl;
setInterval(owl,1000);owl();
})();
