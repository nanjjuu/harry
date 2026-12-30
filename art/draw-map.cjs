// 학교 조사 지도 그림(art/marauder.webp)을 그리는 스크립트. `node art/draw-map.cjs map.jpg`로 뽑아서 webp로 바꿔 넣어요. art/castle.svg의 방과 길을 양피지 위 갈색 잉크 선으로 옮기고 산, 숲, 성, 발자국을 더해요
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');const R0=path.join(__dirname,'../');
const html=fs.readFileSync(R0+'index.html','utf8'),i0=html.indexOf('const BOARD='),BOARD=new Function(html.slice(i0,html.indexOf(']];',i0)+3)+'return BOARD')();
let src=fs.readFileSync(R0+'art/castle.svg','utf8').replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'').replace(/<defs>.*?<\/defs>/,'').replace(/<rect width="1200" height="1500"[^>]*>/,'').replace(/<rect x="12" y="12"[^>]*>/,'').replace(/<rect x="19" y="19"[^>]*>/,'');
const INK='#4b2812',INK2='#7a4c28',PAPER='#dcbf87',LITE='#e6cd99';
let seed=11;const R=(a=1,b=0)=>{seed=(seed*16807)%2147483647;return b+(a-b)*(seed/2147483647)},f=n=>n.toFixed(1);
// 색은 거의 다 양피지와 잉크로 모으고, 물과 풀과 기숙사 색만 옅게 남겨요
const recol=(h,kind)=>{const [r,g,b]=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,s=d?d/(1-Math.abs(2*l-1)):0,H=!d?0:mx===r?((g-b)/d+6)%6:mx===g?(b-r)/d+2:(r-g)/d+4;
 if(kind==='stroke')return l<.32?INK:l>.78?LITE:INK2;
 if(H>=1.97&&H<4.3&&s>.06&&l<.92||['#cfd8cf','#d3dbd2','#dde2e6'].includes(h))return '#bdb591';
 if(H>=.95&&H<1.97&&l<.9)return '#ccb67a';
 return l>.86?LITE:l>.74?'#dfc48d':l>.5?'#c39d62':'#8a5c33'};
src=src.replace(/(fill|stroke)="(#[0-9a-f]{6})"/g,(m,k,h)=>`${k}="${recol(h,k)}"`);
const WORDS='Moony Wormtail Padfoot Prongs lumos nox alohomora revelio protego accio ';let wn=0;
// 벽: 가는 선 두 줄 사이에 작은 글씨를 채워요
src=src.replace(/stroke-width="6"/g,'stroke-width="9.6"').replace(/<(path|circle|rect)\b([^>]*?)stroke-width="(?:3|3\.5)"([^>]*?)\/>/g,(m,t,a,b)=>{if(t==='path'&&/fill="none"/.test(m))return m;const at=a+b,bare=at.replace(/ fill="[^"]*"/,'').replace(/ stroke="[^"]*"/,''),id='w'+wn++;
 return `<${t} ${at} stroke-width="8"/><${t} id="${id}" ${bare} fill="none" stroke="${LITE}" stroke-width="5.6"/><text class="wt" data-w="${id}"></text>`});
const sk=(d,w=1.4,o=1,fill='none')=>`<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${o}"/>`;
// 산: 속은 양피지, 그늘은 빗금
function peak(x,y,h){const w=h*R(.8,.6),k=x+R(w*.15,-w*.15),t=y-h,l=`M${f(x-w)} ${f(y)}Q${f(x-w*.55)} ${f(y-h*.35)} ${f(x-w*.4)} ${f(y-h*.55)}T${f(k)} ${f(t)}`,r=`Q${f(k+w*.2)} ${f(y-h*.7)} ${f(k+w*.4)} ${f(y-h*.5)}T${f(x+w)} ${f(y)}`;let d='';
 for(let i=1;i<9;i++){const u=i/9,X=k+(x+w-k)*u*.96,Y=t+h*u*.97;d+=`M${f(X)} ${f(Y)}l${f(-w*(.1+.12*R()))} ${f(h*(.12+(1-u)*.3))}`}
 return sk(l+r+'Z',0,1,PAPER)+sk(l+r,1.7)+sk(`M${f(k)} ${f(t)}q${f(-w*.08)} ${f(h*.25)} ${f(w*.06)} ${f(h*.42)}`,1,.7)+sk(d,1,.75)}
