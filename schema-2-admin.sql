-- 아스테린 마법학원: 두 번째 설정 (칭호, 펫, 공지, 관리자)
-- schema.sql 을 이미 실행한 프로젝트의 SQL Editor에 통째로 붙여넣고 Run 하세요.

-- 학생 카드에 칭호와 펫 칸 추가
alter table public.players
  add column if not exists title text check (char_length(title) <= 20),
  add column if not exists pet   text check (char_length(pet) <= 20);

-- 관리자 명단: 본인이 관리자인지만 확인할 수 있다
create table if not exists public.admins (
  user_id uuid primary key references auth.users on delete cascade
);
alter table public.admins enable row level security;
drop policy if exists "see own admin row" on public.admins;
create policy "see own admin row" on public.admins for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.admins to authenticated;

-- 교장실 공지: 모두 읽고, 관리자만 쓰고 지운다
create table if not exists public.notices (
  id         uuid primary key default gen_random_uuid(),
  author     uuid not null default auth.uid() references auth.users on delete cascade,
  body       text not null check (char_length(body) between 1 and 300),
  created_at timestamptz default now()
);
alter table public.notices enable row level security;
drop policy if exists "read notices" on public.notices;
drop policy if exists "admin writes notice" on public.notices;
drop policy if exists "admin deletes notice" on public.notices;
create policy "read notices" on public.notices for select to authenticated using (true);
create policy "admin writes notice" on public.notices for insert to authenticated
  with check ((select auth.uid()) = author
    and exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "admin deletes notice" on public.notices for delete to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
grant select, insert, delete on public.notices to authenticated;

-- 편지에 "교장실 발송" 표시 추가: 관리자만 이 표시를 달 수 있다
-- (루멘, 기숙사 점수, 칭호 선물은 이 표시가 있는 편지에서만 인정된다)
alter table public.letters add column if not exists admin boolean not null default false;
drop policy if exists "send letter" on public.letters;
create policy "send letter" on public.letters for insert to authenticated
  with check ((select auth.uid()) = from_id
    and (admin = false
      or exists (select 1 from public.admins a where a.user_id = (select auth.uid()))));

-- 가장 먼저 가입한 계정을 관리자로 지정한다
insert into public.admins (user_id)
  select id from auth.users order by created_at limit 1
  on conflict do nothing;

-- 다른 사람을 관리자로 추가하려면 아래 줄의 이메일을 바꿔서 따로 실행하세요.
-- insert into public.admins (user_id) select id from auth.users where email = '친구이메일@example.com';
