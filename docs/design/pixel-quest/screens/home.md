# Home: camp, today's plan, overworld (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/home`, root `data-testid="page-home"`. Binding inputs: `../DESIGN-SYSTEM.md` (2.3, 2.4, 5.8, 5.15, 6.3), `../SKINS.md` (3.2, 3.3), sample `../../v2-proposals/D-pixel-quest/home.png` and spec D sections 3, 7.3, 7.4, 9, `../maps/pages-a.md` section 2 (every id and test), `../maps/data-visuals.md` 3.3, 3.4, 3.9; the frame, HUD, bar and number rules are in `shell.md` (read its sections 0.1 to 0.4 first: units, `.pq-figs`, number helpers, example data). Sibling specs used: `plan.md` (`QuestRow`), `results.md` (`dayRingDots`), `achievements.md` (`nextItem`).

## 中文摘要

- **首页就是示例图那三扇窗**：左上“营地”（篝火、英雄、帐篷、路牌）、右上“今日计划”（每个计划块一行，下面是每日目标点环）、下面一整条“大地图”（12 个区域、英雄位置、迷雾、真实比例细条、三条 10 格进度条：等级、段位、大师）。1280x800 时这三块正好占满第一屏（518 x 296）。
- **原有功能一个不少，放在折叠线下面**：继续练习、目标卡片（每个目标一张）、接下来的成就，另外首次进入时顶部多一条“开始你的第一个 15 分钟”。窗口标题保留“今日计划”这个词（词汇表和测试都依赖它），“营地”“大地图”这类游戏名只用在没有固定译法的窗口上。
- **篝火数字诚实**：点燃的木柴 = 连续练习天数（最多 30 根，超过后“1 根木柴 = N 天”并写明）；虚影木柴 = 离最长纪录还差的天数；休息券 = 帐篷里的铺盖卷。路牌写“下一段位：驾轻就熟，还差 227 小时”（向上取整）。
- **大地图**：12 个段位是 12 个区域，每个区域下面印着起点小时数；英雄站在 4.092 的位置；前面的区域盖一层抖动迷雾（25/50/75%），名字仍然可读；下面有一条按真实比例画的细条（273.0 / 10,000 = 2.7%）。表格按钮列出全部 12 行。
- **960x640**：三扇窗改成上下排列，大地图用 26 艺术像素的小图块全部放得下；其余功能照常，页面滚动。
- 所有新文案有中英文，避开禁用词；动画只有篝火 3 帧（减少动效时停在第 1 帧）。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Three windows above the fold exactly as the sample (Camp, Today's plan, Overworld) and a lower row for the functions the sample does not draw: **Continue**, **Your masteries**, **Next up**. `main` scrolls; nothing is removed (`maps/pages-a.md` risk 9). A first-run strip sits on top only for `#/home?first=<leafId>`. |
| Window titles | `Camp` and `Overworld` are RPG names (no glossary term, DESIGN-SYSTEM 5.16). The plan window keeps the glossary heading **Today's plan** (the sample's "Quest log" is not used: `home.test.tsx` 230 asserts `今日计划` and PLAN 9 fixes the term). Open question 1. |
| Page heading | `h2` `Home` stays as an `sr-only` heading; windows use `h3` (as today). |
| Hero | The camp and the overworld show the **hero mastery** of the shell rule (`pickHeroMastery` without a route): the mastery of the running or paused timer, else of `prefs.lastNodeId`, else the first live non-archived root. Level, outfit and region follow its **rolled** hours. |
| Campfire | Lit logs are chain days (stated function), ghost logs are the days still missing to the best chain, up to 30 slots; above 30 a log stands for `k` days and the chip says so. The Rest Token tents carry `rest-pip` (`data-full`). |
| Overworld | 12 regions at equal spacing with the rank threshold printed under each, hero at `rankIndex + fraction` (4.092 of 11), dither fog from the second region ahead, a true-scale strip, three 10-block bars. The equal spacing is honest only because of the printed hours and the strip (TOOLKIT 2.2). |
| Plan rows | One shared page component `QuestRow` (defined in `plan.md`) with `variant="compact"` here: same four status shapes, same words, same ids, three lines instead of two. Home keeps its own copy keys for now (`home.plan.*`). |
| Day ring | 30 dots on a circle plus an outer ring of 15 cyan bonus dots; one dot is `target / 30`, so any daily target from 1 to 1440 minutes works; the sentence beside it never caps (`+15 min extra`). |
| Numbers | As `shell.md` 0.3: hours with one fixed decimal, `273.0 h`; captions beside a level truncate (`17 / 33 h`), "to go" rounds up (`227 h`), percent from exact seconds with a space (`9.2 %`), and below 0.05 % it prints `less than 0.1 %`. |