const tree=(x,y,r)=>{const b=y-r*.35,P=[[-.95,-.15],[-1.02,-.7],[-.6,-1.25],[0,-1.5],[.6,-1.25],[1.02,-.7],[.95,-.15]].map(([u,v])=>[x+u*r+R(1,-1),b+v*r+R(1,-1)]);let d=`M${f(P[0][0])} ${f(P[0][1])}`;for(const [u,v] of P.slice(1))d+=`A${f(r*.36)} ${f(r*.36)} 0 0 1 ${f(u)} ${f(v)}`;d+=`Q${f(x+r*.5)} ${f(b+r*.18)} ${f(x+r*.18)} ${f(b)}V${f(y+r*.12)}H${f(x-r*.18)}V${f(b)}Q${f(x-r*.5)} ${f(b+r*.18)} ${f(P[0][0])} ${f(P[0][1])}Z`;
 return sk(d,1.2,1,'#cbb072')+sk(`M${f(x+r*.35)} ${f(b-r*1.1)}q${f(r*.3)} ${f(r*.15)} ${f(r*.35)} ${f(r*.45)}M${f(x+r*.2)} ${f(b-r*.75)}q${f(r*.35)} ${f(r*.1)} ${f(r*.45)} ${f(r*.4)}M${f(x-r*.5)} ${f(b-r*.8)}q${f(r*.2)} ${f(-r*.25)} ${f(r*.45)} ${f(-r*.1)}M${f(x)} ${f(b-r*.3)}q${f(r*.3)} ${f(r*.15)} ${f(r*.6)} 0`,.9,.7)};
const fir=(x,y,r)=>sk(`M${f(x)} ${f(y-r*2.1)}L${f(x+r*.45)} ${f(y-r*1.3)}H${f(x+r*.2)}L${f(x+r*.7)} ${f(y-r*.6)}H${f(x+r*.3)}L${f(x+r*.9)} ${f(y)}H${f(x-r*.9)}L${f(x-r*.3)} ${f(y-r*.6)}H${f(x-r*.7)}L${f(x-r*.2)} ${f(y-r*1.3)}H${f(x-r*.45)}Z`,1.2,1,'#c6aa6c')+sk(`M${f(x+r*.1)} ${f(y-r*1.6)}v${f(r*1.4)}M${f(x+r*.35)} ${f(y-r)}v${f(r*.9)}M${f(x)} ${f(y)}v${f(r*.4)}`,.8,.75);
let art=[];const add=(y,s)=>art.push([y,s]),range=(pts,h,wd=20,gap=40)=>{for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],L=Math.hypot(c-a,d-b),n=Math.max(1,Math.round(L/gap));for(let j=0;j<n;j++){const u=(j+R())/n,y=b+(d-b)*u+R(wd,-wd);add(y,peak(a+(c-a)*u+R(wd,-wd),y,h*R(1.25,.7)))}}},
 grove=(x,y,rx,ry,n,s=12,k=tree)=>{for(let i=0;i<n;i++){const a=R(6.283),r=Math.sqrt(R()),Y=y+Math.sin(a)*r*ry;add(Y,k(x+Math.cos(a)*r*rx,Y,R(s*1.3,s*.85)))}};
