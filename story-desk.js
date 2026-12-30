/* 이야기 작업실. 운영자가 대본을 표에 쓰고 그 자리에서 재생해 봐요. 표의 한 줄이 대본 글의 한 줄이에요. 관리자실에서 열어요.
   쓴 내용은 이 브라우저에 먼저 저장하고, 운영자끼리 쓰는 서버 보관함과 맞춰요(story-sync.js). */
(()=>{
const K=window.StoryKit;if(!K?.open||!K.sync)return;const KEY='owl-desk-1';
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const VOICE=[['tone','말투','예: 장난스럽고 말끝을 늘여요'],['call','남을 부르는 말','예: 친구는 이름으로, 교수님은 별명으로'],['habit','자주 하는 말','예: 심장 떨어지는 줄!'],['never','절대 안 하는 말','예: 미안하다는 말을 먼저 못 해요']];
const WHERE=['아무 화면에서나','학교 지도','내 방','다이애건 앨리','호그스미드','수업 뒤'],TIME=['아무 때나','아침','저녁','밤'];
const DV=[{tone:'생각을 짧게 툭 말해요',habit:'여기 맞지?'},{tone:'들떠 있고 말끝을 늘여요',call:'이름 뒤에 물결을 붙여 불러요',habit:'심장 떨어지는 줄!',never:'조용히 하자는 말'},{tone:'한두 마디로 끝내요',habit:'…난 아닌데',never:'긴 설명'},{tone:'본 것부터 또박또박 말해요',habit:'~라는 뜻이야',never:'그냥 느낌이 그래'}];
let mode='alone',pushT=0,pollT=0,lastKey=0,ime=false,editors=[];
let D,box,R=[],cur=0,players=[],past=[],future=[],typed=-1,typedAt=0;
const cast=()=>[...players,...D.npc],names=()=>cast().map(p=>p.name),ep=()=>D.eps[D.cur]||D.eps[0],voice=n=>D.voice[n]??={};
let savedCopy=0;
const keep=()=>{try{if(Date.now()-savedCopy>300000){savedCopy=Date.now();try{const old=JSON.parse(localStorage.getItem(KEY));if(old?.eps?.length)localStorage.setItem(KEY+'-previous',JSON.stringify({format:'owl-1',eps:old.eps,npc:old.npc||[],voice:old.voice||{}}))}catch{}}
 localStorage.setItem(KEY,JSON.stringify(D));return true}catch(e){return false}};
const save=()=>{const ok=keep();if(mode!=='on')say(ok?'이 브라우저에 저장했어요':'저장 공간이 부족해서 저장하지 못했어요');clearTimeout(pushT);pushT=setTimeout(sync,1200)};
let said=0;const say=t=>{const e=box?.querySelector('.d-saved');if(!e)return;e.textContent=t;clearTimeout(said);said=setTimeout(()=>{e.textContent=''},2200)};
function load(){players=K.cast();if(!D||mode!=='on')try{D=JSON.parse(localStorage.getItem(KEY))}catch(e){}
 if(!D?.eps?.length)D=seed();D.npc??=[];D.voice??={};D.meta??={};D.eps.forEach((e,i)=>e.ord??=i)}
function seed(){const n=players.map(p=>p.name);return {cur:0,npc:[],voice:Object.fromEntries(n.map((x,i)=>[x,{...DV[i]}])),eps:[
  {title:'도서관의 밤',who:'모두',day:'1주 월요일',time:'밤',where:WHERE[0],after:'',need:'',text:K.sample(n)},
  {title:'주인 없는 열쇠',who:n[0],day:'1주 목요일부터',time:'밤',where:'내 방',after:'도서관의 밤',need:'몰래 주머니에 넣는다',text:`# 며칠 뒤 / 다시 도서관\n* ${n[0]} 등장 가운데\n> 주머니 속 열쇠가 조금 따뜻해졌어요.\n${n[0]}: 너, 어디 열쇠야?\n* ${n[0]} 이동 창가\n* 쉼 0.6\n* ${n[1]} 등장 왼쪽\n* ${n[0]} 표시 !\n${n[1]}(의심): 야, 너 요즘 왜 혼자 다녀~?\n[선택]\n- 열쇠를 보여준다\n  ${n[0]}: 사실… 그날 주웠어.\n  ${n[1]}(놀람): 뭐야! 왜 이제 말해!\n- 말을 돌린다\n  ${n[0]}(미소): 과제가 밀려서.\n  * ${n[1]} 표시 …\n[선택 끝]`}]}}
const opt=(l,v)=>l.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const F=(label,html)=>`<label class="d-f"><span>${label}</span>${html}</label>`;
/* ───────── 대본 글 ↔ 표의 줄 ───────── */
function read(line){const t=line.trim();let m;if(t.startsWith('//'))return {k:'memo',t:t.slice(2).trim()};if(t[0]==='#')return {k:'title',t:t.slice(1).trim()};if(t[0]==='>')return {k:'note',t:t.slice(1).trim()};
 if(t==='[모두 보기]')return {k:'onlyend'};if(t==='[선택]')return {k:'pick'};if(t==='[선택 끝]')return {k:'pickend'};if(t==='[판정 끝]')return {k:'rollend'};if(m=/^\[(.+)만 보기\]$/.exec(t))return {k:'only',who:m[1].trim()};if(m=/^\[판정\s+(.+)\]$/.exec(t))return {k:'roll',t:m[1]};
 if(t[0]==='-')return {k:'opt',t:t.slice(1).trim()};if(t[0]==='*')return {k:'act',t:t.slice(1).trim()};
 const n=[...names()].sort((a,b)=>b.length-a.length).find(n=>t.startsWith(n)&&/^\s*[(:：]/.test(t.slice(n.length)));if(n&&(m=/^\s*(?:\(([^)]*)\))?\s*[:：]\s*(.*)$/.exec(t.slice(n.length))))return {k:'say',who:n,x:K.FACE[m[1]]?m[1]:'기본',t:m[2]};
 return {k:'note',t,raw:true}}
const write=r=>r.raw&&r.t?r.t:({memo:'// '+r.t,title:'# '+r.t,note:'> '+r.t,onlyend:'[모두 보기]',pick:'[선택]',pickend:'[선택 끝]',rollend:'[판정 끝]',only:`[${r.who}만 보기]`,roll:`[판정 ${r.t||'관찰'}]`,opt:'- '+r.t,act:'* '+r.t,say:`${r.who}${r.x&&r.x!=='기본'?`(${r.x})`:''}: ${r.t}`})[r.k];
const text=()=>R.map(write).join('\n'),FIX=['only','onlyend','pick','pickend','roll','rollend','opt'],txt=r=>r.t!=null&&!['roll','act'].includes(r.k);
// 묶음(혼자만 보기, 선택지, 판정)의 끝 줄
function endOf(i){const k=R[i].k;if(k==='opt'){let d=0,j=i+1;for(;j<R.length;j++){const q=R[j].k;if(q==='pick'||q==='roll')d++;else if(q==='pickend'||q==='rollend'){if(!d)break;d--}else if(q==='opt'&&!d)break}return j-1}
 if(!['only','pick','roll'].includes(k))return i;let d=0;for(let j=i;j<R.length;j++){if(R[j].k===k)d++;else if(R[j].k===k+'end'&&!--d)return j}return i}
const mark=()=>{const t=text();if(past.at(-1)?.[0]!==t)past.push([t,cur]);if(past.length>80)past.shift();future=[];typed=-1};
// 줄을 옮기거나 잠깐 쉬었다 쓰면 되돌리기 단계를 새로 나눠요
const typing=()=>{if(typed!==cur||Date.now()-typedAt>1000){mark();typed=cur}typedAt=Date.now()};
function store(){ep().text=text();save();list()}
function back(from,to,none){const p=from.pop();if(!p)return say(none);to.push([text(),cur]);R=p[0].split('\n').map(read);cur=Math.max(0,Math.min(p[1],R.length-1));typed=-1;store();draw(true)}
const undo=()=>{while(past.length&&past.at(-1)[0]===text())past.pop();back(past,future,'되돌릴 게 없어요')},redo=()=>back(future,past,'다시 할 게 없어요');
/* ───────── 표 그리기 ───────── */
const WHO=r=>`<select data-kind aria-label="말하는 사람이나 줄 종류"><optgroup label="말하는 사람">${names().map(n=>`<option value="say:${esc(n)}" ${r.k==='say'&&r.who===n?'selected':''}>${esc(n)}</option>`).join('')}</optgroup><optgroup label="줄 종류">${[['note','지문'],['act','연출'],['memo','주의사항'],['title','장면 제목']].map(([k,l])=>`<option value="${k}" ${r.k===k?'selected':''}>${l}</option>`).join('')}</optgroup><optgroup label="묶음 넣기"><option value="roll">판정</option><option value="pick">선택지</option><option value="only">혼자만 보기</option></optgroup></select>`;
const DO=()=>[...Object.keys(K.SPOT).slice(0,5).map(s=>'등장 '+s),...Object.keys(K.SPOT).map(s=>'이동 '+s),'퇴장',...['앞','뒤','왼쪽','오른쪽'].map(x=>'보기 '+x),...K.MARKS.map(m=>'표시 '+m)];
function act(t){const same=t.startsWith('같이 ');if(same)t=t.slice(3).trim();let w=/^효과\s/.test(t)?'효과':/^쉼/.test(t)?'쉼':/^모두\s/.test(t)?'모두':[...names()].sort((a,b)=>b.length-a.length).find(n=>t.startsWith(n+' '))||'';return {same,w,d:t.slice(w.length).trim()}}
const PH={say:'대사',note:'장면 설명',memo:'브금 변경처럼 우리끼리 볼 메모',title:'어느 밤 / 도서관',opt:'고를 말'},TAG={pick:'선택지',only:'혼자만 보기',roll:'판정'};
const away=t=>t.includes('/')&&!/도서관|^\s*$/.test(t.split('/').pop());
function rows(){let out='',inn=[];const viewer=box.querySelector('[data-view]').value,bad={};K.parse(text(),names(),viewer).errs.forEach(([n,t])=>bad[n]??=t);
 for(let i=0;i<R.length;i++){const r=R[i],end=/end$/.test(r.k);if(end){const k=inn.lastIndexOf(r.k.slice(0,-3));if(k>=0)inn.splice(k,1)}
  const at=`data-i="${i}" data-in="${[...new Set(inn)].join(' ')}" style="--g:${inn.length-(r.k==='opt')}"`,err=bad[i]&&!(r.k==='opt'&&!r.t)?`<p class="r-bad">${esc(bad[i])}</p>`:'',rail=inn.map((k,q)=>`<i class="rail ${k}" style="--n:${q}"></i>`).join('');
  // 연출은 고르지 않았을 때 한 줄로 접어서 대사와 지문이 잘 보이게 해요
  if(r.k==='act'){let j=i;while(R[j+1]?.k==='act')j++;if(cur<i||cur>j){let e='';for(let q=i;q<=j;q++)if(bad[q])e+=`<p class="r-bad">${esc(bad[q])}</p>`;out+=`<div class="r r-act r-sum" ${at}><div class="r-l"><span>연출</span></div><div class="r-c">${rail}<button type="button" data-open="${i}">${esc(R.slice(i,j+1).map(q=>q.t.replace(/^같이 /,'')).join('  ·  '))}</button></div>${e}</div>`;i=j;continue}
   const a=act(r.t),L=a.w==='효과'?Object.keys(K.FX):a.w==='쉼'?['0.5','1','2','3']:a.w==='모두'?DO().filter(x=>!/^(등장|이동)/.test(x)):DO();if(!L.includes(a.d))L.unshift(a.d);out+=`<div class="r r-act ${i===cur?'on':''}" ${at}><div class="r-l">${WHO(r)}</div><div class="r-c">${rail}<select data-aw aria-label="누가">${opt([...names(),'모두','효과','쉼'],a.w)}</select><select data-ad aria-label="무엇을">${L.map(x=>`<option value="${esc(x)}" ${x===a.d?'selected':''}>${esc(x)}${a.w==='쉼'?'초':''}</option>`).join('')}</select>${/^(등장|이동|퇴장)/.test(a.d)&&R[i-1]?.k==='act'?`<label><input type="checkbox" data-as ${a.same?'checked':''}>윗줄과 동시에</label>`:''}</div>${err}</div>`;continue}
  const lab=FIX.includes(r.k)?`<span>${end?'':r.k==='opt'?(inn.at(-1)==='roll'?r.t+'하면':'↳ 고르면'):TAG[r.k]}</span>`:WHO(r);let c;
  if(end)c=r.k==='onlyend'?'여기부터 다시 모두 봐요':r.k==='pickend'?'선택지가 끝나고 이어져요':'판정이 끝나고 이어져요';
  else if(r.k==='only')c=`<select data-only aria-label="누가 봐요">${opt(players.map(p=>p.name),r.who)}</select>만 볼 수 있어요`;
  else if(r.k==='roll')c=`<span class="d-pill">✷<input data-roll maxlength="10" aria-label="판정 이름" value="${esc(r.t)}">판정 ✷</span>`;
  else if(r.k==='pick')c='아래 말 중에 하나를 골라요 <button type="button" data-addopt>선택지 추가</button>';
  else if(r.k==='opt'&&inn.at(-1)==='roll')c=R[i+1]?.k==='opt'||R[i+1]?.k==='rollend'?'<button type="button" class="r-in" data-in-add>이어질 내용 적기</button>':`<span class="r-case">판정에 ${esc(r.t)}한 사람이 보는 내용</span>`;
  else c=`<textarea rows="1" spellcheck="false" placeholder="${PH[r.k]}" aria-label="${PH[r.k]}">${esc(r.t)}</textarea>${r.k==='say'?`<select class="r-x" data-x ${r.x&&r.x!=='기본'?'data-set':''} aria-label="표정">${opt(Object.keys(K.FACE),r.x)}</select>`:''}`;
  out+=`<div class="r r-${end?'end':r.k} ${i===cur?'on':''}" ${at}><div class="r-l">${lab}</div><div class="r-c">${rail}${c}${r.k==='title'?`<span class="r-where" ${away(r.t)?'':'hidden'}>배경은 아직 도서관만 나와요</span>`:''}${r.k==='title'&&i&&!inn.length?`<button type="button" class="r-cut" data-split="${i}">여기서 나누기</button>`:''}</div>${err}</div>`;if(['only','pick','roll'].includes(r.k))inn.push(r.k)}

 return out+`<p class="d-tip"><b>Enter</b> 다음 줄 <b>이름: 대사</b> 말하는 사람 바꾸기 <b>${/Mac/.test(navigator.platform)?'Option':'Alt'}+숫자</b> ${names().slice(0,4).map((n,i)=>`${i+1} ${esc(n)}`).join(', ')}, 0 지문</p>`}
const fit=t=>{t.style.height='0';t.style.height=Math.max(46,t.scrollHeight)+'px'},rowEl=i=>box.querySelector(`.r[data-i="${i}"]`);
let busy=false;
function draw(focus,caret,caret2=caret){const s=box.querySelector('.d-sheet'),y=s.scrollTop;busy=true;s.innerHTML=rows();s.querySelectorAll('textarea').forEach(fit);s.scrollTop=y;if(focus){const e=rowEl(cur),f=e?.querySelector('textarea')||e?.querySelector('.r-c :is(select,input,button)')||e?.querySelector('select');f?.focus({preventScroll:true});if(f?.matches('textarea')){const n=caret??f.value.length;f.setSelectionRange(n,caret2??n)}e?.scrollIntoView({block:'nearest'})}busy=false;side()}
// 연출 줄이 접히고 펼쳐져도 누른 줄은 마우스 밑에 그대로 있어요
function still(i,fn){const sh=box.querySelector('.d-sheet'),y=rowEl(i)?.offsetTop;fn();const z=rowEl(i)?.offsetTop;if(y!=null&&z!=null)sh.scrollTop+=z-y}
let press=false,late=false;
function pick(i){if(i===cur)return;const a=R[cur]?.k==='act',b=R[i]?.k==='act';cur=i;if((a||b)&&!press)return still(i,()=>draw(true));late=a||b;box.querySelectorAll('.r.on').forEach(e=>e.classList.remove('on'));rowEl(i)?.classList.add('on');side()}
function settle(){press=false;if(!late)return;late=false;const f=rowEl(cur)?.querySelector('textarea'),on=f&&document.activeElement===f,a=on?f.selectionStart:undefined,b=on?f.selectionEnd:undefined;still(cur,()=>draw(on,a,b))}
/* ───────── 옆 칸: 미리보기, 말투, 조건 ───────── */
let vn='',view='';
function conditionOptions(e){
 const parent=D.eps.find(x=>x.title===e.after);
 const labels=new Set();
 function walk(steps){for(const s of steps){
  if(s[0]==='pick')for(const [name,branch] of s[1]){labels.add(name);walk(branch)}
  if(s[0]==='roll'){labels.add('성공');labels.add('실패');walk(s[2]);walk(s[3])}
  if(s[0]==='only')walk(s[1]);
 }}
 if(parent)for(const p of players)walk(K.parse(parent.text,names(),p.name).steps);
 if(e.need)labels.add(e.need);
 return '<option value="">완료만 필요</option>'+opt([...labels],e.need)
}
function side(force){const q=box.querySelector('.d-side'),r=R[cur],n=r?.k==='say'?r.who:'';if(!box.classList.contains('side'))return;
 if(view==='line'){const p=cast().find(x=>x.name===n),h=p?`<h3>게임에서 보일 모습</h3><div class="d-now"><div class="d-face">${K.face(p,r.x)}</div><div><strong>${esc(n)}</strong><p>${esc(r.t||'…')}</p></div></div>`:'';if(p)vn=n;if(!force&&q.contains(document.activeElement)&&q.querySelector('.d-now')&&p){q.querySelector('.d-now').outerHTML=h.slice(h.indexOf('<div class="d-now">'));return}
  if(!names().includes(vn))vn=names()[0];const v=voice(vn);q.innerHTML=h+`<h3>${esc(vn)}의 말투</h3>${VOICE.map(([k,l,g])=>F(l,`<input data-v="${k}" maxlength="80" placeholder="${g}" value="${esc(v[k])}">`)).join('')}${D.npc.some(p=>p.name===vn)?'<div class="d-row"><button type="button" data-d="restyle">모습 바꾸기</button><button type="button" data-d="npcDel">이 인물 빼기</button></div><br>':''}<h3>나오는 사람</h3><ul class="d-who">${cast().map(p=>`<li><button type="button" data-voice="${esc(p.name)}" aria-pressed="${p.name===vn}">${K.face(p,'기본')}${esc(p.name)}</button></li>`).join('')}</ul><button type="button" data-d="npc">인물 추가</button>`}
 else if(force||!q.contains(document.activeElement)){const e=ep();q.innerHTML='<h3>이야기가 열리는 조건</h3>'+F('이야기 제목',`<input data-e="title" maxlength="30" value="${esc(e.title)}">`)+F('누가 봐요',`<select data-e="who">${opt(['모두',...players.map(p=>p.name)],e.who)}</select>`)+F('언제부터',`<input data-e="day" maxlength="20" placeholder="1주 월요일" value="${esc(e.day)}">`)+F('시간대',`<select data-e="time">${opt(e.time==="낮"?[...TIME,"낮"]:TIME,e.time)}</select>`)+F('어디서 만나요',`<select data-e="where">${opt(WHERE,e.where)}</select>`)+F('먼저 볼 이야기',`<select data-e="after"><option value="">없음</option>${opt(D.eps.filter(x=>x!==e).map(x=>x.title),e.after)}</select>`)+F('선택 조건 초안 · 배포 시 목록에서 확정',`<select data-e="need">${conditionOptions(e)}</select>`)+'<div class="d-row"><button type="button" data-d="copy">대본 복사</button><button type="button" data-d="del">이 이야기 지우기</button></div>'}}
function show(v){view=view===v&&box.classList.contains('side')?'':v;box.classList.toggle('side',!!view);box.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.side===view));side(true)}
// 책 목차처럼 이야기를 늘어놓고, 펼친 이야기는 그 안의 장면까지 보여줘요
const list=()=>{const q=box.querySelector('.d-toc');q.innerHTML='<h2>목차</h2><ol>'+D.eps.map((e,i)=>{const on=i===D.cur,sc=on?S.lines(e.text).map((l,j)=>[l,j]).filter(([l])=>l[0]==='#'):[],when=[e.day,e.time==='아무 때나'?'':e.time].filter(Boolean).join(' ');
  return `<li class="${on?'on':''}"><button type="button" class="t-go" data-ep="${i}" ${on?'aria-current="true"':''}><span class="t-n">${i+1}</span><span class="t-t">${esc(e.title||'제목 없음')}</span><i></i><span class="t-w">${e.who==='모두'?'모두':esc(e.who)+'만'}</span>${when?`<small>${esc(when)}</small>`:''}</button>${on?`${sc.length>1?`<ul>${sc.map(([l,j])=>`<li><button type="button" data-ep="${i}" data-row="${j}">${esc(l.slice(1).trim()||'제목 없는 장면')}</button></li>`).join('')}</ul>`:''}${D.eps.length>1?`<div class="t-mv"><button type="button" data-shift="-1" ${i?'':'disabled'}>앞으로</button><button type="button" data-shift="1" ${i<D.eps.length-1?'':'disabled'}>뒤로</button></div>`:''}`:''}</li>`}).join('')+'</ol><button type="button" class="t-new" data-d="add">새 이야기 쓰기</button>';box.querySelector('.d-title').textContent=`${D.cur+1}. ${ep().title||'제목 없음'}`};