## 1. Layout

**Units and boxes.** As in `shell.md` 0.1: art px (1 art px = 2 CSS px at m = 1), coordinates relative to the top-left of the content box (`main`), usable box after the 6 art px gutter **518 x 296** at Full (1280 x 800) and **358 x 216** at Medium (960 x 640); a titled window body is the outer size minus 14 wide and 25 high, an untitled window loses 14 and 14; line heights PQ Text 8, figures 10, PQ Head 16, reading sans 10 (zh 12). The page scrolls in `main`.

### 1.1 Full (content 518 x 296; the page continues below)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| First-run strip (only with `?first=`) | 0 | 0 | 518 | 46 | hero 24, title, one sentence, `Start your first 15 minutes`; everything below moves down by 50 |
| Camp window | 0 | 0 | 328 | 168 | no title bar; scene canvas 322 x 162 inside the 3 art px frame; HTML chips over it |
| Today's plan window | 332 | 0 | 186 | 168 | title bar, quest rows (scroll), day ring block |
| Overworld window | 0 | 172 | 518 | 124 | title bar, signs, tiles, hour labels, strip, three bars |
| Continue window | 0 | 300 | 518 | 41 | below the fold |
| Your masteries window | 0 | 345 | 518 | 25 + 56 per row of two cards, less 4 | two columns of cards 257 x 52 (gap 4); three masteries: 133 high |
| Next up window | 0 | 482 | 518 | 25 + 42 per row of two items, less 4 | up to six items, two columns of 257 x 38; three rows: 147 high |

The first three rows add up to the sample: 168 + 4 + 124 = 296, which is the whole content box, so at 1280 x 800 the first screen is the sample (HUD, menu and bar from `shell.md`). The rest scrolls (about 330 more art px with three masteries and six items).

**Camp window (328 x 168).** The scene is the pure function `drawCamp(ctx, { w, h, seed, rank, flameLevel })`, drawn once, with `w` = window width minus 6 (322 here, any value from 256 to 520 elsewhere) and `h` = 162. Anchors scale with `w` (x centre = `round(w * f)`), feet line at y 136:

| Object | f | x at w = 322 | Size (art px) | Layer |
|---|--:|--:|---|---|
| Campfire pit, tipi of up to 7 lit logs, flame | 0.17 | 55 | logs 12 x 4, flame 22 x 30 (3 frames) | SVG sprites over the canvas |
| Ghost log arcs | 0.17 | centre 55, radius 54 (24 slots) and 66 (6 more) | 12 x 4 outlines in `#566C86`, orientation snapped to 4 angles | SVG |
| Hero | 0.46 | 148 | 48 x 72 body (outfit by rank group), idle frame 1 only | SVG, wrapped in the button `home-camp-hero` |
| Tent with three bedrolls | 0.68 | 219 | 32 x 32 raster in the T3 ramp, bedrolls are the `rest-pip` spans (3 x 2) | SVG and spans |
| Signpost | 0.83 | 267 | plank = HTML chip 56 x 18 (grows with its text up to 72), post 3 x 24 | chip over canvas |
| Sky (4 dithered bands, 40 seeded stars), far hills, 3 pines of 12 x 16, grass dithered into the hill colour | | | | canvas, y 0 to 70 sky, 70 to 100 hills, 100 to 162 ground |

HTML chips over the scene (solid fills, so contrast is decidable): top left at (4, 4) the title chip, the `h3` `Camp` (PQ Text white) and `Day 7 of your chain` (silver); bottom left at (4, 134), up to 24 high: line 1 `Campfire: 7 logs lit, 17 more to match your best (24)` and line 2 the invitation or the confirmation (`Practise 15 minutes today and the flame stays lit`, or `Today counts. The flame is lit.`). The plank carries the sign text: `Next: Journeyman` and `227 h to go`. Text never sits on the canvas itself.

