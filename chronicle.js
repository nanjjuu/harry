/* Four readers. Only publish compiled, viewer-specific paths. Drafts stay in Story Desk. */
(()=>{
'use strict';
let api,user,slots=[],state=null,last='',error='',modal=null,serial=0,plus=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const button=(id,t,style='',n='')=>`<button type="button" class="ch-btn ${style}" data-ch="${id}" data-n="${n}">${esc(t)}</button>`;
const missing='이야기 보관함을 준비 중이에요.';
async function rpc(op,arg={},fn='chronicle_play'){
 const {db,uid}=api.session();
 if(!uid||!db)throw Error('로그인한 뒤 이용해 주세요.');
 const r=await db.rpc(fn,{op,arg});
 if(api.session().uid!==uid)throw Error('계정이 변경됐어요.');
 if(r.error)throw Object.assign(Error(r.error.code==='PGRST202'?missing:r.error.code==='23505'?'이미 등록한 제목 또는 학생입니다.':r.error.code==='P0001'?r.error.message:'저장 상태를 확인할 수 없어요. 다시 열어 주세요.'),{code:r.error.code});
 return r.data;
}
const status=()=>({place:api.session().place,phase:api.session().phase,classDone:api.session().classDone});
async function refresh(){
 const gen=++serial;
 try{const next=await rpc('list',status());if(!next.unassigned)await plus?.today();if(gen!==serial)return;state=next;error=''}
 catch(e){if(gen!==serial)return;error=e.message}
 paint();
}
function dismiss(){if(!modal)return false;modal.close();modal.remove();modal=null;return true}
function reset(){serial++;dismiss();slots=[];state=null;last='';error='';user=null;plus?.reset()}
function visit(){
 if(!api)return;
 const a=api.session();
 if(user!==a.uid||!a.active){reset();user=a.uid}
 if(!a.active||!a.uid||!a.db)return;
 const key=JSON.stringify([a.uid,status(),a.tab==='stories']);
 if(key!==last){last=key;refresh()}
}
function paint(){
 const badge=document.querySelector('[data-story-count]');
 const open=state?.books?.filter(b=>!b.finished)||[];
 if(badge)badge.textContent=open.length||state?.unread||state?.opened===false||plus?.dot()?' •':'';
 const panel=document.querySelector('.ch-root');
 if(panel&&panel.innerHTML!==inner())panel.innerHTML=inner()
}
function inner(){
 const reload=button('reload','새로고침');
 if(!api.session().uid)return '<p>로그인 후 네 사람의 이야기를 시작하세요.</p>';
 if(error)return `<p>${esc(error)}</p>${reload}`;
 if(!state)return '<p>수첩을 펼치는 중…</p>';
 if(state.unassigned)return `<h3>봉투를 기다리고 있어요</h3><p>운영자가 네 자리를 정하면 이곳에 첫 사명이 도착합니다.</p>${reload}`;
 const rows=done=>state.books.filter(b=>!!b.finished===done).map((b,i)=>`<div class="ch-row"><div><b>${esc(b.title)}</b><small>${done?stamp(b.finished)+' · 읽기 전용':b.started?'읽는 중':'새 이야기'}</small></div>${button('read',done?'다시 읽기':b.started?'이어 읽기':'시작하기',done?'':'ink',b.id)}</div>`).join('');
 return `${state.paused?"<p>이야기 진행을 잠시 쉬고 있어요. 다 읽은 이야기는 다시 볼 수 있어요.</p>":""}${plus?.top(state)||''}<div class="ch-tools">${button('mission',state.opened?'내 사명 보기':'사명 봉인 풀기','seal')}${button('notes','단서와 메모'+(state.unread?' · 새 기록 '+state.unread:''))}${plus?.tools()||''}${reload}</div>
 <h3>지금 읽을 이야기</h3>${rows(false)||'<p>새 장면이 열리면 이곳에 나타나요.</p>'}${plus?.votes()||''}
 <h3>지난 이야기</h3>${rows(true)||'<p>끝까지 읽은 이야기와 그때의 선택이 남아요.</p>'}`;
}
function box(title,html){
 dismiss();let m=modal=document.createElement('dialog');m.className='ch-modal';
 m.setAttribute('aria-label',title);
 m.innerHTML=`<div class="ch-body"><div class="ch-row"><h2>${esc(title)}</h2>${button('dismiss','닫기')}</div>${html}</div><p role="status"></p>`;
 m.oncancel=e=>{e.preventDefault();dismiss()};m.onkeydown=e=>e.stopPropagation();
 document.body.append(m);m.showModal();return m;
}
function failed(e){
 if(!api.session().active)return;
 const m=modal||box('이야기 수첩','');m.querySelector('[role=status]').textContent=e.message;
}
async function notes(){
 const v=await rpc('notes'),more=plus?.on()?await plus.people():null;if(more)v.clues=v.clues.filter(c=>!more.hide.has(c.id));
 const m=box('단서와 메모',`<h3>나만의 메모</h3><textarea maxlength="4000" aria-label="나만의 메모" rows="5">${esc(v.memo)}</textarea>
 ${button('save','메모 저장','ink')}${more?more.html:''}<h3>주고받은 단서</h3>${v.clues.map(c=>`<article><small>${esc(c.from===c.to?'내가 발견한 단서':c.from+' → '+c.to)} · ${stamp(c.time)}</small><p>${esc(c.body)}</p></article>`).join('')||'아직 단서가 없어요.'}`);
 m.dataset.private='yes';
 const items=v.clues.filter(x=>x.new).map(({id,sender,turn})=>({id,sender,turn}));
 if(items.length){await rpc('seen',{items});refresh()}
}
async function read(book){
 const K=await api.engine();if(!K.ready())throw Error('학교 그림을 불러온 뒤 다시 열어 주세요.');
 let data=await rpc('read',{book}),done=!!data.finished;
 const list=(i=0)=>{
   let v=data.steps.slice(i).map((step,j)=>Object.assign(step,{line:i+j}));
   if(data.prompt)v.push(Object.assign(['question',data.prompt],{line:data.steps.length}));
   return v;
 };
 const record={
  scope:ef=>ef.hint?"다른 기록에 영향을 줄 수 있습니다.":`${ef.to===0?'다른 세 명':ef.to===-1?'내 수첩':data.actors[ef.to-1].name}에 기록 · ${ef.body}`,
  async decide(turn,index){const n=data.steps.length;data=await rpc('decide',{book,turn,index});return list(n)},
  mark(pos){if(!done)rpc('mark',{book,pos}).catch(()=>{error='읽던 위치를 저장하지 못했어요.'})},
  async finish(){if(!done){await rpc('finish',{book});done=true;refresh()}},
  replay:()=>read(book).catch(failed),failed
 };
 K.open({record,steps:list(),cast:data.actors,from:done?0:data.pos,backLabel:'수첩으로',endNote:done?'다시보기 · 그때의 선택과 판정입니다.':'지난 이야기에서 다시 읽을 수 있어요.',onEnd:()=>{document.body.classList.remove('ch-covered');refresh()}});
}
async function roles(){
 if(!api.session().admin)return;
 try{slots=(await rpc('manage')).slots}catch{slots=[]}
}
function actors(){
 if(slots.length!==4||!api.session().admin)return;
 const people=api.roster();
 return slots.map(s=>({...people.find(p=>p.id===s.id),name:s.name,id:s.id}));
}
function assignment(snapshot){
 const users=api.roster();
 const m=box('네 자리와 비밀 사명',`${users.length<4?'<p>학생이 네 명 모두 등록되면 배정할 수 있어요. 현재 '+users.length+'명</p>':''}<p>대본 속 이름을 실제 학생 계정에 연결합니다. 배정 후에는 접속 순서나 닉네임이 바뀌어도 유지됩니다.</p>
 ${snapshot.players.map((p,i)=>`<fieldset><legend>PC${i+1} · ${esc(p.name)}</legend>
 <label>대본 속 이름<input type="text" maxlength="12" value="${esc(p.name)}"></label><label>학생 계정<select required><option value="">학생 선택</option>${users.map(q=>`<option value="${esc(q.id)}">${esc(q.name)} · ${esc(q.id.slice(-5))}</option>`).join('')}</select></label>
 <label>이 사람만 읽는 사명<textarea rows="2" maxlength="2000" autocomplete="off"></textarea></label></fieldset>`).join('')}
 <label><input type="checkbox"> 네 계정과 사명을 확인했습니다. 배정은 한 번만 가능합니다.</label>
 ${button('bind','네 통의 봉투 발송','ink')}`);
 m.bind=async()=>{
   const group=[...m.querySelectorAll('fieldset')].map((f,i)=>({name:f.querySelector('input').value.trim(),id:f.querySelector('select').value,mission:f.querySelector('textarea').value.trim()}));
   if(group.some(s=>!s.name||s.name in Object.prototype||s.name==='모두'||snapshot.cast.slice(4).some(a=>a.name===s.name))||new Set(group.map(x=>x.name)).size!==4)throw Error('대본과 일치하는 서로 다른 역할 이름 네 개를 적어 주세요.');
   if(!group.every(x=>x.mission&&x.id)||new Set(group.map(x=>x.id)).size!==4||!m.querySelector('[type=checkbox]').checked)
     throw Error('서로 다른 학생 네 명과 사명을 입력하고 확인해 주세요.');
   await rpc('bind',{slots:group});await roles();refresh();
   box('배정 완료','<p>각자 수첩에서 사명을 열 수 있어요. 작업실을 닫고 다시 열어 배역을 확인한 뒤 배포해 주세요.</p>');
 };
}

// Translate existing story commands to per-seat paths. Never ship the draft to readers.
function compile(K,snapshot){
 const {episode:e,cast}=snapshot, names=cast.map(a=>a.name), rules=new Map();
 if(!e.title.trim()||new Set(names).size!==names.length||names.some(n=>['__proto__','constructor','prototype'].includes(n)))throw Error('제목과 등장인물 이름을 확인해 주세요.');
 let seat;
 const convert=steps=>steps.flatMap(s=>{
   const [kind,a,b,c]=s;
   if(kind==='only')return [['secret',true],...convert(a),['secret',false]];
   if(!['pick','roll'].includes(kind))return [s];
   const head=[kind,kind==='pick'?'':a];
   const choices=kind==='pick'?a:[['성공',b],['실패',c]];
   const items=choices.map(([text,branch],j)=>{
     const key=s.line+'-'+j;
     if(!rules.has(key))rules.set(key,{key,text,seats:[],heads:[],line:s.line,roll:kind==='roll'?a:'',label:(s.line+1)+'행 · '+(kind==='roll'?a+' 판정 ':'')+text,links:[]});
     rules.get(key).seats.push(seat);rules.get(key).heads.push(head);
     const item=[text,convert(branch)];rules.get(key).links.push(item);return item;
   });
   head[2]=items;return [head];
 });
 const scripts=snapshot.players.map(({name},i)=>{seat=i+1;
   if(e.who!=='모두'&&name!==e.who)return null;
   const r=K.parse(e.text,names,name);
   if(r.errs.length)throw Error((r.errs[0][0]+1)+'행 · '+r.errs[0][1]);
   if(!r.steps.length)throw Error(name+'에게 보여줄 내용이 없습니다.');
   return convert(r.steps);
 });
 if(!scripts.some(Boolean))throw Error('이야기의 공개 대상을 확인하세요.');
 return {rules:[...rules.values()],scripts};
}
// Replay draft paths without calling the production read/decide/finish RPCs.
function sandbox(K,snap,books,calendar,m){
 const panel=m.querySelector('.ch-lab'),get=k=>m.querySelector('[name="'+k+'"]');
 const actors=snap.players;
 const game=actors.map(()=>({done:new Set(),choices:new Set(),tokens:new Set()}));
 const eps=snap.backup.eps, log=[];
 let current=null;
 function render(){
  const i=+get('who').value,player=game[i],at=Date.parse(get('at').value+':00+09:00');
  const rows=eps.map((e,j)=>{
    const b=books.find(b=>b.title===e.title),reasons=[];
    if(e.who!=='모두'&&e.who!==actors[i].name)return '';
    if(e.after&&!player.done.has(e.after))reasons.push('선행 편');
    if(b?.need?!player.choices.has(b.need):e.need&&!player.choices.has(JSON.stringify([e.after,e.need])))reasons.push('선택');
    if(b?.required&&!player.tokens.has(b.required))reasons.push('단서');
    const day=releaseDay(e.day),dt=b?.release_at||(day&&day+':00+09:00');
    if(dt&&Date.parse(dt)>at)reasons.push('날짜');
    if(e.time!=='아무 때나'&&e.time!==get('phase').selectedOptions[0].text)reasons.push(e.time);
    if(e.where!=='아무 화면에서나'&&e.where!==get('place').selectedOptions[0].text)reasons.push(e.where);
    return `<div class="ch-row">${esc(e.title)} ${player.done.has(e.title)?'완료':reasons.length?esc(reasons.join(' · ')):action('trial','진행',j)}</div>`;
  });
  panel.innerHTML=`<p>${esc(actors[i].name)} · 가상 완료 ${player.done.size}편 · 단서 ${player.tokens.size}개</p>${rows.join('')}
  ${action('supply','선택한 단서 가상 지급')}${action('restart','모두 초기화')}
  <small>${log.slice(-8).map(esc).join('<br>')}</small>`;
 }
 function advance(){
  const {queue,i,e,rules}=current;
  while(queue.length){
    const s=queue.shift(),kind=s[0];
    if(!['pick','roll'].includes(kind))continue;
    current.step=s;
    panel.innerHTML=`<p>${esc(actors[i].name)} · ${esc(e.title)} · ${esc(s[1]||'선택')}</p>${s[2].map((item,j)=>action('trialpick',item[0],j)).join('')}<small>판정 결과도 직접 선택합니다.</small>`;
    return;
  }
  game[i].done.add(e.title);log.push(actors[i].name+' · '+e.title+' 완료');current=null;render();
 }
 for(const name of ['who','at','phase','place'])get(name).addEventListener('change',()=>{if(!current)render()});
 render();
 return (op,id)=>{
   const i=+get('who').value;
   if(op==='restart'){game.forEach(p=>Object.values(p).forEach(s=>s.clear()));log.length=0;render()}
   if(op==='supply'){if(get('token').value)game[i].tokens.add(+get('token').value);render()}
   if(op==='trial'){
    const e=eps[id],{scripts,rules}=compile(K,{...snap,episode:e});
    current={queue:[...scripts[i]],i,e,rules};advance();
   }
   if(op==='trialpick'){
     const {step,e,i:reader,rules,queue}=current,item=step[2][id],r=rules.find(r=>r.links.includes(item));
     const c=books.find(b=>b.title===e.title)?.catalog.find(c=>c.key===r.key&&c.text===r.text);
     game[reader].choices.add(JSON.stringify([e.title,r.text]));
     if(c){
      game[reader].choices.add(c.id);
      const ef=c.effect;
      if(ef)game.forEach((p,k)=>{if(ef.to===k+1||ef.to===0&&k!==reader||ef.to===-1&&k===reader)p.tokens.add(ef.token)});
     }
     log.push(actors[reader].name+' · '+r.label);queue.unshift(...item[1]);advance();
   }
 };
}

// The administration views never write to a player's story while previewing.
const kst=t=>new Date(+new Date(t)+32400000).toISOString().slice(0,16);
const tokOptions=tokens=>tokens.map(t=>`<option value="${t.id}">${esc(t.body)}</option>`).join('');
const action=(k,label,id='',primary=false)=>`<button type="button" class="ch-btn ${primary?'ink':''}" data-op="${k}" data-id="${id}">${esc(label)}</button>`;
const select=(key,list)=>`<select name="${key}">${list.map((x,i)=>`<option value="${i}">${esc(x)}</option>`).join('')}</select>`;
const statusOf=p=>!p?'대상 아님':p.done?'완료':p.start?'읽는 중 · '+p.count+'회 선택':p.ready?'미열람':'잠김';
function inspect(K,snap){
 const eps=snap.backup.eps;
 return eps.map((e,i)=>{
   const errors=[],warn=[],seen=new Set([i]);let at=e;
   while(at.after){
     const j=eps.findIndex(v=>v.title===at.after);
     if(j<0){warn.push('선행 원고를 찾을 수 없습니다. 배포본을 확인하세요.');break}
     if(seen.has(j)){errors.push('순환 연결');break}
     seen.add(j);at=eps[j];
   }
   if(eps.filter(v=>v.title.trim()===e.title.trim()).length>1)errors.push('원고 제목 중복');
   if(e.need&&!e.after)errors.push('선택 조건에 선행 편이 없습니다.');
   if(e.day&&releaseDay(e.day)&&Date.parse(releaseDay(e.day)+':00+09:00')<Date.now())warn.push('원고의 공개 시각이 지났습니다.');
   if(e.time==='낮')errors.push('시간대를 다시 지정하세요.');
   if(e.day&&!releaseDay(e.day))warn.push('공개 날짜 직접 지정 필요');
   if(e.who==='모두'&&e.text.includes('만 보기]'))warn.push('개별 장면이 있습니다. 네 시점을 확인하세요.');
   let rules=[];
   try{rules=compile(K,{...snap,episode:e}).rules;
    for(const r of rules)if(r.links.some(item=>!item[1].length))warn.push(r.label+' · 빈 갈래');
   }catch(err){errors.push(err.message)}
   return {errors,warn,rules};
 });
}
// 두 배포본의 대사를 사람마다 펼쳐 놓고 빠진 줄과 새 줄만 보여줘요
function compare(K,a,b){
 const flat=(steps,out=[])=>{for(const s of steps||[]){if(s[0]==='say')out.push(s[1]+': '+s[3]);else if(s[0]==='note')out.push(s[1]);else if(s[0]==='title')out.push('['+[s[1],s[2]].filter(Boolean).join(' / ')+']');else if(s[0]==='pick'||s[0]==='roll')for(const o of s[2]){out.push((s[0]==='roll'?s[1]+' 판정 ':'고를 말: ')+o[0]);flat(o[1],out)}}return out};
 const gone=new Map(),fresh=new Map(),put=(m,k,n)=>m.set(k,[...(m.get(k)||[]),n]);
 b.actors.slice(0,4).forEach((p,i)=>{const x=flat(a.scripts[i]),y=flat(b.scripts[i]),m=K.sync.pairs(x,y),hit=new Set(m);x.forEach((l,j)=>m[j]<0&&put(gone,l,p.name));y.forEach((l,j)=>hit.has(j)||put(fresh,l,p.name))});
 const show=(m,c,t)=>[...m].map(([l,n])=>`<div class="${c}">${t} ${esc(l)}${n.length<4?` <small>${esc(n.join(', '))}</small>`:''}</div>`).join('');
 return `<article>${show(gone,'ch-minus','빠짐')+show(fresh,'ch-plus','새로')||'대사와 갈래가 같아요. 조건이나 단서 설정만 달라요.'}</article>`;
}
async function studio(snap,tab=0,notice=''){
 try{
 const K=await api.engine(),data=await rpc('manage'),extra=await plus?.load(),{books,tokens,slots:people,calendar}=data;
 settings=calendar;let simulation;const tabs=['진행 현황','배포 관리','사명','단서','연결 지도','테스트실','일정','백업'];
 const eps=snap.backup.eps,who=people.map(p=>p.name);
 const m=box('이야기 운영실',`<div class="ch-tabs" role="navigation">${plus.GROUPS.map(([g,l])=>`<div><b>${g}</b>${l.map(i=>action('tab',tabs[i]||plus.TABS[i],i,i===tab)).join('')}</div>`).join('')}</div><section class="ch-board"></section>`);
 m.classList.add('ch-wide');const board=m.querySelector('section'),field=k=>m.querySelector('[name="'+k+'"]'),val=k=>field(k).value;
 const ok=t=>m.querySelector('[role=status]').textContent=t;
 ok(notice);
 const reload=msg=>studio(snap,tab,msg);
 const none='<p>아직 배포된 이야기가 없습니다.</p>';
 const bookName=id=>books.find(b=>b.id===id)?.title||'';
 const tokenName=id=>tokens.find(t=>t.id===id)?.body||'';
 if(tab===0)board.innerHTML=`<h3>${calendar.paused?'진행 중지 중':'캠페인 진행 현황'} · ${people.length}/4명</h3>
 <small>수첩 서버의 마지막 응답 시각입니다. 사명 내용과 선택 결과는 이 화면에 표시하지 않습니다.</small>${plus.delay(books,people)}
 <div class="ch-grid">${people.map(p=>`<article><b>${esc(p.name)}</b><small>${p.last?stamp(p.last):'방문 기록 없음'} · 사명 ${p.opened?'열람':'미열람'}</small></article>`).join('')}</div>
 ${books.map(b=>`<article><b>${esc(b.title)} · ${b.pages.filter(p=>p.done).length}/${b.pages.length} 완료</b>
 <small>${b.held?'배포 중지':stamp(b.release_at)} · ${esc([bookName(b.prior),b.need?'선택 조건':'',b.required?'단서 필요':'',b.place,b.phase].filter(Boolean).join(' / ')||'별도 조건 없음')}</small>
 ${b.pages.map(p=>`<div class="ch-row">${esc(who[p.seat-1])}　${statusOf(p)}${!p.ready&&plus.why(b.id,p.seat)?' · '+esc(plus.why(b.id,p.seat)):''} ${!p.ready?action('unlock','수동 해금',b.id+'-'+p.seat):''}</div>`).join('')}</article>`).join('')||none}
 ${action('tab','현황 새로고침',0)}`;
 if(tab===1)board.innerHTML=`<p>'원고 열기'로 고친 뒤 '배정 · 배포'를 누르면 새 버전이 나가요. 이미 읽기 시작한 사람은 원래 버전으로 계속 읽어요.</p>${books.map(b=>`<article><b>${esc(b.title)} · v${b.rev} · ${b.held?'중지됨':Date.parse(b.release_at)>Date.now()?'예약':'공개 중'}</b>
 <small>한국 시간 · 예약 변경 시 미시작 학생의 해금 조건을 다시 확인합니다.</small>
 <input aria-label="공개 시각" type="datetime-local" name="date${b.id}" value="${kst(b.release_at)}">
 <div class="ch-tools">${action('schedule','시간 변경',b.id)}${action('hold',b.held?'배포 재개':Date.parse(b.release_at)>Date.now()?'예약 취소':'긴급 중지',b.id)}
 ${action('edit','원고 열기',b.id)}</div>
 ${(b.versions||[]).slice(1).map(v=>`<div class="ch-tools"><span>v${v}</span>${action('diff','지금과 비교',b.id+'-'+v)}${action('revert','v'+v+'로 되돌리기',b.id+'-'+v)}</div>`).join('')}<div data-diff="${b.id}"></div>
 ${extra?`<fieldset><legend>오탈자 바로 고치기</legend><small>이미 읽기 시작한 사람에게도 바로 반영돼요. 대사와 지문의 글자만 바뀌고 선택과 판정은 그대로예요.</small><input name="wf${b.id}" maxlength="80" aria-label="찾을 말" placeholder="찾을 말"><input name="wt${b.id}" maxlength="80" aria-label="바꿀 말" placeholder="바꿀 말">${action('reword','모두 바꾸기',b.id)}</fieldset>`:''}</article>`).join('')||none}`;
 if(tab===2)board.innerHTML=people.length?`<p>선택한 학생의 비밀 사명이 표시됩니다. 함께 플레이한다면 열람에 주의하세요.</p>${select('seat',who)}${action('goals','사명 열람')}<div class="ch-goals"></div>`:'<p>먼저 배정 · 배포에서 네 명을 배정하세요.</p>';
 if(tab===3)board.innerHTML=`<label>새 단서 문구<input name="body" maxlength="500"></label>${action('token','등록','',true)}
 <p>회수해도 이미 열린 장면은 유지됩니다. 지급과 회수는 해당 학생의 수첩에 반영됩니다.</p>
 ${tokens.map(t=>`<article><b>${esc(t.body)}</b><small>해금에 사용 · ${esc(books.filter(b=>b.required===t.id).map(b=>b.title).join(', ')||'없음')}</small>
 <div class="ch-tools">${who.map((w,i)=>action('gift',w+(t.owners.includes(i+1)?' 회수':' 지급'),t.id+'-'+(i+1))).join('')}</div>${extra?action('share',plus.shared(t.id)?'친구에게 건넬 수 있음 · 막기':'건넬 수 없음 · 풀기',t.id):''}</article>`).join('')}`;
 if(tab===4||tab===5){
  const reports=inspect(K,snap);
  if(tab===4)board.innerHTML=`<h3>원고 연결과 자동 검수</h3><small>제목을 누르면 원고로 이동합니다. 빨간 항목은 배포 전에 수정하세요.</small>
  ${eps.map((e,i)=>{
   const r=reports[i],b=books.find(v=>v.title===e.title),parent=eps.findIndex(v=>v.title===e.after);
   return `<article class="${r.errors.length?'ch-bad':''}">
    ${e.after?(parent>=0?action('jump',e.after,parent):esc(e.after))+' → ':''}${action('jump',e.title,i,true)}
    <small>${b?b.held?'배포 중지':Date.parse(b.release_at)>Date.now()?'예약':'배포됨':'초안'} · ${esc(e.who)} · ${esc(e.need||'')} ${b?.required?' · 단서 '+esc(tokenName(b.required)):''}</small>
    ${r.rules.map(x=>`<div>↳ ${esc(x.label)} ${eps.map((v,j)=>v.after===e.title&&v.need===x.text?action('jump',v.title,j):'').join('')}${books.filter(v=>v.prior===b?.id&&b?.catalog.some(c=>c.id===v.need&&c.key===x.key)).map(v=>' → '+esc(v.title)).join('')}</div>`).join('')}
    ${r.errors.concat(r.warn).map(v=>`<div>⚠ ${esc(v)}</div>`).join('')}</article>`;
  }).join('')}`;
  if(tab===5)board.innerHTML=`<h3>가상 플레이</h3><p>실제 수첩과 분리됩니다. 현재 원고의 대사와 선택, 판정 분기를 반복 확인하세요.</p>
   <label>원고${select('ep',eps.map(e=>e.title))}</label><label>시점${select('who',snap.players.map(p=>p.name))}</label><label>판정${select('roll',['기본 50%','성공 고정','실패 고정'])}</label>
   ${action('preview','처음부터 테스트','',true)}
   <h3>배포본 해금 모의 검사</h3><small>날짜·장소·시간대와 가상 보유 조건을 조합합니다. 진행 기록은 변경되지 않습니다.</small>
   ${select('book',books.map(b=>b.title))}<input type="datetime-local" name="at" value="${kst(Date.now()+60000)}">
   ${select('place',['학교 지도','내 방','다이애건 앨리','호그스미드','수업 뒤'])}${select('phase',['아침','저녁','밤'])}
   <label><input type="checkbox" name="prior"> 선행 이야기 완료</label><label><input type="checkbox" name="need"> 해당 선택 완료</label>
   <label>가상 단서<select name="token"><option value="">없음</option>${tokOptions(tokens)}</select></label>${books.length?action('check','조건 검사'):''}
   <h3>네 명의 분기 연습</h3><small>상단 시점과 날짜·장소를 바꿔 각 원고를 진행하세요. 배포본이 있으면 연결된 단서와 예약 시각도 반영합니다. 탭을 떠나면 초기화됩니다.</small><article class="ch-lab"></article>`;
  if(tab===5){field('ep').value=snap.current;simulation=sandbox(K,snap,books,calendar,m)}
 }
 if(tab===6)board.innerHTML=`<label>캠페인 시작일<input type="date" name="start" value="${calendar.day_one}"></label>
 <label>주차 예약 기본 공개 시각 (한국 시간, 0~23시)<input name="hour" type="number" min="0" max="23" value="${calendar.rollover}"></label>
 <label><input name="paused" type="checkbox" ${calendar.paused?'checked':''}> 진행 일시정지</label>
 <small>완료한 이야기는 다시 볼 수 있습니다. 기존 예약은 배포 관리에서 별도로 변경하세요. 학교생활의 하루 초기화 시각은 유지됩니다.</small>${action('calendar','일정 저장','',true)}`;
 if(tab===7)board.innerHTML=`<h3>원고 보관함 · ${eps.length}편</h3><p>원고와 등장인물, 말투, 초안 조건을 저장합니다. 플레이 기록과 운영 DB 설정은 포함하지 않습니다. 비밀 원고가 담긴 파일은 본인만 보관하세요.</p>
 ${action('json','JSON 백업','',true)}${action('md','Markdown 내보내기')}
 <label>JSON에서 복원<input type="file" accept=".json" name="upload"></label>${action('import','새 초안으로 가져오기')}
 <p>이 기기에서 자동 저장한 이전 원고도 사본으로 복구할 수 있습니다.</p>${action('previous','이전 원고 복구')}
 <h3>지운 이야기</h3>${snap.trash().map((e,i)=>`<div class="ch-row"><span>${esc(e.title)} · ${stamp(e.gone)}</span>${action('untrash','되살리기',i)}</div>`).join('')||'<p>이 기기에서 지운 이야기가 없어요.</p>'}`;
 if(tab>7)board.innerHTML=plus.tab(tab,{books,tokens,who});

 let goals=[];
 async function showGoals(){
   m.dataset.private='yes';const seat=+val('seat')+1;
   goals=await rpc('goals',{seat});
   field('seat').disabled=true;
   const states=['미공개','진행 중','성공','실패','변경'];
   m.querySelector('.ch-goals').innerHTML=goals.concat([{stage:'미공개',body:''}]).map((g,i)=>`<article>
   <label>${g.id?'사명 '+(i+1):'새 사명'}<textarea name="g${i}" rows="3" maxlength="2000">${esc(g.body)}</textarea></label>
   <select name="s${i}">${states.map(t=>`<option ${t===g.stage?'selected':''}>${t}</option>`).join('')}</select>
   ${action('goal',g.id?'수정 저장':'추가',i)}</article>`).join('');
 }
 m.onclick=async e=>{
  const b=e.target.closest('[data-op]');if(!b||b.disabled)return;b.disabled=true;
  try{
   const op=b.dataset.op,[id,n]=b.dataset.id.split('-').map(Number),book=books.find(q=>q.id===id);
   if(['trial','trialpick','supply','restart'].includes(op))return simulation(op,id);
   if(op==='tab')return await studio(snap,id);
   if(op==='untrash'){snap.untrash(id);dismiss();return}
   if(op==='diff'){m.querySelector(`[data-diff="${id}"]`).innerHTML=compare(K,await rpc('version',{book:id,rev:n}),await rpc('version',{book:id,rev:book.rev}));return}
   const said=await plus.act(op,id,{m,books,tokens,people,val,field,ok});if(said)return refresh(),await reload(said);if(said===null)return;
   if(op==='edit'||op==='jump'){
    const i=op==='jump'?id:eps.findIndex(x=>x.title.trim()===book.title);
    if(i<0)throw Error('초안을 찾을 수 없습니다. 백업 파일에서 원고를 복원하세요.');
    dismiss();snap.jump(i);return;
   }
   if(op==='goals')return await showGoals();
   if(op==='goal'){
    const body=val('g'+id).trim();if(!body)throw Error('사명을 작성하세요.');
    if(!confirm('이 학생의 사명을 저장할까요?'))return;
    await rpc('goal',{...goals[id],seat:+val('seat')+1,body,stage:val('s'+id)});await showGoals();return ok('사명을 저장했습니다.');
   }
   if(op==='preview'){
    const ep=eps[+val('ep')],viewer=snap.players[+val('who')].name;
    if(ep.who!=='모두'&&ep.who!==viewer)throw Error('이 인물에게 공개되지 않는 원고입니다.');
    const r=K.parse(ep.text,snap.cast.map(a=>a.name),viewer);
    if(r.errs.length||!r.steps.length)throw Error(r.errs[0]?.[1]||'표시할 장면이 없습니다.');
    const forceRoll=[0,1,100][+val('roll')];dismiss();
    K.open({steps:r.steps,cast:snap.cast,forceRoll,backLabel:'테스트 종료',endNote:'가상 플레이 · 기록되지 않습니다.'});return;
   }
   if(op==='check'){
    const q=books[+val('book')],why=[];
    if(!q.pages.some(p=>p.seat===+val('who')+1))why.push('대상 아님');
    if(q.held||calendar.paused)why.push('중지');
    if(!val('at')||Date.parse(val('at')+':00+09:00')<Date.parse(q.release_at))why.push('공개 전');
    for(const k of ['place','phase'])if(q[k]&&q[k]!==field(k).selectedOptions[0].text)why.push(q[k]);
    if(q.prior&&!field('prior').checked)why.push('선행 편');
    if(q.need&&!field('need').checked)why.push('선택 결과');
    if(q.required&&+val('token')!==q.required)why.push('단서');
    return ok(why.length?'잠김 · '+why.join(' / '):'열림 · 조건 충족');
   }
   if(['json','md'].includes(op)){
    const s=op==='json'?JSON.stringify(snap.backup,null,2):eps.map(x=>'## '+x.title+'\n\n'+[x.who,x.day,x.time,x.where,x.after,x.need].filter(Boolean).join(' · ')+'\n\n~~~text\n'+x.text+'\n~~~').join('\n\n');
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/plain;charset=utf-8'}));a.download='원고-'+kst(Date.now()).slice(0,10)+'.'+op;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);return;
   }
   if(op==='import'||op==='previous'){
    const file=field('upload').files[0];if(op==='import'&&(!file||file.size>10000000))throw Error('10MB 이하 JSON 파일을 선택하세요.');
    const raw=op==='previous'?localStorage.getItem('owl-desk-1-previous'):await file.text();if(!raw)throw Error('이전 원고가 없습니다.');
    snap.restore(JSON.parse(raw));dismiss();return;
   }
   let args={book:id};
   if(op==='calendar'){
    if(!val('start')||!val('hour')||!field('hour').checkValidity())throw Error('시작일과 시각을 확인하세요.');
    args={start:val('start'),hour:+val('hour'),paused:field('paused').checked};
   }else if(op==='token'){
    if(!val('body').trim())throw Error('문구를 입력하세요.');args={body:val('body')};
   }else if(op==='gift'){
    args={token:id,seat:n,remove:tokens.find(t=>t.id===id).owners.includes(n)};
   }else if(op==='hold')args.held=!book.held;
   else if(op==='unlock')args.seat=n;
   else if(op==='schedule'){
    if(!val('date'+id))throw Error('공개 시간을 지정하세요.');args.release=new Date(val('date'+id)+':00+09:00').toISOString();
   }else if(op==='revert'){
    const old=await rpc('version',{book:id,rev:n});
    if(!confirm('v'+n+'으로 되돌립니다. 읽기 시작한 사람의 기록과 현재 공개 일시는 유지합니다.'))return;
    await rpc('publish',{...old,replace:id,rev:book.rev,release:book.release_at});return await reload('이전 버전을 복원했습니다.');
   }else return;
   if(op!=='token'&&!confirm(b.textContent+' 작업을 적용할까요?'))return;
   await rpc(op,args);await reload('반영했습니다.');refresh();
  }catch(err){ok(err.message)}finally{b.disabled=false}
 };
 }catch(err){failed(err)}
}

let settings={day_one:"2026-12-23",rollover:4};
function releaseDay(raw){
 const v=String(raw||"").trim().replace(/부터$/,'').trim();
 if(!v)return '';
 if(/^\d{4}-\d\d-\d\d$/.test(v))return v+'T'+String(settings.rollover).padStart(2,'0')+':00';
 const m=/^(\d+)주(?:차)?\s*([월화수목금토일])(?:요일)?$/.exec(v);
 if(!m||+m[1]<1||+m[1]>1000)return '';
 const date=new Date(settings.day_one+'T00:00:00Z');
 date.setUTCDate(date.getUTCDate()+(+m[1]-1)*7+('월화수목금토일'.indexOf(m[2])-((date.getUTCDay()+6)%7)+7)%7);
 return date.toISOString().slice(0,10)+'T'+String(settings.rollover).padStart(2,'0')+':00';
}
async function release(snapshot){
 try{
 const K=await api.engine(),manage=await rpc('manage');slots=manage.slots;settings=manage.calendar;
 if(!slots.length)return assignment(snapshot);
 if(slots.some((s,i)=>snapshot.players[i]?.name!==s.name))throw Error('배정 정보가 바뀌었습니다. 작업실을 다시 열어 주세요.');
 const {episode:e,cast}=snapshot,{rules,scripts}=compile(K,snapshot),when=releaseDay(e.day);
 const report=inspect(K,snapshot)[snapshot.current];
 if(report.errors.length)throw Error(report.errors.join(' / '));
 const prior=manage.books.find(b=>b.title===e.after),old=manage.books.find(b=>b.title===e.title.trim());
 if(e.after&&!prior)throw Error('선행 편을 먼저 배포하세요. 운영실 연결 지도에서 확인할 수 있습니다.');
 const prev=old?await rpc('version',{book:old.id,rev:old.rev}):null;
 const options=prior?.catalog||[], tokens=manage.tokens;
 const selected=options.filter(o=>o.text===e.need||o.id===old?.need);
 const seenIds=new Set();
 for(const r of rules){
   const same=(old?.catalog||[]).filter(c=>c.text===r.text&&c.seats.join()===r.seats.join());
   const match=same.find(c=>c.key===r.key)||(same.length===1?same[0]:null);
   r.id=match&&!seenIds.has(match.id)?match.id:crypto.getRandomValues(new Uint32Array(4)).join('-');seenIds.add(r.id);
   r.before=prev?.catalog?.find(c=>c.id===r.id);
 }
 const tests=[...new Set(rules.filter(r=>r.roll).map(r=>r.line))];
 const m=box(old?'배포본 수정':'이야기 배포',`<h3>${esc(e.title)}</h3>
 <p>${esc(e.who)} · ${esc(e.time)} · ${esc(e.where)}<br>선행 편　${esc(e.after||'없음')}</p>
 <article>검수 완료 · 대상 ${scripts.filter(Boolean).length}명 · 결과 ${rules.length}개
 ${report.warn.map(x=>'<p>⚠ '+esc(x)+'</p>').join('')}
 ${old?'<p>v'+old.rev+' → v'+(old.rev+1)+' · 이미 시작한 사람은 이전 원고로 진행합니다. 수정 전 단서와 판정 설정을 확인하세요.</p>':''}</article>
 <label>공개 시작 · 한국 시간<input type="datetime-local" name="date" value="${old?kst(old.release_at):when}"></label>
 <small>비우면 지금 공개합니다. 장소와 시간 조건은 한 번 충족하면 유지됩니다.</small>
 <label>선행 편 선택·판정<select name="need"><option value="">완료만 필요</option>
 ${options.map(o=>`<option value="${esc(o.id)}" ${selected.length===1&&selected[0]===o?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label>
 ${e.need&&selected.length!==1?'<p>초안 조건 ‘'+esc(e.need)+'’을 확인하고 결과를 다시 선택하세요.</p>':''}
 <label>필요한 단서<select name="clue"><option value="">없음</option>${tokOptions(tokens)}</select></label>
 <small>단서는 운영실에서 등록하고 지급할 수 있습니다.</small>
 ${tests.length?'<h3>판정 설정</h3><small>기본 성공률에 저장된 능력치의 절반을 더합니다. 최종 범위는 1~99%입니다.</small>':''}
 ${tests.map(line=>`<article><b>${esc(rules.find(r=>r.line===line).roll)} · ${line+1}행</b>
 <label>기본 성공률 (%)<input type="number" min="1" max="99" name="rate${line}" value="50"></label>
 <label>반영 능력${select('stat'+line,['없음','자질','용기','야망','지혜','인내'])}</label></article>`).join('')}
 <h3>행동별 단서 전달</h3><small>문구 또는 등록 단서를 선택하세요. 비워 두면 보내지 않습니다. 완전 은닉은 보낸 사람의 수첩에도 남지 않습니다.</small>
 ${rules.map(r=>`<fieldset><legend>${esc(r.label)}</legend>
 <select aria-label="보낼 대상" name="dest"><option value="-1">행동한 본인</option><option value="0">다른 세 명</option>${slots.map((s,j)=>`<option value="${j+1}">${esc(s.name)}</option>`).join('')}</select>
 <input name="body" maxlength="500" aria-label="새 단서" placeholder="새 단서 입력 시 자동 등록">
 <select name="token" aria-label="등록 단서"><option value="">등록 단서 선택</option>${tokOptions(tokens)}</select>
 <select name="mode" aria-label="결과 공개"><option value="hidden">완전 은닉</option><option value="secret">확정 전 비밀</option><option value="hint">영향 여부만 예고</option><option value="public">대상과 문구 공개</option></select>
 <label><input name="anon" type="checkbox" checked> 받는 사람에게 발신자 숨기기</label></fieldset>`).join('')}
 <label><input name="confirm" type="checkbox"> 원고·대상·전달 조건과 공개 시각을 확인했습니다.</label>
 ${button('publish',old?'수정 확정':'배포 확정','ink')}`);
 const field=(name,root=m)=>root.querySelector('[name="'+name+'"]');
 field('clue').value=old?.required||'';
 const sets=[...m.querySelectorAll('fieldset')];
 sets.forEach((f,j)=>{
   const c=rules[j].before;
   if(c?.effect){const ef=c.effect;field('dest',f).value=ef.to;field('token',f).value=ef.token;field('mode',f).value=ef.mode;field('anon',f).checked=ef.anon}
   if(c?.rate){field('rate'+rules[j].line).value=c.rate.base;field('stat'+rules[j].line).value=c.rate.stat+1}
 });
 m.publish=async()=>{
   const raw=field('date').value,need=field('need').value,release=raw?new Date(raw+':00+09:00').toISOString():null;
   if(!field('confirm').checked)throw Error('배포 전 확인란을 체크해 주세요.');
   if(e.day&&!when&&!raw)throw Error('공개 시작 시각을 지정하세요.');
   if(e.need&&!need)throw Error('초안에 지정한 결과를 선택하거나 작업실에서 조건을 지우세요.');
   if(need&&scripts.some((s,i)=>s&&!options.find(o=>o.id===need)?.seats.includes(i+1)))throw Error('해당 결과를 선택할 수 없는 학생이 있습니다.');
   if(prior&&scripts.some((s,i)=>s&&!prior.pages.some(p=>p.seat===i+1)))throw Error('선행 편을 읽지 못하는 학생이 있습니다.');
   const required=+field('clue').value;
   if(required){
    const token=tokens.find(t=>t.id===required);
    const missing=scripts.flatMap((script,i)=>{
     if(!script||token.owners.includes(i+1))return [];
     const path=manage.books.some(b=>b.id!==old?.id&&!b.held&&b.catalog.some(c=>c.effect?.token===required&&c.seats.some(seat=>c.effect.to===i+1||c.effect.to===0&&seat!==i+1||c.effect.to===-1&&seat===i+1)));
     return path?[]:[slots[i].name];
    });
    if(missing.length&&!confirm(missing.join(', ')+'에게 단서 획득 경로가 없습니다. 운영실에서 직접 지급할 예정인가요?'))return;
   }
   if(raw&&Date.parse(release)<Date.now()-60000&&!confirm('지난 시각입니다. 지금부터 공개할까요?'))return;
   const catalog=[];
   for(const [j,f] of sets.entries()){
     const r=rules[j],{id,text,label,key,seats,line}=r;
     const v=k=>field(k,f).value;
     const body=v('body').trim(),token=body?await rpc('token',{body}):+v('token');
     const effect=token?{body:body||tokens.find(t=>t.id===token).body,token,to:+v('dest'),mode:v('mode'),anon:field('anon',f).checked}:null;
     const rate=r.roll?{base:+field('rate'+line).value,stat:+field('stat'+line).value-1}:null;
     if(rate&&(!Number.isInteger(rate.base)||rate.base<1||rate.base>99))throw Error('성공률은 1부터 99까지 정수로 입력하세요.');
     r.links.forEach(item=>{item[2]=effect;item[3]=id});
     r.heads.forEach(h=>{if(rate)h[3]=rate});
     catalog.push({id,text,label,key,seats,effect,rate});
   }
   const actors=cast.map(p=>Object.fromEntries(['name','house','hair','skin','wear','pink',...Object.keys(K.looks)].map(k=>[k,p[k]])));
   await rpc('publish',{title:e.title,actors,scripts,release,catalog,replace:old?.id,rev:old?.rev,
     phase:e.time==='아무 때나'?'':e.time,place:e.where==='아무 화면에서나'?'':e.where,after:e.after,need,required:+field('clue').value||null});
   refresh();box('배포 완료','<p>조건을 충족한 학생의 수첩에 이야기가 열립니다.</p>');
 };
 }catch(e){failed(e)}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest?.('[data-ch]');if(!b||b.disabled)return;
 e.stopPropagation();b.disabled=true;
 const m=modal;
 try{
 switch(b.dataset.ch){
 case 'bind':await m.bind();break;
 case 'publish':await m.publish();break;
 case 'dismiss':dismiss();break;
 case 'mission':{const t=await rpc('mission');box('나의 사명',`<div class="ch-letter">${esc(t)}</div><small>나만 볼 수 있는 기록입니다.</small>`).dataset.private='yes';refresh();break}
 case 'notes':await notes();break;
 case 'save':await rpc('memo',{text:m.querySelector('textarea').value});await plus?.savePeople(m);m.querySelector('[role=status]').textContent='저장했어요.';break;
 default:if(plus?.DO[b.dataset.ch])await plus.DO[b.dataset.ch](+b.dataset.n,m);break;
 case 'reload':await refresh();break;
 case 'read':await read(+b.dataset.n);break;
 }
 }catch(err){failed(err)}finally{b.disabled=false}
},true);
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  if(modal?.dataset.private)modal.classList.add('ch-hide');
  if(document.querySelector('.story .ch-exit'))window.StoryKit?.close();
 }else{if(modal?.classList.contains('ch-hide')){const m=modal;const cover=document.createElement('div');cover.className='ch-cover';cover.append('비밀 기록을 가렸어요. ');const btn=document.createElement('button');btn.type='button';btn.className='ch-btn';btn.textContent='다시 열기';btn.onclick=()=>{cover.remove();m.classList.remove('ch-hide')};cover.append(btn);m.querySelector('.ch-cover')?.remove();m.append(cover);btn.focus()}last='';visit()}
});
window.Chronicle={init(x){api=x;plus=window.ChroniclePlus?.({rpc,esc,stamp,button,action,box,kst,api,refresh,say:t=>{const e=modal?.querySelector('[role=status]');if(e)e.textContent=t}})||null;setInterval(()=>{if(!document.hidden&&api.session().uid&&api.session().active)refresh()},30000)},view:()=>`<section class="ch-root">${inner()}</section>`,paint,visit,reset,dismiss,roles,actors,studio,release};
})();
