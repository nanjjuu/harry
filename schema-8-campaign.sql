-- 네 사람의 이야기에 붙는 기능: 오늘의 기록, 줄거리, 비밀 쪽지, 공동 선택, 예언자 일보, 엔딩 회고
-- schema-6, schema-7을 실행한 뒤 Supabase SQL Editor에 통째로 붙여넣고 Run 하세요.
-- 여러 번 실행해도 괜찮고, 기존 원고와 진행 기록은 바꾸지 않아요.
begin;
create table if not exists chronicle.book_notes(
 book bigint primary key references chronicle.books(id),
 hint text not null default '' check(length(hint)<=200),      -- 아직 안 열린 이야기의 안내. 비우면 존재를 숨겨요
 recap text not null default '' check(length(recap)<=2000),   -- 다 읽은 사람에게 보이는 줄거리
 lines jsonb not null default '{}'                            -- 고른 결과에 따라 덧붙는 줄거리 {결과 id: 글}
);
create table if not exists chronicle.whispers(
 id bigint generated always as identity primary key,
 sender int not null references chronicle.seats(seat), recipient int not null references chronicle.seats(seat),
 body text not null check(length(btrim(body)) between 1 and 500), token bigint references chronicle.tokens(id),
 anonymous boolean not null default false, sent timestamptz not null default now(), seen boolean not null default false,
 check(sender<>recipient)
);
create table if not exists chronicle.people(
 seat int references chronicle.seats(seat), about int references chronicle.seats(seat),
 body text not null default '' check(length(body)<=1000), primary key(seat,about)
);
create table if not exists chronicle.votes(
 id bigint generated always as identity primary key, title text not null check(length(btrim(title)) between 1 and 60),
 body text not null default '' check(length(body)<=1000), mode text not null check(mode in ('다수결','만장일치','대표','동시')),
 options jsonb not null, fallback int not null, rep int references chronicle.seats(seat), names boolean not null default false,
 closes timestamptz not null, made timestamptz not null default now(), closed timestamptz, winner int
);
create table if not exists chronicle.ballots(
 vote bigint references chronicle.votes(id) on delete cascade, seat int references chronicle.seats(seat),
 choice int not null, auto boolean not null default false, cast_at timestamptz not null default now(), primary key(vote,seat)
);
create table if not exists chronicle.papers(
 id bigint generated always as identity primary key, title text not null check(length(btrim(title)) between 1 and 60),
 body text not null check(length(btrim(body)) between 1 and 4000), published timestamptz not null default now()
);
create table if not exists chronicle.finale(
 singleton boolean primary key default true check(singleton), opened timestamptz, epilogue text not null default '' check(length(epilogue)<=4000)
);
insert into chronicle.finale default values on conflict do nothing;
alter table chronicle.tokens add column if not exists share boolean not null default true;
alter table chronicle.book_notes enable row level security;
alter table chronicle.whispers enable row level security;
alter table chronicle.people enable row level security;
alter table chronicle.votes enable row level security;
alter table chronicle.ballots enable row level security;
alter table chronicle.papers enable row level security;
alter table chronicle.finale enable row level security;
revoke all on all tables in schema chronicle from public, anon, authenticated;
create index if not exists ch_whisper on chronicle.whispers(recipient,sent);

-- 배포한 대본의 글자만 바꿔요. 연출 이름, 표정, 갈래 구조는 건드리지 않아요.
create or replace function chronicle.reword(steps jsonb, a text, b text) returns jsonb language sql immutable set search_path='' as $$
 select coalesce(jsonb_agg(case s->>0
   when 'say' then jsonb_set(s,'{3}',to_jsonb(replace(s->>3,a,b)))
   when 'note' then jsonb_set(s,'{1}',to_jsonb(replace(s->>1,a,b)))
   when 'title' then jsonb_set(jsonb_set(s,'{1}',to_jsonb(replace(coalesce(s->>1,''),a,b))),'{2}',to_jsonb(replace(coalesce(s->>2,''),a,b)))
   when 'pick' then jsonb_set(s,'{2}',(select jsonb_agg(jsonb_set(jsonb_set(o,'{0}',to_jsonb(replace(o->>0,a,b))),'{1}',chronicle.reword(o->1,a,b)) order by j) from jsonb_array_elements(s->2) with ordinality q(o,j)))
   when 'roll' then jsonb_set(s,'{2}',(select jsonb_agg(jsonb_set(o,'{1}',chronicle.reword(o->1,a,b)) order by j) from jsonb_array_elements(s->2) with ordinality q(o,j)))
   else s end order by i),'[]') from jsonb_array_elements(steps) with ordinality t(s,i)