**Today's plan window (186 x 168, body 172 x 143).** Title bar: scroll sprite 12, `h3` `Today's plan`, and at the right the `Add a block` button (`plan-add`, 9 art px drawn, `--target` hit area). Body, top to bottom:

| Part | y | h | Notes |
|---|--:|--:|---|
| Quest rows region (`role=region`, scrolls) | 0 | 100 | three rows of 32 with 2 gaps; more rows scroll inside with a pixel scrollbar (up to 24 blocks) |
| gap | 100 | 2 | |
| Day ring block (`home-ring`) | 102 | 40 | ring 38 x 38 on the left, text column 130 wide: line 1 (16) `45 min of 30 min`, line 2 (8) the sentence, line 3 (8) `1 of 3 blocks done` (`plan-totals`), line 4 (8) `Today's plan is done. Nice.` (`plan-all-done`, only when all blocks are met) |

Compact quest row (`QuestRow variant="compact"`, 172 x 32 with 2 padding): left text area 130 wide, three lines: line 1 (10) status shape 8 x 8, status word chip (`plan-status-<id>`), time `14:00` (figs), `30 min planned`; line 2 (8) the path with ` › ` separators (one line, ellipsis, full path in `title`); line 3 (10) 10-block plan meter (7 x 6 blocks, 79 wide, exactly one `progressbar`) and `15 / 30 min` (figs). Right column 36 wide: `Start` (`plan-start-<id>`, 36 x 12, play sprite, visible word `Start`, accessible name `Start timer`) above the done toggle (`plan-done-<id>`, 28 x 12: a 8 x 8 check box and the word `Done`, `aria-pressed`, accessible name `Mark done` or `Mark not done`). The row's left edge has a 2 art px bar in the status colour; the word and the shape carry the status, never the colour alone.

**Overworld window (518 x 124, body 504 x 99).** Title bar (11): `h3` `Overworld`; `You are in: Hilltop Town (Practitioner)` in cyan; the pace sentence in silver (`Journeyman in about 18 months, around Apr 19, 2028, at your 30-day pace.`); at the right the table toggle `Show as table` (`overworld-table-toggle`). Body rows (y relative to the body):

| Part | y | h | Notes |
|---|--:|--:|---|
| Sign row A (even regions) | 0 | 8 | HTML chips, PQ Text; the rank name of each region; current region cyan with ink text, next region yellow with ink text |
| Sign row B (odd regions) | 9 | 8 | |
| Tiles | 18 | 36 | 12 tiles of 36 x 36 at pitch 42; tile centre x = 21 + 42 i (3 art px margin, strip 498 wide); landmark sprite 32 x 32 on procedural terrain; hero token 24 x 24 stands on the current tile at x = 21 + 42 x 4.092 = 193 |
| Road | 31 | 8 | sand band `#EF7D57` with a 1 art px `#B13E53` edge, drawn behind the tiles on the canvas |
| Hour labels | 56 | 8 | `0 h`, `10 h`, `50 h`, `100 h`, `250 h`, `500 h`, `1,000 h`, `2,500 h`, `5,000 h`, `7,500 h`, `9,000 h`, `10,000 h` (HTML, figs) |
| True-scale strip | 66 | 2 | 504 wide, `aria-hidden`; lit width = `round(504 x 0.0273)` = 14 |
| Horizon bars | 72 | 26 | three columns of 159 (10 blocks of 15 with 1 gap, 8 high), x = 0, 172, 345; each: label (8), blocks (8), caption (8), gaps of 1 |

Fog: tiles ahead of the next region get a Bayer 4 x 4 dither of `--void` over the **art only**; signs and hour labels are HTML outside the dither, so names stay readable (25 % for regions 6 and 7, 50 % for 8 and 9, 75 % for 10 and 11 when the hero is in region 4).

**Lower row.** Continue window (518 x 41, body 504 x 16): path in PQ Text (` › ` separators, ellipsis) and the primary small `Start timer` button (`continue-start`, 12 high, play sprite). Your masteries window: `h3` `Your masteries`; card 257 x 52 (a `button`, `mastery-card-<id>`): `MasteryPortrait size='hud'` (32 in its 36 frame) at the left; text 205 wide: line 1 title (white, ellipsis) and `Lv 16` (figs, yellow, right), line 2 rank in cyan and `227 h to Journeyman` (silver, right), line 3 the 10-block bar toward 10,000 h (S, 99) and `273.0 h of 10,000 h`, line 4 the ETA sentence (`Next rank in about 562 days`). Archived cards: silver text on the plain fill and a dither over the portrait only, line 2 reads `Archived`. Next up window: `h3` `Next up`; item 257 x 38 (`next-achievement-<key>`): `AchievementItem size='mini'` 28 x 28 (locked silhouette in its tier frame) at the left; name (white), description (silver, one line, ellipsis, `title`), 10-block bar (S) named `home.achievements.barLabel`.