const small=()=>innerWidth<=900,toc=on=>{box.classList.toggle('toc',on);box.querySelector('[data-d=toc]').setAttribute('aria-pressed',on);if(on&&small()&&view)show(view)};
function go(i,row){if(ask)return;store();if(i!==D.cur||row==null){D.cur=i;keep();full()}if(small())toc(false);if(row!=null){cur=Math.min(row,R.length-1);draw(true);rowEl(cur)?.scrollIntoView({block:'start'})}else box.querySelector('.d-sheet').focus({preventScroll:true})}
function shift(d){const a=ep(),b=D.eps[D.cur+d];if(!b)return;D.eps.forEach((e,i)=>e.ord=i);[a.ord,b.ord]=[b.ord,a.ord];D.eps.sort((x,y)=>x.ord-y.ord);D.cur=D.eps.indexOf(a);save();list();(box.querySelector(`[data-shift="${d}"]:not(:disabled)`)||box.querySelector('[data-shift]:not(:disabled)'))?.focus()}
// 긴 대본을 장면 제목에서 잘라 다음 이야기로 옮겨요
function split(i){const name=R[i].t.split('/').pop().trim().slice(0,30)||'새 이야기';dialog('여기서 이야기를 나눌까요?',`<p>'${esc(name)}'부터 아래 내용이 목차의 다음 이야기로 옮겨져요.</p>`,'나누기',()=>{const a=ep(),rest=R.splice(i).map(write).join('\n');store();D.eps.forEach((e,k)=>e.ord=k>D.cur?k+1:k);D.eps.splice(D.cur+1,0,{...a,id:newId(),ord:D.cur+1,title:name,after:a.title,need:'',text:rest});D.cur++;save();full()})}
function full(){list();const v=box.querySelector('[data-view]'),old=v.value;v.innerHTML=players.map(p=>`<option value="${esc(p.name)}">${esc(p.name)} 화면</option>`).join('');if(ep().who!=='모두')v.value=ep().who;else if(old)v.value=old;R=ep().text.split('\n').filter(l=>l.trim()).map(read);if(!R.length)R=[{k:'note',t:''}];past=[];future=[];cur=Math.max(0,R.findIndex(r=>r.k==='say'));vn='';draw(false);box.querySelector('.d-sheet').scrollTop=0;side(true)}
/* ───────── 다른 운영자와 함께 쓰기 ───────── */
const S=K.sync,newId=()=>'ep-'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),FIELD=['title','who','day','time','where','after','need','ord'];
const docOf=e=>({...Object.fromEntries(FIELD.map(k=>[k,e[k]??''])),text:S.lines(e.text).join('\n')}),used=n=>D.eps.some(e=>S.lines(e.text).some(l=>l.startsWith(n)||l.startsWith('* '+n)));
const who=id=>id===K.me()?'나':K.nameOf(id)||'다른 운영자';
const by=id=>{if(id===K.me())return '내가';const n=who(id),c=n.charCodeAt(n.length-1);return n+(c>=0xac00&&c<=0xd7a3&&(c-0xac00)%28?'이':'가')};
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-new Date(t))/6e4));return m<1?'조금 전':m<60?m+'분 전':m<1440?Math.floor(m/60)+'시간 전':Math.floor(m/1440)+'일 전'};
let fresh=null;
const host={meta:()=>D.meta,idle:()=>!ime&&!ask&&Date.now()-lastKey>900,
 flush(){if(box&&R.length)ep().text=text()},
 docs(){const o={people:{npc:Object.fromEntries(D.npc.map(({name,...p})=>[name,p])),voice:S.copy(Object.fromEntries(Object.entries(D.voice).filter(([,v])=>Object.values(v).some(Boolean))))}};D.eps.forEach(e=>{if(e.id)o[e.id]=docOf(e)});return o},
 // 처음 맞출 때: 손대지 않은 견본이나 서버와 똑같은 대본은 겹쳐 올리지 않고, 나머지는 내 것도 올려요
 first(got,n){const me=ep(),loose=D.eps.filter(e=>!e.id);if(!loose.length)return;const key=e=>{const {ord,...d}=docOf(e);return JSON.stringify(d)},known=new Set([...got.filter(r=>r.data?.text!=null).map(r=>key(r.data)),...(n?seed().eps.map(key):[])]);let top=Math.max(-1,...got.map(r=>r.data?.ord??-1));
  D.eps=D.eps.filter(e=>e.id||!known.has(key(e)));loose.forEach(e=>{e.id=newId();if(n)e.ord=++top});D.cur=Math.max(0,D.eps.indexOf(me));fresh={all:!D.eps.includes(me)}},
 take(id,next,{base,theirs,mine,by:w}){fresh??={};fresh.by??=w;if(id==='people'){const old=D.npc;D.npc=Object.entries(next?.npc||{}).map(([name,p])=>({name,...p}));old.forEach(p=>{if(!D.npc.some(q=>q.name===p.name)&&used(p.name))D.npc.push(p)});D.voice=next?.voice||{};return}
  const now=ep(),i=D.eps.findIndex(e=>e.id===id);if(!next){if(now?.id===id){fresh.all=true;fresh.gone=now.title}D.eps.splice(i,1)}
  else if(i<0)D.eps.push({id,...next});else{if(now===D.eps[i]&&next.text!==mine.text){fresh.from=mine.text;future=[];past=past.map(([t,c])=>{const m=S.mergeText(base?.text,t,theirs.text);return [m,Math.min(c,S.lines(m).length-1)]})}Object.assign(D.eps[i],next)}
  D.eps.sort((a,b)=>a.ord-b.ord||(a.id<b.id?-1:1));D.cur=Math.max(0,D.eps.indexOf(now))},
 state(m){const was=mode;mode=m;if(m==='on'&&was!=='on'){ask?.matches('.d-setup')&&(ask.remove(),ask=null);who2()}badge()},
 show(){if(!fresh)return;if(!D.eps.length)D.eps=[{...seed().eps[0],id:newId(),ord:0}];keep();show2()},
 done(n){keep();if(n)say('함께 쓰는 보관함에 저장했어요')}};
