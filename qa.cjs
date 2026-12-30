const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const dom={},store={},events={};
const document={querySelector:q=>dom[q]??={classList:{add(){},remove(){}}},documentElement:{style:{setProperty(){}}},body:{},addEventListener:(k,f)=>events[k]=f};
const ctx={crypto:require("node:crypto"),structuredClone,document,window:{},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},scrollTo(){},assert,console,events,setTimeout,clearTimeout};
let js=fs.readFileSync('index.html','utf8').split('<script>').pop().split('</script>')[0];
vm.runInNewContext(js.slice(0,js.lastIndexOf('}'))+';globalThis.test=code=>eval(code)}',ctx);
ctx.test(`
clockOff=startIndex()*DAYMS-(9-ROLL)*3600000+3600000-Date.now();assert.equal(today(),1);
A.enter();render(); A.sortStart();assert(ui.pop);A.popOk();ui.nm='테스트';A.ep({id:'cat'});A.sortStart();
for(let i=0;i<SORTQ.length;i++){A.sortAns({id:0});render()}
assert(!ui.sort.res);A.sortBack();assert.equal(ui.sort.a.length,SORTQ.length-1);A.sortAns({id:0});render();A.sortHush({id:''});if(ui.sort.tie){render();A.sortTie({id:ui.sort.tie[0]})}render();assert($('#m').innerHTML.includes(HOUSES[ui.sort.res].n));A.sortLook();render();A.enroll();assert(S.house);render();
isAdmin=true;for(let y=1;y<=7;y++){S.year=y;for(const [id] of TABS){A.go({id});render();assert($('#m').innerHTML.length>10,id);checkTitles()}}
console.log('tabs',TABS.length,'years 1-7'); A.gateBack();render();assert(ui.gate);A.enter();
`)
ctx.test(`
A.popOk();A.go({id:'me'});A.wqIntro();render();A.wqPick();A.wqC({id:CK[0]});A.wqDone();assert(S.wand);
A.pat();A.feed();A.brush();assert(cp().love>0);
for(const key in looks)for(const i in looks[key]){A.style({key,id:i});render()}
A.hair({id:7});A.skin({id:4});save();S=loadLocal();assert.equal(S.cut,looks.cut.length-1);for(const k in looks)for(const i in looks[k])assert(avFull({...S,[k]:+i}).includes('<rect'));assert.equal(S.skin,4);
A.go({id:'room'});A.roomEdit();A.furnish();render();A.roomCancel();
const balance=S.coin;A.buy({id:'S041'});assert.equal(S.coin,balance-IT.S041.p);
A.roomEdit();A.mirror();A.mood({id:2});A.furnish();assert.equal(ui.rd.bed,'S041');A.roomCancel();assert(!S.room.bed);
for(const id in IT)if(IT[id].slot)add(id,1);add('S046',1);
A.roomEdit();A.mirror();A.mood({id:1});A.wallp({id:3});A.furnish();render();A.take({id:'S046'});A.take({id:'S046'});assert.equal(ui.rd.furn.filter(f=>f.id==='S046').length,2);A.take({id:'S046'});assert.equal(ui.rd.furn.filter(f=>f.id==='S046').length,2);RM.sel=ui.rd.furn.findIndex(f=>f.id==='S046');assert(moveSel(0,1)||moveSel(1,0)||moveSel(-1,0));A.fflip();const lp={...ui.rd.furn[RM.sel]};assert.equal(lp.f,1);A.roomSave();save();S=loadLocal();
assert(S.mood===1&&S.wallp===3);assert(S.furn.some(f=>f.id===lp.id&&f.x===lp.x&&f.y===lp.y&&f.f===1));assert.equal(placed('S046'),2);assert.equal(free('S046'),0);for(const [k] of SLOTS)assert(S.room[k],k);
A.roomEdit();A.roomClear();A.roomSave();assert(!S.room.bed);assert.equal(S.furn.length,0);{const old=fix({...S,furn:undefined,bedding:undefined,room:{bed:'S043',desk:'S044',deco:'S045',light:'S046',wall:'S047',floor:'S049',pet:'S050'},rpos:{desk:[3,6]}});assert.equal(old.furn.length,7);assert(old.furn.some(f=>f.id==='S044'&&f.x===3&&f.y===6));assert.deepEqual(old.bedding,['S043']);assert.equal(old.room.bed,'S043');assert.equal(old.room.desk,'S044')}
A.go({id:'class'});for(const id of ['spell','hist','potion','herb']){A.cls({id});if(ui.cls){ui.cls.phase='in';for(const id of [...ui.cls.seq])A.rune({id});A.clsEnd()}}
assert.equal(S.d.cls,3);A.go({id:'spell'});assert(known().length);A.prac({id:known()[0].id});A.go({id:'duel'});render();A.duel();render();{const w=S.duelWin;let n=0;while(!ui.duel.res&&n++<300){const u=ui.duel;A.duelEnd();assert(ui.duel);if(u.turn==='me')A.cast({id:'a0'});else A.guard({id:'d0'});render()}assert(ui.duel.res);assert(S.duelWin-w===(ui.duel.op.hp?0:1));A.duelEnd();assert(!ui.duel)}
// 모든 주문과 학년으로 끝까지 겨뤄 보고, 규칙(최소 1, 실패 절반, 횟수 제한)을 확인해요
{const keep=JSON.stringify(S);for(let y=1;y<=7;y++)for(const f of ['dawn','dusk'])for(let t=0;t<25;t++){S.year=y;S.fac=f;for(const k in S.sk)S.sk[k]=y*8;S.xp=S.xp.map(()=>y*180);S.d.duel=0;A.duel();const u=ui.duel;assert(u.me.st.every(v=>v>=5&&v<=100));let n=0;
 while(!u.res&&n++<400){const c=u.me.bag.filter(s=>(s.ty==='d')===(u.turn==='op')&&u.me.left[s.id]>0),s=c.length&&rnd(5)?pick(c):BASIC[u.turn==='me'?'a':'d'];A[u.turn==='me'?'cast':'guard']({id:s.id});const h=$('#m');render();assert(!/undefined|NaN/.test(h.innerHTML));const l=u.last;if(l.c)assert(l.c.miss?!l.dmg:l.dmg===Math.max(1,l.c.A-l.c.D));assert(Object.values(u.me.left).concat(Object.values(u.op.left)).every(v=>v>=0))}
 assert(u.res);A.duelEnd()}S=fix(JSON.parse(keep));}
{const o=fix({v:2,name:'옛',house:'sol',sk:{guard:3},prac:{pien:5},lowEver:['5']});assert.equal(o.mast.pien,20);assert.equal(o.lowEver.length,0);const k=S;S=o;assert.equal(o.xp[NERVE],30);assert.equal(stat(NERVE),14);assert.equal(stat(WIT),5);S.year=4;S.xp[NERVE]=TOT[60]-TOT[10];assert.equal(stat(NERVE),60);S.year=1;assert.equal(stat(NERVE),40);S.year=4;S.d.die=S.d.thr=3;assert.equal(rerolls(),1);{ui.rolling=false;S.d.die=2;A.reroll();assert(!S.d.rr&&S.d.die===2);S.d.die=3;A.reroll();assert(S.d.rr===1&&S.d.die!==3);const die=S.d.die;A.reroll();assert.equal(S.d.die,die)}S=k}
// 수업 말고 오르는 길: 하루 한 번, 야망은 1~2학년만. 저장해도 남아요
{const keep=JSON.stringify(S);S.house='';S.xp=[0,0,0,0,0];for(const k in S.sk)S.sk[k]=2;S.d=freshD();S.year=1;const id=known()[0].id,brew=()=>{for(const [k,n] of REC[0].need)add(k,n);A.make({id:0});for(const [id] of REC[0].need)A.brewIn({id})};
 A.prac({id});A.prac({id});assert.equal(S.xp[GRIT],0);A.prac({id});assert.equal(S.xp[GRIT],10);assert.equal(stat(GRIT),6);assert(ui.msg.includes('인내 경험치 +10'));brew();assert.equal(S.xp[DRIVE],10);brew();assert.equal(S.xp[DRIVE],10);
 S=fix(JSON.parse(JSON.stringify(S)));assert.equal(S.xp[DRIVE],10);brew();assert.equal(S.xp[DRIVE],10);S.d=freshD();S.year=3;brew();assert.equal(S.xp[DRIVE],10);S.year=1;
 // 경험치 곡선과 학년 상한
 assert.equal(TOT[50],450);assert.equal(TOT[100],1425);S.xp[WIT]=0;for(let i=0;i<200;i++)addXp(WIT,10);assert.equal(stat(WIT),40);assert.equal(S.xp[WIT],TOT[40]);assert.equal(statXp(WIT),null);S.year=2;assert.equal(stat(WIT),40);addXp(WIT,13);assert.equal(stat(WIT),41);S.house='tem';assert.equal(stat(WIT),43);S.house='';S.year=7;S.xp[WIT]=9999;assert.equal(stat(WIT),100);S.year=1;
 // 강의 예약: 차례대로 끝나고, 창을 닫아도 흐르고, 취소와 직접 끝내기가 돼요
 const off=clockOff,H=36e5;S.d=freshD();S.xp=[0,0,0,0,0];S.lec=[];S.lecLog=[];A.go({id:'class'});const lm=lecMs();for(const k of ['spell','hist','guard'])A.lec({id:k});A.lec({id:'potion'});assert.equal(S.lec.length,3);assert.equal(S.d.cls,3);render();assert($('#m').innerHTML.includes('강의 듣는 중'));
 A.lecOff({id:S.lec[0].k});assert.equal(S.lec.length,3);A.lecOff({id:S.lec[2].k});assert.equal(S.d.cls,2);assert(!S.d.subs.includes('guard'));assert(!syncLec());
 clockOff+=lm+1000;assert(syncLec());assert.equal(S.lec.length,1);assert.equal(S.xp[GIFT],10);assert.equal(S.dq.c>0,true);render();assert($('#m').innerHTML.includes('마법 주문 강의를 마쳤어요'));assert($('#tabs').innerHTML.includes('ndot'));A.lecRead();ui.pop=null;
 S=fix(JSON.parse(JSON.stringify(S)));A.lecNow({id:S.lec[0].k});assert.equal(S.d.cls,2);clockOff+=5*H;assert(!syncLec());ui.cls.phase='in';for(const id of [...ui.cls.seq])A.rune({id});assert.equal(S.lec.length,0);assert.equal(S.xp[WIT],12);render();assert($('#m').innerHTML.includes('지혜 경험치 +12'));A.clsEnd();ui.pop=null;
 S.d=freshD();A.lec({id:'spell'});A.lec({id:'herb'});clockOff+=9*H;assert(syncLec());assert.equal(S.lec.length,0);assert.equal(S.lecLog.length,2);S.d=freshD();A.lec({id:'spell'});clockOff-=20*H;assert(!syncLec());assert(S.lecAt<=nowMs());clockOff=off;ui.pop=null;
 A.go({id:'duel'});S.sk.spell=1;S.sk.guard=0;render();assert(ui.duel===null&&$('#m').innerHTML.includes('1번 더 들으면'));S.sk.spell=2;render();assert(!$('#m').innerHTML.includes('dtip'));S=fix(JSON.parse(keep));ui.msg=''}
// 결투 밖 효과: 확률을 끝까지 올리거나 내려서 확인해요
{const keep=JSON.stringify(S),R=Math.random;S.house='';for(const k in S.sk)S.sk[k]=200;S.xp=S.xp.map(()=>2000);S.lec=[];S.d=freshD();S.year=7;
 Math.random=()=>0;A.cls({id:'fly'});ui.cls.phase='in';A.rune({id:5});assert(ui.cls.retry&&ui.cls.phase==='in');A.rune({id:5});assert.equal(ui.cls.phase,'done');assert(!ui.cls.great);A.clsEnd();
 A.cls({id:'beast'});ui.cls.phase='in';const it=has('S015');for(const id of [...ui.cls.seq])A.rune({id});assert(ui.cls.great);assert.equal(has('S015'),it+3);assert(ui.cls.level.ms>rules[6].ms);render();A.clsEnd();
 for(const [k,n] of REC[0].need)add(k,n);const p=has('P01');A.make({id:0});for(const [id] of REC[0].need)A.brewIn({id});assert.equal(has('P01'),p+2);
 S.coin=50;const b=[];S.bpos=BOARD.findIndex(x=>x[0]==='clock');landOn(b);assert.equal(S.coin,50);
 Math.random=()=>.999;S.d.seen=[];landOn(b);assert(S.coin<50);
 Math.random=R;S.wand??={w:WK[0],c:CK[0],l:'28cm',f:FLEX[0]};S.d.duel=0;A.duel();A.duelQuit();render();ui.pop.opts[1][1]();ui.pop=null;assert(!ui.duel);S=fix(JSON.parse(keep))}
A.go({id:'craft'});A.demo();for(const [id] of REC[ui.brew.i].need)A.brewIn({id});assert(S.d.demo);
A.permit();A.go({id:'town'});A.forest();A.job({id:JOBS[0][0]});assert(!S.jobs&&!S.d.forest);
{const at=k=>TBOARD.findIndex(x=>x[4]===k||x[0]===k);S.tpos=at('forest');A.forest();assert(S.d.forest===1&&ui.tev.b[0]);S.tpos=at('post');A.job({id:'pack'});assert(!S.jobs);A.job({id:'post'});assert.equal(S.jobs,1);
 // 마을 지도: 모든 칸이 이어지고, 네 방향으로 고를 수 있어요
 for(let a=0;a<MT.L.length;a++){const got=new Set();for(const d in DIRV){const k=pickLink(a,d);if(k)got.add(k.to)}for(const k of MT.L[a])assert(got.has(k.to),'town '+(TBOARD[a]?.[1]||a+':'+MT.at(a))+'->'+(TBOARD[k.to]?.[1]||k.to+':'+MT.at(k.to)))}
 assert.equal(MT.routes(0).size,TBOARD.length-1);const used=new Set();
 for(const x of TBOARD){assert(TKIND[x[0]],x[0]);if(x[0]==='event')for(const [t,fx] of TEV[x[1]]){assert(t);for(const k in fx.items||{})assert(LOOT.includes(k)||PIX[k])}if(x[0]==='clue')assert(TCLUE[x[1]]);if(x[0]==='spot')for(const k of x[6].split(' '))assert(LOOT.includes(k));if(x[0]==='shop')used.add(x[4]);if(x[0]==='job')assert(JOBS.some(j=>j[0]===x[4]))}
 assert.equal(Object.keys(TEV).length,TBOARD.filter(x=>x[0]==='event').length);assert.equal([...used].sort().join(),Object.keys(TSHOP).sort().join());
 // 모든 호그스미드 물건은 딱 한 가게에서 팔아요
 assert.equal(Object.values(TSHOP).flatMap(s=>s.ids).sort().join(),SHOPS.h.flatMap(x=>x[1]).sort().join());
 S.coin=5000;S.tpos=0;ui.tin='';const h=has('H003'),h21=has('H021'),co=S.coin;A.buy({id:'H003'});assert.equal(S.coin,co);for(const k in TSHOP){S.tpos=at(k);A.tact();assert.equal(ui.tin,k);render();assert($('#m').innerHTML.includes(TSHOP[k].n));if(k==='candy'){A.buy({id:'H003'});A.buy({id:'H021'});assert(has('H003')===h+1&&has('H021')===h21)}A.tout();assert(!ui.tin)}S.coin=co;
 // 하루 다섯 번, 같은 곳은 한 번
 const looks=TBOARD.map((x,i)=>i).filter(canSearch);for(const i of looks){S.tpos=i;A.tact();A.tact();render()}assert.equal(S.d.tn,TDICE);assert.equal(S.d.tseen.length,TDICE);for(const i of looks){S.d.tn=0;S.d.tseen=[];S.d.clues=0;S.clue=0;S.tpos=i;A.tact();assert(ui.tev.b.length&&!ui.tev.b.join().includes('undefined'));render()}
 assert.equal(fix({...JSON.parse(JSON.stringify(S)),tpos:99999}).tpos<MT.L.length,true);assert.equal(fix(JSON.parse(JSON.stringify(S))).d.tseen.length,1);S.tpos=0;S.clue=0;S.d.clues=0;S.dq.q=0}
assert(S.jobs);render();
A.go({id:'inq'});const move=()=>{A.roll();if(S.d.die){render();const o=[...goable(S.bpos,S.d.die).keys()];if(o.length)A.step({id:o[rnd(o.length)]});else A.look({})}render()};
for(let i=0;i<40;i++)move();assert.equal(rollsLeft(),0);assert.equal(S.d.rolls,DICE+S.d.more);assert.equal(S.dq.q,S.d.rolls);
assert(PN>=150);assert.equal(new Set(BOARD.map(x=>x[1]+x[4]+x[5])).size,PN);assert.equal(new Set(ROADS.flatMap(x=>x.slice(0,2))).size,PN+WAYS.length);for(let i=1;i<BOARD.length;i++)assert(stepsTo(0,i)>0);for(const x of BOARD){if(x[0]==='event')for(const [t,fx] of HALLEV[x[4]]){assert(t);for(const k in fx.items||{})assert(LOOT.includes(k)||PIX[k])}if(x[0]==='spot'){if(x[4])assert(SPOTS.some(s=>s[0]===x[4]));else for(const k of x[7].split(' '))assert(LOOT.includes(k)||PIX[k],k)}assert(!x[1]||x[1].length<10);if(x[0]==='clue')assert(PLACES.some(p=>p[0]===x[4]))}A.peek({id:53});render();A.peek({id:53});assert.equal(ui.peek,-1);for(let i=0;i<PN+WAYS.length;i++)for(const [to,path] of reach(i,12)){assert(to!==i&&to<PN&&path.length<=12);path.reduce((a,b)=>(assert(M1.L[a].some(k=>k.to===b)),b),i)}
S.tab='inq';
// 직접 걷기: 어느 점에서든 네 방향만으로 이웃한 칸을 모두 고를 수 있어요
for(let a=0;a<M1.L.length;a++){const got=new Set();for(const d in DIRV){const k=pickLink(a,d);if(k)got.add(k.to)}for(const k of M1.L[a])assert(got.has(k.to),a+'->'+k.to)}
{const w0=PN;S.bpos=w0;S.d.die=2;S.d.seen=[];A.look({});assert(S.bpos<PN&&!S.d.die&&ui.bev.b.length);S.d.clues=2;S.clue=0;S.d.seen=[];S.bpos=BOARD.findIndex(x=>x[0]==='clue');landOn([]);assert.equal(S.clue,0);S.d.clues=0;S.d.seen=[];landOn([]);assert.equal(S.clue,1);S.clue=0}
// 잠긴 곳은 고를 수 없고, 잠긴 곳에 서서 멈추면 가장 가까운 열린 곳을 조사해요
{const h=S.house,c=BOARD.findIndex(x=>x[6]==='noc'),f=nearby(c).find(i=>!BOARD[i][6]);S.house='sol';S.bpos=f;S.d.die=12;S.d.seen=[];assert(reach(f,12).has(c)&&!goable(f,12).has(c));A.step({id:c});assert(S.bpos===f&&S.d.die===12);S.bpos=c;S.d.seen=[];A.look({end:1});assert(!cellLock(BOARD[S.bpos])&&!S.d.die);S.house=h;S.d.seen=[];S.clue=0;S.d.clues=0;S.bpos=0}
{const h=S.house,c=BOARD.findIndex(x=>x[6]==='noc');S.house='sol';assert(cellLock(BOARD[c]));S.bpos=c;const b=[];S.d.seen=[];landOn(b);assert(b[0].includes('암호')&&!S.d.seen.length);S.house='noc';assert(!cellLock(BOARD[c]));S.house=h;S.bpos=0}
{const o=JSON.parse(JSON.stringify(S));delete o.mv;o.bpos=30;o.d.seen=['5'];o.d.die=4;const f=fix(o);assert(f.bpos===0&&!f.d.seen.length&&!f.d.die&&f.mv===2)}
S.d.rolls=0;S.d.die=3;S.bpos=0;const r0=S.d.rolls;A.roll();assert.equal(S.d.rolls,r0);A.step({id:0});assert.equal(S.d.die,3);assert.equal(fix(JSON.parse(JSON.stringify(S))).d.die,3);S.d.die=0;
for(const pass of [0,1])for(let from=0;from<BOARD.length;from++)for(let t=0;t<12;t++){S.d.libPass=S.d.starComplete=pass;S.d.rolls=0;S.d.spots=[];if(t%3)S.d.seen=[];S.bpos=from;S.clue=t%5;S.coin=t;move();assert(!S.d.die);assert(!['stairs','passage'].includes(BOARD[S.bpos][0]));assert(ui.bev.b.length&&!ui.bev.b.join().includes('undefined'));if(BOARD[S.bpos][4]==='restricted'&&!pass)assert(!S.d.spots.includes('restricted'))}
// 불이익과 판정: 글과 보상이 바르고, 돈과 점수는 0 아래로 내려가지 않아요
MISHAP.forEach((m,w)=>{for(const [t,l] of m){assert(t&&(l.coin<0||l.pts<0));assert(!(l.coin<(w===3?-45:-20)||l.pts<-2))}});assert(MISHAP.length===4&&DARE.length===4);
for(const j of DARE.flat()){assert(j.length===7&&STAT[j[1]]&&(j[6].coin<0||j[6].pts<0));for(const k in j[4].items||{})assert(LOOT.includes(k)||PIX[k])}
for(const tb of ['inq','town'])for(const j of DARE.flat())for(let n=0;n<12;n++){S.tab=tb;const key=tb==='town'?'tev':'bev';S.coin=n%3*7;S.pts=n%2;ui[key]={t:'x',b:[j[0]],loot:[],ask:j};A.dare({id:n%4?1:0});assert(S.coin>=0&&S.pts>=0&&!ui[key].ask&&ui[key].b.length&&!ui[key].b.join().includes('undefined'));const c0=S.coin;A.dare({id:1});assert.equal(S.coin,c0)}
S.tab='inq';ui.tev=ui.bev=null;
S.d.rolls=DICE;assert.equal(fix({...S,bpos:PN+WAYS.length+1}).bpos,1);assert.equal(fix({...S,bpos:undefined}).bpos,0);render();
A.go({id:'race'});A.amt({id:10});A.bet({id:0});assert(S.d.race);render();
ui.draft='테스트 편지';A.draftSave();assert(S.drafts.length);A.fort();clockOff+=DAYMS;assert(syncDay());assert.equal(S.day,2);assert(!S.d.cls);render();
assert.equal(fix({...S,tab:'admin'}).tab,'home');assert(fix({...S,house:'missing'}).name);
console.log('gameplay passed');
`)
// 방학: 학기 날짜가 멈추고 학교 활동이 쉬고, 끝나면 새 학기 1일째와 용돈 한 번
// 다이애건 앨리: 방학에 모든 학년이 가고, 동전과 물건만 오가요. 녹턴 앨리는 5학년부터예요
ctx.test(`{const keepS=JSON.stringify(S),R=Math.random,set=v=>registry.get('vac').set(v),at=k=>ABOARD.findIndex(x=>x[4]===k||x[0]===k),grow=()=>[S.exp,S.pts,S.xp.join(),S.clue].join();
 ui.cls=ui.duel=ui.brew=ui.rd=ui.pop=null;ui.rolling=false;ui.dw='';ui.gate=false;isAdmin=false;S.prof=0;S.year=1;S.rt=1;S.day=today();S.d=freshD();S.wand={w:WK[0],c:CK[0],l:'28cm',f:FLEX[0]};S.tab='home';set([0,0,0]);ui.tin='';ui.tev=null;
 // 학기 중에는 못 가고, 단추를 직접 불러도 아무 일이 없어요
 A.go({id:'alley'});render();assert($('#m').innerHTML.includes('방학에만 갈 수 있는'));assert(!canWalk());S.apos=at('coin');S.coin=500;A.tact();A.wandLook();assert(!ui.tev&&!S.d.an);A.tstep({id:3});assert.equal(S.apos,at('coin'));ui.tin='a_ice';A.buy({id:'D001'});A.buy({id:'M001'});assert(!has('D001')&&S.coin===500);ui.tin='';
 set(vacPlan('now',5));S.vs=0;syncVac();ui.pop=null;assert(onVac());assert.equal(menuTo('map','inq'),'alley');A.go({id:'alley'});S.apos=0;render();assert($('#m').innerHTML.includes('다이애건 앨리 지도'));assert(canWalk());assert(!canVisit());
 // 그림과 길, 이야기 자료
 S.year=7;for(let a=0;a<MA.L.length;a++){const got=new Set();for(const d in DIRV){const k=pickLink(a,d);if(k)got.add(k.to)}for(const k of MA.L[a])assert(got.has(k.to),'alley '+(ABOARD[a]?.[1]||a+':'+MA.at(a))+'->'+(ABOARD[k.to]?.[1]||k.to+':'+MA.at(k.to)))}
 assert.equal(MA.routes(0).size,ABOARD.length-1);assert.equal(new Set(ABOARD.map(x=>x[1])).size,ABOARD.length);
 assert.equal(Object.keys(AEV).sort().join(),ABOARD.filter(x=>x[0]==='event').map(x=>x[1]).sort().join());assert.equal(Object.keys(ASHOP).sort().join(),ABOARD.filter(x=>x[0]==='shop').map(x=>x[4]).sort().join());
 for(const x of ABOARD){assert(AKIND[x[0]]);if(x[0]==='spot')for(const k of x[6].split(' '))assert(IT[k])}
 for(const [t,fx] of [...Object.values(AEV).flat(),...MISHAP[2],...MISHAP[3]]){assert(t&&!fx.exp&&!fx.pts&&(fx.coin||fx.items),t);for(const k in fx.items||{})assert(IT[k])}
 for(const j of [...DARE[2],...DARE[3]])assert(!j[4].exp&&!j[4].pts&&!j[6].pts,j[0]);
 for(const s of Object.values(ASHOP))for(const id of s.ids)assert(IT[id]?.p>0&&IT[id].c!=='broom',id);for(const id in IT)if(IT[id].v)assert((id==='D011'?!IT[id].p:Object.values(ASHOP).some(s=>s.ids.includes(id)))&&PIX[id]&&!BUFF[id]?.d,id);
 // 녹턴 앨리: 4학년까지는 걸어서도 눌러서도 못 들어가고, 막다른 길이라 다른 곳은 다 갈 수 있어요
 const noc=ABOARD.map((x,i)=>i).filter(i=>ABOARD[i][5]===NOC);assert.equal(noc.length,4);S.year=4;for(let a=0;a<MA.L.length;a++)if(!noc.includes(a))for(const d in DIRV)assert(!noc.includes(pickLink(a,d)?.to));
 {const seen=new Set([0]),q=[0];while(q.length)for(const k of MA.L[q.pop()])if(!alleyShut(k.to)&&!seen.has(k.to)){seen.add(k.to);q.push(k.to)}assert.equal(seen.size,MA.L.length-4)}
 S.apos=0;A.tstep({id:noc[0]});assert.equal(S.apos,0);S.apos=noc[0];A.tact();assert(!S.d.an);S.apos=0;ui.peek=noc[1];render();assert($('#m').innerHTML.includes('5학년부터')&&!$('#m').innerHTML.includes('걸어가서'));ui.peek=-1;S.year=5;S.apos=0;A.tstep({id:noc[0]});assert.equal(S.apos,noc[0]);assert.equal(S.d.an,1);
 // 하루 다섯 번(아이스크림을 먹으면 여섯 번), 같은 곳은 한 번, 성적과 점수는 그대로
 S.year=1;S.d=freshD();S.buf=[];const g0=grow(),can=ABOARD.map((x,i)=>i).filter(canSearch);assert.equal(can.length,ABOARD.length-1-1-8-4);for(const i of can){S.apos=i;ui.tev=null;A.tact();render();if(ui.tev?.ask)A.dare({id:1});A.tact()}assert.equal(S.d.an,TDICE);add('D001',2);A.eat({id:'D001'});assert.equal(aLeft(),1);A.eat({id:'D001'});assert.equal(has('D001'),1);for(const i of can){S.apos=i;A.tact()}assert.equal(S.d.an,TDICE+1);
 for(let n=0;n<60;n++)for(const i of [...can,...noc]){S.year=7;S.d.an=0;S.d.aseen=[];S.coin=n%4*30;S.apos=i;ui.tev=null;A.tact();assert(ui.tev.b.length&&!ui.tev.b.join().includes('undefined'));if(n<2)render();if(ui.tev.ask)A.dare({id:n%5?1:0});assert(S.coin>=0)}assert.equal(grow(),g0);
 // 아이스크림 효과는 앨리에서만
 S.buf=['D002','D003'];S.coin=100;S.tab='alley';const p1=dareP(0);lose({coin:-15});assert.equal(S.coin,92);S.tab='town';lose({coin:-15});assert.equal(S.coin,77);assert(p1>dareP(0));S.tab='alley';S.buf=[];for(let i=0;i<40;i++){S.d.snk=0;S.buf=[];add('H002',1);A.eat({id:'H002'});assert(!S.buf.some(k=>IT[k]?.v))}S.buf=[];
 // 가게와 지팡이, 책, 망토
 S.year=1;S.coin=9000;for(const k in ASHOP){S.apos=at(k);A.tact();assert.equal(ui.tin,k);render();assert($('#m').innerHTML.includes(ASHOP[k].n));const id=ASHOP[k].ids[0],h=has(IT[id].give||id);A.buy({id});assert(has(IT[id].give||id)===h+(IT[id].q||1),id);A.buy({id:'H049'});assert(!S.brooms.includes('H049'));A.tout()}
 S.apos=at('wand');render();const w=JSON.stringify([S.wand.w,S.wand.c]),old=S.wand.l+S.wand.f,c=S.coin;A.wandLook();assert(ui.tev.b.length===2);A.wandTune();assert.equal(S.coin,c-WTUNE);assert(S.wand.l+S.wand.f!==old&&JSON.stringify([S.wand.w,S.wand.c])===w);assert.equal(JSON.stringify(fix(JSON.parse(JSON.stringify(S))).wand),JSON.stringify(S.wand));S.coin=WTUNE-1;A.wandTune();assert.equal(S.coin,WTUNE-1);
 A.read({id:'D006'});assert(BOOKS.D006.includes(ui.pop.b));ui.pop=null;add('D009',1);A.wear({id:'D009'});assert(avFull(meP(),100).includes(CLOAK.D009)||S.robe===2);S.tab='me';render();S=fix(JSON.parse(JSON.stringify(S)));assert(S.wear==='D009'&&has('D006')&&S.d.aseen.length);assert.equal(fix({...S,apos:99999}).apos<MA.L.length,true);
 // 방학이 끝나면 닫히고, 교수는 학기 중에도 미리 볼 수 있어요
 S.tab='alley';set([0,0,0]);ui.tin='a_ice';render();assert($('#m').innerHTML.includes('방학에만 갈 수 있는'));isAdmin=true;S.prof=1;ui.tin='';render();assert(canAlley()&&canWalk()&&$('#m').innerHTML.includes('조사 제한 없음'));
 isAdmin=false;S=fix(JSON.parse(keepS));Math.random=R;ui.tev=null;ui.peek=-1;ui.pop=null;ui.tin='';ui.msg='';render();console.log('alley passed')}`);
