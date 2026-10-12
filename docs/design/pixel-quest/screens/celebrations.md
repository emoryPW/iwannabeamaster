# Celebrations: toast, banner, ceremony, grand ceremony (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. No route: `<CelebrationHost/>` lives inside `app-header` and presents beats after practice (`features/celebrations/`, planner `src/core/celebration/director.ts`). Companion: `results.md` (the screen that opens with them). Binding inputs: `../DESIGN-SYSTEM.md` 5.5, 5.6, 5.15; `../SKINS.md` 3.3 (`CelebrationArt`); `../maps/pages-a.md` section 8; BRIEF 6.1 (celebrate at the end, never during practice, no guilt, at most 3 flashes a second).

## 中文摘要

- 四档庆祝：T1 小提示（5 秒）、T2 横幅（2.5 秒，少量像素纸屑）、T3 典礼（对话框，约 4 秒）、T4 大典礼（到达“大师”，约 10 秒）；摘要（digest）把多条合并成一句“有 N 件值得一提的事”。
- 新增一种庆祝：**升级**。没有新的存储事件：由 `levelUpsOf(summary)` 从本次变化算出，升到哪一级都是 T2 横幅，逢 10 的倍数（20、30、40、60、70、80、90）是 T3 典礼；与段位提升同时发生的升级并入段位典礼（“同时你升到了 17 级”）。
- 典礼画面用 SVG 像素精灵和 CSS 色带拼成（不用 canvas），所以“减少动效”和“安静模式”下依旧满足旧测试：没有 canvas；安静模式没有图片和声音。
- 像素纸屑：1 到 2 个艺术像素的方块，不旋转、不渐隐，最多 120 个，1.5 秒，15 帧每秒，页面隐藏时停止；整屏亮度变化每秒不超过一次（实际只变 3 像素的边框色）。
- 区域位置跟着外壳变量走，不再写死 `top-16`；中等窗口下典礼打开时轻提示区暂时隐藏，避免遮住关闭按钮。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Unchanged: `CelebrationHost` plans with `planCelebration`, plays light beats (T1, T2) in a fixed region and heavy beats (T3, T4) one at a time as a `Dialog`; every title is announced through `useAnnounce`; `decideResults` still routes to Results or to a `+47 min` toast. Only the look, the placement, one new beat kind and the pixel confetti change. |
| New beat kind | `levelUp`. Planned from `ChangeSummary`, not stored: `levelUpsOf(summary)` compares `levelOfSec` of the mastery root before and after (`path.at(-1)`); `planCelebration(events, ctx, { levelUps })` (optional third argument, additive) turns each into a beat. T2 banner for any level, **T3 ceremony when the new level is a multiple of 10** (20, 30, 40, 60, 70, 80, 90); levels 10, 50 and 100 coincide with the rank-ups at 100 h, 2,500 h and 10,000 h and are absorbed. A rank-up in the same change absorbs the level beat of that mastery and its ceremony adds one line (`rankUp.alsoLevel`). Over the 10,000 hours this adds at most 7 extra heavy ceremonies. |
| Art | One skin part, `CelebrationArt`, draws the stage (hero, region tile, rank emblem, item frame, campfire, level emblem). It is built from **SVG path-run sprites and CSS bands only**: `CEL-04` requires that no `canvas` exists in the document under Reduce Motion and that Quiet beats have no `img`. Only the confetti is a canvas, and only when motion is allowed. |
| Hero | The outfit follows the rank group of the **new** rank (cloth 0 to 2, leather and mail 3 to 5, plate 6 to 8, gold 9 to 11); a new outfit is announced with a chip (`rankUp.outfit`). The outfit is a cosmetic earned by hours only. |
| Flash budget | The director's `flashes` stay as budgets. The pixel skin changes the colour of the 3 art px window ring at most once per second during the first 3 s of T3 and T4 and changes nothing else over a large area; the scrim goes from a 25 % to a 50 % checker once when the dialog opens (one way, not a flash). Under WCAG 2.3.1 nothing here is a general flash (area under 25 % of the viewport). |
| Placement | The light region follows the shell variables of `shell.md` 0.1: `top: calc(var(--frame-top) + 4 * var(--px))`, `right: calc(var(--frame-right) + 4 * var(--px))` (no more `top-16`), `z-index` 55 (above dialogs at 50, below the toast region at 60). |
| Pause on hover | Recommended, not required by any test: a light beat does not expire while the pointer is over it or focus is inside it (WCAG 2.2.1). |

## 1. Beat catalogue