const sync=S.link(host);
async function who2(){try{const r=await K.db().rpc('story_editors');if(!r.error)editors=r.data.map(x=>x.story_editors||x)}catch(e){}badge()}
// 상대가 고친 내용을 쓰던 자리를 지키면서 화면에 넣어요
function show2(){const f=fresh;fresh=null;if(!box)return;if(f.all){full();if(f.gone)say(`'${f.gone}'은 ${by(f.by)} 지웠어요`);return}
 list();const a=document.activeElement,on=box.querySelector('.d-sheet').contains(a),caret=on&&a.matches('textarea')?a.selectionStart:undefined;
 if(f.from!=null){const m=S.lines(f.from),t=S.lines(ep().text),p=S.pairs(m,t);let c=p[cur]??-1;if(c<0){let q=cur;while(q>=0&&p[q]<0)q--;c=q<0?0:p[q]+(cur-q)}R=t.map(read);cur=Math.max(0,Math.min(c,R.length-1));typed=-1;draw(on,caret);const old=new Set(p);t.forEach((_,i)=>old.has(i)||rowEl(i)?.classList.add('r-new'))}else{R=S.lines(text()).map(read);draw(on,caret)}
 if(f.by&&f.by!==K.me())say(`${who(f.by)}의 수정이 들어왔어요`)}
