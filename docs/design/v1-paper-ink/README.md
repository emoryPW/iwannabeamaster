# Design v1 "Paper and ink" (backup)

> 中文摘要：这是 v1.0 发布前的界面设计备份（“纸与墨”风格，偏工具软件的布局）。代码完整保存在 git 标签
> `design-v1-paper-ink` 和分支 `design/v1-paper-ink`（提交 2d95177）。本目录只保存截图、配色变量和设计说明，方便以后对照、
> 恢复，或作为“经典”皮肤重新提供。

The complete code of this design is tagged `design-v1-paper-ink` and branched as `design/v1-paper-ink`
(commit `2d95177`, 2026-10-05). This folder keeps what you need to look at it without checking anything out.

## What is here

| Path | What |
| --- | --- |
| `screenshots/` | The 13 review shots (en and zh-CN, 1280x800, demo world) from `docs/release/review/` |
| `store-art/` | The Steam capsule candidates from `steam/art/store/` (bonsai at 100, 1,000, 10,000 h) |
| `tokens.css` | A copy of `src/renderer/src/styles/tokens.css` (light and dark palettes, motion flags) |

## The design in one page

- **Look.** "Paper and ink" (PLAN 8.3): warm paper `#f6f1e7`, ink `#1f1b16`, vermilion accent `#c8402b`, jade progress
  `#2f7d6b`, gold `#c9a227`; dark "moonlit ink" variant. Goal colours are Okabe-Ito. Fonts are Inter, Noto Sans SC and
  JetBrains Mono (`@fontsource`). Radius 10 px, thin 1 px lines, flat cards, no textures.
- **Layout.** Left sidebar (208 px) with lucide icons: Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log,
  Settings. Header row: the timer bar (node picker, mode select, elapsed time, Start/Pause/Stop), chain flame with Rest
  Token pips, Steam status dot. Page content in a scrolling main column, window 1280x800 (minimum 960x640).
- **Progress visuals.** Thin linear bars (`ProgressBar`, `HatchedBar` for the unplanned share), the daily `Ring`, a small
  procedural bonsai per mastery (`visuals/bonsai.ts`, trunk on a log scale, gold at 10,000 h), 12 rank sigils
  (`visuals/sigil.ts`), achievement medals with a metal tier and a glyph (`visuals/medal.ts`), the streak flame
  (`visuals/flame.ts`), the 100x100 Hour Mosaic, a d3-hierarchy goal graph and a 371-day heatmap.
- **Game feel.** Celebrations only after practice (Results screen, tiers T1 toast to T4 grand ceremony), synthesized
  WebAudio, Reduce Motion and Quiet modes, no guilt copy (`tests/copy-lint.test.ts`).

## Restoring it

- Look at it: `git switch design/v1-paper-ink` (or `git worktree add ../iwbam-v1 design-v1-paper-ink`), then `npm run dev`.
- Bring single files back: `git checkout design-v1-paper-ink -- src/renderer/src/styles src/renderer/src/visuals`.
- Keep it as a skin: the colours are CSS variables in `tokens.css` and the SVG builders take a `Palette`
  (`visuals/palette.ts`), so a later redesign can ship this look as a "Classic" theme next to the new one.