Tier and kind come from the planner (unchanged except `levelUp`); art kinds are `CelebrationArt` props (`SKINS.md` 3.3).

| Kind | Tier | Presentation (normal) | Art | Title key (`celebrations:`) | Detail | Cue |
|---|---|---|---|---|---|---|
| `achievement` T1 | 1 | toast | item frame 16 with the glyph | `achievement.title` | description | `achievement` |
| `achievement` T2 | 2 | banner | item frame 24 | `achievement.title` | description | `achievement` |
| `achievement` HOURS, TOTAL_HOURS, DAYS, singles T3 | 3 | ceremony | item frame 48 on a pedestal | `achievement.title` | description | `achievement` |
| `achievement` STREAK T3 | 3 | ceremony | campfire, `min(days, 24)` lit logs, flame level by `flameLevel` | `achievement.title` | description | `achievement` |
| `achievement` T4 (STREAK 1000 and 10000) | 4 | grand | the same art with the gold ramp and halo | `achievement.title` | description | `achievement` |
| `rankUp` | 3 | ceremony | hero (new outfit), region tile, numbered rank emblem 32 | `rankUp.title` | outfit chip, region chip | `rankUp` |
| `rankUp` to Master (rank 11, absorbs HOURS_10000) | 4 | grand | gold hero with halo, Master's Tower tile, emblem 12 | `rankUp.title`, `grand.body` | | `rankUp` |
| `levelUp` | 2 | banner | level emblem 24 (shield shape with `17` in PQ Num) | `level.title` | `level.detail` | `achievement` |
| `levelUp` at a multiple of 10 | 3 | ceremony | hero portrait 32 and a PQ Display `Lv 20` chip | `level.title` | `level.detail` | `rankUp` |
| `dailyTarget` | 2 | banner | day ring 24 (30 lit dots, bonus dots when over) | `dailyTarget.title` or `titleOther` | none | `dailyTarget` |
| `benchmark` | 1 | toast | signpost with a flag 16 | `benchmark.title` | none | `benchmark` |
| `node` | 2 | banner | checkered flag 24 | `node.title` | none | `benchmark` |
| `restToken` earned or used | 1 | toast | tent 16 (rolled-out bedroll when earned) | `restToken.earned` or `used` | none | `achievement` when earned, none when used |
| `digest` | 1 | toast (`achievement-toast`, `data-kind=digest`) | open chest 16 | `digest.title` | none | `achievement` |

Absorption rules stay as in `director.ts` (a `RankUp` absorbs the HOURS and TOTAL_HOURS beats it crossed, ladders keep their highest rung, at most 3 heavy beats with the rest demoted to T2, more than 3 light beats in 10 s become one digest). The `levelUp` rules are in section 0.

## 2. Region, placement and sizes

| Item | Full (1280 x 800) | Medium (960 x 640) |
|---|---|---|
| Light region | fixed, `right: calc(var(--frame-right) + 4 * var(--px))`, `top: calc(var(--frame-top) + 4 * var(--px))` (about y 56 at Full: the shell publishes `--frame-top` = 52), `max-width` 192 as in `shell.md` 2.5, gap 4 between beats, `pointer-events: none` with `auto` on children | same |
| Toast (T1) | 168 wide, 28 to 60 high | same |
| Banner (T2) | 192 wide, 40 to 72 high | same |
| Ceremony dialog (T3, T4) | 224 wide (the `md` width of the pixel dialog frame in `shell.md` 2.4), about 229 high (T3) and 249 (T4, one more text line), centred, `max-height: calc(100% - 16 art px)` with an inner scroll | same (fits, 304 available) |
| Ceremony versus region | no overlap (dialog right edge 432, region left edge 440 for a banner and 464 for a toast, region right edge 632 of 640) | the dialog (x 128 to 352) and a toast (x 304 to 472) or banner (x 280 to 472) would overlap the close button: **while `[aria-modal="true"]` exists the region is `visibility: hidden`** (CSS only, `html:not([data-tier=full]) body:has([aria-modal="true"]) [data-testid=celebration-host]`); beats keep their timers and are still announced and listed on Results |

Compact and Tight: toasts and banners keep their widths (clamped to the viewport minus 8); the ceremony stage shrinks to 56 high with the 32 portrait instead of the full hero, and the dialog scrolls inside; at Tight the stage is only the emblem (32) beside the title.

## 3. Light beats

