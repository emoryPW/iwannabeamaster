# Achievements: the inventory (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/achievements`, root `data-testid="page-achievements"`. Binding inputs: `../DESIGN-SYSTEM.md`, `../SKINS.md`; sample `../../v2-proposals/D-pixel-quest/achievements.png`; data rules `../maps/pages-b.md` section 2 and `../maps/data-visuals.md` 3.7 and 3.8.

## 中文摘要

- 成就页做成“背包”：左边一个大窗口（标题栏含总数和 10 格进度条、4 个分组页签、每页 12 格的物品栏、111 格收藏地图），右边两个小窗口（选中物品、下一个物品）。标题栏里可切换“格子 / 列表”，列表就是整页的表格替代。
- 物品格 60 x 64（艺术像素，1 格 = 2 个 CSS 像素），名字最多两行，日期和进度用大一号的 Jersey 15 数字；框的形状加 1 到 4 个角点表示品阶，不只靠颜色。
- 四种状态：已获得、下一个（带进度条）、未获得（剪影加门槛）、隐藏（“???”）。Steam 同步、仅限游戏内、历史已编辑三种标记写在详情窗口和列表里，诚实页链接在详情窗口底部。
- 旧的折叠测试（`ladder-*`、`Show all N rungs`）必须重写；`page-achievements`、`achievement-<KEY>`、`earned-date`、`edited`、`in-game-only`、`sync-*` 这些 id 保留。
- 所有新文案都给了中英文，避开了禁用词。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | One **Items window** (title bar, tabs, item grid, pager, 111-slot map, legend) plus a **Detail window** and a **Next item window**, as in the sample. The page heading `h2` is `achievements.title` ("Achievements"); "Item" and "Next item" are RPG window titles (DESIGN-SYSTEM 5.16). |
| Sets (tabs) | `hours` = `ladders[HOURS].all` (12), `water` = `ladders[TOTAL_HOURS].all` (12), `flame` = `ladders[STREAK].all` (65), `days` = DAYS 3 + PLAN 2 + OTHER 17 in model order (22). 12 + 12 + 65 + 22 = `model.total` (111; 110 when Rest Tokens are disabled, so every count is read from data). |
| Grid | **Pages of 12 slots** (not a scroll bar): hours and water are one page, flame 6, days 2. The grid opens on the page that holds the set's `next` slot. Pages keep the Full layout exactly 296 art px high and need no inner scroll bar next to 60 art px slots. |
| List toggle | `Grid` / `List` in the title bar. **List is the table alternative** of the whole picture (a real `<table>` through the shared `DataTable`, one row per slot of the active set, all rungs visible, no pager). It also carries every badge the old cards had. |
| Slot size | **60 x 64 art px** (DESIGN-SYSTEM 5.9 says 60 x 60): 3 frame + 32 glyph + 16 name chip (two lines of 8) + 10 line (a line with numbers is 10 high) + 3 frame = 64. Six slots plus five 4 px gaps are 380 = the body width of the Items window. |
| Tier | Frame shape (round T1, hexagon T2, shield T3, star-burst T4 with a red rim), 1 to 4 white corner pips and metal (DESIGN-SYSTEM 4.5). Names of the metals appear in the legend and the detail window. |
| Next item | One pure rule shared with the bottom bar chip "Next item": `nextItem(sets)` (section 2). In the demo it is Three Hundred Strong, 234 of 300 credited hours, "66 h to go" (65.52 h rounded **up**). |
| New | There is no stored "seen" state. **New = earned in the last 7 days** (a stated function of `unlockedAt` and `ctx.now()`), shown only on the "Recently found" rows (at most 2). No per-slot NEW tag. |
| Honest numbers | Hours printed on the slot and in the detail window are `floor(value / 3600)` of `round(threshold / 3600)` (the existing `ProgressLine` rule); "to go" rounds up; the percent is `earned / total` with one decimal (30.6 %). |
| Test ids | `achievement-<KEY>` stays on the element that stands for one achievement: the **slot** in grid mode and the **table row** in list mode. Badge ids live in the detail window and the list row (section 5). |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 art px at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from the shell table in DESIGN-SYSTEM 7 by keeping the row heights HUD 36 and bar 44 and the gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** (m = 2, or UI scale 150 to 200 %, 300 to 439 art px wide) and **Tight** (under 300) reflow as stated below; `main` is the only page scroller. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: a titled body is the outer size minus 14 wide and 25 high. Line heights: PQ Text 8, a line that holds numbers (PQ Num) 10, PQ Head 16, reading sans 10 (zh 12). Roles, number rules and tokens follow DESIGN-SYSTEM 3 and 4.