// 편지: 엽서, 주제, 여러 명에게 보내기, 펜팔. 서버는 흉내 내고 두 사람이 서로 주고받아요
ctx.test(`globalThis.mailTest=async()=>{const keepS=JSON.stringify(S),sb0=sb,uid0=uid,oth0=others,ext0=ext,ready0=polled,set=v=>registry.get('vac').set(v),off0=clockOff;let sent=[],fail=false,shape=null;
 ui.cls=ui.duel=ui.brew=ui.rd=ui.pop=null;ui.dw='';ui.gate=false;ui.re=-1;ui.many=null;ui.tin='';isAdmin=false;S.prof=0;S.rt=1;S.day=today();S.d=freshD();S.dq={c:0,l:0,m:0,q:0,got:[]};S.pen=[];S.cards=[];S.reply=[];S.inbox=[];S.sentBox=[];set([0,0,0]);
 // 꼬리표: 정해진 값만 통과하고 300자를 넘지 않아요
 const M={c:'bank',t:3,p:'D004',s:'D005',n:20450};assert.equal(JSON.stringify(unpackM(packM('안녕',M))),JSON.stringify({text:'안녕',m:{c:'bank',t:3,p:'D004',s:'D005',n:20450}}));assert.equal(packM('가'.repeat(200),M).length<=300,true);assert.equal(packM('안녕',{}),'안녕');
 assert.equal(JSON.stringify(unpackM('a'+MTAG+'c:<img>,t:999,p:H001,s:__proto__,n:-3,x:1')),'{"text":"a","m":{}}');
 // 엽서: 장소 이름이 지도와 맞고, 들르면 한 장씩 한 번만
 for(const c of CARDS)assert(ABOARD.some(x=>x[5]===c[1]||x[1]===c[1]),c[1]);assert.equal(new Set(CARDS.map(c=>c[0])).size,CARDS.length);for(const x of ABOARD)if(x[5])assert(CARDS.some(c=>c[1]===x[5]),x[5]);
 A.go({id:'alley'});assert(!S.cards.length);set(vacPlan('now',5));S.vs=0;syncVac();ui.pop=null;A.go({id:'alley'});assert.equal(S.cards.join(),'wall');S.apos=ABOARD.findIndex(x=>x[4]==='a_ice');A.tact();assert(S.cards.includes('ice')&&ui.msg.includes('엽서'));A.tout();A.tact();assert(!ui.msg);A.tout();S.apos=ABOARD.findIndex(x=>x[1]==='은행 창구');A.tact();assert(S.cards.includes('bank')&&S.cards.length===3);S.wand??={w:WK[0],c:CK[0],l:'28cm',f:FLEX[0]};S.apos=ABOARD.findIndex(x=>x[0]==='wand');A.wandLook();assert(S.cards.includes('wand'));
 S=fix(JSON.parse(JSON.stringify({...S,cards:[...S.cards,'zzz','ice'],pen:[{d:3,id:'x',name:'<b>',out:5},null]})));assert.equal(S.cards.length,4);assert(S.pen.length===1&&S.pen[0].out===1);S.pen=[];
 // 짝짓기: 누가 계산해도 같고, 서로가 서로의 짝이에요
 for(let n=2;n<14;n++){const ids=Array.from({length:n},(_,i)=>'u'+i*7),a=pairUp(ids,n),b=pairUp(ids.slice().reverse(),n);assert.equal(a.size,n-n%2);for(const [x,y] of a){assert(b.get(x)===y&&a.get(y)===x&&x!==y)}}{const ids=['a','b','c','d','e','f'],w=new Set();for(let d=0;d<30;d++)w.add(pairUp(ids,d).get('a'));assert.equal(w.size,5)}
 // 학교 친구 펜팔(서버 없이): 편지를 쓰면 다음 날 답장과 보상 한 번
 sb=null;uid=null;others={};S.d.pal=[];const np=penPal();assert(NPC.some(p=>p.id===np.id));render();assert(vMail().includes('오늘의 펜팔 · '+np.name));A.palTo();assert.equal(ui.to,np.id);let c=S.coin;ui.draft='첫 편지';ui.card='ice';A.topic();assert(ui.topic>=0&&ui.topic<TOPICS.length);const tp=ui.topic;A.topic();assert(ui.topic!==tp);await A.send();assert.equal(S.coin,c+LETPAY);assert(!ui.draft&&!ui.card&&ui.topic===-1);assert.equal(S.sentBox[0].m.c,'ice');assert(vMail().includes('편지를 보냈어요. 답장이 오면'));ui.mtab='sent';assert(vMail().includes('pcard-pic'));ui.mtab='in';
 ui.to=np.id;ui.draft='또';await A.send();assert.equal(S.coin,c+LETPAY);assert.equal(S.reply.length,1);
 clockOff+=DAYMS;c=S.coin;syncDay();ui.pop=null;assert(S.pen[0].got&&S.inbox.some(l=>l.from==='부엉이 우체국'));{const i=S.inbox.findIndex(l=>l.from==='부엉이 우체국');A.claim({id:i});assert.equal(S.coin,c+PENPAY);A.claim({id:i});assert.equal(S.coin,c+PENPAY);assert(ui.msg.includes('부엉이 우체국'))}assert.equal(S.inbox.filter(l=>l.fid===np.id&&l.m?.n).length,1);
 // 여러 명에게: 다섯 명까지, 편지지와 선물은 사람 수만큼, 동전은 하루 세 명까지
 ui.to='n1';A.manyOn();for(const p of NPC)A.manyPick({id:p.id});assert.equal(ui.many.length,MANY);A.manyPick({id:'me'});A.manyPick({id:'n1'});assert.equal(ui.many.length,MANY);A.manyPick({id:'n2'});assert.equal(ui.many.length,4);assert(vMail().includes('받는 사람 4/5명'));ui.draft='다 같이';S.inv={...S.inv,D004:3,H002:4};ui.paper='D004';ui.gift='H002';await A.send();assert(ui.msg.includes('4명에게 보내려면')&&has('D004')===3&&ui.draft);add('D004',2);A.sendAsk();assert(ui.pop.b.includes('4개'));ui.pop=null;c=S.coin;const s0=S.sent;await A.send();assert(has('D004')===1&&!has('H002')&&S.coin===c+LETPAY*LETCAP&&S.sent===s0+4&&S.d.to.length===4&&!ui.many);ui.paper='basic';
 A.manyOn();ui.many=[];ui.draft='x';A.sendAsk();assert(!ui.pop&&ui.msg.includes('받는 사람'));await A.send();assert(ui.draft);ui.many=null;ui.draft='';
 // 진짜 친구 둘: 갑과 을이 서로 보내면 둘 다 한 번씩 받아요. 실패하면 아무것도 줄지 않아요
 const now=()=>new Date(Date.now()+clockOff).toISOString(),row=(id,name)=>({user_id:id,name,house:'sol',year:1,pts:0,updated_at:now()}),box=[];
 const quiet2=(...a)=>{const p=Promise.resolve({data:[],error:null});return new Proxy(p,{get:(t,k)=>k==='then'||k==='catch'||k==='finally'?p[k].bind(p):()=>quiet2()})};
 const mk=()=>({from:t=>({select:()=>t==='players'?Promise.resolve({data:[row('gap','갑돌'),row('eul','을순')]}):t==='letters'?{eq:async(k,v)=>({data:box.filter(x=>x.to_id===v)})}:quiet2(),insert:async v=>{shape=v;if(fail)return {error:1};for(const x of [].concat(v))box.push({id:'L'+box.length,...x});return {error:null}},delete:()=>({in:async()=>({})}),upsert:async()=>({})})});
 const base=JSON.stringify({...S,pen:[],inbox:[],got:[],reply:[],d:freshD()}),vv={...VAC},get=async()=>{await poll();Object.assign(VAC,vv)},as=async(id,st)=>{uid=id;S=st;await get()};sb=mk();const a0=fix(JSON.parse(base)),b0=fix(JSON.parse(base));a0.name='갑돌';b0.name='을순';polled=null;uid='gap';S=a0;others={};assert(!penPal());
 await as('gap',a0);assert.equal(penPal().id,'eul');ui.to='eul';ui.draft='을순아 안녕';ui.card='bank';ui.paper='basic';fail=true;c=S.coin;await A.send();assert(ui.draft&&S.coin===c&&!S.pen.length&&!S.sentBox.some(l=>l.text==='을순아 안녕'));fail=false;await A.send();assert(!Array.isArray(shape)&&shape.body.includes('n:'+absNow()));assert(!S.pen[0].got);
 await as('eul',b0);assert.equal(penPal().id,'gap');assert.equal(S.inbox[0].text,'을순아 안녕');assert.equal(S.inbox[0].m.c,'bank');assert(S.pen[0].in&&!S.pen[0].got);assert(vMail().includes('먼저 편지가 왔어요'));S.inbox[0].seen=1;A.letter({id:0});assert(vMail().includes('그린고츠 은행 엽서')&&vMail().includes('펜팔 편지'));A.reply({id:0});ui.draft='갑돌아 답장';await A.send();assert(S.pen[0].got&&S.inbox[0].from==='부엉이 우체국');ui.to='gap';ui.draft='하나 더';await A.send();assert(!shape.body.includes('n:'));
 await as('gap',a0);assert(S.pen[0].got);assert.equal(S.inbox.filter(l=>l.from==='부엉이 우체국').length,1);assert.equal(S.inbox.filter(l=>l.fid==='eul').length,2);await get();assert.equal(S.inbox.filter(l=>l.fid==='eul').length,2);
 A.manyOn();ui.many=['eul','n1','n2'];ui.draft='모두에게';await A.send();assert(!Array.isArray(shape));assert.equal(S.d.to.length,3);
 // 짝이 아닌 사람은 꼬리표를 붙여도 하루 한 번만, 오래된 날짜는 무시
 box.push({id:'f1',to_id:'gap',from_id:'zz',from_name:'누구',body:packM('?',{n:absNow()-9})},{id:'f2',to_id:'gap',from_id:'yy',from_name:'누구',body:packM('?',{n:absNow()})});const k=S.inbox.filter(l=>l.from==='부엉이 우체국').length;await get();assert(!S.pen.some(e=>e.id==='zz'));const i=S.inbox.findIndex(l=>l.fid==='yy');penMark(absNow(),'yy','누구','out');assert.equal(S.inbox.filter(l=>l.from==='부엉이 우체국').length,k);
 // 방학 계획표: 한 일만 세고, 칸마다 한 번, 네 칸과 일곱 칸에 덤, 개학하면 남은 보상 정산
 {S.vp=freshVP(VAC.s);S.d=freshD();S.fort={d:0};S.fl.vplan=0;S.titles=S.titles.filter(x=>x!=='vplan');delete S.inv.D011;delete S.inv.D004;ui.pop=null;assert(!vHome().includes('px/undefined')&&vHome().includes('HOLIDAY PLAN')&&vHome().includes('다섯 개를'));
  A.vp({id:'m'});assert(!S.vp.got.length);ui.to='n1';ui.card='ice';ui.topic=2;ui.draft='a';await A.send();ui.draft='b';ui.to='n1';await A.send();assert(vpN('m')===1&&S.vp.c===1&&S.vp.t===1);ui.to='me';ui.draft='나';await A.send();assert.equal(vpN('m'),1);
  A.fort();A.fort();assert.equal(S.vp.f,1);ui.dw='';S.tab='home';A.go({id:'alley'});getCard('은행');getCard('그린고츠 은행');getCard('그린고츠 은행');assert.equal(vpN('p'),2);lookAlley(ABOARD.findIndex(x=>x[0]==='coin'));assert.equal(S.vp.a,1);
  c=S.coin;for(const [k,,nd] of VPLAN.slice(0,7))S.vp[k]=Array.isArray(S.vp[k])?Array.from({length:nd},(_,i)=>'x'+i):nd;for(const q of VPLAN.slice(0,3)){A.vp({id:q[0]});A.vp({id:q[0]})}assert.equal(S.coin,c+120);assert(!has('D004'));A.vp({id:VPLAN[3][0]});assert.equal(has('D004'),5);S=fix(JSON.parse(JSON.stringify(S)));assert.equal(S.vp.got.length,4);assert.equal(vpDone().length,3);
  c=S.coin;S.tk=termKey();S.vs=VAC.s;ui.pop=null;const v0=[VAC.o,VAC.s,VAC.e];set([0,0,0]);S.tk='';syncVac();assert(ui.pop.b.includes('모래빛 방학 망토'));assert(has('D011')===1&&S.fl.vplan===1&&S.vp.s===0&&!S.vp.got.length&&!vHome().includes('HOLIDAY PLAN'));assert(S.coin>=c+120);checkTitles();assert(S.titles.includes('vplan'));c=S.coin;ui.pop=null;syncVac();assert.equal(S.coin,c);
  vpAdd('a');assert.equal(S.vp.a,0);set(v0);ui.pop=null;S.vs=0;syncVac();ui.pop=null;assert(S.vp.s===VAC.s);for(const [k,,nd] of VPLAN)S.vp[k]=Array.isArray(S.vp[k])?Array.from({length:nd},(_,i)=>'x'+i):nd;const w=has('D004');for(const q of VPLAN)A.vp({id:q[0]});assert(has('D011')===1&&has('D004')===w+10&&S.vp.got.length===8);S=fix({...JSON.parse(JSON.stringify(S)),vp:{s:'x',m:'no',got:['zz',3]}});assert(S.vp.s===0&&!S.vp.got.length)}
 // 학기 중에는 펜팔과 동전이 없고, 방학 주제도 안 나와요
 set([0,0,0]);S.tk='';S.d=freshD();assert(!penPal()&&!vMail().includes('오늘의 펜팔'));for(let n=0;n<60;n++)assert(drawTopic(-1)<TOPIC1);c=S.coin;ui.to='n1';ui.draft='학기 편지';await A.send();assert.equal(S.coin,c);
 sb=sb0;uid=uid0;others=oth0;ext=ext0;polled=ready0;clockOff=off0;S=fix(JSON.parse(keepS));ui.pop=null;ui.to='';ui.re=-1;ui.many=null;ui.msg='';ui.lsel=null;ui.tev=null;ui.paper='basic';ui.gift='';render();console.log('mail passed')}`);
