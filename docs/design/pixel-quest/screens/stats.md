# Stats: the travel log (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/stats`, root `data-testid="page-stats"`. No sample exists for this page; sources are spec D section 12 ("travel what-ifs", "year as a pixel garden"), TOOLKIT items 8 and 13, `../maps/pages-b.md` section 3 and `../maps/data-visuals.md` 3.1 to 3.4 and 3.9. Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 统计页做成“旅行日志”：顶部 6 个数字窗口（今天、本周、本月、累计、7 天日均、30 天日均），然后是“通往 10,000 小时”的大窗口（12 个区域的小大地图、英雄位置、到下一段位和大师的预测句子、时间换算、5 种“试试不同的节奏”），再是“过去一年”像素菜园、“过去 28 天”柱状图、“时间花在哪里”。
- 数字全部用大一号的 Jersey 15，单位用小一号；统计里所有数字的写法和原来的函数一致，只改字体和排版。
- 年度热力图改成 371 块像素田：作物高度 = 当天练习量（相对你自己最忙的几天），高度、形状和颜色一起表达，不只靠颜色；月份和星期标签是新增的。
- 保留诚实规则：练习满 7 天才出预测、超过 50 年不给大师日期、文案里没有“落后”“逾期”；每张图都有表格替代。
- 所有原有 id 保留（`heat-cell` 371 个、`bar` 28 个等）。

## 0. Decisions

| Question | Decision |
|---|---|
| Frame | A header window, a row of six number windows, then four windows stacked: **Road to 10,000** (the overworld travel log), **The past year** (pixel garden), **The past 28 days** (bars), **Where the time went**. The page scrolls in `main` (about 600 art px at Full). |
| Numbers | Tile values and every number in a sentence get PQ Num digits with units in PQ Text through the CSS-only class `.pq-figs` of `shell.md` 0.2 (`492 h 17 min`, `273.0 h of 10,000 h`; no `<span>` around digits, so own-text queries such as `10 min` keep matching). Hours get one fixed decimal when they are hours only (`273.0 h`); durations stay `formatDuration` (`2 h 50 min`). A level printed beside hours truncates the hours (`51.7 h`, never `51.8` for 51.75 h). |
| Road | Reuses the Home overworld picture in a compact form (`RankTrack`, 12 region tiles of 36 with the hero token at `rank.index + rank.fraction`, fog from the second region ahead, hour thresholds printed under every tile, true-scale strip). The projection sentences are "travel log" lines with small icons. |
| What-ifs | The five existing paces (1, 2, 3, 4 and 6 h a day) become five travel cards: on foot, on horseback, by ship, by train, by airship, titled "Explore a pace". The sentence and the numbers are the existing ones (`road.whatIfRow`); the vehicle is only a picture. |
| Garden | The 371 heat cells become pixel plots: crop height 0 to 4 = `level`, which stays the existing "against your own busiest days" rule (`ref = max(1800, p95 of non-zero days)`); the legend says so in words. |
| Honest rules kept | projection only after 7 practised days of the last 30 (`ready`); `masterHidden` above 50 years; wording without "overdue" and "behind" (`STA-UI-02`); a table alternative for each picture. |
| Time equivalents | One new line under the hours: `273.0 h is 11.4 days nonstop, or 6.8 forty-hour work weeks.` (pure arithmetic, `timeEquivalents(sec)`, TOOLKIT item 8). |
| New parts | `HeatmapPainter` and `BarsPainter` (see section 8): the crop look needs integer geometry that the old SVG does not have. The old `Heatmap.tsx` and `Bars.tsx` become the fallback implementations. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and the gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full (content 518 wide, page scrolls)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 17 | title bar only: `h2` "Stats"; right slot: the `stats-scope` select with its label inline, only with 2 or more unarchived masteries |
| Number windows (6) | 0, 87, 174, 261, 348, 435 | 21 | 83 | 40 | label (PQ Text, 2 lines allowed) and value (PQ Num digits with PQ Text units) |
| Road window | 0 | 65 | 518 | 211 | see below |
| Garden window | 0 | 280 | 518 | 96 | title `The past year`, `Show as table` toggle in the title bar |
| Bars window | 0 | 380 | 518 | 109 | title `The past 28 days`, toggle in the title bar |
| Breakdown window | 0 | 493 | 518 | 25 + 14 per row | `Where the time went`; 6 rows for the demo AI mastery, scrolls inside after 12 rows |

