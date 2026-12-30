// Run only in a blank, in-memory PGlite database. No project credentials needed.
const {PGlite}=require('@electric-sql/pglite'),fs=require('node:fs'),assert=require('node:assert/strict');
const ids=[1,2,3,4,5].map(n=>'00000000-0000-4000-a000-00000000000'+n);
async function setup(){
 const db=new PGlite();
 await db.exec(`create role anon;create role authenticated;create schema auth;
 create table auth.users(id uuid primary key);
 create table public.saves(user_id uuid primary key,json text);create table public.players(user_id uuid primary key);create table public.admins(user_id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.reader')::uuid$$;
 insert into auth.users values ${ids.map(id=>"('"+id+"')").join(',')};
 insert into players select id from auth.users;
 insert into admins values ('${ids[0]}');`);
 const sql=fs.readFileSync('schema-6-chronicle.sql','utf8');
 await db.exec(sql);await db.exec(fs.readFileSync('schema-7-studio.sql','utf8'));await db.exec('set role authenticated');
 const play=(n,op,arg={})=>db.transaction(async tx=>{
  await tx.query("select set_config('test.reader',$1,true)",[ids[n]]);
  const r=await tx.query('select public.chronicle_play($1,$2) as v',[op,JSON.stringify(arg)]);return r.rows[0].v;
 });
 return {db,play};
}
module.exports={setup,ids};
if(require.main===module)(async()=>{
 const {db,play}=await setup();
 const slots=ids.slice(0,4).map((id,i)=>({id,name:'P'+i,mission:'M'+i}));
 const actors=slots.map(({name})=>({name}));
 const scripts=actors.map((_,i)=>[['note','private'+i],['pick','',[
 ['yes',[['note','kept']],{to:2,body:'only B',token:1,anon:true,mode:'hidden'},'unique'],['no',[['note','other']]]]],['roll','관찰',[['성공',[]],['실패',[]]]]]);
 await assert.rejects(play(1,'bind',{slots}),/운영자/);
 await play(0,'bind',{slots});await assert.rejects(play(0,'bind',{slots}),/이미/);
 for(let n=0;n<4;n++)assert.equal(await play(n,'mission'),'〔 진행 중 〕 M'+n);
 await assert.rejects(play(4,'mission'),/참가자/);
 await assert.rejects(db.query('select * from chronicle.seats'));
 await play(0,'token',{body:'only B'});const root={catalog:[{id:'unique',seats:[1,2,3,4]}],title:'root',actors,scripts,phase:'밤',place:'내 방'};
 await assert.rejects(play(2,'publish',root),/운영자/);
 const book=await play(0,'publish',root),context={place:'내 방',phase:'밤'};
 const next={...root,title:'next',after:'root',need:'unique',phase:'',place:''};
 await play(0,'publish',next);
 await play(0,'publish',{...root,title:'clue',required:1,phase:'',place:''});
 await play(0,'publish',{...root,title:'future',release:'2200-01-01'});
 assert.equal((await play(0,'list')).books.length,0);
 await assert.rejects(play(0,'read',{book}),/열리지/);
 for(let n=0;n<4;n++){
  assert.equal((await play(n,'list',context)).books.length,1);
  const v=await play(n,'read',{book});
  assert.deepEqual(v.steps,[['note','private'+n]]);assert.equal(v.prompt.kind,'pick');
  assert(!JSON.stringify(v).includes('other'));
 }
 await assert.rejects(play(0,'finish',{book}),/남은/);
 let res=await Promise.allSettled([0,1].map(index=>play(0,'decide',{book,turn:0,index})));
 assert.equal(res.filter(x=>x.status==='fulfilled').length,1);
 assert.equal((await play(1,'notes')).clues.length,1);
 assert.equal((await play(1,'list')).books[1].title,'clue');
 assert.equal((await play(2,'notes')).clues.length,0);
 await play(1,'memo',{text:'private'});assert.equal((await play(0,'notes')).memo,'');
 let snap=await play(0,'decide',{book,turn:1,index:0});
 assert(snap.decisions[1].dice>=1&&snap.decisions[1].dice<=100);
 await play(0,'finish',{book});await play(0,'finish',{book});
 await assert.rejects(play(0,'decide',{book,turn:1,index:1}));
 assert.deepEqual((await play(0,'read',{book})).steps,snap.steps);
 assert.equal((await play(0,'list')).books[1].title,'next');
 assert.equal((await play(3,'list')).books.length,1);
 for(const op of ['manage','version','goal','goals','gift','token','hold','schedule','calendar','unlock'])await assert.rejects(play(1,op),/운영자/);
 const notes=await play(1,'notes');assert.equal(notes.clues[0].from,'익명');assert(!('sender' in notes.clues[0]));
 assert.equal((await play(0,'notes')).clues.length,0);
 await play(1,'seen',{items:notes.clues});assert.equal((await play(1,'list')).unread,0);
 const g=(await play(0,'goals',{seat:2}))[0];
 await play(0,'goal',{...g,stage:'성공'});
 await play(0,'goal',{seat:2,stage:'미공개',body:'never'});
 assert.equal(await play(1,'mission'),'〔 성공 〕 M1');
 await assert.rejects(play(0,'goal',{...g,body:'stale'}),/변경/);
 await play(0,'gift',{seat:2,token:1,remove:true});assert.equal((await play(1,'notes')).clues.length,0);
 await play(0,'gift',{seat:3,token:1});assert.equal((await play(2,'notes')).clues.length,1);
 await play(0,'hold',{book,held:true});await assert.rejects(play(1,'read',{book}),/열리지/);
 await play(0,'hold',{book,held:false});
 const v=await play(0,'version',{book,rev:1});
 await play(0,'publish',{...v,replace:book,rev:1});assert.deepEqual((await play(0,'read',{book})).steps,snap.steps);
 await assert.rejects(play(0,'publish',{...v,replace:book,rev:1}),/버전/);
 await play(0,'calendar',{start:'2027-01-01',hour:6,paused:true});
 await assert.rejects(play(2,'read',{book}),/일시/);
 await play(0,'calendar',{start:'2027-01-01',hour:6,paused:false});
 const future=(await play(0,'manage')).books.find(b=>b.title==='future').id;
 await play(0,'schedule',{book:future,release:'2100-12-01'});
 await play(0,'unlock',{book:future,seat:4});assert((await play(3,'read',{book:future})).steps.length);
 await db.exec("reset role;insert into saves values ('"+ids[2]+"','{\"year\":1,\"house\":\"sol\",\"xp\":[0,0,0,0,0]}');set role authenticated");
 const test=await play(0,'publish',{...root,title:'stats',phase:'',place:'',scripts:actors.map(()=>[['roll','check',[['yes',[]],['no',[]]],{stat:1,base:60}]])});
 await play(2,'list');assert.equal((await play(2,'read',{book:test})).prompt.threshold,65);
 console.log('PASS management permissions, privacy, grants, versions, scheduling, missions, ability checks');
 await db.close();console.log('PASS 4 accounts, permissions, scheduled release, prerequisites, one delivery, persistent decision, roll and replay');
})().catch(e=>{console.error(e.message,e.where,e.stack?.slice(0,400));process.exit(1)});