### 1.1 Full (1280 x 800, content 518 x 296)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Items window | 0 | 0 | 394 | 296 | title bar, tabs, grid, pager, map, legend |
| Detail window | 398 | 0 | 120 | 168 | selected item |
| Next item window | 398 | 172 | 120 | 124 | next item and recently found |

Items window body (380 x 271 after frame, title bar and padding), top to bottom, y relative to the body:

| Part | y | h | Notes |
|---|--:|--:|---|
| Tabs | 0 | 14 | four tabs at their natural width (about 310 of 380): icon 12 + label + count. Active tab 14 high and yellow, the others 12 high and sunken (shape, not only colour) |
| (gap) | 14 | 3 | |
| Grid (`role=grid`) | 17 | 132 | 2 rows x 6 slots of 60 x 64, gaps 4 |
| (gap) | 149 | 1 | |
| Set line and pager | 150 | 8 | left: the family names present on this page, each in its own `span` (`Hours on a single mastery`, `Total hours`, `Streaks`, or `Practice days`, `Plan`, `Discovery` for the days set), then `inv.setCount` and, for flame, the Steam split; right: `<` `Page 1 of 1` `>` buttons of 12 x 12 hit area |
| (gap) | 158 | 3 | |
| Collection map | 161 | 94 | 8 rows x 12 pitch minus the last 2 gap; 20 columns = 238 wide at x 0; set labels in the right column x 244 to 380 |
| (gap) | 255 | 2 | |
| Legend | 257 | 8 | `Bronze 1`, `Silver 2`, `Gold 3`, `Red-gold 4`, `Not yet`, `Hidden` swatches with words, left aligned |
| spare | 265 | 6 | absorbed by the gaps |

Title bar (11 high, inside the window): `h2` "Achievements" (PQ Text, white), summary `34 of 111 earned.` (existing `achievements.summary`), the 10-block meter (M = 139 wide, 8 high) with `30.6 %` (PQ Num) after it, then the `Grid` and `List` toggle buttons (12 high). Order matches the reading order.

Right column: Detail window body 106 x 143: sprite 48 x 48 (4 gap), name in PQ Head (up to two lines), description (PQ Text when under 80 characters, reading sans otherwise), date or progress, badge row, tier line with pips, and at the bottom the honest link. The body scrolls inside the window (pixel scrollbar) when the text is longer, for example the in-game-only note. Next item window body 106 x 99: item name (PQ Head, two lines), `234 of 300 credited hours`, `66 h to go` (PQ Head, cyan), a 10-block bar (7 full blocks plus 82 % of the eighth), then `Recently found` and two rows with a `New` chip.

### 1.2 Medium (960 x 640, content 358 x 216)

One column, `main` scrolls. Order and sizes: Items window 358 wide; body 344. Tabs fit (310 of 344). Grid: 5 columns (5 x 60 + 4 x 4 = 316), pages of 12 still (rows of 5, 5, 2), so 3 rows = 200 high. Pager row as above. The 20-column map (238 wide) fits and the set labels move **under** the map as four lines of 8 (hours, water, flame with the best chain, days with the hidden count). The legend wraps to two lines. A **selected strip** (20 high, `aria-hidden`, shown only below the Full tier) sits under the pager: item sprite 16, name, one status line, so a selection made at the top is visible without scrolling to the Detail window. Then Detail window (358 x 100, sprite on the left, text on the right) and Next item window (358 x 100). Title bar meter drops to S (99 wide).

