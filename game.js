/* 게임 화면의 캔버스예요. 수업과 결투의 배경, 떠다니는 빛, 마법과 데미지 숫자를 여기에 그려요.
   글과 버튼은 HTML에 남겨 둬서 휴대폰에서도 또렷하고 키보드로도 누를 수 있어요. */
(()=>{
const cv=document.getElementById('fx');if(!cv||!cv.getContext)return;
const g=cv.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)'),R=Math.random,TAU=Math.PI*2;
const pics={};let mode='',art='',W=0,H=0,k=1,raf=0,last=0,parts=[],motes=[],shots=[],nums=[],shake=0,seen=0;
function size(){k=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*k;cv.height=H*k;motes=Array.from({length:Math.round(Math.min(46,W/26))},()=>({x:R()*W,y:R()*H,r:.8+R()*1.8,v:5+R()*12,p:R()*TAU}))}
// 배경은 도트 캐릭터와 어울리게 작은 그림으로 줄였다가 또렷한 네모로 키워요
function pic(src){if(pics[src])return pics[src].c;const o=pics[src]={c:null},im=new Image;im.onload=()=>{const h=src.includes('duel')?im.height:180,w=Math.round(im.width*h/im.height),c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);o.c=c;kick()};im.src=src;return null}
function backdrop(){const c=art&&pic(art);g.fillStyle=mode==='duel'?'#2b1a10':'#120b07';g.fillRect(-20,-20,W+40,H+40);if(!c)return;
 const duel=mode==='duel',box=duel?floor():H,s=Math.max((W+12)/c.width,(box+12)/c.height),w=c.width*s,h=c.height*s;
 g.imageSmoothingEnabled=false;g.drawImage(c,(W-w)/2,duel?box-h:(H-h)*.4,w,h);
 const v=g.createLinearGradient(0,0,0,H);v.addColorStop(0,'#0b0703b0');v.addColorStop(.2,'#0b070318');v.addColorStop(.55,'#0b070330');v.addColorStop(1,'#0b0703e6');g.fillStyle=v;g.fillRect(-20,-20,W+40,H+40)}
const floor=()=>{const b=document.querySelector('.play .pbot');return b?Math.min(H,b.getBoundingClientRect().top+10):H};
const at=q=>{const r=document.querySelector(q)?.getBoundingClientRect();return r?{x:r.left+r.width/2,y:r.top+r.height*.45,t:r.top}:{x:W/2,y:H/2,t:H/2}};
function burst(x,y,c,n=22,f=190){if(still.matches)return;for(let i=0;i<n;i++){const a=R()*TAU,v=f*(.3+R());parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-50,l:.45+R()*.5,a:0,s:2+R()*4|0,c})}kick()}
function draw(t){raf=0;const d=Math.min(.05,(t-last)/1000||.016);last=t;if(document.hidden||!mode)return;
 g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,W,H);const calm=still.matches;
 if(shake>0&&!calm){g.translate((R()-.5)*shake,(R()-.5)*shake);shake=Math.max(0,shake-d*40)}
 if(mode!=='home')backdrop();
 for(const m of motes){if(!calm){m.y-=m.v*d;m.p+=d;if(m.y<-5){m.y=H+5;m.x=R()*W}}g.globalAlpha=.22+.3*Math.abs(Math.sin(m.p));g.fillStyle='#ffdf9a';g.beginPath();g.arc(m.x+Math.sin(m.p)*9,m.y,m.r,0,TAU);g.fill()}g.globalAlpha=1;
 shots=shots.filter(s=>{s.a+=d;const p=calm?1:Math.min(1,s.a/.32),x=s.f.x+(s.t.x-s.f.x)*p,y=s.f.y+(s.t.y-s.f.y)*p-Math.sin(p*Math.PI)*24;
  if(p<1){for(let i=0;i<3;i++)parts.push({x,y,vx:(R()-.5)*60,vy:(R()-.5)*60,l:.3,a:0,s:3+R()*4|0,c:s.c});g.fillStyle=s.c;g.shadowColor=s.c;g.shadowBlur=22;g.fillRect(x-8,y-8,16,16);g.shadowBlur=0;g.fillStyle='#fff';g.fillRect(x-4,y-4,8,8);return true}
  if(s.n){burst(s.t.x,s.t.y,s.c,30);shake=9;nums.push({x:s.t.x,y:s.t.t-6,n:'-'+s.n,a:0})}else burst(s.t.x,s.t.y,'#d8e6ff',12,110);return false});
 parts=parts.filter(p=>{p.a+=d;if(p.a>p.l)return false;p.vy+=170*d;p.x+=p.vx*d;p.y+=p.vy*d;g.globalAlpha=1-p.a/p.l;g.fillStyle=p.c;g.fillRect(p.x|0,p.y|0,p.s,p.s);return true});g.globalAlpha=1;
 g.textAlign='center';g.lineJoin='round';nums=nums.filter(n=>{n.a+=d;if(n.a>1.1)return false;const y=Math.max((document.querySelector('.play .ptop')?.getBoundingClientRect().bottom||0)+44,n.y-(calm?0:Math.min(1,n.a*3)*26));g.globalAlpha=Math.min(1,(1.1-n.a)*4);g.font='44px Galmuri11,sans-serif';g.lineWidth=9;g.strokeStyle='#5d1712';g.strokeText(n.n,n.x,y);g.fillStyle='#fff2cf';g.fillText(n.n,n.x,y);return true});g.globalAlpha=1;
 if(!calm||shots.length||nums.length)kick()}
function kick(){if(!raf&&mode)raf=requestAnimationFrame(draw)}
addEventListener('resize',()=>{size();kick()});document.addEventListener('visibilitychange',kick);document.fonts?.load('44px Galmuri11').catch(()=>{});size();
window.GameFx={
 // 화면이 그려질 때마다 지금 어떤 장면인지 알려 줘요. 창이 열려 있을 때는 쉬어요
 paint(m,a){if(m!==mode||a!==art){mode=m;art=a||'';parts=[];shots=[];nums=[];cv.hidden=!m}kick()},
 turn(id,mine,color,dmg){if(id===seen)return;seen=id;const f=at('.dfig.me'),o=at('.dfig.foe');shots.push(mine?{f,t:o,c:color,n:dmg,a:0}:{f:o,t:f,c:color,n:dmg,a:0});kick()},
 pop(q,c='#ffd978'){const p=at(q);burst(p.x,p.y,c,34)}};
})();