### 1.2 Medium (960 x 640, content 358 x 216)

One column, in this order, each 358 wide: first-run strip (46, text wraps to 2 lines: 56), Camp (358 x 168, scene width 352), Today's plan (358 x 168; rows have 344 inner width, the path never wraps; the ring block text column is 300 wide), Overworld (358 x 142), Continue (41), Your masteries (one column of cards 358 x 52), Next up (one column of 358 x 38). The first screen shows the camp and the top of the plan; the page is about 1,000 art px tall with three masteries and six items.

Overworld at Medium (body 344 x 117): two text lines first (status, 8; pace sentence, 8; gap 1 each), then sign rows A and B (8 each), **tiles of 26 x 26 with a 24 art px landmark at pitch 28** (tile centre x = 16 + 28 i, last tile ends at 337), hour labels, strip (344 wide, lit width 9), three bars of 99 (S) in one row. The title bar keeps `Overworld` and the toggle. The 24 px landmarks come from the same icon generator run (N = 24); each needs a look before use (DESIGN-SYSTEM 6.2, "Small inline").

### 1.3 Reflow

| Tier | Change |
|---|---|
| Wide (stage 800, content 678) | Row A: camp stays 328, the plan window grows to 346 (the ring block text sits on two lines instead of four); overworld pitch grows to `min(56, floor((IW - 36) / 11))`; Row C: Your masteries and Next up side by side (337 each, one card column each); Continue stays full width |
| Compact (m = 2 or UI scale 150 to 200 %; content about 250 to 360 art px) | single column; camp window 140 high, scene without tent and sign (they move into the chips: `Rest Tokens 1/3`, `Next: Journeyman, 227 h to go`); plan rows keep three lines, the buttons sit in a fourth line; overworld tiles 26 with horizontal scroll inside the window if the width is under 334 (the hero tile is scrolled into view on mount with `behavior: 'auto'`); bars stack one per line |
| Tight (under 300) | like Compact; hour labels show only every second tile (the table button lists all); horizon bars use 6-block rows; first-run strip is two lines |

## 2. Elements and data

New pure code (proposed owners as in `shell.md` section 2: `src/core/views/quest.ts`, `src/core/progress/levels.ts`, `src/shared/regions.ts`; core and shared coverage gate 90 / 85, property tests where noted):

| Name | Does | Tests |
|---|---|---|
| `homeSceneView(state, ctx, { lastNodeId, timerNodeId })` | `HomeSceneView`: hero (`heroView`), `day` (`sec`, `targetSec`, `bonusSec`, `met`), `streak` (`days`, `best`, `flameLevel`), `tokens`, `regions` (12 `RegionView`), `pace { nextRank: Bi \| null; etaDays: number \| null }`, `goals` | golden values for the demo world at the pinned instant |
| `heroView(state, ctx, masteryId)` | `HeroView` of `SKINS.md` 3.2 plus `rankIntoSec`, `rankSpanSec` (from `rankProgress`) | |
| `REGIONS` (bilingual `Bi` names, landmark ids, biome), `outfitTier(rankIndex)`, `fogPercent(i, rankIndex)`, `heroPosition(rankIndex, fraction)` in `src/shared/regions.ts` | the 12 regions, outfit tier `floor(rank / 3)`, fog 0 for `i <= rank + 1` else `min(75, 25 * ceil((i - rank - 1) / 2))`, position | fog table for every rank; fast-check: monotone in `i`, 0 for `i <= rank + 1` |
| `campfireLogs(chain, best, maxSlots = 30)` | `{ perLog, lit, half, ghost }`: `perLog = ceil(max(chain, best) / maxSlots)` (1 up to 30 days), `lit = floor(chain / perLog)`, `half` = 1 when `chain % perLog > 0` (a half lit log), `ghost = ceil(best / perLog) - lit - half`; the first 7 lit logs form the tipi, the rest sit on the arc | 7 and 24 gives 7 lit, 0 half, 17 ghost; 120 and 120 gives `perLog` 4, 30 lit |
| `dayRingDots(sec, targetSec)` | `{ lit, bonus }` as in `results.md` (`lit = min(30, floor(30 * sec / target))`, `bonus = min(15, floor(30 * max(0, sec / target - 1)))`) | 45 of 30 min gives 30 and 15; any target 1 to 1440 |
| `levelProgress(sec)`, `pipLayout`, number helpers | as `shell.md` | |
| `QuestRow` page component | shared with `plan.md` (props `row`, `variant`) | existing `home.test.tsx` HOM-03 and HOM-04 stay valid |

