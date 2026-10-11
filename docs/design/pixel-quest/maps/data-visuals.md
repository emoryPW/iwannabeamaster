# Pixel Quest: data and visuals map

Scope: the numbers and pictures the UI can use today, the Pixel Quest numbers that do not exist yet, where new pure code belongs, and which visual helpers a pixel-art renderer can reuse. Code was only read; no source file was changed.

- Repo state: branch `redesign/pixel-quest` at `2d95177`; the only untracked path is `docs/design/`. All `path:line` references are at this commit.
- Verified by reading: everything listed in sections 1 to 6. Verified by running: three throwaway probes in `/tmp/iwbam-probe` (outside the repo) that load `createDemoWorld` through `scripts/lib/load-ts.mjs` at the pinned instant of BRIEF section 5 (Mon 2026-10-05 14:20 UTC, tz 0) and print what the real view builders return. Not run: the app, tests, lint, typecheck. Not read in full: the sample HTML files (only the script structure and the pixel-unit helpers of `D-pixel-quest/home.html`, to learn how the 4 px grain is encoded; `mastery.html` and `achievements.html` were not opened, only `notes.md` and the spec).
- "Proposed" always means a suggestion for the plan, never existing code.

## 0. Summary

1. Almost every raw number Pixel Quest prints already exists in a view model (rank, next rank, rolled hours, credited hours, progress, streak, Rest Tokens, daily ring, plan rows, benchmarks, achievement progress, stats, node hours). What is missing is the arithmetic layered on rolled seconds: level and span, level progress (pips, XP minutes), practice level, ledges, branch and node levels, rank-band numbers, hero position, region, outfit, fog, collection rows, and a single "next item" rule. All are pure functions of seconds plus `RANKS`; none needs new stored data.
2. Level must use rolled hours (the same hours as rank; AI 273.03 h is Lv 16, credited 234.48 h would be Lv 15). That makes prior experience raise level too, so six strings that say "raises your rank, nothing else" become false (section 3.1).
3. At the pinned instant the real demo world reproduces the sample's headline numbers, but not its starred ones: branch levels are 7/6/6/6/6/7 (total 38), not 7/6/7/6/6/5 (37); the Mosaic has 235 credited cells, not 273; every unlock has the same date; one benchmark is still called "Missed deadline". The demo is also generated from the real clock, so numbers drift daily (AI is 286.83 h on Wed 7 Oct). See section 2.3 and 2.4.
4. Exactness traps: XP is 1,022 of 1,980 (sample prints 1,020), level progress is 51.6 % (sample 51.5 %), Math: Drills is 8.98 h which is Lv 2 while "9.0 h" prints, Guitar is 18.25 h from Lv 15 which "rounds up" to 19. Fix one rounding rule per kind of number (section 3.2).
5. New pure code: `src/core/progress/levels.ts` (levels, ledges, growing-square order), `src/shared/regions.ts` (region, outfit, fog tables, same pattern as `RANKS`), a new shared types file for the quest view models, `src/core/views/quest.ts` (builders that compose the existing ones in one `rollup` pass). Details in section 4.
6. Reusable for pixel art: `hash32` and `rng` (`svg.ts`), the `Tier` and `Glyph` data types, `flameLevel`, `Ctx2D` plus the `HourMosaic` canvas-and-table pattern, `buildModel`/`fitView`/`zoomAt`/`truncateTitle`/`layoutTree` for the dungeon map. Not reusable: `Palette` (paper and ink semantics), the SVG art of `buildMedal`/`buildFlame`/`buildSigil`/`buildBonsai`, stroke `digitsPath`. Keep those builders anyway: `scripts/gen-assets.mjs` and `scripts/gen-store-art.mjs` build the 222 committed Steam achievement PNGs and the store art from them with resvg (SVG only).
7. Smaller grain: the sample hard-codes a 4 CSS px unit (96 canvases drawn in logical pixels, positions in multiples of 4). Procedural art (icon pixelator, terrain, fog, bars, pips) gets finer by changing one unit and the icon size N; hand-authored sprite rows (hero 16 by 24, logs, cursor, about nine hand icons) must be redrawn at 2x resolution or they halve in size (section 5.4).
8. Hard constraints that decide the design: CSP blocks remote fonts (`index.html:5-8`), no pixel font is bundled (only Inter, JetBrains Mono, Noto Sans SC), game-icons sources live only in `/tmp/iwbam-assets`, the jsdom canvas stub cannot read pixels back, `DevicePrefsSchema` is strict so a new required pref resets every existing `device.json` (section 6 and 7).

## 1. Rules and limits that bind new code

| Zone | Rule | Source |
| --- | --- | --- |
| `src/core/**`, `src/shared/**` (non-test) | No `electron`, `node:*`, `fs`, `path`, `os`, `child_process`; no `react*`; no import of main or renderer (`@main`, `@renderer`, `**/renderer/**`); no `Date.now()`, argument-less `new Date()`, `Math.random()` | `eslint.config.mjs:58-87` |
| tests in core and shared | only the layer-boundary rule | `eslint.config.mjs:88-95` |
| core compile target | `lib: ["ES2023"]`, `types: []`: no DOM types (no `document`, no canvas), `Intl` is available | `tsconfig.core.json:5-9` |
| renderer | no `electron`, no `node:*`, never main; it may import `@core/*` and `@shared/*` (`tsconfig.web.json:22` includes both). Precedent: `data/core.ts:6` (`@core/time`), `stats/index.tsx:5` (`@core/views/common`), `achievements/model.ts:8` (`@core/progress/metrics`), `results/index.tsx:4` (`@core/views`) | `eslint.config.mjs:101-109` |
| file size | ESLint `max-lines` 450 per non-test file, blank and comment lines skipped; README says aim for about 400. Counted lines today: `TreeGraph.tsx` about 369, `TimerBar.tsx` 338, `Wizard.tsx` 284, `schema.ts` 393, `achievementData.ts` 351, `views.ts` 293 | `eslint.config.mjs:124-128`, README conventions 4 |
| contract freeze | `src/shared` contracts are frozen except additive edits logged in `docs/dev/contract-log/<task>.md` (existing logs T01a, T13a, T14a, T14b, T22) | `PLAN.en.md` section 12 conventions item 5 (about line 533) |
| tests | colocated `*.test.ts(x)`, named by spec ID; coverage gate: core and shared 90 % lines and 85 % branches, renderer 60 % lines; `npm run test:tz` reruns `src/core/progress` in four time zones | PLAN section 10 (Gates), README conventions 4 |
| copy lint | scans only locale JSON files. Ban list covers namespaces `home results celebrations achievements onboarding plan`; strict words (`missed`, `overdue`, 错过, 逾期) only `home results plan`; forbidden zh glossary variants everywhere. Inline bilingual data (`ranks.ts`, `achievementData.ts`, `achievements.ts`, templates, demo titles) is not scanned | `tests/i18n/copyLint.ts:9-24` |
| aliases | `@shared`, `@core`, `@main`, `@renderer`; `scripts/lib/aliases.mjs` is the single source | README conventions 5 |

Consequence: a new number may only be a function of seconds (integer), the `RANKS` table and the data already in `DocState`. Time and zone arrive through `ctx`.

Name clashes to avoid: `HeatCell.level` (`core/progress/stats.ts:189`, 0 to 4 heat), `flameLevel` (`visuals/flame.ts:6`), `levelFill` (`features/stats/Heatmap.tsx:14`), `aria-level`. Use `masteryLevel` or `levelOfSec` style names.

## 2. Numbers that exist today

### 2.1 How the UI reads data

