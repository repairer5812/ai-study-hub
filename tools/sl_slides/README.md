# 통계적학습개론 장표와 해설 원고와 변환기

`sl/slides/<강>/index.html`(01, 02, 03-1, 03-2, 04~08)은 `notes/sl/_slides_md/<강>.md`가 원고다. 장표를 왼쪽, 쪽별 해설을 오른쪽에 둔다. 2026-12-23에 따로 있던 sl-slide-study 사이트를 옮겨 왔다.

```bash
python3.12 tools/sl_slides/build.py          # 모든 강과 목록 화면
python3.12 tools/sl_slides/build.py 06       # 한 강만(목록 화면은 늘 다시 만든다)
python3.12 tools/verify_site.py --only static
```

- 원고 문법: 쪽마다 `=== 쪽 | 제목` 한 줄로 시작한다. 수식은 `$...$`, `$$...$$`. 상자는 `:::강조 [시각]`, `:::보충`, `:::핵심`으로 열고 `:::`로 닫는다. 쪽 번호는 1부터 장표 그림 수까지 빠짐없이 이어져야 한다.
- 장표 그림: `sl/slides/<강>/img/sNN.webp`. PDF를 `pdftoppm -scale-to-x 1600 -scale-to-y 900`으로 뽑아 webp(품질 82)로 바꿨다.
- 공용 자산은 `sl/slides/assets/` 한 곳에 있다: `slides.css`, `slides.js`(쪽 이동, 크게 보기), `tiger.js`, `tiger.css`(질문 창), `katex/`(0.16.22, 글꼴은 woff2만). css와 js를 고치면 `build.py`를 다시 돌려 주소의 `?v=` 값을 맞춘다.
- 강 제목, 시험 묶음, 통합 노트 위치는 `lectures.py`에 있다. `convert.py`는 원고를 HTML로 바꾸고 파일을 읽거나 쓰지 않는다.
- 필요한 것: Python 패키지 `markdown`, node.
- 공개 저장소다. 실명, 과목 코드, 연구실 이름을 원고에 적지 않는다(`verify_site.py`가 검사한다).

## 질문 창(호랑이 선배)

GitHub Pages에는 서버가 없어서 질문은 Vercel 프로젝트 sl-slide-study의 `/api/ask`로 보낸다. 화면은 강과 쪽 번호(기말 통합 노트에서는 절 id)와 질문, 앞선 대화만 보내고, 서버가 그 쪽의 해설과 장표 그림 주소를 붙여 모델에 넘긴다. 키는 서버 환경 변수에만 있다.

원고(`_slides_md`, `_final_md`)를 고치면 서버가 읽는 맥락 파일도 다시 만들어 서버를 배포한다.

```bash
python3.12 tools/sl_slides/ctx.py <서버 폴더>/site/api/_ctx
```
