/* Four readers. Only publish compiled, viewer-specific paths. Drafts stay in Story Desk. */
(()=>{
'use strict';
let api,user,slots=[],state=null,last='',error='',modal=null,serial=0;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=t=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const button=(id,t,style='',n='')=>`<button type="button" class="ch-btn ${style}" data-ch="${id}" data-n="${n}">${esc(t)}</button>`;
const missing='이야기 보관함을 준비 중이에요.';
async function rpc(op,arg={}){
 const {db,uid}=api.session();
 if(!uid||!db)throw Error('로그인한 뒤 이용해 주세요.');
 const r=await db.rpc('chronicle_play',{op,arg});
 if(api.session().uid!==uid)throw Error('계정이 변경됐어요.');
 if(r.error)throw Error(r.error.code==='PGRST202'?missing:r.error.code==='23505'?'이미 등록한 제목 또는 학생입니다.':r.error.code==='P0001'?r.error.message:'저장 상태를 확인할 수 없어요. 다시 열어 주세요.');
 return r.data;
}
const status=()=>({place:api.session().place,phase:api.session().phase,classDone:api.session().classDone});
async function refresh(){
 const gen=++serial;
 try{const next=await rpc('list',status());if(gen!==serial)return;state=next;error=''}
 catch(e){if(gen!==serial)return;error=e.message}
 paint();
}
function dismiss(){if(!modal)return false;modal.close();modal.remove();modal=null;return true}
function reset(){serial++;dismiss();slots=[];state=null;last='';error='';user=null}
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
 if(badge)badge.textContent=open.length||state?.unread||state?.opened===false?' •':'';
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
 return `<div class="ch-tools">${button('mission',state.opened?'내 사명 보기':'사명 봉인 풀기','seal')}${button('notes','단서와 메모'+(state.unread?' · 새 기록 '+state.unread:''))}${reload}</div>
 <h3>지금 읽을 이야기</h3>${rows(false)||'<p>새 장면이 열리면 이곳에 나타납니다.</p>'}
 <h3>지난 이야기</h3>${rows(true)||'<p>끝까지 읽은 이야기와 당시 선택이 남습니다.</p>'}`;
}
function box(title,html){
 dismiss();let m=modal=document.createElement('dialog');m.className='ch-modal';
 m.setAttribute('aria-label',title);
 m.innerHTML=`<div class="ch-row"><h2>${esc(title)}</h2>${button('dismiss','닫기')}</div>${html}<p role="status"></p>`;
 m.oncancel=e=>{e.preventDefault();dismiss()};m.onkeydown=e=>e.stopPropagation();
 document.body.append(m);m.showModal();return m;
}
function failed(e){
 if(!api.session().active)return;
 const m=modal||box('이야기 수첩','');m.querySelector('[role=status]').textContent=e.message;
}
async function notes(){
 const v=await rpc('notes');
 const m=box('단서와 메모',`<h3>나만의 메모</h3><textarea maxlength="4000" aria-label="나만의 메모" rows="5">${esc(v.memo)}</textarea>
 ${button('save','메모 저장','ink')}<h3>주고받은 단서</h3>${v.clues.map(c=>`<article><small>${esc(c.from===c.to?'내가 발견한 단서':c.from+' → '+c.to)} · ${stamp(c.time)}</small><p>${esc(c.body)}</p></article>`).join('')||'아직 단서가 없어요.'}`);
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
  scope:ef=>`${ef.to===0?'다른 세 명':ef.to===-1?'내 수첩':data.actors[ef.to-1].name}에 기록 · ${ef.body}`,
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
 const convert=steps=>steps.flatMap(s=>{
   const [kind,a,b,c]=s;
   if(kind==='only')return [['secret',true],...convert(a),['secret',false]];
   if(!['pick','roll'].includes(kind))return [s];
   const choices=kind==='pick'?a:[['성공',b],['실패',c]];
   const items=choices.map(([text,branch],j)=>{
     const key=s.line+'-'+j;
     if(!rules.has(key))rules.set(key,{label:(s.line+1)+'행 · '+(kind==='roll'?a+' 판정 ':'')+text,links:[]});
     const item=[text,convert(branch)];rules.get(key).links.push(item);return item;
   });
   return [[kind,kind==='pick'?'':a,items]];
 });
 const scripts=slots.map(({name})=>{
   if(e.who!=='모두'&&name!==e.who)return null;
   const r=K.parse(e.text,names,name);
   if(r.errs.length)throw Error((r.errs[0][0]+1)+'행 · '+r.errs[0][1]);
   if(!r.steps.length)throw Error(name+'에게 보여줄 내용이 없습니다.');
   return convert(r.steps);
 });
 if(!scripts.some(Boolean))throw Error('이야기의 공개 대상을 확인하세요.');
 return {rules:[...rules.values()],scripts};
}
function releaseDay(raw){
 const v=raw.trim().replace(/부터$/,'').trim();
 if(!v)return '';
 if(/^\d{4}-\d\d-\d\d$/.test(v))return v+'T04:00';
 const m=/^(\d+)주(?:차)?\s*([월화수목금토일])(?:요일)?$/.exec(v);
 if(!m)return '';
 const date=new Date(api.session().start+'T00:00:00Z');
 date.setUTCDate(date.getUTCDate()+(+m[1]-1)*7+('월화수목금토일'.indexOf(m[2])-((date.getUTCDay()+6)%7)+7)%7);
 return date.toISOString().slice(0,10)+'T04:00';
}
async function release(snapshot){
 try{
 const K=await api.engine(),manage=await rpc('manage');slots=manage.slots;
 if(!slots.length)return assignment(snapshot);
 if(slots.some((s,i)=>snapshot.players[i]?.name!==s.name))throw Error('배정 정보가 바뀌었습니다. 작업실을 다시 열어 주세요.');
 const {episode:e,cast}=snapshot,{rules,scripts}=compile(K,snapshot),when=releaseDay(e.day);
 const m=box('이야기 배포',`<h3>${esc(e.title)}</h3>
 <p>${esc(e.who)} · ${esc(e.time)} · ${esc(e.where)}<br>선행 편　${esc(e.after||'없음')}　${esc(e.need)}</p>
 <label>공개 시작 · 한국 시간 (원래 조건　${esc(e.day||'즉시')})<input type="datetime-local" name="date" value="${when}"></label>
 <small>비우면 지금부터 열립니다. 장소·시간 조건은 한 번 충족하면 유지됩니다. 수업 뒤는 오늘 한 번 이상 수강한 경우입니다.</small>
 <label>필요한 단서 문구 (선택)<input name="clue" maxlength="500" placeholder="이전에 받은 단서와 정확히 일치할 때만 열려요"></label>
 <h3>행동별 단서 전달</h3><p>선택하거나 판정을 마치면 지정한 수첩에 아래 문구만 기록합니다. 비워 두면 보내지 않습니다.</p>
 ${rules.map(r=>`<fieldset><legend>${esc(r.label)}</legend><select aria-label="보낼 대상"><option value="-1">행동한 본인</option><option value="0">다른 세 명</option>${slots.map((s,j)=>`<option value="${j+1}">${esc(s.name)}</option>`).join('')}</select><input maxlength="500" aria-label="전달 문구" placeholder="전달할 단서 문구"></fieldset>`).join('')}
 <label><input type="checkbox"> 현재 원고와 조건을 확인했습니다. 배포 후에는 초안을 고쳐도 이 버전이 유지됩니다.</label>
 ${button('publish','배포 확정','ink')}`);
 m.publish=async()=>{
   if(e.time==="낮")throw Error("열리는 조건의 낮을 아침·저녁·밤 또는 아무 때나로 변경해 주세요.");
   const raw=m.querySelector('[name=date]').value;
   if(!m.querySelector('[type=checkbox]').checked)throw Error('배포 전 확인란을 체크해 주세요.');
   if(e.day&&!when&&!raw)throw Error('날짜를 확인할 수 없어요. 공개 시작 시각을 지정하세요.');
   if(manage.titles.includes(e.title.trim()))throw Error('이미 배포한 제목입니다.');
   m.querySelectorAll('fieldset').forEach((f,j)=>{
    const body=f.querySelector('input').value.trim(),to=Number(f.querySelector('select').value);
    rules[j].links.forEach(item=>{item.length=2;if(body)item.push({body,to})});
   });
   // Only public visual attributes go into the frozen cast.
   const actors=cast.map(p=>Object.fromEntries(['name','house','hair','skin','wear','pink',...Object.keys(K.looks)].map(k=>[k,p[k]])));
   await rpc('publish',{title:e.title,actors,scripts,release:raw?new Date(raw+':00+09:00').toISOString():null,
     phase:e.time==='아무 때나'?'':e.time,place:e.where==='아무 화면에서나'?'':e.where,after:e.after,need:String(e.need||'').trim(),clue:m.querySelector('[name=clue]').value.trim()});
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
 case 'save':await rpc('memo',{text:m.querySelector('textarea').value});m.querySelector('[role=status]').textContent='저장했어요.';break;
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
window.Chronicle={init(x){api=x;setInterval(()=>{if(!document.hidden&&api.session().uid&&api.session().active)refresh()},30000)},view:()=>`<section class="ch-root">${inner()}</section>`,paint,visit,reset,dismiss,roles,actors,release};
})();