function badge(){const b=box?.querySelector('[data-d=share]');if(!b)return;b.dataset.mode=mode;b.textContent={on:editors.length>1?'함께 쓰는 중':'함께 쓰기 켜짐',off:'함께 쓰기 켜기',lost:'서버 연결 끊김',alone:'이 브라우저에만 저장'}[mode]}
/* ───────── 줄 바꾸기 ───────── */
function add(list,at=cur+1){mark();R.splice(at,0,...list);cur=at;store();draw(true)}
function after(){const r=R[cur];return r.k==='opt'||r.k==='only'?cur+1:r.k==='pick'||r.k==='roll'?endOf(cur)+1:cur+1}
const GROUP={roll:()=>[{k:'roll',t:'관찰'},{k:'opt',t:'성공'},{k:'note',t:''},{k:'opt',t:'실패'},{k:'note',t:''},{k:'rollend'}],pick:()=>[{k:'pick'},{k:'opt',t:''},{k:'note',t:''},{k:'opt',t:''},{k:'note',t:''},{k:'pickend'}],only:()=>[{k:'only',who:box.querySelector('[data-view]').value},{k:'note',t:''},{k:'onlyend'}]};
function setKind(v){const r=R[cur],empty=!r.t||r.k==='act';if(GROUP[v]){mark();const g=GROUP[v]();if(empty)R.splice(cur,1,...g);else R.splice(++cur,0,...g);cur+=g.findIndex(q=>q.k==='note'||q.k==='opt'&&v==='pick');store();return draw(true)}
 if(v==='act'){const a={k:'act',t:`${r.who||names()[0]} 등장 가운데`};return empty?(mark(),R[cur]=a,store(),draw(true)):add([a])}
 mark();const t=r.k==='act'?'':r.t;R[cur]=v.startsWith('say:')?{k:'say',who:v.slice(4),x:r.x||'기본',t}:{k:v,t};store();draw(true)}