Medium regions (content 358 wide, heights about):

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Items window | 0 | 0 | 358 | 425 | body 344 x 400: tabs 14, grid 200 (y 17), pager 8, selected strip 20, map 94, four set lines 32, legend 16 |
| Detail window | 0 | 429 | 358 | 100 | sprite 48 left, text right |
| Next item window | 0 | 533 | 358 | 100 | name, progress, to go, recently found |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or 150 to 200 %) | grid columns = `floor((bodyW + 4) / 64)` (4 at about 270), pages stay 12; tabs show icon and count only, the label moves to `aria-label` and a tooltip; the map scrolls horizontally inside its box (same pixel scrollbar) when the body is under 238; windows stack. |
| Tight (under 300) | 3 columns, the meter hides, the `Grid`/`List` toggle becomes one button that flips and shows the current mode in its label; list mode is the default under 200 art px wide (the grid would be one slot per row). |

## 2. Elements and data

All data comes from the existing page model `buildAchievementsModel(state, ctx)` (`features/achievements/model.ts`, kept, still React free). New pure functions live in `features/achievements/sets.ts` (renderer-pure, no React, covered by the 60 % gate) unless noted.

| Element | Data source | Notes |
|---|---|---|
| `h2`, summary | `t('achievements.title')`, `achievements.summary` with `model.earnedCount`, `model.total` | |
| Meter and percent | `ProgressBar` (`segments=10`, `value=earnedCount`, `max=total`, label `achievements.inv.meter`) and `formatPercentSpaced(lang, earned / total, 1)` (`shell.md` 0.3: `30.6 %`) | exact fill (3 blocks + 6 %) |
| Sets | **`achievementSets(model): InvSet[]`** with `{ id: 'hours' \| 'water' \| 'flame' \| 'days', family labels, earned, total, inGameOnly, items: InvItem[] }` | `InvItem = MedalEntry & { state: 'earned' \| 'next' \| 'locked' \| 'hidden'; setId; index }`; `state`: earned if `earned`, hidden if `masked`, next if it is the ladder's `next`, else locked. The days set has no `next` |
| Page size | constant `PAGE = 12`; `pageOf(set, key)` | opening page = page of `next` (or of the selected item, or 0) |
| Slot | `AchievementItem` part, `size='slot'`, props `item: AchievementItemView` | icon from `item.glyph`, frame from `item.tier`; see states in section 3 |
| Slot line | earned: date from `unlockedAt`; next: `floor(value/3600) / round(threshold/3600)` plus unit and a 6 art px meter; locked ladder rung: threshold (`500 h`, `25 days`); locked single: empty; hidden: `???` | figures through the CSS class `.pq-figs` (digits PQ Num, words PQ Text, `shell.md` 0.2); date through new `formatDateNumeric(lang, at, tzOffsetMin)` (numeric `10/5/2026`, zh `2026/10/5`, zone injected like the rest of the app; today `Medal.tsx` uses the host zone) |
| Map | **`mapLayout(sets, 20): MapCell[]`** (row, col, key, state, tier); every set starts on a new row (8 rows: 1 + 1 + 4 + 2) | rows are derived from set sizes, never hard coded |
| Set labels (right of the map) | per set: name, `earned/total`, a 10-block mini bar | flame adds `achievements.progress.streak`-style line from `ladders[STREAK].next.progress`: `Best chain 24, next at 25 days`; days adds `inv.hiddenLeft` (count of `masked`) |
| Steam split | per set: `inGameOnly` count, `total - inGameOnly` | shown in the set line only when `inGameOnly > 0` (flame: `47 on Steam, 18 in-game only`) |
| Detail | `AchievementItem` `size='detail'` for `selectedKey` | sprite regenerated at 48 (DESIGN-SYSTEM 6.2); badges: `edited`, `inGameOnly`, `sync`; in-game-only note `achievements.inGameOnlyNote`; tier line `inv.tierLine` with pips |
| Next item | **`nextItem(sets): { item; remainingSec: number \| null; remainingDays: number \| null } \| null`**: among the `next` items of `hours` and `water`, the smaller `threshold - value` (seconds); ties go to hours; if both are done, the flame `next` in days; else null | shared with the bottom bar chip; owner `src/core/views/quest.ts` (data wave) |
| To-go text | `remainingSec >= 3600`: `ceil(sec / 3600)` hours; else `ceil(sec / 60)` minutes; days: `remainingDays` | never "0 h"; never rounds toward done |
| Recently found | **`recentItems(sets, now, 2)`**: earned items sorted by `unlockedAt` desc, then tier desc, `n` desc, key asc; `isNew = now - unlockedAt <= 7 days` | demo: all 34 share one date, so the tie-break shows Rain or Shine and A Hundred Practice Days |
| Honest link | `<a href={buildHash('honest')}>` with `achievements.honestLink`, passed into the wall as `detailFooter` | stays in the Detail window footer so it is on screen at Full |
| List | `DataTable` columns: item (sprite, name), set, tier (metal and pips), status, progress, earned, Steam | row `li`-equivalent `tr[data-testid=achievement-KEY]`; the three badges live in the Steam column |

