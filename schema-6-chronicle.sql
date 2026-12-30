-- 네 사람의 이야기. 기존 players, admins와 로그인 계정을 사용합니다.
-- Supabase SQL Editor에서 한 번 실행합니다. 기존 대본과 저장 파일은 바꾸지 않습니다.
begin;
create schema if not exists chronicle;
revoke all on schema chronicle from public, anon, authenticated;
create table if not exists chronicle.seats (
 seat int primary key check (seat between 1 and 4), player uuid unique not null references auth.users(id),
 role_name text unique not null, mission text not null check(length(btrim(mission)) between 1 and 2000),
 opened boolean not null default false, memo text not null default '' check(length(memo)<=4000)
);
create table if not exists chronicle.books (
 id bigint generated always as identity primary key, title text unique not null check(length(btrim(title)) between 1 and 60),
 release_at timestamptz not null, phase text not null, place text not null,
 prior bigint references chronicle.books(id), need text, clue text, actors jsonb not null
);
create table if not exists chronicle.pages (
 book bigint references chronicle.books(id), seat int references chronicle.seats(seat),
 queue jsonb not null, trail jsonb not null default '[]', decisions jsonb not null default '[]',
 available timestamptz, started timestamptz, finished timestamptz, cursor_at int not null default 0,
 primary key(book,seat)
);
create table if not exists chronicle.clues (
 book bigint not null, sender int not null, turn_no int not null, recipient int references chronicle.seats(seat),
 body text not null check(length(body) between 1 and 500), received timestamptz default now(), seen boolean default false,
 primary key(book,sender,turn_no,recipient), foreign key(book,sender) references chronicle.pages(book,seat)
);
revoke all on all tables in schema chronicle from public, anon, authenticated;

-- Only a player's own path through an immutable script is returned.
create or replace function chronicle.play(op text, arg jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); admin_ok boolean; me chronicle.seats%rowtype; p chronicle.pages%rowtype;
 x jsonb; roster jsonb; opts jsonb; item jsonb; head jsonb; ans jsonb; dest int;
 bid bigint; prev bigint; idx int; seq int; dice int; label text; extra text; pos int; stamp timestamptz:=now();
