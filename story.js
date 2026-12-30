/* 이야기 장면(견본). 주소 뒤에 ?story 를 붙였을 때만 불러와요.
   스타듀밸리의 이벤트처럼 도트 방에서 캐릭터가 걷고 말해요. 보던 화면 위에 덮여 열리고, 끝나면 그대로 돌아가요.
   장면은 아래 scene()처럼 한 줄에 한 동작씩 적어요:
   walk 걷기 / look 바라보기 / say 말하기 / mark 머리 위 표시 / note 지문 / only 나만 본 장면 / pick 선택 / light 불빛 / drop 책 떨어뜨리기 / wait 기다리기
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
K.close=()=>live?(live.close(),true):false;
class Stop extends Error{}
function open(make){if(live)return;const people=K.cast(),who={},before=document.activeElement;
 const box=el('div','story',`<canvas></canvas><div class="s-veil"></div><p class="s-only" hidden><i></i>나만 본 장면</p>
  <div class="s-title"><small></small><b></b></div><button class="s-skip" type="button">건너뛰기</button>
  <div class="s-talk" hidden><div class="s-text"><strong></strong><p aria-live="polite"></p><span class="s-next" aria-hidden="true"></span></div><div class="s-face"></div></div>
  <div class="s-pick" hidden></div><div class="s-end" hidden></div>`);
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','이야기 장면');box.tabIndex=-1;document.body.append(box);document.body.classList.add('in-story');
 const $=q=>box.querySelector(q),cv=$('canvas'),g=cv.getContext('2d'),back=backdrop(),dark=document.createElement('canvas');dark.width=W;dark.height=H;const dg=dark.getContext('2d');
 const st=live={box,night:.58,want:.58,cam:[160,110],look:null,fast:false,dead:false,book:null,spark:null,step:null,at:{}};
 let last=performance.now(),raf=0;const dust=Array.from({length:22},(_,i)=>{const r=rnd(i*331+17);return [r()*W,r()*H,r()*6.28,.3+r()*.7]});
 ['나','하나','둘','셋'].forEach((k,i)=>who[k]={p:people[i],art:K.art(people[i]),x:160,y:226,dir:1,step:0,to:null,mark:null,on:false});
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
 /* 한 동작이 끝날 때까지 기다려요. 건너뛰면 바로 끝나고, 닫으면 멈춰요 */
 const hold=ms=>new Promise((ok,no)=>{if(st.dead)return no(new Stop);if(st.fast)return ok();const t=setTimeout(done,ms);function done(){clearTimeout(t);st.go=st.halt=null;ok()}st.go=done;st.halt=()=>{clearTimeout(t);no(new Stop)}});
 const talk=$('.s-talk'),txt=$('.s-text p'),nm=$('.s-text strong'),fc=$('.s-face');
 const line=(name,html,text,cls='')=>new Promise((ok,no)=>{if(st.dead)return no(new Stop);if(st.fast)return ok();talk.className='s-talk '+cls;talk.hidden=false;nm.textContent=name;nm.hidden=!name;fc.innerHTML=html;fc.hidden=!html;
  const ch=[...text],end=calm()?ch.length:0;let i=end;txt.innerHTML='';const seen=el('span'),rest=el('span','s-rest',esc(text));txt.append(seen,rest);const put=()=>{seen.textContent=ch.slice(0,i).join('');rest.textContent=ch.slice(i).join('');talk.classList.toggle('full',i>=ch.length)};put();
  const t=setInterval(()=>{if(i<ch.length){i++;put()}},30),fin=f=>{clearInterval(t);st.tap=st.go=st.halt=null;f()};st.tap=()=>{if(i<ch.length){i=ch.length;put()}else fin(ok)};st.go=()=>fin(ok);st.halt=()=>fin(()=>no(new Stop))});
 const hush=()=>{talk.hidden=true};
 const D={
  async walk(...m){hush();const run=m.at(-1)==='뛰기'&&m.pop();await Promise.all(m.map(([k,...path])=>new Promise((ok,no)=>{const a=who[k];a.on=true;a.run=!!run;const end=path.at(-1);if(st.dead)return no(new Stop);if(st.fast||calm()){[a.x,a.y]=end;a.dir=a.y>200?0:1;a.to=null;return ok()}a.to=path.map(p=>[...p]);a.done=ok})));if(st.dead)throw new Stop},
  look(k,d){who[k].dir={앞:0,뒤:1,왼:2,오:3}[d]},
  mark(k,m){if(!st.fast)(k==='모두'?Object.values(who):[who[k]]).forEach(a=>a.mark=[m,performance.now()])},
  say(k,x,t){st.look=k;return line(who[k].p.name,face(who[k].p,x),t)},
  note(t){return line('','',t,'note')},
  async only(steps){hush();$('.s-only').hidden=false;box.classList.add('alone');await hold(700);await run(steps);box.classList.remove('alone');$('.s-only').hidden=true},
  light(v,candle){st.want=v;st.candle=candle},drop(){hush();if(!st.book)st.book={t:performance.now()-(st.fast?999:0)}},spark(p){st.spark=p},wait:hold,see(k){hush();st.look=k||null},
  async title(a,b){const t=$('.s-title');t.querySelector('small').textContent=a;t.querySelector('b').textContent=b;box.classList.add('titled');await hold(2300);box.classList.remove('titled');await hold(500)},
  async pick(list){hush();st.fast=false;const p=$('.s-pick');p.innerHTML=list.map(([t],i)=>`<button type="button" data-i="${i}">${esc(t)}</button>`).join('');p.hidden=false;p.querySelector('button').focus({preventScroll:true});
   const i=await new Promise((ok,no)=>{if(st.dead)return no(new Stop);st.choose=ok;st.halt=()=>no(new Stop)});st.choose=st.halt=null;p.hidden=true;box.focus({preventScroll:true});st.chose=list[i][0];await run(list[i][1])},
  async fade(){hush();box.classList.add('out');await hold(900)}};
 async function run(steps){for(const [k,...a] of steps){if(st.dead)throw new Stop;await D[k](...a)}}
 const close=st.close=()=>{if(st.dead)return;st.dead=true;st.halt?.();for(const k in who)who[k].done?.();cancelAnimationFrame(raf);removeEventListener('keydown',key,true);document.body.classList.remove('in-story');box.classList.add('bye');setTimeout(()=>box.remove(),calm()?0:350);live=null;before?.focus?.({preventScroll:true});owl()};
 const skip=()=>{if(st.choose||!$('.s-end').hidden)return;st.fast=true;for(const k in who){const a=who[k];if(a.to){[a.x,a.y]=a.to.at(-1);a.to=null;a.done?.()}}st.go?.()};
 function key(e){e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();return close()}if(e.key==='Tab'){const b=[...box.querySelectorAll('button')].filter(x=>x.offsetParent);if(!b.length)return;e.preventDefault();const i=b.indexOf(document.activeElement);b[(i+(e.shiftKey?-1:1)+b.length)%b.length].focus();return}
  if(st.choose&&/^Arrow/.test(e.key)){e.preventDefault();const b=[...$('.s-pick').children],i=b.indexOf(document.activeElement);b[(i+(/Up|Left/.test(e.key)?-1:1)+b.length)%b.length].focus();return}
  if((e.key===' '||e.key==='Enter')&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)st.tap?.()}}
