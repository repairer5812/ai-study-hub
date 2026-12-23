"""Manuscript to HTML, no file access. The math renderer is passed in (build.py runs KaTeX)."""
import html
import re

import markdown

from lectures import BOX_LABEL


def parse_pages(src: str):
    """Split the source into [(page:int, title:str, body:str)]."""
    parts = re.split(r"^===\s*(\d+)\s*\|\s*(.+?)\s*$", src, flags=re.M)
    pages = []
    for i in range(1, len(parts), 3):
        pages.append((int(parts[i]), parts[i + 1].strip(), parts[i + 2].strip()))
    return pages


def protect_math(text: str):
    """Swap math for placeholders so Markdown leaves it alone."""
    items = []

    def keep(tex, display):
        items.append((tex.strip(), display))
        return f"MMATH{len(items) - 1}ZZ"

    text = re.sub(r"^\$\$\s*\n(.+?)\n\s*\$\$\s*$", lambda m: "\n" + keep(m.group(1), True) + "\n",
                  text, flags=re.S | re.M)
    text = re.sub(r"\$\$(.+?)\$\$", lambda m: keep(m.group(1), True), text, flags=re.S)
    text = re.sub(r"(?<![\\$])\$(?!\s)([^$\n]+?)(?<!\s)\$", lambda m: keep(m.group(1), False), text)
    return text, items


def normalize_blocks(text: str) -> str:
    """Python-Markdown needs a blank line before lists and tables."""
    out, prev = [], ""
    for line in text.split("\n"):
        kind = ("list" if re.match(r"\s*([-*]|\d+\.)\s", line) else
                "table" if line.lstrip().startswith("|") else
                "blank" if not line.strip() else "text")
        pkind = ("list" if re.match(r"\s*([-*]|\d+\.)\s", prev) else
                 "table" if prev.lstrip().startswith("|") else
                 "blank" if not prev.strip() else "text")
        if kind in ("list", "table") and pkind == "text":
            out.append("")
        if kind == "text" and pkind == "table":
            out.append("")
        out.append(line)
        prev = line
    return "\n".join(out)


def split_boxes(body: str):
    """[(kind or None, args, text)] in order."""
    segs, cur, kind, args = [], [], None, ""
    for line in body.split("\n"):
        m = re.match(r"^:::(강조|보충|핵심)\s*(.*)$", line.strip())
        if m and kind is None:
            if cur:
                segs.append((None, "", "\n".join(cur)))
            cur, kind, args = [], m.group(1), m.group(2).strip()
        elif line.strip() == ":::" and kind is not None:
            segs.append((kind, args, "\n".join(cur)))
            cur, kind, args = [], None, ""
        else:
            cur.append(line)
    if kind is not None:
        raise ValueError(f"unclosed :::{kind}")
    if cur:
        segs.append((None, "", "\n".join(cur)))
    return segs


def md_to_html(text: str, render_math) -> str:
    text, items = protect_math(text)
    out = markdown.markdown(normalize_blocks(text), extensions=["tables", "sane_lists"])
    rendered = render_math(items)
    out = re.sub(r"<p>\s*MMATH(\d+)ZZ\s*</p>",
                 lambda m: f'<div class="math-display">{rendered[int(m.group(1))]}</div>'
                 if items[int(m.group(1))][1] else m.group(0), out)
    out = re.sub(r"MMATH(\d+)ZZ",
                 lambda m: (f'<div class="math-display">{rendered[int(m.group(1))]}</div>'
                            if items[int(m.group(1))][1] else
                            f'<span class="math-inline">{rendered[int(m.group(1))]}</span>'), out)
    out = out.replace("<table>", '<div class="table-wrap"><table>').replace("</table>", "</table></div>")
    return out


def body_to_html(body: str, render_math) -> str:
    html_parts = []
    for kind, args, text in split_boxes(body):
        inner = md_to_html(text, render_math)
        if kind is None:
            html_parts.append(inner)
            continue
        chips = "".join(f'<code class="ts">{html.escape(t)}</code>' for t in re.findall(r"\[[\d:]+\]", args))
        html_parts.append(
            f'<aside class="box box-{ {"강조": "em", "보충": "sup", "핵심": "key"}[kind] }">'
            f'<p class="box-label">{BOX_LABEL[kind]}{chips}</p>{inner}</aside>')
    return "\n".join(html_parts)