- `MirrorState` (`data/mirror.ts`): `doc` (Maps, replaced on every change), `prefs`, `timer`, `steam`, `notices`, `readonly`, `edition`, `today`, `version`, `epoch`. `EMPTY_PREFS` is at `mirror.ts:15-27`.
- `useMirror(select)` `data/hooks.ts:21-23` (selector must return a stable value). `useDerived(name, build, {live, deps})` `hooks.ts:127-162`: one memo per hook instance, keyed on doc, prefs, today, live key and deps; `build` gets `{state, ctx, prefs, today, live}`. `live: true` recomputes every timer second (`hooks.ts:136-139`); only Home's plan strip uses it, a HUD must not.
- Other hooks: `useTimerView`, `useSteamStatus`, `useToday`, `useDoc`, `useReadonly`, `useEdition` (`hooks.ts:164-169`), `usePrefs` (172-180), `useNotices` (183-188), `useDomainEvents(cb(events, summary))` (191-200), `useDispatch` (37-87, failures toast `errors:errors.<CODE>`, undoable changes toast Undo).
- Intents (`data/intents.ts:5-13`): `manualEntry`, `baselineEntry`, `benchmarkEditor`, `newMastery`, `planEditor`; `emitIntent` returns how many hosts handled it; `useIntent` registers a host. Pixel Quest screens open dialogs through these; no new plumbing.
- Header slots and dialog hosts register themselves by glob (`app/hosts.tsx:6-12`: any `features/*/header.tsx` or `host.tsx`), so a HUD slot needs no registry edit. `Shell.tsx:19-28` holds the 8 nav items (lucide icons today), `Shell.tsx:65-97` the layout (sidebar, header with timer bar, `main`).
- `ctx` for builders: `useCore().ctx` (`now`, `tzOffsetMin`, ...); builders are pure and take `(state, ctx, opts)`.

### 2.2 The numbers

| Number (Pixel Quest use) | Where | Fields and meaning | Caveat |
| --- | --- | --- | --- |
| Rank (region, outfit) | `RankView` `shared/views.ts:35-43`, built by `rankView` `core/views/common.ts:26-36` from `rankProgress` `core/progress/ranks.ts:32-58` and `RANKS` `shared/ranks.ts:16-29` | `index` 0 to 11, `name` (en, zh-CN), `fraction` 0..1 inside the current band, `nextName`, `remainingSec`, `gold` (at Master) | `RankProgress` also has `intoSec` and `spanSec` but `rankView` drops them. On `MasteryCardView.rank`, `MasteryView.rank`, `StatsView.road.rank` and `ResultsView.rank` (index before and after) |
| Next rank | `RankView.nextName`, `remainingSec`; ETA `nextRankEtaDays` on `MasteryCardView` (`views.ts:54-55`), `MasteryView` (96), `StatsView.road` (194) | AI: 226.97 h to go, ETA 562 days (about 18 months) | ETA is null until `projection.ready` (7 or more practiced days in the last 30, `stats.ts:145-166`) and uses this mastery's own 30-day pace |
| Hours rolled | `rolledSec` on `MasteryCardView`, `MasteryView`, `TreeRowView` (every node), `TreeView`, `StatsView.road` | `rollup(state)` `core/tree/rollup.ts:20-49`: all live sessions of the node and its live descendants (timer, manual, baseline, import; any credit); sessions on non-live nodes ignored; uncapped | This is the number ranks use. Baseline (prior experience) is included |
| Hours credited | `MasteryView.creditedSec` only (`views.ts:88`, built `core/views/mastery.ts:65`) | `rollup(state, {creditedOnly: true})`: sessions with `credit === 'full'`; baseline and import are `progress`, so excluded | Not on `MasteryCardView`. It is not the value achievements use: `peakMasterySec` (`core/progress/metrics.ts:69-84, 203`) applies the 57,600 s day cap and a 5 min future tolerance, and `achievements.ts:30-45` never lets a value fall below the Steam high-water. They agree in the demo (234.48 h) and can differ for real players |
| Progress to 10,000 h | `pct` (rolled over target, uncapped) on card, mastery view, tree row; `StatsView.road.pct`; `targetSec` | AI 0.0273. `MASTERY_HOURS` 10,000 (`shared/constants.ts:44`); the root target is fixed (`ROOT_TARGET_MIN` :43, `node.update` never changes it) | `ratioOf` (`views/common.ts:13-17`) clamps to 0..1 for achievements only |
| Node hours and target (skills, outline rows, dungeon rooms) | `TreeRowView` `views.ts:99-116` via `treeView` `core/views/mastery.ts:93-149` | `depth` (root 0, top-level branch 1), `title`, `color` (string or null), `targetMin`, `ownSec`, `rolledSec`, `pct`, `done`, `archived`, `fromTemplate`, `hasChildren`, `allocation {allocatedMin, unplannedMin, overMin}`, `benchmarks[]` | Pre-order, siblings by `sortKey`. Archived nodes are included and flagged. AI demo: 133 rows (1 + 6 + 24 + 102) |
| Streak and Rest Tokens | `HeaderView` `views.ts:24-33` via `headerView` `core/views/header.ts:11-42` | `chain`, `best`, `tokens {count, cap, pips[]}` (absent when `RULES.restTokens.enabled` is false), `atRisk`, `practicedToday`, `todaySec` | Credited days only (`creditedDays`, `core/time/credit.ts:41-63`, day-capped), all masteries unless `masteryId` is given (`MasteryView.header` is per mastery). A token is earned every 6th chain day, cap 3 (`constants.ts:15`, `core/time/streaks.ts:60`) |
| Daily ring | `HomeView.day` `views.ts:72`, built `core/views/home.ts:35-45` | `sec`, `targetSec`, `fraction` (clamped to 1), `met` | Counts all live sessions (`dayTotals`, baseline excluded), not credited-only, so it can differ from `HeaderView.todaySec`. No bonus field: derive `max(0, sec - targetSec)`. The target is any integer 1 to 1440 minutes (`shared/schema.ts:190`), default 30 (`constants.ts:36`), so a fixed "30 dots" ring has to scale |
| Plan (quest log) | `TodayPlanView` `views.ts:328-332` via `todayPlanView(state, ctx, live)` `core/views/plan.ts:81-85`; `planView` (88-113, 7 past days, today, 14 next) and `nodePlanView` (116-141, next 3 blocks of a node) | `PlanRowView` `views.ts:300-319`: `path[]` (titles, root first), `startMin`, `plannedMin`, `allocatedSec`, `fraction`, `met`, `checked`, `status` (`done`, `inProgress`, `planned`, `notDone`), `overlaps[]`, `nodeArchived`, `batchId`, `note`; `totals {blocks, met, plannedSec, allocatedSec}` | `path` is full titles ("Artificial Intelligence > Math > ..."); the sample's "AI" is hand-abbreviated and no short title exists. Start/check/edit logic already lives in `features/home/TodayPlan.tsx` and the `planEditor` intent |
| Benchmarks (signposts) | `BenchmarksView` `views.ts:218-220` via `benchmarksView` `core/views/benchmarks.ts:15-49` | `label`, `path[]`, `thresholdMin`, `targetDate`, `status` (`reached`, `upcoming`, `overdue`), `rolledSec`, `pct`, `paceMin`, `steamReason`, `reachedAt`; also `TreeRowView.benchmarks[]` | `overdue` is a code word only; the visible copy is "Past target date" (`locales/en/benchmarks.json:14`). Sorted unreached first by date |
| Achievement progress | `AchievementEntryView` `views.ts:261-278`; `AchievementsView` 290-296 via `achievementsView` `core/views/achievements.ts:70-89` | `key`, `family`, `n`, `name`/`description` (masked to `???` while hidden), `tier` 1 to 4, `glyph` (9 values), `earned`, `unlockedAt`, `inGameOnly`, `progress {value, threshold, ratio}`; `groups` (HOURS, TOTAL_HOURS, STREAK: `earned[]`, `next`, `rungs`, `earnedCount`), `others` (DAYS 3 + PLAN 2 + OTHER 17 = 22), `earnedCount`, `total` | Streak progress is the best streak, not the current one (AI: 24 of 25). The page model adds Steam sync state (`features/achievements/model.ts:41-78`: `sync` waiting, sent, found; `edited`) |
| Home "next" list | `HomeView.nextAchievements` via `nextAchievements` `core/views/achievements.ts:105-123` | next rung of each ladder, the next DAYS rung and up to 3 closest singles; never in-game-only or hidden | Demo order: HOURS_300 0.78, TOTAL_HOURS_500 0.84, STREAK_25 0.96, DAYS_365 0.96, PLAN_DAY_KEPT 0, TO_THE_MINUTE 0 |
| Stats | `StatsView` `views.ts:180-200` via `statsView` `core/views/log.ts:69-131` | `totals {todaySec, weekSec, monthSec, allSec}`, `averages {avg7Sec, avg30Sec}`, `heatmap` (371 cells, level 0 to 4 against a p95 reference, `heatRef` `stats.ts:197-202`), `bars` (28 days), `road {rolledSec, masterSec, pct, rank, ready, nextRankEtaDays, masterEtaDays, masterHidden, whatIfs}`, `breakdown` (children of the chosen mastery) | `masteryId` scopes totals, heatmap and bars; the road follows it, else the mastery with most time. `whatIfs` hours per day are 1, 2, 3, 4, 6 (`stats.ts:21`). `masterEtaDays` is null for AI in the demo (hidden above 50 years, `constants.ts:80`) but `whatIfs` still gives 26.6 years at 1 h a day |
| Mosaic | `MosaicView` `views.ts:126-151` via `mosaicView` `core/views/mastery.ts:166-220` | one cell per whole hour (`ceil(total / 3600)`, last cell has `fraction`), `branch` index per cell (-1 baseline), `branches[] {id or null, title, color, index, hours}`, `baselineSec`, `creditedSec`, `overflowHours`; baseline first, then top-level branches in tree order (cells are grouped by branch, not chronological); capped at 10,000 | Only `credit === 'full'` plus baseline. Progress-only time is not a cell (section 3.10) |
| Results after practice | `ResultsView` `views.ts:222-257` via `resultsView(summary)` `core/views/benchmarks.ts:52-92`; `ChangeSummary` `shared/contract.ts:163-182`, built `core/store/derive.ts:111-164` | `addedSec`, `creditedSec`, `counted`, `path[]` (leaf to root; the last entry is the mastery root, `derive.ts:125-131`; before and after rolled seconds and percent), `day {before, after, targetSec, fractions, crossed}`, `chain {before, after, tokens, gained}`, `rank {before, after, up}`, `planLine` | Level before and after are derivable from `path.at(-1)`. There is no `LevelUp` domain event (`contract.ts:146-161` lists SessionCommitted, NodeCompleted, BenchmarkReached, RankUp, DailyTargetMet, PracticeDayCompleted, RestToken, AchievementUnlocked) |
| Timer and Steam | `TimerView` `contract.ts:202-214` (`kind`, `nodeId`, `mode`, `targetSec`, `elapsedSec`, ...); `SteamStatus` `shared/steam.ts:21-30` | bottom bar and Steam LED. `features/settings/header.tsx` and `model.ts` (`steamDotState`) already map status to ok, mock, down | `TimerBar.tsx` counts seconds locally and receives a view about every 15 s (`TimerBar.tsx:42-68`) |
| Constants | `shared/constants.ts` | `RULES` 14-21 (`restTokens {every 6, cap 3}`, `practiceDaySec` 900, `dayCapSec` 57,600), `MAX_CHILDREN` 100 (:64), `MAX_NODES_PER_MASTERY` 1000, `LIMITS` 113-116 (full: 20 masteries, depth 8; demo: 1 mastery, depth 3, 25 credited hours) | The Steam demo edition (`useEdition()`) caps credited hours at 25, which is Lv 5 |

