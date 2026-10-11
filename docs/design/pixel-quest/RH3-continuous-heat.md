# RH3: continuous heat

The Stats heatmap no longer has five tiers. Each day is one identical recessed square whose fill is a
straight sRGB blend of `--pq-heat-low` (#256abf) and `--pq-heat-high` (#cde2fb) by that day's relative
heat `h` (0..1). Zero days are the neutral well. `coreStatsView` and `level` are unchanged but nothing
visible reads `level`.

## Formula (visual only; seconds, readout and table are never trimmed)

- x = sorted positive finite day seconds, n = count; empty gives R = 1800.
- q1 = x[floor(0.25 (n - 1))], q3 = x[floor(0.75 (n - 1))] (never the longest day when n >= 2).
- Fence F = q3 * max(2, (q3 / q1) ** 1.5): a Tukey fence (k = 1.5) on the log scale, at least twice q3.
- R = max(1800, the largest x <= F): the longest ordinary day.
- h = clamp(ln(1 + K sec / R) / ln(1 + K), 0, 1) with K = `HEAT_CURVE` = 6; clipped = sec > R.
  Zero, negative and non-finite sec give 0 and no clipping.
- Percent shown is relative heat (one decimal), not a share of the total or the goal.
- The quantiles and the fence ignore the longest days, so one 1e9 s day is clipped alone and neither darkens
  the others nor moves R (tests: demo-shaped year uncapped and spread, outlier moves others by <= 0.02).

### 2026-10-10 correction

The earlier rule (R = max(1800, min(p90, 3 * lower median)), h = log1p(sec/60) / log1p(R/60)) was measured on the
demo world (272 practiced days of 371; minutes p10/p25/median/p75/p90/max = 30/47/66/90/120/177): R was 120 min,
so 26 ordinary days were notched, and every practiced day sat in 0.6..1.0 (208 of 272 in 0.8..1.0), a flat pale
year with notches. With the fence rule R = 177 min, 0 days are clipped and intensities spread over roughly
0.25..1.0 (histogram by 0.1 from 0: 0 0 11 27 34 61 53 45 30 11).

## Public helper

`@renderer/skins` exports `HEAT_MIN_REF_SEC, HEAT_CURVE, heatReference, heatOf, heatReadings, withHeat, heatPercent,
heatFill, HeatReading` (source `skins/_kit/heatScale.ts`, pure). `HeatmapPainterProps.cells[]` gained optional
readonly `intensity`, `clipped`, `referenceSec`; when absent the painter derives them from raw `sec` via
`withHeat`, never from `level`.

## Pixel garden

- Three symbols only: zero well, heat tile (`currentColor` fill), capped tile (dark 3 x 1 notch).
- Legend is a continuous gradient bar (Less / More) plus the rule sentence (relative 0..100).
- Readout and `aria-label`: exact day and time, `relative heat N.N%`, and the cap notice when clipped.
- Keyboard listbox, one tab stop, `aria-activedescendant`, local horizontal scroll and the table are unchanged;
  the table gained a relative-heat column.
- Forced colours: wells, lips and notch use system colours, tiles use CanvasText, so empty, practiced and
  capped differ without hue. No ambient animation.
- Colour check: 101 RGB samples between the endpoints have strictly increasing luminance; contrast against
  the well is 3.47 (low) to 14.1 (high), minimum over the ramp 3.47.

## Fallback and preview

The fallback painter blends jade from 15% to 100% by `h` (continuous), with `data-heat`, a titled readout
and a heat column. The progression preview model uses the same formula on minutes x 60, has no tiers and no
twinkle, shows exact labels, future days stay blank, and its table lists every practiced day.

## Limits

Not run in a GUI or browser (main owns the look). `color-mix` in SVG `style` relies on Electron's Chromium.
