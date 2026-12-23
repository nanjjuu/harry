-- 리얼타임제: 모든 학생이 같은 날짜를 쓰도록 서버 시각을 알려주는 함수예요.
-- Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 여러 번 실행해도 괜찮아요.
-- 이 함수가 없으면 게임은 각자 기기 시계로 날짜를 계산해요.

create or replace function public.server_now()
returns timestamptz
language sql
stable
as $$ select now() $$;

grant execute on function public.server_now() to authenticated;