**Toast (T1).** Small window (3 art px frame, notch 1, no bevel, 2 art px hard shadow), padding 4. Row: kind icon 16 | text column | dismiss button (`--target` hit area (12 x 12 art px at least), pixel `×`, `aria-label` `celebrations:dismiss`). Title in PQ Text white, up to 2 lines; detail in PQ Text silver, clamped to 2 lines (reading sans clamped to 3 lines when the description is 80 characters or more), full text in `title`. Lifetime 5 s (`DURATION[1]`). Element: `data-testid` `achievement-toast` (kinds `achievement`, `digest`) or `celebration-toast`; attributes `data-beat`, `data-kind`, `data-tier`, `data-presentation` unchanged.

**Banner (T2).** Same window, 192 wide, with a 1 art px `--gold` ring inside the frame (replaces `border-gold`), icon 24, title in PQ Head (up to 2 lines), detail as above, pixel confetti over the whole card, dismiss button. Lifetime 2.5 s. Banner text stays one string (`Unlocked: Rain or Shine`); no colour split of the name (it would change `textContent` spacing).

**Digest.** `Nice. 3 things worth noting.` with the open chest. It replaces up to all light beats; `Results` lists the names behind it (`results.md`).

## 4. Ceremony (T3) and grand ceremony (T4)

A `Dialog` (portal, direct-parent scrim, `aria-modal`, focus trap, Escape and `data-autofocus` unchanged) with `data-testid="rank-up-dialog"` for **every** heavy beat. Inner `div` keeps `data-beat`, `data-kind`, `data-tier`, `data-presentation`, `data-gold`, `data-dim` and the inline `animationDuration` (these attributes live on the inner div, `CEL-04`).

Dialog body (outer 224 wide, body 210), top to bottom:

| Part | y | h | Content |
|---|--:|--:|---|
| Title bar | 0 | 14 | the pixel dialog title bar of `shell.md` 2.4 (icon 12, the heading in PQ Text white on `--band`: `rankUp.heading` "New rank", `level.heading`, `streak.heading`, `hours.heading`, `days.heading`, `milestone.heading`, `grand.heading` "Ten thousand hours"; a 12 x 12 close button) |
| Stage | 18 | 100 | 210 x 100 picture, see below (`aria-hidden` except the one labelled `img`) |
| Title | 122 | 32 | the beat title in PQ Head, centred, up to 2 lines (`rankUp.title`: `You reached Apprentice. That took 100 h of real practice.`) |
| Mastery line | 156 | 8 | `rankUp.mastery` (mastery title), silver |
| Detail | 166 | 10 to 20 | description or `level.detail` or the `alsoLevel` line, reading sans when 80 characters or more |
| Grand text | | 20 | T4 only, `grand.body`, reading sans |
| Why | | 20 | `celebration-why`: `Why you started: {{why}}` from the root note, reading sans, user text up to 200 characters, clamped to 3 lines with the full text in `title` (no italics) |
| Footer | | 18 | primary `Skip` (`celebration-skip`, `data-autofocus`), right aligned, 14 high |

Stage composition (all positions inside the 210 x 100 stage; the backdrop is CSS: three sky bands (navy 0 to 34, blue 34 to 58, light sky 58 to 78) with 4 art px 50 % checker seams between them, then ground green 78 to 100 with a teal seam, plus 12 seeded white star pixels as one sprite):

| Kind | Elements |
|---|---|
| `rankUp` (T3) | hero 48 x 72 at x 81, y 8 on the ground; numbered **rank emblem** 32 x 32 at x 166, y 8 with `role=img` and the label `rankUp.sigil` (`Rank sigil: 3`, so `getByRole('img', { name: /Rank sigil/ })` keeps working); region tile 36 x 36 at x 8, y 44 with a chip under it (`rankUp.region`, solid chip, 8 high); when the outfit tier rose, a chip `rankUp.outfit` at the bottom centre |
| `rankUp` to Master (T4) | same, hero in the gold outfit with the cyan dither halo (14 art px radius, an SVG sprite), Master's Tower tile, emblem 12, three confetti bursts, window ring in `--gold` |
| `levelUp` (T3) | hero portrait 32 and a chip with `Lv 20` in PQ Display (24 high) at the top centre; hero 48 x 72 below it |
| `achievement` HOURS, TOTAL_HOURS, singles | item frame 48 x 48 centred at y 20 on a 56 x 6 pedestal, the tier ramp and 1 to 4 corner pips; `role=img` labelled with the achievement name (the old test reads it by that name) |
| `achievement` STREAK | campfire sprite with `min(days, 24)` lit logs, `role=img` labelled `streak.flame` (`Chain flame, 25 days`) |

