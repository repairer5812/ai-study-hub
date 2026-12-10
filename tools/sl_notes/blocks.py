"""Top-level blocks of the note body (siblings of the h2 headings), with char offsets.

blocks(html) -> list of dict(tag, cls, start, end, text)
CLI: python3 blocks.py page.html "<lecture h1 text>" [next_h1_text]  -> prints blocks of that lecture
"""
import re, sys, html as H
from html.parser import HTMLParser

VOID = {"area","base","br","col","embed","hr","img","input","link","meta","source","track","wbr","path","circle","line","rect","use"}

class P(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.text = text
        self.lines = [0]
        for m in re.finditer("\n", text):
            self.lines.append(m.end())
        self.stack = []
        self.h2_depth = None
        self.events = []  # (depth, tag, attrs, start, end?)
        self.open_at = {}
    def off(self):
        l, c = self.getpos()
        return self.lines[l - 1] + c
    def handle_starttag(self, tag, attrs):
        st = self.off()
        if tag in VOID:
            self.events.append([len(self.stack), tag, dict(attrs), st, st + len(self.get_starttag_text())])
            return
        self.stack.append([tag, dict(attrs), st])
        if tag == "h2" and self.h2_depth is None:
            self.h2_depth = len(self.stack)
    def handle_startendtag(self, tag, attrs):
        st = self.off()
        self.events.append([len(self.stack) + 1, tag, dict(attrs), st, st + len(self.get_starttag_text())])
    def handle_endtag(self, tag):
        if tag in VOID:
            return
        # pop to matching tag
        for k in range(len(self.stack) - 1, -1, -1):
            if self.stack[k][0] == tag:
                t, a, st = self.stack[k]
                depth = k + 1
                del self.stack[k:]
                end = self.off() + len(f"</{tag}>")
                self.events.append([depth, t, a, st, end])
                return

def blocks(text):
    p = P(text)
    p.feed(text)
    d = p.h2_depth
    out = [dict(tag=t, cls=a.get("class", ""), id=a.get("id", ""), start=s, end=e) for (dep, t, a, s, e) in p.events if dep == d]
    out.sort(key=lambda b: b["start"])
    for b in out:
        frag = text[b["start"]:b["end"]]
        frag = re.sub(r'<span class="katex-html".*?</span></span></span>', ' ∑ ', frag, flags=re.S)
        frag = re.sub(r"<svg.*?</svg>", "", frag, flags=re.S)
        b["text"] = re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", frag))).strip()
    return out

if __name__ == "__main__":
    text = open(sys.argv[1], encoding="utf-8").read()
    bl = blocks(text)
    on = False
    for i, b in enumerate(bl):
        if b["tag"] == "h1" or (b["tag"] == "header"):
            pass
        if sys.argv[2] in b["text"] and b["tag"] in ("h1", "header", "section", "div"):
            on = True
        if on and len(sys.argv) > 3 and sys.argv[3] in b["text"] and b["tag"] in ("h1", "header", "section", "div") and sys.argv[2] not in b["text"]:
            break
        if on:
            print(f"{i:5d} {b['tag']:<8} {b['cls'][:18]:<18} {b['text'][:150]}")