Number window body is 69 x 26 (an untitled window is the outer size minus 14): a label of up to two lines (16; `Daily average, 30 days` is 72 art px in PQ Text, so it wraps) plus one value line (10), which is why the window is 40 high; `492 h 17 min` is 59 art px in PQ Num and PQ Text, which fits. Zh labels are one line.

Road window body (504 x 186), top to bottom:

| Part | y | h | Content |
|---|--:|--:|---|
| Sentences | 0 | 20 | `273.0 h of 10,000 h (2.7 %).` and `Current rank: Practitioner.` left; the 10-block `ProgressBar` (L = 159 wide, label `stats:road.progress`) with its caption right |
| Here line | 24 | 10 | footsteps icon 10 and `You are in Hilltop Town (Practitioner).` (`stats-here`) |
| Rank track | 38 | 54 | compact `RankTrack`: tiles 36 x 36 at pitch 42 (498 wide), hero token on tile 4 at 4.092, hour labels under tiles (0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000 h), true-scale strip 1 art px high (2.7 %); the `Show as table` toggle sits in the Road window's title bar (`RankTrack` is controlled, as on Home) |
| Travel log | 96 | 36 | `projection` block: flag icon and `eta-next` sentence, tower icon and `eta-master` or `eta-master-hidden`; or `projection-hidden` |
| Equivalents | 136 | 10 | `stats-equiv` |
| What-ifs | 150 | 36 | heading `What if you practiced` and the chip `Explore a pace` (10), then the five cards (96 x 36 each, pitch 100): travel icon 20, `1 h a day` and `about 26.6 years`; the `ul` is `what-ifs` |

Garden window body (504 x 71): weekday labels (Mon, Wed, Fri) 12 wide at the left; month labels 8 high above the grid; **grid 54 columns x 7 rows at pitch 6** (plot 5 x 5 plus 1 gap) = 324 x 42 at x 14; to its right (x 344 to 504, 160 wide) a side column: legend `Less` and five crops `More`, the rule sentence (reading sans, 3 lines), the readout line `stats-garden-readout`. The grid is 54 columns (371 days plus a 0 to 6 day offset, 53 or 54 weeks); the first column starts on the weekday of the first day (Monday = row 0).

Bars window body (504 x 84): 28 bars at pitch 14 (bar 10 wide, gap 4) = 388 x 56 at x 36; y-axis label (the tallest day) at the left; weekday initials 8 high under the bars; a dotted cyan line at the daily target when it is within the scale; side column (x 432 to 504, 72 wide): `Tallest day: 3 h 5 min` and `Daily target: 30 min`.

### 1.2 Medium (content 358 x 216)

Six number windows in 3 columns x 2 rows (116 x 40). Road window: the compact rank track (498 wide) scrolls horizontally inside the window with the pixel scrollbar (fixed-pixel scenes never scale); sentences and cards stack: the five cards become a 3 + 2 grid. Garden: grid 324 wide fits the 344 body; the side column moves under it. Bars: pitch 10 (bar 6, gap 4) = 276 wide; the side column moves under. Breakdown rows keep one line (title, `Lv`, duration, bar S of 99 wide).

Medium regions (heights about; the page is about 800 art px tall):

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 17 |
| Number windows (3 x 2) | 0, 121, 242 | 21 and 65 | 117, 117, 116 | 40 |
| Road window | 0 | 109 | 358 | 271 |
| Garden window | 0 | 384 | 358 | 135 |
| Bars window | 0 | 523 | 358 | 117 |
| Breakdown window | 0 | 644 | 358 | 25 + 14 per row |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | six windows in 2 columns; the rank track scrolls horizontally; garden and bars scroll horizontally inside their windows; breakdown rows wrap to two lines. |
| Tight (under 300 art px) | one column everywhere; cards one per row; the garden shows the last 26 weeks by default (the table has all 371 days) with a `Show the full year` button that adds the older weeks. |