## 3. States

| State | Slot | Detail window |
|---|---|---|
| Earned | tier frame in its ramp, glyph in the ramp, name chip, date line (`earned-date`) | `Earned 10/5/2026` (`inv-detail-date`, a different id so `earned-date` stays one per slot), badge row |
| Next | dark slot, glyph in `--track`, name, `234 / 300 h`, 6 art px meter at 78 % | progress meter (10 blocks), `234 of 300 credited hours`, `66 h to go` |
| Locked | dither-dimmed silhouette (glyph in `--track` with a silver outline), name, threshold | description, threshold sentence, no date |
| Hidden (`masked`) | padlock glyph in a neutral round frame (no tier shape and no pips, so the tier is not leaked), name `???`, line `???`; heading text stays `???` (ACH-UI-03); `aria-label` uses `inv.cellHidden` | `???`, then `achievements.inv.hidden.body` |
| Steam `waiting` / `sent` / `found` | none on the slot (`data-sync` attribute only) | chip `sync-waiting` (silver), `sync-sent` (lime), `sync-found` (lime), each with its words |
| In-game only | bottom edge of the frame is dithered (pattern, not colour) | chip `in-game-only` (cyan) and the note |
| Edited | none (`data-edited`) | chip `edited` (silver) |
| Empty (0 earned) | all slots are silhouettes, first rung is `next` | `achievements.noneYet` ("Your first one is closer than it looks.") above the grid; Recently found shows `inv.recent.none` |
| Loading | none (the model is synchronous after the core loads); route `Suspense` shows `page-loading` | |
| Error | route `ErrorBoundary` (`error-boundary.md`) | |
| Long text | names wrap to two lines inside the 54 art px chip (measured: the longest, Every Hour Accounted For, is 172 CSS px = 2 lines); descriptions up to 115 characters use reading sans and the detail body scrolls | |
| Chinese | names up to 10 characters, 2 lines at 6 art px per character; tab labels shorter; reading text 14 / 24 | |
| Archived | not applicable (achievements do not depend on a mastery) | |
| Demo edition | the 25 credited-hour cap is not drawn specially; slots simply stay locked | |

## 4. Interactions