function del(){const r=R[cur];if(/end$/.test(r.k))return say('묶음은 맨 윗줄에서 지울 수 있어요');if(r.k==='opt'&&R.slice(0,cur).reduceRight((d,q)=>typeof d==='string'?d:q.k==='pickend'||q.k==='rollend'?d+1:q.k==='pick'||q.k==='roll'?(d?d-1:q.k):d,0)==='roll')return say('성공과 실패 줄은 판정 줄에서 함께 지울 수 있어요');
 const e=endOf(cur),go=()=>{mark();R.splice(cur,e-cur+1);if(!R.length)R=[{k:'note',t:''}];cur=Math.max(0,cur-1);store();draw(true)};if(e-cur>2)dialog('이 묶음을 지울까요?',`<p>안에 있는 ${e-cur-(r.k==='opt'?0:1)}줄도 함께 지워져요. '되돌리기'로 살릴 수 있어요.</p>`,'지우기',go);else go()}
// 묶음의 끝 줄에서 첫 줄 찾기
function startOf(j){const k=R[j].k.slice(0,-3);let d=0;for(let i=j;i>=0;i--){if(R[i].k===k+'end')d++;else if(R[i].k===k&&!--d)return i}return j}
// 고른 줄이 들어 있는 가장 안쪽 묶음의 첫 줄(없으면 -1)
function inside(i){for(let j=i-1;j>=0;j--){if(/end$/.test(R[j].k))j=startOf(j);else if(['only','pick','roll'].includes(R[j].k))return j}return -1}
// 묶음은 통째로 옮기고, 바깥 줄은 옆 묶음을 건너뛰어요. 묶음 안의 줄은 끝에 닿으면 밖으로 나와요
function move(d){const k=R[cur].k;if(/end$/.test(k))return say('묶음은 맨 윗줄에서 옮길 수 있어요');if(k==='opt'&&R[inside(cur)]?.k==='roll')return say('성공과 실패 순서는 바꿀 수 없어요');const e=endOf(cur),n=e-cur+1;let to;
 if(k==='opt'){if(d>0){if(R[e+1]?.k!=='opt')return say('마지막 선택지예요');to=endOf(e+1)+1}else{to=cur-1;const top=inside(cur);while(to>top&&!(R[to].k==='opt'&&inside(to)===top))to--;if(to<=top)return say('첫 선택지예요')}}
 else if(d>0){if(e+1>=R.length)return;to=['only','pick','roll'].includes(R[e+1].k)?endOf(e+1)+1:e+2}
 else{if(!cur)return;const q=R[cur-1].k;to=/end$/.test(q)?startOf(cur-1):q==='opt'&&['pick','roll'].includes(R[cur-2]?.k)?cur-2:cur-1}
 mark();const b=R.splice(cur,n);cur=to>cur?to-n:to;R.splice(cur,0,...b);store();draw(true)}
// 엔터: 새 줄. 선택지 글 뒤에서는 이미 있는 빈칸으로, 묶음 안의 빈 줄에서는 묶음 밖으로 나가요
function enter(a,b){const r=R[cur],nx=R[cur+1];if(r.k==='opt'&&a===r.t.length&&nx&&txt(nx)&&!nx.t&&nx.k!=='opt'){cur++;return draw(true)}
 if(!r.t&&(r.k==='note'||r.k==='say')&&nx&&(nx.k==='opt'||/end$/.test(nx.k))&&!['opt','only'].includes(R[cur-1]?.k)){mark();R.splice(cur,1);if(nx.k==='opt'){if(R[inside(cur)]?.k==='roll'){cur++;if(!txt(R[cur])||R[cur].t||R[cur].k==='opt')R.splice(cur,0,{k:'note',t:''})}}else{cur++;if(!R[cur]||!txt(R[cur])||R[cur].t||R[cur].k==='opt')R.splice(cur,0,{...r,raw:false})}store();return draw(true)}
 mark();const rest=r.t.slice(b);r.t=r.t.slice(0,a);R.splice(++cur,0,r.k==='say'?{k:'say',who:r.who,x:'기본',t:rest}:{k:'note',t:rest});store();draw(true,0)}