Text never sits on the stage except on solid chips (axe cannot resolve contrast over pictures).

Timeline:

| t | T3 (4 s) | T4 (10 s) |
|---|---|---|
| 0 | dialog appears in 2 `steps()` frames (120 ms); scrim 25 % to 50 % | same, window ring gold |
| 0 to 3 s | confetti burst (90 particles, 1.5 s); hero 2 frame cheer at 2 fps; ring colour swaps once per second | bursts at 0, 3 s and 6 s (120, 60, 60); halo alternates 2 frames at 1 fps; ring swaps once per second until 3 s |
| after | everything static | static halo (frame 1) |
| end | next heavy beat, or the dialog closes and focus returns to the previous element | same |

## 5. Variants (the matrix `CEL-04` and `CEL-05` pin)

| | Normal | Reduce Motion (not Quiet) | Quiet (with or without Reduce Motion) |
|---|---|---|---|
| `data-presentation` | `toast`, `banner`, `ceremony`, `grand` | `card` for every tier | `text` for every tier |
| Art | full stage and icons | the same pictures, frame 1 only (no halo animation, no cheer), still SVG | none: no `img`, no stage, no icon in the dialog |
| Confetti | pixel canvas (caps 48, 90, 120) | none, and no `canvas` in the document | none |
| `data-gold` | T4 only | absent | absent |
| `data-dim` | heavy beats | absent | absent |
| Fade | none | inline `animationDuration: 150ms` (`REDUCED_FADE_MS`) | none |
| Sound | cue per beat | cue per beat | none |
| Dialog | yes for T3 and T4 | yes | yes (a plain text dialog: heading, title, why, `Skip`) |

Both Reduce Motion rules use the CelebrationHost reading (an explicit `off` beats the OS setting, R14), never the Wizard one.

### 5.1 Other states

| State | What happens |
|---|---|
| First beat ever | the first celebration is normally the toast for `The First Hour` (T1) after 60 credited minutes, shown after practice stops; nothing special |
| Loading | nothing renders until a beat exists; the host is an empty region |
| Error | `CelebrationHost` and the ceremony get their own `ErrorBoundary` with a null fallback (the host sits inside `app-header`, outside the route boundary), so a failing sprite cannot take the page or the timer down; the beat is still announced through `live-polite` and listed on Results |
| Long text | toast detail clamps to 2 or 3 lines with the full text in `title`; the ceremony `why` clamps to 3 lines; titles wrap and are never truncated |
| Chinese | `解锁成就：风雨无阻` is 9 characters (54 art px) and fits one toast line; the `why` line reads `你的初衷：...`; the dialog text is 12 px glyphs, reading sans 14 / 24 for paragraphs |
| Archived mastery | a mastery archived while a ceremony is queued keeps its title (`masteryTitle` is captured when the beat is presented); no special look |
| Many beats | at most 3 heavy beats play one at a time, extra heavy beats become banners, more than 3 light beats in 10 s become one digest |

## 6. Pixel confetti

New skin file (`skins/pixel/feel/PixelConfetti.tsx`) that keeps the data contract of `Confetti`: `<canvas aria-hidden data-testid="confetti">`, props `count`, `seed`, `width`, `height`, `burst`, `colors`, `reduceMotion`; renders nothing under Reduce Motion. Logical size = the box in art px; CSS size `calc(W * var(--px))` with `image-rendering: pixelated`. Particles are 1 or 2 art px squares moved by whole art px, no rotation, no alpha fade, lifetime 1.5 s, gravity 1 art px every 4 frames, 15 frames per second (one `requestAnimationFrame` loop that skips frames and stops when the last particle dies); only `fillRect` (so the jsdom `Ctx2D` stub works); seeded `createRng` from `feel/rng.ts`, never `Math.random`; colours from `SkinDefinition.feel.confetti` (yellow `#FFCD75`, cyan `#73EFF7`, lime `#A7F070`, white `#F4F4F4`, orange `#EF7D57`). Caps per tier: T2 48, T3 90, T4 120 at once (DESIGN-SYSTEM 5.15). The loop pauses and clears when `document.hidden`. `prt.test.tsx` stays valid for the classic `Confetti`; the pixel one gets its own tests (determinism, `fillRect` count per live particle, one clear per frame, no draw under Reduce Motion).

## 7. Test ids and data attributes

