-- 아스테린 마법학원: Supabase SQL Editor에 통째로 붙여넣고 Run 하세요.

create table public.saves (
  user_id  uuid primary key references auth.users on delete cascade,
  json     text not null check (char_length(json) < 200000),
  saved_at bigint not null default 0
);

create table public.players (
  user_id    uuid primary key references auth.users on delete cascade,
  name       text check (char_length(name) <= 12),
  house      text check (house in ('sol','noc','ver','tem')),
  year       int,
  pts        int,
  hair       int,
  skin       int,
  day        int,
  updated_at timestamptz default now()
);

create table public.letters (
  id         uuid primary key default gen_random_uuid(),
  to_id      uuid not null references auth.users on delete cascade,
  from_id    uuid not null references auth.users on delete cascade,
  from_name  text check (char_length(from_name) <= 12),
  body       text check (char_length(body) <= 300),
  gift       text check (char_length(gift) <= 20),
  created_at timestamptz default now()
);

alter table public.saves   enable row level security;
alter table public.players enable row level security;
alter table public.letters enable row level security;

-- 세이브: 본인 것만 읽고 쓴다
create policy "own save" on public.saves for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 학생 카드: 로그인한 사람은 모두 읽고, 본인 것만 쓴다
create policy "read players" on public.players for select to authenticated using (true);
create policy "insert own player" on public.players for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "update own player" on public.players for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- 편지: 본인 이름으로만 보내고, 받는 사람만 읽고 지운다
create policy "send letter" on public.letters for insert to authenticated
  with check ((select auth.uid()) = from_id);
create policy "read my letters" on public.letters for select to authenticated
  using ((select auth.uid()) = to_id);
create policy "delete my letters" on public.letters for delete to authenticated
  using ((select auth.uid()) = to_id);

-- 로그인한 사용자에게 테이블 접근을 허용한다 (실제 범위는 위의 정책이 제한한다)
grant select, insert, update, delete on public.saves, public.players, public.letters to authenticated;
