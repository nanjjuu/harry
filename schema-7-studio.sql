-- Apply after schema-6. No player or draft data is removed.
create table chronicle.calendar (
 singleton boolean primary key default true check(singleton), day_one date not null default '2026-12-23',
 paused boolean not null default false, rollover int not null default 4 check(rollover between 0 and 23)
);
insert into chronicle.calendar default values;
alter table chronicle.books add column held boolean not null default false,
 add column rev int not null default 1, add column catalog jsonb not null default '[]';
alter table chronicle.pages add column cast_snapshot jsonb, add column target int;
alter table chronicle.seats add column last_visit timestamptz;
create table chronicle.versions(book bigint references chronicle.books, rev int, payload jsonb not null,
 saved timestamptz default now(),primary key(book,rev));
create table chronicle.goals(id bigint generated always as identity primary key, seat int not null references chronicle.seats,
 body text not null check(length(btrim(body)) between 1 and 2000),
 stage text not null check(stage in ('미공개','진행 중','성공','실패','변경')), changed timestamptz default now());
insert into chronicle.goals(seat,body,stage) select seat,mission,'진행 중' from chronicle.seats;
create table chronicle.tokens(id bigint generated always as identity primary key, body text not null unique check(length(btrim(body)) between 1 and 500));
alter table chronicle.clues add column token bigint references chronicle.tokens, add column anonymous boolean not null default false,
 add column hidden boolean not null default false, add column receipt uuid not null default gen_random_uuid(),add column revoked boolean default false;
alter table chronicle.books add column required bigint references chronicle.tokens;
create table chronicle.gifts(seat int references chronicle.seats, token bigint references chronicle.tokens,
 received timestamptz default now(),seen boolean default false,primary key(seat,token));
alter table chronicle.calendar enable row level security;
alter table chronicle.versions enable row level security;
alter table chronicle.goals enable row level security;
alter table chronicle.tokens enable row level security;
alter table chronicle.gifts enable row level security;
revoke all on all tables in schema chronicle from public,anon,authenticated;

-- Same experience curve as stat() in index.html. Only read the signed-in student's save.
create function chronicle.threshold(rule jsonb) returns int language plpgsql stable set search_path='' as $$
declare i int:=coalesce((rule->>'stat')::int,-1); base int:=coalesce((rule->>'base')::int,50);
 s jsonb; xp int; lv int:=5; cap int;
begin
 if i between 0 and 4 then
   select json::jsonb into s from public.saves where user_id=auth.uid();
   cap:=(array[40,55,70,80,90,95,100])[coalesce((s->>'year')::int,1)];
   xp:=coalesce((s->'xp'->>i)::int,0);
   if i>0 and s->>'house'=(array['sol','noc','tem','ver'])[i] then xp:=xp+30;end if;
   while lv<coalesce(cap,40) and xp>=5+lv/5 loop xp:=xp-5-lv/5;lv:=lv+1;end loop;
   base:=base+lv/2;
 end if;
 return greatest(1,least(99,base));
end $$;
revoke all on function chronicle.threshold(jsonb) from public,anon,authenticated;