| Element | Data source | Notes |
|---|---|---|
| Sr-only `h2` | `home:home.heading` | |
| First-run strip | `useSyncExternalStore` on `hashchange` as today (`useFirstNode`), `home:home.first.*` | `first-start` dispatches `timer.start` as a 900 s countdown on the leaf, as today, then `navigate('home', { replace: true })` |
| Hero | `homeSceneView.hero` | outfit tier from `heroView.outfit.tier`; hero button `home-camp-hero` calls `navigate('mastery/<id>')` |
| Camp chips | `homeSceneView.streak`, `tokens`, `hero.remainingToRankSec`, `HomeView.header.atRisk`, `practicedToday` | day line `home:home.camp.day` (zero chain: `home:home.chain.none`); fire line from `campfireLogs`; `at-risk-hint` keeps its text `home.atRisk` (`Practise {{minutes}} minutes today and the flame stays lit`, minutes from `RULES.practiceDaySec`) and the secured text `home.chain.secured` |
| Sign | `hero.nextRankName`, `remainingToRankSec` | `formatHoursCeil` (`227 h`); Master: `Top rank reached` (`home.masteries.top`) and no plank number |
| Flame | `StreakEmblem size='scene'`, `flameLevel` (1 to 4) | frame 1 is the base style |
| Tents | `RestTokens size='scene'` | `rest-pips` `role="img"` label `home.tokens.summary`; `rest-pip` x cap with `data-full` |
| Quest rows | `useDerived('todayPlan', todayPlanView, { live: true })` as today; `readonly` from `useReadonly()` | each row `plan-block-<id>` with `data-status`; actions dispatch `timer.start` stopwatch and `plan.update { done }` with `noUndo`; archived goal: Start disabled, padlock sprite, the reason sentence stays in the DOM as `sr-only` text linked by `aria-describedby` (`home.test.tsx` 196 to 205) |
| Add a block | `emitIntent('planEditor', { day })` | |
| Empty plan | `home:home.plan.empty` in the rows region (`plan-empty`) | |
| Day ring | `DayRing` part, `dayRingDots`, label `home.ring.label` with `formatDuration` | `role="img"` named by that string; sentence `home.ring.met` or `home.ring.left`; `+15 min extra` (cyan) when over |
| Road | `RankTrack` part: `regions` (`RegionView`: `index`, `rankName`, `regionName`, `minHours`, `reached`, `current`, `fogPercent`), `position`, `trueScalePct` | an `<ol aria-label="Ranks on the road">` of 12 `<li data-testid="region-<i>">` with the sign text and the hour label as real text; the picture is `aria-hidden`; `aria-current="location"` on the current one |
| Status line | `REGIONS[rank].regionName`, `rankName` | `You are in: Hilltop Town (Practitioner)` |
| Pace sentence | `pace`; `stats:road.nextRank` with `etaText` (reused from `features/stats/Road.tsx`) and `dayLabel(lang, addDays(today, ceil(etaDays)))` | no ETA yet: `home.masteries.etaNone`; at Master no pace sentence is shown (the what-ifs belong to Stats); the rate (minutes a day) is never printed |
| Table | the 12 regions as a `<table>` in a scrollable `role="region"` (`tabIndex=0`), replacing the picture zone (signs to strip, 68 high) when open; bars stay | toggle `aria-expanded`, `aria-controls`; text `stats:table.show` and `stats:table.hide` |
| Horizon bars | `ProgressBar variant="blocks" segments=10` x 3: level (`intoSec / spanSec`), rank (`rankIntoSec / rankSpanSec`, hidden at Master), master (`rolledSec / 10,000 h`) | one `progressbar` each, label `home.road.bar.*`, caption `home.road.bar.caption` with floored hours: `17 / 33 h, 51.6 %`, `23 / 250 h, 9.2 %`, `273 / 10,000 h, 2.7 %`; master 27 % of the first 15 art px block is a 4 art px sliver |
| Continue | `continueTarget(state, view)` unchanged | `continue-path`, `continue-start`; none: `home.continue.none` |
| Masteries | `HomeView.masteries` (`masteryCard`) plus `levelProgress(rolledSec)` | button `aria-label` `home.masteries.cardLabel` unchanged; progress bar named by the existing label; hours `formatHoursFixed` for the first number |
| Next up | `HomeView.nextAchievements` | `AchievementItem size='mini'`, `locked`; ratio bar as today |