range([[-860,20],[-560,-30],[-260,20],[60,-40],[270,-50]],62);range([[940,-50],[1200,-40],[1500,0],[1800,-30],[2060,30]],62);
range([[-840,1560],[-300,1585],[300,1595],[1000,1590],[1500,1570],[2060,1585]],54);range([[1420,230],[1600,300],[1840,260]],60);range([[-190,1010],[-150,1130],[-190,1300]],56,16);range([[1330,1120],[1370,1220],[1330,1330]],56,16);
grove(-100,140,90,80,34,12,fir);grove(-110,640,70,150,40);grove(-560,900,170,60,46);grove(1380,560,90,110,42,12,fir);grove(1700,1130,190,60,48);grove(-560,1440,180,34,34,12,fir);grove(1260,1330,40,90,16);grove(1700,1420,180,50,40);grove(-40,1230,50,120,24);grove(460,236,55,22,9);grove(770,240,50,20,9);
const BD=BOARD.map(b=>[b[2],b[3]]),near=(x,y,d)=>BD.some(b=>Math.hypot(b[0]-x,b[1]-y)<d),FT=[];
for(let i=0;i<230;i++){const a=R(6.283),r=Math.sqrt(R()),x=196+Math.cos(a)*r*160,y=190+Math.sin(a)*r*132;if(!near(x,y-10,24)&&!(Math.abs(x-205)<64&&y>262)&&!(Math.abs(x-190)<62&&y>38&&y<74))FT.push([x,y])}
const forest=FT.sort((a,b)=>a[1]-b[1]).map(([x,y],i)=>(i%3?fir:tree)(x,y,R(12,8))).join('');
// 옆에서 본 성: 탑과 벽을 겹쳐 그려요
const wall=(x,y,w,h,n=2)=>{let c=`M${f(x)} ${f(y)}V${f(y-h)}`,b=x;const m=Math.max(3,Math.round(w/9)),q=w/m;for(let i=0;i<m;i++)c+=i%2?`v5h${f(q)}v-5`:`h${f(q)}`;c+=`V${f(y)}`;let s=sk(c+'Z',1.7,1,LITE),d='',o='';
  for(let i=0;i<h/9;i++)d+=`M${f(x+w*(.72+R(.06)))} ${f(y-h+10+i*9)}H${f(x+w-1)}`;for(let j=0;j<n;j++)for(let k=0;k<Math.floor(w/24);k++){const X=x+14+k*24,Y=y-h+24+j*h/(n+.4);if(Y<y-10)o+=`M${f(X)} ${f(Y+9)}V${f(Y)}q3.500-7 7 0v9Z`}
  for(let i=0;i<w*h/500;i++){const X=x+R(w*.65,4),Y=y-R(h-14,4);d+=`M${f(X)} ${f(Y)}h7m-3.500 0v3.500`}return s+sk(d,.8,.6)+sk(o,1,1,INK)};
const tower=(x,y,w,h,r)=>{const t=y-h;let d='';for(let i=1;i<6;i++)d+=`M${f(x+i*w*.1)} ${f(t+2)}L${f(x+i*.8)} ${f(t-r+12+i*4)}`;return wall(x-w/2,y,w,h,Math.max(1,Math.floor(h/44)))+sk(`M${f(x-w*.66)} ${f(t+3)}Q${f(x-w*.2)} ${f(t-r*.4)} ${f(x)} ${f(t-r)}Q${f(x+w*.2)} ${f(t-r*.4)} ${f(x+w*.66)} ${f(t+3)}Z`,1.8,1,'#c79f63')+sk(d,1,.8)+sk(`M${f(x)} ${f(t-r)}v-15q8-5 14 0t10-1v8q-6 4-12 1t-12 1`,1.2,1,'#a8522f')};
const castle=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">${tower(-70,-20,40,190,74)}${tower(66,-20,46,230,90)}${wall(-190,0,380,96,2)}${tower(-190,6,48,150,66)}${tower(-118,4,34,128,54)}${wall(-60,2,120,132,3)}${tower(0,0,30,205,80)}${tower(126,4,36,140,58)}${tower(196,8,52,172,72)}${sk('M-16 4V-26Q0-52 16-26V4Z',1.8,1,INK)}${sk('M-260 8Q-200-8-120 6T40 6 180 8 270 4M-240 22Q-120 8 0 22T250 18M-190 36Q-60 24 60 34T200 32',1.6)}</g>`;
// 호그스미드 마을: 뾰족지붕 집
const house=(x,y,w,h,q)=>{const t=y-h,k=q*.9;let d='';for(let i=1;i<6;i++)d+=`M${f(x-w*.5+i*w/6)} ${f(t-3)}L${f(x-w*.32+i*w*.11)} ${f(t-k*.55-R(6))}`;for(let i=0;i<w*h/420;i++)d+=`M${f(x-w/2+R(w*.75,4))} ${f(y-R(h-10,4))}h6`;
 return sk(`M${f(x+w*.18)} ${f(t-k*.5)}v${f(-k*.62)}h9v${f(k*.9)}Z`,1.5,1,LITE)+sk(`M${f(x-w/2)} ${y}V${f(t)}H${f(x+w/2)}V${y}Z`,1.7,1,LITE)+sk(`M${f(x-w*.62)} ${f(t+4)}Q${f(x-w*.2)} ${f(t-k*.35)} ${f(x)} ${f(t-k)}Q${f(x+w*.2)} ${f(t-k*.35)} ${f(x+w*.62)} ${f(t+4)}Z`,1.8,1,'#c79f63')+sk(d,.9,.7)+sk(`M${f(x-7)} ${y}v-17q7-9 14 0v17Z`,1.2,1,INK)+[-1,1].map(m=>sk(`M${f(x+m*w*.32-5)} ${f(y-h*.45)}v-10h10v10Zm5 0v-10m-5 5h10`,1.1,1,'#d9a64a')).join('')+sk(`M${f(x+w*.22)} ${f(t-k*1.16)}q-8-9 2-16t-2-18`,1.1,.7)};