$$;

-- 모두 골랐거나 마감이 지난 공동 선택을 마무리하고, 결과에 걸린 단서를 나눠 줘요.
create or replace function chronicle.tally() returns void language plpgsql set search_path='' as $$
declare v chronicle.votes%rowtype; w int; n int; best int; ties int;
begin
 if (select paused from chronicle.calendar) then return; end if;
 for v in select * from chronicle.votes where closed is null order by id for update loop
   select count(*) into n from chronicle.ballots where vote=v.id;
   if v.closes>now() and not (n=4 or (v.mode='대표' and exists(select from chronicle.ballots where vote=v.id and seat=v.rep))) then continue; end if;
   w:=v.fallback;
   if v.mode='동시' then
     insert into chronicle.ballots(vote,seat,choice,auto) select v.id,seat,v.fallback,true from chronicle.seats on conflict do nothing;
     insert into chronicle.gifts(seat,token) select b.seat,(v.options->b.choice->>'token')::bigint from chronicle.ballots b
       where b.vote=v.id and v.options->b.choice->>'token' is not null on conflict do nothing;
     w:=null;
   else
     if v.mode='대표' then select coalesce((select choice from chronicle.ballots where vote=v.id and seat=v.rep),v.fallback) into w;
     elsif v.mode='만장일치' then
       if n=4 and (select count(distinct choice) from chronicle.ballots where vote=v.id)=1 then select choice into w from chronicle.ballots where vote=v.id limit 1; end if;
     else
       select max(c) into best from (select count(*) c from chronicle.ballots where vote=v.id group by choice) q;
       select count(*) into ties from (select from chronicle.ballots where vote=v.id group by choice having count(*)=best) q;
       if ties=1 then select choice into w from chronicle.ballots where vote=v.id group by choice having count(*)=best; end if;
     end if;
     if v.options->w->>'token' is not null then
       insert into chronicle.gifts(seat,token) select seat,(v.options->w->>'token')::bigint from chronicle.seats on conflict do nothing;
     end if;
   end if;
   update chronicle.votes set closed=now(),winner=w where id=v.id;
 end loop;
end $$;