## 3. States

| State | What changes |
|---|---|
| Normal (demo) | as 1.1 with the example data of `shell.md` 0.4 |
| First run (`?first=<leafId>`) | strip on top; hero in cloth, tipi of unlit logs (0 lit, 0 ghost), tents 0 of 3, plan empty; the three bars show 0; after `first-start` the hash loses `first` |
| Empty profile with `firstRunDone` | no hero: the camp shows the cloth silhouette (dither), an unlit pit and the tent; Overworld status `Start a mastery to walk the road.`; bars hidden; Continue shows `home.continue.none` and a `New mastery` button (`home-empty-new`, emits `newMastery`; a new element so the page is not a dead end); `home-masteries` absent (HOM-02) |
| Empty profile without the mark | the page renders only `<section data-testid="page-home"/>` and redirects to `#/onboarding` (unchanged) |
| No plan today | `plan-empty` (same text and id; the look follows the compact variant of `empty-states.md`) in the rows region, ring block unchanged, `Add a block` enabled |
| All blocks met | `plan-all-done` line, lime check on the title bar's scroll sprite |
| Block in progress | meter moves each second (`live`), status `In progress`; nothing is announced |
| Archived goal in a block | Start disabled and padlock; reason in the accessible description |
| Chain 0 | `No chain yet`, pit with ghost logs only if a best exists, flame dim frame; the at-risk hint does not show when `chain` is 0 and `atRisk` is false |
| Chain over 30 days | `1 log = 4 days` chip text after the fire line, half-lit log for a remainder |
| At risk | the invitation sentence (existing copy) under the fire line; no red, no countdown |
| Master rank | sign `Top rank reached`, rank bar hidden, region 11 current, gold ramp on the hero (outfit 3) |
| Many masteries (up to 20) | the masteries window grows, nothing is capped; the HUD shows only two |
| Archived mastery | card dimmed, `Archived`; never the hero unless the only one |
| Long text, Chinese | titles and paths ellipsize with `title`; numbers never; zh rank names (4 characters) fit the 80 art px sign pitch; the plan sentence in zh uses 12 px glyphs (the text column is 130 art px = 260 CSS px, about 21 characters per line) |
| Read-only save | Start, Done and Continue disabled (dither) as today |
| Loading, error | route `Suspense` and `ErrorBoundary`; scenes draw in an effect after mount (first paint shows the window frame with a void interior for one frame) |

## 4. Interactions

Focus order (DOM order = visual order): first-run `Start your first 15 minutes` (when present); `home-camp-hero`; `Add a block`; for each quest row `Start` then the done toggle (the rows region is `tabIndex=0` only when it scrolls); `Show as table` toggle (then the table region when open); `Start timer` of Continue; the mastery cards in order; the next-up items are not interactive. No composite widget needs arrow keys here. Keys: Space toggles the timer from the page body (nothing here takes Space); digits 1 to 8 navigate (guard of `shell.md` 4); Enter or Space on a button activates it; Esc has no role on this page. Pointer: hovering the flame and the tents shows their accessible names through `title` (they are not focusable, so no `Tooltip`); the sign has none (its text is on screen). The hero button reuses `home.masteries.open` (`Open {{title}}`) as its accessible name. The hero button is a convenience; the cards and the HUD are the other ways to open a mastery.

## 5. Test ids

Kept: `page-home`, `first-run`, `first-start`, `home-chain` (on the Camp window), `at-risk-hint`, `home-ring`, `home-continue`, `continue-path`, `continue-start`, `home-masteries`, `mastery-card-<id>` (a `button`), `home-achievements`, `next-achievement-<key>`, `today-plan`, `plan-totals`, `plan-add`, `plan-empty`, `plan-all-done`, `plan-block-<id>` (with `data-status`), `plan-status-<id>`, `plan-start-<id>`, `plan-done-<id>`, `chain-badge`, `chain-days`, `rest-pips`, `rest-pip` (with `data-full`; Home has its own three in the camp and the shell has three in the HUD, as the old Home had two chain badges), `progress-fill`. Roles and texts that tests read stay: `getByText('今日计划')` (the window `h3`, exactly one element), `getByText('已计划')` and `within(row).getByText('Planned')` (the status chip is the only element with exactly that text), `plan-status` texts `Done`, `In progress`, the `progressbar` inside each block (one), every `progressbar` in `home-achievements` labelled `^.+：已完成 .+$` in zh, the card `aria-label` pattern `^打开.+：.+，.+$`, `getByRole('img')` named by `home.ring.label`.

