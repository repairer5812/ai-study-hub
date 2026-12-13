#!/usr/bin/env python3
"""기말 노트 [유도 빈칸] 문항의 빈칸별 답을 원고에서 뽑아 KaTeX HTML로 그려 js/sl-final-blanks.js에 쓴다.

페이지에는 TeX가 남아 있지 않으므로 원고(notes/sl/_final_md/*.md)의 :::답 블록에서 답을 읽는다.
읽는 답 표기: "- a: $..$", "- **(a)** $..$", "- **a** $= ..$", 같은 줄에 이어 쓴 "**(b)** $..$",
답 블록의 수식 "A=.., \\qquad B=..". 문제 속 빈칸 이름을 모두 찾은 문항만 넣는다.
쓰임: js/note-blanks.js가 빈칸을 누르면 이 답을 보여 준다.

    KATEX_PATH=/path/to/node_modules/katex python3 tools/sl_notes/blanks.py
"""
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
HUB = os.path.normpath(os.path.join(HERE, "..", ".."))
SRC = os.path.join(HUB, "notes", "sl", "_final_md")
OUT = os.path.join(HUB, "js", "sl-final-blanks.js")
FILES = [("l05", "l05"), ("l06", "l06"), ("l07", "l07"), ("l08", "l08"), ("mock", "mock")]

HEAD = re.compile(r"^### 문제 (\d+)\. \[유도 빈칸\].*$", re.M)
BLANK = re.compile(r"\\boxed\{\s*(?:\\ )?\s*\\(?:mathrm|text)\{([A-Za-z])\}\s*(?:\\ )?\s*\}|\\text\{\(([a-z])\)\}")
# 표시 + 인라인 수식. 표시: "a:", "**a**", "**(a)**", "(a):"
ITEM = re.compile(r"(?:(?<=\s)|^)(?:\*\*\(?([A-Za-z])\)?\*\*|\(?([A-Za-z])\)?:)\s*\$\s*(?:=\s*)?([^$]+?)\s*\$", re.M)
DISPLAY = re.compile(r"\$\$(.+?)\$\$", re.S)


def question_blocks(text):
    heads = list(HEAD.finditer(text))
    for m in heads:
        rest = text[m.end():]
        nxt = re.search(r"^#{2,3} ", rest, re.M)
        yield m.group(1), rest[: nxt.start()] if nxt else rest


def answers_of(block):
    a = block.find(":::답")
    if a < 0:
        return None, {}
    q, ans = block[:a], block[a:]
    found = {}
    for m in ITEM.finditer(ans):
        key = m.group(1) or m.group(2)
        found.setdefault(key, m.group(3).strip())
    for d in DISPLAY.finditer(ans):
        for piece in re.split(r",?\s*\\qquad\s*", d.group(1).strip()):
            mm = re.match(r"\s*\\?(?:mathrm\{)?([A-Za-z])\}?\s*=\s*(.+)$", piece.strip(), re.S)
            if mm:
                found.setdefault(mm.group(1), mm.group(2).strip())
    return q, found


def render(texs):
    p = subprocess.run(["node", os.path.join(HERE, "katex_render.js")],
                       input=json.dumps([{"tex": t, "display": False} for t in texs]),
                       capture_output=True, text=True, check=True)
    out = json.loads(p.stdout)
    bad = [(t, o["error"]) for t, o in zip(texs, out) if o.get("error")]
    if bad:
        sys.exit("KaTeX 오류: " + "; ".join(f"{t!r}: {e}" for t, e in bad))
    return [o["html"] for o in out]


def main():
    data, report = {}, []
    for prefix, name in FILES:
        text = open(os.path.join(SRC, name + ".md"), encoding="utf-8").read()
        for num, block in question_blocks(text):
            qid = f"{prefix}-문제-{num}"
            q, found = answers_of(block)
            labels = []
            for m in BLANK.finditer(q or ""):
                k = m.group(1) or m.group(2)
                if k not in labels:
                    labels.append(k)
            missing = [k for k in labels if k not in found]
            if not labels or missing:
                report.append(f"건너뜀 {qid}: 빈칸 {labels}, 답 못 찾음 {missing}")
                continue
            data[qid] = {k: found[k] for k in labels}
            report.append(f"{qid}: {', '.join(labels)}")
    keys = [(q, k) for q in data for k in data[q]]
    htmls = render([data[q][k] for q, k in keys])
    for (q, k), h in zip(keys, htmls):
        data[q][k] = h
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("/* tools/sl_notes/blanks.py가 만든 파일. 손으로 고치지 않는다. 기말 노트 [유도 빈칸] 문항의 빈칸별 답(KaTeX HTML). */\n")
        f.write("window.SL_BLANKS = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print("\n".join(report))
    print(f"{len(data)}문항, 빈칸 {len(keys)}개 -> {os.path.relpath(OUT, HUB)}")


if __name__ == "__main__":
    main()