create or replace function chronicle.campaign(op text, arg jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); admin_ok boolean; me int; stamp timestamptz:=now(); v chronicle.votes%rowtype; bid bigint; n int; x jsonb; over boolean;
begin
 if u is null then raise exception '로그인이 필요합니다.'; end if;
 select exists(select from public.admins where user_id=u) into admin_ok;
 select seat into me from chronicle.seats where player=u;
 if op in ('today','desk','vote') then perform chronicle.tally(); end if;
 select opened is not null into over from chronicle.finale;

 if op in ('desk','booknote','ask','askend','askdrop','share','paper','paperdrop','finale','reword') then
   if not admin_ok then raise exception '운영자 전용입니다.'; end if;
   if op='desk' then
     return jsonb_build_object(
      'notes',coalesce((select jsonb_object_agg(book,to_jsonb(b)-'book') from chronicle.book_notes b),'{}'),
      'share',coalesce((select jsonb_object_agg(id,share) from chronicle.tokens),'{}'),
      'papers',coalesce((select jsonb_agg(to_jsonb(p) order by id desc) from chronicle.papers p),'[]'),
      'finale',(select to_jsonb(f)-'singleton' from chronicle.finale f),
      'whispers',(select count(*) from chronicle.whispers where sent>stamp-interval '7 days'),
      -- 운영자는 이야기를 이어 써야 해서 선택, 쪽지, 단서의 실제 보낸 사람까지 모두 봐요. 개인 메모만 빼요
      'log',jsonb_build_object(
       'moves',coalesce((select jsonb_agg(jsonb_build_object('seat',a.seat,'book',b.title,'label',d->>'label','dice',d->'dice','time',d->>'time') order by d->>'time' desc)
         from chronicle.pages a join chronicle.books b on b.id=a.book cross join jsonb_array_elements(a.decisions) d),'[]'),
       'flows',coalesce((select jsonb_agg(jsonb_build_object('from',q.sender,'to',q.recipient,'body',q.body,'clue',q.clue,'anon',q.anon,'kind',q.kind,'time',q.at) order by q.at desc) from (
         select sender,recipient,body,null::text clue,anonymous anon,'단서' kind,received at from chronicle.clues where not revoked
         union all select w.sender,w.recipient,w.body,k.body,w.anonymous,'쪽지',w.sent from chronicle.whispers w left join chronicle.tokens k on k.id=w.token) q),'[]'),
       'picks',coalesce((select jsonb_agg(jsonb_build_object('vote',vote,'seat',seat,'choice',choice,'auto',auto) order by vote desc,seat) from chronicle.ballots),'[]')),
      'votes',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('voted',array(select seat from chronicle.ballots where vote=q.id and not auto order by seat)) order by q.id desc) from chronicle.votes q),'[]'),
      'why',coalesce((select jsonb_agg(jsonb_build_object('book',a.book,'seat',a.seat,'why',
         case when b.held then '배포가 중지됨' when c.paused then '진행을 쉬는 중' when b.release_at>stamp then '공개 시각 전'
          when b.prior is not null and not exists(select from chronicle.pages h where h.book=b.prior and h.seat=a.seat and h.finished is not null) then '앞 이야기를 아직 다 안 읽음'
          when b.need is not null and not exists(select from chronicle.pages h where h.book=b.prior and h.seat=a.seat and h.decisions @> jsonb_build_array(jsonb_build_object('id',b.need)))
            then '앞 이야기에서 다른 쪽을 골랐음'
          when (b.required is not null and not exists(select from chronicle.gifts g where g.seat=a.seat and g.token=b.required)
              and not exists(select from chronicle.clues k where k.recipient=a.seat and k.token=b.required and not k.revoked)) then '필요한 단서가 아직 없음'
          else '정해 둔 장소나 시간대에 들르면 열림' end)) from chronicle.pages a join chronicle.books b on b.id=a.book cross join chronicle.calendar c where a.available is null),'[]'));
   elsif op='booknote' then
     insert into chronicle.book_notes(book,hint,recap,lines) values((arg->>'book')::bigint,btrim(coalesce(arg->>'hint','')),btrim(coalesce(arg->>'recap','')),coalesce(arg->'lines','{}'))
      on conflict(book) do update set hint=excluded.hint,recap=excluded.recap,lines=excluded.lines;
   elsif op='ask' then
     n:=coalesce(jsonb_array_length(arg->'options'),0);
     if (select count(*) from chronicle.seats)<>4 then raise exception '먼저 네 자리를 배정하세요.'; end if;
     if n not between 2 and 6 or exists(select from jsonb_array_elements(arg->'options') o where coalesce(length(btrim(o->>'text')),0) not between 1 and 80 or length(o->>'result')>500) then raise exception '고를 말을 2개에서 6개까지 적어 주세요.'; end if;
     if (arg->>'fallback')::int not between 0 and n-1 then raise exception '기본 결과를 골라 주세요.'; end if;
     if (arg->>'closes')::timestamptz<=stamp then raise exception '마감은 지금보다 뒤여야 합니다.'; end if;
     if arg->>'mode'='대표' and arg->>'rep' is null then raise exception '대표를 골라 주세요.'; end if;
     insert into chronicle.votes(title,body,mode,options,fallback,rep,names,closes) values(btrim(arg->>'title'),coalesce(arg->>'body',''),arg->>'mode',arg->'options',
       (arg->>'fallback')::int,case when arg->>'mode'='대표' then (arg->>'rep')::int end,coalesce((arg->>'names')::boolean,false),(arg->>'closes')::timestamptz) returning id into bid;
     return to_jsonb(bid);
   elsif op='askend' then
     update chronicle.votes set closes=coalesce((arg->>'closes')::timestamptz,stamp) where id=(arg->>'id')::bigint and closed is null;
     if not found then raise exception '이미 끝난 선택입니다.'; end if;
     perform chronicle.tally();
   elsif op='askdrop' then
     delete from chronicle.votes where id=(arg->>'id')::bigint and closed is null;
     if not found then raise exception '이미 끝난 선택은 지울 수 없습니다.'; end if;
   elsif op='share' then
     update chronicle.tokens set share=(arg->>'share')::boolean where id=(arg->>'token')::bigint;
   elsif op='paper' then
     if arg->>'id' is null then insert into chronicle.papers(title,body) values(btrim(arg->>'title'),btrim(arg->>'body'));
     else update chronicle.papers set title=btrim(arg->>'title'),body=btrim(arg->>'body') where id=(arg->>'id')::bigint; end if;
   elsif op='paperdrop' then
     delete from chronicle.papers where id=(arg->>'id')::bigint;
   elsif op='finale' then
     update chronicle.finale set epilogue=coalesce(arg->>'epilogue',epilogue),
      opened=case when arg->>'open'='true' then coalesce(opened,stamp) when arg->>'open'='false' then null else opened end;
   elsif op='reword' then
     if length(coalesce(arg->>'from',''))<1 or arg->>'to' is null then raise exception '찾을 말을 적어 주세요.'; end if;
     with done as (update chronicle.pages p set queue=chronicle.reword(p.queue,arg->>'from',arg->>'to'),trail=chronicle.reword(p.trail,arg->>'from',arg->>'to')
       where book=(arg->>'book')::bigint and (chronicle.reword(p.queue,arg->>'from',arg->>'to')<>p.queue or chronicle.reword(p.trail,arg->>'from',arg->>'to')<>p.trail) returning 1)
      select count(*) into n from done;
     if n=0 then raise exception '배포된 이야기에서 그 말을 찾지 못했습니다.'; end if;
     return to_jsonb(n);
   end if;
   return 'true';
 end if;

 if me is null then
   if op='today' then return '{"unassigned":true}'; end if;
   raise exception '참가자가 아닙니다.';
 end if;
 if op='today' then
   return jsonb_build_object('me',me,'seats',(select jsonb_agg(jsonb_build_object('seat',seat,'name',role_name) order by seat) from chronicle.seats),
    'whispers',(select count(*) from chronicle.whispers where recipient=me and not seen),
    'hints',coalesce((select jsonb_agg(k.hint order by b.id) from chronicle.pages a join chronicle.books b on b.id=a.book join chronicle.book_notes k on k.book=b.id
      where a.seat=me and a.available is null and k.hint<>'' and not b.held and not (select paused from chronicle.calendar)
       and (b.prior is null or exists(select from chronicle.pages h where h.seat=me and h.book=b.prior and h.finished is not null and (b.need is null or h.decisions @> jsonb_build_array(jsonb_build_object('id',b.need)))))),'[]'),
    'votes',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'title',q.title,'body',q.body,'mode',q.mode,'closes',q.closes,'closed',q.closed,'winner',q.winner,'rep',q.rep,'names',q.names,
       'options',(select jsonb_agg(o->>'text' order by i) from jsonb_array_elements(q.options) with ordinality t(o,i)),
       'count',(select count(*) from chronicle.ballots where vote=q.id and not auto),'mine',(select choice from chronicle.ballots where vote=q.id and seat=me),
       'auto',(select auto from chronicle.ballots where vote=q.id and seat=me),
       'result',case when q.closed is not null then q.options->coalesce(q.winner,(select choice from chronicle.ballots where vote=q.id and seat=me))->>'result' end,
       'picks',case when q.closed is not null and q.names then (select jsonb_agg(jsonb_build_object('seat',seat,'choice',choice,'auto',auto) order by seat) from chronicle.ballots where vote=q.id) end) order by q.id desc)
      from chronicle.votes q),'[]'),
    'papers',coalesce((select jsonb_agg(jsonb_build_object('id',id,'title',title,'published',published) order by id desc) from chronicle.papers),'[]'),
    'over',over);
 elsif op='vote' then
   select * into v from chronicle.votes where id=(arg->>'id')::bigint for update;
   if not found or v.closed is not null then raise exception '이미 끝난 선택입니다.'; end if;
   if (select paused from chronicle.calendar) then raise exception '진행이 일시 정지됐어요.'; end if;
   if v.mode='대표' and v.rep<>me then raise exception '이번에는 대표만 고를 수 있어요.'; end if;
   n:=(arg->>'choice')::int;
   if n is null or n<0 or n>=jsonb_array_length(v.options) then raise exception '없는 선택입니다.'; end if;
   insert into chronicle.ballots(vote,seat,choice) values(v.id,me,n) on conflict(vote,seat) do update set choice=excluded.choice,cast_at=stamp;
   perform chronicle.tally();
 elsif op='issue' then
   return (select to_jsonb(p) from chronicle.papers p where id=(arg->>'id')::bigint);
 elsif op='whisper' then
   n:=(arg->>'to')::int; bid:=(arg->>'token')::bigint;
   if n is null or n=me or not exists(select from chronicle.seats where seat=n) then raise exception '받을 친구를 골라 주세요.'; end if;
   if (select count(*) from chronicle.whispers where sender=me and sent>stamp-interval '1 day')>=20 then raise exception '하루에 쪽지는 20통까지 보낼 수 있어요.'; end if;
   if bid is not null and not exists(select from chronicle.tokens t where t.id=bid and t.share and (exists(select from chronicle.gifts where seat=me and token=bid)
      or exists(select from chronicle.clues where recipient=me and token=bid and not revoked))) then raise exception '건넬 수 없는 단서입니다.'; end if;
   insert into chronicle.whispers(sender,recipient,body,token,anonymous,sent) values(me,n,btrim(arg->>'body'),bid,coalesce((arg->>'anon')::boolean,false),stamp);
   if bid is not null then insert into chronicle.gifts(seat,token,received,seen) values(n,bid,stamp,true) on conflict do nothing; end if;
 elsif op='heard' then
   update chronicle.whispers set seen=true where recipient=me and not seen;
 elsif op='about' then
   for x in select * from jsonb_array_elements(coalesce(arg->'items','[]')) loop
     if (x->>'seat')::int<>me then insert into chronicle.people(seat,about,body) values(me,(x->>'seat')::int,coalesce(x->>'body',''))
       on conflict(seat,about) do update set body=excluded.body; end if;
   end loop;
 elsif op='journal' then
   return jsonb_build_object(
    'people',coalesce((select jsonb_object_agg(about,body) from chronicle.people where seat=me),'{}'),
    'whispers',coalesce((select jsonb_agg(jsonb_build_object('mine',w.sender=me,'who',case when w.sender=me then w.recipient when w.anonymous then null else w.sender end,'anon',w.anonymous,
       'body',w.body,'clue',t.body,'time',w.sent,'new',w.recipient=me and not w.seen) order by w.id desc)
      from chronicle.whispers w left join chronicle.tokens t on t.id=w.token where w.sender=me or w.recipient=me),'[]'),
    'mygifts',coalesce((select jsonb_agg('g'||g.token) from chronicle.gifts g where g.seat=me and exists(select from chronicle.whispers w where w.recipient=me and w.token=g.token and w.sent=g.received)),'[]'),
    'tokens',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'body',t.body) order by t.id) from chronicle.tokens t where t.share and (exists(select from chronicle.gifts where seat=me and token=t.id)
       or exists(select from chronicle.clues where recipient=me and token=t.id and not revoked))),'[]'),
    'books',coalesce((select jsonb_agg(jsonb_build_object('title',b.title,'finished',a.finished,
       'recap',case when a.finished is not null then coalesce(k.recap,'') end,
       'moves',(select coalesce(jsonb_agg(jsonb_build_object('label',d->>'label','dice',d->'dice','time',d->>'time','more',coalesce(k.lines->>(d->>'id'),'')) order by i),'[]') from jsonb_array_elements(a.decisions) with ordinality t(d,i))) order by a.started)
      from chronicle.pages a join chronicle.books b on b.id=a.book left join chronicle.book_notes k on k.book=b.id where a.seat=me and a.started is not null and not b.held),'[]'));
 elsif op='reveal' then
   if not over then raise exception '아직 엔딩이 열리지 않았어요.'; end if;
   return jsonb_build_object('epilogue',(select epilogue from chronicle.finale),
    'seats',(select jsonb_agg(jsonb_build_object('name',role_name,'first',mission,'goals',coalesce((select jsonb_agg(jsonb_build_object('body',body,'stage',stage) order by id) from chronicle.goals g where g.seat=s.seat),'[]')) order by seat) from chronicle.seats s),
    'moves',coalesce((select jsonb_agg(jsonb_build_object('name',s.role_name,'book',b.title,'label',d->>'label','dice',d->'dice','time',d->>'time') order by d->>'time')
      from chronicle.pages a join chronicle.books b on b.id=a.book join chronicle.seats s on s.seat=a.seat cross join jsonb_array_elements(a.decisions) d),'[]'),
    'flows',coalesce((select jsonb_agg(jsonb_build_object('from',f.role_name,'to',t.role_name,'body',q.body,'clue',q.clue,'anon',q.anon,'time',q.at) order by q.at) from (
      select sender,recipient,body,null::text clue,anonymous anon,received at from chronicle.clues where sender<>recipient
      union all select w.sender,w.recipient,w.body,k.body,w.anonymous,w.sent from chronicle.whispers w left join chronicle.tokens k on k.id=w.token) q
      join chronicle.seats f on f.seat=q.sender join chronicle.seats t on t.seat=q.recipient),'[]'),
    'votes',coalesce((select jsonb_agg(jsonb_build_object('title',q.title,'winner',q.options->q.winner->>'text','picks',(select jsonb_agg(jsonb_build_object('name',s.role_name,'text',q.options->b.choice->>'text','auto',b.auto) order by b.seat)
      from chronicle.ballots b join chronicle.seats s on s.seat=b.seat where b.vote=q.id)) order by q.id) from chronicle.votes q where q.closed is not null),'[]'),
    'missed',coalesce((select jsonb_agg(jsonb_build_object('book',b.title,'label',c->>'label') order by b.id) from chronicle.books b cross join jsonb_array_elements(b.catalog) c
      where not exists(select from chronicle.pages a where a.book=b.id and a.decisions @> jsonb_build_array(jsonb_build_object('id',c->>'id')))),'[]'),
    'unread',coalesce((select jsonb_agg(b.title order by b.id) from chronicle.books b where not exists(select from chronicle.pages a where a.book=b.id and a.started is not null)),'[]'));
 else raise exception '잘못된 요청입니다.';
 end if;
 return 'true';
end $$;
revoke all on function chronicle.reword(jsonb,text,text),chronicle.tally(),chronicle.campaign(text,jsonb) from public,anon,authenticated;
grant execute on function chronicle.campaign(text,jsonb) to authenticated;
create or replace function public.chronicle_campaign(op text, arg jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$ select chronicle.campaign(op,arg) $$;
revoke all on function public.chronicle_campaign(text,jsonb) from public,anon;
grant execute on function public.chronicle_campaign(text,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