ctx.test(`{const keepS=JSON.stringify(S),off0=clockOff,cal=CAL.start,day=n=>{clockOff+=n*DAYMS;ui.pop=null;syncDay();syncVac()},reload=()=>{S=fix(JSON.parse(JSON.stringify(S)))};
 ui.cls=ui.duel=ui.brew=ui.rd=ui.pop=null;ui.rolling=false;ui.dw='';S.rt=1;S.day=today();S.tk='';S.vs=0;for(let i=1;i<=25;i++)assert.equal(termDay(absDay(i)),1+(i-1)%10);
 while(termDay(absNow())!==4)day(1);S.d=freshD();S.dq={c:0,l:0,m:0,q:0,got:[]};syncVac();assert.equal(S.tk,termKey());assert(!onVac());
 const set=v=>registry.get('vac').set(v),plan=vacPlan('next',7);assert(validValues(registry.get('vac'),plan));set(plan);assert.equal(vacSoon(),1);assert(!onVac());assert.equal(termDay(),4);assert(termNews().includes('방학까지 1일'));
 let coin=S.coin;day(1);assert(onVac());assert.equal(vacLeft(),7);assert(ui.pop.t.includes('방학이 시작'));assert.equal(S.coin,coin);assert.equal(termDay(),4);reload();assert.equal(S.vs,VAC.s);ui.pop=null;assert(!syncVac());
 for(const t of RESTS){S.tab=t;ui.journal=false;ui.minimized=false;render();assert($('#m').innerHTML.includes('개학까지 7일'),t);assert(!canWalk())}
 const cls=S.d.cls;S.wand=S.wand||{w:WK[0],c:CK[0],l:'28cm',f:FLEX[0]};A.cls({id:'spell'});A.lec({id:'spell'});A.duel();A.roll();A.bet({id:0});A.evOpen();A.ev({id:0});assert.equal(S.d.cls,cls);assert(!ui.cls&&!ui.duel&&!S.d.die&&!ui.evOpen&&!S.evDone);isAdmin=true;S.prof=1;assert(!canVisit());S.prof=0;
 S.tab='home';render();assert(!/undefined|NaN/.test($('#m').innerHTML));A.journal();render();assert($('#m').innerHTML.includes('서로 다른 친구 2명'));assert(!$('#m').innerHTML.includes('수업 2번 듣기'));
 const e0=S.exp,x0=S.xp.join();if(known()[0])for(let i=0;i<3;i++)A.prac({id:known()[0].id});assert.equal(S.exp,e0);assert.equal(S.xp.join(),x0);
 A.fort();S.dq.l=1;S.dq.m=1;S.d.to=['a','b'];S.d.an=3;reload();assert.equal(S.d.to.length,2);for(const q of VDQ)A.dq({id:q[0]});assert.equal(S.dq.got.length,VDQ.length);assert(ui.msg.includes('보너스'));reload();assert.equal(S.dq.got.length,VDQ.length);A.dq({id:'l'});assert.equal(S.dq.got.length,VDQ.length);
 coin=S.coin;S.inbox=[];for(let i=0;i<6;i++)day(1);assert(onVac());assert.equal(vacLeft(),1);assert(S.inbox.length>=6);assert.equal(S.coin,coin);
 day(1);assert(!onVac());assert.equal(termDay(),1);assert(ui.pop.t.includes('개학했어요'));assert.equal(S.coin,coin+ALLOW);ui.pop=null;assert(!syncVac());S.tab='class';render();assert(!$('#m').innerHTML.includes('방학에는 쉬는'));
 for(let i=0;i<10;i++)day(1);assert.equal(termDay(),1);assert.equal(S.coin,coin+2*ALLOW);CAL.start=cal-1;S.day=today();assert.equal(termDay(),1);CAL.start=cal;S.day=today();
 // 지금 바로 시작했다가 같은 날 취소하면 없던 일, 다음 날부터 끝내면 그날이 1일째
 day(2);coin=S.coin;const td=termDay(),o=termFrom(absNow());set(vacPlan('now',3));assert.equal(VAC.o,o);ui.duel={res:''};assert(!syncVac());assert(!schoolOut('duel')&&schoolOut('class'));ui.duel=null;assert(syncVac());assert(onVac());set([VAC.o,0,0]);ui.pop=null;assert(syncVac());assert(!onVac());assert.equal(termDay(),td);assert.equal(S.coin,coin);
 set(vacPlan('now',5));ui.pop=null;syncVac();day(2);set([VAC.o,VAC.s,absNow()-1]);ui.pop=null;assert(syncVac());assert.equal(termDay(),1);assert.equal(S.coin,coin+ALLOW);day(1);assert.equal(S.coin,coin+ALLOW);
 // 방학을 통째로 건너뛰고 들어와도 용돈은 한 번
 set(vacPlan('now',4));for(const f of [vacPanel]){assert(f().includes('지금 개학하기'))}clockOff+=6*DAYMS;ui.pop=null;coin=S.coin;syncDay();syncVac();assert.equal(S.coin,coin+ALLOW);assert.equal(termDay(),3);assert(vacPanel().includes('내일부터 방학'));
 // 편지: 안 읽은 편지와 보관한 편지는 남고, 답장 쓰던 편지도 그대로
 S.inbox=Array.from({length:70},(_,i)=>({id:'k'+i,from:'가'+i,fid:'f'+i,text:'안녕',gift:null,day:1,read:false,seen:1}));S.inbox[69].keep=1;S.inbox[68].seen=0;S.inbox[67].gift='H002';ui.re=66;addMail({id:'new',from:'나',text:'새',day:1,seen:0});assert.equal(S.inbox[ui.re].id,'k66');trimInbox();assert.equal(S.inbox[ui.re].id,'k66');for(const id of ['new','k66','k67','k68','k69'])assert(S.inbox.some(l=>l.id===id),id);assert.equal(S.inbox.length,65);ui.re=-1;
 ui.mtab='keep';ui.lsel=null;assert(vMail().includes('가69')&&!vMail().includes('가0<'));A.letter({id:S.inbox.findIndex(l=>l.id==='k69')});assert(vMail().includes('보관 풀기'));A.keepMail({id:S.inbox.indexOf(ui.lsel)});assert(vMail().includes('보관하기'));ui.lsel=null;ui.mtab='in';
 set([0,0,0]);clockOff=off0;CAL.start=cal;S=fix(JSON.parse(keepS));ui.pop=null;isAdmin=false;ui.journal=false;render();console.log('vacation passed')}`);
