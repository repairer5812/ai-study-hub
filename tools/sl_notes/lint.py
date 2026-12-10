"""Check a rebuilt lecture markdown against SPEC rules. usage: python3 lint.py <lec> <md> [<md2>]"""
import re, sys, subprocess
lec = sys.argv[1]; paths = sys.argv[2:]
src = "\n".join(open(p, encoding="utf-8").read() for p in paths)
cur = open(f"{sys.argv[0].rsplit('/',1)[0]}/l{lec}/current.md", encoding="utf-8").read()
pages = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", f"{sys.argv[0].rsplit('/',1)[0]}/l{lec}/slides.pdf"], capture_output=True, text=True).stdout).group(1))
issues = []
body = re.sub(r"\$\$.+?\$\$", "", src, flags=re.S)
for n, ln in enumerate(body.split("\n"), 1):
    if ln.count("$") % 2: issues.append(f"odd $ near line: {ln[:80]}")
opens = len(re.findall(r"^:::(강조|혼동|답)", src, flags=re.M)); closes = len(re.findall(r"^:::\s*$", src, flags=re.M))
if opens != closes: issues.append(f"::: open {opens} close {closes}")
for m in re.finditer(r"\[\[SLIDE\s+([\d,\s]+)\|", src):
    for p in re.findall(r"\d+", m.group(1)):
        if not 1 <= int(p) <= pages: issues.append(f"slide {p} out of range 1..{pages}")
ts_cur = sorted(re.findall(r"\[\d{1,2}:\d{2}(?::\d{2})?\]", cur)); ts_new = sorted(re.findall(r"\[\d{1,2}:\d{2}(?::\d{2})?\]", src))
missing = sorted(set(ts_cur) - set(ts_new))
if missing: issues.append(f"timestamps missing: {missing[:12]} ({len(missing)})")
for ln in src.split("\n"):
    if re.search(r"장표|슬라이드|Slide", ln) and not ln.startswith("[[SLIDE"):
        issues.append("slide mention: " + ln.strip()[:110])
for w in ["—"]:
    if w in src: issues.append(f"{w} x{src.count(w)}")
h2 = re.findall(r"^## (.+)$", src, flags=re.M)
print(f"[{lec}] chars {len(src)}, h2 {len(h2)}, slides refs {len(re.findall(r'\[\[SLIDE', src))}, 강조 {len(re.findall(r'^:::강조', src, flags=re.M))} (current {cur.count('〔교수님 강조〕')}), 문제 {len(re.findall(r'^### 문제 \d+', src, flags=re.M))}")
print("   h2:", " | ".join(h2))
for i in issues[:40]: print("   -", i)
print(f"   issues: {len(issues)}")
