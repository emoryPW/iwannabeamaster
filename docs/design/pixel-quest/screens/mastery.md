# Mastery workspace: character sheet, skills, goal tree, fog map, edit goal (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/mastery/:id`, root `data-testid="page-mastery"` (the menu entry `Masteries` stays current). Binding inputs: `../DESIGN-SYSTEM.md` (2.4, 3, 5.3, 5.8, 5.10, 6.3), `../SKINS.md` (3.2, 3.3), sample `../../v2-proposals/D-pixel-quest/mastery.png` and spec D sections 3, 10 and 12, `../maps/pages-a.md` section 4 (every id, flow and test MST-01 to 08), `../maps/data-visuals.md` 3.1, 3.4, 3.6, 3.10. Frame, HUD, number helpers and example data: `shell.md` (read 0.1 to 0.4). Sibling specs used: `plan.md` (status shapes), `benchmarks.md` (the dialog the panel opens), `log.md` (the manual-time dialog).

## 中文摘要

- **角色面板**（左上）：英雄站在底座上，旁边是头部/身体/手持三个装备格（下一档装备以剪影显示），右边是名字、段位、`Lv 16`、`273.0 小时 / 10,000 小时`、**哪些小时计入段位和等级、哪些计入成就**（234.5 小时）、等级/段位/大师三条 10 格进度条；下面写着“相当于不间断练习 11.4 天”和“为什么”。
- **技能窗口**（右上）：每个一级子目标一行（图标、名字、`Lv 7`、小时、10 格“到下一级”进度条、百分比、“还差 12.2 小时到 Lv 8”），最后一行是“技能合计 37”。行数不限（最多 100 个子目标），在窗口里滚动；点一行就在目标树里选中它。
- **目标树窗口**（左下）三个页签：**大纲**（可访问的树，键盘操作全部保留，每行多了 `Lv` 和 10 格小进度条）、**导图**（地下城地图：房间大小 = √小时，走廊连接；缩放只有 1x/2x/3x 三档，保证像素不糊）、**小时方格 = 战争迷雾地图**：100 x 100 格，一小时点亮一格，按“生长的正方形”顺序揭开，等级 = 完整正方形的边长，每个一级子目标一种地貌图案，右边是图例。
- **编辑窗口**（右下）保留全部功能：标题、时间目标、备注/为什么、颜色（带形状）、完成开关、**时间规划（40 格条，实心 = 已规划，格纹 = 未规划）**、计划、里程碑、开始计时/补记时间/添加里程碑、移到另一个上级、归档、删除。删除是对话框（保留“并入上级”和“连小时一起删”两种方式和输入标题确认）；移动是下拉框加按钮（测试依赖原生下拉）。
- 1280x800 第一屏是示例图的样子；真正的表单比示例长，所以下半部分随页面滚动，不再硬塞进 124 高。960x640 时全部上下排列。
- 小时方格的数据改用**累计小时**（含已有经验），这样“等级 = 正方形边长”才成立；这需要改一条测试正则（见开放问题）。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Row 1: **Character sheet** and **Skills** (as the sample). Row 2: **Goal tree** window (tabs Outline, Graph, Mosaic) and **Edit goal** window. The sample's edit window (192 x 124) cannot hold the real form (title, target with unit, note, colour, done, allocation, plan, three actions, move, archive, delete), so row 2 is as tall as the form needs (about 330 art px) and the page scrolls; the first screen still shows the sample composition (row 1 and the top 108 art px of row 2). |
| Headings | `h2` is the mastery name inside the sheet (`mastery-title`); the sheet's title bar `Character sheet` is a label without a heading (`Panel level="none"`), so the order is `h1` (shell), `h2`, then `h3` for Skills, Goal tree and Edit goal, and `h3` for the panel's Allocation and Plan sections as today. |
| Level | `Lv` from **rolled seconds** for the mastery, each skill and each node (`levelProgress`). A label printed beside a level truncates hours (8.98 h is Lv 2 and prints `8.9 h`). |
| Rolled and credited | One honest pair on the sheet: `273.0 h of 10,000 h` (rolled, drives rank and level) and `234.5 h count for Steam` (credited, `MasteryView.creditedSec`, never shown today). |
| Skills | The depth-1 rows of `treeView` are the skills; the **skill total** is the sum of their levels (37 in the sample). Time logged on the root itself is not a skill: it shows as an extra row `On the mastery itself` when above 0 and is not in the total. Archived skills stay (dimmed, `Archived`) and count. A row is a button that selects that node in the goal tree. |
| Mosaic | The fog map uses **rolled** hours so that level = the side of the largest complete square, as the HUD says (`mosaicView(state, id, { rolled: true })`; baseline and progress-only time become cells). This changes the label wording and one test regex (section 5, open question 1). |
| Graph | Integer zoom only (1x, 2x, 3x art px per unit) so the pixels stay crisp; no wheel-driven fractional zoom; `fitView` becomes "scroll the selected room into view". The ARIA tree, keyboard map, `+N` badges, `tree-ring`, `graph-reset` and the sr-only table stay. |
| Numbers | `shell.md` 0.3: one fixed decimal for hours, floor beside levels, ceil for "to go", `x.y %` spaced. |
| Move | There is **no move dialog** in the code; Move is a native select and a button (R3, MST-04). It stays; a searchable mover is not designed here. |
| Delete | The existing `DeleteNodeDialog` in the pixel dialog frame (`shell.md` 2.4). |

