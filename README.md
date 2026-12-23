# AI Study Hub

**🌐 배포: https://repairer5812.github.io/ai-study-hub/**

다과목 학습 허브 · 복습 노트 · 모의고사 · 주차별 확인문제 · 실시간 랭킹

> SW AI 융합정보대학원 61기 최경찬 · repairer5812@gmail.com

## 과목

| 과목 | 복습 노트 | 정기고사 | 주차별 확인문제 |
|------|---------|---------|----------------|
| 🤖 기계학습 | ✅ 1~7, 9~13주차 | ✅ 중간 5세트(150) · 기말 5세트(130) | ✅ 9~13주차 |
| 💻 딥러닝 | ✅ 1~10주차 + 예상문제·모범답안 | ✅ 중간 서술형 8세트 | ✅ 8주차 |
| 📊 자료구조 | ✅ 1~12차시 + 기말 INDEX | 중간 4세트 · 기말 준비 중 | ✅ 9~12차시 |
| 🔒 인공지능 보안기술 | ✅ 2~14강 통합 노트 · 도식 6 · 비교표 5 | 핵심 예상 문제 12선 (자가 점검) | 없음 |
| 📈 통계적학습개론 (2026-2) | 개념 지도 56개, 01~08강 장표와 쪽별 해설 | 중간고사 모의시험 1회(90분, 100점): 과제 1·2와 출제 예고·강조 중심 14문항 | 주제별 문제 35문항 |
| 📄 텍스트마이닝 | ✅ 중간 1~8강 · 기말 9~13강 통합 노트 | 중간 모의고사 40 + 서술형 10 · 기말 예상문제(Plackett–Luce Top-K 포함) | 보강 객관식 16문항 |

## 시험 갈래 (독립 점수 트랙)

- **정기고사 (중간/기말)** — 한 세트 전체 풀이, 세트별 랭킹 집계.
- **주차별 확인문제** — 주차 단위 객관식 20문제, 주차별 별도 점수·랭킹.
  · LocalStorage 키: `${prefix}:weekly:best:w${week}` 등으로 자동 격리.
  · Firebase 컬렉션: `leaderboards/${subjectId}_weekly_w${week}/entries`.

## 화면 구조

```
index.html                          ← 허브 (과목 카드 4개)
├─ subject.html?s=ml                ← 과목 랜딩 (정기고사 + 주차별 확인문제 그리드)
├─ review.html?s=ml&w=…             ← 주차별 복습 뷰어 (marked + KaTeX, 체크박스 저장)
├─ exam.html?s=ml&set=1             ← 정기고사 풀이
├─ exam.html?s=ml&kind=weekly&w=9   ← 주차별 확인문제 풀이
└─ result.html?…                    ← 결과·랭킹·오답 복기 (kind 파라미터로 분기)
```

## 주요 기능

### 학습 (복습)
- **주차별 md 뷰어**: 사이드바 + 본문 2단 구조
- **마크다운 렌더**: `marked.js` (GFM·체크박스)
- **수식 렌더**: `KaTeX` auto-render (`$...$`, `$$...$$`)
- **체크박스 진행도**: 각 문서의 체크리스트를 localStorage에 자동 저장
- **URL 딥링크**: `?s=dl&w=7주차_RNN_Recurrent_Neural_Networks`로 특정 노트 직진입

### 시험 (기계학습)
- **150문제 × 5세트** (Week 2~7 전범위 균형 배분)
- 2가지 풀이 모드 — 즉시 채점 / 일괄 채점
- 주관식 20개 (계산형 11 + 서술형 9)
- 해설 (간단·상세), 출처 표기
- 주차별 정답률 대시보드
- 오답노트 (세트별·전 세트 통합)
- 실시간 랭킹 — Firebase Firestore TOP 20
- 결과 이미지 저장 (html2canvas PNG)

## 아키텍처

### 프론트엔드
- Vanilla HTML + ES Modules (빌드 도구 없음)
- CSS 테마: `theme-bento.css`, `theme-dark.css`
- 과목별 모듈: `js/subjects/{sl,ml,dl,ds,sec}.js` + `index.js` 레지스트리
- 과목 추가 = 모듈 파일 하나 + 노트 폴더 + `SUBJECT_LIST` 등록