| Area | Keys and pointer |
|---|---|
| Focus order | `Grid` / `List` toggle, tab list (one stop, roving), item grid (one stop, roving), pager `<` and `>`, map (one stop, roving), Detail honest link, Next item and recent rows (buttons: select that item and switch tab and page). `Tab` never walks 12 or 111 stops. |
| Tabs | the existing `Tabs` primitive: Left, Right (wrapping), Home, End, automatic activation; only the active panel renders. |
| Item grid | `role=grid` with `row` and `gridcell` (`aria-selected`, `aria-label` = `inv.cell`: "Rain or Shine, Hours, Tier 3, earned"). Arrows move by slot and **selection follows focus**; Home and End go to the row ends; PageUp and PageDown change page; Ctrl+Home and Ctrl+End go to the first and last slot of the set. Moving past the last slot of a page turns the page. |
| Map | `role=grid`, 20 columns, tiles 10 x 10 drawn inside a `--target` hit area (12 x 12 art px, never under 24 CSS px, WCAG 2.5.8). Arrows move across set rows; a missing cell is skipped to the nearest existing one. Enter or click selects, switches tab and page and moves the cursor there; focus stays on the map tile. |
| Space and digits | `gridcell` is added to the Space guard list (R10); the digits 1 to 8 (menu jump) are ignored while a gridcell has focus, exactly like Space. |
| Selection default | the most recent earned item of the active set (ties by rung, so Rain or Shine in the demo), else its `next`, else the first slot. Opening tab: `hours`. |
| Pointer | hover shows a pixel tooltip with the item name and state (also available as `aria-label`); the hand sprite is **not** used here (slots use selection brackets). |
| View toggle | `aria-pressed` buttons; choice remembered per viewer in `localStorage` key `iwbam.inv.view` (guarded, falls back to grid). |
| Esc | nothing (no modal). |

## 5. Test ids

| Id | Where | Status |
|---|---|---|
| `page-achievements` | page root `section` | kept |
| `achievement-<KEY>` | grid slot (`div[role=gridcell]`) and list row (`tr`); contains the name as an `h4` (heading text `???` for hidden) | kept (semantics: one element per definition). Exists only for the **active set**; reserved prefix, so no other id may start with `achievement-` |
| `earned-date` | inside earned slots and list rows | kept |
| `edited`, `in-game-only`, `sync-waiting`, `sync-sent`, `sync-found` | inside `inv-detail` and inside the list row | kept, location changed (test migration below) |
| `progress-fill` | inside every `ProgressBar` (meter, next slot, detail, next window) | kept |
| `inv-detail-date`, `inv-meter`, `inv-tabs` (tab ids `inv-tab-hours`, `inv-tab-water`, `inv-tab-flame`, `inv-tab-days`), `inv-grid`, `inv-pager`, `inv-pager-prev`, `inv-pager-next`, `inv-map`, `inv-map-<KEY>`, `inv-detail`, `inv-next`, `inv-recent`, `inv-recent-<KEY>`, `inv-view-grid`, `inv-view-list`, `inv-table`, `inv-selected` | new | prefix `inv-` avoids the reserved `achievement-` and `sync-` |
| `data-state`, `data-tier`, `data-sync`, `data-edited`, `data-in-game-only` | on slot and row | new attributes for tests and skins |
| `ladder-<F>`, `ladder-<F>-toggle`, `group-<F>` | old fold structure | **retired** |

**Test migration (deliberate).** ACH-UI-01 (fold counts, `Show all N rungs`, `aria-expanded`) is replaced by pager and tab tests: each set renders `ceil(size / 12)` pages, `hours` page 1 has 12 `achievement-*`, `flame` has 65 across 6 pages. ACH-UI-02 and ACH-UI-04 click `achievement-<KEY>` (or switch to list mode) and read the badges in `inv-detail`; the in-game-only card text becomes the detail text. ACH-UI-03 keeps `getByRole('heading')` inside the `???` slot. ACH-UI-05 selects the `days` tab before `getByText('Discovery')` (the family sub-heading is shown in the days grid). ACH-UI-06 selects `flame` before `getByText('连续练习')`. `AchievementsBody({model})` stays renderable with only an i18n provider (the `SkinContext` default is the fallback part set).

## 6. Copy