const village=(x,y)=>house(x-120,y-58,58,36,54)+house(x-20,y-70,66,40,66)+house(x+90,y-56,60,38,56)+house(x-180,y,72,44,62)+house(x-66,y+6,84,50,80)+house(x+50,y+2,70,44,62)+house(x+160,y+4,80,48,72)+sk(`M${x-250} ${y+8}Q${x-150} ${y-2} ${x-60} ${y+10}T${x+90} ${y+8} ${x+240} ${y+6}M${x-220} ${y+22}Q${x-80} ${y+12} ${x+20} ${y+24}T${x+210} ${y+20}`,1.6);
// 두루마리 띠와 이름표
let nt=0;const GV='Great Vibes';
const word=(t,d,s,o=.9,ls=2,F=GV)=>`<path id="t${++nt}" d="${d}" fill="none"/><text font-family="${F}" font-size="${s}" letter-spacing="${ls}" fill="${INK}" opacity="${o}" text-anchor="middle"><textPath href="#t${nt}" startOffset="50%">${t}</textPath></text>`;
const ribbon=(x,y,w,h,t,s,b=10)=>{const l=x-w/2,r=x+w/2,e=h*.8;return sk(`M${l+e*.4} ${y+h*.35}H${l-e}l${e*.5} ${h*.45}-${e*.5} ${h*.5}H${l+e*.4}Z`.replace(/--/g,'-'),1.6,1,'#c9a668')+sk(`M${r-e*.4} ${y+h*.35}H${r+e}l${-e*.5} ${h*.45} ${e*.5} ${h*.5}H${r-e*.4}Z`,1.6,1,'#c9a668')
 +sk(`M${l} ${y}Q${x} ${y-b*2} ${r} ${y}V${y+h}Q${x} ${y+h-b*2} ${l} ${y+h}Z`,2,1,LITE)+sk(`M${l+5} ${y+5}Q${x} ${y+5-b*2} ${r-5} ${y+5}M${l+5} ${y+h-5}Q${x} ${y+h-5-b*2} ${r-5} ${y+h-5}`,.8,.7)+word(t,`M${l} ${y+h*.5+s*.3}Q${x} ${y+h*.5+s*.3-b*2} ${r} ${y+h*.5+s*.3}`,s,1,1)};
