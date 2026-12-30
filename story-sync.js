/* 이야기 작업실의 함께 쓰기. 운영자 둘이 같은 대본을 고칠 때 서버(story_docs)와 맞추고, 겹친 수정은 줄 단위로 합쳐요.
   문서는 이야기마다 하나(ep-…), 인물과 말투가 하나(people)예요. 표는 schema-5-story.sql로 만들어요. */
(()=>{
const K=window.StoryKit;if(!K)return;
const sorted=v=>Array.isArray(v)?v.map(sorted):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])])):v;
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b)),copy=v=>v==null?v:JSON.parse(JSON.stringify(v));
const lines=t=>String(t||'').split('\n').map(l=>l.trim()).filter(Boolean);
/* ───────── 줄 단위로 합치기 ───────── */
// a의 줄마다 b에서 짝이 되는 줄 번호(없으면 -1)
function pairs(a,b){const m=Array(a.length).fill(-1);let s=0,e=0;while(s<a.length&&s<b.length&&a[s]===b[s]){m[s]=s;s++}
 while(e<a.length-s&&e<b.length-s&&a[a.length-1-e]===b[b.length-1-e]){m[a.length-1-e]=b.length-1-e;e++}
 const n=a.length-s-e,w=b.length-s-e;if(!n||!w)return m;const L=Array.from({length:n+1},()=>new Uint16Array(w+1));
 for(let i=n-1;i>=0;i--)for(let j=w-1;j>=0;j--)L[i][j]=a[s+i]===b[s+j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);
 for(let i=0,j=0;i<n&&j<w;)if(a[s+i]===b[s+j]){m[s+i]=s+j;i++;j++}else if(L[i+1][j]>=L[i][j+1])i++;else j++;
 return m}
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]),NOTE='// 같은 줄을 둘이 고쳤어요. 다른 쪽: ',bare=l=>l.startsWith(NOTE)?l.slice(NOTE.length):l;
function clash(b,m,t){if(eq(m,b))return t;if(eq(t,b)||eq(m,t))return m;if(!b.length)return [...m,...t.filter(l=>!m.includes(l))];
 const n=b.length,head=x=>eq(x.slice(0,n),b),tail=x=>x.length>=n&&eq(x.slice(-n),b);
 if(head(t))return [...m,...t.slice(n)];if(head(m))return [...t,...m.slice(n)];if(tail(t))return [...t.slice(0,-n),...m];if(tail(m))return [...m.slice(0,-n),...t];
 if(m.length===n&&t.length===n&&n>1)return b.flatMap((l,i)=>clash([l],[m[i]],[t[i]]));
 // 정말 같은 줄이면 내 줄을 살리고, 상대 줄은 사라지지 않게 메모로 남겨요
 const out=[...m,...t.filter(l=>!b.includes(l)&&!m.includes(l)).map(l=>NOTE+bare(l))];
 return out.filter((l,i)=>!l.startsWith(NOTE)||!out.some((q,j)=>j!==i&&(bare(q)===bare(l)?j<i:bare(q).startsWith(bare(l)))))}
function mergeText(base,mine,theirs){const b=lines(base),m=lines(mine),t=lines(theirs),pm=pairs(b,m),pt=pairs(b,t),out=[];let i=0,j=0,k=0;
 for(let x=0;x<=b.length;x++)if(x===b.length||pm[x]>=0&&pt[x]>=0){const y=x<b.length?pm[x]:m.length,z=x<b.length?pt[x]:t.length;out.push(...clash(b.slice(i,x),m.slice(j,y),t.slice(k,z)));if(x<b.length)out.push(b[x]);i=x+1;j=y+1;k=z+1}
 return out.join('\n')}
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
// 칸마다 바뀐 쪽을 따르고, 둘 다 바꿨으면 first 쪽을 따라요
function merge(b,m,t,first='mine'){if(same(m,b))return copy(t);if(same(t,b)||same(m,t))return copy(m);if(!obj(m)||!obj(t))return copy(first==='mine'?m:t);
 const out={};for(const k of new Set([...Object.keys(m),...Object.keys(t)])){const v=k==='text'?mergeText(b?.[k],m[k],t[k]):merge(b?.[k],m[k],t[k],first);if(v!==undefined)out[k]=v}return out}
/* ───────── 서버와 맞추기 ───────── */
// host: docs() 지금 문서들, take(id,새 문서|null,{base,theirs,mine}) 화면에 반영, meta 문서별 {rev,base,by,at}, first(서버 문서들) 처음 맞출 때, idle() 지금 바꿔도 되는지, flush() 쓰던 표를 문서에 담기, show() 받은 내용을 화면에 그리기, state(상태), done(내가 올린 수)
const GONE=e=>['42P01','PGRST205'].includes(e?.code);
function link(host){let run=null,again=false;
 const once=async()=>{const db=K.db();if(!db)return host.state('alone');const T=()=>db.from('story_docs');
  const all=await T().select('id,rev,updated_by,updated_at');if(all.error)return host.state(GONE(all.error)?'off':'lost');
  const meta=host.meta(),news=all.data.filter(r=>r.rev!==meta[r.id]?.rev);let got=[];
  if(news.length){const q=await T().select('id,data,rev,updated_by,updated_at').in('id',news.map(r=>r.id));if(q.error)return host.state('lost');got=q.data}
  if(got.length&&!host.idle())return 'wait';
  host.flush();host.first(got,all.data.length);const mineAll=host.docs();
  for(const r of got.sort((a,b)=>(b.id==='people')-(a.id==='people'))){const old=meta[r.id],mine=mineAll[r.id]??null,theirs=r.data;let next;
   if(!old)next=mine==null?theirs:r.id==='people'?merge({},mine,theirs,'theirs'):mine;
   else if(theirs==null)next=same(mine,old.base)?null:mine;
   else if(mine==null)next=same(theirs,old.base)?null:theirs;
   else next=merge(old.base,mine,theirs);
   meta[r.id]={rev:r.rev,base:theirs,by:r.updated_by,at:r.updated_at};if(!same(next,mine))host.take(r.id,next,{base:old?.base,theirs,mine,by:r.updated_by})}
  host.show();const now=host.docs(),ids=new Set([...Object.keys(now),...Object.keys(meta)]);let sent=0,redo=false;
  for(const id of [...ids].sort((a,b)=>(b==='people')-(a==='people'))){const data=copy(now[id]??null),old=meta[id];if(same(data,old?.base??null))continue;
   const q=await (old?T().update({data}).eq('id',id).eq('rev',old.rev):T().insert({id,data})).select('rev,updated_by,updated_at');
   if(q.error&&q.error.code!=='23505')return host.state('lost');const r=q.data?.[0];if(!r){redo=true;continue}
   meta[id]={rev:r.rev,base:data,by:r.updated_by,at:r.updated_at};sent++}
  host.state('on');host.done(sent);return redo?'redo':''};
 return function sync(){if(run){again=true;return run}
  return run=(async()=>{try{for(let i=0;i<5;i++){again=false;const r=await once();if(r==='wait'){setTimeout(sync,900);break}if(r!=='redo'&&!again)break}}catch(e){host.state('lost')}finally{run=null}})()}}
K.sync={link,merge,mergeText,pairs,lines,same,copy};
})();
