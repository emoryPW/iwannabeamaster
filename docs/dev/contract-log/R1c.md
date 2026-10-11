# R1c contract log: pixel kit (src/renderer/src/skins/_kit)

Exports: sprite.ts `Grid`, `validateGrid(rows, palette = SPRITE_LETTERS)`, `runsOf(grid)`, `memoRunsOf(grid)`, `overlay(layers: Grid[]): Grid`, `silhouette(grid, letter = 'W')`, `flipX(grid)`; PixelSprite.tsx `PixelSprite({grid, ramp?, label?, className?, style?})`; PixelCanvas.tsx `PixelCanvas({width, height, draw, version?, label?, ...})`, `DrawFn(ctx, {w,h,css})`, `CssVars`, `recordPaint(draw, w, h, cssMap?)`; palette.ts `SPRITE_PALETTE`, `SPRITE_VAR`, `TIER_RAMPS`, `TIER_RAMP_VARS`, `UI_RAMP_VARS`, `DONE_RAMP_VARS`, `RAMP_PREFIX`, `RampId`; dither.ts `ditherAt`, `CHECKER_URI`; geometry.ts `dotsOnCircle`, `blocks(fraction, n)` (fraction clamped to 0..1), `snap`. Ramp letters h, l, b, s need the `ramp` prop or PixelSprite throws; tone `s` is available for every ramp including `ui` and `done` (`--pq-ui-shade` and `--pq-green-shade`, added by R1x2). CHECKER_URI must be drawn at `background-size: calc(2 * var(--px))`.

## R1x2 additions: real signatures and every export later tasks use

- sprite.ts: `validateGrid(rows: Grid, palette: readonly string[] = SPRITE_LETTERS): void`, `silhouette(grid: Grid, letter = 'W'): Grid`, `gridWidth(grid): number`, `runsOf`, `memoRunsOf`, `overlay(layers: readonly Grid[])`, `flipX`.
- PixelCanvas.tsx: `DrawArgs { w, h, css }`, `DrawFn`, `CssVars`, `recordPaint(draw, w, h, cssMap?)` (fill values are attribute-escaped).
- palette.ts: `PALETTE_LETTERS` (16 fixed letters), `SPRITE_LETTERS` (16 plus `h l b s`), `RAMP_LETTERS`, `RAMP_TONE_VAR` (`h -hi`, `l -lt`, `b -base`, `s -shade`), `RAMP_PREFIX`, `RampId`, `UI_RAMP`, `DONE_RAMP`, `TierRamp`, `TIER_RAMPS`, `TIER_RAMP_VARS`, `UI_RAMP_VARS` and `DONE_RAMP_VARS` (now four tones each, `--pq-ui-shade` and `--pq-green-shade`). PixelSprite no longer throws for tone `s` on `ui` and `done`.
- dither.ts: `BAYER_4X4`, `litCount(level)`, `ditherAt`, `CHECKER_URI`.
- geometry.ts: `Point`, `BlockResult`, `dotsOnCircle`, `blocks`, `snap`.