### 2.3 Real values at the pinned instant versus the approved sample

Probe: `createDemoWorld({lang: 'en', now: Date.UTC(2026, 9, 5, 14, 20), scale: 'normal', tzOffsetMin: 0})` through the real builders.

| Item | Sample (BRIEF section 5, D spec) | Real demo world | Match |
| --- | --- | --- | --- |
| AI rolled / credited | 273.0 h / 234 h | 273.0333 h (273 h 2 min) / 234.4833 h | yes |
| AI rank, to next, ETA | Practitioner, 227 h, about 18 months | Practitioner, 226.97 h, fraction 0.0921, `nextRankEtaDays` 562 | yes |
| AI Master ETA | not shown | `masterEtaDays` null (hidden), `whatIfs` present | yes |
| Guitar | 206.8 h, 43.2 h to go, Apprentice | 206.75 h, 43.25 h, fraction 0.7117, ETA 90 days | yes (rounding) |
| Japanese | 12.5 h, archived | 12.5 h, archived | yes |
| All time | 492 h 17 min | `totals.allSec` 1,772,220 s = 492.2833 h | yes |
| Streak, best, tokens | 7, 24, 1 of 3 | 7, 24, 1 of 3 | yes |
| Today | 45 min of 30 | 2,700 s of 1,800 s, met | yes |
| Plan | 1 of 3 done, second 15 of 30 | `totals.met` 1 of 3, row 2 `fraction` 0.5 | yes |
| Achievements | 34 of 111; 5/12, 6/12, 12/65, 11/22 | identical | yes |
| Next item | Three Hundred Strong, 78 %, 66 h | HOURS_300 ratio 0.7816, value 844,140 s of 1,080,000 s (65.5 h left) | yes |
| Branch hours | Math 51.8, Programming 41.8, ML 58.6*, DL 47.3*, Data 39.9*, Research 33.6* | 51.75, 41.80, 43.33, 38.45, 44.48, 53.22 | no (4 of 6) |
| Branch levels and total | 7, 6, 7, 6, 6, 5 = 37 | 7, 6, 6, 6, 6, 7 = 38 | no |
| Branch percent to next level | 18.7, 44.6, 64.0, 86.9, 30.0, 78.2 | 18.3, 44.6, 56.4, 18.9, 65.3, 28.1 | no |
| Math children | 19.4, 9.0, 10.1, 13.3; Lv 4, 3, 3, 3 | 19.42, 8.98, 10.05, 13.30; Lv 4, 2, 3, 3 | Drills differs |
| Mosaic tiles | 273 revealed | 235 cells (credited 234.48 h), `baselineSec` 0 | no |
| Allocation | 6,000 h planned, 4,000 h unplanned | root `allocation` 360,000 min and 240,000 min | yes |
| Benchmarks | Next checkpoint 41.8 of 51.8 h by 4 Nov; Stretch goal 40.9 of 60.9 h by 3 Jan | same, pace 20 and 14 min a day; third one is titled "Missed deadline" (`core/demo/titles.ts:51`, zh 错过的期限), status `overdue` | titles differ, banned word |
| Earned dates | distinct (4/3/2025* ...) | all 34 unlocks share one `unlockedAt` (= now); 33 of 34 marked synced | no |

### 2.4 The demo world follows the wall clock

`createDevTransport` passes the real clock (`renderer/src/dev/devTransport.ts:22-31`) and `hostTzOffsetMin`; `createDemoWorld` itself accepts `now` and `tzOffsetMin` (`core/demo/index.ts:18-24`). The generator is seeded but day offsets and weekday odds (`core/demo/sessions.ts:7-16`, applied at `:96`) depend on today's weekday. Measured with the same code:

| now (14:20 UTC) | AI h | Guitar h | chain / best | branch hours (Math, Prog, ML, DL, Data, Research) |
| --- | --- | --- | --- | --- |
| Mon 2026-10-05 | 273.03 | 206.75 | 7 / 24 | 51.8, 41.8, 43.3, 38.5, 44.5, 53.2 |
| Tue 2026-10-06 | 272.88 | 195.10 | 28 / 28 | 49.2, 45.6, 40.6, 41.0, 46.5, 50.0 |
| Wed 2026-10-07 | 286.83 | 186.18 | 7 / 24 | 53.9, 42.7, 40.5, 48.9, 46.7, 54.2 |
| Sat 2026-10-10 | 280.75 | 193.47 | 7 / 27 | 57.5, 42.9, 42.4, 44.4, 45.9, 47.7 |

So any screenshot, store art or test that expects the sample numbers needs a pinned `now` (and tz) or a dev-only override; there is none today (`grep` finds no `IWBAM_NOW` or similar).

## 3. Pixel Quest numbers that are missing

Worked values use the real demo world at the pinned instant. "Exact" means computed from integer seconds.

### 3.1 Level and level span

- Definition: `level(sec) = max L >= 0 such that L * L * 3600 <= sec` (equals `floor(sqrt(hours))`). Level L covers hours `[L^2, (L+1)^2)`, so its span is `2L + 1` hours. Level 100 starts at exactly 10,000 h, level 101 at 10,201 h.
- Input: rolled seconds, as for rank. AI 273.0333 h is Lv 16; its credited 234.48 h would be Lv 15, so the sample's levels are rolled. Guitar 206.75 h is Lv 14, Japanese 12.5 h is Lv 3, all-time 492.28 h is Lv 22.
- Exactness: `Math.floor(Math.sqrt(sec / 3600))` is already correct for every integer second tested, at both sides of every boundary for L = 1 to 200. An integer guard (`while ((L + 1)^2 * 3600 <= sec) L++`) is cheap insurance and keeps the function obviously correct.
- Negative input clamps to 0 as in `rankFor` (`core/progress/ranks.ts:28-30`); `Math.max(0, NaN)` is NaN, so decide NaN explicitly (rank falls through to 0 only by accident of the comparison loop).
- Open decision: no cap in the formula. Master is the only band without a next rank (`RankView.gold`, `rankProgress` "keeps counting", `ranks.ts:37-47`); the HUD decides how to show level 100 and above.
- Copy impact: Level on rolled hours means prior experience raises Level, branch levels and the Mosaic's baseline cells. The current text says otherwise in `locales/en/log.json:40,66`, `locales/en/onboarding.json:32`, `locales/zh-CN/log.json:37,62`, `locales/zh-CN/onboarding.json:30` and `docs/dev/copy-deck.md:28` ("They raise your rank, nothing else" / 只会提高段位，不影响别的). Either change those six strings and the copy deck to "rank and level" (recommended: it keeps rank and level consistent, otherwise a player with 500 h of prior experience would be Journeyman at Lv 0), or define Level on practiced hours and accept that rank and level disagree.

### 3.2 Level progress (the XP bar)

Proposed fields for `levelProgress(sec)` (all exact): `level`, `spanHours` (2L + 1), `startSec`, `nextSec`, `intoSec`, `remainingSec`, `fraction`, `litPips` (`floor(intoSec / 3600)`), `sliver` (the fraction of the next pip), `xpInto` (`floor(intoSec / 60)`), `xpSpan` (`60 * spanHours`), `toGoHoursCeil`.

AI at the pinned instant: Lv 16, span 33 h, start 256 h, next 289 h, into 17.0333 h, fraction 0.5162, 17 lit pips plus a 3 % sliver, XP 1,022 of 1,980, 15.97 h to go (prints "16 H").

Discrepancies with the sample text and the rule to fix:

| Printed in sample | Exact | Rule |
| --- | --- | --- |
| "1,020 / 1,980 XP" | 1,022 / 1,980 | XP minutes are `floor(intoSec / 60)` |
| "51.5 %" (17 of 33) | 51.6 % | percent from exact seconds; lit pips use whole hours |
| "16 H TO LV 17", "227 H", "66 H" | 15.97 h, 226.97 h, 65.52 h | "to go" is `ceil` of hours; it never says "done" early |
| Guitar "18.2 h to LV 15" | 18.25 h exact, ceil 19 | the sample used the rounded 206.8 h |
| Math: Drills "9.0 H, LV 3" | 8.9833 h, floor gives Lv 2 | any hours label printed next to a level must be truncated, not rounded (8.9 H), or the label looks wrong |

`formatHours` (`shared/i18n/format.ts:42-45`) uses `maximumFractionDigits` only, so 273.0 prints "273 h"; fixed decimals ("273.0 h") need `formatNumber` with `minimumFractionDigits` (`format.ts:13-15` already takes options) or a small new helper, including a floor variant.

Scaling trap: the pip count is `2L + 1`. The sample's 392 px bar holds 33 pips at a 12 px pitch (Lv 16); Lv 33 (1,089 h, about a year at 3 h a day) already has 67 pips and Lv 100 has 201. A pip-per-hour bar needs a rule for higher levels (for example one pip is k hours when the span exceeds what fits, with k stated in the label), and the finer grain the user asked for lets more pips fit before grouping starts.

### 3.3 Practice level (all-time hours)

- Definition options: (a) sum of `rolledSec` of every live root (archived included, prior experience included); (b) `statsView.totals.allSec` (`core/views/log.ts:114`, `dayTotals` excludes baseline). Both give 492.2833 h in the demo because it has no baseline.
- Recommended (a): then practice level is at least the highest mastery level; with (b) a player with large prior experience would show Practice Lv below a mastery's Lv. Say "includes prior experience" in a tooltip. Property test: `practiceLevel >= max(masteryLevel)`.
- AI example: Lv 22, span 45 h, into 8.2833 h (18.4 %), 36.72 h to Lv 23 (529 h). Decoration rings `floor(level / 10)` = 2 (sample "2 gold rings").

### 3.4 Progress inside the current rank band, region, outfit, fog

Exists: `RankView.index` and `fraction` (AI 0.0921 = 23.03 of 250 h) and `remainingSec`. Missing:

- Band numbers: `startHours` and `nextHours` (`RANKS[i].minHours`, `RANKS[i + 1]?.minHours`), `intoSec`, `spanSec` (present in `RankProgress`, dropped by `rankView`). Do not add them to `RankView`: it is built in `masteryCard`, `masteryView` and `statsView` and asserted in `core/views/views.test.ts:163-166, 287`; compute the band in the new builder from `rankProgress`.
- Hero position on the road: `index + fraction` (AI 4.0921 of 11).
- Region table (12 entries, same indices as `RANKS`, bilingual names Campsite 营地 to Master's Tower 大师塔, landmark id): data, not in code. Put it next to `RANKS` (`shared/ranks.ts` pattern, inline `Bi` data).
- Outfit tier `floor(index / 3)` (cloth 0, leather and mail 1, plate 2, gold 3) and next outfit (none at 3). AI is tier 1; the next outfit starts at rank 6 (Adept, 1,000 h), 726.97 h away.
- Fog percent per region. The sample shows 25 % (regions 6 and 7), 50 % (8 and 9), 75 % (10 and 11) with the hero in region 4. A rule that reproduces it: `0` for `i <= index + 1`, else `min(75, 25 * ceil((i - index - 1) / 2))`. This is derived from the mock, not stated in the spec.
- True-scale strip: `MasteryView.pct` (0.0273).
- Hour labels under the regions are the `RANKS` thresholds (0, 10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000).

### 3.5 The seven ledges

Definition: the level squares strictly above the current position and below the next rank threshold, then the next rank itself; each ledge carries the hours added since the previous one. If a level square equals the rank threshold, merge them into one ledge that names both.

AI at the pinned instant: Lv 17 at 289 h (+15.97), Lv 18 at 324 (+35), Lv 19 at 361 (+37), Lv 20 at 400 (+39), Lv 21 at 441 (+41), Lv 22 at 484 (+43), Journeyman at 500 (+16); sum 226.97 h (the sample's 227 uses whole hours). Seven is AI's case only.

Coincidences: Lv 10 = 100 h (Apprentice), Lv 50 = 2,500 h (Specialist), Lv 100 = 10,000 h (Master). Ledge count from the start of each band 0 to 10: 4, 5, 3, 6, 8, 10, 19, 21, 17, 9, 6 (checked by script). The UI must handle up to 21 ledges (band 2,500 to 5,000), and none at Master.

### 3.6 Branch and node levels

Exists: `treeView(...).rows.filter(r => r.depth === 1)` gives `rolledSec`, `targetMin`, `pct` per top-level branch (this is also how `MasteryHeader.tsx:19-22` picks branches for the bonsai). Missing: level, progress to next level, hours to go, skill total, and per-node levels for outline rows ("AI LV 16, MATH LV 7, MATH: BASICS LV 4"): all follow from `levelProgress(row.rolledSec)`.

Real values (rolled hours): Math 51.75 Lv 7 (18.3 %, 12.25 h), Programming 41.8 Lv 6 (44.6 %, 7.2 h), Machine learning 43.33 Lv 6 (56.4 %, 5.67 h), Deep learning 38.45 Lv 6 (18.9 %, 10.55 h), Data 44.48 Lv 6 (65.3 %, 4.52 h), Research 53.22 Lv 7 (28.1 %, 10.78 h); skill total 38.

Edge cases:
- Time logged directly on the root belongs to no branch (`MosaicBranchView.id` null, `mastery.ts:181-185`); the skill total excludes it. Decide: ignore, or show an "unsorted" row.
- Archived branches are in `rows` with `archived: true`; decide hide or dim.
- Up to 100 children (`MAX_CHILDREN`) and 20 masteries (`LIMITS.full`) against six skill rows and three HUD slots; the sample's six biomes and glyphs need an index-modulo rule.
- Identity: node colour is a free string up to 32 characters (`shared/schema.ts:83`); the app writes hex values from `PAPER_PALETTE.goals` (`Wizard.tsx:234-241`, `NodePanel.tsx:166-176`). A biome or glyph per branch can be derived by `goals.indexOf(hex)`, falling back to `MosaicBranchView.index` modulo; imported data may carry any string. The Mosaic itself colours by branch index, not by node colour (`visuals/mosaic.ts:50`).
- Hours are rolled here (the sample's skill hours are rolled); the Mosaic uses credited hours (section 3.10).

### 3.7 Collection counts per ladder

Exists: `AchievementGroupView.earnedCount` and `rungs` for the three ladders (HOURS 5 of 12, TOTAL_HOURS 6 of 12, STREAK 12 of 65), `others` (22 entries; earned 11), `earnedCount` 34, `total` 111. Missing, all derivable without new data:
- The four sample sets as rows: HOURS, WATER (= `TOTAL_HOURS`), FLAME (= `STREAK`), DAYS+SPECIALS (= DAYS + PLAN + OTHER, definition order).
- The slot list in set order with `tier`, `glyph`, `earned`, `masked`, `progress.ratio`, `unlockedAt`, `inGameOnly`, for the 111-slot map (20 columns, each set on a new row: 1 + 1 + 4 + 2 = 8 rows). Build the layout from the data: `getDefinitions` returns 110 when Rest Tokens are disabled (`constants.ts:15`), and `total` is in the view.
- Tier counts per set; hidden slots show `???` (5 hidden: `SECRET_*`, `achievementData.ts:308-368`); 18 streak rungs above 1,000 days are in-game only (`achievements.ts:138`, 47 of 65 are on Steam, 93 of 111 overall). The "SENT TO STEAM" badge comes from `MedalEntry.sync` (`features/achievements/model.ts:46-52`).
- Tier model for frames: hours ladder T1 (1 h), T2 (10, 50), T3 (100 to 7,500), T4 (10,000); water ladder tier minus one, minimum 1 (`achievements.ts:116`); streak tiers from `STREAK_NAMED` and `STREAK_PATTERN_T2` (`achievementData.ts:84-110`; note the table is not monotone: streak 1000 is T4 but streak 2000 is T3); specials per entry in `OTHER_ACHIEVEMENTS`.

### 3.8 The next item to earn

Exists: `AchievementGroupView.next` per ladder and `nextAchievements` (section 2.2). There is no single "next item". The sample's chip "NEXT ITEM 66 H" is the HOURS ladder only, in hours: `ceil((1,080,000 - 844,140) / 3600)` = 66 (true 65.52 h). Candidates for a global rule:
- Nearest in hours among HOURS and TOTAL_HOURS: HOURS_300 (65.5 h) beats TOTAL_HOURS_500 (about 80.5 h left: 1,800,000 - 1,510,380 s). This reproduces the sample.
- Highest ratio among all non-hidden, not in-game-only entries: DAYS_365 (0.9616, 14 days) then STREAK_25 (0.96); unrelated to hours, so the chip's "H" would not fit.
- Per tab (already available as `group.next`).
The HOURS ladder is global (best single mastery, `peakMasterySec`), so this chip does not depend on which mastery is the hero. Label credited values as "credited" wherever they appear next to rolled ones (the Practice Lv line is rolled 492.28 h; the WATER ladder is credited 419.55 h).

### 3.9 Smaller derived numbers

| Number | Source | Note |
| --- | --- | --- |
| Day ring dots and bonus lap | `HomeView.day.sec`, `targetSec` | `bonus = max(0, sec - targetSec)` (AI: 15 min). Dots must scale with `dailyTargetMin` (1 to 1440) |
| Allocation blocks (40 x 250 h) | `treeView` row 0 `allocation` | 360,000 min allocated and 240,000 min unplanned for AI (24 solid plus 16 dithered blocks of 250 h); `overMin` above 0 means children's targets exceed the parent and needs its own marker |
| Time equivalents | `rolledSec` | 273.03 h = 11.38 days nonstop = 6.83 forty-hour weeks; arithmetic only |
| Session deltas on Results | `ResultsView.addedSec`, `path.at(-1)` before and after | 45 min = +0.75 pip; new level bar from `levelProgress(afterSec)` |
| Travel what-ifs | `StatsView.road.whatIfs` | 1, 2, 3, 4, 6 h a day; years = `etaDays / 365` |
| Pixel garden | `StatsView.heatmap` (371 cells, `sec`, `level`) | exists |
| "Recently found" and NEW tag | `AchievementEntryView.unlockedAt` | order is arbitrary in the demo (all equal). A NEW flag needs seen-state: `meta.mark` is set-once and may not start with `rankCelebrated:` (`core/store/settingsHandlers.ts:43-48`), so per-item marks such as `seen:ach:<key>` fit (key up to 100 characters); undecided |
| Date a rank or level was reached | none | `Benchmark.reachedAt` and `UnlockRecord.unlockedAt` exist; rank and level dates need a new pass over sessions (not in the request, only in TOOLKIT "Then versus now") |

### 3.10 Fog-of-war Mosaic: order and the credited-versus-rolled gap

Growing-square order (verified for 10,000 cells, all distinct, all inside 100 x 100): for cell index `i`, `L = floor(sqrt(i))`, `r = i - L*L`; position is `(L, r)` when `r <= L`, else `(2L - r, L)`. The first `L*L` cells are exactly an L by L square, so level is the side of the largest complete square. Example: 273 revealed tiles (index 0 to 272) are the 16 by 16 block plus 17 cells of layer 16 (x = 16, y = 0 to 16), the 273rd tile is at (16, 16), and 16 more cells complete 17 by 17. Cell `i` keeps `cells[i].branch`, so each branch is a contiguous run in layer order.

Gap: the sample caption is "explored 273 of 10,000 tiles" (rolled hours) but `mosaicView` has 235 cells for AI because progress-only sessions are not cells (manual entries logged more than 72 h after they ended or longer than 12 h, and imports: `creditFor` `core/time/credit.ts:13-27`, `RULES.credit` `constants.ts:16`; 38.55 h in the demo). For "tiles = level squares" the Mosaic needs a rolled variant (same builder with a `creditedOnly: false` option, reusing `branchOf`, `mastery.ts:152-160`), or the caption and the level-equals-side claim must be dropped. Recommended: add the rolled variant and caption it with the rolled hours.

### 3.11 Which mastery the HUD shows

Nothing defines "the hero mastery". Candidates already in the data: the route (`mastery/:id`, `app/routes.ts:9`), the mastery of `prefs.lastNodeId` (set when a node is picked in the timer, `TimerBar.tsx:133`), the running timer's node, or the first live root by `sortKey` (`HomeView.masteries` order). Archived masteries (Japanese) appear as dimmed slots; up to 20 masteries exist, the sample has three slots, so an overflow rule is needed.

## 4. Where new pure code belongs

| File | Contents | Imports | Notes |
| --- | --- | --- | --- |
| `src/core/progress/levels.ts` (+ `levels.test.ts`, export from `src/core/progress/index.ts:1-5`) | proposed: `levelOfSec`, `levelProgress`, `ledgesToNextRank`, `squareCell`, `practiceRings` | `@shared/ranks` only | Precedent: `core/progress/ranks.ts` holds the computation while the table lives in `@shared/ranks`. Pure arithmetic on integer seconds, no clock. Tests: boundaries at `L*L*3600 - 1`, `L*L*3600`, golden AI/Guitar/Japanese values, fast-check properties (monotone, `levelStart <= sec < levelNext`, `squareCell` is injective on 0 to 9999, practice level at least the maximum mastery level), run under `test:tz` |
| `src/shared/regions.ts` | proposed: `REGIONS` (12, bilingual `Bi` names, landmark ids), `outfitTier`, `fogPercent`, `heroPosition` | `Bi` from `shared/achievementData.ts:4` | Same shape as `RANKS` (`shared/ranks.ts:1-36`); inline bilingual data is the repo's pattern for rank, achievement and template text (PLAN section 9) |
| shared types for the quest views (new file, e.g. `src/shared/questViews.ts`) | `LevelProgress`, `Ledge`, `SkillView`, `HeroView`, `CollectionView`, `HudView` | types only | `views.ts` has about 157 counted lines of headroom, but it is a frozen contract; additive edits need a log in `docs/dev/contract-log/` either way. A new file keeps the frozen file untouched |
| `src/core/views/quest.ts` (+ test, export from `core/views/index.ts:2-9`) | proposed builders composing existing ones: hero (rank band, level, ledges, skills), practice, collection, HUD | `@shared/*`, `../progress/*`, `../tree/*`, existing builders | Call `rollup` once and reuse it for branch levels (`masteryView` does 2 rollups, `treeView` 1, `homeView` runs `masteryCard` per mastery, each with its own rollup, plus `achievementEntries`). Fixtures: `core/views/testkit.ts` (`aiWorld`, two branches only) and `core/progress/testkit.ts` (`world`, `logHours`); six branches need `createDemoWorld` |
| `src/shared/i18n/format.ts` | optional fixed-decimal and floor hours helpers | Intl only | `formatNumber` already accepts options (`format.ts:13-15`) |
| locale files `src/shared/locales/{en,zh-CN}/<ns>.json` | HUD, quest, region and outfit copy | | Auto-loaded by `app/i18n-glob.ts`; compared by `check:i18n`. Add the new namespaces to `BAN_NAMESPACES` and `STRICT_NAMESPACES` in `tests/i18n/copyLint.ts:9-17` or the new copy is not linted. The glossary (`docs/dev/copy-deck.md`, PLAN section 9) has no entry for level, XP, region, quest, outfit |

Performance: the HUD would be on every screen. `computeMetrics` is 32 ms median at 20k sessions and the other derived data 10.8 ms (`docs/dev/PERF.md`); `achievementEntries` calls it each time. Rules: non-live `useDerived`; one `achievementEntries` call feeding ITEMS, NEXT ITEM and the collection (not `homeView`, which also builds a card per mastery and the plan); remember each hook instance has its own memo (`hooks.ts:134`), so the HUD and the page recompute separately unless the result is shared through context.

## 5. Pictures

### 5.1 What exists

| Module | Export | Input to output | Used by | Also used by |
| --- | --- | --- | --- | --- |
| `visuals/sigil.ts:7-63` | `buildSigil(rank, p, size, title)` | rank 0 to 11 to SVG string (petals, rings, gems, gold at Master) | `RankSigil` (`Svgs.tsx:26-34`): `MasteryHeader.tsx:42`, `BeatViews.tsx:105,113` | `gen-assets` gallery |
| `visuals/medal.ts:40-104` | `buildMedal({tier, glyph, label?, locked?}, p, size, title)` | SVG, four metals, rays at T3 and T4, up to five stroke digits | `Medal`: `home/Sections.tsx:194`, `achievements/Medal.tsx:65`, `BeatViews.tsx:115` | `scripts/gen-assets.mjs:98-101` writes the 222 committed PNGs in `steam/art/achievements` |
| `visuals/flame.ts:16-40` | `buildFlame(days, p, size, title)`, `flameLevel` | SVG, 4 levels | `Flame`: `home/ChainBadge.tsx:44`, `BeatViews.tsx:109` | gallery |
| `visuals/bonsai.ts:46-207` | `layoutBonsai`, `buildBonsai`, `trunkFraction` | seeded L-system SVG (branch progress, blossoms, gold at 10,000 h) | `Bonsai`: `Sections.tsx:138`, `masteries/MasteryCard.tsx:25`, `MasteryHeader.tsx:29`, `BeatViews.tsx:94`, `onboarding/Planting.tsx:38` | `gen-assets`, `gen-store-art.mjs:10-25` (store capsules) |
| `visuals/mosaic.ts` and `HourMosaic.tsx` | `drawMosaic(ctx, data, p, geometry)`, `mosaicSize`, `mosaicTotals` | canvas through `Ctx2D` plus a visually hidden table | `mastery/MosaicTab.tsx:38` | `mosaic.test.ts` records calls |
| `visuals/treeLayout.ts`, `graphModel.ts`, `TreeGraph.tsx` | `layoutTree`, `buildModel`, `fitView`, `zoomAt`, `truncateTitle`, `TreeGraph` | SVG tree with progress rings, "+N" collapse, ARIA tree, pan and zoom | `mastery/GraphTab.tsx:33` | tests: `treeGraph.test.tsx:91` (`tree-focus`), `components.test.tsx:73` (`tree-ring`) |
| `visuals/digits.ts:27-46` | `digitsPath` | seven-segment stroke digits | medal | |
| `visuals/palette.ts`, `usePalette.ts` | `Palette`, `PAPER_PALETTE`, `INK_PALETTE`, `readPalette`, `usePalette` | 9 named colours plus 8 goal colours | every builder takes a `Palette` | `gen-*` scripts import `PAPER_PALETTE` |
| `visuals/svg.ts` | `num`, `esc`, `el`, `svgRoot`, `hash32`, `rng` | string helpers, FNV-1a, mulberry32 | all builders | |
| `ui/Ring.tsx:13-57`, `ui/ProgressBar.tsx:10-35` | SVG ring, div bar (`--jade`, rounded) | role `progressbar` or `img` plus label | Home, Results, Stats, Masteries | tests assert `ring-arc`, `progress-fill` (`ui/primitives.test.tsx:25-37`) |
| `feel/` | `Confetti` (canvas particles), `useReducedMotion(pref)` (`feel/useReducedMotion.ts`), seeded `createRng` | | celebrations | |

Other pictures in the UI: lucide icons (`Shell.tsx:19-28`, `home/Sections.tsx`, `TodayPlan.tsx`).

### 5.2 Reuse verdicts for the requested helpers

| Helper | Verdict | Details |
| --- | --- | --- |
| `palette.ts` | keep as is; do not extend for pixel art | Field names and `goals[8]` are paper-and-ink semantics and the whole SVG family plus the Steam scripts depend on them. A pixel renderer needs its own fixed palette type (the sample's 16 colours and the four tier ramps, spec sections 4 and 7.1), one per skin. Keep `goals` as the identity domain of branch colours (section 3.6). `usePalette` re-reads only on `data-theme` and the system scheme (`usePalette.ts:11-13`); a skin attribute must be added to its observer filter or pixel art will not repaint on a skin change |
| `svg.ts` `hash32`, `rng` | reuse as is | Seeded dither, stars, terrain, tile variants. Copy the bonsai's keyed seeding (`bonsai.ts:54`: `rng(seed ^ hash32(tag))`) so adding hours never reshuffles what is already drawn. The same mulberry32 exists three times (`svg.ts:45-54`, `feel/rng.ts:4-13`, `core/demo/rng.ts`); core cannot import the renderer copy. `el`, `svgRoot`, `num`, `esc` serve an SVG back-end |
| medal tiers | reuse the data, not the art | `Tier` 1 to 4 (`achievementData.ts:5`), `Glyph` (9 names, :6-7) and the per-entry `tier` and `glyph` in `AchievementEntryView` are the contract. `METALS` (`medal.ts:30-35`) is not exported and is paper colours. `GLYPH_PATHS` (`medal.ts:7-18`) are stroke fragments for a 24 by 24 box (`<circle>`, `M..` paths with strokes), not fill paths a `Path2D` can threshold; the sample rasterises game-icons paths instead (TOOLKIT section 2 item 14 maps each glyph to an icon). Tier shown by ramp plus frame shape plus one to four corner pips is new code keyed by `Tier` |
| `flameLevel` | reuse for campfire size | 1 (under 7 days), 2 (7 to 99), 3 (100 to 999), 4 (1,000 and more) (`flame.ts:6-8`). The sample's campfire palettes change at streak 7, 30, 100, which is a different table: decide one. The flame art (bezier SVG, `flame.ts:10-14`) is not pixel art |
| mosaic order | reuse the data, replace the position | Keep `MosaicView.cells` (branch per hour, baseline first), `mosaicTotals` (table alternative) and the `Ctx2D` interface (`mosaic.ts:5-8`, only `fillStyle` and `fillRect`, so tests can record calls and the jsdom stub suffices) with the colour-run batching of `drawMosaic` (`mosaic.ts:47-56`). Replace row-major placement (`mosaic.ts:55`) with `squareCell`. `HourMosaic.tsx:22-49` (canvas `role="img"` plus sr-only table) is the accessibility template. It scales with CSS `maxWidth: 100%; height: auto` (`HourMosaic.tsx:30`), which blurs pixel art; use `image-rendering: pixelated` and integer scales |
| graph layout | reuse layout, model and a11y; replace drawing | `layoutTree` (`treeLayout.ts:48-118`, d3 tidy tree; 0.36 ms for 500 nodes per PERF.md) gives node centres and depth; its `r` is a constant option, so room size `sqrt(hours)` needs per-node radii and spacing (`TreeNodeIn.creditedMin` is already rolled minutes, `GraphTab.tsx:27`); its links are cubic Beziers (`treeLayout.ts:106-110`), so corridors must be built from node centres. `buildModel` (`graphModel.ts:31-82`: collapse at `OPEN_DEPTH` 2, "+N" counts, keyboard order, parent and first-child maps), `fitView`, `zoomAt`, `truncateTitle` (CJK counted as width 2) are renderer-independent. `TreeGraph.tsx` (about 369 of 450 counted lines) mixes pan and zoom, keyboard, ARIA and node drawing (drawing at `:239-373`); split drawing out (a render prop or per-skin component) before adding code to it |

Not reusable for pixel art: `buildSigil`, `buildBonsai`, `buildFlame`, `buildMedal` art, `digitsPath` (the spec keeps all text as HTML over canvases). Keep them: they feed Steam art and the store capsules.

### 5.3 Swap points (where a screen draws a picture today)

| Screen | File and line | Today | Pixel Quest replacement in the sample |
| --- | --- | --- | --- |
| Home mastery cards | `home/Sections.tsx:138` | `Bonsai` 72 px | hero or class item |
| Home next achievements | `Sections.tsx:194` | locked `Medal` 44 px | item slot (silhouette plus bar) |
| Header chain | `home/ChainBadge.tsx:44` | `Flame` 28 or 56 px, Rest Token pips (`TokenPips`, :13-38, testid `rest-pip`) | campfire logs, tents |
| Masteries list | `masteries/MasteryCard.tsx:25` | `Bonsai` 72 px | |
| Mastery header | `mastery/MasteryHeader.tsx:29,42` | `Bonsai` 140 px with branch progress, `RankSigil` 28 px | character sheet |
| Graph tab | `mastery/GraphTab.tsx:33` | `TreeGraph` | dungeon map |
| Mosaic tab | `mastery/MosaicTab.tsx:38` | `HourMosaic` | fog-of-war map |
| Achievements | `achievements/Medal.tsx:65` | `Medal` 56 px | inventory slots |
| Celebrations T3 and T4 | `celebrations/BeatViews.tsx:94,105,109,113,115` | `Bonsai`, `RankSigil`, `Flame`, `Medal` at 120 to 160 px | hero with outfit and halo, campfire, framed item |
| Onboarding | `onboarding/Planting.tsx:38`, `Wizard.tsx:11,234-241` | `Bonsai` 160 px; colour swatches from `PAPER_PALETTE.goals` | |
| Node panel | `mastery/NodePanel.tsx:12,166-176` | colour swatches | swatches with shape glyphs |
| Rings and bars | `ui/Ring.tsx`, `ui/ProgressBar.tsx` (Home, Results `results/index.tsx:108,122`, Stats `Road.tsx:40`) | smooth ring and bar | pips, 10-block bars, dotted day ring; keep role, label and `aria-valuenow` |
| Navigation | `app/Shell.tsx:19-54` | lucide icons, `data-testid="nav-<route>"` | pixelated icons; PLAN test ids (`nav-<route>`, `timer-*`, `today-plan`, `plan-*`, ...) must survive |

### 5.4 What a pixel renderer has to respect

- Grain. In the sample every canvas is drawn in logical pixels: `setup(cv, w, h, cssScale)` sets `cv.width = w`, CSS size `w * cssScale`, `imageSmoothingEnabled = false`; `data-w` and `data-h` are CSS pixels divided by 4; 96 canvases in `home.html`. The icon pixelator (`iconMask`, `drawIcon`) rasterises a game-icons `path d` into an N by N alpha mask with `Path2D`, reads it back with `getImageData`, thresholds it (alpha 50 at N up to 10, 60 or a per-icon value at N up to 12, 64 at N up to 16, 96 above) and shades by neighbours. Hand-authored data: hero rows 16 by 24 plus `heroMap(outfit)`, log sprites, the 8 by 6 hand cursor and nine hand-placed icons (six at 12 by 12, three skill icons at 10 by 10; `HI[name + N]`, per `D-pixel-quest/notes.md`). Changing the unit from 4 to 2 CSS px therefore means: every layout number doubles (all positions are multiples of 4 today), procedural art refines by raising N (menu icons 12 to 24), and every hand-authored sprite must be redrawn at 2x or it halves on screen (hero 32 by 48). Pick one `GRAIN` constant (3 also works with the minimum window) and express all geometry in logical pixels.
- Two back-ends from one pure pixel grid (rows of palette indices): canvas for runtime and tests (only `fillRect`), and SVG `rect` runs with `shape-rendering="crispEdges"` for `resvg` (Steam art, store art) and for snapshot tests. The sample's `getImageData` pixelator cannot run in jsdom: `tests/setup-renderer.ts:42-56` stubs `getContext('2d')` with a Proxy whose methods all return `undefined`, so build masks in pure code (or vendor pre-rasterised grids) and keep canvas code to `fillRect`.
- Integer scaling versus UI scale: `html { font-size: calc(16px * var(--ui-scale)) }` (`styles/base.css:1-3`) and `--ui-scale` is 0.8 to 2.0 and non-integer (`app/appearance.ts:28`). Pixel canvases must snap to an integer scale of the logical size and re-rasterise; the spec says snap to 2, 3, 4, 6.
- Idle CPU: draw once, animate only with CSS `steps()`, stop when hidden and under Reduce Motion (`useReducedMotion`, `data-reduce-motion` in `tokens.css:87-105`). `PERF.md` measured 0.57 % idle CPU; a redraw loop would break that budget.
- Assets: CSP is `default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:` (`renderer/index.html:5-8`), so the sample's Google Fonts links cannot work. Bundled fonts are Inter, Noto Sans SC, JetBrains Mono (`main.tsx:1-3`, `package.json` devDependencies); Pixelify Sans, Jersey 10 and Press Start 2P are not on disk, Silkscreen exists only as `/tmp/iwbam-assets/fonts/Silkscreen.ttf`. JetBrains Mono (tabular numerals) is already bundled if the clearer numbers should not wait for a new font. Adding `@fontsource` packages edits the frozen `package.json` and lockfile; vendoring woff2 files avoids that but needs the OFL notice.
- Icons: all 44 game-icons named in the spec exist only under `/tmp/iwbam-assets/game-icons` (ephemeral, outside the repo). CC BY 3.0 needs a credit line; `features/about/credits.ts:3,12-29` lists only fonts, lucide and libraries and says no third-party art ships. Vendor the selected `path d` strings into the repo and extend `CREDITS`.
- Accessibility parity: every picture keeps its text alternative (sr-only table as in `HourMosaic.tsx:32-48` and `GraphTab.tsx:56-74`), focus via `:focus-visible` (`base.css:20-23`), and at most three flashes a second.

## 6. Seams for the later skins

- Tokens: components use `var(--paper)`, `bg-paper-raised`, `text-ink`, `border-line`, `--accent`, `--jade`, `--focus` and so on (`styles/tokens.css:3-39`, mapped to Tailwind in `styles/index.css:5-31`). A skin can be a block of the same token names under a selector such as `:root[data-skin='pixel']` plus extra tokens. Tailwind radius utilities read theme variables, so square corners are an override of those variables, not an edit of components (not verified in a build).
- The contrast gate `tests/a11y/tokens.contrast.test.ts:6-35` parses `tokens.css` for `:root`, `:root[data-theme='dark']` and the media-query block and checks `ink`, `ink-soft`, `accent`, `danger`, `focus`, `accent-ink`, `jade-ink`, `jade`, `line-strong` against `paper`, `paper-raised`, `paper-sunken`; it must be extended per skin and per theme.
- Appearance flows `DevicePrefs` to `appearanceFromPrefs` (`data/appearance.ts:6-17`) to `applyAppearance` (`app/appearance.ts:22-29`, writes `data-theme`, `data-reduce-motion`, `--ui-scale`). A skin or "readable text" pref attaches here. Places that enumerate every `DevicePrefs` key: `shared/types.ts:86-98`, `shared/schema.ts:196-212`, `main/persistence/files.ts:67-81`, `renderer/data/mirror.ts:15-27`, `renderer/dev/memoryTransport.ts:~30-40`, `scripts/seed-save.mjs`, `data/data.mirror.test.ts`, `shared/contract.test.ts`.
- `DevicePrefsSchema` is `z.strictObject` and `loadPrefs` falls back to default prefs when parsing fails (`main/persistence/prefs.ts:74-78`): a new required key would reset language, theme and scale on every existing install. New prefs must be optional with a default (or migrated). The `prefs.update` patch schema derives from the same shape (`schema.ts:212`, used at `:406`), so a new key also becomes patchable there.
- Pixel art that must change per skin needs the skin palette passed in (a hook like `usePalette` that also watches the skin attribute) and a re-render on change.
- Steam art stays on the SVG medal builders and `PAPER_PALETTE` unless it is regenerated in a pixel style; `gen-assets` cannot run canvas code.

## 7. Risks (ordered)

1. Honest numbers and copy. Level on rolled hours contradicts six "rank only" strings (section 3.1); the sample prints rounded values next to floored levels (3.2); two different "total hours" sit side by side (rolled 492.28 h, credited 419.55 h).
2. Sample versus real data. Branch numbers, the Mosaic count and the earned dates differ from the approved screens (2.3); the demo drifts with the clock (2.4); the demo benchmark "Missed deadline" and the description "A Rest Token can cover one missed day" (`shared/achievements.ts:65`) contain a banned word and are not scanned by copy lint; the inventory detail window shows achievement descriptions.
3. Mosaic caption versus data (credited 235 cells against 273 rolled hours, 3.10).
4. Smaller grain is an art task, not a scale factor: the hero and other hand sprites need 2x redraws; text clarity is a font and bundling decision (5.4).
5. Pixel pipeline testability: no `getImageData` in jsdom, resvg cannot run canvas code, and the 222 Steam PNGs depend on the existing SVG builders staying buildable.
6. Asset and licence logistics: icons only in `/tmp`, CC BY credit, pixel fonts not installed, `package.json` frozen.
7. Strict prefs schema (a new required pref resets existing `device.json`), `max-lines` pressure on `TreeGraph.tsx`, frozen shared contracts needing contract-log entries, glossary and copy-lint scope for new namespaces.
8. Scale limits: pip bar grows with level (3.2), 100 branches and 20 masteries against fixed rows and slots (3.6, 3.11), `dailyTargetMin` from 1 to 1440 against a 30-dot ring (3.9), zh text width and UI scale 80 to 200 % against integer pixel scales.
9. Performance: HUD on every screen over `computeMetrics` (32 ms at 20k sessions) and per-instance memos (section 4).
10. Missing state: which mastery is the hero (3.11) and the NEW flag for recent items (3.9).

## Appendix: how the probes were run

Throwaway files in `/tmp/iwbam-probe` (not part of the repo): a TypeScript entry that imports `@core/demo` and `@core/views`, and a small `.mjs` that calls `loadTs(entry)` from `scripts/lib/load-ts.mjs` and prints JSON. Formula checks (levels, ledges per band, growing-square order, boundary tests for L = 1 to 200) ran as plain node scripts with the same arithmetic proposed in section 3. Reproduce by loading `createDemoWorld({lang: 'en', now, scale: 'normal', tzOffsetMin: 0})`, building a `Ctx` with the same `now`, and calling `homeView`, `masteryView`, `treeView`, `mosaicView`, `achievementsView`, `statsView`, `benchmarksView`.
