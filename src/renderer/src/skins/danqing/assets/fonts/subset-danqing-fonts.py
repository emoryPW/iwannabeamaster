"""Subset the danqing skin's two CJK faces to the characters the app uses.

Run from the repo root (needs fonttools and brotli: python3 -m pip install --user fonttools brotli):
    node docs/design/pixel-quest/tools/collect-chars.mjs . --skin danqing > /tmp/iwbam-chars.json
    python3 -I src/renderer/src/skins/danqing/assets/fonts/subset-danqing-fonts.py /tmp/iwbam-chars.json /path/to/lxgw-wenkai

/path/to/lxgw-wenkai is a folder holding LXGWWenKai-Regular.ttf and LXGWWenKai-Medium.ttf from
https://github.com/lxgw/LxgwWenKai/releases/tag/v1.522 (SIL OFL 1.1; the licence is OFL-LXGW-WenKai.txt). Noto Serif SC
is cut from node_modules/@fontsource/noto-serif-sc (chinese-simplified files).

Keeps: Basic Latin, Latin-1, typographic punctuation, CJK and full-width punctuation and every character the zh-CN locale
files, the data modules and the renderer code use (a player's own goal names fall back per glyph to the system serif).
Writes noto-serif-sc-{400,700}.woff2, lxgw-wenkai-{400,500}.woff2 and charset.txt (the guard file of
tests/skins/danqing.fonts.test.ts: it lists the characters above U+007F that both families carry).
"""
import json
import os
import sys

sys.path[:0] = [p for p in os.environ.get('PQ_PYSITE', '').split(os.pathsep) if p]
site = os.path.expanduser('~/Library/Python/3.9/lib/python/site-packages')
if os.path.isdir(site):
    sys.path.append(site)
from fontTools import subset  # noqa: E402

chars_json = sys.argv[1]
kai_dir = sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
src_dir = os.path.join(os.getcwd(), 'node_modules/@fontsource/noto-serif-sc/files')

cps = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100))
cps |= {0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x203A, 0x2122, 0x20AC}
cps |= set(range(0x3000, 0x3040)) | set(range(0xFF00, 0xFF65))
data = json.load(open(chars_json, encoding='utf8'))
for group in ('locales-zh-CN', 'data-modules', 'renderer-code'):
    for e in data[group]:
        cps.add(ord(e['ch']))


def cut(src, out):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(src, opts)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=sorted(cps))
    sub.subset(font)
    subset.save_font(font, out, opts)
    print(out, os.path.getsize(out), 'bytes,', len(font.getBestCmap()), 'code points')
    return set(font.getBestCmap())


kept = None
for w in (400, 700):
    got = cut(os.path.join(src_dir, f'noto-serif-sc-chinese-simplified-{w}-normal.woff2'),
              os.path.join(here, f'noto-serif-sc-{w}.woff2'))
    kept = got if kept is None else kept & got
for w, name in ((400, 'Regular'), (500, 'Medium')):
    got = cut(os.path.join(kai_dir, f'LXGWWenKai-{name}.ttf'), os.path.join(here, f'lxgw-wenkai-{w}.woff2'))
    kept &= got

with open(os.path.join(here, 'charset.txt'), 'w', encoding='utf8') as f:
    chars = [chr(c) for c in sorted(kept) if c >= 0x80]
    for i in range(0, len(chars), 64):
        f.write(''.join(chars[i:i + 64]) + '\n')