// 연출 다음 줄은 방금 말하던 사람으로 이어요
function next(){const who=R.slice(0,cur).findLast(r=>r.k==='say')?.who;add([who?{k:'say',who,x:'기본',t:''}:{k:'note',t:''}],cur+1)}
/* ───────── 시트에서 붙여넣기. 칸은 탭으로 나뉘어 와요 ───────── */
function cells(s){const out=[[]];let c='',q=false;s=s.replace(/\r/g,'');for(let i=0;i<s.length;i++){const x=s[i];if(q){if(x==='"'){if(s[i+1]==='"'){c+=x;i++}else q=false}else c+=x==='\n'?' ':x}else if(x==='"'&&!c&&/(^|[\t\n])$/.test(s.slice(0,i)))q=true;else if(x==='\t'){out.at(-1).push(c);c=''}else if(x==='\n'){out.at(-1).push(c);c='';out.push([])}else c+=x}out.at(-1).push(c);return out}
function paste(s){const got=[],fresh=[],who=n=>{n=n.replace(/[:：()\[\]]/g,'').trim().slice(0,12);if(!names().includes(n)){D.npc.push({name:n,...rand()});fresh.push(n)}return n};
 for(const row of cells(s)){const c=row.map(x=>x.trim()).filter(Boolean);if(!c.length)continue;let t=c.at(-1),lab=c.length>1?c.at(-2):'',m;const first=c[0];
  if(/^\/desc\b/.test(t)||/^\/desc\b/.test(lab)||/^(description|이미지 GM)$/i.test(first)){t=t.replace(/^\/desc\s*/,'');const b=[...t.matchAll(/\[([^\]]*)\]\([^\[]*/g)].map(x=>x[1].replace(/[✷✴─━\-–—_*]/g,' ').replace(/\s+/g,' ').trim()).filter(Boolean);
   if(b.length){const j=b.find(x=>/판정$/.test(x));if(j)got.push({k:'roll',t:j.replace(/\s*판정$/,'').slice(0,10)||'관찰'},{k:'opt',t:'성공'},{k:'opt',t:'실패'},{k:'rollend'});else if(b.some(x=>x!=='이미지'))got.push({k:'title',t:b.join(' / ')})}else if(t&&!/^\[이미지\]/.test(t))got.push({k:'note',t})}
  else if(/^(주의사항|메모)$/.test(first)&&c.length>1)got.push({k:'memo',t:t.replace(/^!\s*/,'')});
  else if(m=/^\/as\s+"([^"]+)"\s*(.*)$/.exec(t))got.push({k:'say',who:who(m[1]),x:'기본',t:m[2]});
  else if(m=/^#\s*(.*)$/.exec(t))got.push({k:'title',t:m[1]});
  else if(lab)got.push({k:'say',who:who(lab),x:'기본',t});
  else got.push(read(t))}
 if(!got.length)return;mark();const empty=R[cur].k!=='act'&&txt(R[cur])&&!R[cur].t&&R[cur].k!=='opt',at=empty?cur:after();R.splice(at,empty?1:0,...got);cur=at;store();draw(true);say(`${got.length}줄을 붙여넣었어요.${fresh.length?` 새 인물: ${fresh.join(', ')}`:''}`)}
function play(from){const view=box.querySelector('[data-view]');if(from)for(let j=from;j>=0;j=inside(j))if(R[j].k==='only')view.value=R[j].who;const viewer=view.value,e=ep(),{steps,errs}=K.parse(text(),names(),viewer);if(!steps.length)return say('먼저 대본을 한 줄 적어 주세요');
 if(e.who!=='모두'&&e.who!==viewer)return say(`이 이야기는 ${e.who}만 봐요. 화면을 ${e.who}로 바꿔 주세요`);
 K.open({steps,cast:cast(),from,backLabel:'대본으로 돌아가기',endNote:`${viewer} 화면으로 봤어요.${errs.length?` 못 읽은 ${errs.length}줄은 건너뛰었어요.`:''}`})}
const NM=()=>{let i=1;while(names().includes('새 인물'+i))i++;return '새 인물'+i},rn=n=>Math.floor(Math.random()*n);
const rand=()=>({house:K.house()[rn(4)][0],hair:rn(K.hair.length),skin:rn(4),...Object.fromEntries(Object.entries(K.looks).map(([k,v])=>[k,k==='eyeR'||k==='mark'?0:rn(v.length)]))});
let ask=null;
// 이름 묻기와 지우기 확인. 브라우저 기본 창은 쓰지 않아요
function dialog(title,html,ok,yes){const d=document.createElement('div');d.className='d-ask';d.innerHTML=`<form><b>${esc(title)}</b>${html}<p class="d-warn" role="alert"></p><div class="d-row"><button type="submit" class="d-go">${ok}</button><button type="button" class="d-b">취소</button></div></form>`;box.append(d);ask=d;const end=()=>{d.remove();ask=null};d.querySelector('[type=button]').onclick=end;d.querySelector('form').onsubmit=e=>{e.preventDefault();e.stopPropagation();const w=yes(d.querySelector('input')?.value.trim());if(w)d.querySelector('.d-warn').textContent=w;else end()};(d.querySelector('input')||d.querySelector('[type=button]')).focus()}
const link=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t}</a>`;
function backup(){return S.copy({format:'owl-1',eps:D.eps,npc:D.npc,voice:D.voice,players:players.map(x=>x.name)})}
function importCopy(x){
 if(x?.format!=='owl-1'||!Array.isArray(x.eps)||!x.eps.length||x.eps.length>500||!Array.isArray(x.npc)||!x.voice||typeof x.voice!=='object'||x.eps.some(e=>!e||typeof e.text!=='string'||typeof e.title!=='string'||FIELD.slice(0,-1).some(k=>e[k]!=null&&typeof e[k]!=='string'))||x.npc.some(n=>!n||typeof n.name!=='string'||n.name in Object.prototype))throw Error('원고 백업 파일을 확인해 주세요.');
 if(!confirm(x.eps.length+'편을 새 초안으로 추가합니다. 기존 원고와 배포 기록은 유지합니다. 같은 이름의 인물은 현재 설정을 사용합니다.'))return;
 const used=new Set(D.eps.map(e=>e.title)),titles=new Map();
 const rows=x.eps.map(e=>{let name=e.title,i=1;while(used.has(name))name=e.title.slice(0,21)+' 복원 '+i++;used.add(name);titles.set(e.title,name);return {...docOf(e),title:name,id:newId(),ord:used.size+Math.max(0,...D.eps.map(d=>d.ord))}});
 for(const r of rows)r.after=titles.get(r.after)||r.after;
 for(const n of x.npc)if(!names().includes(n.name))D.npc.push(n);
 D.voice={...x.voice,...D.voice};D.cur=D.eps.length;D.eps.push(...rows);save();full();say('복원본을 추가했어요.');
}
// 지운 이야기는 이 기기에 스무 편까지 남겨 둬요
const trash=()=>{try{return JSON.parse(localStorage.getItem(KEY+'-trash'))||[]}catch(e){return []}},toTrash=e=>{try{localStorage.setItem(KEY+'-trash',JSON.stringify([{...docOf(e),gone:new Date().toISOString()},...trash()].slice(0,20)))}catch(x){}};
function untrash(i){const list=trash(),e=list[i];if(!e)return;const {gone,ord,...d}=e;importCopy({format:'owl-1',eps:[d],npc:[],voice:{}});if(D.eps.some(x=>x.text===docOf(d).text)){list.splice(i,1);try{localStorage.setItem(KEY+'-trash',JSON.stringify(list))}catch(x){}}}
addEventListener('beforeunload',e=>{if(box&&mode==='lost')e.preventDefault()});
function deskInfo(){store();return {episode:S.copy(ep()),players:S.copy(players),cast:S.copy(cast()),backup:backup(),restore:importCopy,trash,untrash,jump:(i,l=0)=>go(i,l),current:D.cur}}
const ACT={
 studio(){window.Chronicle.studio(deskInfo())},
 release(){window.Chronicle.release(deskInfo())},
 toc(){toc(!box.classList.contains('toc'))},
 async share(){if(mode==='off'){let sql='';dialog('운영자끼리 함께 쓰기',`<p>서버에 대본 보관함을 한 번만 만들면 켜져요.</p><ol><li>아래 '설정 글 복사'를 눌러요.</li><li>${link(K.sqlUrl,'Supabase SQL Editor')}를 열어 붙여넣고 Run을 눌러요.</li><li>이 창으로 돌아오면 저절로 켜져요.</li></ol>`,'설정 글 복사',()=>{if(!sql)return '설정 글을 아직 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.';navigator.clipboard.writeText(sql).then(()=>w.textContent='복사했어요. SQL Editor에 붙여넣고 Run을 눌러 주세요.',()=>w.textContent='브라우저가 복사를 막았어요. 저장소의 schema-5-story.sql을 열어 복사해 주세요.');return ' '});ask.classList.add('d-setup');const w=ask.querySelector('.d-warn');try{const r=await fetch('schema-5-story.sql');if(r.ok)sql=await r.text()}catch(e){}return}
  if(mode==='alone')return say('로그인하면 다른 운영자와 함께 쓸 수 있어요');if(mode==='lost'){say('다시 연결하고 있어요');return sync()}
  await who2();if(!box)return;const m=D.meta[ep().id];dialog('함께 쓰는 운영자',`<p>${editors.map(i=>esc(who(i))).join(', ')||'나'}</p>${m?`<p>이 이야기는 ${esc(by(m.by))} ${ago(m.at)}에 마지막으로 고쳤어요.</p>`:''}${editors.length<2?`<p>아직 운영자가 한 명이에요. ${link(K.sqlUrl,'Supabase SQL Editor')}에서 이메일만 바꿔 아래 줄을 실행하면 추가돼요.</p><code>insert into public.admins (user_id) select id from auth.users where email = '친구이메일@example.com' on conflict do nothing;</code>`:''}`,'지금 맞추기',()=>{setTimeout(sync)})},
 add(){if(ep())store();if(small())toc(false);D.eps.push({id:newId(),ord:Math.max(-1,...D.eps.map(e=>e.ord))+1,title:'새 이야기 '+(D.eps.length+1),who:'모두',day:'',time:TIME[0],where:WHERE[0],after:'',need:'',text:`# 어느 날 / 도서관\n${names()[0]}: `});D.cur=D.eps.length-1;save();full();draw(true)},
 del(){dialog(`'${ep().title}'을 지울까요?`,'<p>지운 대본은 이 기기의 운영실 백업에서 되살릴 수 있어요.</p>','지우기',()=>{if(D.eps.length<2)return '마지막 이야기는 지울 수 없어요.';toTrash(ep());D.eps.splice(D.cur,1);D.cur=Math.max(0,D.cur-1);save();full()})},
 npc(){dialog('인물 추가',F('이름','<input maxlength="12" placeholder="예: 사서 선생님">'),'추가하기',n=>{if(!n)return '이름을 적어 주세요.';if(/[:：()\[\]]/.test(n))return '이름에 괄호나 콜론은 쓸 수 없어요.';if(names().includes(n)||['모두','효과','쉼'].includes(n))return '쓸 수 없거나 이미 있는 이름이에요.';D.npc.push({name:n,...rand()});vn=n;save();draw();side(true)})},
 restyle(){const i=D.npc.findIndex(p=>p.name===vn);D.npc[i]={name:vn,...rand()};save();side(true)},
 npcDel(){const n=vn;if(D.eps.some(e=>e.text.split('\n').some(l=>l.trim().startsWith(n))))return say(`${n}이(가) 대본에 나와서 뺄 수 없어요`);D.npc=D.npc.filter(p=>p.name!==n);delete D.voice[n];vn='';save();draw();side(true)},
 async copy(){const e=ep(),t=[`제목: ${e.title}`,`누가: ${e.who}`,`언제: ${e.day} ${e.time}`,`어디서: ${e.where}`,`먼저 볼 이야기: ${e.after||'없음'}${e.need?` (${e.need})`:''}`,'',e.text].join('\n');try{await navigator.clipboard.writeText(t);say('대본을 복사했어요')}catch(x){say('브라우저가 복사를 막았어요. 복사 권한을 허용해 주세요')}},
 row(){const r=R[cur],n=after();add([r.k==='say'?{k:'say',who:r.who,x:'기본',t:''}:{k:'note',t:''}],n)},rm:del,redo,up(){move(-1)},down(){move(1)},undo,
 play(){play(0)},here(){play(cur)},close(){K.desk()}};