begin
 if u is null then raise exception '로그인이 필요합니다.'; end if;
 select exists(select from public.admins where user_id=u) into admin_ok;
 if op in ('bind','publish','manage') and not admin_ok then raise exception '운영자 전용입니다.'; end if;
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
   end loop;
   return 'true';
 end if;
 select * into me from chronicle.seats where player=u;
 if op='manage' then
   return jsonb_build_object('slots',coalesce((select jsonb_agg(jsonb_build_object('id',player,'name',role_name) order by seat) from chronicle.seats),'[]'),
     'titles',coalesce((select jsonb_agg(title order by id) from chronicle.books),'[]'));
 end if;
 if op='publish' then
   if (select count(*) from chronicle.seats)<>4 or jsonb_array_length(arg->'scripts') is distinct from 4
      or jsonb_typeof(arg->'actors') is distinct from 'array' or octet_length(arg::text)>2000000 then
      raise exception '네 역할과 대본 크기를 확인하세요.'; end if;
   if nullif(arg->>'after','') is not null then
     select id into prev from chronicle.books where title=arg->>'after';
     if prev is null then raise exception '먼저 볼 이야기를 먼저 배포하세요.'; end if;
   elsif nullif(arg->>'need','') is not null then raise exception '선행 이야기를 지정하세요.'; end if;
   insert into chronicle.books(title,release_at,phase,place,prior,need,clue,actors)
    values(btrim(arg->>'title'),coalesce((arg->>'release')::timestamptz,stamp),arg->>'phase',arg->>'place',
      prev,nullif(arg->>'need',''),nullif(arg->>'clue',''),arg->'actors') returning id into bid;
   for idx in 1..4 loop
     x:=arg->'scripts'->(idx-1);
     if x='null'::jsonb then continue; end if;
     if jsonb_typeof(x)<>'array' or jsonb_array_length(x)=0 or (arg->'actors'->(idx-1)->>'name') is distinct from
       (select role_name from chronicle.seats where seat=idx) then raise exception '배역과 대본을 확인하세요.'; end if;
     if prev is not null and not exists(select from chronicle.pages where book=prev and seat=idx) then
       raise exception '선행 편을 볼 수 없는 학생입니다. 전달 단서 조건을 사용하세요.'; end if;
     insert into chronicle.pages(book,seat,queue) values(bid,idx,x);
   end loop;
   if not exists(select from chronicle.pages where book=bid) then raise exception '대상이 없습니다.'; end if;
   return to_jsonb(bid);
 end if;
 if me.seat is null then
   if op='list' then return '{"unassigned":true}'; end if;
   raise exception '참가자가 아닙니다.';
 end if;
 if op='list' then
   -- School location and time are game context, never used to identify a reader.
   update chronicle.pages a set available=stamp from chronicle.books b
   where a.book=b.id and a.seat=me.seat and a.available is null and b.release_at<=stamp
     and (b.phase='' or b.phase=arg->>'phase')
     and (b.place='' or b.place=arg->>'place' or (b.place='수업 뒤' and arg->>'classDone'='true'))
     and (b.prior is null or exists(select from chronicle.pages h where h.seat=me.seat and h.book=b.prior
       and h.finished is not null and (b.need is null or h.decisions @> jsonb_build_array(jsonb_build_object('label',b.need)))))
     and (b.clue is null or exists(select from chronicle.clues c where c.recipient=me.seat and c.body=b.clue));
   return jsonb_build_object('seat',me.seat,'opened',me.opened,
    'unread',(select count(*) from chronicle.clues where recipient=me.seat and not seen),
    'books',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'title',b.title,'started',a.started,
      'finished',a.finished) order by b.id) from chronicle.pages a join chronicle.books b on b.id=a.book
      where a.seat=me.seat and a.available is not null),'[]'));
 elsif op='mission' then
   update chronicle.seats set opened=true where player=u;
   return to_jsonb(me.mission);
 elsif op='memo' then
   update chronicle.seats set memo=arg->>'text' where player=u; return 'true';
 elsif op='notes' then
   return jsonb_build_object('memo',me.memo,'clues',coalesce((select jsonb_agg(jsonb_build_object(
    'from',s.role_name,'to',t.role_name,'body',c.body,'time',c.received,'mine',c.sender=me.seat,'new',not c.seen and c.recipient=me.seat,
    'id',c.book,'turn',c.turn_no,'sender',c.sender) order by c.received desc)
    from chronicle.clues c join chronicle.seats s on s.seat=c.sender join chronicle.seats t on t.seat=c.recipient
    where c.recipient=me.seat or c.sender=me.seat),'[]'));
 elsif op='seen' then
   update chronicle.clues c set seen=true where recipient=me.seat and exists(select from jsonb_array_elements(arg->'items') j
    where c.book=(j->>'id')::bigint and c.sender=(j->>'sender')::int and c.turn_no=(j->>'turn')::int);
   return 'true';
 end if;
 if op not in ('read','decide','mark','finish') or op is null then raise exception '잘못된 요청입니다.'; end if;
 bid:=(arg->>'book')::bigint;
 select * into p from chronicle.pages where book=bid and seat=me.seat and available is not null for update;
 if not found then raise exception '아직 열리지 않은 이야기입니다.'; end if;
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
     dice:=1+floor(random()*100)::int; idx:=case when dice<=50 then 0 else 1 end;
     label:=(head->>1)||' 판정 '||case when idx=0 then '성공' else '실패' end;
   elsif head->>0='pick' then
     idx:=(arg->>'index')::int;
     if idx is null or idx<0 or idx>=jsonb_array_length(head->2) then raise exception '없는 선택입니다.'; end if;
     label:=head->2->idx->>0;
   else raise exception '선택할 차례가 아닙니다.'; end if;
   item:=head->2->idx;
   x:=jsonb_build_object('label',label,'dice',dice,'time',stamp);
   p.decisions:=p.decisions||jsonb_build_array(x);
   p.cursor_at:=jsonb_array_length(p.trail);
   p.trail:=p.trail||jsonb_build_array(jsonb_build_array('note',case when dice is null then '내 선택 · '||label else label||' · '||dice||'/100' end));
   p.queue:=(item->1)||(p.queue-0);
   -- Only the publisher's explicitly prepared excerpt can leave this path.
   dest:=(item->2->>'to')::int; extra:=item->2->>'body';
   if dest is not null and nullif(extra,'') is not null then
     insert into chronicle.clues(book,sender,turn_no,recipient,body)
       select bid,me.seat,seq,seat,extra from chronicle.seats
       where (dest=0 and seat<>me.seat) or seat=dest or (dest=-1 and seat=me.seat);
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
   update chronicle.pages set queue=p.queue,trail=p.trail,decisions=p.decisions,cursor_at=p.cursor_at,started=coalesce(started,stamp)
     where book=bid and seat=me.seat;
 end if;
 head:=p.queue->0;
 if head is not null then
   select jsonb_agg(jsonb_build_object('label',v->>0,'effect',case when head->>0='roll' then null else v->2 end) order by i) into opts
     from jsonb_array_elements(head->2) with ordinality t(v,i);
   ans:=jsonb_build_object('kind',head->>0,'name',head->>1,'options',opts,'turn',seq);
 end if;
 select actors into roster from chronicle.books where id=bid;
 return jsonb_build_object('steps',p.trail,'prompt',ans,'actors',roster,'decisions',p.decisions,
   'pos',p.cursor_at,'finished',p.finished);
end $$;
revoke all on function chronicle.play(text,jsonb) from public, anon;
grant usage on schema chronicle to authenticated;
grant execute on function chronicle.play(text,jsonb) to authenticated;
alter table chronicle.seats enable row level security;
alter table chronicle.books enable row level security;
alter table chronicle.pages enable row level security;
alter table chronicle.clues enable row level security;
create index if not exists ch_recipient on chronicle.clues(recipient,received);
create index if not exists ch_reader on chronicle.pages(seat,book);
create index if not exists ch_prior on chronicle.books(prior);
create or replace function public.chronicle_play(op text, arg jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
 select chronicle.play(op,arg);
$$;
revoke all on function public.chronicle_play(text,jsonb) from public, anon;
grant execute on function public.chronicle_play(text,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