New: `home-camp`, `home-camp-hero`, `camp-fire`, `camp-sign`, `home-overworld`, `overworld-status`, `overworld-pace`, `overworld-table-toggle`, `overworld-table`, `region-<index>`, `horizon-level`, `horizon-rank`, `horizon-master`, `home-empty-new`. No new id starts with `plan-block-` or `plan-overlap-` (counted by regexp in the plan tests). `mastery-card-<id>` exists only on Home and on Masteries, never both (the HUD uses `hud-mastery-<id>`). Constraint: a test that counts `progressbar`s on the whole page must scope to its section now (the HUD and the three bars add some).

## 6. Copy

New keys in `home` (ban and strict lists apply: nothing like `missed`, `overdue`, `hurry`, `behind`; zh glossary: 休息券, 连续练习, 计划块, 今日计划, 段位). Plurals: English `_one` and `_other`, zh `_other` only. Hours and times in `{{...}}` are formatted by the helpers of `shell.md` 0.3.

| Key | EN | ZH |
|---|---|---|
| `camp.title` | Camp | 营地 |
| `camp.day_one` | Day {{count}} of your chain | (zh has no `_one`) |
| `camp.day_other` | Day {{count}} of your chain | 连续练习第 {{count}} 天 |
| `camp.fire_one` | Campfire: {{count}} log lit, {{more}} more to match your best ({{best}}) | (zh has no `_one`) |
| `camp.fire_other` | Campfire: {{count}} logs lit, {{more}} more to match your best ({{best}}) | 营火：点燃了 {{count}} 根木柴，再点 {{more}} 根就追平最佳（{{best}}） |
| `camp.fireBest_one` | Campfire: {{count}} log lit, your best so far | (zh has no `_one`) |
| `camp.fireBest_other` | Campfire: {{count}} logs lit, your best so far | 营火：点燃了 {{count}} 根木柴，目前最佳 |
| `camp.fireNone` | Campfire: no logs lit yet | 营火：还没有点燃木柴 |
| `camp.perLog_one` | 1 log = {{count}} day | (zh has no `_one`) |
| `camp.perLog_other` | 1 log = {{count}} days | 1 根木柴 = {{count}} 天 |
| `camp.signNext` | Next: {{rank}} | 下一段位：{{rank}} |
| `camp.signLeft` | {{time}} to go | 还差 {{time}} |
| `road.title` | Overworld | 大地图 |
| `road.here` | You are in: {{region}} ({{rank}}) | 你在：{{region}}（{{rank}}） |
| `road.none` | Start a mastery to walk the road. | 开始一个目标，就能在这张地图上前进。 |
| `road.list` | Ranks on the road | 路上的各个段位 |
| `road.tile` | {{rank}}, {{region}}, from {{hours}} | {{rank}}，{{region}}，{{hours}} 起 |
| `road.current` | You are here | 你在这里 |
| `road.table.caption` | The 12 ranks and their regions | 12 个段位和对应的区域 |
| `road.table.region` | Region | 区域 |
| `road.table.rank` | Rank | 段位 |
| `road.table.from` | From | 起点 |
| `road.table.state` | State | 状态 |
| `road.state.reached` | Reached | 已到达 |
| `road.state.current` | You are here | 你在这里 |
| `road.state.ahead` | Ahead | 前方 |
| `road.scale` | The whole road at true scale | 整条路按真实比例 |
| `road.bar.level` | Level {{from}} to {{to}} | 等级 {{from}} 到 {{to}} |
| `road.bar.rank` | Rank: {{from}} to {{to}} | 段位：{{from}}到{{to}} |
| `road.bar.master` | Master | 大师 |
| `road.bar.caption` | {{into}} / {{span}} {{unit}}, {{pct}} | {{into}} / {{span}} {{unit}}，{{pct}} |
| `road.bar.tiny` | less than 0.1 % | 不到 0.1 % |
| `plan.listLabel` | Plan blocks for today | 今天的计划块 |
| `ring.legend` | Inner dots: your daily target. Outer dots: bonus time. | 内圈是每日目标，外圈是额外练习的时间。 |
| `first.title` (text changed) | Your camp is ready | 你的营地搭好了 |

