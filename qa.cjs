const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const dom={},store={},events={};
const document={querySelector:q=>dom[q]??={},documentElement:{style:{setProperty(){}}},body:{},addEventListener:(k,f)=>events[k]=f};
const ctx={document,window:{},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v},scrollTo(){},assert,console,events,setTimeout,clearTimeout};
let js=fs.readFileSync('index.html','utf8').split('<script>').pop().split('</script>')[0];
vm.runInNewContext(js.slice(0,js.lastIndexOf('}'))+';globalThis.test=code=>eval(code)}',ctx);
ctx.test(`
A.enter();render(); A.sortStart();assert(ui.pop);A.popOk();ui.nm='테스트';A.ep({id:'cat'});A.sortStart();
for(let i=0;i<SORTQ.length;i++){A.sortAns({id:0});render()}
if(ui.sort.tie)A.sortTie({id:ui.sort.tie[0]});A.enroll();assert(S.house);render();
isAdmin=true;for(let y=1;y<=7;y++){S.year=y;for(const [id] of TABS){A.go({id});render();assert($('#m').innerHTML.length>10,id);checkTitles()}}
console.log('tabs',TABS.length,'years 1-7'); A.gateBack();render();assert(ui.gate);A.enter();
`)
ctx.test(`
A.popOk();A.go({id:'me'});A.wqIntro();render();A.wqPick();A.wqC({id:CK[0]});A.wqDone();assert(S.wand);
A.pat();A.feed();A.brush();assert(cp().love>0);
for(const key in looks)for(const i in looks[key]){A.style({key,id:i});render()}
A.hair({id:7});A.skin({id:4});save();S=loadLocal();assert.equal(S.cut,3);assert.equal(S.skin,4);
A.go({id:'room'});A.roomEdit();A.furnish();render();A.roomCancel();
const balance=S.coin;A.buy({id:'S041'});assert.equal(S.coin,balance-IT.S041.p);
A.roomEdit();A.mirror();A.mood({id:2});A.furnish();assert.equal(ui.rd.bed,'S041');A.roomCancel();assert(!S.room.bed);
for(const id in IT)if(IT[id].slot)add(id,1);
A.roomEdit();A.mirror();A.mood({id:1});A.furnish();render();A.roomSave();save();S=loadLocal();
assert(S.flip&&S.mood===1);for(const [k] of SLOTS)assert(S.room[k],k);
A.roomEdit();A.roomClear();A.roomSave();assert(!S.room.bed);
A.go({id:'class'});for(const id of ['spell','hist','potion','herb']){A.cls({id});if(ui.cls){ui.cls.phase='in';for(const id of ui.cls.seq)A.rune({id});A.clsEnd()}}
assert.equal(S.d.cls,3);A.go({id:'spell'});assert(known().length);A.prac({id:known()[0].id});A.duel();for(let i=0;i<3;i++)A.cast({id:known()[0].id});assert(ui.duel.res);render();
A.go({id:'craft'});A.demo();for(const [id] of REC[ui.brew.i].need)A.brewIn({id});assert(S.d.demo);
A.permit();A.go({id:'town'});A.forest();A.job({id:JOBS[0][0]});assert(S.jobs);render();
A.go({id:'inq'});for(const [id] of SPOTS)A.inq({id});assert(S.d.spots.length);render();
A.go({id:'race'});A.amt({id:10});A.bet({id:0});assert(S.d.race);render();
ui.draft='테스트 편지';A.draftSave();assert(S.drafts.length);A.fort();A.sleep();assert.equal(S.day,2);assert(!S.d.cls);render();
assert.equal(fix({...S,tab:'admin'}).tab,'home');assert(fix({...S,house:'missing'}).name);
console.log('gameplay passed');
`)
ctx.test(`
isAdmin=false;A.go({id:'home'});A.popOk();render();
const markup=()=>$('#m').innerHTML;
assert.equal((markup().match(/class="shortcut"/g)||[]).length,12);
assert(!markup().includes('data-id="admin"'));assert.equal(A.go({id:'admin'}),false);
A.journal();render();assert(markup().includes('DAILY QUEST'));A.expand();render();assert(markup().includes('schoolwindow full'));
A.go({id:'room'});A.roomEdit();A.mirror();const current=ui.rd.flip;
A.minimize();render();assert(markup().includes('schooldesk'));assert($('#tabs').innerHTML.includes('복원'));
A.resume();render();assert.equal(ui.rd.flip,current);assert(markup().includes('data-a="roomSave"'));
window.confirm=()=>false;A.go({id:'class'});assert.equal(S.tab,'room');A.rest();assert.equal(S.day,2);
window.confirm=()=>true;A.go({id:'class'});assert(!ui.rd);assert.equal(S.tab,'class');
A.rest();render();assert.equal(S.day,3);assert(markup().includes('schooldesk'));
for(const [id] of sections()){A.go({id});render();assert(markup().includes('class="caption"'),id);assert(!markup().includes('undefined'),id);A.minimize();render();A.resume();render();assert.equal(S.tab,id)}
console.log('desktop checks passed')
`)