### 데이터
- 문제: `js/questions.js` (기계학습 150문제, 향후 과목별 분리)
- 노트: `notes/{subject}/*.md`
- 저장: localStorage (subject-aware 키, 기계학습은 기존 `ml-exam:*` 유지)
- 랭킹: Firebase Firestore (기계학습 전용, 향후 subject별 컬렉션 확장)

### 서버
- 호스팅: GitHub Pages
- LLM 채점 프록시: Cloudflare Worker (`worker/`, 서술형과 작업형 채점). 화면이 부르는 주소는 `js/config.js` 한 곳에 있다

## 로컬 실행

```bash
# 이 폴더에서 (모듈 import를 위해 HTTP 서버 필요)
python -m http.server 8000
# → http://localhost:8000
```

## 보안·프라이버시

- API 키는 전부 Cloudflare Worker secret에 보관 (저장소·브라우저에 노출 0)
- Firestore Rules로 점수 위·변조 차단
- 사용자 제출 이미지는 채점 후 즉시 폐기, 저장하지 않음

## 폴더 구조

```
ai-study-hub/
├─ index.html               # 허브
├─ subject.html             # 과목 랜딩 (정기고사 + 주차별 확인문제 섹션)
├─ review.html              # 복습 뷰어
├─ exam.html                # 시험 (정기/주차별 공용, kind 파라미터로 분기)
├─ result.html              # 결과 (정기/주차별 공용)
├─ css/
├─ js/
│  ├─ exam.js, scoring.js, storage.js, leaderboard.js, theme.js
│  ├─ hub 로직은 index.html 인라인
│  ├─ subject.js, review.js
│  └─ subjects/
│     ├─ ml.js, dl.js, ds.js, sl.js, tm.js, sec.js
│     └─ index.js                       # 레지스트리
├─ tm/
│  ├─ midterm/index.html                # 텍스트마이닝 중간(1~8강) 통합 노트
│  └─ final/index.html                  # 텍스트마이닝 기말(9~13강) 통합 노트
├─ sl/
│  ├─ midterm/, final/                  # 통계적학습개론 통합 노트
│  ├─ slides/                           # 01~08강 장표와 쪽별 해설 (tools/sl_slides/build.py 가 만든다)
│  └─ hw4/                              # 과제4 복습
├─ sec/
│  └─ index.html                        # 인공지능 보안기술(2~14강) 통합 노트 + 12선
├─ notes/
│  ├─ ml/ *.md (1~7, 9주차) + 9주차_밀도추정_시험.json
│  ├─ dl/ *.md (1~8주차 + 예상문제·모범답안) + 8주차_LSTM_GRU_시험.json
│  └─ ds/ *.md  (7차시 + INDEX)
├─ assets/
├─ firebase-config.js
└─ firestore.rules
```

## 시험 준비 화면 (개념 지도, 화면에서 푸는 모의시험, 주제별 문제)

필기시험을 보는 과목을 위한 화면이다. 정기고사 엔진(`exam.html`)과 랭킹을 쓰지 않는다. 계산과 서술에 자기 채점이 포함되기 때문이다.

```
map.html?s=sl                       ← 개념 지도 (한 줄기에서 가지 치는 나무)
map.html?s=sl&n=<slug>              ← 개념 한 장 (정의, 수식, 흔한 오해, 확인 질문)
paper.html?s=sl&set=midterm-1       ← 화면에서 푸는 모의시험 (표지 → 선택과 풀이 → 채점 → 결과)
practice.html?s=sl                  ← 주제별 문제
```