// 발자국: 왼발 오른발이 번갈아 찍혀요
const steps=(pts,o=.85,k=1)=>{let s='',n=0;for(let i=1;i<pts.length;i++){const [a,b]=pts[i-1],[c,d]=pts[i],L=Math.hypot(c-a,d-b),an=Math.atan2(d-b,c-a)*180/Math.PI+90;for(let q=0;q<L;q+=15*k){const u=q/L,m=n++%2?1:-1;s+=`<g transform="translate(${f(a+(c-a)*u)} ${f(b+(d-b)*u)}) rotate(${f(an+m*7)}) translate(${4.4*m*k} 0) scale(${k})"><path d="M-2.600-1C-3.200-7 3.200-7 2.600-1 2.400 1 1.600 2 1.500 3H-1.500C-1.600 2-2.400 1-2.600-1ZM-1.700 4.400H1.700C1.900 8.400-1.900 8.400-1.700 4.400Z"/></g>`}}return `<g fill="${INK}" opacity="${o}">${s}</g>`};
const curve=(x0,y0,cx,cy,x1,y1,n=10)=>Array.from({length:n+1},(_,i)=>{const u=i/n,v=1-u;return [v*v*x0+2*v*u*cx+u*u*x1,v*v*y0+2*v*u*cy+u*u*y1]});
const roof=(x,y,r)=>{const b=y-r*.72,t=y-r*1.95,w=r*.74;let h='';for(let i=1;i<9;i++)h+=`M${f(x+(i/9)*w)} ${f(b)}L${f(x+i*.5)} ${f(t+8+i*3)}`;return sk(`M${f(x-w)} ${f(b)}Q${f(x-w*.3)} ${f(y-r*1.2)} ${x} ${f(t)}Q${f(x+w*.3)} ${f(y-r*1.2)} ${f(x+w)} ${f(b)}Z`,2,1,'#c79f63')+sk(h,1,.8)+sk(`M${x} ${f(t)}v-15l12 4-12 4`,1.4,1,'#a8522f')};
const X=-900,Y=-130,W=3000,H=1760,box=`x="${X}" y="${Y}" width="${W}" height="${H}"`,font=(n,u)=>`@font-face{font-family:"${n}";src:url(data:font/woff2;base64,${fs.readFileSync(R0+'fonts/'+u).toString('base64')})}`;
// 접힌 자국
let fold='';for(let i=0;i<6;i++)fold+=`<rect x="${X+i*500}" y="${Y}" width="500" height="${H}" fill="url(#p${i%2})"/>`;for(let i=1;i<6;i++)fold+=`<path d="M${X+i*500} ${Y}V${Y+H}" stroke="${i%2?'#5a3413':'#fff0c4'}" stroke-width="2.2" opacity=".5"/><path d="M${X+i*500+2.4} ${Y}V${Y+H}" stroke="${i%2?'#fff0c4':'#5a3413'}" stroke-width="1.6" opacity=".4"/>`;
for(const y of [437,1040])fold+=`<rect x="${X}" y="${y-60}" width="${W}" height="60" fill="url(#q)"/><path d="M${X} ${y}H${X+W}" stroke="#5a3413" stroke-width="2" opacity=".42"/><path d="M${X} ${y+2.2}H${X+W}" stroke="#fff0c4" stroke-width="1.6" opacity=".45"/>`;
const blob=(x,y,rx,ry,c,o)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}"/>`;
const flour=(x,y,s,a=0)=>`<g transform="translate(${x} ${y}) scale(${s}) rotate(${a})">${sk('M0 0C30-26 74-22 84 4 90 24 62 34 56 16 52 4 68 0 70 10M0 0C-30-26-74-22-84 4-90 24-62 34-56 16-52 4-68 0-70 10M0 0C8-20 0-34 0-44 0-34-8-20 0 0M24-14q8-16 24-16-4 14-20 16M-24-14q-8-16-24-16 4 14 20 16',2)}</g>`;
const svg=`<svg id="s" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${X} ${Y} ${W} ${H}"><defs>
<linearGradient id="p0"><stop stop-color="#fff0c4" stop-opacity=".2"/><stop offset="1" stop-color="#6b3f17" stop-opacity=".14"/></linearGradient><linearGradient id="p1"><stop stop-color="#6b3f17" stop-opacity=".16"/><stop offset="1" stop-color="#fff0c4" stop-opacity=".18"/></linearGradient><linearGradient id="q" x2="0" y2="1"><stop stop-color="#6b3f17" stop-opacity="0"/><stop offset="1" stop-color="#6b3f17" stop-opacity=".16"/></linearGradient>
<filter id="b"><feGaussianBlur stdDeviation="50"/></filter>
<filter id="w" ${box} filterUnits="userSpaceOnUse"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="4" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .006" numOctaves="5" seed="11"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .24  0 0 0 0 .08  2 0 0 0 -.86"/></filter>
<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .17  0 0 0 0 .06  0 1.2 0 0 -.52"/></filter>
<filter id="cr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".014" numOctaves="5" seed="9"/><feDiffuseLighting surfaceScale="2.6" lighting-color="#fff"><feDistantLight azimuth="230" elevation="62"/></feDiffuseLighting></filter></defs>
<rect ${box} fill="${PAPER}"/><g filter="url(#b)">${blob(-700,200,260,130,'#a9743a',.4)}${blob(1900,900,260,190,'#a9743a',.4)}${blob(-300,1350,300,120,'#9c672f',.35)}${blob(1500,100,300,120,'#9c672f',.3)}${blob(620,700,560,420,'#f0dcab',.5)}</g>${fold}
<g filter="url(#w)">${art.sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('')}
<g id="c">${src}</g><g id="h"></g>${forest}${roof(600,238,68)}${roof(1128,388,50)}${roof(209,912,44)}${roof(205,384,70)}${roof(995,384,70)}
${castle(-520,560,1.25)}${village(1760,760)}
${ribbon(600,-52,470,76,"The Marauder’s Map",52,14)}${ribbon(-520,650,420,70,'Hogwarts',50,12)}${ribbon(1760,830,330,58,'Hogsmeade',40,10)}
${flour(-520,770,1.1)}${flour(1760,935,.9)}
${word('Messrs Moony, Wormtail, Padfoot &amp; Prongs','M-880 1060Q-560 1000-240 1060',36,.9,1)}${word('are proud to present','M-800 1108Q-560 1060-320 1108',30,.8,1)}
${word('Mischief managed','M1480 470Q1740 400 2000 470',58,.9,1)}${word('Black Lake','M1212 1010V640',34,.9,2)}
${steps(curve(-330,820,-160,900,-60,800))}${steps(curve(-60,800,20,1000,20,1130))}${steps(curve(250,1128,440,1092,640,1128,14))}${steps(curve(1240,440,1330,360,1300,240))}${steps(curve(1240,1090,1330,860,1500,830,14))}${steps(curve(-800,1300,-540,1230,-290,1290,14))}${steps(curve(1480,1260,1700,1220,1960,1290,14))}${steps(curve(800,1128,890,1100,1000,1128))}
${steps([[250,452],[520,452]],.32,.72)}${steps([[350,520],[350,830]],.32,.72)}${steps([[960,858],[720,858]],.32,.72)}${steps([[850,820],[850,500]],.32,.72)}${steps([[300,1335],[640,1335]],.32,.72)}${ribbon(-250,905,118,30,'Padfoot',22,3)}${ribbon(1390,1010,112,30,'Prongs',22,3)}${ribbon(560,1078,90,22,'Moony',18,3)}${ribbon(-540,1330,130,30,'Wormtail',22,3)}
</g><rect ${box} filter="url(#cr)" style="mix-blend-mode:multiply" opacity=".5"/><rect ${box} filter="url(#n)" opacity=".55"/><rect ${box} filter="url(#g)" opacity=".5"/></svg>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1.15});await p.setContent(`<style>${font('Great Vibes','great-vibes.woff2')}body{margin:0;background:#000}svg{display:block}.wt{font:5px "Great Vibes";fill:${INK}}</style>`+svg);await p.evaluate(()=>document.fonts.load('40px "Great Vibes"'));
await p.evaluate(W=>{const NS='http://www.w3.org/2000/svg';for(const t of document.querySelectorAll('.wt')){const e=document.getElementById(t.dataset.w),L=e.getTotalLength(),n=Math.ceil(L/2.2);let d='';if(e.tagName!=='path'){for(let i=0;i<=L;i+=4){const q=e.getPointAtLength(i);d+=(i?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1)}const q=document.createElementNS(NS,'path');q.id=e.id+'p';q.setAttribute('d',d);q.setAttribute('fill','none');t.before(q)}
 const tp=document.createElementNS(NS,'textPath');tp.setAttribute('href','#'+(e.tagName==='path'?e.id:e.id+'p'));tp.textContent=W.repeat(Math.ceil(n/W.length)).slice(0,n);t.setAttribute('dy','1.6');t.append(tp)}},WORDS);
await p.waitForTimeout(200);await p.screenshot({path:process.argv[2]||'map.jpg',quality:95,type:'jpeg'});
await b.close()})();
