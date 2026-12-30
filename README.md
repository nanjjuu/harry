# 아스테린 마법학원

친구 3~4명이 가입해서 같이 하는 마법학교 웹게임 프로토타입이에요.

- `index.html` 게임 본체 (파일 하나짜리 정적 사이트)
- `schema.sql` Supabase 테이블과 접근 권한
- `SETUP.md` 서버 설치 안내

Vercel에서 이 저장소를 Import하면 빌드 설정 없이 바로 게시돼요.

## 고친 뒤 확인하기

- `node qa.cjs` 게임 규칙 확인
- `node overlap.cjs` 화면마다 글자끼리 겹치는 곳이 없는지 PC, 태블릿, 폰 너비로 확인 (Playwright 필요). 효과와 알림이 모두 떠 있는 상태까지 봐요. 화면이나 CSS를 고쳤으면 꼭 돌려 주세요. `node overlap.cjs inq`처럼 한 화면만 볼 수도 있어요.

## 그림 출처

- 내 방의 벽, 바닥, 가구 도트(`cosy.png`)는 [Cosy Cabin 타일셋](https://marie-pepo.itch.io/cosy-cabin)에서 가져왔어요. 제작자는 Marie Pepo이고, 출처를 밝히면 개인·상업 용도로 자유롭게 쓰고 고칠 수 있어요. 타일셋 자체를 되파는 건 안 돼요.
- 개구리 초콜릿, 온갖 맛이 나는 젤리, 버터맥주, 호박 주스, 깃펜 아이템 도트(`items/`)는 먹티(SSEMIM)님이 배포한 도트예요. 상업적 이용과 리터칭(색 보정, 투시 수정)은 금지이고, 쓸 때 출처(먹티)를 밝혀야 해요. 크기 조절과 테두리 추가만 허용돼요.
- 바탕화면 사진 `castle.webp`: 프로젝트 주인이 제공한 성과 노을 사진을 가로로 돌려 그대로 썼어요. 사진 안의 글자와 서명은 원본 그대로 두었어요.
- 홈의 구름 위 학교 도트 그림 `art/school.webp`: 프로젝트 주인이 제공한 그림을 크기 그대로 썼어요. 같은 폴더의 열쇠, 회중시계, 모래시계, 깃펜, 밀랍 인장 도트는 이 프로젝트에서 직접 찍었고, `art/tour.png`는 `hall.webp`를 도트로 줄인 그림이에요.
- 배정식의 모자 `art/sorting-hat.webp`, 뒤로 비치는 성 `art/castle-cut.webp`, 떠다니는 악보 `art/sheet-*.webp`: 프로젝트 주인이 제공한 사진에서 배경만 투명하게 지웠어요. 원본 출처는 확인하지 못했어요.
- 수업 장소 그림 `art/class/`: 이미 쓰고 있던 배경 그림(`hall`, `dawn`, `dusk`, `dorm`, `winter`, `castle`, `room-*`, `art/lakeside`)의 일부를 잘라 만들었어요.
- 학교 지도의 바탕과 장소, 물건 도트 `art/map.png`, `art/places.png`, `art/loot.png`: 이 프로젝트에서 직접 그렸어요.
- 학교 지도 글꼴 [Galmuri11](https://github.com/quiple/galmuri): Lee Minseo 제작, SIL Open Font License 1.1 (`fonts/galmuri-OFL.txt`).
- 게임 글꼴(`type.css`에서 관리): 제목과 이야기는 조선일보명조체(조선일보사, `fonts/chosunilbo-myungjo.woff`), 버튼과 작은 글씨는 [Pretendard](https://github.com/orioncactus/pretendard)(길형진, SIL Open Font License 1.1, `fonts/pretendard-OFL.txt`)예요. Pretendard는 용량을 줄이려고 자주 쓰는 글자와 드문 글자로 나눴어요.
- 영어 제목은 Blacksword(Youssef Habchi, 개인 용도 무료)로 지정돼 있어요. 파일은 저장소에 없어서, 기기에 깔려 있지 않으면 Ephesis로 보여요.

## 이야기 작업실
관리자실의 '이야기 작업실'에서 대본을 써요. 주소 뒤에 `?story`를 붙이면 도서관 견본을 여는 부엉이가 나와요. `story.js`가 장면 재생과 대본 읽기, `story-desk.js`가 대본 쓰는 화면이에요. `story-sync.js`가 운영자끼리 대본을 맞추고 겹친 수정을 줄 단위로 합쳐요. 대본은 `schema-5-story.sql`로 만드는 서버 보관함에 저장되고 관리자만 읽어요. 이 설정을 실행하기 전에는 각자 브라우저에만 저장돼요. 진짜 대본은 누구나 내려받을 수 있는 저장소 파일에 넣지 마세요.

`chronicle.js`는 배포한 이야기를 읽는 수첩과 운영실, `chronicle-plus.js`는 오늘의 기록, 줄거리, 비밀 쪽지, 공동 선택, 예언자 일보, 엔딩 회고예요. 비밀은 서버(`schema-6`에서 `schema-8`)가 가려서 보내기 때문에 브라우저 개발자 도구로도 볼 수 없어요. `qa-chronicle.cjs`가 네 계정으로 권한과 비밀 유지를 확인해요.

## 화면 틀
`game.css`가 게임 화면의 틀이에요. 맨 위는 내 상태(이름, 성적, 날짜, 지갑), 맨 아래는 메뉴, 오른쪽(휴대폰은 위쪽 둘째 줄)은 편지·가방·제작·매점이고, 가운데에 학교 장면이나 창이 떠요. 다른 화면 CSS보다 뒤에 불러와야 해요. 홈 장면은 `index.html`의 `desktop()`이 그리고, 배경은 시간에 따라 아침, 저녁, 밤으로 바뀌어요. 관리자실의 '배경과 음악'에서 따로 정한 배경이 있으면 그걸 써요.

수업을 풀거나 결투하는 동안에는 메뉴와 창이 사라지고 장면이 화면을 꽉 채워요. 배경, 떠다니는 빛, 마법과 데미지 숫자는 `game.js`가 캔버스(`#fx`)에 그려요. 편지나 이야기처럼 읽고 쓰는 글과 버튼은 HTML에 남겨 뒀어요.
