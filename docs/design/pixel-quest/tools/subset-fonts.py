"""Subset the Pixel Quest HD fonts, print the resulting sizes and write the charset guard file.

One-time setup (the tools need fonttools and brotli; this puts them in the user site-packages, no venv needed):
    python3 -m pip install --user fonttools brotli
    export PQ_PYSITE="$(python3 -c 'import site; print(site.getusersitepackages())')"
Run from the repo root, in this order:
    sh docs/design/pixel-quest/tools/fetch-assets.sh                              # fonts into /tmp/iwbam-assets
    node docs/design/pixel-quest/tools/collect-chars.mjs . > /tmp/iwbam-chars.json  # every non-ASCII character the app uses
    python3 -I docs/design/pixel-quest/tools/subset-fonts.py /tmp/iwbam-assets/fonts /tmp/iwbam-chars.json /tmp/iwbam-assets/fonts/subset

  fonts-dir : the folder fetch-assets.sh filled (default /tmp/iwbam-assets/fonts)
  chars.json: output of collect-chars.mjs (every non-ASCII character the app uses)
  out-dir   : where the .woff2 subsets go (default <fonts-dir>/subset)

Latin faces (Jersey 10/15/20/25) keep Basic Latin, Latin-1 and the typographic punctuation the UI uses.
The CJK face (Fusion Pixel 12 px, zh_hans) keeps GB2312 level 1 + 2 (6,763 characters), every character found in
the locale and data files, CJK and full-width punctuation, and the few symbols the UI draws (flag, triangles).
Anything else falls back to Noto Sans SC per glyph.

fusion-charset.txt (written next to the woff2 files) lists every code point the CJK subset really contains, as plain
characters, 64 per line. R1a copies it to src/renderer/src/skins/pixel/assets/fonts/ and tests/skins/fonts.test.ts (FNT-01)
fails when a locale or data string uses a character that is not in it, so a new zh string can never fall back to Noto Sans SC
in the middle of a word without a red test.
"""
import json
import os
import sys

sys.path[:0] = [p for p in os.environ.get('PQ_PYSITE', '').split(os.pathsep) if p]
from fontTools import subset  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402

fonts_dir = sys.argv[1] if len(sys.argv) > 1 else '/tmp/iwbam-assets/fonts'
chars_json = sys.argv[2] if len(sys.argv) > 2 else '/tmp/iwbam-pq-tools/chars.json'
out_dir = sys.argv[3] if len(sys.argv) > 3 else os.path.join(fonts_dir, 'subset')
os.makedirs(out_dir, exist_ok=True)

LATIN = list(range(0x20, 0x7F)) + list(range(0xA0, 0x100)) + [
    0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x203A, 0x2122, 0x20AC,
]


def gb2312():
    out = []
    for hi in range(0xB0, 0xF8):
        for lo in range(0xA1, 0xFF):
            try:
                out.append(ord(bytes([hi, lo]).decode('gb2312')))
            except UnicodeDecodeError:
                pass
    return out


def run(src, dst, unicodes, features):
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = features
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]  # keep copyright, family, licence
    opts.notdef_outline = True
    opts.hinting = False
    opts.desubroutinize = True
    font = TTFont(src)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=unicodes)
    sub.subset(font)
    font.flavor = 'woff2'
    font.save(dst)
    print(f'{os.path.basename(dst):44s} {os.path.getsize(dst):8d} bytes  (source {os.path.getsize(src)} bytes)')


for name, rel in [
    ('jersey-10', 'jersey10/Jersey10-Regular.ttf'),
    ('jersey-15', 'jersey15/Jersey15-Regular.ttf'),
    ('jersey-20', 'jersey20/Jersey20-Regular.ttf'),
    ('jersey-25', 'jersey25/Jersey25-Regular.ttf'),
]:
    run(os.path.join(fonts_dir, rel), os.path.join(out_dir, f'{name}-latin.woff2'), LATIN, ['tnum', 'case', 'ccmp', 'locl'])

data = json.load(open(chars_json, encoding='utf8'))
used = set()
for group in ('locales-zh-CN', 'data-modules'):
    for e in data[group]:
        used.add(ord(e['ch']))
cjk = set(gb2312()) | used
cjk |= set(range(0x3000, 0x3040)) | set(range(0xFF01, 0xFF5F)) | set(range(0x2010, 0x2028)) | set(range(0x2030, 0x205F))
cjk |= {0x00B7, 0x00D7, 0x2691, 0x25B8, 0x25BE, 0x25B2, 0x25BC, 0x25CF, 0x25CB, 0x2605, 0x2606, 0x2190, 0x2191, 0x2192, 0x2193}
src = os.path.join(fonts_dir, 'fusion-pixel-12/fusion-pixel-12px-proportional-zh_hans.ttf.woff2')
cjk_out = os.path.join(out_dir, 'fusion-pixel-12-zh_hans-gb2312.woff2')
run(src, cjk_out, sorted(cjk), ['calt'])
print('CJK code points requested:', len(cjk), '(GB2312 6763 + used + punctuation + symbols)')

# The charset guard: what the subset REALLY contains (a requested code point the source font lacks is not listed).
have = sorted(c for c in TTFont(cjk_out, lazy=True).getBestCmap() if c > 0x7F)
lines = [''.join(chr(c) for c in have[i:i + 64]) for i in range(0, len(have), 64)]
charset_path = os.path.join(out_dir, 'fusion-charset.txt')
with open(charset_path, 'w', encoding='utf8') as fh:
    fh.write('\n'.join(lines) + '\n')
print(f'fusion-charset.txt: {len(have)} non-ASCII code points, {os.path.getsize(charset_path)} bytes')