function open(){if(K.desk||!K.admin()||!K.ready())return;load();const before=document.activeElement;box=document.createElement('div');box.className='desk';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','이야기 작업실');
 box.innerHTML=`<div class="d-head"><button type="button" data-d="toc" aria-pressed="false">목차</button><b class="d-title"></b><button type="button" data-d="studio">운영실</button><button class="release-story" type="button" data-d="release">배정 · 배포</button><button type="button" data-side="when" aria-pressed="false">열리는 조건</button><button type="button" data-side="line" aria-pressed="false">인물과 말투</button><button type="button" class="d-share" data-d="share"></button><span class="d-saved" role="status"></span><span class="d-gap"></span><button type="button" data-d="close">닫기</button></div>
 <div class="d-main"><div class="d-toc" role="navigation" aria-label="목차"></div><div class="d-sheet" tabindex="-1"></div><div class="d-side"></div></div>
 <div class="d-foot"><button type="button" data-d="row">줄 추가</button><button type="button" data-d="up" aria-label="윗줄로 옮기기">위로</button><button type="button" data-d="down" aria-label="아랫줄로 옮기기">아래로</button><button type="button" data-d="rm">줄 지우기</button><button type="button" data-d="undo">되돌리기</button><button type="button" data-d="redo">다시 하기</button><span class="d-gap"></span><select data-view aria-label="누구 화면으로 볼까요"></select><button type="button" data-d="here">고른 줄부터 보기</button><button type="button" class="d-go" data-d="play">처음부터 보기</button></div>`;
 document.body.append(box);document.body.classList.add('in-story');view='';K.desk=()=>{if(ask){ask.remove();ask=null;return}store();box.remove();box=null;K.desk=null;clearInterval(pollT);clearTimeout(pushT);sync();document.body.classList.remove('in-story');before?.focus?.({preventScroll:true});K.owl()};K.owl();full();toc(true);if(innerWidth>1500)show('line');badge();sync();let n=0;clearInterval(pollT);pollT=setInterval(()=>{n++;if(!document.hidden&&(mode==='on'||n%3===0))sync()},5000);
 box.addEventListener('compositionstart',()=>ime=true);box.addEventListener('compositionend',()=>{ime=false;lastKey=Date.now()});box.addEventListener('focusout',()=>ime=false);
 for(const t of ['keyup','submit'])box.addEventListener(t,e=>e.stopPropagation());
 const sheet=box.querySelector('.d-sheet'),ix=e=>{const r=e.target.closest?.('.r');return r?+r.dataset.i:-1};
 // 누르는 동안에는 줄을 다시 그리지 않아요. 그래야 누른 글자 자리에 커서가 놓여요
 sheet.addEventListener('pointerdown',e=>{press=!!e.target.closest('textarea')});addEventListener('pointerup',function up(){if(!box)return removeEventListener('pointerup',up);if(press)setTimeout(()=>box&&settle())});addEventListener('pointercancel',()=>{if(box)settle()});
 sheet.addEventListener('focusin',e=>{if(busy||e.target.matches('[data-open]'))return;const i=ix(e);if(i>=0)pick(i)});
 box.addEventListener('keydown',e=>{e.stopPropagation();const x=e.target,mod=e.ctrlKey||e.metaKey;if(e.key==='Escape')return K.desk();if(ask)return;if(mod&&e.key==='Enter'){e.preventDefault();return play(cur)}
  if(mod&&sheet.contains(x)&&/^[zyㅋㅛ]$/i.test(e.key)){e.preventDefault();return e.shiftKey||/[yㅛ]/i.test(e.key)?redo():undo()}
  if(x.matches('.r textarea')&&!e.isComposing){const a=x.selectionStart,b=x.selectionEnd;
   if(e.key==='Enter'){e.preventDefault();return enter(a,b)}
   if(e.altKey&&/^Digit\d$/.test(e.code)){const n=+e.code.slice(5),who=names()[n-1];if(!FIX.includes(R[cur].k)&&(!n||who)){e.preventDefault();setKind(n?'say:'+who:'note')}return}
   if(e.key==='Backspace'&&x.value&&!a&&!b){const p=R[cur-1];if(p&&['say','note','memo'].includes(p.k)&&!FIX.includes(R[cur].k)&&R[cur].k!=='title'){e.preventDefault();mark();const n=p.t.length;p.t+=R[cur].t;R.splice(cur--,1);store();return draw(true,n)}}
   if(e.key==='Backspace'&&!x.value&&!FIX.includes(R[cur].k)){e.preventDefault();return del()}
   if(e.key==='ArrowUp'&&a===0||e.key==='ArrowDown'&&b===x.value.length){const all=[...sheet.querySelectorAll('.r textarea')],n=all[all.indexOf(x)+(e.key==='ArrowUp'?-1:1)];if(n){e.preventDefault();n.focus()}}}
  if(e.key==='Enter'&&x.matches('.r-act select,.r-act input')){e.preventDefault();return next()}
  if(e.key==='Tab'){const b=[...box.querySelectorAll('button,input,select,textarea')].filter(q=>q.offsetParent),i=b.indexOf(x);if(e.shiftKey?i===0:i===b.length-1){e.preventDefault();b[e.shiftKey?b.length-1:0].focus()}}});
 box.addEventListener('paste',e=>{if(!e.target.matches('.r textarea'))return;const t=e.clipboardData.getData('text/plain');if(/[\t\n]/.test(t.trim())){e.preventDefault();paste(t)}});
 let t=0;box.addEventListener('input',e=>{e.stopPropagation();lastKey=Date.now();const x=e.target;if(x.matches('.r textarea')){typing();const r=R[cur];r.t=x.value.replace(/\n/g,' ');fit(x);side();if(r.k==='title')rowEl(cur).querySelector('.r-where').hidden=!away(r.t);
   if(!e.isComposing){const n=names().find(n=>r.t.startsWith(n+': ')&&(r.k==='say'||r.k==='note'));if(n){R[cur]={k:'say',who:n,x:r.x||'기본',t:r.t.slice(n.length+2)};draw(true)}}}
  else if(x.matches('[data-roll]')){typing();R[cur].t=x.value.replace(/[\[\]]/g,'')}
  else if(x.dataset.e){const old=ep().title;ep()[x.dataset.e]=x.value;if(x.dataset.e==='after'){ep().need='';side(true)}if(x.dataset.e==='title')D.eps.forEach(q=>{if(q.after===old&&old)q.after=x.value});list()}else if(x.dataset.v)voice(vn)[x.dataset.v]=x.value;else return;clearTimeout(t);t=setTimeout(()=>box&&store(),500)});
 box.addEventListener('change',e=>{e.stopPropagation();const x=e.target;if(x.matches('[data-view]'))return draw();if(x.matches('textarea,[data-roll]'))return;const i=ix(e);if(i<0)return;cur=i;const r=R[i];
  if(x.matches('[data-kind]'))return setKind(x.value);mark();if(x.matches('[data-x]'))r.x=x.value;else if(x.matches('[data-only]'))r.who=x.value;else if(x.matches('[data-aw]'))r.t=x.value+' '+(x.value==='효과'?Object.keys(K.FX)[0]:x.value==='쉼'?'1':x.value==='모두'?'보기 앞':'등장 가운데');else if(x.matches('[data-ad],[data-as]')){const a=act(r.t),q=rowEl(i);r.t=(q.querySelector('[data-as]')?.checked?'같이 ':'')+a.w+' '+q.querySelector('[data-ad]').value}else return;store();draw(true)});
 box.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('button');if(ask?.contains(e.target))return;if(!b){const i=ix(e);if(i>=0&&!e.target.closest('select,input,textarea,label')){pick(i);rowEl(i)?.querySelector('textarea')?.focus()}return}const d=b.dataset;if(d.d)ACT[d.d]();else if(d.ep)go(+d.ep,d.row==null?null:+d.row);else if(d.shift)shift(+d.shift);else if(d.split)split(+d.split);else if(d.side){if(small())toc(false);show(d.side)}else if(d.open){const i=+d.open;cur=i;still(i,()=>draw(true))}else if(d.voice){vn=d.voice;if(R[cur]?.k==='say'&&R[cur].who!==vn){cur=Math.max(0,R.findIndex(r=>r.k==='say'&&r.who===vn));if(R[cur].k==='say'&&R[cur].who===vn)draw();else cur=R.findIndex(r=>r.k!=='say')}side(true)}else if(b.matches('[data-in-add]')){cur=ix(e);add([{k:'note',t:''}],cur+1)}else if(b.matches('[data-addopt]')){const i=ix(e);cur=i;add([{k:'opt',t:''},{k:'note',t:''}],endOf(i))}})}
K.openDesk=open;
})();
