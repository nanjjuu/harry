# 아스테린 마법학원 서버 버전 올리기

폴더 안 파일은 세 개예요.

- `index.html` 게임 본체
- `schema.sql` 서버 테이블과 접근 권한
- `설치안내.md` 이 문서

전부 무료 요금제로 돼요. 20분쯤 걸려요. 화면의 메뉴 이름은 서비스가 개편되면 조금 다를 수 있어요.

## 1. Supabase 프로젝트 만들기 (가입과 저장 담당)

1. https://supabase.com 에서 가입하고 New project를 만들어요. 지역은 Seoul이 가장 빨라요.
2. 왼쪽 메뉴 SQL Editor를 열고 `schema.sql` 내용을 통째로 붙여넣은 뒤 Run을 눌러요.
3. Authentication 메뉴의 Sign In / Providers에서 Email 항목을 열고 "Confirm email"을 꺼요.
   켜두면 가입할 때마다 확인 메일을 눌러야 하고, 무료 메일 발송은 시간당 몇 통으로 제한돼요.
4. Project Settings의 API (또는 API Keys) 화면에서 두 가지를 복사해요.
   - Project URL (`https://xxxx.supabase.co` 모양)
   - 공개 키: `sb_publishable_...` 로 시작하는 키, 없으면 `anon` `public` 키

`secret` 이나 `service_role` 키는 절대 쓰지 마세요. 그 키는 모든 데이터를 읽고 지울 수 있어요.

## 2. index.html에 연결 정보 넣기

`index.html`을 텍스트 편집기로 열고 `SUPABASE_URL` 을 검색해요. 아래 두 줄의 따옴표 안에 방금 복사한 값을 넣고 저장해요.

```
const SUPABASE_URL='https://xxxx.supabase.co';
const SUPABASE_KEY='sb_publishable_...';
```

저장한 파일을 더블클릭해서 브라우저로 열었을 때 이메일과 비밀번호 칸이 보이면 연결된 거예요.

## 3. 웹에 올리기

가장 쉬운 방법은 Netlify Drop이에요.

1. https://app.netlify.com/drop 을 열어요.
2. `index.html`이 들어 있는 폴더를 통째로 끌어다 놓아요.
3. 생긴 주소를 친구들에게 보내요. Netlify에 가입해 두어야 주소가 계속 유지돼요.

Vercel이나 Cloudflare Pages, GitHub Pages에 올려도 똑같이 돌아가요. 파일 하나짜리 정적 사이트라서요.

## 4. 친구들이 다 가입한 뒤

Supabase의 Authentication 설정에서 "Allow new users to sign up"을 끄면 더는 아무도 가입할 수 없어요. 3~4명만 쓰는 서버로 잠그는 방법이에요.

## 알아둘 점

- 세이브는 본인만 읽고 쓸 수 있어요. 학생 카드(이름, 기숙사, 학년, 점수)는 가입한 사람끼리만 보여요. 편지는 받는 사람만 읽어요.
- 랭킹과 친구 목록은 30초마다 새로 불러와요.
- 점수 계산은 각자 브라우저에서 해요. 마음먹으면 점수를 고칠 수 있는 구조라, 친구끼리 하는 용도에 맞춰져 있어요.
- 무료 Supabase 프로젝트는 일주일쯤 아무도 접속하지 않으면 잠들어요. 대시보드에서 다시 깨울 수 있어요.
- 비밀번호를 잊은 친구는 Supabase 대시보드의 Authentication, Users에서 서연 님이 다시 정해줄 수 있어요.

## 두 번째 설정: 칭호, 펫, 공지, 관리자 페이지

`schema-2-admin.sql` 내용을 Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 가장 먼저 가입한 계정이 관리자가 되고, 그 계정으로 로그인하면 아래 메뉴 맨 끝에 "관리"가 생겨요. 다른 사람을 관리자로 추가하는 방법은 파일 맨 아래 줄에 적혀 있어요.

## 같은 날짜로 흐르게 하기 (리얼타임제)

게임 속 하루는 실제 하루예요. 한국 시간 새벽 4시에 날이 바뀌고, 30일마다 모두 함께 한 학년씩 올라가요.

`schema-4-time.sql` 내용을 Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 서버 시각을 알려주는 함수가 생겨서, 기기 시계가 틀리거나 일부러 돌려도 날짜가 바뀌지 않아요. 이 파일을 실행하지 않으면 각자 기기 시계로 날짜를 계산해요.

개학일은 관리 화면의 게임 내용 편집에서 "규칙 · 수치"의 "학사 일정"으로 바꿀 수 있어요. 기본값은 2026년 12월 23일이에요.

## 운영자끼리 같은 대본 고치기

`schema-5-story.sql` 내용을 Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 이야기 작업실의 대본이 서버에 저장되고, 관리자 명단에 있는 사람끼리 함께 고칠 수 있어요. 다른 친구는 읽을 수 없어요. 두 번째 운영자를 관리자로 넣는 방법은 `schema-2-admin.sql` 맨 아래 줄에 있어요.

## 네 사람의 이야기와 운영실

아래 세 파일을 순서대로 Supabase SQL Editor에 통째로 붙여넣고 Run 하세요. 이미 실행한 파일은 건너뛰면 돼요.

1. `schema-6-chronicle.sql`: 네 자리 배정, 사명, 이야기 배포, 단서와 메모
2. `schema-7-studio.sql`: 운영실, 배포 버전, 일정, 단서 관리. 한 번만 실행하세요. 다시 실행하면 이미 있다는 오류가 나요.
3. `schema-8-campaign.sql`: 오늘의 기록, 줄거리, 비밀 쪽지, 공동 선택, 예언자 일보, 엔딩 회고. 여러 번 실행해도 괜찮아요.

3번은 운영실의 '공동 선택'에서도 복사할 수 있어요. 실행하기 전에는 이 기능들만 안 보이고 나머지는 그대로 돌아가요.