addEventListener('keydown',key,true);
 box.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(!b)return st.tap?.();if(b.matches('.s-skip'))return skip();if(b.dataset.i)return st.choose?.(+b.dataset.i);if(b.dataset.end==='again'){close();setTimeout(()=>open(make),calm()?0:360)}else if(b.dataset.end)close()});
 box.focus({preventScroll:true});
 (async()=>{try{await run(make(k=>who[k].p.name));$('.s-skip').hidden=true;const e=$('.s-end');e.innerHTML=`<small>이야기 견본 끝</small><b>${esc(st.chose||'')}</b><p>${st.chose==='몰래 주머니에 넣는다'?'이 선택은 운영자만 볼 수 있어요. 며칠 뒤 나에게만 이어지는 장면이 열려요.':'네 명이 함께 아는 사실이 됐어요. 다음 장면에서 열쇠 이야기가 이어져요.'}</p><button type="button" data-end="1">보던 화면으로 돌아가기</button><button type="button" class="q" data-end="again">다시 보기</button>`;e.hidden=false;e.querySelector('button').focus({preventScroll:true})}catch(x){if(!(x instanceof Stop)){console.error(x);close()}}})()}

/* ───────── 견본 장면. 임시 대사예요 ───────── */
const scene=n=>[
 ['title','어느 밤, 열 시','도서관'],
 ['walk',['나',[160,148]]],['wait',300],['look','나','왼'],['wait',350],['look','나','오'],['wait',350],['look','나','앞'],
 ['say','나','기본','여기서 만나기로 했는데. 내가 제일 먼저 왔나?'],
 ['walk',['하나',[132,196],[112,150]]],['look','하나','오'],['look','나','왼'],
 ['say','하나','미소',`${n('나')}! 오는 길에 들킬 뻔했어.`],
 ['walk',['둘',[196,196],[204,150]],['셋',[186,206],[222,186],[222,126]]],['look','둘','왼'],['look','셋','왼'],['look','나','오'],
 ['say','셋','의심','저 촛불, 너희가 켠 거야?'],['mark','둘','?'],
 ['say','둘','기본','아니. 우리 방금 왔잖아.'],
 ['see',''],['light',.74,false],['drop'],['wait',560],['mark','모두','!'],['look','나','뒤'],['look','하나','뒤'],['look','둘','뒤'],['look','셋','왼'],['wait',1100],
 ['say','하나','놀람','방금 책이 혼자 떨어졌지?'],
 ['say','셋','기본','가만히 있어 봐. 내가 볼게.'],['walk',['셋',[206,110]]],['look','셋','왼'],
 ['spark',[150,119]],['only',[['see','나'],['note','책상 밑에서 작은 열쇠가 반짝여요. 다른 셋은 아직 못 봤어요.'],
  ['pick',[
   ['친구들에게 말한다',[['say','나','놀람','저기 봐. 책상 밑에 뭐가 있어!'],['mark','하나','!'],['mark','둘','!'],['wait',700],['walk',['하나',[132,136]]],['look','하나','뒤'],['spark',null],['say','하나','기본','열쇠네. 누가 흘리고 간 걸까?']]],
   ['몰래 주머니에 넣는다',[['walk',['나',[150,134]]],['look','나','뒤'],['wait',400],['spark',null],['mark','나','…'],['wait',900],['look','둘','왼'],['say','둘','의심',`${n('나')}, 거기서 뭐 해?`],['look','나','오'],['say','나','미소','신발 끈이 풀려서.'],['mark','둘','…'],['wait',900]]]]]]],
 ['see',''],['mark','셋','!'],['wait',500],['look','셋','앞'],['say','셋','놀람','발소리야. 불 꺼!'],
 ['light',.93],['wait',700],['walk',['하나',[140,226]],['나',[158,226]],['둘',[180,226]],['셋',[222,120],[222,190],[200,226]],'뛰기'],['fade']];

/* ───────── 부엉이. 어느 화면에 있든 찾아와요 ───────── */
const OWL=['..x......x..','..xxxxxxxx..','.xbbbbbbbbx.','.xbwwbbwwbx.','xbbwkbbkwbbx','xbbwwyywwbbx','xdbbbyybbbdx','xddbllllbddx','xddllbllbddx','.xdlbllblddx','.xxllllllxx.','...xxxxxx...','...y.yy.y...'],OC={x:'#2b1a14',b:'#9a6a43',d:'#6e4529',l:'#e3c79a',w:'#fff6df',k:'#1b1018',y:'#e9a93a'};
let bird=null;
function owl(){if(live||!K.ready()){if(bird)bird.hidden=true;return}
 if(!bird){bird=el('button','story-owl',`<svg viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true">${OWL.map((r,y)=>[...r].map((c,x)=>OC[c]?`<path fill="${OC[c]}" d="M${x} ${y}h1v1h-1z"/>`:'').join('')).join('')}</svg><span>이야기가 도착했어요</span>`);bird.type='button';bird.addEventListener('click',e=>{e.stopPropagation();bird.hidden=true;open(scene)});document.body.append(bird)}
 bird.hidden=false}
setInterval(owl,1000);owl();
})();