Kept: `celebration-host` (`role=region`, `aria-label` `celebrations:region`), `achievement-toast`, `celebration-toast`, `rank-up-dialog`, `celebration-skip`, `celebration-why`, `confetti`; `data-beat`, `data-kind`, `data-tier`, `data-presentation`, `data-gold`, `data-dim`; announcements through `live-polite`. New: `data-kind="levelUp"`, `celebration-stage` (the picture box), `celebration-region` and `celebration-outfit` (the chips), `celebration-level` (the extra line of an absorbed level). Tests to extend, none to rewrite: `CEL-03` (add `You reached level 17.` for a level beat and the `alsoLevel` line in a rank-up), `CEL-04` (the matrix above), `CEL-05` (a level-up alone opens Results in `events` mode, see below), `CEL-06` (axe with the pixel dialog), the `dir.test.ts` planner tests (additive argument, `maxFlashesPerSecond` unchanged).

`decideResults` and `hasBeat` (`session.ts`) must treat a planned `levelUp` as a beat: call `decideResults(mode, events, beats.length > 0)` or add `levelUps.length > 0` to the check, otherwise a plain level-up would only toast in the default `events` mode.

## 8. Copy

Existing keys are unchanged (they are pinned by `CEL-01` to `CEL-06`). New keys in namespace `celebrations` (ban lists apply). Plurals: none. Terms: Level 等级, Region 区域, Outfit 装备 (new glossary words for `docs/dev/copy-deck.md`).

| Key | EN | ZH |
|---|---|---|
| `level.heading` | New level | 新等级 |
| `level.title` | You reached level {{level}}. | 你升到了 {{level}} 级。 |
| `level.detail` | {{left}} to level {{next}}. | 距离 {{next}} 级还差 {{left}}。 |
| `level.sigil` | Level {{level}} | {{level}} 级 |
| `rankUp.alsoLevel` | That also made you level {{level}}. | 同时你升到了 {{level}} 级。 |
| `rankUp.region` | Region: {{region}} | 区域：{{region}} |
| `rankUp.outfit` | New outfit: {{outfit}} | 新装备：{{outfit}} |
| `outfit.0` | Cloth | 布衣 |
| `outfit.1` | Leather and mail | 皮甲 |
| `outfit.2` | Plate | 板甲 |
| `outfit.3` | Gold | 金辉 |
| `grand.hero` | The hero, in gold | 金色的英雄 |

`grand.bonsai` and the bonsai label stay for the classic skin; the pixel skin labels its T4 picture with `grand.hero`, so `CelebrationArtProps` gets `label: string` (the page picks it exactly as `Visual` does today) plus `level?: number`, `outfitChanged?: boolean`, `regionIndex?: number` (the same additive extension as `progress?: number` of `shell.md` A9). Region names (`Hilltop Town` / `山城`) come from the new `src/shared/regions.ts` table (`DESIGN-SYSTEM.md` 6.3, data wave), never from the locale files.

## 9. Accessibility notes

Every beat is announced once through `live-polite` (title text), so the visual card does not need `aria-live`. The ceremony is a modal dialog named by its heading; the stage is `aria-hidden` except the single labelled `img`. Dismiss and Skip are real buttons with 24 CSS px targets. The ceremony text colours are white, silver and cyan on Navy (10.31, 5.00, 8.33); chips use ink on lime, cyan or silver. Focus returns to the element that had it before the dialog opened. With sound off, quiet on and Reduce Motion on the same information reaches the player as text.

## 10. Skin components

`CelebrationArt` (stage and icons), `Panel` (the toast and banner windows), `Icon`, `MasteryPortrait`, `RankTrack` region data, `DayRing`, `StreakEmblem`, `AchievementItem` (`mini`, `detail`), `Dialog` (restyled by the skin layer), `PixelConfetti` through `SkinDefinition.feel`. A later skin supplies its own art (summit flag, card flip, struck medal) against the same `CelebrationArtProps`; the planner, ids and the variants matrix are skin independent.

## 11. Open questions

1. `levelUp` as an optional third argument of `planCelebration` (this spec) versus a stored `LevelUp` domain event (a contract change in `src/shared/contract.ts`). The argument keeps the store and the contract untouched.
2. Multiples of 10 as the T3 rule is a proposal; the alternative is T2 for every level and T3 only for rank-ups.
3. Hiding the light region while a ceremony is open below the Full tier costs unseen toasts; the other option is to hold them until the dialog closes (a change in `CelebrationHost`).
4. `CueName` additions: none needed here (level reuses `achievement` and `rankUp`); the `tick` cue belongs to Results.