ctx.test(`
// 버프: 하루 개수, 겹치기 제한, 효과가 쓰이고 사라지는 때
{const keep=S,rnd0=Math.random,rdy=recordsReady,off0=clockOff;S=fix(JSON.parse(JSON.stringify(S)));S.d=freshD();S.buf=[];S.focus=0;S.lec=[];S.year=1;S.xp=[0,0,0,0,0];S.house='';ui.cls=ui.duel=ui.brew=null;ui.pop=null;S.wand=S.wand||{w:'acacia',c:Object.keys(CORE)[0]};S.sk.spell=5;
 for(const k in BUFF){assert(IT[k].c==='potion'||IT[k].c==='snack');S.inv[k]=9}for(const k in IT)if(IT[k].c==='snack')assert(BUFF[k],k);
 const eat=id=>{S.d.snk=S.d.pot=0;A[IT[id].c==='potion'?'use':'eat']({id})};
 A.use({id:'P01'});assert(buffOn('P01'));A.use({id:'P03'});assert(!buffOn('P03'));assert.equal(has('P03'),9);A.eat({id:'H006'});A.eat({id:'S036'});assert.equal(has('S036'),9);A.eat({id:'S035'});A.eat({id:'H008'});assert.equal(has('H008'),9);assert.equal(S.d.snk,2);
 S=fix(JSON.parse(JSON.stringify(S)));assert.equal(S.buf.join(),'P01,H006,S035');assert.equal(S.d.snk,2);
 const l0=lecMs();A.lec({id:'hist'});assert(!buffOn('S035'));assert.equal(lecMs()-l0,6e5);assert.equal(S.lec[0].ms,l0);clockOff+=l0+1000;syncLec();assert.equal(S.xp[WIT],15);assert(!buffOn('P01'));clockOff=off0;
 A.duel();assert.equal(ui.duel.me.cb,.05);assert(!duelBuff());ui.duel=null;eat('P05');A.duel();assert([Math.round(HPY[0]*1.15),Math.round((HPY[0]+LATE[0])*1.15)].includes(ui.duel.me.max));assert.equal(ui.duel.op.hb,0);render();ui.duel=null;
 eat('H005');A.duel();ui.duel.turn='me';A.cast({id:'a0'});assert.equal(ui.duel.last.c.nb,3);assert.equal(ui.duel.me.fb,0);ui.duel=null;
 eat('H003');const c0=clsMs();A.cls({id:'spell'});assert.equal(ui.cls.level.ms,c0);assert.equal(clsMs(),c0-500);ui.cls.phase='in';for(const id of [...ui.cls.seq])A.rune({id});A.clsEnd();ui.pop=null;
 eat('H008');const sp=known()[0].id;S.mast[sp]=0;A.prac({id:sp});assert.equal(S.mast[sp],8);A.prac({id:sp});assert.equal(S.mast[sp],12);
 const rr=rerolls();eat('H001');assert.equal(rerolls(),rr+1);S.d.die=S.d.thr=3;ui.rolling=false;A.reroll();assert.equal(rerolls(),rr);S.d.die=0;const left=rollsLeft();eat('H010');assert.equal(rollsLeft(),left+1);
 eat('P03');eat('H007');assert.equal(retryUp(),.1);Math.random=()=>0;S.clue=4;assert(!searchSpot('green').includes('뒤졌지만'));eat('H009');const h=has('S011');searchSpot('green');assert.equal(has('S011'),h+2);Math.random=rnd0;
 eat('P02');assert(S.focus);const p2=has('P02');eat('P02');assert.equal(has('P02'),p2);S.buf=[];for(let i=0;i<40;i++){S.buf=[];eat('H002');S.inv.H002=5;assert(S.buf.every(k=>IT[k].c==='snack'&&k!=='H002'))}
 S.buf=['P03','H007','H008'];newDay(S.day,S.day+1);assert.equal(S.buf.join(),'H008');assert.equal(S.d.pot,0);ui.pop=null;A.go({id:'bag'});render();assert($('#m').innerHTML.includes('지금 효과'));for(const id of ['class','duel','inq'])A.go({id}),render(),assert($('#m').innerHTML.includes('지금 효과'),id);
 S=keep;ui.msg='';ui.pop=null;ui.cls=ui.duel=null;console.log('buffs passed')}
// 리얼타임제: 며칠을 비워도 하루치만 채우고, 학년은 관리자가 정할 때만 올라가요
const rr=recordsReady,off=clockOff;recordsReady=true;ui.cls=ui.duel=ui.brew=ui.rd=null;ui.pop=null;S.year=1;S.exp=250;S.pts=0;S.d.cls=3;const c=S.coin,d=S.day,pp=S.pp;
gain({exp:500});assert.equal(S.year,1);S.exp=250;
clockOff+=DAYMS*45;assert(syncDay());assert.equal(S.day,d+45);assert.equal(S.d.cls,0);
assert.equal(S.year,1);assert.equal(S.exp,250);assert(!syncYear());ui.pop=null;
assert(S.coin===c+ALLOW*(Math.floor((d+44)/10)>Math.floor((d-1)/10)?1:0));assert(S.pp<=pp+20);
globalThis.gradeTest=async()=>{const u=uid,ad=isAdmin,osb=sb,rr0=recordsReady;let db=[],seq=0;uid='t';recordsReady=true;sb={from:()=>({select:()=>({like:(k,p)=>({order:()=>({limit:async n=>({data:db.filter(x=>x.body.startsWith(p.slice(0,-1))).slice(0,n)})})})}),insert:({body})=>({select:()=>({single:async()=>{db.unshift({body,id:'g'+(++seq)});return {data:db[0]}}})}),delete:()=>({eq:(k,id)=>{db=db.filter(x=>x.id!==id);return Promise.resolve({})}}),upsert:async()=>({})})};
 applyRecords([]);const S0=JSON.stringify(S);S.pts=0;S.exp=250;S.year=1;isAdmin=false;A.grade({id:2});assert(!ui.pop);isAdmin=true;A.go({id:'admin'});A.office({id:2});render();assert($('#m').innerHTML.includes('고른 학년으로 맞추기'));assert(!$('#m').innerHTML.includes('학년으로 진급</button>'));
  // 정한 적이 없을 때 4학년 학생도 고른 학년으로 맞춰요
  S.year=4;ui.gy='';A.grade({});assert(ui.pop.t.includes('1학년으로'));await A.ask({id:1});assert(versions.has('grade'));assert.equal(SCHOOL.year,1);assert.equal(S.year,1);assert.equal(S.exp,250);ui.pop=null;A.grade({});assert(!ui.pop);ui.gy='3';A.grade({});assert(ui.pop.t.includes('3학년으로'));ui.pop=null;ui.gy='';
  A.grade({id:2});assert.equal(S.year,1);await A.ask({id:1});assert.equal(SCHOOL.year,2);assert.equal(S.year,2);assert.equal(S.pts,25);assert.equal(S.exp,0);assert(ui.pop.t.includes('2학년으로 진급'));assert(!syncYear());ui.pop=null;render();assert($('#m').innerHTML.includes('모두 3학년으로 진급'));
  // 다른 학생 화면: 다음 동기화 때 한 번만 진급하고, 수업 중에는 기다려요
  isAdmin=false;S.year=1;S.exp=40;applyRecords([]);assert(!syncYear());await readRecords(uid);A.go({id:'class'});ui.cls={phase:'show'};assert(!syncYear());ui.cls=null;assert(syncYear());assert.equal(S.year,2);assert.equal(S.pts,29);assert(!syncYear());
  isAdmin=true;A.grade({id:1});await A.ask({id:1});assert.equal(S.year,1);assert.equal(S.pts,29);assert.equal(db.length,1);
  drafts.set('cap',{before:CAPS.slice(),values:[50,40,70,80,90,95,100]});await A.saveRecord({id:'cap'});assert.equal(CAPS[0],40);drafts.clear();
  // 교수: 관리자만 켤 수 있고, 조사와 외출이 모두 열려요
  S=JSON.parse(S0);S.year=1;S.d=freshD();S.fl.consent=0;S.bpos=0;ui.pop=null;isAdmin=false;A.prof();assert(!S.prof);S.prof=1;assert(!isProf()&&!canVisit()&&spotLock('restricted'));S.prof=0;isAdmin=true;A.prof();assert(isProf()&&canVisit()&&!spotLock('restricted')&&!spotLock('tower'));
  const pt=S.pts,seenN=BOARD.length;for(let i=1;i<seenN;i++){A.step({id:i});S.coin=500}for(const k of ['restricted','tower','common'])assert(S.d.seen.includes(String(BOARD.findIndex(x=>x[0]==='spot'&&x[4]===k))));assert.equal(S.pts,pt);assert.equal(S.d.rolls,0);const ex=S.exp;S.bpos=0;A.step({id:S.d.seen[3]});assert.equal(S.exp,ex);assert.equal(S.year,1);
  A.go({id:'inq'});A.peek({id:1});render();assert($('#m').innerHTML.includes('여기로 걸어가기')&&!$('#m').innerHTML.includes('id="broll"'));A.go({id:'town'});render();assert($('#m').innerHTML.includes('호그스미드 마을 지도'));assert.equal(cleanP(card(),'x').year,8);assert.equal(fix(JSON.parse(JSON.stringify(S))).prof,1);
  A.go({id:'admin'});A.office({id:2});render();assert($('#m').innerHTML.includes('학생으로 돌아가기'));A.prof();assert(!isProf()&&!canVisit());assert(takeClass('runes')===false);A.go({id:'inq'});render();assert($('#m').innerHTML.includes('id="broll"'));
  // 명부에서 한 사람씩 정하기
  {db=[];await readRecords(uid);S=JSON.parse(S0);S.year=1;S.exp=0;S.prof=S.pf=0;S.d=freshD();ui.pop=null;others={fr:cleanP({name:'친구',house:'tem',year:2},'fr')};A.go({id:'admin'});A.office({id:0});render();assert($('#m').innerHTML.includes('data-asg="fr"'));
   const setTo=async(id,y)=>{ui.asg[id]=String(y);A.assign({id});assert(ui.pop?.opts);await A.ask({id:1})};
   isAdmin=false;ui.asg.fr='8';A.assign({id:'fr'});assert(!ui.pop);isAdmin=true;
   await setTo('fr',8);assert.equal(WHO.get('fr'),8);assert.equal(S.year,1);assert(!isProf());assert.equal(db.length,1);render();assert($('#m').innerHTML.includes('교수로 바뀔 예정'));A.assign({id:'fr'});assert(!ui.pop);
   await setTo('fr',5);assert.equal(WHO.get('fr'),5);assert.equal(db.length,1);
   // 친구 화면
   const me=uid;uid='fr';isAdmin=false;S.year=2;assert(syncYear());assert.equal(S.year,5);assert(!syncYear());db.unshift({id:'z',body:whoTag+'["fr",8]'});await readRecords(uid);ui.pop=null;assert(syncYear());assert(isProf()&&canVisit()&&yr()===7&&S.year===5&&card().year===8);assert(ui.pop.t.includes('교수'));assert(!syncYear());assert.equal(fix(JSON.parse(JSON.stringify(S))).pf,1);A.prof();assert(!S.prof);
   uid=me;isAdmin=true;S.pf=0;ui.pop=null;await setTo('fr',0);assert(!WHO.size&&!db.length);uid='fr';isAdmin=false;S.pf=1;assert(syncYear()&&!isProf());assert.equal(S.year,5);
   // 내 계정, 그리고 전체 학년을 정하면 학년만 풀리고 교수는 남아요
   uid=me;isAdmin=true;ui.pop=null;S.year=1;const mine=myId();await setTo(mine,3);assert.equal(S.year,3);await setTo(mine,8);assert(isProf()&&!WHO.has(uid));await setTo(mine,4);assert(!isProf()&&S.year===4);await setTo('fr',8);
   ui.pop=null;A.grade({id:2});assert(ui.pop.b.includes('1명'));await A.ask({id:1});assert.equal(S.year,2);assert(!WHO.has(uid)&&WHO.get('fr')===8);others={};WHO.clear();ui.asg={};S.pf=0}
  // 성적 장학금: 단계마다 한 번, 우등생 칭호, 진급하면 새로 시작
  {S=JSON.parse(S0);S.prof=S.pf=0;S.year=2;S.exp=199;S.sch=0;S.coin=0;S.fl.honor=0;S.titles=S.titles.filter(x=>x!=='honor');ui.pop=null;checkTitles();assert.equal(S.coin,0);ui.pop=null;S.exp=410;checkTitles();assert.equal(S.coin,435);assert(ui.pop.t.includes('장학금'));checkTitles();assert.equal(S.coin,435);ui.pop=null;S.exp=5000;checkTitles();assert.equal(S.coin,2697);assert(S.titles.includes('honor')&&ui.pop.b.includes('우등생'));assert.equal(fix(JSON.parse(JSON.stringify(S))).sch,5);A.go({id:'me'});render();assert($('#m').innerHTML.includes('받음'));
   S.exp=650;S.sch=1;S.coin=0;ui.pop=null;versions.set('grade','x');SCHOOL.year=3;WHO.clear();assert(syncYear());assert.equal(S.coin,783);assert(S.sch===0&&S.exp===0&&ui.pop.b.includes('장학금'));S.prof=1;S.exp=900;isAdmin=true;S.coin=0;ui.pop=null;checkTitles();assert.equal(S.coin,0);S.prof=0}
  // 기여 장학금: 순위, 기준 저장, 편지, 실패하면 되돌리기
  {let ts={notices:[],letters:[],players:[]},n=0,bad='';uid='t';isAdmin=true;recordsReady=true;recordBusy=false;
   const mk=t=>({select:()=>{let f=()=>true;const o={like:(k,p)=>(f=x=>x[k].startsWith(p.slice(0,-1)),o),order:()=>o,limit:async m=>({data:ts[t].filter(f).slice(0,m)}),then:(a,b)=>Promise.resolve({data:ts[t].filter(f)}).then(a,b)};return o},
    insert:v=>{const go=()=>{if(bad===t)return {error:1};const l=[v].flat().map(x=>({...x,id:String(++n)}));for(const x of l)assert((x.body||'').length<=300);ts[t].unshift(...l);return {data:l}},o={select:()=>({single:async()=>{const z=go();return z.error?z:{data:z.data[0]}},then:(a,b)=>Promise.resolve(go()).then(a,b)}),then:(a,b)=>Promise.resolve(go()).then(a,b)};return o},
    delete:()=>({eq:async(k,id)=>{ts[t]=ts[t].filter(x=>x[k]!==id);return {}}})});sb={from:mk};
   S=JSON.parse(S0);S.prof=S.pf=0;S.year=1;S.pts=10;S.exp=0;S.sch=0;ui.pop=null;ui.gy='';const id=i=>'00000000-0000-0000-0000-00000000000'+i;
   ts.players=[1,2,3,4,5,6,7].map(i=>({user_id:id(i),name:'학생'+i,house:'tem',year:i===7?8:1,pts:i===2?70:i*20}));await readRecords(uid);A.grade({id:1});if(ui.pop)await A.ask({id:1});assert(!ts.letters.length);
   others=Object.fromEntries(ts.players.map(x=>[x.user_id,cleanP(x,x.user_id)]));ui.pop=null;let l=contrib();assert.equal(l.map(x=>x.n).join(),'120,100,80,70,60,20,10');assert.equal(l.map(x=>x.c).join(),'1479,986,493,0,0,0,0');
   bad='letters';A.grade({id:2});assert(ui.pop.b.includes('1등 학생6')&&ui.pop.opts.length===3);await A.ask({id:1});assert.equal(SCHOOL.year,1);assert(!ts.letters.length&&!ts.notices.some(x=>x.body.startsWith(baseTag))&&ui.msg.includes('보내지 못해서'));bad='';
   A.grade({id:2});await A.ask({id:1});assert.equal(SCHOOL.year,2);assert.equal(ts.letters.map(x=>x.gift).sort().join(),'coin:1479,coin:493,coin:986');assert(ts.letters.every(x=>x.admin&&x.gift.length<=20));assert(ui.msg.includes('3명'));assert.equal(BASE.size||(await readRecords(uid),BASE.size),8);assert(contrib().every(x=>!x.c));
   // 다음 학년: 늘어난 만큼만, 같은 점수는 같은 등수, 장학금 없이도 진급
   others[id(1)].pts+=30;others[id(2)].pts+=30;assert.equal(contrib().slice(0,3).map(x=>x.k+':'+x.c).join(),'1:1479,1:1479,3:0');ui.pop=null;A.go({id:'rank'});render();assert($('#m').innerHTML.includes('기여 장학금 순위'));A.grade({id:3});await A.ask({id:2});assert.equal(SCHOOL.year,3);assert.equal(ts.letters.length,3);
   ts.players.forEach(x=>{x.pts=others[x.user_id].pts});ui.pop=null;A.grade({id:4});await A.ask({id:1});assert.equal(ts.letters.length,5);await readRecords(uid);assert.equal(new Set(ts.notices.filter(x=>x.body.startsWith(baseTag)).map(x=>JSON.parse(x.body.slice(baseTag.length))[0])).size,1);others={};BASE.clear();ui.pop=null;ui.msg=''}
  applyRecords([]);S=JSON.parse(S0);ui.pop=null;uid=u;isAdmin=ad;sb=osb;recordsReady=rr0;console.log('admin-only grade promotion and professor passed')};
clockOff-=DAYMS*2;assert(syncDay());assert.equal(S.day,d+43);assert.equal(S.d.cls,0);
// 예전 방식 캐릭터는 학년과 가방을 그대로 두고 날짜만 맞춰요
const keep=S;S=fix({...JSON.parse(JSON.stringify(keep)),rt:0,day:300,year:5});assert(!S.rt);assert(syncDay());assert.equal(S.day,today());assert.equal(S.year,5);assert(S.rt);assert(!syncDay());S=keep;
assert(registry.has('calendar'));CAL.start=20990101;assert.equal(today(),1);CAL.start=20261223;recordsReady=rr;clockOff=off;syncDay();
console.log('real-time calendar, no carry-over and migration passed')
`)
// 진급 테스트가 끝난 뒤에 홈 화면과 관리자실을 확인해요
// 학교 지도: 점으로 묶인 칸은 한 줄로 켜고 꺼요
ctx.test(`{ui.mf={};const on=k=>!ui.mf[k];assert.equal([...DOTK,'start','stairs'].sort().join(),Object.keys(BKIND).sort().join());assert.equal((mapFilter('').match(/data-a="mapShow"/g)||[]).length,4);
 A.mapShow({id:'dot'});assert(DOTK.every(k=>!on(k))&&on('start')&&on('stairs'));A.mapShow({id:'stairs'});A.mapShow({id:'dot'});assert(DOTK.every(on)&&!on('stairs'));A.mapShow({id:'all'});assert(Object.keys(BKIND).every(on));A.mapShow({id:'all'});assert(Object.keys(BKIND).every(k=>!on(k)));ui.mf={}}`);
