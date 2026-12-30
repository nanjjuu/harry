// 글자끼리 겹치는 화면이 없는지 실제 브라우저로 훑어봐요. 화면이나 CSS를 바꾼 뒤에 실행하세요: node overlap.cjs [화면이름]
// 효과, 알림, 동기화 오류가 모두 떠 있는 가장 붐비는 상태, 효과만 떠 있는 상태, 평소 상태를 PC, 태블릿, 폰 너비에서 확인해요. Playwright가 필요해요
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const TY={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml',webp:'image/webp',png:'image/png',woff2:'font/woff2',woff:'font/woff'};
const TABS=['home','class','inq','town','race','duel','spell','room','rank','me','craft','bag','shop','mail','handbook'],only=process.argv[2];
const SIZES=[[1440,900],[1240,800],[820,1100],[390,844],[360,640]];
const STATE={평소:"S.buf=[];S.focus=0;ui.msg='';ui.net=''",효과만:"S.buf=['P01','P03'];S.focus=1;ui.msg='';ui.net=''",붐빔:"S.buf=['P01','P03','P04','H009','H007'].filter(k=>BUFF[k]);S.focus=1;ui.msg='연습용 마법약을 마셨어요. 다음 수업에서 효과가 나타나요.';ui.net='서버와 연결이 끊겼어요.'"};
// 수업과 결투는 하는 동안 화면을 꽉 채우니 단계마다 따로 봐요
const PLAY={수업보기:"S.d.cls=0;S.d.subs=[];A.go({id:'class'});A.cls({id:'potion'})",수업입력:"ui.cls.phase='in';A.rune({id:ui.cls.seq[0]})",수업결과:"for(const x of ui.cls.seq.slice(1))A.rune({id:x})",
 결투공격:"A.clsEnd();S.year=5;S.fac='dawn';for(const k in S.sk)S.sk[k]=20;S.d.duel=0;A.go({id:'duel'});A.duel();ui.duel.turn='me'",결투계산:"A.cast({id:BASIC.a.id})",결투방어:"ui.duel.turn='op';A.guard({id:BASIC.d.id})",결투결과:"for(let n=0;!ui.duel.res&&n<200;n++)ui.duel.turn==='me'?A.cast({id:BASIC.a.id}):A.guard({id:BASIC.d.id})"};
// 지도 안의 장소 이름은 그림 위에 얹는 글자라 빼요
const scan=()=>{const T=[],w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
 while(n=w.nextNode()){if(!n.data.trim())continue;const e=n.parentElement;if(!e||e.closest('script,style,option,svg,.mworld,[aria-hidden=true]')||!e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
  let fixed=false,clip=[0,0,innerWidth,1e9],hide=false;for(let a=e;a&&a!==document.body;a=a.parentElement){const c=getComputedStyle(a),b=a.getBoundingClientRect();if(c.position==='fixed'){fixed=!a.classList.contains('play');break}if(c.clipPath.startsWith('inset(50%')||b.width<=2&&c.overflow!=='visible'){hide=true;break}if(c.overflowX!=='visible'||c.overflowY!=='visible')clip=[Math.max(clip[0],b.left),Math.max(clip[1],b.top+scrollY),Math.min(clip[2],b.right),Math.min(clip[3],b.bottom+scrollY)]}
  if(fixed||hide)continue;const r=document.createRange();r.selectNodeContents(n);
  for(const b of r.getClientRects()){const q=[Math.max(b.left,clip[0]),Math.max(b.top+scrollY,clip[1]),Math.min(b.right,clip[2]),Math.min(b.bottom+scrollY,clip[3])];if(q[2]-q[0]>3&&q[3]-q[1]>3)T.push({e,q,t:n.data.trim().slice(0,24)})}}
 const out=new Set();for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++){const a=T[i],b=T[j];if(a.e===b.e)continue;const x=Math.min(a.q[2],b.q[2])-Math.max(a.q[0],b.q[0]),y=Math.min(a.q[3],b.q[3])-Math.max(a.q[1],b.q[1]),h=Math.min(a.q[3]-a.q[1],b.q[3]-b.q[1]);if(x>4&&y>h*.4)out.add(`"${a.t}" ↔ "${b.t}"`)}
 return [...out].slice(0,6)};
(async()=>{const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(__dirname,path.normalize(u==='/'?'index.html':u));if(!f.startsWith(__dirname)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
  let b=fs.readFileSync(f);if(u==='/')b=b.toString().replace(/\nrender\(\);boot\(\);\n\}/,'\nwindow.T=c=>eval(c);render();boot();\n}');r.writeHead(200,{'content-type':(TY[f.split('.').pop()]||'application/octet-stream')+';charset=utf-8'});r.end(b)}).listen(0);
 const url='http://localhost:'+srv.address().port,br=await chromium.launch();let bad=0,seen=0;
 await Promise.all(SIZES.map(async([width,height])=>{const c=await br.newContext({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000,reducedMotion:'reduce'}),p=await c.newPage();
  await c.route(u=>u.hostname!=='localhost',r=>r.abort());await p.goto(url+'/');await p.waitForFunction(()=>window.T);
  await p.evaluate(()=>T(`ui.gate=false;ui.nm='하늘';ui.sort={a:[],res:'sol'};A.enroll();A.popOk();S.wand={w:WK[0],c:CK[0],l:'28cm',f:FLEX[0]};S.year=3;S.coin=900;S.evDone=true;S.fl.consent=1;visitDays.push(termDay());ui.gate=false;ui.setup=1;checkTitles();ui.pop=null;render()`));
  for(const t of TABS){if(only&&t!==only)continue;for(const k in STATE){await p.evaluate(([t,s])=>T(`A.go({id:'${t}'});${s};ui.pop=null;render()`),[t,STATE[k]]);await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(60);seen++;
   const r=await p.evaluate(scan);if(r.length){bad++;console.log(`${t} ${width}px ${k}: ${r.join(', ')}`)}}}
  if(!only||only==='play')for(const k in PLAY){await p.evaluate(x=>T(`ui.pop=null;ui.net=ui.msg='';${x};ui.pop=null;render()`),PLAY[k]);await p.waitForTimeout(60);seen++;const r=await p.evaluate(scan);if(!await p.evaluate(()=>!!document.querySelector('.play')))r.push('플레이 화면이 안 열림');if(r.length){bad++;console.log(`${k} ${width}px: ${r.join(', ')}`)}}
  await c.close()}));
 await br.close();srv.close();if(!seen){console.error('그런 화면이 없어요: '+only);process.exit(1)}console.log(bad?`겹치는 화면 ${bad}곳`:`화면 ${seen}가지 모두 겹침 없음`);process.exit(bad?1:0)})();
