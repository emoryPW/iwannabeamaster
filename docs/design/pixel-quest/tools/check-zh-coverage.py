"""Report which characters the app uses that a CJK pixel font does not cover.

usage: PQ_PYSITE=<site-packages with fonttools+brotli> python3 -I check-zh-coverage.py <chars.json> <font.woff2|ttf> [...]
chars.json comes from collect-chars.mjs (zh-CN locale files, bilingual data modules, en locale files, renderer sources).
"""
import json
import os
import sys

sys.path[:0] = [p for p in os.environ.get('PQ_PYSITE', '').split(os.pathsep) if p]
from fontTools.ttLib import TTFont  # noqa: E402

chars_json = sys.argv[1]
fonts = sys.argv[2:]
data = json.load(open(chars_json, encoding='utf8'))

def gb2312(level):
    out = []
    rows = range(0xB0, 0xD8) if level == 1 else range(0xD8, 0xF8)
    for hi in rows:
        for lo in range(0xA1, 0xFF):
            try:
                out.append(bytes([hi, lo]).decode('gb2312'))
            except UnicodeDecodeError:
                pass
    return out

L1, L2 = gb2312(1), gb2312(2)
def is_cjk(ch):
    c = ord(ch)
    return 0x4E00 <= c <= 0x9FFF

def cover(cmap, chars):
    miss = [c for c in chars if ord(c) not in cmap]
    return miss

print(f'GB2312 level1={len(L1)} level2={len(L2)}')
for f in fonts:
    t = TTFont(f, lazy=True)
    cmap = t.getBestCmap()
    name = f.split('/')[-1]
    print('==', name, 'cmap size', len(cmap))
    for g in ['locales-zh-CN', 'data-modules', 'locales-en']:
        chars = [e['ch'] for e in data[g]]
        cjk = [c for c in chars if is_cjk(c)]
        oth = [c for c in chars if not is_cjk(c)]
        mc = cover(cmap, cjk)
        mo = cover(cmap, oth)
        print(f'  {g:14s} CJK {len(cjk)-len(mc)}/{len(cjk)} covered; other {len(oth)-len(mo)}/{len(oth)}; missing CJK={"".join(mc)!r} missing other={"".join(mo)!r}')
    m1, m2 = cover(cmap, L1), cover(cmap, L2)
    print(f'  GB2312 L1 {len(L1)-len(m1)}/{len(L1)} ({100*(len(L1)-len(m1))/len(L1):.1f}%) L2 {len(L2)-len(m2)}/{len(L2)} ({100*(len(L2)-len(m2))/len(L2):.1f}%)')
    print(f'  missing L1 sample: {"".join(m1[:60])!r}')