## 1. Layout

**Units and boxes.** As `shell.md` 0.1: art px (1 art px = 2 CSS px at m = 1), coordinates relative to the content box (`main`), usable box after the gutter **518 x 296** (Full) and **358 x 216** (Medium); a titled body is the outer size minus 14 wide and 25 high; line heights PQ Text 8, figures 10, PQ Head 16, PQ Display 20, reading sans 10 (zh 12). Title bar buttons and tabs have a 12 art px hit height.

### 1.1 Full (1280 x 800, content 518 wide; the page is about 535 high with a three-row plan)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Character sheet | 0 | 0 | 210 | 184 | title bar (label), body 196 x 159 |
| Skills window | 214 | 0 | 304 | 184 | title bar `h3` `Skills` and the formula, body 290 x 159 |
| Goal tree window | 0 | 188 | 284 | H | tabs in the title band, body 270 x (H - 25) |
| Edit goal window | 288 | 188 | 230 | H | `h3` `Edit goal`, body 216 x (H - 25) |

`H` = the larger of 222 (the Mosaic body needs 200 + 22) and the natural height of the panel body plus 25. The panel body is about 322 high for a leaf with three plan rows and one benchmark, about 250 for a root, so `H` is about 347 and 275. The goal tree window stretches to `H`. First screen at 296: row 1 plus 108 of row 2 (the top of the Outline and the panel's title, target and note).

**Character sheet body (196 x 159).** Three columns; y relative to the body.

| Part | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Hero and pedestal | 0 | 0 | 56 | 88 | `MasteryPortrait size='sheet'`: 48 x 72 body (outfit by rank group) at x 4, y 4; pedestal 56 x 8 below it |
| Gear slots | 60 | 4 | 28 | 92 | three slots of 28 x 28 with a gap of 4: gear glyph 16 x 16 in the tier ramp, the word `Head`, `Body` or `Hand` (PQ Text) at the bottom of the slot, the **next tier's gear as a 10 x 10 dither silhouette** in the top right corner (none at the last outfit) |
| Outfit lines | 0 | 100 | 92 | 17 | `Leather and mail` (white) and `Next: Plate at 1,000 h` (silver); at the last outfit `The finest outfit` |
| Time equivalent | 0 | 119 | 92 | 8 | `= 11.4 days of nonstop practice` |
| Why | 0 | 129 | 92 | 24 | `Why: Build real systems`, up to 3 lines of reading sans clamped with an ellipsis, full text in `title` (the panel edits it); absent when empty |
| Name | 96 | 0 | 100 | 32 | `h2` `mastery-title`, PQ Head white, 2 lines, ellipsis, `title` |
| Rank | 96 | 34 | 100 | 8 | `Practitioner, since 250 h` (`mastery-rank` is the rank-name span in cyan; `since` in silver; rank 0 prints the name only) |
| Level and hours | 96 | 44 | 100 | 20 | `Lv 16` in PQ Display (yellow) at the left; at the right two lines of figures `273.0 h of` and `10,000 h` (`mastery-hours`, one element, wraps naturally) |
| Which hours count | 96 | 66 | 100 | 16 | `Rank and level use every hour.` and `234.5 h count for Steam.` (silver, 8 each) |
| Level bar | 96 | 85 | 100 | 19 | label line (10): `Level 16 to 17` and `51.6 %` right; blocks (8), S bar 99 wide |
| Rank bar | 96 | 106 | 100 | 19 | `Rank to Journeyman` and `9.2 %`; hidden at Master |
| Master bar | 96 | 127 | 100 | 19 | `Master` and `2.7 %` |

Bars are `ProgressBar variant="blocks" segments=10`, each a `progressbar` with an exact label (`Level 16 to 17: 51.6 %`); the hours behind them (`17 / 33 h`, `23 / 250 h`) are in the `title` and `aria-label`, and on Home. Archived: the portrait has a dither and a line `Archived. The hours still count; no new timers.` (reading sans, 2 lines) replaces `Why` and the time equivalent.

**Skills window body (290 x 159).** A rows region 145 high (six rows of 22 with gaps of 2, then scroll) and a pinned total row 12 high.

| Column | x | w | Content |
|---|--:|--:|---|
| Icon | 0 | 20 | `BranchMark size='row'`: skill icon 20 x 20 on the branch's biome pattern (the same pattern as the fog map, so the pair reads as one identity), colour and shape |
| Name | 22 | 66 | line A (10): branch title (PQ Text white, ellipsis, `title`) |
| Level | 90 | 28 | `Lv 7` (figs, yellow) |
| Hours | 120 | 36 | `51.8 h` (figs; floor to one decimal, `formatHoursFloor`) |
| Bar | 158 | 99 | 10 blocks of 9 (S), 8 high; line B (8) under the row's name column: nothing; under the bar: `12.2 h to Lv 8` (silver, ceil to one decimal) |
| Percent | 259 | 28 | `18.7 %` (figs, cyan), progress to the next level |

(20 + 2 + 66 + 2 + 28 + 2 + 36 + 2 + 99 + 2 + 28 = 287 of 290.) Total row: `Skill total` (PQ Text) and `37` (PQ Head yellow) at the left, the help text right of them. Row example (Machine learning): `Lv 7`, `58.6 h`, 64.0 %, `5.4 h to Lv 8`.

**Goal tree window (284 x H).** The title band holds the tablist at the left (`Outline`, `Graph`, `Mosaic`: inactive tabs 12 high on `--paper-sunken` with a silver outline, the active tab 14 high, `--accent` fill, ink text, rising 2 art px above the band, no bottom line) and the `h3` `Goal tree` at the right in silver. Body 270 wide.

| Tab | Body |
|---|---|
| Outline | header row (12): the hint `Arrow keys move, Enter renames, Delete removes, Alt plus arrow reorders.` at the left and `Add sub-goal` (`node-add`, 12 high) at the right; then the ARIA tree filling the rest, scrolling inside with a pixel scrollbar (rows are 14 high, about 22 visible at `H` = 347) |
| Graph | the dungeon map 270 x (H - 25 - 12) with a 12 high control row: `Zoom out`, `Zoom in`, `Reset view` (`graph-reset`) and the zoom label `2x` |
| Mosaic | fog map 200 x 200 at the left, legend 64 wide at x 206; caption lines below the map (y 204 to 222) |

Outline row (14 high, `role="treeitem"`; columns left to right, widths in art px): hand sprite 12 (only the selected row, in the list's left padding), indent 8 x depth, chevron 7 (`▾` or `▸`, text glyph in Fusion), colour mark 8 (`BranchMark chip`, only when the node has a colour), title (flexible, minimum 24; `span`, ellipsis), chips (`Cleared` lime, `Archived` silver, `Over-allocated` rose, each with its word; `node-over-<id>`), benchmark flags (8 x 8 flag sprite, cyan pending or lime reached, `role="img"` with the existing `Benchmark: ...` label), level `Lv 16` (22, figs yellow), hours `273.0 / 10,000 h` (68, figs, right aligned, never truncated), mini meter (49: 10 blocks of 4 with a gap of 1, 6 high, progress toward the **node's own target**, so the root is a sliver). Selected row: `--band` fill, white text, hand sprite; hover adds a 1 art px `--band-hi` top edge; focus ring is the 2 art px cyan ring drawn inset. Narrow rows drop in this order: the meter, then `Lv`; numbers never ellipsize.

Rows of the example (Outline, depth indent shown by spaces): `AI` Lv 16 `273.0 / 10,000 h`; `Math` Lv 7 `51.8 / 1,000 h`; `Math: Basics` Lv 4 `19.4 / 200 h`; `Math: Drills` Lv **2** `8.9 / 200 h` (8.98 h is level 2, the sample's "9.0 / Lv 3" is a rounding artefact); `Math: Projects` Lv 3 `10.1 / 200 h`; `Math: Review` Lv 3 `13.3 / 200 h`; `Programming` Lv 6 `41.8 / 1,000 h` with a flag.

**Edit goal window (230 x H, body 216).** Sections in order, heights for a leaf node; `gap` 4 between sections:

| Section | h | Content |
|---|--:|---|
| Title and target (two columns of 106, gap 4) | 48 | left: `TitleInput` (label `Title` or `Mastery name`, field 14, `node-title`); right: `DurationField` (label `Target`, number field and unit select side by side, echo line `= 90 min = 1 h 30 min`, `node-target`) and `Set target` (`node-target-save`); the root shows `node-target-fixed` (`A mastery always aims at 10,000 h.`) instead |
| Note or Why | 38 | label (`Note`, or `Why (optional)` on the root), multiline field 30 high (`node-note`) |
| Colour and done | 22 | legend `Colour` over nine 12 x 12 swatches (none, then the 8 goal colours; **each with a shape**: none = hollow square with a slash, then circle, square, triangle, diamond, plus, star, cross, bars); at the right `Mark as done` and the 18 x 10 `Switch` (`node-done`, absent on the root) |
| Allocation | 42 (+10 over badge, + 8 per benchmark flag) | `h3` `Allocation` (8), the 40-block bar (200 x 8; solid blocks = planned, checker blocks = unplanned), `1 block = 25 h` (caption), the summary `6,000 h planned, 4,000 h unplanned` (`alloc-summary`), the rose badge `alloc-over` when over, buttons `Fill unplanned` and `Distribute evenly`, then the benchmark flags list (`flag-<id>`: `⚑ First 100 (100 h)` or `... reached`) |
| Plan | 92 (28 when empty) | `h3` `Plan` (8), up to three rows (`node-plan-<id>`: line 1 `Tue, Oct 6 · 09:00 · 30 min` and the status word with its 8 x 8 shape, line 2 a 79 wide plan meter), `and 1 more block`, `Schedule this` (`schedule-this`) |
| Actions | 12 | `Start timer here` (primary, `node-start-timer`), `Add manual time` (`manual-entry-open`), `Add benchmark` (`benchmark-add`), small buttons in one row (about 157 wide) |
| Move | 22 | label `Move under` over a native select (`node-move`, 170 wide) and `Move` (`node-move-go`, 42); absent on the root |
| Archive and delete | 18 | a 3 art px dotted rule, then `Archive` or `Unarchive` (`node-archive`) and the danger `Delete` (`node-delete`) |

The sections are separated by 1 art px dotted `--ink-soft` rules (not cards): one window, one form.

### 1.2 Medium (960 x 640, content 358 x 216)

One column, every window 358 wide: Character sheet (358 x 184: hero, gear and outfit lines in a left block of 92, the text column is 248 wide, bars M 139 wide), Skills (358 x 184, name column 80, more room for `Lv`), Goal tree (358 x 222 minimum, Mosaic map 200 with a legend of 152, Outline hint wraps to two lines), Edit goal (358 x natural; the two-column pairs keep their 106 + 4 + 106 shape inside 344). About 950 art px in all; `main` scrolls. Tabs, rows and buttons keep their sizes.

### 1.3 Reflow

| Tier | Change |
|---|---|
| Wide (content 678) | row 1: sheet 210 and skills 464 (name column grows); row 2: goal tree 400, edit goal 274 (the two-column form pairs get 4 art px more each) |
| Compact | single column; gear slots, time equivalent and `Why` hide from the sheet (they stay in `title` text); skills rows are two lines (name and `Lv` above, bar and percent below); Outline rows drop the meter first; the panel is one column of fields |
| Tight | the sheet is portrait 32, name, `Lv` and the three bars as rows; skills show icon, name, `Lv` and the bar only; tabs show icon only with `aria-label`s |

## 2. Elements and data

Data stays as today: `useDerived('masteryView', masteryView(state, ctx, id))`, `useDerived('treeView', treeView(state, id))`, local state `tab`, `selected`, `open`, `deleting` in `Workspace.tsx`, and every dispatch listed in `../maps/pages-a.md` 4.3 (`node.create`, `node.update`, `node.setDone`, `node.archive`, `node.delete`, `node.move`, `node.reorder`, `timer.start`, intents `manualEntry`, `benchmarkEditor`, `planEditor`). New pure code (owners `src/core/views/quest.ts`, `src/core/progress/levels.ts`, `src/shared/regions.ts`, `src/renderer/src/skins/pixel/model.ts`; core and shared 90 / 85 gate, fast-check where noted):

| Name | Does | Tests |
|---|---|---|
| `heroView(state, ctx, id)` | `HeroView` of `SKINS.md` 3.2: `level`, `outfit`, `rankIntoSec`, `rankSpanSec`, `creditedSec` (from `masteryView`), `position`, `masteryPct` | golden values for AI, Guitar, Japanese |
| `skillsView(tree)` | `{ rows: BranchView[]; total: number; unsortedSec: number }`: depth-1 rows with `level = levelProgress(rolledSec)`, `toNextSec = level.remainingSec`, `archived`; `total = sum(level.level)`; `unsortedSec` = root `ownSec` | sample: 7, 6, 7, 6, 6, 5 and total 37 (the demo world gives 38) |
| `OUTFITS`, `outfitTier(rank)`, `nextOutfit(rank)` in `src/shared/regions.ts` | four outfits (names, gear names per slot, bilingual `Bi`), `floor(rank / 3)`, `{ tier, name, atHours } \| null` (rank 3, 6, 9 start at 100, 1,000, 7,500 h) | AI: tier 1, next `Plate` at 1,000 h |
| `timeEquivalent(sec)` | `{ days }` = `sec / 86,400` to one decimal | 273.03 h gives 11.4 |
| `mosaicView(state, id, { rolled: true })` | the existing builder with an option: every hour of the mastery (credited, progress only, baseline) becomes a cell, same `branches` and `overflowHours` | MST-08 world: 3 h manual and 2 h baseline give 5 cells |
| `squareCell(i)`, `levelSquare(level)` | growing-square order: `L = floor(sqrt(i))`, `r = i - L * L`, `(L, r)` when `r <= L` else `(2L - r, L)`; the complete square is `level x level` | fast-check: injective on 0 to 9,999, inside 100 x 100; 273 cells are 16 x 16 plus 17 |
| `biomeOf(branchIndex, color)` | 0 to 7: `goals.indexOf(color)` when found, else `branchIndex % 8`; baseline is its own pattern | |
| `roomSide(rolledSec)` | graph room side in art px: `clamp(8 + 2 * round(sqrt(hours)), 10, 28)` | AI 28, Math 22, Basics 16, Drills 14, empty 10 |
| `allocationBlocks(allocatedMin, unplannedMin, targetMin)` | `{ solid, unplanned, perBlockMin }` over 40 blocks, partial boundary block by width | root: 24 and 16, 250 h per block |

| Element | Data | Notes |
|---|---|---|
| Not found | `view` or `tree` null | window with `notFound.title`, `notFound.body` and the link `Back to Masteries` (`a[href="#/masteries"]`) |
| Sheet name, rank | `MasteryView.title`, `rank.name[lang]`, `rank.minHours` | `mastery-title` (`h2`), `mastery-rank` |
| Hero, gear | `heroView.outfit`, `OUTFITS[tier]` | `MasteryPortrait size='sheet' showNextOutfit`; the gear names are cosmetic and earned by hours only; slot `aria-label` `Head: Iron cap. Next: Plumed helm` |
| Level, hours | `heroView.level.level`, `MasteryView.rolledSec`, `MASTERY_HOURS` | `Lv 16`; `mastery-hours` uses `mastery:header.hours` (`{{done}} of {{target}} h`) with `formatHoursFixed`, so a new mastery reads `0.0 h of 10,000 h` |
| Which hours count | `MasteryView.creditedSec` | `Rank and level use every hour.` and `234.5 h count for Steam.` |
| Bars | `heroView.level` (`intoSec`, `spanSec`, `fraction`), `rankIntoSec`, `rankSpanSec`, `rolledSec / 10,000 h` | percent from exact seconds (`51.6 %`, `9.2 %`, `2.7 %`); below 0.05 % prints `less than 0.1 %`; at Master the rank bar is absent, and the Master bar reads `100 %` only from 10,000 h on |
| Time equivalent | `timeEquivalent(rolledSec)` | `= 11.4 days of nonstop practice` (0.01 of a day is not printed) |
| Why | `MasteryView.why` | silent when empty |
| Skills rows | `skillsView(tree)` | `BranchMark size='row'` with `biomeOf`; `Lv`, hours (`formatHoursFloor`), bar, percent `level.fraction`, `to go` (`formatHoursCeil`, one decimal); a button (`skill-row-<id>`, `aria-label` `Select {{title}} in the goal tree`) that selects the node and switches to Outline |
| Skill total | `skillsView.total` | `Skill total 37`; the help text `The levels of your top-level goals added up.` |
| Tabs | `Tabs` primitive | ids and keys unchanged; labels `Outline`, `Graph`, `Mosaic` (zh `大纲`, `导图`, `小时方格`); `Goal tree` is the window heading |
| Outline | `treeView.rows`, `visibleRows`, `isOpen` unchanged | row content in 1.1; `Lv` from `levelProgress(row.rolledSec)`; the title stays a `span` and no other `span` holds a row title (Skills uses `b`, see section 5) |
| Graph | `GraphTab` model unchanged (`nodes`, `focusId`, `describe`, `toggleLabel`) | `GraphNode` part draws rooms; layout (`layoutTree`, `buildModel`), keyboard, ARIA tree, `+N` badges and the sr-only table are unchanged; metrics become skin-supplied (`GraphMetrics`: `ROW 30`, `COL 104`, room 10 to 28, label 64 art px = 21 units, Latin 1 unit = 3 art px, CJK 2 units) |
| Fog map | `mosaicView(..., { rolled: true })`, `squareCell`, `biomeOf` | `MosaicPainter` paints the canvas (200 x 200, 2 x 2 art px per cell, `image-rendering: pixelated`); `HourMosaic` keeps `role="img"`, the label and the sr-only table |
| Fog legend | `mosaic.branches` and `baselineSec` | one entry per branch: 8 x 8 biome swatch (the 2 x 2 pattern at 4x) and `{{label}}: {{hours}} h` as one text node (`Prior experience: 2 h` is asserted); entries wrap to two lines in 64 art px |
| Panel title and target | `TitleInput`, `TargetEditor`, `DurationField` unchanged | commit on Enter or blur, reset on failure, one toast per failure (MST-01) |
| Note, colour, done | `NoteField` (commit on blur), `[null, ...PAPER_PALETTE.goals]` stored hex, `Switch` | swatch buttons keep `role="radio"`, `aria-checked`, `data-testid="node-color-<i>"`; the unselected border class stays `border-line-strong` within 200 characters of `node-color-` in `NodePanel.tsx` (A11Y-04) |
| Allocation | `row.allocation`, `fillUnplanned`, `distributeEvenly` | `HatchedBar` keeps `role="img"`, the label `Allocation: Planned ..., Unplanned ...`, `bar-segment-allocated` and `bar-segment-unplanned` with `data-hatched`; the skin draws 40 blocks by mask (`allocationBlocks`), checker for unplanned (the colour-independent cue). Caption `1 block = 25 h` (`perBlockMin`) |
| Over-allocated | `row.allocation.overMin` | rose chip with a `!` sprite on a sunken fill (rose never sits on a band, contrast 8.5 on the sunken fill), `alloc-over`, and `node-over-<id>` in the Outline row |
| Flags | `row.benchmarks` | `flag-<id>` list in the Allocation section: flag sprite and `{{label}} ({{threshold}})` or `... reached`; the date and pace of a benchmark live on the Benchmarks page (`benchmarks.md`) |
| Plan | `nodePlanView` (`live`), `PanelPlan` unchanged | rows `node-plan-<id>`, `Schedule this` emits `planEditor { nodeId }` |
| Actions | `useDispatch`, `emitIntent` | `Start timer here` is disabled for an archived node; `Add manual time` opens the log dialog (`log.md`), `Add benchmark` the benchmark dialog (`benchmarks.md`) |
| Move | `MovePicker` unchanged | options are full paths with ` > `; errors return as toasts (`CYCLE`, `CROSS_MASTERY`, `DEPTH_LIMIT`) |
| Delete dialog | `DeleteNodeDialog` unchanged | `md` pixel dialog (`delete-dialog`): summary in reading sans, two native radios drawn as 8 x 8 pixel radios (`delete-mode-reassign` default, `delete-mode-cascade`), the typed-title field (`delete-confirm-input`, autofocus when shown), `Keep it` (`delete-cancel`) and the danger `Delete` (`delete-confirm`, disabled until valid); a root offers only the cascade; undo toast after success |

## 3. States

| State | Look |
|---|---|
| Normal | as 1.1 with the example data |
| Not found | the empty window and the link; nothing else renders |
| New mastery from a template (0 h, 8 branches for the AI template) | sheet: cloth outfit, `Lv 0`, `0.0 h of 10,000 h`, bars empty, `Rank and level use every hour.` and `0.0 h count for Steam.`; Skills: eight rows at `Lv 0`, `0.0 h`, `1.0 h to Lv 1`, the list scrolls (six visible); fog map fully fogged, `mosaic-empty` shown instead of the map |
| Blank mastery (root only) | Skills shows `skills.empty` (`Add a sub-goal and it shows up here as a skill.`); the Outline has one row |
| Root hours only | `On the mastery itself` row below the skills, not in the total |
| Archived mastery | sheet shows the archived sentence and a dithered portrait; `node-start-timer` and `manual-entry-open` are disabled; Outline rows silver with `Archived`; the fog map still draws |
| Done node | `Cleared` chip (lime) in its row; the switch is on |
| Over-allocated | chip in the row and in the panel |
| Master (10,000 h) | `Lv 100`, rank bar absent, gold outfit with halo, all three other bars as they stand; the fog map shows a 100 x 100 complete square |
| Long title | sheet name 2 lines with ellipsis, Outline and Skills rows ellipsize with `title`; numbers never |
| Chinese | `Lv` stays Latin; `Rank to 驾轻就熟` label is 8 characters; tab labels `大纲`, `导图`, `小时方格`; paragraphs in reading sans 14 / 24 |
| Depth 8, 1,000 nodes | indent 8 art px per level (64 at depth 8); the Outline renders visible rows only (depth 2 and deeper start collapsed, as today) |
| Loading, error | route `Suspense` and `ErrorBoundary` |
| Graph with more than 3 levels of nodes | deeper subtrees stay behind `+N` badges (`OPEN_DEPTH = 2`) |

## 4. Interactions

**Focus order** (DOM order): the sheet is not interactive; **Skills** (one Tab stop, roving: Up and Down, Home and End move between rows; Enter or Space selects the node, switches to Outline and focuses its row); the **tab list** (one stop, roving Left and Right, Home, End, automatic activation, as `Tabs` today); the tab body (Outline: `Add sub-goal`, then the tree as one stop; Graph: the three control buttons, then the tree; Mosaic: no stop, the canvas is a picture); then the **Edit goal** controls top to bottom (title, target, `Set target`, note, swatches as one radio group, `Mark as done`, `Fill unplanned`, `Distribute evenly`, `Schedule this`, `Start timer here`, `Add manual time`, `Add benchmark`, move select, `Move`, `Archive`, `Delete`).

| Key | Where | Action |
|---|---|---|
| Up, Down, Left, Right, Home, End | Outline row | as today (move, expand, collapse, parent, first, last) |
| Enter | Outline row | edit the title (focus and select `node-title`); Enter in a title field renames and returns focus to the row; Esc discards; keystrokes ignored while an IME composes |
| Delete | Outline row | open the delete dialog |
| Alt + Up, Alt + Down | Outline row | reorder among siblings, focus kept |
| Cmd or Ctrl + N | page | add a sub-goal under the selected node, title selected for typing (unchanged guards: no modal, no IME) |
| Arrows, Enter, Space, Right, Left, Home, End | Graph tree | unchanged |
| `+`, `-`, `0` | Graph tree focused | zoom in, zoom out, reset to 1x and bring the selected room into view (same as the buttons) |
| Shift + arrows | Graph tree focused | pan by 8 art px at the current zoom |
| Enter | single-line fields | commit; multiline commits on Cmd or Ctrl + Enter |
| Esc | dialogs | closes (not while composing) |
| Space | page body | toggles the timer (the Space guard already skips `treeitem`, `radio`, buttons, fields) |

Pointer: clicking an Outline row selects it; a click on the chevron toggles; dragging in the Graph pans in whole art px; the wheel changes zoom by one step per notch; clicking a skill row selects its node. Hover over a legend entry highlights that branch's cells in the fog map with a 1 art px white outline (no animation).

## 5. Test ids

Kept: `page-mastery`, `mastery-title`, `mastery-rank`, `mastery-hours`, `node-add`, `node-row-<id>`, `node-over-<id>`, `node-panel` (the `aside` of the edit window), `node-title`, `node-target`, `node-target-save`, `node-target-fixed`, `node-note`, `node-color-<i>`, `node-done`, `alloc-summary`, `alloc-over`, `alloc-fill`, `alloc-distribute`, `bar-segment-allocated`, `bar-segment-unplanned`, `flag-<id>`, `node-plan`, `node-plan-<id>`, `schedule-this`, `node-start-timer`, `manual-entry-open`, `benchmark-add`, `node-move`, `node-move-go`, `node-archive`, `node-delete`, `mosaic-empty`, `delete-dialog`, `delete-cancel`, `delete-confirm`, `delete-mode-reassign`, `delete-mode-cascade`, `delete-confirm-input`, `tree-focus`, `tree-ring`, `tree-more-<id>`, `graph-reset`, `duration-input`, `duration-unit`, `toast`, `toast-undo`, `progress-fill`. Roles and names that tests read stay: `tab` `Graph` and `Mosaic` (zh `大纲`, `导图`, `小时方格`), `tree` named `Goal graph`, `treeitem` `^Computer Science`, `table` `Goals with practice and target` and `Credited hours by top-level goal`, `img` for the mosaic, the link `Back to Masteries`, the Outline `tree` named `Goals`, the toasts and messages quoted in MST-01 to 06.

New: `mastery-sheet`, `sheet-hero`, `sheet-gear-head`, `sheet-gear-body`, `sheet-gear-hand`, `sheet-bar-level`, `sheet-bar-rank`, `sheet-bar-master`, `skills-window`, `skill-row-<id>`, `skills-total`, `skills-unsorted`, `goal-tree`, `fog-map`, `fog-legend`, `fog-caption`, `graph-zoom-in`, `graph-zoom-out`.

Hazards and test changes:

1. **`MST-08`** asserts `getByRole('img', { name: /Hour mosaic, 5 credited hours/ })`. With rolled data the label becomes `Hour mosaic, {{hours}} hours` (in this test world all five hours are credited or baseline, so the number stays 5): the regex needs `credited ` removed. If the lead keeps credited data (open question 1) nothing changes and the caption must not claim level = side of the square.
2. **`MST-03`** queries `queryByText('Linear algebra', { selector: 'span' })` and expects `null` while its branch is collapsed: row titles of the Outline are the only `span`s with that text; the Skills list therefore renders titles in `<b>` (reset to `font-weight: 400`), and the legend text is in `<li>` own text.
3. **`getByText` own-text matching**: every figure line stays one text node (`1,000 h`, `Prior experience: 2 h`); the sheet's `mastery-hours` is one element whose text is `273.0 h of 10,000 h` (wrapping is visual only).
4. **`mastery-hours`**: `toHaveTextContent('0 h of 10,000 h')` still passes for `0.0 h of 10,000 h` (substring match).
5. **Progressbar counts**: the sheet, the Skills rows and the Outline rows are all `progressbar`s; a test that counts them on the whole page must scope to a row (none known).
6. **A11Y-04**: `NodePanel.tsx` keeps `border-line-strong` within 200 characters after `node-color-`; `DeleteNodeDialog.tsx` and the controls never gain a bare `border-line`.
7. **`treeGraph.test.tsx`** pins `r + 8`, `LABEL_UNITS = 21`, `UNIT_PX = 11.5`: these become the `classic` metrics; the pixel skin gets its own metrics and the same inequality test (labels inside a 270 art px viewport).

## 6. Copy

New keys in `mastery` (ban lists do not run on this namespace today, but BRIEF 6.1 applies: no `missed`, `overdue`, `hurry`, `behind`; zh glossary: 目标, 子目标, 里程碑, 归档, 已练满, 大纲, 导图, 小时方格). Plurals: English `_one` and `_other`, zh `_other` only. `{{hours}}`, `{{time}}` come from the helpers of `shell.md` 0.3.

| Key | EN | ZH |
|---|---|---|
| `sheet.title` | Character sheet | 角色面板 |
| `sheet.since` | {{rank}}, since {{hours}} | {{rank}}，自 {{hours}} 起 |
| `sheet.rolled` | Rank and level use every hour. | 段位和等级按全部小时计算。 |
| `sheet.credited` | {{hours}} count for Steam. | 其中 {{hours}} 计入成就。 |
| `sheet.barLevel` | Level {{from}} to {{to}} | 等级 {{from}} 到 {{to}} |
| `sheet.barRank` | Rank to {{rank}} | 段位到{{rank}} |
| `sheet.barMaster` | Master | 大师 |
| `sheet.barLabel` | {{scale}}: {{pct}} ({{detail}}) | {{scale}}：{{pct}}（{{detail}}） |
| `sheet.outfit` | {{name}} | {{name}} |
| `sheet.outfitNext` | Next: {{name}} at {{hours}} | 下一套：{{name}}，{{hours}}起 |
| `sheet.outfitTop` | The finest outfit | 已是最好的装备 |
| `sheet.slot.head` | Head | 头部 |
| `sheet.slot.body` | Body | 身体 |
| `sheet.slot.hand` | Hand | 手持 |
| `sheet.slotLabel` | {{slot}}: {{item}}. Next: {{next}} | {{slot}}：{{item}}。下一件：{{next}} |
| `sheet.slotLast` | {{slot}}: {{item}}. This is the finest. | {{slot}}：{{item}}。已是最好的一件。 |
| `sheet.slotEmpty` | Empty | 空着 |
| `sheet.equivalent_one` | = {{count}} day of nonstop practice | (zh has no `_one`) |
| `sheet.equivalent_other` | = {{count}} days of nonstop practice | 相当于不间断练习 {{count}} 天 |
| `sheet.why` | Why: {{why}} | 为什么：{{why}} |
| `skills.title` | Skills | 技能 |
| `skills.formula` | Level is the square root of the hours, rounded down. | 等级是小时数的平方根，向下取整。 |
| `skills.toLevel` | {{time}} to Lv {{next}} | 距 Lv {{next}} 还差 {{time}} |
| `skills.total` | Skill total | 技能合计 |
| `skills.totalHelp` | The levels of your top-level goals added up. | 各个一级目标的等级相加。 |
| `skills.unsorted` | On the mastery itself | 直接记在目标上的 |
| `skills.row` | Select {{title}} in the goal tree | 在目标树里选中“{{title}}” |
| `skills.empty` | Add a sub-goal and it shows up here as a skill. | 添加一个子目标，它就会作为技能出现在这里。 |
| `skills.label` | Skills | 技能 |
| `tabs.title` | Goal tree | 目标树 |
| `fog.caption` | Explored {{done}} of {{total}} tiles ({{pct}}) | 已探索 {{done}} / {{total}} 块地图（{{pct}}） |
| `fog.level` | The outlined square is your level: {{level}} x {{level}} | 描边的方块就是你的等级：{{level}} × {{level}} |
| `fog.next` | The yellow tile is the one your next hour reveals. | 黄色的那块，会在你再练一小时后揭开。 |
| `fog.empty` | No hours yet. Each hour you log reveals a tile here. | 还没有小时记录。你记下的每一小时都会揭开一块地图。 |
| `alloc.block` | 1 block = {{time}} | 1 格 = {{time}} |
| `graph.zoomIn` | Zoom in | 放大 |
| `graph.zoomOut` | Zoom out | 缩小 |
| `graph.zoom` | Zoom {{level}}x | 缩放 {{level}} 倍 |
| `panel.windowTitle` | Edit goal | 编辑目标 |
| `panel.colorShape` | {{color}}, {{shape}} | {{color}}，{{shape}} |

Changed existing keys (the new text keeps the old meaning and drops the false word): `mosaic.label` becomes `Hour mosaic, {{hours}} hours` / `小时方格，共 {{hours}} 小时`; `mosaic.empty` becomes the `fog.empty` text; `mosaic.table` stays `Credited hours by top-level goal` only if the table keeps credited hours (MST-08 reads it), otherwise `Hours by top-level goal` and the test changes with it. The six strings that say prior experience "raises your rank, nothing else" are a copy decision of the Level rule (`shell.md` open question 1). Reused unchanged: `tabs.*`, `outline.*`, `row.*`, `panel.*`, `move.*`, `alloc.*`, `flags.*`, `plan.*`, `delete.*`, `graph.*`, `table.*`, `mosaic.baseline|legend|legendItem|overflow`, `header.hours|archived`, `notFound.*`, `common:level.short`.

## 7. Motion and Reduce Motion

No animation anywhere on this page. Tab changes, selection, zoom steps and pan are instant. The fog map, graph, bars and sheet are drawn once and redrawn only when their data or the skin version changes (the mosaic is one `fillRect` per cell, 10,000 calls at most, runs of equal colour batched as `drawMosaic` does today, so the `Ctx2D` test seam keeps working). No hero idle bob. Dialog opening follows `shell.md` 2.4. Reduce Motion needs no alternative. Nothing runs at idle except the existing `live` recomputation of the node's plan rows while a timer runs on it (one number per second; no transition on the meter).

## 8. Skin components

`Panel` (four windows, `level` `none` for the sheet and 3 for the others), `MasteryPortrait` (`sheet`: hero, pedestal, gear slots and the next-outfit silhouettes), `BranchMark` (`row` in Skills, `chip` in the Outline and the swatches), `MosaicPainter` (fog map; `order='square'`), `GraphNode` (rooms), `Icon` (flag, state shapes, play, plus, trash, padlock, zoom), `ProgressBar` (`blocks` for the three bars, the Skills rows and the Outline mini meters; `alloc` for the 40-block bar through `HatchedBar`), `Tabs`, `Button`, `Field`, `DurationField`, `Select`, `Switch`, `Dialog`, `Toast`, `Tooltip`. Page code (not parts): the skills list (`skillsView`), the Outline (`Outline.tsx`, restyled), the panel sections. A later skin keeps the same data and ids: Summit draws a route up the peak and a topographic sheet, Card Album a hero card with six gems, red-string graph and stickers, Guild Forge an iron "LV" plate, blueprint pipes and a brick wall; the table alternatives, the ARIA tree, the allocation numbers and the form stay.

## 9. Open questions

1. **Rolled hours in the fog map.** Needed for "level = side of the square"; it changes `mosaic.label` and the MST-08 regex and puts progress-only time on the map. If the lead keeps credited data, drop the level outline and the claim in `fog.level`, keep the label, and accept that the map (235 cells in the demo) disagrees with the HUD level (Lv 16 needs 256 tiles).
2. **Row 2 is taller than the sample's 124 art px.** The real form needs about 330; the page scrolls. A sticky edit window or a collapsible overview row are options, not designed here.
3. **Skill rows are buttons that select a node** (new behaviour, one extra roving stop); confirm.
4. **Graph zoom is integer steps.** Continuous wheel zoom and the 0.6 to 1.25 fit clamp go away; the layout can scroll at 1x for wide trees. Confirm, and accept the `treeGraph.test.tsx` metric split.
5. **Biome patterns and 8 gear names** are new art and copy (eight 2 x 2 patterns, twelve gear glyphs, bilingual names); the names are cosmetic and need a native zh review. Outfit tiers 3, 6, 9 follow the ranks.
6. **Sample numbers.** The sample's skills (7, 6, 7, 6, 6, 5 = 37) and "Math: Drills Lv 3 9.0 h" are not what the demo world produces (38, and Drills is Lv 2 at 8.98 h); screenshots need a pinned world or a generator change.
7. **Lv on every node** (including a leaf with a 90-minute target) is a stated function of its hours; if it reads as noise on small leaves the Outline can show `Lv` only from depth 0 to 2.
8. **Real run needed:** the fog canvas at R = 1.25 (2 art px cells), 1,000 Outline rows, the Graph with 500 nodes at zoom 3, the 200 x 200 map next to the legend at 80 % UI scale, `size-adjust` alignment of figures in the 10 art px lines.