ctx.test(`mailTest()`).then(()=>ctx.test(`gradeTest()`)).then(()=>{
ctx.test(`
isAdmin=false;A.go({id:'home'});A.popOk();render();
const markup=()=>$('#m').innerHTML;
assert.equal(new Set(Object.values(AREAS).flat().filter(k=>k!=='home'&&k!=='admin')).size,12);assert(AREAS.journal.includes('stories'));assert.equal(Object.keys(DRAWERS).join(),'mail,bag,craft,shop');for(const k in DRAWERS)assert(markup().includes('data-a="dw" data-id="'+k+'"'),k);assert(markup().includes('오늘의 할 일')&&markup().includes('기숙사컵'));for(const [k] of quests())assert(markup().includes(quests().find(q=>q[0]===k)[1]));assert.equal(($('#tabs').innerHTML.match(/class="t-nav"/g)||[]).length,6);for(const m of ['Classes','Map','Duel','Dormitory','Journal','House Cup'])assert($('#tabs').innerHTML.includes('>'+m+'<'),m);
assert(!markup().includes('data-id="admin"'));assert.equal(A.go({id:'admin'}),false);
A.journal();render();assert(markup().includes('DAILY QUEST'));A.expand();render();assert(markup().includes('schoolwindow full'));
A.go({id:'room'});A.roomEdit();A.mirror();A.take({id:BED});const current=JSON.stringify(ui.rd.furn);
A.minimize();render();assert(markup().includes('schooldesk'));assert($('#tabs').innerHTML.includes('복원'));
A.resume();render();assert.equal(JSON.stringify(ui.rd.furn),current);assert(markup().includes('data-a="roomSave"'));
// 저장 안 한 방: 계속 꾸미기 / 저장하고 이동 / 변경 취소 후 이동
A.go({id:'class'});assert.equal(S.tab,'room');assert.equal(ui.pop.opts.length,3);A.ask({id:0});assert(ui.rd);assert.equal(S.tab,'room');
clockOff+=DAYMS;assert(!syncDay());assert.equal(S.day,2);clockOff-=DAYMS;
const before=roomSig(ui.rd);A.mirror();render();assert(RM.undo);A.roomUndo();assert(!RM.undo);assert.equal(roomSig(ui.rd),before);
A.go({id:'class'});A.ask({id:2});assert(!ui.rd);assert.equal(S.tab,'class');
// 날이 바뀌면 한 번만 넘어가요. 하루 마치기 버튼은 없어요
clockOff+=DAYMS;assert(syncDay());assert.equal(S.day,3);assert(!syncDay());assert.equal(S.day,3);A.go({id:'home'});render();assert(markup().includes('schooldesk'));
S.dq.c=2;A.journal();assert(ui.journal);render();assert(markup().includes('오늘 남은 시간'));assert(!A.rest&&!A.sleep);S.dq.c=0;A.go({id:'home'});
// 관리자의 첫 화면 테스트는 내 캐릭터를 건드리지 않아요
{const adm=isAdmin,was=JSON.stringify(S),nm=ui.nm;isAdmin=false;A.trial();assert(!ui.trial);isAdmin=true;A.trial();render();assert(markup().includes('테스트 중'));ui.nm='시험';A.sortStart();for(const x of SORTQ)A.sortAns({id:1});A.sortHush({id:'ver'});if(ui.sort.tie)A.sortTie({id:ui.sort.tie[0]});A.sortLook();render();A.hair({id:1});A.lookRand();A.enroll();assert(!ui.trial);assert(ui.pop);ui.pop=null;assert.equal(ui.nm,nm);assert.equal(JSON.stringify(S),was);A.trial();A.gateBack();assert(!ui.trial);assert(ui.gate);A.enter();isAdmin=adm}
// 수업: 살펴보기만으로는 횟수가 줄지 않고, 도중에 나가면 물어봐요
A.go({id:'class'});render();assert(markup().includes('오늘 0회 수강 · 3회 남음'));const sub0=Object.keys(SUB).find(k=>!SUB[k].yr);for(const w of WINGS){A.wing({id:w[0]});render();assert(markup().includes('winghead'));assert(!markup().includes('undefined'))}assert.equal(Object.keys(LOC).sort().join(),Object.keys(SUB).sort().join());A.pick({id:sub0});render();assert.equal(S.d.cls,0);assert(markup().includes('바로 공부하기'));
const sk0=S.sk[sub0];A.cls({id:sub0});assert.equal(S.d.cls,1);render();assert(markup().includes('순서를 기억하세요'));
A.go({id:'home'});assert.equal(S.tab,'class');assert(ui.pop.b.includes('이미 수업 1회를 사용했어요'));A.ask({id:0});assert(ui.cls);
A.go({id:'home'});A.ask({id:1});assert(!ui.cls);assert.equal(S.tab,'home');assert.equal(S.d.cls,1);assert.equal(S.sk[sub0],sk0+1);ui.pop=null;
A.go({id:'class'});render();assert(markup().includes('오늘 1회 수강 · 2회 남음'));assert(markup().includes('오늘 수강 완료'));A.go({id:'home'});S.evDone=true;assert.equal(nextStep()[1],S.wand?'class':'me');if(S.wand)assert(nextStep()[2].includes('두 번 남았어요'));
// 편지: 열어 봐도 선물은 남고, 받은 뒤에는 다시 켜지지 않아요
S.inbox=[{id:'n1',day:3,from:'아린',fid:'x',text:'선물이야. 잘 써!',gift:'H002',read:false,seen:0},{id:'o1',day:1,from:'테오',text:'옛 편지',gift:'H002',read:true}];
assert.equal(newMail(),1);assert(hasMail());A.go({id:'mail'});render();assert(markup().includes('이전 편지'));assert(markup().includes('선물 있음'));
// 봉투를 뜯는 장면은 브라우저에서만 돌아가요. 여기서는 뜯고 난 뒤의 상태로 바로 넘어가요
presentPost=l=>{ui.lsel=l;l.seen=Date.now()};
A.letter({id:0});render();assert.equal(newMail(),0);assert(S.inbox[0].seen>0);assert.equal(S.inbox[0].read,false);assert(hasMail());assert(markup().includes('× 1 받기'));
A.letterBack();render();assert(markup().includes('선물 받기'));const jelly=has('H002');A.letter({id:0});A.claim({id:0});assert.equal(has('H002'),jelly+1);A.claim({id:0});assert.equal(has('H002'),jelly+1);render();assert(markup().includes('수령 완료'));
A.claim({id:1});assert.equal(has('H002'),jelly+1);A.letter({id:1});assert.equal(S.inbox[1].seen,undefined);
ui.to='';ui.draft='안녕';A.sendAsk();assert(!ui.pop);assert(ui.msg.includes('받는 사람'));ui.to='me';A.sendAsk();assert(ui.pop.b.includes('받는 사람 나'));A.popOk();ui.draft='';
// 제작 노트에서 상점에 다녀오기
A.go({id:'craft'});const ri=REC.findIndex(r=>S.sk.potion>=r.sk&&r.need.some(([k,n])=>has(k)<n&&SHOPS.s.some(([,ids])=>ids.includes(k))));
// 모자란 재료만 매점 값으로 사요. 돈이 모자라면 아무것도 안 사요
{const inv={...S.inv},co=S.coin,sk=S.sk.potion;S.sk.potion=9;REC.forEach((r,i)=>{for(const [k] of r.need)delete S.inv[k];S.inv[r.need[0][0]]=1;const c=lackCost(r);assert(c>0);S.coin=c-1;A.buyNeed({id:i});assert.equal(S.coin,c-1);S.coin=c+500;A.buyNeed({id:i});assert.equal(S.coin,500);assert(r.need.every(([k,n])=>has(k)===n));A.buyNeed({id:i});assert.equal(S.coin,500)});S.inv=inv;S.coin=co;S.sk.potion=sk}
if(ri>=0){render();assert(markup().includes('개 부족'));A.shopFor({id:ri});assert.equal(ui.dw,'shop');render();assert(markup().includes('제작 노트로 돌아가기'));A.backTo();assert.equal(ui.dw,'craft');assert.equal(ui.recSel,ri);assert(!ui.back);render();assert(markup().includes('재료를 다시 확인했어요'))}
// 방을 꾸미다가 서랍을 열고 닫아도 배치와 화면이 그대로예요
A.go({id:'room'});A.roomEdit();A.mirror();{const sig=roomSig(ui.rd);A.roomCraft();render();assert.equal(S.tab,'room');assert.equal(ui.dw,'craft');assert(markup().includes('제작 노트'));A.dw({id:'craft'});assert.equal(ui.dw,'');assert.equal(roomSig(ui.rd),sig);A.roomCancel()}
assert.equal(fix({...S,tab:'shop'}).tab,'home');for(const k in DRAWERS){A.go({id:k});render();assert(markup().includes('data-book="'+k+'"'),k);assert(!markup().includes('undefined'),k)}A.go({id:'class'});assert.equal(ui.dw,'');
// 소식은 한 바퀴를 도는 동안, 운세와 사건은 최근 것과 겹치지 않아요
{const d=S.day,n=Math.floor(NEWS.length/3),seen=new Set();for(let i=0;i<n;i++){S.day=1+i;for(const x of newsToday())seen.add(x)}assert.equal(seen.size,n*3);S.day=d;const log=[];for(let i=0;i<200;i++){const before=log.slice(),x=freshIndex(FORT.length,log,20);assert(!before.includes(x)&&x>=0&&x<FORT.length)}assert.equal(log.length,20)}
for(const l of [...Object.values(HALLEV),...Object.values(TEV)])assert(l.length>=4);for(const e of EV)for(const c of e.c){assert(!c.need||SPELLS.some(s=>s.id===c.need));for(const k in c.fx.items||{})assert(IT[k],k)}
A.go({id:'town'});render();assert(markup().includes('checks'));A.go({id:'home'});
for(const [id] of sections()){A.go({id});render();assert(markup().includes('class="caption"'),id);assert(!markup().includes('undefined'),id);A.minimize();render();A.resume();render();assert.equal(S.tab,id)}
console.log('desktop checks passed')
`)
ctx.test(`
(async()=>{
 A.go({id:'home'});S.d=freshD();assert.equal(phase(),0);S.d.cls=1;assert.equal(phase(),1);
 S.d.cls=3;assert.equal(phase(),2);S.d.cls=0;S.d.starComplete=1;assert.equal(phase(),2);
 clockOff+=DAYMS;syncDay();assert.equal(phase(),0);
 assert(!validScene({...defaults(),b:['https://example.com',0,1]}));
 let body='',calls=0;
 sb={from:()=>({insert:v=>{calls++;body=v.body;return {select:()=>({single:async()=>({data:{id:'test'}})})}},select:()=>({like:()=>({order:()=>({limit:async()=>({data:[{id:'test',body}]})})})})})};
 uid='test';loaded=true;edit=defaults();await A.sceneSave();assert.equal(calls,0);
 isAdmin=true;A.go({id:'admin'});A.adminPage({id:0});render();assert($('#m').innerHTML.includes('학교 배경과 음악'));
 for(const [i,t] of ['학교 배경과 음악','교장실 공지','보상과 벌점 보내기','학생 명부'].entries()){A.adminPage({id:i});render();assert($('#m').innerHTML.includes('<h3>'+t))}A.adminPage({id:0});
 const change=(scene,value)=>events.change({target:{dataset:{scene},value}});
 change('e',2);change('n',2);assert.equal(edit.e,1);change('mode',3);change('b2',4);change('m2',1);
 window.Audio=class {constructor(src){this.src=src}play(){return Promise.resolve()}pause(){}};
 A.listen({id:2});render();assert.equal(playing,'embers.mp3');assert.equal(phase(),2);assert.equal(gamePhase(),0);
 A.sceneCancel();render();assert(!audio);assert.equal(phase(),0);
 change('mode',2);await A.sceneSave();assert.equal(calls,1);assert.equal(phase(),1);
 live=defaults();isAdmin=false;await readScenes(uid);assert.equal(phase(),1);
 A.sound();render();assert.equal(playing,'embers.mp3');A.sound();render();assert(!audio);
 assert.equal(String(defaults().b),'5,5,5');assert.equal(sceneSource(defaults(),1),'castle.webp');assert(validScene({...defaults(),b:[5,0,2]}));assert(!validScene({...defaults(),b:[6,0,2]}));
console.log('scene permissions, playback, sync and phase tests passed')
 isAdmin=true;A.go({id:'admin'});
 for(const [id,r] of registry)assert(validValues(r,r.original),id);
 for(const id of [0,1,2]){A.office({id});render();assert($('#m').innerHTML.includes(offices[id][0]))}
 A.office({id:1});
 for(const [i,[title,links]] of categories.entries()){
  ui.fold=i;
  for(const id of links){A.category({id});render();assert($('#m').innerHTML.includes(id));}
 }
 let db=[],seq=0;recordsReady=true;
 sb={from:()=>({
 select:()=>({like:(k,p)=>({order:()=>({limit:async n=>({data:db.filter(x=>x.body.startsWith(p.slice(0,-1))).slice(0,n)})})})}),
 insert:({body})=>({select:()=>({single:async()=>{db.unshift({body,id:String(++seq)});return {data:db[0]}}})}),
 delete:()=>({eq:async(k,id)=>{db=db.filter(x=>x.id!==id)}})
 })};
 const editField=(record,index,value)=>events.input({target:{dataset:{record,index},value}});
 const id='S001',orig=IT[id].p;
 A.category({id:'상점 아이템'});editField(id,1,'17');await A.saveRecord({id});assert.equal(IT[id].p,17);
 render();assert($('#m').innerHTML.includes('고침'));applyRecords([]);assert.equal(IT[id].p,orig);
 isAdmin=false;await readRecords(uid);assert.equal(IT[id].p,17);S.coin=200;A.buy({id});assert.equal(S.coin,183);
 editField(id,1,'22');await A.saveRecord({id});assert.equal(db.length,1);assert.equal(IT[id].p,17);
 isAdmin=true;A.baseRecord({id});await A.saveRecord({id});assert.equal(IT[id].p,orig);
 A.office({id:2});editField('year0',0,'5');editField('year0',1,'1000');await A.saveRecord({id:'year0'});
 S.year=1;S.d=freshD();A.cls({id:'spell'});assert.equal(ui.cls.seq.length,5);assert.equal(rules[0].ms,1000);assert.equal(ui.cls.level.ms,clsMs());
 editField('year0',0,'-2');await A.saveRecord({id:'year0'});assert.equal(rules[0].count,5);
 editField('S001',0,'<script>');await A.saveRecord({id:'S001'});assert.equal(IT.S001.n,'양피지 한 장');
 {const n0=db.length,cls0=ui.cls,vn=()=>db.filter(x=>x.body.includes('["vac"')).length;ui.cls=null;ui.pop=null;ui.vd='5';isAdmin=false;A.vacSet({id:'now'});assert(!ui.pop);isAdmin=true;S.rt=1;S.day=today();S.vs=0;syncVac();ui.pop=null;
  A.vacSet({id:'now'});assert(ui.pop.b.includes('5일 동안'));await A.ask({id:1});assert(onVac());assert.equal(vacLeft(),5);assert.equal(vn(),1);assert(ui.pop.t.includes('방학이 시작'));ui.pop=null;A.vacSet({id:'now'});assert(!ui.pop);
  VAC.s=VAC.e=0;await readRecords(uid);assert(onVac());A.vacEnd();assert(ui.pop.t.includes('지금 개학'));await A.ask({id:1});assert(!onVac());assert.equal(vn(),1);assert.equal(vacSoon(),0);ui.pop=null;
  A.vacSet({id:'next'});await A.ask({id:1});assert.equal(vacSoon(),1);assert(!onVac());ui.pop=null;A.vacEnd();assert(ui.pop.t.includes('취소'));await A.ask({id:1});assert.equal(vacSoon(),0);ui.pop=null;ui.vd='';db=db.filter(x=>!x.body.includes('["vac"'));await readRecords(uid);assert.equal(db.length,n0);ui.cls=cls0;console.log('admin vacation passed')}
 console.log('office sync, default restore, validation and grade rules passed',registry.size,'records')
 document.scripts=[{textContent:'test'}];window.confirm=()=>true;
 sb={from:()=>({
 select:()=>({like:(k,p)=>({order:()=>({limit:async n=>({data:db.filter(x=>x.body.startsWith(p.slice(0,-1))).slice(0,n)})})})}),
 insert:({body})=>({select:()=>({single:async()=>{db.unshift({body,id:String(++seq)});return {data:db[0]}}})}),
 delete:()=>({eq:(k,id)=>({select:()=>({single:async()=>{db=db.filter(x=>x.id!==id);return {data:{id}}}})})})
 })};
 const oldSize=db.length;
 await A.probe();assert(probeStatus.includes('삭제 확인'));assert.equal(db.length,oldSize);
 A.office({id:3});render();assert($('#m').innerHTML.includes('예약 등록'));
 assert.equal(fromKST('2026-12-21T09:00'),Date.UTC(2026,11,21));
 formEvent={...blankEvent(),title:'겨울 축제',body:'<img>',boost:'2'};
 isAdmin=false;await A.createEvent({id:'later'});assert.equal(db.length,oldSize);
 isAdmin=true;await A.createEvent({id:'later'});assert.equal(scheduled.length,1);
 const ev=scheduled[0];assert.equal(lessonFactor(ev.start-1),1);assert.equal(lessonFactor(ev.start),2);assert.equal(lessonFactor(ev.end),1);
 assert(eventCard(ev).includes('&lt;img&gt;'));
 A.repeatEvent({id:ev.id});await A.createEvent({id:'later'});assert.equal(scheduled.length,1);
 formEvent.title='두 번째 축제';formEvent.boost='3';await A.createEvent({id:'now'});assert.equal(lessonFactor(),3);assert.equal(lessonFactor(ev.start),3);
 A.go({id:'home'});render();assert($('#m').innerHTML.includes('두 번째 축제'));
 isAdmin=false;await A.removeEvent({id:ev.id});assert.equal(scheduled.length,2);
 isAdmin=true;for(const item of scheduled)await A.removeEvent({id:item.id});
 assert.equal(scheduled.length,0);assert.equal(db.length,oldSize);
 console.log('event timing, overlaps, permissions, cancellation, probe cleanup passed');
 assert.equal(giftReceipt('H002'),'온갖 맛이 나는 젤리를 받았어요.');
 assert.equal(giftReceipt('S013'),'빈 병을 받았어요.');
 assert.equal(giftReceipt('H001'),'개구리 초콜릿을 받았어요.');
 assert.equal(giftReceipt('pts:-3'),'기숙사 점수가 3점 줄었어요.');
 assert.equal(giftReceipt('title:첫 수업'),'칭호 「첫 수업」을 받았어요.');
 S.inbox=[{id:'d2',day:2,from:'아린',text:'안녕!',gift:'H002',read:true}];ui.mtab='in';
 assert(vMail().includes('온갖 맛이 나는 젤리를 받았어요.'));
 applyRecords([{id:'a',body:recordTag+JSON.stringify(['H002',['여러 맛 젤리',31]])}]);
 assert.equal(IT.H002.n,'온갖 맛이 나는 젤리');assert.equal(IT.H002.p,31);applyRecords([]);
 ui.cls=null;ui.pop=null;
 for(const house in HOUSES){
  S.house=house;A.go({id:'room'});A.roomEdit();A.furnish();
  for(const cut of [0,1,2,3]){S.cut=cut;S.trim=cut;render(); const markup=$('#m').innerHTML;
   assert(markup.includes('id="roomcv"'));assert(!markup.includes('undefined'));assert(markup.includes('data-a="take"'));assert(roomValid(ui.rd))}
  A.mirror();assert(roomValid(ui.rd));const di=ui.rd.furn.findIndex(f=>kindOf(f.id)==='desk'),desk=ui.rd.furn[di],bed=ui.rd.furn.find(f=>f.id===BED);
  assert(!okAt(ui.rd.furn,{...desk,x:bed.x,y:bed.y},di));assert(!okAt(ui.rd.furn,{id:'S047',x:0,y:WR}));assert(!okAt(ui.rd.furn,{id:'S047',x:HB[house][0][0],y:1}));assert(okAt(ui.rd.furn.filter(f=>kindOf(f.id)!=='deco'),{id:'S045',x:desk.x+1,y:desk.y}));assert(!okAt(ui.rd.furn,{id:'S046',x:desk.x,y:desk.y}));
  ui.rd.bedding=[];A.bedset({id:'H022'});assert(ui.rd.bedding.includes('H022')&&ui.rd.bedding.filter(i=>BEDSET[i]==='duv').length===1);RM.sel=di;A.fput();assert(!ui.rd.furn.some(f=>kindOf(f.id)==='desk'));A.take({id:desk.id});assert(roomValid(ui.rd));
  A.wallp({id:2});A.floorp({id:3});A.roomSave();render();assert($('#m').innerHTML.includes('id="roomname"'));assert.equal(S.wallp,2);assert.equal(S.floorp,3);assert(roomValid(S));assert.equal(S.room.desk,desk.id);
  const m=solidMap(S);const free=[...m.keys()].filter(i=>!m[i]);RM.x=free[0]%RW*TS+8;RM.y=Math.floor(free[0]/RW)*TS+11;const goal=free[free.length-1],path=roomPath(m,goal%RW,Math.floor(goal/RW));assert(path.length>3&&path.every(([x,y])=>!m[Math.floor(y/TS)*RW+Math.floor(x/TS)]));

 }
 for(const k of Object.keys(PETS))assert(petDot(k).includes('<rect'));
 console.log('mail receipt grammar, legacy price, rooms, students and pets passed');
})()
`).catch(e=>{console.error(e);process.exitCode=1}).then(()=>process.exit())

}).catch(e=>{console.error(e);process.exitCode=1});