create or replace function chronicle.play(op text, arg jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 cal chronicle.calendar%rowtype; original chronicle.books%rowtype; version_no int;
 u uuid:=auth.uid(); admin_ok boolean; me chronicle.seats%rowtype; p chronicle.pages%rowtype;
 x jsonb; roster jsonb; opts jsonb; item jsonb; head jsonb; ans jsonb; dest int;
 bid bigint; prev bigint; idx int; seq int; dice int; label text; extra text; pos int; stamp timestamptz:=now();
begin
 if u is null then raise exception '로그인이 필요합니다.'; end if;
 select exists(select from public.admins where user_id=u) into admin_ok;
 if op in ('manage','bind','publish','calendar','goals','goal','token','gift','hold','version','schedule','unlock') and not admin_ok then raise exception '운영자 전용입니다.'; end if;
 if op in ('publish','hold','schedule','unlock','calendar','gift') then
   lock table chronicle.books in share row exclusive mode;
 end if;
 select * into cal from chronicle.calendar;
 if op='calendar' then
   update chronicle.calendar set day_one=(arg->>'start')::date,paused=(arg->>'paused')::boolean,rollover=(arg->>'hour')::int;
   return 'true';
 elsif op='manage' then
   return jsonb_build_object('calendar',to_jsonb(cal),
   'slots',coalesce((select jsonb_agg(jsonb_build_object('id',player,'name',role_name,'opened',opened,'last',last_visit) order by seat) from chronicle.seats),'[]'),
   'tokens',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'body',t.body,'owners',array(
    select seat from chronicle.gifts where token=t.id union select recipient from chronicle.clues where token=t.id and not revoked)) order by t.id) from chronicle.tokens t),'[]'),
   'books',coalesce((select jsonb_agg((to_jsonb(b)-'actors')||jsonb_build_object('pages',
      (select jsonb_agg(jsonb_build_object('seat',seat,'ready',available,'start',started,'done',finished,'count',jsonb_array_length(decisions)) order by seat) from chronicle.pages where book=b.id),
      'versions',(select jsonb_agg(rev order by rev desc) from chronicle.versions where book=b.id))
     order by b.id) from chronicle.books b),'[]'));
 elsif op='goals' then
   return coalesce((select jsonb_agg(to_jsonb(g) order by id) from chronicle.goals g where seat=(arg->>'seat')::int),'[]');
 elsif op='goal' then
   if arg->>'id' is null then
     insert into chronicle.goals(seat,body,stage) values((arg->>'seat')::int,btrim(arg->>'body'),arg->>'stage');
   else
     update chronicle.goals set body=btrim(arg->>'body'),stage=arg->>'stage',changed=clock_timestamp()
       where id=(arg->>'id')::bigint and seat=(arg->>'seat')::int and changed=(arg->>'changed')::timestamptz;
     if not found then raise exception '사명이 변경됐습니다. 다시 열어 주세요.';end if;
   end if;
   if arg->>'stage'<>'미공개' then update chronicle.seats set opened=false where seat=(arg->>'seat')::int;end if;
   return 'true';
 elsif op='token' then
   insert into chronicle.tokens(body) values(btrim(arg->>'body')) on conflict(body) do update set body=excluded.body returning id into bid;
   return to_jsonb(bid);
 elsif op='gift' then
   idx:=(arg->>'seat')::int; bid:=(arg->>'token')::bigint;
   if arg->>'remove'='true' then
     delete from chronicle.gifts where seat=idx and token=bid;
     update chronicle.clues set revoked=true where recipient=idx and token=bid;
   else
     insert into chronicle.gifts(seat,token) values(idx,bid) on conflict do nothing;
   end if;
   return 'true';
 elsif op='version' then
   return (select payload from chronicle.versions where book=(arg->>'book')::bigint and rev=(arg->>'rev')::int);
 elsif op in ('hold','schedule','unlock') then
   bid:=(arg->>'book')::bigint;
   if op='unlock' then
     update chronicle.pages set available=stamp where book=bid and seat=(arg->>'seat')::int;
   elsif op='hold' then
     update chronicle.books set held=(arg->>'held')::boolean where id=bid;
   else
     update chronicle.books set release_at=(arg->>'release')::timestamptz where id=bid;
     update chronicle.pages set available=null where book=bid and started is null;
   end if;
   return 'true';
 end if;

 if op='bind' then
   if jsonb_array_length(arg->'slots') is distinct from 4 then raise exception '네 자리를 모두 지정하세요.'; end if;
   lock table chronicle.seats in exclusive mode;
   if exists(select from chronicle.seats) then raise exception '이미 배정되었습니다.'; end if;
   for idx in 0..3 loop
     x:=arg->'slots'->idx;
     if not exists(select from public.players where user_id=(x->>'id')::uuid)
       or nullif(btrim(x->>'name'),'') is null then raise exception '등록된 학생을 선택하세요.'; end if;
     insert into chronicle.seats(seat,player,role_name,mission)
       values(idx+1,(x->>'id')::uuid,x->>'name',x->>'mission');
     insert into chronicle.goals(seat,body,stage) values(idx+1,x->>'mission','진행 중');
   end loop;
   return 'true';
 end if;
 select * into me from chronicle.seats where player=u;

 if op='publish' then
   if (select count(*) from chronicle.seats)<>4 or jsonb_array_length(arg->'scripts') is distinct from 4
      or jsonb_typeof(arg->'actors') is distinct from 'array' or octet_length(arg::text)>2000000 then
      raise exception '네 역할과 대본 크기를 확인하세요.'; end if;
   if nullif(arg->>'after','') is not null then
     select id into prev from chronicle.books where title=arg->>'after';
     if prev is null then raise exception '먼저 볼 이야기를 먼저 배포하세요.'; end if;
   elsif nullif(arg->>'need','') is not null then raise exception '선행 이야기를 지정하세요.'; end if;
   bid:=(arg->>'replace')::bigint;
   if bid is not null then
     select * into original from chronicle.books where id=bid for update;
     if not found or original.rev is distinct from (arg->>'rev')::int then raise exception '버전이 바뀌었습니다. 다시 열어 주세요.';end if;
     if original.title<>btrim(arg->>'title') then raise exception '제목은 유지해 주세요.';end if;
     if prev>=bid then raise exception '앞에 배포한 이야기만 연결할 수 있어요.';end if;
     if exists(select from chronicle.pages where book=bid and started is not null and arg->'scripts'->(seat-1)='null'::jsonb)
       then raise exception '이미 읽기 시작한 학생을 제외할 수 없습니다.';end if;
     if exists(select from chronicle.books d join chronicle.pages a on a.book=d.id where d.prior=bid and
       (arg->'scripts'->(a.seat-1)='null'::jsonb or (d.need is not null and not exists(select from jsonb_array_elements(arg->'catalog') k where k->>'id'=d.need and k->'seats' @> to_jsonb(a.seat)))))
       then raise exception '후속 편에 필요한 선택지나 학생이 누락됐습니다.';end if;
     delete from chronicle.pages where book=bid and started is null;
     update chronicle.books set rev=rev+1,release_at=coalesce((arg->>'release')::timestamptz,stamp),phase=arg->>'phase',
       place=arg->>'place',prior=prev,need=nullif(arg->>'need',''),actors=arg->'actors',clue=null where id=bid;
   else
     insert into chronicle.books(title,release_at,phase,place,prior,need,actors)
      values(btrim(arg->>'title'),coalesce((arg->>'release')::timestamptz,stamp),arg->>'phase',arg->>'place',
      prev,nullif(arg->>'need',''),arg->'actors') returning id into bid;
   end if;
   update chronicle.books set catalog=coalesce(arg->'catalog','[]'),required=(arg->>'required')::bigint where id=bid returning rev into version_no;
   insert into chronicle.versions values(bid,version_no,arg,stamp);
   for idx in 1..4 loop
     x:=arg->'scripts'->(idx-1);
     if x='null'::jsonb then continue; end if;
     if jsonb_typeof(x)<>'array' or jsonb_array_length(x)=0 or (arg->'actors'->(idx-1)->>'name') is distinct from
       (select role_name from chronicle.seats where seat=idx) then raise exception '배역과 대본을 확인하세요.'; end if;
     if prev is not null and not exists(select from chronicle.pages where book=prev and seat=idx) then
       raise exception '선행 편을 볼 수 없는 학생입니다. 전달 단서 조건을 사용하세요.'; end if;
     if nullif(arg->>'need','') is not null and not exists(select from chronicle.books b,jsonb_array_elements(b.catalog) k
       where b.id=prev and k->>'id'=arg->>'need' and k->'seats' @> to_jsonb(idx)) then raise exception '대상 학생이 고를 수 없는 조건입니다.';end if;
     insert into chronicle.pages(book,seat,queue,cast_snapshot) values(bid,idx,x,arg->'actors') on conflict do nothing;
   end loop;

   if not exists(select from chronicle.pages where book=bid) then raise exception '대상이 없습니다.'; end if;
   return to_jsonb(bid);
 end if;
 if me.seat is null then
   if op='list' then return '{"unassigned":true}'; end if;
   raise exception '참가자가 아닙니다.';
 end if;
 if op='list' then
   update chronicle.seats set last_visit=stamp where seat=me.seat and (last_visit is null or last_visit<stamp-interval '2 minutes');
   -- School location and time are game context, never used to identify a reader.
   update chronicle.pages a set available=stamp from chronicle.books b
   where a.book=b.id and a.seat=me.seat and a.available is null and not b.held and not cal.paused and b.release_at<=stamp
     and (b.phase='' or b.phase=arg->>'phase')
     and (b.place='' or b.place=arg->>'place' or (b.place='수업 뒤' and arg->>'classDone'='true'))
     and (b.prior is null or exists(select from chronicle.pages h where h.seat=me.seat and h.book=b.prior
       and h.finished is not null and (b.need is null or h.decisions @> jsonb_build_array(jsonb_build_object('id',b.need)))))
     and (b.required is null or exists(select from chronicle.gifts where seat=me.seat and token=b.required)
       or exists(select from chronicle.clues c where c.recipient=me.seat and not c.revoked and c.token=b.required))
     and (b.clue is null or exists(select from chronicle.clues c where c.recipient=me.seat and c.body=b.clue));
   return jsonb_build_object('seat',me.seat,'opened',me.opened,
    'paused',cal.paused,'unread',(select count(*) from chronicle.clues where recipient=me.seat and not seen and not revoked)+(select count(*) from chronicle.gifts where seat=me.seat and not seen),
    'books',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'started',a.started,
      'finished',a.finished) order by b.id) from chronicle.pages a join chronicle.books b on b.id=a.book
      where not b.held and (not cal.paused or a.finished is not null) and a.seat=me.seat and a.available is not null),'[]'));
 elsif op='mission' then
   update chronicle.seats set opened=true where player=u;
   return to_jsonb(coalesce((select string_agg('〔 '||stage||' 〕 '||body,E'\n\n' order by id) from chronicle.goals where seat=me.seat and stage<>'미공개'),'공개된 사명이 없습니다.'));
 elsif op='memo' then
   update chronicle.seats set memo=arg->>'text' where player=u; return 'true';
 elsif op='notes' then
   return jsonb_build_object('memo',me.memo,'clues',coalesce((select jsonb_agg(v order by at_time desc) from (
    select c.received at_time,jsonb_build_object('from',case when c.anonymous and c.sender<>me.seat then '익명' else s.role_name end,
    'to',t.role_name,'body',c.body,'time',c.received,'new',not c.seen and c.recipient=me.seat,'id',c.receipt) v
    from chronicle.clues c join chronicle.seats s on s.seat=c.sender join chronicle.seats t on t.seat=c.recipient
    where not c.revoked and (c.recipient=me.seat or (c.sender=me.seat and not c.hidden))
    union all select g.received,jsonb_build_object('from','학교','to',me.role_name,'body',t.body,'time',g.received,
    'id','g'||g.token,'new',not g.seen) from chronicle.gifts g join chronicle.tokens t on t.id=g.token where g.seat=me.seat
    ) z),'[]'));
 elsif op='seen' then
   update chronicle.clues c set seen=true where recipient=me.seat and exists(select from jsonb_array_elements(arg->'items') j where c.receipt::text=j->>'id');
   update chronicle.gifts g set seen=true where seat=me.seat and exists(select from jsonb_array_elements(arg->'items') j where 'g'||g.token=j->>'id');
   return 'true';
 end if;
 if op not in ('read','decide','mark','finish') or op is null then raise exception '잘못된 요청입니다.'; end if;
 bid:=(arg->>'book')::bigint;
 perform 1 from chronicle.books where id=bid and not held for share;
 if not found then raise exception '아직 열리지 않은 이야기입니다.';end if;
 select * into p from chronicle.pages where book=bid and seat=me.seat and available is not null for update;
 if not found then raise exception '아직 열리지 않은 이야기입니다.'; end if;
 if cal.paused and p.finished is null then raise exception '진행이 일시 정지됐어요.';end if;
 if op='mark' then
   if p.finished is null then update chronicle.pages set cursor_at=greatest(cursor_at,least(jsonb_array_length(trail),(arg->>'pos')::int))
    where book=bid and seat=me.seat; end if;
   return 'true';
 end if;
 if op='finish' then
   if p.started is null or p.queue<>'[]' then raise exception '남은 선택이 있습니다.'; end if;
   update chronicle.pages set finished=coalesce(finished,stamp) where book=bid and seat=me.seat and finished is null;
   return 'true';
 end if;
 seq:=jsonb_array_length(p.decisions);
 if op='decide' then
   if p.finished is not null or seq is distinct from (arg->>'turn')::int or p.started is null then
     raise exception '다른 화면에서 처리했어요. 수첩에서 다시 열어 주세요.'; end if;
   head:=p.queue->0;
   if head->>0='roll' then
     dice:=1+floor(random()*100)::int; idx:=case when dice<=coalesce(p.target,50) then 0 else 1 end;
     label:=(head->>1)||' 판정 '||case when idx=0 then '성공' else '실패' end;
   elsif head->>0='pick' then
     idx:=(arg->>'index')::int;
     if idx is null or idx<0 or idx>=jsonb_array_length(head->2) then raise exception '없는 선택입니다.'; end if;
     label:=head->2->idx->>0;
   else raise exception '선택할 차례가 아닙니다.'; end if;
   item:=head->2->idx;
   x:=jsonb_build_object('id',item->>3,'target',p.target,'label',label,'dice',dice,'time',stamp);
   p.decisions:=p.decisions||jsonb_build_array(x);
   p.cursor_at:=jsonb_array_length(p.trail);
   p.trail:=p.trail||jsonb_build_array(jsonb_build_array('note',case when dice is null then '내 선택 · '||label else label||' · '||dice||'/100' end));
   p.queue:=(item->1)||(p.queue-0);
   -- Only the publisher's explicitly prepared excerpt can leave this path.
   dest:=(item->2->>'to')::int; extra:=item->2->>'body';
   if dest is not null and nullif(extra,'') is not null then
     insert into chronicle.clues(book,sender,turn_no,recipient,body,token,anonymous,hidden)
       select bid,me.seat,seq,seat,extra,(item->2->>'token')::bigint,coalesce((item->2->>'anon')::boolean,false),
         coalesce(item->2->>'mode'='hidden',false)
       from chronicle.seats where (dest=0 and seat<>me.seat) or seat=dest or (dest=-1 and seat=me.seat);
   end if;
   seq:=seq+1;
 end if;
 if p.finished is null then
   select coalesce(min(i-1),jsonb_array_length(p.queue)) into pos
    from jsonb_array_elements(p.queue) with ordinality t(v,i) where v->>0 in ('pick','roll');
   if pos>0 then
     select p.trail||jsonb_agg(v order by i) filter(where i<=pos),
       coalesce(jsonb_agg(v order by i) filter(where i>pos),'[]') into p.trail,p.queue
       from jsonb_array_elements(p.queue) with ordinality t(v,i);
   end if;
   if op='decide' or p.target is null then
     p.target:=case when p.queue->0->>0='roll' then chronicle.threshold(p.queue->0->3) end;
   end if;
   update chronicle.pages set target=p.target,queue=p.queue,trail=p.trail,decisions=p.decisions,cursor_at=p.cursor_at,started=coalesce(started,stamp)
     where book=bid and seat=me.seat;
 end if;
 head:=p.queue->0;
 if head is not null then
   select jsonb_agg(jsonb_build_object('label',v->>0,'effect',case when head->>0='roll' then null when v->2->>'mode'='public' then jsonb_build_object('body',v->2->>'body','to',v->2->'to') when v->2->>'mode'='hint' then jsonb_build_object('hint',true) else null end) order by i) into opts
     from jsonb_array_elements(head->2) with ordinality t(v,i);
   ans:=jsonb_build_object('threshold',p.target,'kind',head->>0,'name',head->>1,'options',opts,'turn',seq);
 end if;
 select coalesce(p.cast_snapshot,actors) into roster from chronicle.books where id=bid;
 return jsonb_build_object('steps',p.trail,'prompt',ans,'actors',roster,'decisions',p.decisions,
   'pos',p.cursor_at,'finished',p.finished);
end $$;
revoke all on function chronicle.play(text,jsonb) from public,anon;
notify pgrst, 'reload schema';