## 2. Elements and data

All data from `statsView(state, ctx, { masteryId? })` (kept) plus `useDoc()` for the scope list and the daily target. New pure helpers live in `features/stats/` (renderer pure, no React) unless noted.

| Element | Data | Notes |
|---|---|---|
| Six windows | `totals.todaySec`, `weekSec`, `monthSec`, `allSec`, `averages.avg7Sec`, `avg30Sec`; `formatDuration`, element class `.pq-figs` | demo: `45 min`, `45 min`, `2 h 50 min`, `492 h 17 min`, `34 min`, `53 min`; ids `total-today`, `total-week`, `total-month`, `total-all`, `avg-7`, `avg-30` on the window root; `dl`, `dt`, `dd` kept |
| Scope | `liveRoots(doc)` unarchived; `scope` state | `Select` kept native (`stats-scope`) |
| Road title | `road.for` with the root title, else `road.title` | `stats-road-card` on the window, title contains `Road to 10,000: Piano` |
| Hours sentence | `road.hours` with `formatHoursFixed` (one decimal, `273.0 h`) and `formatPercentSpaced` for `pct` (`2.7 %`) | `stats-road` root of the body |
| Progress bar | `ProgressBar(value=road.rolledSec, max=road.masterSec, label=road.progress)` | 10 blocks, 2.73 % is a 4 art px sliver; keeps `progress-fill` |
| Rank track | `RankTrack(regions, position = road.rank.index + road.rank.fraction, trueScalePct = road.pct * 100, paceText = null, compact, showTable)` with the controlled `showTable` prop of `home.md` 8 (the toggle `stats-road-table-toggle` lives in the Road window's title bar actions) | `RegionView[]` from the new `src/shared/regions.ts` and the fog rule (`data-visuals` 3.4); the sentence "Journeyman in about 18 months" is printed as the travel log line, not inside the picture |
| Here line | `REGIONS[road.rank.index].regionName` and `road.rank.name` | the Home key `home:road.here` (`You are in: Hilltop Town (Practitioner)`), one sentence for both screens |
| Travel log | `road.ready`, `nextRankEtaDays`, `masterEtaDays`, `masterHidden`, `etaText`, `on(days)` | unchanged logic of `Road.tsx`; DOM order `eta-next` before `eta-master` |
| Equivalents | **`timeEquivalents(sec): { days; workWeeks }`** with `days = hours / 24`, `workWeeks = hours / 40`, one decimal | demo: 273.0 h is 11.4 days and 6.8 weeks (273.03 / 24 = 11.38; / 40 = 6.83) |
| What-ifs | `road.whatIfs[]` (1, 2, 3, 4, 6 h a day; `etaDays`) with `etaText` | demo: 26.6, 13.3, 8.9, 6.7, 4.4 years; icons `travel.walk`, `travel.horse`, `travel.ship`, `travel.train`, `travel.airship` |
| Garden | **`gardenLayout(heatmap, lang): { cols, cells: { i, col, row, day, sec, level }[], months: { col, label }[], best: { day, sec } \| null }`** | `col = floor((i + offset) / 7)`, `row = weekday - 1`; month label at the first column of a month, skipped when closer than 4 columns to the previous label (`Intl` short month, zh `10月`); `best` = the day with the largest `sec` |
| Plots | `HeatmapPainter`: one `<use>` per day referencing the five crop symbols | crop height = level (below) |
| Readout | pointer hover or `focus` of the toggle target; default text = best day | `stats-garden-readout`; never the only way to read a day (the table is) |
| Bars | `bars` (28, oldest first), `dailyTargetMin` from `doc.settings` | height in art px = `max(2, round(sec / max * 56))` for `sec > 0`, none for 0; today is the last bar and carries a cyan cap row |
| Breakdown | `breakdown[]` `{ title, rolledSec, pct }`, `levelProgress(rolledSec).level` | row: `BranchMark`, title, `Lv 7`, duration (`formatDuration`), 10-block bar (`breakdown.progress`) |
| Tables | `TableToggle` kept (`heatmap-table`, `bars-table`), restyled; a third for the rank track | newest first, 28 rows and only days with time (371 cell tests unchanged) |

Crop sprites (5 x 5 art px, symbols `pq-crop-0` to `pq-crop-4`, colours from tokens): level 0 a 3 x 1 silver soil dash (`--ink-soft`, 5.0:1 on Navy, so an empty plot is still visible), level 1 a 1 px stem, level 2 a 2 px stem, level 3 a 3 px stem with one lime leaf pixel, level 4 a 4 px stem with two leaves and a yellow flower pixel. Stems are `--jade` (4.39:1 on Navy, above the 3:1 graphic limit), leaves `--jade-ink`, flower `--accent`. Height, shape and colour all rise with the level, so no state is colour only.

## 3. States

| State | What the page does |
|---|---|
| One mastery | no scope select; the road follows that mastery. |
| Several masteries | scope select in the header; `auto` picks the one with the most time (that choice includes archived roots, the select lists only unarchived ones: kept as is). |
| Projection not ready (fewer than 7 practised days in 30) | `projection-hidden` line with a small hourglass icon (`stats:road.notReady`); no `projection`, no `what-ifs`; the equivalents line stays. |
| Ready, Master far (above 50 years) | `eta-next`, `eta-master-hidden` (`road.masterFar`), `what-ifs`. |
| Ready, Master near | `eta-next`, `eta-master`, `what-ifs`. |
| Master reached | no `eta-next`; the track shows the whole road lit and the tower tile in gold; `what-ifs` hidden (nothing to explore). |
| No practice at all | tiles show `0 min`; the garden is all bare plots with `garden.empty` under it; bars show only the axis. |
| Table open | the toggle changes to `Hide table`; the region is `role=region`, `tabIndex=0`, labelled; the picture stays visible. |
| Long titles, many children | breakdown title truncates with `title`; up to 100 children scroll inside the window (14 high rows). |
| Chinese | labels are shorter; hours print as `273.0 小时`; month labels `10月`; sentences 14 / 24 reading font when 80 characters or more. |
| Archived root chosen by `auto` | the Road title gets a silver `Archived` chip (the existing `masteries:archivedTitle` word); numbers unchanged |
| Loading and error | none specific (`useDerived` is synchronous); route boundary otherwise. |

## 4. Interactions

Focus order: scope select (when present), rank-track `Show as table`, garden `Show as table`, bars `Show as table`, each open table region (one stop, scrollable), breakdown rows are not interactive. No shortcuts. The garden and the bars are not focusable pictures (each cell has a `<title>`, which shows on hover); the tables are the keyboard and screen reader path, as in the current page. Pointer hover on a plot or bar writes its date and time into `stats-garden-readout` (and the equivalent line under the bars): `Mon, Oct 5: 45 min`. `Esc` does nothing.

## 5. Test ids

Kept, same element meaning: `page-stats`, `stats-scope`, `total-today`, `total-week`, `total-month`, `total-all`, `avg-7`, `avg-30`, `stats-road-card`, `stats-road`, `projection-hidden`, `projection`, `eta-next`, `eta-master`, `eta-master-hidden`, `what-ifs` (5 `li`), `stats-heatmap` (`role=img`), `heat-cell` (371, `data-day`, `data-level`, one `<use>` or `<rect>` each), `heatmap-table-toggle`, `heatmap-table`, `stats-bars` (`role=img`), `bar` (28, `data-day`), `bars-table-toggle`, `bars-table`, `progress-fill`. New: `stats-here`, `stats-equiv`, `stats-garden-readout`, `stats-road-table-toggle`, `stats-road-table`, `stats-bars-target`. `STA-UI-01` to `STA-UI-03` stay valid: the `<use>` cells carry the same attributes and `<title>`, the `what-ifs` rows still contain `Master in about ...` text, and no projection text contains `overdue` or `behind`.

## 6. Copy

Existing keys stay (`title`, `totals.*`, `averages.*`, `scope.*`, `heatmap.*`, `bars.*`, `table.*`, `road.*`, `eta.*`, `breakdown.*`). New keys in `stats` (not in the ban lists today; add `stats` to `BAN_NAMESPACES` in `tests/i18n/copyLint.ts`). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `road.explore` | Explore a pace | 试试不同的节奏 |
| `road.equiv` | {{hours}} is {{days}} days nonstop, or {{weeks}} forty-hour work weeks. | {{hours}}相当于连续 {{days}} 天不停，或 {{weeks}} 个每周 40 小时的工作周。 |
| `road.mode.walk` | On foot | 步行 |
| `road.mode.horse` | On horseback | 骑马 |
| `road.mode.ship` | By ship | 乘船 |
| `road.mode.train` | By train | 坐火车 |
| `road.mode.airship` | By airship | 乘飞艇 |
| `garden.rule` | Each plot is one day. A taller crop means more practice that day, measured against your own busiest days. | 每一格是一天。作物越高，说明那天练得越多，比较的对象是你自己最忙的那几天。 |
| `garden.best` | Best day: {{date}}, {{time}} | 最长的一天：{{date}}，{{time}} |
| `garden.readout` | {{date}}: {{time}} | {{date}}：{{time}} |
| `garden.readoutNone` | {{date}}: no practice | {{date}}：没有练习 |
| `garden.empty` | Nothing to chart yet. Your first session plants the first crop. | 还没有可画的内容。第一次练习会种下第一株作物。 |
| `garden.showAll` | Show the full year | 显示完整一年 |
| `bars.max` | Tallest day: {{time}} | 最长的一天：{{time}} |
| `bars.target` | Daily target: {{time}} | 每日目标：{{time}} |

The rank track table and the here line reuse the `home` keys of `home.md` 6 (`road.here`, `road.list`, `road.tile`, `road.table.caption`, `road.table.region|rank|from|state`, `road.state.reached|current|ahead`, `road.scale`); this page loads the `home` namespace for them. Pinned wording is not touched: `road.nextRank` ("{{rank}} in {{eta}}, around {{date}}, at your 30-day pace.") and `masterFar` keep their text, which is why no sentence here uses `behind` or `overdue`. Region names come from `src/shared/regions.ts`.

## 7. Motion and Reduce Motion

None. The garden, bars and track are drawn once (SVG path runs and `<use>` symbols, no canvas, no timers) and are identical under Reduce Motion. The hero token on the track is a still sprite (the optional 1 fps bob of the sample stays off). The tables open with no transition.

## 8. Skin components

Used: `Panel` (six number windows and four big windows), `RankTrack` (compact variant: add `compact?: boolean` to `RankTrackProps`), `BranchMark`, `Icon` (travel icons `delapouite/walk`, `lorc/horse-head`, `lorc/galleon`, `delapouite/steam-locomotive`, `skoll/zeppelin`; footsteps `skoll/footsteps`; each needs a look at 20 art px before use, DESIGN-SYSTEM 6.2), `DataTable`, `ProgressBar` (`blocks`), `Tooltip`. **Proposed additions to the part list** (`SKINS.md` 3.3): `HeatmapPainter` (`{ cells, cols, months, weekdays, label, onHover }`) and `BarsPainter` (`{ bars, targetSec, label, weekdayInitials }`). Each renders its `role=img` picture with the pinned ids; the fallback implementations are today's `Heatmap.tsx` and `Bars.tsx` (square cells, rects). A later skin may restyle through tokens only (square plots), or supply its own painter (Summit: a ridge skyline of the year, TOOLKIT item 13; Guild Forge: a brick strip). The numbers, the table alternatives, the sentences and the ids do not change.

## 9. Open questions

1. Two extra skin parts (`HeatmapPainter`, `BarsPainter`) extend the 15 of `SKINS.md`. The alternative is to keep the SVG components and give them integer geometry by a skin constant, with crop `<pattern>` fills in CSS; it keeps one DOM but couples the page code to grid constants.
2. The travel icons are unverified at 20 art px (contact sheet needed). Fallback: draw the five vehicles as hand matrices.
3. The daily target line and the `Tallest day` caption are additions that need no new data (`doc.settings.dailyTargetMin`); drop them if the page should stay minimal.
4. `Tight` shows only 26 weeks of the garden by default; confirm that is acceptable (the table keeps all 371 days).