- 시험 중에는 상단의 **재시험**, 채점·결과 화면에서는 **처음부터 재시험**으로 언제든 다시 시작할 수 있다. 확인한 뒤 답, 빈칸, 체크리스트, 점수와 타이머를 초기화한다. 취소하면 현재 풀이가 유지된다.
- 모의시험은 풀이 중에 문제 바로 아래에서 **T/F와 객관식 답을 선택**한다. 선택은 즉시 저장되고, 시험 종료 시 다시 옮겨 적지 않고 자동 채점된다. 인쇄는 선택 사항이다. 계산과 서술은 별도로 풀고 체크리스트나 채점 프롬프트로 채점한다.
- 빈칸은 **5지선다**로 푼다(`js/blanks.js`). 모의시험에서는 첫 빈칸의 보기를 기본으로 펼친다. 빈칸 번호별로 고른 식이 해당 자리에 채워지고, 종료 뒤 자동 채점한 점수가 입력된다. 주제별 문제에서는 정답을 펴면 맞고 틀림이 보인다.
- 채점된 뒤 틀렸거나 안 고른 빈칸이 있으면 **틀린 빈칸만 다시 풀 수 있다**. 맞은 빈칸은 잠긴 채 남고, 다시 푸는 동안 그 문항의 모범 답안은 가려진다. 모의시험에서는 다시 푼 결과가 점수에 들어가지 않는다(처음 고른 답과 그 점수는 그대로 남는다). 같은 자리에 관련 개념으로 가는 링크가 나오고, 결과 화면에는 빈칸이 틀린 문항으로 바로 가는 줄이 있다.
- **보기 늦게 보기**를 켜면 빈칸을 눌러도 보기가 바로 나오지 않는다. 먼저 답을 떠올린 뒤 "보기 보기"를 눌러야 나온다. 이미 고른 빈칸은 바로 보인다. 모의시험과 주제별 문제의 설정은 분리한다. 모의시험은 보기 즉시 표시가 기본이다.
- 계산과 서술 문항은 **체크리스트로 스스로 채점할 수 있다**(`js/checks.js`). 모범 답안 아래에서 내 답안에 있는 항목을 체크하면 체크한 점수의 합이 나오고, 모의시험에서는 그 합이 점수 칸에 들어간다(점수 칸을 직접 고칠 수도 있다). 채점 프롬프트 방식과 함께 쓸 수 있다. 체크리스트가 없는 문항에는 아무것도 나오지 않는다.
- 휴대폰(폭 560px 이하)에서는 아래쪽에 붙는 보기 상자가 화면의 절반을 넘지 않는다. 보기가 더 길면 상자 안에서만 스크롤된다.
- 진도와 점수는 방문자의 브라우저(localStorage)에만 남는다. 키: `ai-study:<과목>:prep:concepts`, `ai-study:<과목>:prep:recall`(연습의 보기 늦게 보기), `ai-study:<과목>:paper:<set>:recall`(시험의 보기 늦게 보기), `ai-study:<과목>:paper:<set>:<revision>`(T/F, 객관식과 빈칸의 답, 다시 푼 기록, 체크, 점수), `ai-study:<과목>:practice:blanks`, `ai-study:<과목>:practice:checks`.
- 개념의 표지는 네 가지다: 강조(수업에서 강조), 과제(이번 학기 과제의 핵심), 범위 밖(시험 범위 밖으로 언급), 건너뜀(슬라이드에는 있지만 수업에서 넘어감).
- 예상 문제는 실제 기출이 아니다. 수업 내용으로 만든 것임을 화면에 적는다.

### 내용을 고치는 법

원본은 마크다운이고, 화면은 묶음 파일 하나를 읽는다.

```
notes/<과목>/_prep/concepts/<slug>.md          개념 노드 하나 (frontmatter: title, en, parent, order, summary, signal, related)
notes/<과목>/_prep/questions/<set>/<이름>.md   문항 하나 (본문은 <section data-q="stem|ko|answer|rubric"> 네 구역, 빈칸 유도는 options, 계산과 서술은 checks 를 더한다)
notes/<과목>/_prep/exams.json                  시험 표지(제목, 시간, 파트)
notes/<과목>/prep.json                         화면이 읽는 묶음 (직접 고치지 않는다)
```

```bash
node tools/build-prep.mjs sl --check   # 형식 검사만
node tools/build-prep.mjs sl           # 검사하고 notes/sl/prep.json 을 다시 쓴다
```

빈칸 유도(type: blank) 문항에는 다섯째 구역 `<section data-q="options">` 를 둔다. 빈칸마다 머리줄 `(번호) 배점`, 정답 한 줄(`= $...$`), 틀린 보기 네 줄(`- $...$`)을 쓴다. 보기는 수식 하나로 쓰고 낱말은 `$\text{...}$` 로 쓴다. 배점의 합은 문항 배점과 같아야 하고, 화면에 나오는 순서는 묶을 때 섞어 고정한다. 틀린 보기는 그 줄에 넣으면 정말 틀리는 것만 쓴다(값이 같은 다른 꼴은 쓰지 않는다).

