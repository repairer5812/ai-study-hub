# 통계적학습개론 기말 노트 원고와 변환기

`sl/final/index.html`의 05~08강 본문은 `notes/sl/_final_md/l05.md`~`l08.md`가 원고다(2026-12-10 재구축). 원고 문법과 내용 원칙은 `notes/sl/_final_md/SPEC.md`에 있다.

개요(`ov.md`), 통합 정리(`ap.md`), 모의고사(`mock.md`)도 같은 폴더에 있고 `mdsec.py`로 넣는다(`python3 tools/sl_notes/mdsec.py ap notes/sl/_final_md/ap.md sl/final/index.html`). 다른 강 장표는 `[[SLIDE 07:52 | 설명]]`처럼 강 번호를 붙인다.

원고를 고친 뒤 페이지에 반영하는 법:

```bash
export KATEX_PATH=/path/to/node_modules/katex   # katex 0.16.x
export SL_SLIDES_DIR=/path/to/slides             # l05/slides.pdf ... (새 [[SLIDE n]]을 쓸 때만 필요, 저장소 밖)
python3 tools/sl_notes/lint.py ...               # 형식 점검(작업 폴더 구조가 필요하면 그대로 따른다)
python3 tools/sl_notes/mdnote.py 05 notes/sl/_final_md/l05.md sl/final/index.html
python3 tools/verify_site.py --only static
```

`mdnote.py`는 그 강의 본문, 목차의 하위 목록, 예상 문제 모아보기의 해당 부분과 문항 수를 함께 다시 만든다. 장표 그림(`assets/images/sl/sl05_s14.webp` 등)은 `render.py`가 PDF 쪽을 1600px WebP로 만든 것이고, 크게 보기 창은 `figkit.py`가 페이지에 한 번 넣는다. Python 패키지는 `markdown`, 그림을 새로 만들 때만 `pymupdf`와 `Pillow`가 필요하다.
