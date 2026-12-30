-- 이야기 보관함: 운영자끼리만 읽고 고치는 대본을 담아요.
-- Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 여러 번 실행해도 괜찮아요.
-- 관리자 명단(schema-2-admin.sql)에 있는 사람만 읽고 쓸 수 있어요. 다른 친구에게는 한 줄도 내려가지 않아요.

create table if not exists public.story_docs (
  id         text primary key check (char_length(id) between 1 and 60),
  data       jsonb check (data is null or octet_length(data::text) < 400000), -- 비어 있으면 지운 이야기
  rev        integer not null default 1,
  updated_by uuid references auth.users on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.story_docs enable row level security;
drop policy if exists "admin reads story" on public.story_docs;
drop policy if exists "admin adds story" on public.story_docs;
drop policy if exists "admin edits story" on public.story_docs;
create policy "admin reads story" on public.story_docs for select to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "admin adds story" on public.story_docs for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
create policy "admin edits story" on public.story_docs for update to authenticated
  using (exists (select 1 from public.admins a where a.user_id = (select auth.uid())))
  with check (exists (select 1 from public.admins a where a.user_id = (select auth.uid())));
revoke all on public.story_docs from anon, authenticated;
grant select on public.story_docs to authenticated;
grant insert (id, data), update (data) on public.story_docs to authenticated;

-- 고칠 때마다 번호를 올려요. 둘이 동시에 고쳤는지 이 번호로 알아내요.
create or replace function public.story_docs_stamp() returns trigger language plpgsql set search_path = '' as $$
begin
  new.rev := case when tg_op = 'UPDATE' then old.rev + 1 else 1 end;
  new.updated_by := auth.uid();
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists story_docs_stamp on public.story_docs;
create trigger story_docs_stamp before insert or update on public.story_docs
  for each row execute function public.story_docs_stamp();

-- 함께 쓰는 운영자가 누구인지 운영자에게만 알려줘요.
create or replace function public.story_editors() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select a.user_id from public.admins a
  where exists (select 1 from public.admins b where b.user_id = auth.uid())
$$;
revoke all on function public.story_editors() from public, anon;
grant execute on function public.story_editors() to authenticated;

notify pgrst, 'reload schema';
