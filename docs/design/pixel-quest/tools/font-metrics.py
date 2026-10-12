"""Print metrics, UI-glyph coverage and the pixel grid of font files (font-tests evidence).
usage: PQ_PYSITE=<site-packages with fonttools+brotli> python3 -I font-metrics.py <font> [...]
"""
import glob
import math
import os
import sys
from collections import Counter

sys.path[:0] = [p for p in os.environ.get('PQ_PYSITE', '').split(os.pathsep) if p]
from fontTools.ttLib import TTFont  # noqa: E402
from fontTools.pens.recordingPen import RecordingPen  # noqa: E402

files = sys.argv[1:]
GLYPHS = '·×›…∞⚑▾▸—–→←↑↓✓✔★☆♥●○■□▲▼◆◇%/:+-.,()[]#&*<>=~"\'’“”'
for f in files:
    try:
        t = TTFont(f, lazy=True)
    except Exception as e:
        print(f, 'ERR', e); continue
    name = t['name'].getDebugName(4) or t['name'].getDebugName(1)
    upm = t['head'].unitsPerEm
    hh = t['hhea']
    os2 = t['OS/2'] if 'OS/2' in t else None
    cmap = t.getBestCmap()
    cap = getattr(os2, 'sCapHeight', None) if os2 else None
    xh = getattr(os2, 'sxHeight', None) if os2 else None
    gs = t.getGlyphSet()
    def adv(ch):
        g = cmap.get(ord(ch))
        return t['hmtx'][g][0] if g else None
    digits = [adv(c) for c in '0123456789']
    feats = set()
    if 'GSUB' in t:
        feats = {fr.FeatureTag for fr in t['GSUB'].table.FeatureList.FeatureRecord}
    missing = ''.join(c for c in GLYPHS if ord(c) not in cmap)
    print('---', os.path.relpath(f))
    print(f'  name={name!r} upm={upm} asc={hh.ascent} desc={hh.descent} gap={hh.lineGap} cap={cap} xh={xh} glyphs={len(t.getGlyphOrder())} cmap={len(cmap)}')
    print(f'  digit advances={digits} tabular={len(set(a for a in digits if a is not None))==1}')
    print(f'  GSUB={sorted(feats)}')
    print(f'  missing UI glyphs: {missing!r}')
    if 'fvar' in t:
        print('  axes:', [(a.axisTag, a.minValue, a.defaultValue, a.maxValue) for a in t['fvar'].axes])


# ---- pixel grid: the unit all outline coordinates are a multiple of (px per em = upm / unit) ----
def coords_of(font, chars):
    cmap = font.getBestCmap()
    gs = font.getGlyphSet()
    vals = []
    for ch in chars:
        g = cmap.get(ord(ch))
        if not g: continue
        pen = RecordingPen()
        gs[g].draw(pen)
        for op, args in pen.value:
            for a in args:
                if isinstance(a, tuple):
                    vals.extend([round(a[0]), round(a[1])])
    return vals

for f in sys.argv[1:]:
    t = TTFont(f)
    upm = t['head'].unitsPerEm
    vals = coords_of(t, 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;/%+-()')
    vals = [v for v in vals if v != 0]
    g = 0
    for v in vals:
        g = math.gcd(g, abs(v))
    # most common step too
    cnt = Counter()
    for v in vals:
        for d in (25, 30, 40, 50, 60, 64, 75, 80, 100, 120, 125, 128, 150, 160, 200):
            if v % d == 0: cnt[d] += 1
    best = [(d, c / len(vals)) for d, c in cnt.items() if c / len(vals) > 0.97]
    print(f'{f.split("/")[-1]:42s} upm={upm:5d} gcd={g:4d} -> px/em={upm/g if g else 0:.2f}  fits>97%: {sorted(best)[-1] if best else None}')
