# CLAUDE.md — '말씀에서 천국까지' 프로젝트 규칙

이 파일은 Claude Code가 매 세션 시작 시 읽는 규칙이다. `SPEC.md`가 기능 기준, 이 파일이 작업 규칙이다.

## 반드시 지킬 것 (위반 금지)

1. **앱 코드에 AI/LLM 호출을 넣지 않는다.** Anthropic·OpenAI 등 SDK 설치 금지, 외부 API `fetch` 금지.
2. **성경 본문 텍스트를 직접 타이핑하거나 생성하지 않는다.** 본문은 반드시 `data/bible/*.json`에서만 읽는다. 기억으로 구절을 채워 넣지 말 것.
3. **카드 하나의 본문 범위는 최대 5절, 같은 장 안에서만.**
4. `content/cards/`의 카드 중 `reviewed: true`인 것만 앱에 노출한다.
5. 카드는 `content/drafts/`에 먼저 쓴다. `reviewed: true, reviewer: "auto"`로 바꿔 `content/cards/`로 옮기는 것은 **`npm run validate` 통과 + 작성자와 다른 서브에이전트의 검토 통과** 두 조건을 모두 만족할 때만 한다 (사람 검수 없음, 사용자 결정). 검토를 직접 작성한 맥락에서 스스로 하지 않는다.
6. 개역개정·쉬운성경 **평문** 데이터 파일은 `.gitignore`에 포함하고, 빌드 결과(`dist/`)에도 들어가지 않게 한다. 저장소·배포에는 비밀번호로 암호화한 `public/bible/*.enc`만 둔다. 본문은 사용자가 폰에서 비밀번호 입력 또는 '파일로 가져오기'로 넣는다 (SPEC 7.1). 비밀번호는 파일·코드·환경 변수 어디에도 저장하지 않는다.
7. 같은 구절을 여러 카테고리에 쓰는 것은 허용된다. 이때 카테고리마다 다른 적용을 `applications[].categories`로 붙인다.
8. 카드 후보는 `CANDIDATES.md` / `content/candidates.json`에 있다. 목록에 없는 구절로 카드를 만들 때는 먼저 사용자에게 확인한다.

## 카드 작성 규칙

- `CONTENT_GUIDE.md`를 먼저 읽고 따른다.
- `summary`: 본문에 나오는 주어·대상·행위만 사용. 80자 이내. 교리 용어, "~을 의미합니다", "~을 상징합니다" 금지.
- `applications[].lead`: "[본문 화자/인물]는 ~했습니다/말했습니다. 이 말씀대로 오늘 ~하십시오."
- `applications[].action`: 측정 가능한 행동 1개 (횟수·시간·대상·1회 실행 중 하나).
- 본문 내용과 직접 연결되지 않는 적용은 쓰지 않는다. 연결이 약하면 카드를 만들지 않는다.

## 작업 방식

- UI는 `design/DESIGN.md`의 토큰과 `design/mockup.html` 시안을 따른다. 색·크기를 임의로 바꾸지 않는다. 글꼴 Pretendard는 npm `pretendard`로 로컬 번들(CDN 금지).

- 기능 하나 끝날 때마다 `npm run validate && npm test` 실행 후 결과 보고.
- UI는 모바일(360px) 기준으로 먼저 만들고 PC(≥768px)에서 2단 확장.
- 글자 크기: 성경 본문 기본 18px, 그 외 읽는 글(해석·적용·안내문)은 16px 이상. 줄간격 1.7 이상 (읽기 앱).
- 새 의존성 추가 전에 이유를 한 줄로 설명하고 확인받는다.

## 명령어

- `npm run dev` — 개발 서버
- `npm run dev -- --host` — 같은 와이파이의 휴대폰에서 화면 확인
- `npm run build` → `dist/`를 GitHub Pages(`/word-to-heaven/` 하위 경로)에 배포. 빌드 시 `404.html` 자동 생성
- `npm run preview` → `http://localhost:4173/word-to-heaven/` 에서 배포본 확인 (개발 서버 `npm run dev`는 `/` 경로)
- `node scripts/make-icons.mjs` — `public/icons/*.svg`로 앱 아이콘 PNG 생성 (로컬 Chrome 사용, 아이콘을 바꿀 때만)
- `python3 scripts/import_bible.py <원본.txt|폴더> <출력.json> <krv|easy>` — 원본 txt → 앱 JSON 변환 (이미 변환 완료, 원본이 바뀔 때만 다시 실행)
- `npm run encrypt-bible` — `data/bible/{krv,easy}.json`을 비밀번호(실행 시 입력, 10자 이상)로 암호화해 `public/bible/*.enc` 생성 (PBKDF2-SHA256 → AES-256-GCM, 형식은 `src/lib/bibleCrypto.ts`). 비밀번호를 바꾸거나 본문이 바뀔 때만
- `npm run validate` — 카드 검증 (5절·글자 수·metric·참조 존재 여부)
- `npm test` — 단위 테스트