계산과 서술(type: calc, essay) 문항에는 `<section data-q="checks">` 구역을 둔다. 채점 기준을 "했다, 안 했다"로 답할 수 있는 항목으로 나눈 체크리스트다. 묶음의 머리줄 `@ 라벨` 아래에 항목 `- 점수 | 문장` 을 쓴다. 점수는 0.5 단위의 양수이고 수식은 `$...$` 로 쓴다. 묶음과 항목은 하나 이상이어야 하고, **항목 점수의 합은 문항 배점과 같아야 한다**. 이 구역이 없는 계산과 서술 문항은 묶을 때 경고만 나오고, 화면에는 체크리스트가 나오지 않는다.

```
@ (a) 우도
- 1 | 우도를 표본별 확률의 곱으로 썼다
- 1 | $\dfrac{\theta^{10} e^{-5\theta}}{288}$ 로 정리했다
```

묶을 때 캐시 버전도 저절로 바뀐다(아래 "캐시 버전"). `prep.version` 을 손으로 고치지 않는다.
원본 폴더 이름이 밑줄로 시작하는 것은 GitHub Pages(Jekyll)가 frontmatter 있는 마크다운을 변환하거나 수식의 중괄호를 템플릿 문법으로 읽지 않게 하려는 것이다.

### 과목을 더하는 법

1. `js/subjects/<과목>.js` 의 `META` 에 `prep: { version: "", map, practice, exams: [...] }` 를 넣는다(`sl.js` 참고). `version` 은 맨 앞에 빈 값으로 두면 묶을 때 채워진다.
2. `notes/<과목>/_prep/` 에 개념과 문항을 쓰고 `node tools/build-prep.mjs <과목>` 을 돌린다.
3. 과목 화면(`subject.html`)에 "시험 준비" 묶음이 자동으로 나온다.

## 캐시 버전

화면이 부르는 로컬 js, css 와 묶음(`prep.json`)의 주소 끝에는 모두 같은 `?v=<버전>` 이 붙는다. 버전은 부르는 파일들과 묶음의 내용 해시라서, 내용이 바뀌면 저절로 바뀌고 그대로면 그대로다. 배포 직후 옛 모듈과 새 모듈이 한 화면에 섞이지 않게 하고, 같은 모듈을 서로 다른 주소로 불러 두 번 실행하는 일을 막는다.

```bash
node tools/build-prep.mjs --stamp          # js, css, HTML 을 고친 뒤: 버전을 다시 계산해 모든 자리에 쓴다
node tools/build-prep.mjs --stamp --check  # 쓰지 않고 검사만(맞지 않으면 실패)
```

과목 묶음을 쓸 때(`node tools/build-prep.mjs sl`)도 마지막에 저절로 쓴다. `--check` 는 버전이 맞지 않으면 오류로 센다.

## 점검

```bash
python3 tools/verify_site.py                       # 정적 검사와 화면 흐름 검사 전부(127.0.0.1:8931 에 서버를 띄운다)
python3 tools/verify_site.py --only exam,practice   # 일부만(static smoke exam study practice map)
python3 tools/verify_site.py --shots /tmp/shots    # 1280 폭과 390 폭 캡처를 남긴다
python3 tools/verify_site.py --trace before.json   # 고치기 전 기록
python3 tools/verify_site.py --trace after.json --compare before.json   # 고친 뒤 화면, 입력값, 저장값이 같은지
```

정적 검사는 묶음 형식, 캐시 버전, 같은 모듈의 다른 주소, 공개 규칙(실명, 연구실, 과목 코드)을 본다. 실명 목록은 커밋하지 않는 `tools/leak.local.txt` 에 둔다. 화면 흐름은 모의시험의 시작, 일시정지와 재개, 즉시와 최종 보기, 채점, 틀린 빈칸 다시 풀기, 재시험, 빈칸 5지선다, Part D 공부, 주제별 문제, 개념 지도, 모든 과목 화면과 복습 노트를 누른다. 파이썬 playwright 와 `/usr/bin/google-chrome` 이 필요하다. 점검 중에는 Firebase 요청을 막는다.

## 주차별 확인문제 추가 방법

1. `notes/<sub>/<N>주차_<제목>_시험.json` 작성 (스키마: `{subject, week, title, set_meta, questions[]}`)
2. `js/subjects/<sub>.js`의 `weeklyExams` 배열에 한 줄 추가:
   ```js
   { week: N, slug: "<N>주차_<제목>_시험", title: "...", count: 20 }
   ```
3. 끝. 과목 페이지에 자동으로 새 카드가 표시되고, 점수·랭킹은 자동으로 격리된 키에 저장됨.
