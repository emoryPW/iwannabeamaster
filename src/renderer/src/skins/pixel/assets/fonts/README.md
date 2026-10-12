# Pixel Quest HD font subsets

Vendored woff2 subsets for the Pixel Quest skin. All fonts are SIL OFL 1.1.

## Sources

| File                                   | Source                                                                                      | Version    |
| -------------------------------------- | ------------------------------------------------------------------------------------------- | ---------- |
| `jersey-10-latin.woff2`                | [Jersey 10](https://fonts.google.com/specimen/Jersey+10) (google/fonts `ofl/jersey10`)      | OFL subset |
| `jersey-15-latin.woff2`                | [Jersey 15](https://fonts.google.com/specimen/Jersey+15) (google/fonts `ofl/jersey15`)      | OFL subset |
| `jersey-20-latin.woff2`                | [Jersey 20](https://fonts.google.com/specimen/Jersey+20) (google/fonts `ofl/jersey20`)      | OFL subset |
| `jersey-25-latin.woff2`                | [Jersey 25](https://fonts.google.com/specimen/Jersey+25) (google/fonts `ofl/jersey25`)      | OFL subset |
| `fusion-pixel-12-zh_hans-gb2312.woff2` | [Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font) 12px proportional zh_hans | 2026.09.25 |

## Subset tool

`docs/design/pixel-quest/tools/subset-fonts.py` (requires Python with `fonttools` and `brotli`).
To rebuild: see IMPLEMENTATION.md rule 8.

## Coverage

`fusion-charset.txt` lists the 6,832 non-ASCII code points in the production subset.
`COVERAGE.txt` records that all 668 CJK ideographs and 14 punctuation marks used by the
app are present. The guard test `tests/skins/fonts.test.ts` (FNT-01) runs every wave.

## Licences

- `OFL-Jersey.txt`: SIL Open Font License 1.1 for all four Jersey subsets.
- `OFL-Fusion-Pixel.txt`: SIL Open Font License 1.1 for Fusion Pixel Font.
- `LICENSES/`: bundled notices from Fusion Pixel Font (Ark Pixel, Cubic 11, Galmuri).

None of the Jersey or Fusion notices declares a Reserved Font Name, so subsetting is allowed.
