"""Apply reviewer fixes: python3 fixes.py <md> <json [[old,new],...]>"""
import json, sys, html
p = sys.argv[1]; fixes = json.load(open(sys.argv[2], encoding="utf-8"))
s = open(p, encoding="utf-8").read()
done = 0
for old, new in fixes:
    old, new = html.unescape(old), html.unescape(new)
    n = s.count(old)
    if n != 1:
        print(f"SKIP (count {n}): {old[:70]}"); continue
    s = s.replace(old, new); done += 1
open(p, "w", encoding="utf-8").write(s)
print(f"applied {done}/{len(fixes)}")
