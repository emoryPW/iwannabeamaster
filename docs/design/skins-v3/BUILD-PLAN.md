# Skins v3 build plan (lead: Opus design lead, 2026-10-11)

Owner choice (2026-10-11): build all four skins, in order **ukiyoe -> danqing -> tabletop -> card-album**, after the pixel
fine-tuning. Art direction: `SKIN-LINEUP.zh-CN.md`. Approved look: the mockups `docs/design/skins-v3/<id>/index.html` and their
`shots/` (the production skin should look like its mockup, adapted to the real data and the contract).

## Rules every skin task obeys

- **Contract only** (`docs/design/pixel-quest/SKINS.md`, IMPLEMENTATION section 8): a skin is a folder
  `src/renderer/src/skins/<id>/` with `index.ts` (`defineSkin`), `tokens.css`, `fonts.css`, `css/*.css`, `parts/*.tsx`
  (glob-registered, `part = { name, component }`), its own `model.ts` for stated pure derivations, and its locale namespace
  `skin-<id>` (en and zh-CN identical keys). No page, hook, data module or shared type changes; the only allowed shared
  edits are the skin's row in `src/shared/skins.ts` (`SKINS`, `BUILT_SKINS`, `SKIN_META`, `SKIN_PREVIEW`), the Settings skin
  name keys, `credits.ts` entries for its fonts, and `docs/`. If a skin needs more, it requests a contract change.
- **All 18 parts** (`PART_NAMES` in `skins/types.ts`, including `MaterialBadge` and the shell `ShellFrame` and `Panel`) or the
  fallback where the table in section 3.4 allows it. Every picture carries data only together with a table alternative.
- **Honest numbers**: the same HeroView/questViews data as pixel. Themed names (stations, seals) are additions; real rank
  names stay visible. No currency, rarity or boost.
- **Colour**: tokens in 6-digit hex in the skin's `tokens.css` under `skinTokenSelectors(id)`; SKN-12 contrast gates for every
  surface; at least five clearly used colours; not blue-dominated.
- **Grain**: `smooth` (rem scale at `--ui-scale`, Electron zoom = uiScale per `zoomFor`). Layout tiers in CSS px at the
  skin's own breakpoints; minimum window 960 x 640; the shell contract SKN-10 must pass.
- **Fonts**: OFL fonts, vendored (npm `@fontsource/*` like the existing Inter / Noto packages, or files under the skin's
  `assets/fonts/` with their licence file and a `credits.ts` entry, ABT-03). CJK display faces must be subset to the used
  characters (reuse `docs/design/pixel-quest/tools/collect-chars.mjs` and the subset script) so the bundle stays reasonable;
  pack-verify must list their licence files.
- **Motion**: finite or compositor-only (transform/opacity) animations, `html[data-hidden]` pauses everything, Reduce Motion
  gives static frames, Quiet gives no celebration pictures (CEL-04). Idle CPU within 3 % (`scripts/measure-idle.mjs`).
- **MaterialBadge** in non-pixel skins: draw the 11 materials in the skin's own idiom (ukiyoe: seals and lacquer finishes;
  danqing: jade, bronze, gilt; tabletop: coins and wax; card-album: card foils), coloured from per-material tokens the skin
  declares (`--mat-<material>-1..n`), with the badge emblem plate, idle and promotion modes as in the pixel contract
  (`onPromotionEnd` once). No PNG required; SVG + CSS.
- **Readable text** keeps working (it swaps fonts to the reading face); `data-theme` stays set.
- **Gates per task**: targeted vitest, side-effect-free tsc, eslint on own files, SKN-10/11/12 for the skin, axe in jsdom; per
  skin at the end: `tests/a11y/run-axe.mjs --skins <id>`, the target sweep, the standard shot set (1280 x 800 en/zh-CN, 960 x
  640, Readable, 炫彩 on), `measure-idle`, full E2E with the skin selected.

## 炫彩模式 (K0, shared, before any skin)

- Device pref `flashyOutline: boolean` (default false) next to `readableText` (device.json only; zod schema `.default(false)`
  on the full schema like `avatarHeadwear`; patch shape default-free); `appearance` sets `html[data-flashy]`; Settings toggle
  "炫彩模式 / Flashy outlines" with a one-line hint, in the General section near Readable text.
- Skin contract (SKINS.md new section): a skin may style `html[data-flashy]` as static metallic outlines on frames, windows,
  HUD and badges; a shared tiny scheduler (`skins/_kit/sheen.ts`) marks ONE visible window at a time with `data-sheen` for
  1.2 s every 8 s, rotating through `[data-ui=panel]` windows in view (IntersectionObserver), paused while hidden or under
  Reduce Motion, no rAF loop; skins animate only `transform` inside an overflow-clipped pseudo-element for the sweep.
- Pixel skin implementation: stepped highlight pixels along the 9-slice frame edge (gold/silver ramp tokens), no smooth
  gradients (SKN-15), sweep with `steps()`.
- Tests: pref load/patch, Settings toggle, data-flashy applied/removed, scheduler marks one window, pauses on hidden and
  Reduce Motion, idle CPU with flashy on (measure-idle scenario), axe unchanged.

## Per-skin tasks (same seven for every skin; S1 first, S2-S6 in parallel, then S7)

| Task | Owns | Content |
| --- | --- | --- |
| S1 tokens, fonts, registration | `skins/<id>/{index.ts,tokens.css,fonts.css,assets/**}`, `locales/*/skin-<id>.json`, `src/shared/skins.ts` (its row), Settings skin name keys, `credits.ts` entries, `tests/skins/<id>.tokens.test.ts`, pack-verify licence paths | palette from the mockup, contrast gates, fonts vendored and subset, skin selectable in Settings, a minimal frame so the app runs |
| S2 frame, panel, icon | `skins/<id>/parts/{ShellFrame,Panel,Icon}.tsx`, `skins/<id>/css/{shell,panel}.css` | the mockup's frame (menu, HUD row, bottom timer bar), windows with title plates, icons in the skin's idiom (game-icons SVG restyled), `--frame-*` published, SKN-10 |
| S3 scene parts | `HomeScene`, `RankTrack`, `StreakEmblem`, `RestTokens`, `DayRing`, `MasteryPortrait` | the mockup's camp scene and rank route (ukiyoe: Tokaido stations to Fuji; danqing: mountain gates; tabletop: dungeon levels; card-album: rank cards), with tables |
| S4 achievements and badges | `AchievementItem`, `AchievementWall`, `MaterialBadge` | seals / jade / wax / cards per skin, the wall contract ids, the 11 materials and emblem plate |
| S5 data pictures | `MosaicPainter`, `GraphNode` (+ graph metrics), `BranchMark`, `HeatmapPainter`, `BarsPainter` | the skin's idiom for mosaic, graph, heatmap (continuous heat via `withHeat`), bars, with tables |
| S6 celebration art | `CelebrationArt` (all kinds incl. material, light toast/banner), `feel.Confetti` | ukiyoe: falling sakura and gold leaf; danqing: flying ribbons and lanterns; tabletop: d20 roll and sparks; card-album: card flip and holo burst; CEL-04 |
| S7 polish and shots | `docs/design/skins-v3/<id>/production/**` | standard shot set, run-axe --skins, target sweep, measure-idle, E2E with the skin, a findings list; the lead reviews by eye before commit |