Existing keys kept: `heading`, `chain.*`, `tokens.*`, `atRisk`, `ring.*`, `continue.*`, `masteries.*` (including `eta_*`, `etaNone`, `top`, `open`, `cardLabel`), `achievements.*`, `first.body` (`Fifteen minutes is enough for a first step.`), `first.start`, `plan.*`. `first.title` currently says "Your bonsai is planted", which is false under the pixel skin; the new wording is skin neutral. The Continue empty-state button reuses `masteries:new` (`New mastery`). The `Next: ...` sign and the `Campfire: ...` chip are new sentences, not replacements for tested strings (the tests read `at-risk-hint`).

## 7. Motion and Reduce Motion

| Moment | Normal | Reduce Motion |
|---|---|---|
| Campfire flame | 3 frames of 22 x 30, `steps(3)`, 1.5 s loop (2 fps), CSS only on a sprite sheet shifted by `translateX`; class `.pq-anim`, paused while `html[data-hidden="1"]` | frame 1 is the base style (`transform: none`); no `fill-mode: forwards` or `both`; the blanket `0.01ms` rule leaves frame 1 |
| Hero idle bob | none (optional later, 1 fps, same rules) | none |
| Plan meters | the fill width follows the live timer each second, no transition | same |
| Day ring, bars, tiles, fog, stars | drawn once | same |
| Table toggle, hover | instant | same |

Idle cost: scenes are one canvas each (camp 322 x 162, road 504 x 36 plus the sand band), drawn in an effect when the data or the skin version changes, never per frame; the only timers are the flame and the live plan recomputation while a timer runs. Draw uses the seeded `rng` of `visuals/svg.ts`, only `fillRect`, and guards `getContext` (jsdom).

## 8. Skin components

`HomeScene` (camp: hero, fire, tents, sign, chips), `StreakEmblem` (`scene`), `RestTokens` (`scene`), `MasteryPortrait` (`token` 24 in the first-run strip, `hud` 32 in the mastery cards), `RankTrack` (road: signs, tiles, hour labels, strip, fog, table; **controlled** `showTable` prop added, the toggle button lives in the window's title bar actions so the part stays free of state; `paceText` stays in `RankTrackProps` for skins that print the sentence inside the picture, the pixel skin gets `null` because its sentence is title bar text, which is also how `stats.md` calls it), `DayRing`, `AchievementItem` (`mini`), `Panel` (windows, `level` 3), `Icon` (scroll, play, check, padlock, region landmarks at 32 and 24), `ProgressBar` (`blocks`, `pips` not used), `Button`, `Tooltip`, page component `QuestRow` (`compact`). A later skin supplies its own scene, road, emblems and tents (Summit: a panorama and camps; Card Album: a felt table and a rank fan; Guild Forge: the anvil scene and a forging track) through the same view models and keeps the section 5 ids, the quest rows, the bars' numbers and the table.

## 9. Open questions

1. **Window title.** "Today's plan" instead of the sample's "Quest log" keeps the glossary and `home.test.tsx` 230; if the product owner wants "Quest log", keep an `sr-only` `h3` `今日计划` and change the visible title only.
2. **Lower row below the fold.** Continue, masteries and next up are not in the sample; they follow the three windows. Alternative: fold Continue into the camp (a chip) and put masteries in the HUD only (loses the card ETA and the archived list).
3. **Hero art.** The 48 x 72 hero with four outfits and an idle frame is the largest art task (DESIGN-SYSTEM 6.3); until it exists the camp shows the portrait-size fallback or the text-and-table part.
4. **Medium tiles at 26.** The 24 art px landmarks have not been rendered; check the contact sheet before committing to 26 x 26 (otherwise scroll the road inside the window).
5. **Fog rule** `fogPercent` is derived from the mock (25 % per two regions beyond the next one), not from the spec text (`data-visuals.md` 3.4). Confirm.
6. **Pace sentence** needs `nextRankEtaDays`; the Stats wording is reused unchanged. When `masterHidden` is true (more than 50 years) Home prints nothing for Master (Stats owns the what-ifs).
7. **`QuestRow`** is shared with the Plan page; Home keeps `home.plan.*` copy keys, so the two pages can drift. Merge the keys later.
8. **Test migration** is small: `getByRole('progressbar')` counts on the whole page, if any, must scope to a row; no test rewrite is needed otherwise.
9. **`first.title` text** changes for every skin; `classic` (bonsai) may want its own wording through a skin namespace.
10. **Real run needed:** camp and road canvases at R = 1.25 and 1.5 (edge drift), `size-adjust` figures in the 8 art px lines, flame idle CPU, the horizontal scroll of the road at Compact.
