/* 네 사람의 이야기에 붙는 기능. 오늘의 기록, 줄거리와 선택, 비밀 쪽지, 공동 선택, 예언자 일보, 엔딩 회고.
   서버는 schema-8-campaign.sql, 화면의 큰 틀은 chronicle.js예요. 표가 아직 없으면 on이 false라 원래 화면만 나와요. */
(()=>{
'use strict';
window.ChroniclePlus=h=>{
const {esc,stamp,button,action,box,kst,api}=h,call=(op,arg)=>h.rpc(op,arg,'chronicle_campaign');
let now=null,on=null;
const name=seat=>now?.seats?.find(s=>s.seat===seat)?.name||'누군가';
const clean=t=>String(t||'').replace(/^\d+행 · /,'');
const left=t=>{const m=Math.round((new Date(t)-Date.now())/6e4);return m<=0?'곧 마감':m<60?m+'분 남음':m<2160?Math.round(m/60)+'시간 남음':Math.round(m/1440)+'일 남음'};
const MODE={다수결:'가장 많이 고른 쪽으로 정해요',만장일치:'넷이 같은 걸 골라야 정해져요',대표:'한 사람이 대신 정해요',동시:'각자 행동을 고르고, 모두 고르면 결과가 나와요'};
const none=t=>`<p class="ch-dim">${esc(t)}</p>`;

async function today(){
 try{now=await call('today');on=!now.unassigned}
 catch(e){if(e.code==='PGRST202'){on=false;now=null}else if(on===null)on=false}
}
/* ───────── 이야기 화면 위쪽: 오늘 할 일 ───────── */
function top(state){
 if(!on)return '';
 const s=api.session(),open=state.books.filter(b=>!b.finished),wait=now.votes.filter(v=>!v.closed),todo=wait.filter(v=>v.mine==null&&(v.mode!=='대표'||v.rep===now.me)),li=[];
 if(!state.opened)li.push(['사명이 새로 도착했어요','mission','봉인 풀기']);
 if(open[0])li.push([`읽을 이야기가 ${open.length}편 있어요`,'read',open[0].started?'이어 읽기':'읽기',open[0].id]);
 for(const v of todo)li.push([`'${v.title}'에서 고를 차례예요 · ${left(v.closes)}`,'vote','고르기',v.id]);
 if(now.whispers)li.push([`비밀 쪽지가 ${now.whispers}통 왔어요`,'whisper','펼치기']);
 if(state.unread)li.push([`새 단서가 ${state.unread}개 있어요`,'notes','확인하기']);
 const stay=wait.filter(v=>v.mine!=null).map(v=>`'${v.title}'은 친구들을 기다리는 중이에요 · ${v.count}/4`);
 const day=new Date().toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'});
 return `<section class="ch-today"><h3>오늘의 기록</h3><p class="ch-dim">${day} · 학교는 지금 ${esc(s.phase)}</p>
 ${li.map(([t,k,b,n])=>`<div class="ch-row"><span>${esc(t)}</span>${button(k,b,'ink',n??'')}</div>`).join('')||'<p>지금 바로 할 일은 다 했어요.</p>'}
 ${stay.map(t=>`<p>${esc(t)}</p>`).join('')}${state.paused?'':now.hints.map(t=>`<p class="ch-hint">${esc(t)}</p>`).join('')}</section>
 ${now.over?`<div class="ch-row ch-over"><b>이야기가 끝났어요. 이제 모두의 비밀을 볼 수 있어요.</b>${button('reveal','회고 펼치기','ink')}</div>`:''}`;
}
const tools=()=>on?button('whisper','비밀 쪽지'+(now.whispers?' · 새 쪽지 '+now.whispers:''))+button('recap','줄거리와 내 선택')+(now.papers.length?button('papers','예언자 일보'):''):'';
function votes(){
 if(!on||!now.votes.length)return '';
 return '<h3>함께 정한 일</h3>'+now.votes.map(v=>`<div class="ch-row"><div><b>${esc(v.title)}</b><small>${v.closed?'결과가 나왔어요':v.mode==='대표'&&v.rep!==now.me?esc(name(v.rep))+'의 결정을 기다려요 · '+left(v.closes):`${v.count}/4 골랐어요 · ${left(v.closes)}`}</small></div>${button('vote',v.closed?'결과 보기':v.mine==null&&(v.mode!=='대표'||v.rep===now.me)?'고르기':'보기',v.closed||v.mine!=null?'':'ink',v.id)}</div>`).join('');
}
const dot=()=>on&&(now.whispers||now.votes.some(v=>!v.closed&&v.mine==null&&(v.mode!=='대표'||v.rep===now.me)));

/* ───────── 플레이어 창 ───────── */
function vote(id){
 const v=now.votes.find(x=>x.id===id);if(!v)throw Error('이미 정리된 선택이에요.');
 const can=!v.closed&&(v.mode!=='대표'||v.rep===now.me);
 const own=v.mine==null?'':`<p>내가 고른 것: <b>${esc(v.options[v.mine])}</b>${v.auto?' (마감까지 고르지 않아 자동으로 정해졌어요)':''}</p>`;
 if(v.closed)return box(v.title,`${v.body?`<p>${esc(v.body)}</p>`:''}<article><h3>${v.winner==null?'각자의 결과':esc(v.options[v.winner])}</h3>${v.result?`<p>${esc(v.result)}</p>`:''}</article>${own}
  ${v.picks?'<h3>누가 무엇을 골랐나</h3>'+v.picks.map(p=>`<div class="ch-row"><b>${esc(name(p.seat))}</b><span>${esc(v.options[p.choice])}${p.auto?' (자동)':''}</span></div>`).join(''):'<p class="ch-dim">누가 무엇을 골랐는지는 비밀이에요.</p>'}`);
 const m=box(v.title,`${v.body?`<p>${esc(v.body)}</p>`:''}<p class="ch-dim">${MODE[v.mode]}. ${left(v.closes)} · ${v.mode==='대표'?'대표 '+esc(name(v.rep)):v.count+'/4 골랐어요'}<br>${v.names?'끝나면 누가 무엇을 골랐는지 모두에게 보여요.':'무엇을 골랐는지 친구들에게는 보이지 않아요.'}</p>${own}
  ${can?`<div class="ch-opts">${v.options.map((o,i)=>`<label><input type="radio" name="pick" value="${i}" ${i===v.mine?'checked':''}><span>${esc(o)}</span></label>`).join('')}</div>${button('cast',v.mine==null?'이걸로 정하기':'바꾸기','ink')}<small>모두 고르거나 마감이 되기 전까지는 바꿀 수 있어요.</small>`:''}`);
 m.cast=async()=>{const c=m.querySelector('[name=pick]:checked');if(!c)throw Error('하나를 골라 주세요.');await call('vote',{id,choice:+c.value});await h.refresh();const x=now?.votes.find(x=>x.id===id);x?.closed?vote(id):box('기록했어요','<p>모두 고르면 결과가 나와요.</p>')};
}
async function whisper(){
 const j=await call('journal');
 const m=box('비밀 쪽지',`<fieldset><legend>새 쪽지</legend><label>받는 친구<select name="to"><option value="">고르기</option>${now.seats.filter(s=>s.seat!==now.me).map(s=>`<option value="${s.seat}">${esc(s.name)}</option>`).join('')}</select></label>
 <label>내용<textarea name="body" rows="3" maxlength="500"></textarea></label>
 ${j.tokens.length?`<label>같이 건넬 단서<select name="token"><option value="">없음</option>${j.tokens.map(t=>`<option value="${t.id}">${esc(t.body)}</option>`).join('')}</select></label>`:''}
 <label><input type="checkbox" name="anon"> 내 이름 숨기기</label><small>이름을 숨겨도 엔딩이 열리면 누가 보냈는지 모두에게 공개돼요.</small>${button('send','쪽지 보내기','ink')}</fieldset>
 <h3>주고받은 쪽지</h3>${j.whispers.map(w=>`<article class="${w.new?'ch-new':''}"><small>${w.mine?esc(name(w.who))+'에게 보냄'+(w.anon?' · 이름 숨김':''):(w.who?esc(name(w.who)):'이름 모를 누군가')+'에게서'} · ${stamp(w.time)}</small><p>${esc(w.body)}</p>${w.clue?`<p class="ch-clue">함께 온 단서: ${esc(w.clue)}</p>`:''}</article>`).join('')||none('아직 주고받은 쪽지가 없어요.')}`);
 m.dataset.private='yes';
 m.send=async()=>{const f=k=>m.querySelector(`[name=${k}]`),to=+f('to').value,body=f('body').value.trim();if(!to)throw Error('받을 친구를 골라 주세요.');if(!body)throw Error('내용을 적어 주세요.');await call('whisper',{to,body,anon:f('anon').checked,token:+f('token')?.value||null});await whisper();h.say('부엉이가 쪽지를 물고 날아갔어요.')};
 if(now.whispers){await call('heard');h.refresh()}
}
async function recap(){
 const {books}=await call('journal');
 box('줄거리와 내 선택',books.map(b=>`<article><h3>${esc(b.title)}</h3>${b.finished?`${b.recap?`<p>${esc(b.recap)}</p>`:b.moves.length?'':none('끝까지 읽었어요.')}${b.moves.filter(m=>m.more).map(m=>`<p>${esc(m.more)}</p>`).join('')}`:'<p class="ch-dim">아직 읽는 중이에요.</p>'}
 ${b.moves.length?`<ul class="ch-moves">${b.moves.map(m=>`<li>${esc(m.label)}${m.dice?` · 주사위 ${m.dice}`:''}</li>`).join('')}</ul>`:''}</article>`).join('')||none('첫 이야기를 읽으면 여기에 줄거리가 쌓여요.')).dataset.private='yes';
}
function papers(){box('예언자 일보',now.papers.map((p,i)=>`<div class="ch-row"><div><b>${esc(p.title)}</b><small>제${now.papers.length-i}호 · ${stamp(p.published)}</small></div>${button('paper','읽기','',p.id)}</div>`).join(''))}
async function paper(id){const p=await call('issue',{id});if(!p)throw Error('없어진 기사예요.');box('예언자 일보',`<article class="ch-paper"><h3>${esc(p.title)}</h3><small>${stamp(p.published)}</small><p>${esc(p.body)}</p></article>${button('papers','다른 호 보기')}`)}
async function people(m){
 const j=await call('journal'),facts=s=>j.whispers.filter(w=>w.who===s).slice(0,5).map(w=>`<li>${w.mine?'내가 쪽지를 보냈다':'쪽지를 받았다'} · ${stamp(w.time)}</li>`);
 const shared=s=>now.votes.filter(v=>v.picks).map(v=>[v,v.picks.find(p=>p.seat===s)]).filter(([,p])=>p).map(([v,p])=>`<li>'${esc(v.title)}'에서 ${esc(v.options[p.choice])}</li>`);
 return {hide:new Set(j.mygifts),html:`<h3>친구들에 대해 적어 둔 것</h3><div class="ch-people">${now.seats.filter(s=>s.seat!==now.me).map(s=>{const f=[...shared(s.seat),...facts(s.seat)];return `<article><b>${esc(s.name)}</b>${f.length?`<ul class="ch-moves">${f.join('')}</ul>`:''}<textarea rows="2" maxlength="1000" data-about="${s.seat}" placeholder="믿어도 될까? 수상한 점은?" aria-label="${esc(s.name)}에 대한 메모">${esc(j.people[s.seat])}</textarea></article>`}).join('')}</div>`};
}
const savePeople=m=>on?call('about',{items:[...m.querySelectorAll('[data-about]')].map(t=>({seat:+t.dataset.about,body:t.value}))}):null;
// 엔딩 회고. 한 장씩 넘기며 공개해요
async function reveal(){
 const d=await call('reveal'),row=(a,b)=>`<div class="ch-row"><b>${a}</b><span>${b}</span></div>`;
 const page=[
  ['마지막 이야기',d.epilogue?`<p>${esc(d.epilogue)}</p>`:none('운영자가 남긴 마지막 글이 없어요.')],
  ['처음 받은 사명',d.seats.map(s=>`<article><b>${esc(s.name)}</b><p>${esc(s.first)}</p></article>`).join('')],
  ['사명은 어떻게 됐을까',d.seats.map(s=>`<article><b>${esc(s.name)}</b>${s.goals.map(g=>`<p>〔 ${g.stage==='미공개'?'끝내 전해지지 않음':esc(g.stage)} 〕 ${esc(g.body)}</p>`).join('')}</article>`).join('')],
  ['각자의 선택',d.moves.map(m=>row(esc(m.name),`${esc(m.book)} · ${esc(m.label)}${m.dice?' · '+m.dice:''}`)).join('')||none('남은 선택이 없어요.')],
  ['누가 누구에게',d.flows.map(f=>`<article><b>${esc(f.from)} → ${esc(f.to)}${f.anon?' (그때는 익명)':''}</b><p>${esc(f.body)}</p>${f.clue?`<p class="ch-clue">함께 건넨 단서: ${esc(f.clue)}</p>`:''}</article>`).join('')||none('서로 전한 것이 없어요.')],
  ['함께 정한 일의 속사정',d.votes.map(v=>`<article><b>${esc(v.title)}${v.winner?' → '+esc(v.winner):''}</b>${(v.picks||[]).map(p=>row(esc(p.name),esc(p.text)+(p.auto?' (자동)':''))).join('')}</article>`).join('')||none('함께 정한 일이 없어요.')],
  ['가지 않은 길',(d.missed.map(m=>row(esc(m.book),esc(clean(m.label)))).join('')+d.unread.map(t=>row(esc(t),'아무도 읽지 못한 이야기')).join(''))||none('모든 갈래를 다 걸었어요.')]];
 let i=0;const show=()=>{const m=box(`회고 ${i+1}/${page.length} · ${page[i][0]}`,`${page[i][1]}<div class="ch-tools">${i?button('flip','앞 장','',-1):''}${i<page.length-1?button('flip','다음 장','ink',1):''}</div>`);m.dataset.private='yes';m.flip=n=>{i+=n;show()}};show();
}
const DO={whisper,recap,papers,reveal,vote:n=>vote(n),paper:n=>paper(n),cast:(n,m)=>m.cast(),send:(n,m)=>m.send(),flip:(n,m)=>m.flip(n)};

/* ───────── 운영실 ───────── */
const GROUPS=[['지금',[0,8,1]],['사람',[12,2,3]],['이야기',[4,9,5,10]],['설정',[6,7,11]]],TABS={8:'공동 선택',9:'안내와 줄거리',10:'예언자 일보',11:'엔딩',12:'모두의 기록'};
const setup=()=>`<h3>한 번만 설정하면 켜져요</h3><p>'설정 글 복사'를 누르고, 아래 링크의 Supabase SQL Editor에 붙여넣은 뒤 Run을 눌러 주세요. 기존 원고와 진행 기록은 그대로예요.</p>${action('sql','설정 글 복사','',true)}<p><a href="${esc(window.StoryKit?.sqlUrl)}" target="_blank" rel="noopener">Supabase SQL Editor 열기</a></p>${action('tab','다시 확인하기',8)}`;
let desk=null;
const load=async()=>{try{desk=await call('desk');return true}catch(e){desk=null;if(e.code==='PGRST202')return false;throw e}};
const hintFor=b=>{const p={아침:'아침 수업 전에',저녁:'수업을 듣고 저녁이 되면',밤:'그날 수업을 모두 마치고 밤이 되면'}[b.phase],w=b.place==='수업 뒤'?'수업을 하나 들어 보세요':b.place?`${b.place}에 들러 보세요`:'수첩을 다시 펼쳐 보세요';return p||b.place?`${p?p+' ':''}${w}.`:''};
// 현황 화면에 붙는 것: 밀린 사람, 잠긴 까닭, 부엉이
function delay(books,people){
 if(!desk)return '';const late=people.map((p,i)=>{const w=books.filter(b=>!b.held&&Date.parse(b.release_at)<Date.now()).map(b=>[b,b.pages.find(q=>q.seat===i+1)]).filter(([,q])=>q&&q.ready&&!q.done&&Date.now()-Date.parse(q.ready)>1728e5),v=desk.votes.filter(v=>!v.closed&&!v.voted.includes(i+1)&&(v.mode!=='대표'||v.rep===i+1)&&Date.parse(v.closes)-Date.now()<864e5),off=p.last?Date.now()-Date.parse(p.last)>1728e5:false,why=[...w.map(([b])=>`'${b.title}'을 이틀 넘게 안 읽음`),...v.map(v=>`'${v.title}'을 아직 안 고름`),...(off?['이틀 넘게 안 들어옴']:[])];return why.length?`<div class="ch-row"><span><b>${esc(p.name)}</b> · ${esc(why.join(', '))}</span>${action('owl','부엉이 보내기',i)}</div>`:''}).filter(Boolean);
 return late.length?`<article class="ch-late"><b>기다리고 있는 친구가 있어요</b>${late.join('')}</article>`:'<p class="ch-dim">밀린 사람이 없어요.</p>';
}
const why=(book,seat)=>desk?.why.find(w=>w.book===book&&w.seat===seat)?.why||'';
function tab(n,c){
 if(!desk)return setup();const {books,tokens,who}=c,tok=(v='')=>`<option value="">단서 없음</option>${tokens.map(t=>`<option value="${t.id}" ${t.id===v?'selected':''}>${esc(t.body)}</option>`).join('')}`;
 if(n===12){const l=desk.log;if(!l)return setup();const s=i=>esc(who[i-1]||'?');return `<p>네 사람이 고른 것과 주고받은 것이 모두 보여요. 운영자만 볼 수 있고, 개인 메모는 여기에도 나오지 않아요.</p>
  ${who.map((w,i)=>{const mv=l.moves.filter(x=>x.seat===i+1),pk=l.picks.filter(x=>x.seat===i+1);return `<article><h3>${esc(w)}</h3>${mv.length||pk.length?`<ul class="ch-moves">${mv.map(x=>`<li><b>${esc(clean(x.label))}</b>${x.dice?' · 주사위 '+x.dice:''}<small>${esc(x.book)} · ${stamp(x.time)}</small></li>`).join('')}${pk.map(x=>{const v=desk.votes.find(v=>v.id===x.vote);return `<li><b>${esc(v?.options[x.choice]?.text)}</b>${x.auto?' (자동)':''}<small>공동 선택 · ${esc(v?.title)}</small></li>`}).join('')}</ul>`:none('아직 고른 것이 없어요.')}</article>`}).join('')}
  <h3>주고받은 단서와 쪽지</h3>${l.flows.map(f=>`<article><b>${f.from===f.to?s(f.from)+' · 직접 발견':s(f.from)+' → '+s(f.to)}${f.anon?' (받은 사람에게는 익명)':''}</b><small>${esc(f.kind)} · ${stamp(f.time)}</small><p>${esc(f.body)}</p>${f.clue?`<p class="ch-clue">함께 건넨 단서: ${esc(f.clue)}</p>`:''}</article>`).join('')||none('아직 주고받은 것이 없어요.')}`}
 if(n===8)return `<h3>공동 선택 만들기</h3><p>넷이 함께 정하는 일이에요. 결과에 단서를 걸어 두면, 그 단서가 필요한 이야기가 자동으로 열려요.</p>
  <label>제목<input name="vt" maxlength="60" placeholder="열쇠를 어떻게 할까"></label><label>상황 설명<textarea name="vb" rows="2" maxlength="1000"></textarea></label>
  <label>정하는 방법<select name="vm">${Object.entries(MODE).map(([k,t])=>`<option value="${k}">${k==='동시'?'각자 동시에 고르기':k==='대표'?'대표 한 사람':k} · ${t}</option>`).join('')}</select></label>
  <label class="ch-rep">대표<select name="vr">${who.map((w,i)=>`<option value="${i+1}">${esc(w)}</option>`).join('')}</select></label>
  ${[0,1,2,3].map(i=>`<fieldset><legend>고를 말 ${i+1}${i>1?' (비워도 돼요)':''}</legend><input name="o${i}" maxlength="80" aria-label="고를 말 ${i+1}"><label>이렇게 되면 보여줄 글<textarea name="r${i}" rows="2" maxlength="500"></textarea></label><label>이렇게 되면 주는 단서<select name="k${i}">${tok()}</select></label></fieldset>`).join('')}
  <label>동점이거나 안 고른 사람이 있을 때<select name="vf">${[1,2,3,4].map(i=>`<option value="${i-1}">고를 말 ${i}로 정하기</option>`).join('')}</select></label>
  <label>마감 (한국 시간)<input type="datetime-local" name="vc" value="${kst(Date.now()+1728e5)}"></label>
  <label><input type="checkbox" name="vn"> 끝나면 누가 무엇을 골랐는지 모두에게 보여주기</label>${action('ask','공동 선택 열기','',true)}
  <h3>지금까지 만든 것</h3>${desk.votes.map(v=>`<article><b>${esc(v.title)} · ${v.closed?'끝남':v.voted.length+'/4 고름'}</b><small>${v.mode==='동시'?'각자 동시에':esc(v.mode)} · ${v.closed?(v.winner==null?'각자의 결과가 나감':'결과: '+esc(v.options[v.winner].text)):'마감 '+stamp(v.closes)}</small>
  ${v.closed?'':`<p>아직 안 고른 사람: ${esc(who.filter((w,i)=>!v.voted.includes(i+1)&&(v.mode!=='대표'||v.rep===i+1)).join(', ')||'없음')}</p><input type="datetime-local" name="vx${v.id}" aria-label="새 마감" value="${kst(v.closes)}">${action('asktime','마감 바꾸기',v.id)}${action('askend','지금 마감하기',v.id)}${action('askdrop','지우기',v.id)}`}</article>`).join('')||none('아직 없어요.')}`;
 if(n===9)return `<p>안내는 아직 이야기가 안 열린 사람에게만 보여요. 비워 두면 이야기가 있다는 것도 알 수 없어요. 줄거리는 다 읽은 사람에게만 보이고, 갈래별 글은 그걸 고른 사람에게만 붙어요.</p>${books.map(b=>{const k=desk.notes[b.id]||{};return `<article><b>${esc(b.title)}</b><label>열리기 전 안내<input name="h${b.id}" maxlength="200" value="${esc(k.hint)}" placeholder="${esc(hintFor(b)||'예: 밤에 도서관 쪽이 소란스럽대요.')}"></label>${hintFor(b)?action('hint','조건에 맞는 안내 넣기',b.id):''}
  <label>모두에게 보일 줄거리<textarea name="s${b.id}" rows="3" maxlength="2000">${esc(k.recap)}</textarea></label>${b.catalog.map((c,i)=>`<label>${esc(clean(c.label))} 쪽으로 갔다면<textarea name="l${b.id}_${i}" rows="1" maxlength="500">${esc(k.lines?.[c.id])}</textarea></label>`).join('')}${action('booknote','저장',b.id,true)}</article>`}).join('')||none('배포한 이야기가 생기면 여기서 적을 수 있어요.')}`;
 if(n===10)return `<h3>새 기사</h3><p>모두가 읽는 글이에요. 비밀 선택이나 사명은 적지 않도록 확인해 주세요.</p><label>제목<input name="pt" maxlength="60"></label><label>기사<textarea name="pb" rows="8" maxlength="4000"></textarea></label>${action('draft','이번 주 기록으로 초안 채우기')}${action('paper','발행하기','',true)}
  <h3>지난 호</h3>${desk.papers.map(p=>`<article><b>${esc(p.title)}</b><small>${stamp(p.published)}</small><p>${esc(p.body)}</p>${action('paperdrop','지우기',p.id)}</article>`).join('')||none('아직 발행한 신문이 없어요.')}`;
 const f=desk.finale;return `<h3>${f.opened?'엔딩이 열려 있어요':'엔딩 열기'}</h3><p>열면 네 사람 모두가 서로의 사명, 선택, 익명 쪽지와 단서의 보낸 사람까지 볼 수 있어요. 개인 메모는 공개되지 않아요. <b>한 번 본 비밀은 되돌릴 수 없어요.</b></p><label>마지막 이야기<textarea name="fe" rows="7" maxlength="4000">${esc(f.epilogue)}</textarea></label>${action('epilogue','글만 저장')}
  ${f.opened?action('finale','엔딩 다시 닫기',0):`<label><input type="checkbox" name="fc"> 이야기가 모두 끝났고, 비밀을 전부 공개해도 돼요</label>${action('finale','엔딩 열고 모두 공개하기',1,true)}`}`;
}
// 운영실 버튼. 처리했으면 보여줄 말을 돌려줘요
async function act(op,id,c){
 const {m,books,people,val,field}=c,iso=v=>{if(!v)throw Error('날짜와 시각을 정해 주세요.');return new Date(v+':00+09:00').toISOString()};
 if(op==='sql'){const r=await fetch('schema-8-campaign.sql');if(!r.ok)throw Error('설정 글을 불러오지 못했어요.');await navigator.clipboard.writeText(await r.text());c.ok('복사했어요. SQL Editor에 붙여넣고 Run을 눌러 주세요.');return null}
 if(op==='ask'){
  const options=[0,1,2,3].map(i=>({text:val('o'+i).trim(),result:val('r'+i).trim(),token:+val('k'+i)||null}));while(options.length&&!options.at(-1).text)options.pop();
  if(!val('vt').trim())throw Error('제목을 적어 주세요.');if(options.length<2||options.some(o=>!o.text))throw Error('고를 말을 앞에서부터 두 개 이상 적어 주세요.');if(+val('vf')>=options.length)throw Error('동점일 때의 결과로 비어 있는 말을 골랐어요.');
  await call('ask',{title:val('vt'),body:val('vb').trim(),mode:val('vm'),rep:+val('vr'),options,fallback:+val('vf'),closes:iso(val('vc')),names:field('vn').checked});return '공동 선택을 열었어요. 네 사람 수첩에 나타나요.'}
 if(op==='asktime'){await call('askend',{id,closes:iso(val('vx'+id))});return '마감을 바꿨어요.'}
 if(op==='askend'){if(!confirm('지금 마감하면 바로 결과가 나가요. 마감할까요?'))return null;await call('askend',{id});return '마감했어요.'}
 if(op==='askdrop'){if(!confirm('이 공동 선택을 지울까요? 고른 기록도 함께 지워져요.'))return null;await call('askdrop',{id});return '지웠어요.'}
 if(op==='hint'){field('h'+id).value=hintFor(books.find(b=>b.id===id));c.ok('넣었어요. 저장을 눌러야 반영돼요.');return null}
 if(op==='booknote'){const b=books.find(b=>b.id===id),lines={};b.catalog.forEach((x,i)=>{const t=val(`l${id}_${i}`).trim();if(t)lines[x.id]=t});await call('booknote',{book:id,hint:val('h'+id),recap:val('s'+id),lines});c.ok(`'${b.title}'의 안내와 줄거리를 저장했어요.`);return null}
 if(op==='share'){const on=desk.share[id]!==false;await call('share',{token:id,share:!on});return on?'이제 이 단서는 건넬 수 없어요.':'이제 쪽지로 건넬 수 있어요.'}
 if(op==='draft'){const wk=Date.now()-6048e5,done=books.flatMap(b=>b.pages.filter(p=>p.done&&Date.parse(p.done)>wk)).length,vs=desk.votes.filter(v=>v.closed&&Date.parse(v.closed)>wk&&v.winner!=null);
  if(val('pb').trim()&&!confirm('적어 둔 기사를 초안으로 바꿀까요?'))return null;field('pt').value||='이번 주 학교에서는';
  field('pb').value=[`이번 주 학생들이 이야기를 모두 ${done}번 끝까지 읽었습니다.`,...vs.map(v=>`네 학생은 '${v.title}'에서 '${v.options[v.winner].text}'(으)로 뜻을 모았습니다.`),desk.whispers?`부엉이장에 따르면 비밀 쪽지가 ${desk.whispers}통 오갔습니다. 누가 보냈는지는 부엉이만 압니다.`:'부엉이장은 이번 주 내내 조용했습니다.','','[익명의 목격담]','','[다음 주 일정]',''].join('\n');c.ok('초안을 채웠어요. 고친 뒤 발행해 주세요.');return null}
 if(op==='paper'){if(!val('pt').trim()||!val('pb').trim())throw Error('제목과 기사를 적어 주세요.');if(!confirm('네 사람 모두에게 발행할까요?'))return null;await call('paper',{title:val('pt'),body:val('pb')});return '발행했어요.'}
 if(op==='paperdrop'){if(!confirm('이 기사를 지울까요?'))return null;await call('paperdrop',{id});return '지웠어요.'}
 if(op==='epilogue'){await call('finale',{epilogue:val('fe')});return '마지막 이야기를 저장했어요.'}
 if(op==='finale'){if(id&&!field('fc').checked)throw Error('확인란을 먼저 체크해 주세요.');if(!confirm(id?'네 사람의 비밀을 모두 공개해요. 정말 엔딩을 열까요?':'엔딩을 닫을까요? 이미 본 내용은 되돌릴 수 없어요.'))return null;await call('finale',{open:String(!!id),epilogue:val('fe')});return id?'엔딩을 열었어요.':'엔딩을 닫았어요.'}
 if(op==='owl'){const p=people[id];if(!confirm(`${p.name}에게 부엉이를 보낼까요?`))return null;await api.owl(p.id,'수첩에 아직 펼치지 않은 기록이 있어요. 친구들이 당신의 다음 행동을 기다리고 있답니다.');c.ok(`${p.name}에게 부엉이를 보냈어요.`);return null}
 if(op==='reword'){const from=val('wf'+id),to=val('wt'+id);if(!from.trim())throw Error('찾을 말을 적어 주세요.');if(!confirm(`배포된 이야기에서 '${from}'을(를) '${to}'(으)로 모두 바꿀까요?`))return null;const n=await call('reword',{book:id,from,to});return `${n}명의 이야기에서 고쳤어요. 작업실 원고도 같이 고쳐 주세요.`}
}
return {today,top,tools,votes,dot,people,savePeople,DO,GROUPS,TABS,load,tab,act,delay,why,ready:()=>!!desk,shared:id=>desk?.share[id]!==false,on:()=>on,reset(){now=desk=null;on=null}};
};
})();