Existing keys are reused unchanged: `achievements.title`, `summary`, `honestLink`, `noneYet`, `earnedOn`, `edited`, `inGameOnly`, `inGameOnlyNote`, `family.*`, `sync.*`, `progress.*`. The fold keys `showAll`, `showFewer`, `count` are unused after the change (leave them; `check:i18n` does not mind). New keys (namespace `achievements`, linted by the ban lists). Plurals: English has `_one` and `_other`, Simplified Chinese only `_other` (`check:i18n`).

| Key | EN | ZH |
|---|---|---|
| `inv.meter` | Achievements earned | 已获得的成就 |
| `inv.view.label` | View | 视图 |
| `inv.view.grid` | Grid | 格子 |
| `inv.view.list` | List | 列表 |
| `inv.tabs.label` | Sets of achievements | 成就分组 |
| `inv.set.hours` | Hours | 小时 |
| `inv.set.water` | Water | 流水 |
| `inv.set.flame` | Flame | 火焰 |
| `inv.set.days` | Days and specials | 日常与特别 |
| `inv.set.count` | {{earned}}/{{total}} | {{earned}}/{{total}} |
| `inv.setCount` | {{earned}} of {{total}} earned | 已获得 {{earned}} / {{total}} |
| `inv.setSteam` | {{steam}} on Steam, {{game}} in-game only | {{steam}} 个在 Steam 上，{{game}} 个仅限游戏内 |
| `inv.grid.label` | {{set}}, page {{page}} of {{pages}} | {{set}}，第 {{page}} / {{pages}} 页 |
| `inv.pager.prev` | Previous page | 上一页 |
| `inv.pager.next` | Next page | 下一页 |
| `inv.pager.page` | Page {{page}} of {{pages}} | 第 {{page}} / {{pages}} 页 |
| `inv.map.label` | Collection map: all {{total}} slots | 收藏地图：全部 {{total}} 格 |
| `inv.cell` | {{name}}, {{set}}, {{tier}}, {{state}} | {{name}}，{{set}}，{{tier}}，{{state}} |
| `inv.cellHidden` | ???, {{set}}, hidden | ???，{{set}}，隐藏 |
| `inv.state.earned` | earned | 已获得 |
| `inv.state.next` | next up | 下一个 |
| `inv.state.locked` | not yet | 尚未获得 |
| `inv.state.hidden` | hidden | 隐藏 |
| `inv.tier` | Tier {{tier}} | 品阶 {{tier}} |
| `inv.metal.1` | Bronze | 铜 |
| `inv.metal.2` | Silver | 银 |
| `inv.metal.3` | Gold | 金 |
| `inv.metal.4` | Red-gold | 赤金 |
| `inv.tierLine` | {{tier}}, {{metal}} | {{tier}}（{{metal}}） |
| `inv.threshold.hours` | {{value}} h | {{value}} 小时 |
| `inv.threshold.days_one` | {{count}} day | (zh has no `_one`) |
| `inv.threshold.days_other` | {{count}} days | {{count}} 天 |
| `inv.detail.title` | Item | 物品 |
| `inv.next.title` | Next item | 下一个物品 |
| `inv.toGo.hours` | {{value}} h to go | 还差 {{value}} 小时 |
| `inv.toGo.minutes` | {{value}} min to go | 还差 {{value}} 分钟 |
| `inv.toGo.days_one` | {{count}} day to go | (zh has no `_one`) |
| `inv.toGo.days_other` | {{count}} days to go | 还差 {{count}} 天 |
| `inv.recent.title` | Recently found | 最近获得 |
| `inv.recent.none` | Nothing found yet. | 还没有获得任何成就。 |
| `inv.new` | New | 新 |
| `inv.hidden.title` | Hidden item | 隐藏的物品 |
| `inv.hidden.body` | You will see what it is when you find it. | 找到它之后，这里才会显示它是什么。 |
| `inv.hiddenLeft_one` | {{count}} hidden one still to find | (zh has no `_one`) |
| `inv.hiddenLeft_other` | {{count}} hidden ones still to find | 还有 {{count}} 个隐藏成就等你发现 |
| `inv.flameNote` | Best chain {{best}} days. Next at {{next}}. | 最长连续 {{best}} 天，下一档是 {{next}} 天。 |
| `inv.legend.notYet` | Not yet | 尚未获得 |
| `inv.legend.hidden` | Hidden | 隐藏 |
| `inv.table.caption` | Achievements in {{set}} | {{set}}里的成就 |
| `inv.table.item` | Item | 物品 |
| `inv.table.set` | Set | 分组 |
| `inv.table.tier` | Tier | 品阶 |
| `inv.table.status` | Status | 状态 |
| `inv.table.progress` | Progress | 进度 |
| `inv.table.earned` | Earned | 获得时间 |
| `inv.table.steam` | Steam | Steam |

**Copy hazards that surface here (fix with the copy, not scanned by lint today).** `src/shared/achievements.ts:65` (and the zh line below it) says "A Rest Token can cover one missed day" for every streak rung above 7 days, and the detail window prints it. Proposed text: "A Rest Token can cover one day off, but covered days do not count." and zh "休息券能补上休息的那一天，但被补上的那天不计入天数。". Achievement names and texts become irreversible once published (`docs/release/CHECKLIST.md`), so decide before the Steamworks entry goes live. The demo generator should also give the 34 unlocks distinct dates so a screenshot can show a date spread (`maps/pages-b.md` 1.7).

## 7. Motion and Reduce Motion

No animation on this page. A selection change is instant; the detail window is replaced, not faded. Hover tooltips appear with no transition. Reduce Motion needs no alternative. The 111 map tiles and 12 slots are drawn once as SVG path runs (`PixelSprite`), so idle cost is zero.

## 8. Skin components, and the part contract

Used here: `Panel` (three windows), `AchievementWall` (the whole inventory), `AchievementItem` (`slot`, `detail`, `mini`), `Icon` (set icons: stopwatch, droplets, flame, sun-radiations; glyph icons per `Glyph`), `DataTable` (list mode), `Tabs`, `ProgressBar`, `Tooltip`. Added props, additive: `AchievementWallProps.detailFooter?: ReactNode` (the honest link) and `AchievementItemView` also carries `edited`, `inGameOnly`, `sync` (`'waiting' \| 'sent' \| 'found' \| null`) because the sketch in SKINS 3.2 merges them into one `steam` field and the old page shows them separately.

**Contract for every `AchievementWall` implementation** (the fallback table and each skin; asserted by `SKN-11`): renders `achievement-<KEY>` for each slot of the active set, `inv-tabs` with four tabs and counts, `inv-detail` with the badges, `inv-next`, a way to reach all 111 items without a pointer, and `inv-table` behind the `List` toggle. A later skin may draw bunting (Summit), binder pages (Card Album) or racks (Guild Forge) but keeps these ids, the four sets and the `earned of total` numbers.

## 9. Open questions

1. `AchievementItemView.steam` in `SKINS.md` merges sync and in-game-only; this spec needs `sync`, `inGameOnly`, `edited` separately (the old tests assert them separately). Confirm the split.
2. Slot height 64 versus the 60 of DESIGN-SYSTEM 5.9; the finer type needs 8 art px per name line. Confirm 60 x 64.
3. Water tab icon: droplets (spec D) or the hourglass of the `Glyph` map? The slots use `Glyph` (hourglass for TOTAL_HOURS); only the tab icon is droplets here.
4. NEW rule (7 days) and the 2-row Recently found list are inventions of this spec; replace with a stored "seen" mark only if the lead wants a per-item tag.
5. zh set labels (小时, 流水, 火焰, 日常与特别) need a native review; `流水` is poetic for "total hours".
6. The old `ladder-*` structure is retired: accept the listed test rewrites (ACH-UI-01 to 06).
