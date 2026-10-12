# I Wanna Be A Master - Unified Implementation Plan

Chief architect's merged plan, 2026-10-04. Base: Plan A (scope, task graph), with Plan B's game-feel layer and Plan C's reliability checks grafted in. Revised after the technical and requirements reviews (section 16), amended with the user's four answers (14, 16) and finalized after an independent verification (16). Tasks (section 12) run on Sonnet 5.5 medium-effort agents and cite sections as "PLAN 5.4". Normative annexes: research-3 section 9 (test IDs, given/when/then text), research-2 section 3.6 (templates), research-4 section 4 (verified configs). [unverified] marks anything never exercised on a real Steam client, on Windows or in a signed macOS build.

## 0. Summary

**I Wanna Be A Master** is a Steam *Game* for Windows x64 and macOS (universal): an offline-first Electron 44 app. The player plants a *mastery*, a fixed 10,000-hour goal tree; splits it into sub-goals down to minute budgets; logs time with a crash-safe timer or manual entries; schedules plan blocks for the days ahead; sets hour benchmarks; and earns 93 Steam achievements at launch (111 in the game: dense ladders of single-mastery hours, total hours and streak days; the 18 longest streak rungs stay in-game until Valve lifts its cap of 100), 12 ranks, a growing bonsai and celebrations. Rules live in a pure TypeScript core tested headlessly against a mock Steam; Steam sits behind an adapter.

The five decisions that matter most:

1. **Electron 44.5.1 + steamworks.js 0.4.0 behind a `SteamAdapter`, mock by default.** The only stack verified end to end on this Mac; Tauri, Godot, Unity rejected (3.2).
2. **Main owns the document, a pure core owns the rules.** One `dispatch(Command)` IPC and patches to a renderer mirror: a renderer crash cannot lose hours.
3. **Honest, durable numbers.** Seconds stored, minutes planned. "Credited" time (timer, or entries at most 72 h old) feeds streaks and Steam; the rest moves progress only. Time-changing commands are fsynced before they are acknowledged; the unlock ledger is sticky.
4. **A gentle chain.** A practice day is 15 credited minutes (day starts 04:00); Rest Tokens (1 per 6 practice days, cap 3) bridge missed days; the best chain is kept forever, and a dense ladder of 65 streak achievements marks it.
5. **Game feel without an artist.** Procedural bonsai, sigils, medals and synthesized sound; rewards land on a Results screen, never mid-practice; our own toasts, as Steam's overlay cannot hook Electron on macOS.

Rules that depend on the user's answers or on Valve's limits (Rest Tokens, counted time, practice-day length, the Steam streak and achievement caps) are fields of one `RULES` object (5.9), so changing an answer is a one-line edit and the texts, stats and tests follow.

### 0.1 Conflicts between the source plans, resolved

- **Persistence:** C's write-ahead log is over-engineering for one user file: snapshot, plus fsync-before-reply for time-changing commands, verify-before-replace and a conservation guard (5.7).
- **Chain and timer:** fixed 15-minute practice day (A and B made it configurable); Rest Tokens 1 per 6, cap 3 (A, C chose 7 and 2); the zone-jump bridge that A dropped stays; timer floor 5 s (not 60 s) and a 3 h forgotten-timer prompt with a 10-minute grace.
- **Scope:** 93 Steam achievements at launch, 111 in the game (candidates 35 / 50 / 46 / 41; the user later asked for a dense streak ladder, total-hours rungs and plan blocks, kept under Valve's cap of 100), hours on the best single mastery and in total; B's Ink economy is cut; research-3's 72 h / 12 h credit windows beat research-2's 24 h / 8 h; "beaten" benchmarks use C's stricter rule (2.6); the Steam server-time check stays (the only defence against back-dated timer sessions).

## 1. Product vision, pillars, positioning, price

**Vision.** "Everyone says it takes 10,000 hours. Find out, one honest hour at a time." (ZH 都说一万小时成就大师。那就从第一小时开始。) Every credited minute grows a bonsai that is also the goal tree: trunk thickness is hours, branches are sub-goals, blossoms are benchmarks. **Pillars:** long game (one 10,000 h yardstick); your tree (eight levels, minute budgets, own benchmarks); honest (nothing rounded up, an Honest Page); gentle (Rest Tokens, no guilt copy, no default notifications); light and private (offline, no account, no telemetry).

**Steam.** Type **Game** (all 24 comparables are; Valve's non-game list excludes trackers); genres Casual, Indie, Simulation; tags Utilities, Time Management, Cozy, Relaxing, Idler, Casual, Singleplayer, Education, Minimalist (never Platformer); ticked features Achievements, Stats, Cloud only; Windows 10+ x64, macOS 13+; English and Simplified Chinese. Subtitle "10,000-Hour Mastery Tracker" (also separates us from the *I Wanna Be the Guy* fangames; trademark search before capsule art). **Price** $9.99 (15% launch discount; about 33-38 yuan), free updates, later cosmetic-only DLC, a free demo from v1.1.

## 2. Feature specification

### 2.1 Scope tiers

- **v1.0:** 2.2-2.8 (plan blocks included), 93 Steam achievements (111 in the game) with our own toasts and an offline unlock queue, Cloud, Results screen with four celebration tiers, bonsai, Mosaic, tree graph, JSON/CSV export and import, backups, EN + zh-CN.
- **v1.1:** free demo (Feb 2027 Next Fest registration closes 10 Jan), tray/mini timer/hotkey and opt-in reminders (both need a resident process), Pomodoro, idle detection, split, Trash list, Vacation, weekly review, streak-length benchmarks, drag-reparenting, zh-Hant/ja/ko, Rich Presence. **Never:** leaderboards, paid freezes or boosts, loot boxes, ads, forced accounts, telemetry.
- **Cut order if late:** T25 store art, bonsai (use sigil plus ring), Mosaic, graph tab, per-mastery chains, projection what-ifs, T2 banner and Digest, heatmap, plan repeats, extra templates, sound, Rest Tokens (last).

### 2.2 Masteries and the goal tree

- **Many masteries** (at most 20, archived included). A root has `targetMin = 600,000` (10,000 h), immutable; title 2-80 chars, colour, optional "why" (200 chars, stored as the root note). Created blank or from a template (2.7), optionally with prior-experience hours (a baseline session). **Limits:** depth 8 (root = 0), 100 live children, 1,000 live nodes per mastery, 20 benchmarks per node.
- **Targets** are integer minutes >= 1 at every depth (enter `90`, `1h30`, `1.5h`, `1000h`, `90分钟`; the field echoes the parsed value and its unit select defaults to hours under a parent of 10 h or more, so Math 1,000 h cannot silently become 1,000 minutes). Hard: child <= parent, and a parent cannot drop below its largest child. Soft: siblings may sum above the parent (warning badge); a shortfall is a hatched "Unplanned" segment, and "Fill unplanned" and "Distribute evenly" do the arithmetic. New-child default `min(6000, max(1, unplanned))`. "Plans to the minute" = minute budgets, e.g. AI > Math 1,000 h > Linear algebra 250 h > "Chapter 3" 90 min, plus plan blocks that say when (2.8).
- **Logging** works on any live, non-archived node, parents and root included; `rolled = own + children`; progress is uncapped; a node is "cleared" at 100% (optional manual `doneAt`); nothing locks. **Edits:** add, rename, retarget, reorder, move (same mastery), archive (hours still count, no new timers).
- **Delete never silently loses hours.** Default **Reassign**: the subtree's sessions move to the deleted node's parent, so no ancestor total changes. **Delete with hours** (cascade) needs the typed title and a `pre-destructive` backup. A mastery can only be cascade-deleted or archived. Every delete shows a 6 s Undo toast (tombstones, `restoreBatch`; Undo of a reassign-delete also moves the sessions back, see `flags.reassign` in 5.1).

### 2.3 Time capture

- **One global timer** in main: stopwatch, or countdown (15/25/45/60/90/custom; chimes at zero, keeps counting). The window title and Dock badge show elapsed time. Starting a timer while one runs saves the running segment and starts the new run in one step.
- **Segments:** pause, sleep and stop commit the segment as a Session, so each session is one contiguous interval. Timer segments under 5 s are dropped; manual entries need 60 s to 12 h.
- **Crash safety:** `timer.json` is written temp+fsync+rename on start, pause, resume and every 15 s; launch commits a running file at its last heartbeat (at most 15 s lost, `flags.recovered`, idempotent via `Session.id = segmentId`); never auto-resume.
- **Clocks:** monotonic deltas guard wall-clock edits (5.8). Suspend commits up to the suspend instant; a tick gap over 120 s pauses as `gap`; screen lock does not pause; `powerSaveBlocker` runs while timing. Closing with a running timer asks "Save and quit / Keep practicing"; `window-all-closed` always quits (Steam counts process time).
- **Forgotten timer:** after 3 h of one segment (setting 1-8 h) ask "Still practicing?" (dialog plus OS notification): Keep (asks hourly), Stop now, Stop at HH:MM. Unanswered 10 minutes, the segment is committed up to the prompt and the timer stops, with an "Add the missing time" notice. 12 h is a hard cap. No idle detection in 1.0.
- **Manual entries:** node, local start, duration; not in the future (+60 s); no overlap with timer or manual sessions; **prior experience** creates a `baseline` session (progress only). Time edits revalidate (credit survives only if the new interval lies inside the old one).

### 2.4 Days, streaks and Rest Tokens

- Each session stores `tzOffsetMin`, so travel never rewrites history; `dayStartHour` defaults to 4 (0-6, synced); sessions split exactly at day boundaries (5.3). Integer math only: no tz database, no `Temporal`.
- A **practice day** has at least 15 credited minutes across masteries (`RULES.practiceDaySec`), capped at 16 h per day (`dayCapSec`). The global chain drives the header and Steam; per-mastery chains show on the mastery page.
- **Rest Tokens** are derived: every 6th practice day of a chain earns one (cap 3; `RULES.restTokens`, and disabling it gives strict consecutive days); each fully missed day consumes one and keeps the chain without adding length; with none left it breaks. Practice days two dates apart but under 22 h apart in real time chain free (eastward travel). A manual entry for a missed day within the manual window (72 h) repairs it. The best chain is kept forever; no paid repair, no "streak lost" modal; after a break: "Welcome back. Your best (N days) is still yours."

### 2.5 Credit and integrity

- Each session has `credit`: **full** (chain, practice days, Steam) or **progress** (ranks, tree, benchmarks, charts). Timer = full; manual = full only if it ended at most `manualWindowH` (72) h before entry and lasts at most `manualMaxH` (12) h (`RULES.credit`); older manual, CSV import, baseline, overlapping, future-dated and clock-skewed = progress. Credited time is capped at 16 h per day (globally, or per mastery for the single-mastery hour metrics) at evaluation; with the defaults day one tops out at 48 h, below the first 100 h step.
- **Clock check:** while Steam is available, a system clock more than 5 minutes from `utils.getServerRealTime()` marks new sessions `clockSkew` (progress) and tells the player. Offline, a session starting over 5 minutes in the future earns nothing until real time catches up.
- The **unlock ledger** is grow-only: deleting sessions never removes an unlock (app or Steam); the UI shows "Earned on <date>" and, if the metric later fell, "history edited". Tamper-proofing is a non-goal.

### 2.6 Benchmarks

A benchmark is `{nodeId, label, thresholdMin in [1, node.targetMin], optional targetDate, creditedAtCreationSec}`: hours-based, 20 per node, with 100/200/300 h quick-add chips. After every mutation that can change totals, `reached = rolledSec >= thresholdMin*60`; the first crossing sets `reachedAt` and emits `BenchmarkReached` (several coalesce; merge and import only badge). `reachedAt` is a derived cache and **not sticky**: deleting hours clears it silently and a re-crossing notifies again. Status: reached, upcoming, overdue (worded "past target date"); pace = `ceil(remainingMin / daysLeft)` min/day. Steam's list is fixed per App ID, so a benchmark the player sets can never be its own achievement: benchmarks feed three generic ones, and the HOURS, TOTAL_HOURS and STREAK rungs are fixed ladders. One is *beaten* for Steam only if credited time reached it and it was set at least 1 h above the credited hours at creation; the editor shows "counts for Steam" with the reason.

### 2.7 Ranks, daily target, projection, templates

- **12 ranks** by rolled hours (prior experience included): 0 Newcomer 初出茅庐; 10 Explorer 初窥门径; 50 Learner 渐入佳境; 100 Apprentice 小有所成; 250 Practitioner 登堂入室; 500 Journeyman 驾轻就熟; 1,000 Adept 得心应手; 2,500 Specialist 融会贯通; 5,000 Expert 炉火纯青; 7,500 Virtuoso 登峰造极; 9,000 Luminary 出神入化; 10,000 Master 大师. Past 10,000 h the bonsai turns gold and keeps counting (flavor line 返璞归真). A rank-up ceremony fires only for a local, time-adding mutation that raises the rank above `marks['rankCelebrated:<id>']`; several ranks at once give one RankUp; deletions never replay; prior-experience (baseline) hours raise the mark silently.
- **Daily target** (default 30 min; 15/30/60/120/custom) drives the Home ring, never Steam. **Projection** (needs 7 practiced days in the last 30): 30-day average minutes per calendar day; next rank's ETA first, then Master (hidden above 50 years, when only the what-ifs show); what-ifs at 1/2/3/4/6 h/day; never red.
- **Templates:** Blank, AI, Software Engineering, Foreign Language, Musical Instrument, Drawing (research-2 3.6), each exactly 600,000 min, depth <= 3; AI uses the brief's Math 1,000 h and Computer Science 1,500 h, each with four sub-goals plus one depth-3 minute leaf (Linear algebra > Chapter 3 exercises, 90 min). Titles are copied in the active language; template nodes have `origin: 'template'` (immutable; only `origin: 'user'` nodes count for DIVIDE_CONQUER and ALL_ACCOUNTED) and `fromTemplate = true` until edited (a UI badge only).

### 2.8 Plan blocks (scheduled time)

Minute budgets (2.2) say how much a goal needs; a **plan block** says when to work on it: `{node, day, optional start time, planned minutes 1-720, note}` for one practice day (`dayStartHour` applies, 5.3). Blocks are wall-clock plans (no time zone is stored), may overlap (a warning, never an error) and can be checked off by hand (`doneAt`) for work done away from the app. Formal rules: 5.10.

- **Create** from the Plan page, a node ("Schedule this") or the Home strip: the node must be live and not archived, the day not before yesterday, at most 24 live blocks a day and 3,000 in all (the commands enforce this; a merge or a node Undo can leave a day above 24, and the UI lists every block). **Repeat:** chosen weekdays for 1-26 weeks become individual blocks sharing a `batchId` (at most 100 per call); each can be edited alone, and "Delete this and the following" ends a series while past blocks stay.
- **Progress** is the timer and manual time logged on the block's node and its descendants on the block's day (on screen the open timer segment counts too); one logged second counts for at most one block, and a hand check-off never takes time from an open block (5.10). A block is *met* at 100% of its planned time or when checked off. Its status reads Done, In progress, Planned or Not done (`planStatus`, 5.10): only an unmet block of an earlier day reads "Not done", and it offers "Move to today". Plan blocks never touch streaks, ranks or credit.
- **Surfaces:** the Home "Today's plan" strip, the Plan page (past 7 days, next 14), "Schedule this" in the node side panel, a plan line on the Results screen (8.1). **Achievements** (7.4): `PLAN_FIRST` and `PLAN_DAY_KEPT`.

## 3. Tech stack

### 3.1 Pins (exact; the whole set resolves with zero peer conflicts, verified by a dry-run lockfile on 2026-10-04)

- **Runtime and build:** electron 44.5.1 (Node 24.21.0, Chromium 152); electron-vite 5.0.0; vite 7.3.6; @vitejs/plugin-react 5.2.0; electron-builder 26.15.3; typescript 6.0.3; @types/node 24.19.1.
- **UI (devDependencies; Vite bundles them):** react, react-dom 19.3.0 (+ @types 19.3.0); tailwindcss, @tailwindcss/vite 4.3.3; zustand 5.0.15; zod 4.6.5; i18next 26.4.2; react-i18next 17.0.15; d3-hierarchy 3.1.2 (+ @types 3.1.7); lucide-react 1.52.0; @fontsource-variable/inter, /jetbrains-mono, /noto-sans-sc 5.3.0.
- **Steam (the only runtime dependency):** steamworks.js 0.4.0; fallback alias `npm:@pipelab/steamworks.js@0.12.2`; escape hatch, not installed: steamworks-ffi-node 0.11.3.
- **Test and quality:** vitest, @vitest/coverage-v8 5.0.3; jsdom 30.1.1; @testing-library/react 16.3.3, /dom 10.4.1, /jest-dom 7.0.1, /user-event 14.6.7; fast-check 4.10.2; axe-core 4.13.0; @playwright/test 1.63.0; eslint 10.12.0; @eslint/js 10.0.1; globals 17.13.0; typescript-eslint 8.71.0; eslint-plugin-react-hooks 7.1.1; prettier 3.9.9; @resvg/resvg-js 2.6.2.
- **Policy:** exact versions; `allowScripts` false for electron-winstaller, esbuild, fsevents; Node 24 in CI; `engines.node >= 22.12`. **Avoid:** TypeScript 7 (no compiler API), vite 8 with electron-vite 5, `--legacy-peer-deps`, react-router, recharts, date-fns, @xyflow/react, SQLite, electron-updater.

### 3.2 Why Electron; rejected alternatives

Research-4 built, ran, packaged and Steam-loaded this stack here (macOS arm64 and universal, a Windows x64 folder cross-built without wine). The product is text, trees, forms and charts with CJK input, where the web platform is strongest. **Tauri:** no Rust toolchain, two web engines, 0.1.x Steam plugins. **Godot + GodotSteam:** best overlay, but weaker forms, IME and accessibility, nothing headless agents can inspect, and the domain spec would be rewritten. **Unity:** heavy, weak text UI. **SQLite or an event log:** JSON snapshots merge across devices trivially. **EDGE toolchain** (electron-vite 6 beta, Vite 8, TS 7): rests on a beta.

## 4. Architecture

### 4.1 Processes and modules

- **core (`src/core`, `src/shared`):** pure TypeScript, no Node, DOM, Electron or React types (`tsconfig.core.json`: lib ES2023, `types: []`; ESLint bans `Date.now()`, argument-less `new Date()`, `Math.random()`, `electron`, `node:*` there). Time, ids and device arrive through `Ctx {now(); newId(); deviceId; stamp(); clockSkewed(); tzOffsetMin(at)}` (exact types in 5.9). Main uses it as the authority, the renderer for display.
- **main:** Repository (files, backups, cloud fold), Store, TimerService, SteamService, IPC, window/menu/security, logger. **preload:** `window.iwbam` via `contextBridge`. **renderer:** React 19, a zustand mirror, pure `@core/views` view models.

### 4.2 Data flow

The UI calls `dispatch(Command)`; main validates with zod; the Store (or TimerService for `timer.*`) runs pure functions returning `Result<DocPatch>` (upserts of nodes, sessions, benchmarks, plan blocks, unlocks, highWater, marks, settings; deletes are upserts with `deletedAt`). The Store applies it and runs the **pipeline** (benchmark detection, rank-up detection, metrics, achievement evaluation), which adds to the patch, emits `DomainEvent`s and builds a `ChangeSummary` for the Results screen. Time-changing commands (`session.*`, timer commits, node deletes, imports) are fsynced before the reply (6.2). Then `core:change {version, patch, events, summary?, prefs?}` is broadcast; the mirror upserts by id and a version gap triggers a snapshot refetch. The timer ticks only in main.

### 4.3 Directory layout

```
package.json  .npmrc  .nvmrc  eslint.config.mjs  electron.vite.config.mts  vitest.config.mts  playwright.config.ts  electron-builder.yml  tsconfig*.json
build/  steam/{app-ids.json,*.tmpl,art/{achievements,store}/}  scripts/{shot,run-tz,test-dir,check-scope,build-check,selftest,test-e2e,pack,clean,gen-assets,gen-store-art,steam-export,steam-smoke,seed-save,export-copy,check-*,pack-verify,lib/{aliases,build-iso,gates,electron-env,selftest-parse,load-ts},release/}
e2e/  tests/{fixtures/{saves,timelines},seed,tz,i18n}  docs/{planning,dev,release}   (git-ignored: out/ .out/ dist/ .coverage/ .shots/ .pw/ .cache/)
src/shared/    types constants result schema contract ipc steam views achievements achievementData stats ranks templates/ ids edition buildInfo testing  i18n/  locales/{en,zh-CN}/<ns>.json
src/core/      tree/ time/ timer/ sync/ progress/ plan/ store/ views/ celebration/ demo/    (pure)
src/main/      index.ts selftest.ts app/ ipc/ persistence/ timer/ steam/ platform/       src/preload/index.ts
src/renderer/  index.html  src/{main.tsx App.tsx app/ ui/ styles/ data/ audio/ feel/ visuals/ dev/
               features/{home,onboarding,masteries,mastery,timer,log,plan,achievements,celebrations,results,benchmarks,stats,settings,honest,about}/}
```

### 4.4 Typed IPC contract (`src/shared/contract.ts`, `ipc.ts`; exact types in 5.9)

`core:dispatch` takes a zod-validated `Command` and returns `Result<{applied, timer}>`. **Routing (T15a):** the Store executes `mastery.*`, `node.*`, `session.*`, `benchmark.*`, `plan.*`, `settings.update` and `meta.mark` (a manual entry carries `env.timer` from `TimerService.reservedInterval()` so it cannot overlap the running timer); the TimerService executes `timer.*` (guarded by `canStartTimer`; every committed segment goes through `store.commitTimerSegment`; `timer.start` while running commits the old segment and starts the new run in one reply); the SteamService executes `steam.retry`; the Repository executes `prefs.update` (device-local; the new prefs ride in `Snapshot.prefs` and `core:change.prefs`). Mastery rename, colour and why are `node.update` on the root; a mastery can only be cascade-deleted or archived. Internal commands (`unlock.markSynced`) exist only in main and are rejected over IPC. Other invoke channels: `core:snapshot`, `data:export`, `data:import {json|csv, merge|replace}`, `data:backups`, `data:restoreBackup`, `data:verify`, `system:openPath`, `system:openExternal` (https allowlist), `system:setZoom`. Events: `core:change`, `timer:view`, `steam:status`, `app:notice` (the notice kinds are in 5.9). The renderer derives views from the mirror (no per-screen queries).

### 4.5 Errors

Core returns `Result` with an `ErrorCode`: the error names of research-3 section 1 plus MASTERY_LIMIT, BENCHMARK_LIMIT, PLAN_LIMIT, PLAN_PAST, INVALID_INPUT, READONLY, STORAGE, EDITION_LIMIT, TIMER_STATE, CONFIRM_MISMATCH, IMPORT_INVALID, INTERNAL; each has `errors.<CODE>` text in en and zh-CN (tested). A storage failure shows a persistent "not saved" banner and retries every 5 s without dropping the timer; a validation failure after load or merge opens the app read-only with restore options; an error boundary offers Reload and Open logs.

### 4.6 Security

`contextIsolation`, `sandbox`, no `nodeIntegration`, `webSecurity` on. CSP `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'` (plus the Vite dev server when unpackaged). It is a `<meta http-equiv>` tag in `index.html` (a Vite plugin adds the dev origin); a test asserts it and Playwright asserts that `eval('1')` is blocked. `window.open` denied, navigation blocked, permissions denied, `openExternal` only for store.steampowered.com and steamcommunity.com; payloads zod-validated, `event.senderFrame` checked (null rejected), imports limited to 50 MB. Release builds apply Electron fuses (runAsNode, NODE_OPTIONS, inspect off; asar integrity on) unless the packaged selftest breaks; E2E runs unfused.

### 4.7 Build constants and environment flags

Vite `define` in all three targets (declared in `src/shared/buildInfo.ts`): `__EDITION__` (`full`|`demo`, env `IWBAM_EDITION`), `__STEAM_APP_ID__` (from `steam/app-ids.json` by edition; `IWBAM_STEAM_APP_ID` overrides in dev; 480 unless `IWBAM_RELEASE=1`), `__RELEASE__`, `__APP_VERSION__`. Runtime env: `IWBAM_STEAM=mock|real|auto` (auto when packaged, mock otherwise), `IWBAM_USER_DATA` (sets `userData` and `sessionData`; tests refuse the real directory), `IWBAM_START_HASH` (initial route, for example `#/mastery/demo-m1?demo=1`), `IWBAM_SELFTEST=1`; unpackaged only: `IWBAM_TIME_SCALE`, `IWBAM_DEMO=1` (temp profile from `createDemoWorld`). Hash routes are `#/<route>[?query]`; in non-release builds `demo=1` (with optional `lang=en|zh-CN` and `theme=light|dark`) makes the renderer use the in-memory transport and the demo world (ids `demo-m1..m3`) even when the preload exists. Tooling only: `IWBAM_TASK` names private output directories.

## 5. Domain model

### 5.1 Types (zod schemas in `src/shared/schema.ts` are the source of truth)

```ts
type Id = string; type EpochMs = number; type DayKey = string;      // DayKey 'YYYY-MM-DD': derived for sessions; Benchmark.targetDate and PlanBlock.day store a user-chosen one
interface Syncable { id: Id; createdAt: EpochMs; updatedAt: EpochMs; updatedBy: Id /*deviceId*/; deletedAt: EpochMs | null }
interface GoalNode extends Syncable { masteryId: Id; parentId: Id | null; title: string; note: string; targetMin: number; sortKey: number;
  color: string | null; archivedAt: EpochMs | null; doneAt: EpochMs | null; fromTemplate: boolean /* UI badge, cleared on edit */;
  origin: 'template' | 'user' /* immutable; drives DIVIDE_CONQUER and ALL_ACCOUNTED */ }
interface Session extends Syncable { nodeId: Id; startedAt: EpochMs /*whole s*/; durationSec: number; tzOffsetMin: number;
  source: 'timer' | 'manual' | 'baseline' | 'import'; credit: 'full' | 'progress'; note: string; runId: Id | null;
  flags: { recovered?: true; autoCapped?: true; overlap?: true; clockSkew?: true; edited?: true;
    reassign?: { from: Id; batch: EpochMs } /* reassign-delete marker, used by Undo */ } }          // timer: id = segmentId
interface Benchmark extends Syncable { nodeId: Id; label: string; thresholdMin: number; targetDate: DayKey | null;
  creditedAtCreationSec: number; reachedAt: EpochMs | null }
interface PlanBlock extends Syncable { nodeId: Id; day: DayKey /* local practice day, dayStartHour applies */; startMin: number | null /* minutes after local midnight 0..1439, null = any time */;
  plannedMin: number /* integer 1..720 */; note: string; doneAt: EpochMs | null /* manual check-off */; batchId: Id | null /* repeated blocks share it */ }
interface UnlockRecord { key: string; unlockedAt: EpochMs; metric: string; value: number; steamSyncedAt: EpochMs | null; origin: 'local' | 'steam' }
interface Settings { dayStartHour: 0|1|2|3|4|5|6; dailyTargetMin: number; promptAfterHours: number; updatedAt: EpochMs; updatedBy: Id }
interface DevicePrefs { deviceId: Id; deviceName: string; language: 'auto'|'en'|'zh-CN'; theme: 'system'|'light'|'dark'; uiScale: number;
  reduceMotion: 'system'|'on'|'off'; sound: boolean; volume: number; quiet: boolean; resultsMode: 'events'|'always'|'never'; lastNodeId: Id | null }      // device.json, never synced
interface SaveData { deviceId: Id; writeSeq: number; savedAt: EpochMs; clock: EpochMs; nodes: GoalNode[]; sessions: Session[]; benchmarks: Benchmark[]; planBlocks: PlanBlock[];
  unlocks: UnlockRecord[]; highWater: Partial<Record<StatName, number>>; marks: Record<string, number>; settings: Settings;
  devices: Record<Id, { name: string; lastSeenAt: EpochMs }> }
interface SaveFile { format: 'iwbam-save'; schemaVersion: 1; checksum: string /*sha256 of stableStringify(data)*/; data: SaveData }
```

`ActiveTimer` (`timer.json`, device-local) is research-3 section 1 plus `mode: 'stopwatch'|'countdown'` and `targetSec`. Sessions store integer seconds, targets integer minutes; thresholds compare `rolledSec >= targetMin*60` and never round up. `marks` is grow-only (merge = max): `rankCelebrated:<masteryId>`, `seen:honest`, `firstRunDone`. **Bounds** (zod): a non-baseline `durationSec` is 1 to 43,200, a baseline up to 36,000,000, `startedAt` lies between 2000-01-01 and 2100-01-01, strings are capped (title and label 80, note 2,000, a root why 200, a plan note 200); a plan block's `day` is a real date from 2000-01-01 to 2100-12-31, `startMin` an integer 0-1439 or null, `plannedMin` an integer 1-720 and `batchId` an id or null; a file or import holding an out-of-range record is rejected whole (a foreign save is skipped with a warning), and `splitByDay` is never called for baseline sessions. The mastery's why is the root node's `note`. Every number named in 2.x-7.x is a named constant in `constants.ts`, and the ones that the user's answers change live in `RULES` (5.9) (for example `PRACTICE_DAY_SEC` 900, `REST_TOKEN_EVERY` 6, `REST_TOKEN_CAP` 3, `MIN_TIMER_SEGMENT_SEC` 5, `HEARTBEAT_SEC` 15, `SAVE_DEBOUNCE_MS` 300, `UNDO_MS` 6000, `PLAN_MAX_MIN` 720, `PLAN_MAX_PER_DAY` 24, `PLAN_MAX_LIVE` 3000, `PLAN_MAX_REPEAT` 100), with `LIMITS[edition]` (demo: 1 mastery, depth 3, 25 credited hours).

### 5.2 Rollup and allocation

One O(S+N) pass: `own(n)` is the sum of `durationSec` of live sessions on n; nodes by depth descending add `rolled(child)` into the parent. `allocation(n) = {allocated: sum of live children's targetMin (archived included), unplanned: max(0, target - allocated), over: max(0, allocated - target)}`. `createNode`/`updateNode` reject `CHILD_EXCEEDS_PARENT` and `TARGET_BELOW_CHILD`; over-allocation only warns. Siblings order by `sortKey` (midpoint insertion). `validateTree`: one root per mastery, acyclic, live node implies live parent, live session and live plan block imply a live node, root target 600,000. Credited variants sum only `credit === 'full'`.

### 5.3 Day bucketing and credit

`dayKey`, `nextBoundary` and `splitByDay` are copied verbatim from research-3 section 4. `creditedDays(state, {dsh, nowMs, masteryId?})` takes live `credit === 'full'` sessions with `startedAt <= nowMs + 5 min`, splits them by day, caps each day at 57,600 s (globally, or per mastery for mastery metrics) and returns `Map<DayKey, {sec, firstStart, lastEnd}>`.

### 5.4 Streak with Rest Tokens

```ts
function computeStreak(days: ReadonlyMap<DayKey, DayInfo>, today: DayKey): StreakResult {
  const practiced = (n: number) => (days.get(keyOf(n))?.sec ?? 0) >= PRACTICE_DAY_SEC;                // 900
  const nums = [...days].filter(([, d]) => d.sec >= PRACTICE_DAY_SEC).map(([k]) => dayNum(k));
  if (!nums.length) return EMPTY;
  const t = dayNum(today), zoneJump = (n: number) => practiced(n - 1) && practiced(n + 1) &&
    days.get(keyOf(n + 1))!.firstStart - days.get(keyOf(n - 1))!.lastEnd < 22 * H;
  let len = 0, tokens = 0, best = 0, used = 0, practicedDays = 0;
  for (let n = Math.min(...nums); n <= t; n++) {
    if (practiced(n)) { len++; practicedDays++; best = Math.max(best, len);
      if (len % REST_TOKEN_EVERY === 0) tokens = Math.min(REST_TOKEN_CAP, tokens + 1); }              // 6 and 3
    else if (n === t) { /* today is still open */ }
    else if (zoneJump(n)) { /* date skipped by eastward travel: free bridge */ }
    else if (tokens > 0) { tokens--; used++; }                                                          // a token bridges one missed day
    else len = 0;                                                                                       // chain broken (tokens already 0)
  }
  return { current: len, best, tokens, tokensUsed: used, practicedDays, atRisk: len > 0 && !practiced(t) };
}
```

Pure, so a backfill within the 72 h window re-derives a longer chain. Constants come from the `rules` argument (default `RULES`); with Rest Tokens disabled the cap is 0, so tokens are never earned.

### 5.5 Metrics and achievement evaluation

Metrics are pure functions of credited data and, for the last two, of the plan blocks (`Sec` metrics in seconds; 20 names): `peakMasterySec` (best mastery, per-mastery day cap; HOURS_*), `totalCreditedSec` (sum of the globally capped day totals; TOTAL_HOURS_*), `bestStreakDays`, `practiceDays`, `masteriesCreated` (roots ever created, tombstones included), `userSubGoals` (live non-root nodes with `origin = 'user'`), `minuteNodesCleared` (non-root, 5 <= targetMin <= 59, credited rolled >= target), `clearedNodes` (non-root, targetMin >= 600, credited rolled >= target), `fullyAllocatedMasteries` (root has no over-allocation and no unplanned minutes, and 4+ live children of 6,000+ min of which 4+ have `origin = 'user'`), `benchmarksCreated` (tombstones included), `benchmarksBeaten` (2.6), `bestDaySec`, `longestTimerSegmentSec`, `restTokensUsed`, `honestPageOpened` (`marks['seen:honest']`), `roosterSessions` (credited 30+ minute session starting 05:00-06:59 local), `comebacks` (consecutive practiced days 31+ days apart), `pivots` (an archived mastery with 36,000+ credited seconds and a mastery created after its `archivedAt`), `planBlocksCreated` (plan blocks ever created, tombstones included), `planDaysKept` (days for which `planDayKept` holds, 5.10).

`evaluate(ledger, metrics, now)` returns a new `UnlockRecord {key, unlockedAt: now, metric, value, steamSyncedAt: null, origin: 'local'}` for every definition of `getDefinitions(RULES)` (in-game-only ones included, 7.4) not in the ledger whose `metrics[d.metric] >= d.threshold`; `nextHighWater` is the per-stat max of the old value and `steamStatsFrom(metrics)`. Both are idempotent and run after every mutation, at launch, after a merge and when Steam becomes ready; thresholds crossed together all unlock. `reconcileDerived()` at startup heals a crash between a session commit and its unlock. Steam-facing rules use fixed constants plus `dayStartHour`, never other user settings.

### 5.6 Benchmark, rank and completion detection

The Store probes `rolledSec` per node before and after each mutation. `RankUp` fires only for a local, time-adding mutation whose rank exceeds `marks['rankCelebrated:<id>']`, then the mark rises; `NodeCompleted` fires on a local crossing of 100%; merge and import raise state quietly, and so do baseline hours (`session.addBaseline`, `mastery.create baselineMin`): they set the rank mark without a ceremony.

### 5.7 Merge, repair, conservation guard

Research-3 section 7 `mergeSaves` and `repair` apply, folded through one idempotent `applyEntity` reducer: nodes, sessions, benchmarks and plan blocks keep the larger `(updatedAt, updatedBy)` (a later edit resurrects a tombstone); unlocks union by key (min `unlockedAt`, min non-null `steamSyncedAt`); `highWater` and `marks` take the per-key max; settings last-writer-wins; `devices` union; `clock` max; `stamp() = max(wallNow, clock + 1)`. Repair moves orphans (sessions, benchmarks and plan blocks on a tombstoned node) to the nearest live ancestor (resurrecting the root if none) and cuts cycles, with stamp `clock + 1` and `updatedBy = 'repair'`. `assertNoLoss(inputs, output)` checks two things. **Id survival:** every node, session, benchmark and plan block live in at least one input and tombstoned in none is live in the output. **Value fidelity:** for each id in the output, `durationSec`, `nodeId` and `startedAt` (for a plan block `nodeId`, `day`, `startMin` and `plannedMin`) equal those of the input version with the largest `(updatedAt, updatedBy)` (fields moved by `repair` are exempt), so a legitimate last-writer shrink or edit passes; there is no aggregate-seconds clause. A failing guard aborts the write, keeps the previous file and opens read-only. It wraps the foreign-file fold, merge-import and migrations (one input, exact equality); replace-import and restore-backup legitimately reduce data, so they rely on the typed confirmation and the `pre-destructive` backup instead.

### 5.8 Timer state machine

Pure `step(state, event, clock, cfg) -> {state, effects}` over idle / running / paused (events start, pause, resume, stop, tick, suspend, powerResume, answerPrompt, recover; effects `CommitSegment`, `PersistTimerFile`, `Prompt`, `Notify`). A commit uses `durationSec = floor(elapsedMs/1000)` and is dropped under 5 s. The tick guard is research-3 section 3 `applyTick` verbatim (wall and monotonic deltas agreeing within 2 s use the wall delta; an edited wall clock trusts the monotonic delta, clamped to 120 s; both advancing over 120 s pauses as `gap`). `recoverFromFile` commits a running file at its last heartbeat exactly once.

### 5.9 Contract skeleton (binding)

T01a transcribes this into `src/shared` verbatim and adds schemas; the orchestrator reviews the result before wave 2. Later edits are additive, made only by the owners named in 12, and logged in `docs/dev/contract-log/`. Units: sessions in seconds, targets in minutes, instants in epoch ms.

```ts
// Rules that depend on the user's answers (14) or on Valve's limits: change these literals only; texts, tests, stats and the Honest Page follow
interface Rules { restTokens: { enabled: boolean; every: number; cap: number };
  credit: { manualWindowH: number | null; manualMaxH: number }; practiceDaySec: number; dayCapSec: number;
  steamStreakMaxDays: number; steamAchievementCap: number }
export const RULES: Rules = {
  restTokens: { enabled: true, every: 6, cap: 3 },   // enabled:false = strict consecutive days; REST_WELL dropped (110 definitions, 92 on Steam)
  credit: { manualWindowH: 72, manualMaxH: 12 },     // manual entries ended <= 72 h ago count; 0 = timer only; null = all manual
  practiceDaySec: 900, dayCapSec: 57_600,            // import, baseline, overlap, future, clock-skewed: never counted
  steamStreakMaxDays: 1000,                          // STREAK rungs above this are in-game only (7.8); 10000 once Valve lifts its cap
  steamAchievementCap: 100 }                         // Valve's limit for a new app: `steam:export` and a T01b test refuse more `onSteam` definitions (7.8)

type StatName = 'STAT_PEAK_MASTERY_MIN' | 'STAT_TOTAL_MIN' | 'STAT_BEST_STREAK_DAYS' | 'STAT_PRACTICE_DAYS' | 'STAT_BENCH_HIT'
type Metrics = Record<MetricName, number>              // MetricName: the 20 names of 5.5, in types.ts
type Result<T> = { ok: true; value: T } | { ok: false; code: ErrorCode; detail?: Record<string, string | number> }
interface Ctx { now(): EpochMs; newId(): Id; deviceId: Id; stamp(): EpochMs; clockSkewed(): boolean; tzOffsetMin(at: EpochMs): number }   // minutes east of UTC at that instant
interface DocState { deviceId: Id; clock: EpochMs; nodes: Map<Id, GoalNode>; sessions: Map<Id, Session>; benchmarks: Map<Id, Benchmark>; planBlocks: Map<Id, PlanBlock>; unlocks: Map<string, UnlockRecord>;
  highWater: Partial<Record<StatName, number>>; marks: Record<string, number>; settings: Settings; devices: SaveData['devices'] }
interface DocPatch { nodes?: GoalNode[]; sessions?: Session[]; benchmarks?: Benchmark[]; planBlocks?: PlanBlock[]; unlocks?: UnlockRecord[]; highWater?: Partial<Record<StatName, number>>;
  marks?: Record<string, number>; settings?: Settings; devices?: SaveData['devices'] }   // whole-entity upserts; a delete is an upsert with deletedAt

type StoreCommand =
  | { t: 'mastery.create'; title: string; color?: string; templateId?: string; lang: 'en' | 'zh-CN'; baselineMin?: number; why?: string }
  | { t: 'node.create'; parentId: Id; title: string; targetMin?: number; note?: string; color?: string | null; afterId?: Id | null }
  | { t: 'node.update'; id: Id; title?: string; note?: string; targetMin?: number; color?: string | null }   // root: rename, colour, why (= note); never targetMin
  | { t: 'node.move'; id: Id; parentId: Id; afterId?: Id | null } | { t: 'node.reorder'; id: Id; afterId: Id | null }
  | { t: 'node.archive'; id: Id; archived: boolean } | { t: 'node.setDone'; id: Id; done: boolean }
  | { t: 'node.delete'; id: Id; mode: 'reassign' | 'cascade'; confirmTitle?: string } | { t: 'node.restore'; batch: EpochMs }   // batch = the shared deletedAt
  | { t: 'session.addManual'; nodeId: Id; startedAt: EpochMs; durationSec: number; note?: string }
  | { t: 'session.addBaseline'; nodeId: Id; durationSec: number; note?: string }
  | { t: 'session.update'; id: Id; nodeId?: Id; startedAt?: EpochMs; durationSec?: number; note?: string }
  | { t: 'session.delete'; id: Id } | { t: 'session.restore'; id: Id }
  | { t: 'benchmark.create'; nodeId: Id; label: string; thresholdMin: number; targetDate?: DayKey | null }
  | { t: 'benchmark.update'; id: Id; label?: string; thresholdMin?: number; targetDate?: DayKey | null }
  | { t: 'benchmark.delete'; id: Id } | { t: 'benchmark.restore'; id: Id }
  | { t: 'plan.create'; nodeId: Id; day: DayKey; startMin?: number | null; plannedMin: number; note?: string }
  | { t: 'plan.update'; id: Id; nodeId?: Id; day?: DayKey; startMin?: number | null; plannedMin?: number; note?: string; done?: boolean }   // done: true sets doneAt = now, false clears it
  | { t: 'plan.delete'; id: Id } | { t: 'plan.restore'; ids: Id[] }                                                                         // 1-100 tombstoned ids
  | { t: 'plan.createRepeated'; nodeId: Id; fromDay: DayKey; weekdays: (1 | 2 | 3 | 4 | 5 | 6 | 7)[]; weeks: number; startMin?: number | null; plannedMin: number; note?: string }   // ISO weekdays (Monday = 1), weeks 1-26, 1-100 blocks
  | { t: 'plan.deleteBatch'; batchId: Id; fromDay?: DayKey }                                                                                 // live blocks of the batch on or after fromDay (default today)
  | { t: 'settings.update'; dayStartHour?: 0 | 1 | 2 | 3 | 4 | 5 | 6; dailyTargetMin?: number; promptAfterHours?: number } | { t: 'meta.mark'; key: string }
type TimerCommand = { t: 'timer.start'; nodeId: Id; mode: 'stopwatch' | 'countdown'; targetSec?: number } | { t: 'timer.pause' } | { t: 'timer.resume' } | { t: 'timer.stop' }
  | { t: 'timer.answerPrompt'; action: 'keep' | 'stop' | 'stopAt'; at?: EpochMs }
type Command = StoreCommand | TimerCommand | { t: 'prefs.update'; patch: Partial<DevicePrefs> } | { t: 'steam.retry' }   // { t: 'unlock.markSynced'; key; at } is internal to main

type DomainEvent = { t: 'SessionCommitted'; sessionId: Id; nodeId: Id; masteryId: Id; sec: number; credited: boolean } | { t: 'NodeCompleted'; nodeId: Id }
  | { t: 'BenchmarkReached'; benchmarkIds: Id[] } | { t: 'RankUp'; masteryId: Id; from: number; to: number } | { t: 'DailyTargetMet'; day: DayKey }
  | { t: 'PracticeDayCompleted'; day: DayKey; chain: number } | { t: 'RestToken'; kind: 'earned' | 'used'; tokens: number } | { t: 'AchievementUnlocked'; key: string }
interface ChangeSummary { sessionId: Id | null; nodeId: Id; masteryId: Id; addedSec: number; creditedSec: number;
  path: { nodeId: Id; title: string; beforeSec: number; afterSec: number; targetMin: number }[];   // the node up to the root, rolled seconds
  day: { beforeSec: number; afterSec: number; targetMin: number }; chain: { before: number; after: number; tokens: number }; rank: { before: number; after: number };
  plan: { day: DayKey; blocks: number; metBefore: number; metAfter: number; plannedSec: number; doneBeforeSec: number; doneAfterSec: number } | null }   // the session's practice day; null without live blocks
interface Applied { patch: DocPatch; events: DomainEvent[]; summary?: ChangeSummary; durable: boolean; undo?: StoreCommand }   // durable: fsync before the reply
type DispatchReply = Result<{ applied: Applied | null; timer: TimerView | null }>
interface CommittedSegment { segmentId: Id; runId: Id; nodeId: Id; startedAt: EpochMs; durationSec: number; tzOffsetMin: number; flags: { recovered?: true; autoCapped?: true; gap?: true } }
type TimerView = { kind: 'idle' } | { kind: 'running' | 'paused'; runId: Id; nodeId: Id; mode: 'stopwatch' | 'countdown'; targetSec: number | null;
  elapsedSec: number; startedAt: EpochMs; pausedReason?: 'user' | 'sleep' | 'gap'; promptDue: boolean }   // running: startedAt and elapsedSec are the open segment's, what the next commit writes (5.8, 5.10)
interface Snapshot { version: number; doc: SaveData; prefs: DevicePrefs; timer: TimerView; steam: SteamStatus; notices: AppNotice[]; readonly: boolean; edition: 'full' | 'demo' }
interface AppNotice { id: string; at: EpochMs; params: Record<string, string | number>;
  kind: 'recovered' | 'slept' | 'missingTime' | 'imported' | 'restored' | 'readonly' | 'storage' | 'clockSkew' | 'cloudDisabled' }
interface SteamStatus { kind: 'real' | 'mock' | 'offline'; available: boolean; reason: string | null; appId: number; pendingUnlocks: number;
  lastSyncAt: EpochMs | null; language: string | null; cloud: { account: boolean; app: boolean } | null }
interface LedgerPort { pending(): UnlockRecord[] /* steamSyncedAt null and onSteam */; markSynced(key: string, at: EpochMs): void; addFromSteam(key: string, at: EpochMs): void; highWater(): Partial<Record<StatName, number>> }
interface TimerGuard { canStart(nodeId: Id): Result<void> }        // NODE_DELETED or NODE_ARCHIVED; implemented by T03 canStartTimer
interface IwbamApi { invoke<K extends ChannelName>(ch: K, req: ChannelReq<K>): Promise<ChannelRes<K>>; on<E extends EventName>(ev: E, cb: (p: EventPayload<E>) => void): () => void; ping(): Promise<'pong'> }   // ApiTransport = IwbamApi
```

`Store.execute(cmd: StoreCommand, env?: { timer?: { startedAt: EpochMs } }): Result<Applied>`; `Store.commitTimerSegment(seg: CommittedSegment)`; `core:change` carries `{version, patch, events, summary?, prefs?}`; the zod schemas follow these shapes.

### 5.10 Plan blocks: progress, allocation, kept days

Pure functions in `src/core/time/plan.ts` (T04) over `DocState` and `dayStartHour` (`dsh`); the commands live in `src/core/plan` (T26).

- **Supply.** `blockDaySupply(state, {dsh, creditedOnly, live?})` returns `Map<DayKey, Map<nodeId, sec>>` in one O(S) pass: each live session with `source` timer or manual (never baseline or import; only `credit === 'full'` when `creditedOnly`) goes through `splitByDay(session, dsh)` and each piece is added to its day and node, so a block counts only the part of a session on its own day (by the session's `tzOffsetMin`). **Live segment (UI only):** `live` is the open segment of a running timer, `{nodeId, startedAt, elapsedSec, tzOffsetMin}`, which the views build from a running `TimerView` (5.9) and `ctx.tzOffsetMin`; a paused or idle timer has nothing open, because a pause commits its segment (5.8). It is added like a timer session, but only to the UI supply: it is ignored when `creditedOnly` and never stored. So a block's bar moves every second while its timer runs, and nothing is counted twice when the segment commits.
- **Allocation.** `allocatePlanDay(state, day, supply, {creditedOnly})` returns `{blockId, allocatedSec, plannedSec, met}[]` for the day's live blocks on live nodes. `sub(n)` is the day's supply in n's subtree (a day-scoped rollup, 5.2) and `taken(n)` what the blocks already served in n's subtree received. Blocks are served unchecked before checked-off (`doneAt !== null`; `creditedOnly` ignores check-offs, so there every block counts as unchecked), then deepest node first, then by `planOrderKey(block, dsh) = startMin === null ? Infinity : (startMin - dsh*60 + 1440) % 1440`, `createdAt`, `id`. A block at node n receives the smaller of `plannedSec` and `sub(a) - taken(a)` for every a among n and its ancestors, and the grant is added to `taken` of n and all its ancestors. Among the unchecked blocks, served deepest first, the minimum is always at n itself; the ancestors matter for a checked block, which can be deeper than an open block that has already drawn on the shared supply. So a logged second counts for at most one block; a specific block is served before a broader one on its ancestor; a hand check-off never takes time from an open block (a checked block is met anyway and only receives what is left); and because subtrees nest, the greedy meets every unchecked block whenever any assignment can. Progress is `allocatedSec / plannedSec`.
- **Met and status.** `met = allocatedSec >= plannedSec`, or, outside `creditedOnly`, `doneAt !== null`. The UI uses all timer and manual time and honours check-offs; the achievement uses `creditedOnly`, so a check-off, a manual entry older than the credit window and a clock-skewed session never count. `planStatus({day, met, allocatedSec}, today)` is the one rule for the words: `done` when met; else `notDone` when `day` is before `today`; else `inProgress` when `allocatedSec > 0`; else `planned`. The views carry it as `status`; screens only translate it (Done / In progress / Planned / Not done).
- **Kept day.** `planDayKept`: at least `PLAN_KEPT_MIN_BLOCKS` (2) live blocks, planned minutes summing to `PLAN_KEPT_MIN_PLANNED_MIN` (30) or more, every block met in the `creditedOnly` allocation. `planDaysKept` counts such days; `planBlocksCreated` counts every block ever created (tombstones included), so deleting a block never un-earns `PLAN_FIRST`. A block created after the work still counts (tamper-proofing is a non-goal, 2.5).
- **Order, overlap, repeat** (T26). Display order is `planOrderKey`, `createdAt`, `id` (no start time last); a start time before `dayStartHour` is in the small hours that end the practice day (01:00 on Monday's plan is Tuesday 01:00). `findOverlaps(blocks, dsh)` pairs the day's blocks whose `[start, start + plannedMin)` intervals, measured from the day start, intersect (a warning only). `expandRepeat(fromDay, weekdays, weeks)` starts at the Monday of `fromDay`'s week, keeps the chosen ISO weekdays (`((dayNum + 3) % 7) + 1`) on or after `fromDay` and must yield 1 to 100 days.
- **Node lifecycle and limits.** Deleting a node tombstones its live blocks with the same `deletedAt` in both modes and `node.restore {batch}` revives them; archiving keeps them (Start timer is disabled). Changing `dayStartHour` re-derives progress; stored `day` labels stay. The limits of 2.8 (24 live blocks a day, 3,000 in all) belong to the commands: create, repeat, an update that moves a block and `plan.restore`, which applies nothing and answers PLAN_LIMIT when a revival would exceed either. A merge of two devices or a node Undo (`restoreBatch` is exempt, because it must always bring the blocks back) may leave a day above 24; the UI lists every block.

## 6. Persistence and sync

Research-3 section 7 applies, with these decisions.

### 6.1 Files

`app.setPath('userData', <appData>/IWannaBeAMaster)` before `ready` (`%APPDATA%\IWannaBeAMaster` on Windows, `~/Library/Application Support/IWannaBeAMaster` on macOS; dev builds append `-dev`; `IWBAM_USER_DATA` overrides; Chromium `sessionData` moves to `<userData>/chromium`, outside any Cloud root). `saves/save-<deviceId>.json` is this device's SaveFile and **the only synced path**; `device.json`, `timer.json`, `backups/`, `corrupt/` and `logs/` are never synced. One JSON snapshot per device behind a `Repository` interface (20k sessions = 7.7 MB).

### 6.2 Write protocol

Debounce 300 ms (max wait 2 s); **flush synchronously before replying** for time-changing commands, and on timer commit, quit, suspend and window close. Write `.tmp-<pid>`, fsync, **re-read and compare the SHA-256**, copy the old file to `backups/save.prev` (at most every 5 min), rename (retry EPERM/EBUSY/EACCES at 50/150/400 ms), fsync the directory (not on Windows). Compare-before-write: if the target's size or mtime changed since our last write, read and merge first. A failed write never changes memory or drops the timer (4.5).

### 6.3 Load, recovery, backups

Parse, verify checksum, zod-validate, migrate (6.4, after a `pre-migrate` backup). On failure move the file to `corrupt/`, then try `save.prev`, `auto-*` newest first, other devices' files, else start empty without overwriting; the UI says which source was restored. A newer `schemaVersion` opens read-only. Then fold foreign files (6.5), recover `timer.json` and run `reconcileDerived`. Gzip backups live outside `saves/`: `save.prev`; `auto-YYYY-MM-DD` (keep 14); `pre-migrate-v{n}` (3); `pre-destructive-{ts}` before cascade delete, replace-import and restore (5).

### 6.4 Migrations

`MIGRATIONS[n]` upgrades raw JSON from n to n+1 before zod, after a backup. Released migrations and their frozen fixtures `tests/fixtures/saves/save-v{n}.json` are never edited; additive optional fields use zod defaults; unknown fields survive (`passthrough`). `planBlocks` is part of schema 1 from the start (no released save lacks it), so `save-v1.json` carries plan blocks.

### 6.5 Steam Cloud and multi-device

On a same-file conflict Steam makes the user keep one copy, so each device writes only its own file. Auto-Cloud syncs at launch and exit; at launch the Repository reads every foreign file read-only, folds them with `mergeSaves` and `repair`, runs `assertNoLoss` (5.7) and rewrites its own file if the result differs. Unreadable, invalid or newer-schema foreign files are skipped with a warning, never deleted. A cloned profile (same deviceId) is undetectable; compare-before-write and backups bound the damage.

### 6.6 Export and import

JSON export is the SaveFile (plan blocks included). CSV: `sessions.csv`, `goals.csv` (RFC 4180, BOM, apostrophe before cells starting `= + - @`); plan blocks have no CSV in 1.0. Import is **merge** (default) or **replace** (typed confirmation, `pre-destructive` backup); CSV rows become `source: 'import'`, `credit: 'progress'`, all-or-nothing with line-numbered errors; merges pass the conservation guard.

## 7. Steam integration

### 7.1 Adapter and mock

```ts
interface SteamAdapter { readonly kind: 'real' | 'mock' | 'offline';
  init(): { ok: boolean; reason?: string };                 // synchronous, never throws
  restartIfNeeded(appId: number): boolean;                  // wraps restartAppIfNecessary; mock and offline return false
  isAvailable(): boolean; language(): string | null; serverTimeSec(): number | null; cloud(): { account: boolean; app: boolean } | null;
  unlockAchievement(key: string): boolean; isAchievementUnlocked(key: string): boolean;     // the latter reads the client cache
  getStatInt(name: string): number | null; setStatInt(name: string, value: number): boolean; storeStats(): boolean;
  shutdown(): void }                                        // stops our own timers only: steamworks.js 0.4.0 has no shutdown
```

No clear or reset method exists in production code. `RealSteamAdapter(load = () => require('steamworks.js'))` is synchronous: main is a CJS bundle, the loader is injected so tests pass a steamworks.js-shaped stub, and a missing or unloadable native file degrades to offline instead of crashing. In the 0.4.0 declarations `init(appId)` returns the client holding `achievement.activate/isActivated`, `stats.getInt/setInt/store`, `apps.currentGameLanguage`, `utils.getServerRealTime` and the cloud flags; `restartAppIfNecessary` is a module function; `achievement.names()` does not exist, so we iterate our own keys. `unlockAchievement` is `activate` (set plus store). `MockSteamAdapter` keeps state in memory (tests) or `steam-mock.json` (dev) with failure injection (unavailable, flaky, slow, clock skew, unpublished). The `.node` and its Valve library are a matched pair (never mix SDK versions).

### 7.2 Init flow and offline behavior

1. Mode from `IWBAM_STEAM`; App ID from `__STEAM_APP_ID__`; `steam_appid.txt` is never created or shipped.
2. Only when `__RELEASE__`, packaged, mode is not mock and `--no-steam-restart` is absent: `adapter.restartIfNeeded(appId)` before the single-instance lock and any window; true means quit at once. Never in dev, tests or local `pack:*` builds.
3. `init()` in try/catch. On failure run **offline**: unlocks stay in the ledger with `steamSyncedAt = null`; Settings > Steam shows the reason and Retry; init retries every 60 s for 10 minutes, then every 5 minutes (repeated init on a real client is [unverified]).
4. Reverse reconcile: each of our `onSteam` keys (7.4) that Steam reports unlocked and the ledger lacks is added with `origin: 'steam'`, `unlockedAt = now`, `steamSyncedAt = now`, no toast.
5. Our toast always shows. **The overlay is off in 1.0** (`electronEnableSteamOverlay` is never called). Rich Presence is v1.1 (opt-in, rank and hours only, needs a published token file). Run Steam and the game as the same non-elevated user.

### 7.3 Sync rules

- Queue = ledger records with `steamSyncedAt == null` whose definition is `onSteam` (in-game-only unlocks stay in the ledger untouched and join the queue the day their flag flips, 7.8), plus stats whose high-water exceeds Steam's. Drain one unlock per 1.5 s (one per 10 s while more than 3 are queued, because each `activate` also stores stats and StoreStats is rate-limited): `unlockAchievement(key)`, then read back with `isAchievementUnlocked(key)` before writing `steamSyncedAt`. That read is the client cache, so `steamSyncedAt` means accepted by the Steam client (UI: waiting / sent to Steam / found on Steam). Failures retry at 30 s, 5 min, 30 min; after 5 consecutive failures for one key or stat they retry only on the 5-minute tick, with a "not published?" hint in `SteamStatus.reason`. The UI never waits for Steam.
- Stats: `setStatInt(name, max(getStatInt(name), derived))` only once `getStatInt` is non-null (null means stats are not loaded yet); `storeStats()` right after an unlock, otherwise at most every 5 minutes and at quit; unlocks before stats. StoreStats is rate-limited ("minutes, not seconds"); `RequestCurrentStats` (removed in SDK 1.61) is never called.
- The clock check of 2.5 runs at launch and every 30 minutes. No UI path calls `resetAll` or `achievement.clear`; `check:bundle` greps the bundle.

### 7.4 Achievements (111 definitions with the default `RULES`: 93 on Steam at launch, 18 in-game only; 5 hidden)

`src/shared/achievements.ts` exports `getDefinitions(RULES)` (bilingual names in `achievementData.ts`), the single source for the app, the Steamworks entry sheet (`steam:export`), the icon generator and `check:i18n`, ordered HOURS, TOTAL_HOURS, STREAK, DAYS, PLAN, the other 17. Each definition has its `tier`, `glyph`, `metric`, `threshold`, optional `stat`, `hidden` and `onSteam`; names are under 30 characters and descriptions under 120, built from `RULES` and plural-correct (N = 1 reads "1 hour"; thousands separators). Disabling Rest Tokens drops `REST_WELL` (110 definitions, 92 on Steam) and the Rest Token sentence of the streak texts. The zh-CN text is an AI draft that the user proofreads in `docs/release/zh-CN-review.csv`.

**Steam launch set.** Valve limits a new app to 100 achievements until it passes the Profile Features threshold (research-1), so `onSteam` is false for the 18 STREAK rungs above `RULES.steamStreakMaxDays` (1,000), that is 1500 to 10000 days in steps of 500. Those are *in-game only*: evaluated, kept in the ledger (`steamSyncedAt` stays null), celebrated, listed on the Achievements page with an "In-game only" mark and given icons, but never queued, sent or reconciled by SteamService, left out of `steam:export` and bound to no progress stat. Steam gets 47 streak + 24 hours + 3 practice-day + 17 other + 2 plan = 93, leaving 7 slots for 1.1 (`RULES.steamAchievementCap` = 100 bounds the `onSteam` count in a T01b test and in `steam:export`); lifting the cap later is two `RULES` literals plus the Steamworks entries (7.8).

**Hours** `HOURS_<N>` (12; N = 1, 10, 50, 100, 200, 300, 500, 1000, 2500, 5000, 7500, 10000): metric `peakMasterySec >= N*3600` (best single mastery, per-mastery day cap); stat `STAT_PEAK_MASTERY_MIN`, unlock value N*60. EN "Practice {N} hours on a single mastery." ZH "在同一个目标上累计练习 {N} 小时。" Names: 1 The First Hour / 第一小时; 10 Warming Up / 热身完毕; 50 Getting Serious / 动真格了; 100 The First Percent / 百分之一; 200 Rain or Shine / 风雨无阻; 300 Three Hundred Strong / 三百壮士; 500 Half a Thousand / 半千; 1000 Four Digits / 四位数; 2500 Quarter-Master / 四分之一大师; 5000 Halfway Up the Mountain / 半山腰; 7500 The Last Stretch / 登顶在望; 10000 I Wanna Be A Master / 我想成为大师.

**Total hours** `TOTAL_HOURS_<N>` (12; N = 1, 10, 50, 100, 200, 300, 500, 1000, 2500, 5000, 7500, 10000): metric `totalCreditedSec >= N*3600` (all masteries together, the globally capped day totals); stat `STAT_TOTAL_MIN`, unlock value N*60. EN "Practice {N} hours in total, across all your masteries." ZH "在所有目标上合计练习 {N} 小时。" Names (water, from one drop to the whole ocean): 1 A Drop in the Ocean / 沧海一粟; 10 Drop by Drop / 点点滴滴; 50 Little by Little / 积少成多; 100 A Small Stream / 汇成小溪; 200 Steady Flow / 细水长流; 300 Rising Water / 水涨船高; 500 A Strong Current / 江河奔流; 1000 Deep Water / 积水成渊; 2500 Open Water / 海阔天空; 5000 All Rivers, One Sea / 百川归海; 7500 Riding the Tide / 乘风破浪; 10000 The Whole Ocean / 汪洋大海.

**Streaks** `STREAK_<N>` (65 rungs: 1 to 10 by 1, 15 to 100 by 5, 150 to 1,000 by 50, 365, and 1,500 to 10,000 by 500; STREAK_14 is gone): `bestStreakDays >= N`; stat `STAT_BEST_STREAK_DAYS`, unlock value N. EN "Practice {N} days in a row (15+ min each). A Rest Token can cover one missed day, but covered days do not count." ZH "连续练习 {N} 天，每天至少 15 分钟。休息券能顶掉漏掉的一天，但被顶掉的那天不计入天数。" The minutes follow `RULES.practiceDaySec`; the Rest Token sentence appears only with tokens enabled and N above `RULES.restTokens.every`; STREAK_1 reads "Complete a practice day (15+ minutes)." / "完成一个练习日（至少 15 分钟）。". Nineteen rungs have their own names; the other 46 use EN `{N}-Day Chain`, ZH `连续 {N} 天` (thousands separators: `1,500-Day Chain`). Most small rungs are a T1 toast so the dense ladder does not spam ceremonies.

| N | EN | zh-CN | Tier |
|---|---|---|---|
| 1 | First Spark | 第一簇火苗 | T1 |
| 2 | Back to Back | 连着两天 | T1 |
| 3 | Three in a Row | 连续三天 | T1 |
| 5 | High Five | 击掌五天 | T1 |
| 7 | One Full Week | 整整一周 | T2 |
| 10 | Double Digits | 迈入两位数 | T2 |
| 30 | Thirty Days Strong | 三十而立 | T2 |
| 50 | Halfway to a Hundred | 百日过半 | T2 |
| 60 | It's Becoming a Habit | 渐成习惯 | T2 |
| 90 | A Full Season | 整整一季 | T2 |
| 100 | Hundred-Day Flame | 百日不熄 | T3 |
| 200 | Two-Hundred-Day Flame | 两百日不熄 | T3 |
| 300 | Three-Hundred-Day Flame | 三百日不熄 | T3 |
| 365 | Once Around the Sun | 绕日一周 | T3 |
| 500 | Five Hundred Sunrises | 五百个日出 | T3 |
| 1000 | Thousand-Day Flame | 千日不熄 | T4 |
| 2000 | The Long Haul | 长路漫漫 | T3 |
| 5000 | Deep Roots | 根深叶茂 | T3 |
| 10000 | Ten-Thousand-Day Flame | 万日不熄 | T4 |

- Pattern rungs, tier T1 (25): 4, 6, 8, 9, 15, 20, 25, 35, 40, 45, 55, 65, 70, 75, 80, 85, 95, 250, 350, 450, 550, 650, 750, 850, 950.
- Pattern rungs, tier T2 (21): 150, 400, 600, 700, 800, 900, 1500, 2500, 3000, 3500, 4000, 4500, 5500, 6000, 6500, 7000, 7500, 8000, 8500, 9000, 9500.

Rungs above 1000 are in-game only (`onSteam` false): 2000, 5000 and 10000 in the table and the pattern rungs from 1500 up.

**Practice days** `DAYS_<N>` (3): `practiceDays >= N`; stat `STAT_PRACTICE_DAYS`. EN "Practice on {N} different days (15+ minutes each)." ZH "累计 {N} 个练习日（每天至少 15 分钟）。" 30 A Month of Practice / 练满一个月; 100 A Hundred Practice Days / 百日之功; 365 A Year of Practice / 一年之功.

**Plan** (2; rules in 5.10; the numbers come from `PLAN_KEPT_MIN_BLOCKS` and `PLAN_KEPT_MIN_PLANNED_MIN`):
- `PLAN_FIRST` (planBlocksCreated 1) Penciled In: Schedule your first plan block. / 排上日程：安排你的第一个计划块。
- `PLAN_DAY_KEPT` (planDaysKept 1) Just as Planned: Meet every block of a day's plan (2+ blocks, 30+ planned minutes) with credited practice. / 照计划行事：某天的计划块（至少 2 个、合计 30 分钟以上）全部用计入成就的练习练满。

**The other 17** (rule: metric value; H = hidden):
- `FIRST_WISH` (masteriesCreated 1) I Wanna Be...: Create your first mastery. / 我想成为……：创建你的第一个目标。
- `DAY_ONE` (longestTimerSegmentSec 900) Day One: Finish a 15-minute timed session. / 第一天：用计时器完成一次 15 分钟的练习。
- `DIVIDE_CONQUER` (userSubGoals 3, nodes with `origin = 'user'`) Divide and Conquer: Add 3 sub-goals of your own. / 分而治之：亲手添加 3 个子目标。
- `TO_THE_MINUTE` (minuteNodesCleared 1) Down to the Minute: Fill a sub-goal you planned in under an hour. / 精确到分钟：练满一个计划不足一小时的子目标。
- `NODE_CLEARED` (clearedNodes 1) Sub-goal Cleared: Fill the hour budget of a sub-goal (10+ hours). / 关卡通过：练满一个子目标的小时预算（10 小时以上）。
- `ALL_ACCOUNTED` (fullyAllocatedMasteries 1) Every Hour Accounted For: Give all 10,000 hours to 4+ sub-goals of your own, 100+ hours each. / 每一小时都有去处：把全部 10,000 小时分给你自己建的 4 个以上子目标，每个不少于 100 小时。
- `OWN_YARDSTICK` (benchmarksCreated 1) Your Own Yardstick: Set a custom benchmark. / 自定标尺：设定你的第一个里程碑。
- `BENCHMARK_BEATEN` (benchmarksBeaten 1) Benchmark Beaten: Reach a benchmark you set at least 1 hour beyond your hours at the time. / 说到做到：达成一个你自己设定的里程碑（设定时须比当时的进度至少多 1 小时）。
- `MILESTONE_MAKER` (benchmarksBeaten 5; stat `STAT_BENCH_HIT`) Milestone Maker: Reach 5 of your own benchmarks (set the same way). / 里程碑收藏家：达成 5 个你自设的里程碑（条件同上）。
- `DAILY_HOUR` (bestDaySec 3600) A Solid Hour: Practice 60 minutes in one day. / 扎实一小时：单日练习满 60 分钟。
- `DEEP_DIVE` (longestTimerSegmentSec 5400) Deep Dive: Run the timer for 90 minutes without pausing. / 深潜：一次不暂停的 90 分钟计时。
- `REST_WELL` (restTokensUsed 1; only with Rest Tokens enabled) Rest Is Part of the Plan: A Rest Token saved your chain. / 休息也是计划：休息券守住了你的连续练习。
- `SECRET_FINE_PRINT` H (honestPageOpened 1) Read the Fine Print: Open the Honest Page. / 细读小字：打开“实话实说”页面。
- `SECRET_ROOSTER` H (roosterSessions 1) Rooster's Call: Practice 30 minutes in a session that starts 05:00-07:00. / 闻鸡起舞：05:00 到 07:00 之间开始并练满 30 分钟。
- `SECRET_COMEBACK` H (comebacks 1) Back in the Saddle: Practice again after 30+ days away. / 重整旗鼓：离开 30 天以上后重新开始练习。
- `SECRET_PIVOT` H (pivots 1) A Wise Pivot: Archive a mastery with 10+ hours and start another. That is not quitting. / 及时转向：归档已练 10 小时以上的目标并开启新目标。这不叫放弃。
- `SECRET_WRONG_UNITS` H (peakMasterySec 600000) Wrong Unit, Still Counts: Reach 10,000 minutes on one mastery. / 单位错了，也算数：在一个目标上累计 10,000 分钟。

**Celebration tiers** (8.2): T4 HOURS_10000, STREAK_1000 and STREAK_10000; T3 HOURS_100 to HOURS_7500, TOTAL_HOURS_10000, the T3 rungs of the streak table, DAYS_100, DAYS_365; T2 HOURS_10/50, TOTAL_HOURS_100 to TOTAL_HOURS_7500, the T2 rungs of the streak table, DAYS_30, NODE_CLEARED, ALL_ACCOUNTED, MILESTONE_MAKER, PLAN_DAY_KEPT; everything else T1. TOTAL_HOURS_N sits one tier below HOURS_N (never below T1) because the two usually unlock together. Medal glyphs: clock (hours), hourglass (total hours), flame (streaks), sun (days), calendar (plan), tree, flag, star (rest), key (hidden).

### 7.5 Stats (INT, Increment Only, no Max Change)

Five stats, listed by `statsFor(RULES)`: `STAT_PEAK_MASTERY_MIN` (floor of credited minutes on the best mastery; progress stat of HOURS_*), `STAT_TOTAL_MIN` (floor of the globally capped credited minutes; TOTAL_HOURS_*), `STAT_BEST_STREAK_DAYS` (the `onSteam` STREAK_* rungs), `STAT_PRACTICE_DAYS` (DAYS_*), `STAT_BENCH_HIT` (MILESTONE_MAKER). Values are high-water marks (`highWater`), so deleting data never lowers them; they keep rising for in-game-only rungs too, so a later binding confirms them server-side. Max Change stays unset (undocumented behavior; values jump after offline play or a merge). Progress stats also let Steam auto-unlock server-side; code still calls `unlockAchievement` so toast and ledger agree.

### 7.6 Cloud configuration

Enable Steam Cloud, then Auto-Cloud: Root `WinAppDataRoaming`, subdirectory `IWannaBeAMaster/saves`, pattern `save-*.json`, not recursive; Root Override for macOS: `MacAppSupport`, same subdirectory. Quota 100 MB and 50 files. Save and Publish. Verify with `testappcloudpaths <AppId>` and `cloud_log.txt`.

### 7.7 Development and testing

Dev and CI use the mock. `npm run steam:smoke` (`IWBAM_STEAM=real`, App ID 480, Steam running) prints init result, language and server time (read-only); with Steam closed it prints "unavailable" and exits 0. Spacewar (480) has only its own four achievements, so testing our definitions needs our App ID with everything published (`IWBAM_STEAM_APP_ID=<id> IWBAM_STEAM=real npm run dev`).

### 7.8 Steamworks partner configuration

1. $100 fee and onboarding (10-15 business days for tax checks); create the app (type Game); allow 21-30 days before release plus 2 weeks of Coming Soon.
2. With `RULES` final (published names and texts cannot be removed after release), create the stats and the `onSteam` achievements that `getDefinitions(RULES)` lists (5 stats and 93 achievements by default) exactly as 7.4-7.5 from the sheet `npm run steam:export` writes (English and `schinese`; icons from `npm run assets`, the 93 pairs of the 111 generated), bind progress stats, mark 5 hidden, **Publish** (unpublished definitions make every call return false). There is no documented bulk import, so plan most of a day for 93 entries; `steam:export` refuses a sheet above `RULES.steamAchievementCap` (100 rows).
3. Cloud (7.6); tick the Visual C++ 2015-2022 redistributable; depots Windows (64-bit) and macOS (64-bit, universal); launch options `I Wanna Be A Master.exe` and `I Wanna Be A Master.app`; Mac icon; "App Bundles Are Notarized" only once true.
4. **Lifting the cap later** (once Valve's Profile Features threshold allows more than 100 achievements): (a) set `RULES.steamStreakMaxDays` to 10000 and `RULES.steamAchievementCap` to the new limit, the only two code changes (names, texts and icons exist; while the cap literal still says 100, `steam:export` and the T01b count test refuse 111 rows, which is the guard working; `npm run steam:export -- --streak-max 10000` rehearses the sheet first); (b) `npm run steam:export` now lists 111 rows: enter the 18 new ones (STREAK_1500 to STREAK_10000), upload their icons, bind `STAT_BEST_STREAK_DAYS`, **Publish**; (c) ship the update, after publishing (an earlier build only logs "not published?" and retries every 5 minutes). The ledger already holds the in-game unlocks with `steamSyncedAt = null`, so SteamService queues them (throttled, 7.3) and the high-water stat lets Steam confirm them: players who earned a rung get it with no action [unverified on a real client]. Update the counts in 7.4 and the store text.

## 8. UX/UI

### 8.1 Screens

Left sidebar (Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings; `nav-<route>`) and a header with the timer bar and two slots filled by features: the chain flame with Rest Token pips (`features/home/header.tsx`) and a Steam status dot (`features/settings/header.tsx`). Window 1280x800, minimum 960x640.

**Pixel Quest (the shipped look, `docs/design/pixel-quest/`):** the same eight routes and ids live in one shell of pixel windows: a menu rail on the left, a HUD row on top (hero and mastery, Practice level, mastery slots, chain and Rest Tokens, a Steam dot), the timer bar at the bottom. The 17 screen specs are in `docs/design/pixel-quest/screens/` (the shell, thirteen pages, celebrations, empty states and the error boundary); Achievements carries the six practice badges. Layout tiers are Full, Medium (960x640) and Compact; the pixel grain is 1 to 3. Practice badges are in-game only and never reach Steam. `docs/release/review/` holds the retaken screenshots (`INDEX.md`).

- **Onboarding:** "I wanna be a master of ____" (zh-CN 我想成为____大师; placeholder examples; a typed trailing 大师 or "master" is stripped), template cards with a tree preview, a collapsed "More options" (colour, prior-experience hours that raise rank only, why, daily pace 15/30/60 min, default 30), a planting animation of at most 2 s, then Home with a primary "Start your first 15 minutes" that starts the timer on the first leaf: at most 6 clicks and 90 s.
- **Home:** chain flame, tokens, at-risk hint; daily-target ring; the **Today's plan strip** (`today-plan`: today's blocks by start time, a progress bar each that moves while the block's timer runs, Start timer on the block's node, check-off, "Add a block"; a quiet invitation when nothing is planned); Continue; a card per mastery (portrait, rank, hours / 10,000, next-rank ETA); next achievements (the next rung of each ladder, never in-game-only ones). An empty first-run profile is redirected to Onboarding.
- **Mastery workspace:** header (portrait, rank, hours, ETA, chain), tabs **Outline | Graph | Mosaic**. Outline is the canonical editor (ARIA tree; arrows move, Enter edits): rows show title, progress bar, benchmark flags; a side panel edits the node and offers Start timer here / Add manual time / Add benchmark / **Schedule this** (`schedule-this`, with the node's next blocks); an allocation bar shows the hatched Unplanned segment. Graph: d3-hierarchy SVG with progress rings and pan/zoom. Mosaic: 100x100 canvas, one cell per hour, coloured by top-level branch, plus a table.
- **Plan:** the past 7 days ("Earlier") and the next 14, a week at a time; each day lists its blocks (time, node path, progress bar, status Done / In progress / Planned / Not done from `planStatus`, never "missed"; the bar follows a running timer), check-off, Start timer (today), edit, delete with Undo, "Move to today" for an unmet past block and an overlap badge. The create/edit dialog (`plan-add`, `plan-editor-save`; from Home, the node panel or this page): node picker, date, optional start time, planned time (`DurationField`, 1-720 min), note and **Repeat** (weekday chips, 1-26 weeks, a live count, refused above 100).
- **Timer bar** with a searchable node picker (full path, recents) and prompt, sleep and recovery dialogs. **Results** (after Stop or a manual entry when something happened, per `prefs.resultsMode`; otherwise a "+N min" toast, with the plan line when the day has blocks): "+47 min", path bars, daily ring, chain +1, a "Today's plan: 2 of 3 blocks done" line when the session's day has blocks, then queued celebrations. **Log** (sessions by day, "counts for Steam" / "progress only" badges), **Benchmarks**, **Achievements** (ladders shown as earned rungs plus the next one, in-game-only rungs marked, hidden "???"), **Stats** (371-day heatmap, 28-day bars, Road to 10,000).
- **Settings:** General (language, theme, UI scale 80-200%, reduce motion, quiet, sound, Results screen mode), Practice (day start, daily target, prompt hours), Data (export, import, backups, verify), Steam (status, Retry), About (version, logs, Credits). **Honest Page:** the 10,000-hour myth (Ericsson et al. 1993 reported an average; half the best group had not reached it), how credit works (generated from `RULES`), privacy, why some achievements are marked in-game only, and that Steam hours are not practice hours.

### 8.2 Game feel: celebrate at the end, never during practice

Events queue and play on the Results screen. `planCelebration(events, ctx): Beat[]` assigns tiers: **T1 toast** (5 s), **T2 banner** (2.5 s, at most 60 particles), **T3 ceremony** (4 s: dim, the sigil draws itself, the player's "why", at most 250 petals), **T4 grand** (10 s: the bonsai turns gold). One T3/T4 at a time (queue of 3); a RankUp and its matching HOURS achievement merge; rungs of one ladder (HOURS, TOTAL_HOURS, STREAK) unlocked in the same evaluation make one beat for the highest rung, and HOURS_N with TOTAL_HOURS_N take the HOURS tier, so a backfill or a dense ladder never queues several ceremonies; more than 3 T1/T2 within 10 s collapse into a Digest; everything is skippable; Reduce Motion gives a static card with a 150 ms fade; Quiet is text only; at most 3 luminance flashes per second. Copy is dry, warm, second-person ("Nice. Ten minutes closer to ten thousand hours."); `tests/copy-lint.test.ts` bans, in the home, results, celebrations, achievements, onboarding and plan namespaces, EN "streak lost", "don't break", "hurry", "last chance", "falling behind", "you failed", "grind" and ZH 断签, 最后机会, 限时, 落后, 失败了, 内卷; the home, results and plan namespaces also ban EN "missed" and "overdue" and ZH 错过 and 逾期 (an unmet block reads "Not done").

### 8.3 Art, audio, sourcing and licenses

Pixel Quest: a dark-only pixel look (fixed palette `--pq-*`, an art pixel is 2 device pixels times the grain; the skin contract is `docs/design/pixel-quest/SKINS.md`). All art is drawn in code or vendored: hero, busts, camp and terrain are hand-written pixel matrices, the 9-slice frames are generated CSS (`scripts/gen-pixel-frames.mjs`), the eleven badge materials are baked from the progression prototype (`scripts/gen-pixel-materials.mjs`), and the icons are game-icons.net glyphs rasterised to pixel art by `scripts/gen-pixel-icons.mjs`. Credit line (equal to `AUTHORS.json` and the About page): "Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0, redrawn as pixel art." Sound is synthesized WebAudio (D major pentatonic; UI sounds on, no ambient in 1.0). Fonts (SIL OFL-1.1): Jersey 10, 15, 20 and 25 for Latin text and figures and Fusion Pixel Font 12 px for Simplified Chinese (vendored subsets under `skins/pixel/assets/fonts`), plus Inter, Noto Sans SC and JetBrains Mono (via @fontsource) for Readable text and Chinese headings. The OFL texts, the Fusion Pixel notices and the CC BY text with its author list ship in `resources/licenses/` (`extraResources`, asserted by `npm run pack:verify`). The old procedural bonsai look is retired with the paper skin; Steam capsule art and achievement icons keep the old procedural style. No third-party music or samples ship; Credits lists the notices. Accessibility targets WCAG 2.2 AA: full keyboard use, ARIA tree and dialog patterns, `aria-live` timer and celebration announcements, table alternatives for rings and the Mosaic, Reduce Motion, 4.5:1 contrast, UI scale 80-200%, IME-safe inputs (Enter and Escape are ignored while composing; full-width digits are normalised).

## 9. Internationalization

English and Simplified Chinese at 1.0 (zh-Hant, ja, ko in 1.1). i18next + react-i18next. Namespaces are files `src/shared/locales/<lng>/<ns>.json`, loaded by `src/renderer/src/app/i18n-glob.ts` with `import.meta.glob` so each feature task adds its own files (`src/shared` stays glob-free to keep core purity); main reads `main.json` for dialogs and notifications. Plan blocks add the namespace `plan` (Plan page and editor); the Today strip uses `home`, the node panel `mastery`, the Results line `results`. Keys are `section.element[.state]`; plurals use `_one/_other` where the language has them (`check:i18n` compares plural categories per language with `Intl.PluralRules`; zh needs only `_other`); no string concatenation. Language: player setting, then Steam (`schinese` = zh-CN), then OS locale (any zh*, including zh-TW and zh-HK, gives zh-CN until zh-Hant ships), then en. Dates, numbers and durations use `Intl` via `src/shared/i18n/format.ts`. Achievement, rank and template text is inline bilingual data. `npm run check:i18n` fails on missing keys, placeholder mismatch and plural mismatch. Tone: EN dry and warm; ZH relaxed, informal 你, no 鸡汤, mainland usage (“ ” quotes). `docs/dev/copy-deck.md` fixes the voice; `tests/copy-lint.test.ts` enforces the glossary and the ban lists.

**Glossary** (enforced; forbidden variants in brackets): Mastery 目标; Sub-goal 子目标; Benchmark 里程碑 [基准线, 自订]; Rest Token 休息券; Rank 段位; Chain / streak 连续练习; Practice day 练习日; Session 练习记录; Prior experience 已有经验; Counts for Steam 计入成就; Progress only 仅计进度; Unplanned 未规划; Outline / Graph / Mosaic 大纲 / 导图 / 小时方格; Bonsai 盆景 [盆栽]; Honest Page 实话实说 [诚实页]; Results 本次成果; Timer 计时器; Daily target 每日目标; Cleared 已练满; Archive 归档; Cloud save 云存档; Achievement 成就; Flame 火焰; Plan block 计划块 [时间块]; Today's plan 今日计划.

## 10. Testing strategy

- **Core unit and property** (vitest, fast-check): all research-3 section 9 IDs, except SES-06 and TMR-08 (dropped with split and idle detection); TMR-03 uses the 5 s floor, TMR-07 the 2.3 policy, TMR-09 is split over T04, T05 and T13a, TMR-10 is in T15b. New: STK-08 token earned on the 6th chain day; STK-09 a bridged day keeps length; STK-10 cap 3; STK-11 no token breaks; STK-12 token plus zone jump; STK-13 backfill un-consumes; STK-14 day-by-day oracle (property); STK-04 restated for tokens; CON-01..06 `assertNoLoss` (CON-01..04 abort a buggy merge, migration, import and repair); TREE-12; STM-01..06; UST-01 (all in 10.1); GLD-01..03 golden timelines (400 days with skips; eastward flight plus DST weeks; three-device merge in T13a); DIR-01..09; AUD-01..04; PRT-01..03; BON-01..03; and, all in 10.1, LAD-01..03, PLN-01..09, TREE-13, MRG-07, CON-07, STM-07, UST-02. Every `RULES` variant of 5.9 is tested for text, count and behaviour (T01b, T04, T10).
- **Gates:** `npm run test:dir -- <dir>` runs tests plus coverage for a directory (`scripts/lib/gates.mjs`, reports in `.coverage/<id>`) and `npm run test:coverage` does it for the repo, both with these thresholds: `src/core` and `src/shared` 90% lines and 85% branches; `src/main` and `src/preload` 80% lines; `src/renderer` 60% lines. `npm run test:tz` reruns `src/core/time`, `src/core/plan`, `src/core/progress` and `tests/tz` under UTC, Asia/Kolkata, America/Los_Angeles and Pacific/Auckland; every other test runs with TZ UTC and none depends on the host zone. **Budgets** live in `*.perf.test.ts` (a separate vitest project, asserted with 5x slack, run alone by T22 with `npm run test:perf`) and are recorded in `docs/dev/PERF.md`: 20k sessions rebuild derived data in under 100 ms and save in under 150 ms; a 500-node layout under 50 ms; idle CPU under 3%, RAM under 600 MB.
- **Fault injection:** persistence and the atomic writer run on `MemFs` (durability model in T07b: EPERM/ENOSPC/EIO, torn writes, crash after the Nth call); crash-point enumeration asserts the old or new file is intact and no acknowledged second is lost. **Component** tests (jsdom, RTL, axe-core with color-contrast off) use the real Store via `createTestCore`. **Headless selftest:** `IWBAM_SELFTEST=1` makes main print `SELFTEST {json}` lines (schema in T00a) and exit 0 with no window and no Steam; it also runs from the packaged app with `cwd=/`.
- **E2E** (Playwright `_electron`, isolated unpackaged build): first run from the AI template within 6 clicks and 90 s; timer with `IWBAM_TIME_SCALE=60` shows Results; seeded save plus a manual entry unlocks HOURS_100 with the toast; zh-CN switch; export then merge-import; SIGKILL mid-timer then relaunch shows the recovered notice; a corrupt save falls back to a backup; Chinese typed into a title is stored exactly; a plan block planned for today is started from the Today strip and the Results screen shows the plan line.
- **Test ids:** `nav-<route>`, `timer-start|pause|stop|elapsed`, `mastery-card-<id>`, `node-row-<id>`, `node-add`, `manual-entry-open|save`, `achievement-toast`, `rank-up-dialog`, `results-screen`, `benchmark-add`, `settings-language`, `onboarding-template-<id>`, `today-plan`, `plan-add`, `plan-block-<id>`, `plan-start-<id>`, `plan-done-<id>`, `plan-editor-save`, `schedule-this`.

### 10.1 Spec lines for new test IDs

- STM-01 Given Steam unavailable and two unlocks, then both stay in the ledger with `steamSyncedAt = null` and no adapter call is made; when init later succeeds each key is activated once, oldest `unlockedAt` first (ties by key), and marked only after the read-back is true.
- STM-02 Given `unlockAchievement` returns false or throws, then retries follow 30 s, 5 min, 30 min per key without blocking others; after 5 consecutive failures the key retries only on the 5-minute tick with the "not published?" hint in `SteamStatus.reason`.
- STM-03 Given `unlockAchievement` returns true but `isAchievementUnlocked` stays false, then `steamSyncedAt` stays null and the key is retried.
- STM-04 Given Steam reports an unlocked key the ledger lacks, then it is added with `origin: 'steam'`, `unlockedAt = now`, `steamSyncedAt = now`, with no toast and no re-activation.
- STM-05 Given high-water 120 and `getStatInt` 100 (or 150), then 120 is written (or 150 left alone); a null read pushes nothing; `storeStats` follows an unlock at once, otherwise at most every 5 minutes and at quit.
- STM-06 Given one call script, then `MockSteamAdapter` and a steamworks.js-shaped stub behave identically (one contract suite).
- CON-05 Given session X of 3600 s (updatedAt 10) on device A and 1800 s (updatedAt 20) on device B, when A folds B's file, then the guard passes and X is 1800 s.
- CON-06 Given replace-import or restore-backup, then the guard is not applied, the typed confirmation was required and a `pre-destructive` backup exists.
- TREE-12 Given a reassign-delete then `node.restore {batch}`, then sessions untouched since return to their original nodes and totals equal the pre-delete totals; sessions whose original node is not live stay put.
- STK-04 With tokens 0: a same-zone missed day breaks the chain, an eastward jump under 22 h bridges it, a 23 h DST day does not bridge.
- UST-01 (user story) Create the AI mastery from the template: Math 60,000 min and Computer Science 90,000 min exist; add a 90-minute leaf and a 100 h benchmark; credit 100, 200 and 300 h: HOURS_100/200/300 and TOTAL_HOURS_100/200/300 unlock once each with one coalesced BenchmarkReached, and `LedgerPort.pending()` lists them in unlock order (the mock Steam half is asserted by T07a and T23); a 300-day chain with two Rest Token bridges unlocks the 32 streak rungs up to 300 (STREAK_1 to STREAK_300) once each, in order; in zh-CN the localized names show.
- UST-02 (user story, Store level) Create the AI mastery, plan 15-minute blocks for today on Linear algebra and on its parent Math, and run the timer 15 minutes on each in turn (the first 15 serve the deeper block): `ChangeSummary.plan` reads `{blocks: 2, metBefore: 0, metAfter: 1}` after the first session and `{blocks: 2, metBefore: 1, metAfter: 2}` after the second, PLAN_FIRST unlocked when the first block was created and PLAN_DAY_KEPT unlocks once, with the second session. On a fresh profile, checking both blocks off by hand and logging no time leaves the day not kept (the ledger is sticky, so this cannot share the first profile). The Results words "2 of 2 blocks done" are asserted where the screen exists (PLN-09 for `resultsView`, T19b, T23).
- LAD-01 The default `RULES` give 111 unique definitions (12 HOURS, 12 TOTAL_HOURS, 65 STREAK per 7.4, 3 DAYS, 2 PLAN, 17 others), 93 of them `onSteam` (all but the STREAK rungs above 1000), which fits `steamAchievementCap` (100) with 7 to spare; `steamStreakMaxDays` 10000 makes all 111 `onSteam`, more than a cap of 100 (the lift needs `steamAchievementCap` raised too; 200 fits); tiers equal the 7.4 tables; there is no STREAK_14 and no `hoursScope`.
- LAD-02 One mastery with 100 credited hours unlocks HOURS_100 and TOTAL_HOURS_100 together; two masteries of 60 h unlock only TOTAL_HOURS_100; SECRET_WRONG_UNITS follows the single mastery.
- LAD-03 A chain growing to 12 days unlocks STREAK_1 to STREAK_10 once each on their own days; a backfill lifting the best chain from 9 to 21 days unlocks STREAK_10, 15 and 20 in one evaluation.
- STM-07 With STREAK_1500 (in-game only) and STREAK_100 in the ledger, only STREAK_100 is queued and sent, `pendingUnlocks` is 1 and reverse reconcile never asks Steam about STREAK_1500; once `steamStreakMaxDays` is 10000 it joins the queue with its original `unlockedAt` and is sent once.
- DIR-09 STREAK_1 to STREAK_5 unlocked together give one beat for STREAK_5; a RankUp with HOURS_100 and TOTAL_HOURS_100 gives one beat at the HOURS tier; STREAK_100 with DAYS_100 gives two.
- PLN-01 `plan.create` on a live, non-archived node makes one block (`doneAt`, `batchId` null; not durable) and accepts overlapping starts; plannedMin 0 or 721, startMin 1440, a bad day, a day before yesterday (PLAN_PAST), a deleted or archived node (NODE_DELETED, NODE_ARCHIVED) and a 25th live block on a day (PLAN_LIMIT) are rejected.
- PLN-02 `plan.update {done}` sets `doneAt` once or clears it, also on past blocks; moving a block before yesterday is rejected; a tombstoned id gives INVALID_INPUT.
- PLN-03 `plan.delete` and `plan.deleteBatch {batchId, fromDay}` (blocks on or after `fromDay`, default today; earlier ones stay) tombstone; their `undo` (`plan.restore {ids}`) revives exactly those; restoring onto a deleted node gives NODE_DELETED, and a revival that would put a 25th live block on a day or a 3,001st in all gives PLAN_LIMIT and applies nothing (the node Undo, `restoreBatch`, is exempt).
- PLN-04 `plan.createRepeated` from Wednesday 2026-10-07, Mon/Wed/Fri, 2 weeks gives 10-07, 10-09, 10-12, 10-14, 10-16 sharing one `batchId`; 0 or 101+ blocks, weeks 0 or 27, a weekday outside 1-7 or a day over the limit reject the whole call; `undo` removes the batch.
- PLN-05 A 03:00-04:30 timer session with `dayStartHour` 4 gives 3,600 s to the earlier day and 1,800 s to the later (by the session's `tzOffsetMin`); manual and descendant-node sessions count; baseline, import, tombstoned and sibling-node sessions do not; a `live` segment counts in the UI supply and never in the `creditedOnly` one.
- PLN-06 With 30-minute blocks on Math and on its child Linear algebra and 30 minutes logged on Linear algebra, only the Linear algebra block is met; two 30-minute blocks on one node with 40 minutes logged get 30 and 10; property: allocations never exceed the supply or a block's plan.
- PLN-07 A block with 10 of 30 minutes is not met; checked off it is met for the UI but not `creditedOnly`; a manual entry older than 72 h or a clock-skewed session counts for the UI only; two 30-minute blocks on one node, the 08:00 one checked off by hand and the 20:00 one open, with 30 minutes logged: the open block receives all 30 and is met, the checked one receives 0 and stays met (in `creditedOnly` the 08:00 block is served first instead); an open 30-minute block on Math with a checked 30-minute block on its child Linear algebra and 30 minutes logged on Linear algebra: the open block receives 30 and the checked child 0, so the same minutes are never counted twice; `planStatus` is `done` when met, `notDone` for an unmet block of an earlier day (also with minutes logged), `inProgress` for an unmet block of today or later with minutes logged and `planned` otherwise.
- PLN-08 `planDayKept` is false for one block, for two blocks totalling 25 minutes and for two 15-minute blocks with one only checked off, true when timer sessions meet both; `PLAN_FIRST` survives deleting its block; `PLAN_DAY_KEPT` unlocks once, when the last block is met.
- PLN-09 `todayPlanView` orders by `planOrderKey` (01:00 after 23:00, "any time" last) with allocation, `met`, `checked`, `status`, `overlaps` and `nodeArchived`; a `live` segment on a block's node adds its seconds to `allocatedSec` and moves `status` to `inProgress` in the view while the `creditedOnly` result does not change; `planView` returns 7 past and 14 future days; `nodePlanView` the node's next three blocks; `resultsView` the plan line (null without blocks).
- TREE-13 Deleting a node (either mode) stamps its live plan blocks with the deletion's `deletedAt` (an already deleted block keeps its own); `node.restore {batch}` revives exactly those, also onto a day that is now full.
- MRG-07 A plan block edited on A (updatedAt 20) and deleted on B (10) stays edited, deleted later it stays deleted; a block on a node tombstoned elsewhere is moved by `repair` to the nearest live ancestor; the merge is commutative, associative and idempotent.
- CON-07 `assertNoLoss` fails an output that drops a live plan block or changes its `nodeId`, `day`, `startMin` or `plannedMin` against the last-writer version.

## 11. Build, packaging and release

**11.1 Commands (T00a, T00b).** No script uses inline `VAR=value`: anything that needs env is a `node scripts/<name>.mjs` launcher that sets `env` in child_process and removes `ELECTRON_RUN_AS_NODE` and `VSCODE_*`, so every script also works in the Windows CI shell. `dev`, `build` (writes `out/`), `build:check` (isolated build, deleted afterwards), `typecheck` (`tsc -b`), `check:scope -- <paths>`, `lint`, `format`, `test` (node and renderer projects), `test:dir -- <paths>` (tests plus the coverage gate of 10), `test:coverage`, `test:perf`, `test:tz`, `test:e2e`, `selftest`, `shot -- <route[?query]> <name>`, `assets`, `check:i18n [-- --ns a,b]`, `check:bundle`, `steam:smoke`, `steam:export`, `store-art`, `export:copy`, `pack:mac` (arm64 dir), `pack:mac:universal`, `pack:win` (x64 dir, cross-built on the Mac without wine), `dist:mac` and `dist:win` (release, `IWBAM_RELEASE=1`), `clean`, `verify` (typecheck, lint, test, build, selftest). `selftest`, `shot`, `build:check` and `test:e2e` build into a private `.out/<id>-<pid>` directory (electron-vite `--outDir`) and delete it; screenshots go to `.shots/<id>/`, coverage to `.coverage/<id>/`, Playwright output to `.pw/<id>/` (`IWBAM_TASK` names the task). Disk is tight (9 GB): delete `dist/` and `out/` after each verification; the universal app is 519 MB.

**11.2 electron-builder.** `dir` targets. Config from research-4 4.6 plus per-platform languages (`mac.electronLanguages: [en, zh_CN]` because macOS folders are named `zh_CN.lproj`; `win.electronLanguages: [en-US, zh-CN]`, keeping en-US because removing it blanks the Windows window; `pack-verify` asserts both), `asarUnpack: node_modules/steamworks.js/dist/**`, `npmRebuild: false`, per-platform `files` negations (platform patterns evaluate before global ones), `mac.x64ArchFiles: '**/*.node'`, no `steam_appid.txt`, no electron-updater, release-only fuses (relaxed if they break the packaged selftest).

**11.3 Signing.** macOS: Developer ID Application, hardened runtime, notarization and stapling; entitlements `allow-jit`, `allow-unsigned-executable-memory`, `disable-library-validation`, `allow-dyld-environment-variables`; no App Sandbox; re-sign the third-party `.node` and `libsteam_api.dylib`; minimum macOS 13. Notarize although one Valve page only suggests it. Windows: unsigned in 1.0 (Valve requires none).

**11.4 SteamPipe.** One app; depots Windows (64-bit) and **one universal macOS depot** (the architecture selector is 32/64-bit only [unverified for 2026]); `SetLive` a `beta` branch first (`default` cannot be set by script). **Upload the macOS depot with steamcmd from a Mac**: zip, Windows-host or GUI uploads flatten framework symlinks and the app dies with "Library not loaded: Electron Framework". steamcmd's macOS bootstrap is x86_64-only (needs Rosetta; a real upload is [unverified]). Install the beta on a clean Mac to verify.

**11.5 CI and versioning.** GitHub Actions, Node 24: ubuntu runs typecheck, lint, test, test:tz, build, check:bundle; macOS and Windows run build, selftest, `pack:*` and the packaged selftest; `release.yml` is manual; macOS artifacts travel as tar (zips drop symlinks). First releases are built and uploaded from the developer's Mac. SemVer; Steam build description `v<version>+<git sha>`.

## 12. Implementation task graph

### 12.0 Standing rules

1. **Waves and ownership.** The tasks of a wave run at once in one working tree and own disjoint paths (Owns; brace groups are expanded in `tasks.json`); a wave of two or more tasks is *parallel*. A path may belong to different tasks in different waves (a T00a stub is replaced by its final owner). Edit only your Owns; read anything; if you need a change in a frozen or foreign file, say so in your final message. This document wins over a task. Agents never `git commit` (T00a makes the first; the orchestrator commits per wave).
2. **Gates in a parallel wave.** The tree is half written, so judge only your own paths: `IWBAM_TASK=<id> npm run check:scope -- <paths>` (type and lint diagnostics inside them; foreign ones are reported, never fixed) and `IWBAM_TASK=<id> npm run test:dir -- <paths>` (tests plus the PLAN 10 coverage gate). Builds (`shot`, `selftest`, `build:check`, `test:e2e`) also compile siblings' unfinished work: on a foreign error path wait 30 s and retry up to 5 times, then continue and report. Single-task waves (0, 7, 8) may run repo-wide `typecheck`, `lint` and `test`.
3. **Forbidden in parallel waves:** `npm run build|pack:*|dist:*|format|clean|verify|typecheck|lint|test:coverage`, `eslint --fix` or `--cache`, repo-wide prettier (use `npx prettier --write <owned paths>`). Output goes only to per-task directories that the tools create and delete (`.out/`, `.coverage/<id>`, `.shots/<id>`, `.pw/<id>`); `out/` and `dist/` belong to T00a, T00b, T24 and the orchestrator.
4. **Code.** TypeScript strict, no `any`, files under about 400 lines, tests colocated as `*.test.ts(x)` named by spec ID, timing assertions only in `*.perf.test.ts` (T22 runs them), no network, injected clocks and ids, no dependence on the host TZ. UI tasks: strings only through i18n keys (en and zh-CN identical; `npm run check:i18n -- --ns <yours>`), the PLAN 10 test ids, the voice of `docs/dev/copy-deck.md`, IME-safe keys from T02, helpers from `@renderer/data/testing`, no edits to `ui/` or `styles/`, a visual self-review with `npm run shot -- "<route>?demo=1" <name>` (not a gate).
5. **Frozen files.** After wave 1: `package.json`, the lockfile, `tsconfig*.json`, `eslint.config.mjs`, `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `scripts/lib/aliases.mjs` (T24 alone edits `electron-builder.yml` and `README.md`). `src/shared` contracts are frozen once the orchestrator has reviewed T01a, except additive edits by T13a, T14a and T22, logged in `docs/dev/contract-log/<task>.md`. Request any other change in your final message; the orchestrator applies it between waves.
6. **Between waves (orchestrator).** Run `tsc -b`, `lint`, `test`, `build` and `selftest`; commit; dispatch fix tasks. After wave 0 read the T00a diff and smoke-check it (dummy tests found in every source tree, CJS preload, `check:scope` filtering, CSP meta tag). After wave 1 read the T01a diff against 5.9 (every Command parses) and freeze it; after wave 2 check that `getDefinitions()` gives 111 definitions, 93 of them `onSteam` (within `RULES.steamAchievementCap`), and that `statsFor` lists 5 stats. After wave 6 run the vertical-slice gate (`build`, `selftest`, the smoke e2e, `shot` of nine demo routes (plan included)) and fix before wave 7. The user's answers (14) are already applied in `RULES` (5.9) and in the tasks below.

Waves: 0: T00a; 1: T00b, T01a; 2: T01b, T02, T03, T04, T05, T06, T07b; 3: T07a, T08, T09, T10, T11, T12, T26; 4: T13a, T13b, T14a; 5: T14b, T15a; 6: T15b, T16, T17, T18a, T18b, T19a, T19b, T20, T21, T27; 7: T22; 8: T23; 9: T24, T25.

Each task full text (description and acceptance) lives in `tasks.json`; this section is the index and must agree with it on ids, waves, needs and Owns.

### Wave 0 (single task)

**T00a - Scaffold, toolchain and repository (foundation)** | needs: none
Owns: `{package.json,package-lock.json,.npmrc,.nvmrc,.gitignore,.editorconfig,.prettierrc.json,eslint.config.mjs,electron.vite.config.mts,vitest.config.mts,playwright.config.ts,README.md}`, `tsconfig{,.node,.web,.core,.test}.json`, `docs/dev/DEPENDENCIES.md`, `steam/app-ids.json`, `scripts/lib/{aliases,build-iso,gates,electron-env,selftest-parse,load-ts}.mjs`, `scripts/{check-scope,test-dir,build-check,selftest,clean,shot,run-tz,test-e2e,pack,make-placeholder-icon,gen-assets,steam-export,steam-smoke,check-i18n,check-bundle,pack-verify,seed-save,gen-store-art,export-copy}.mjs` (the last 14 are stubs for T00b, T09, T24, T15b, T02, T23, T25, T22), `src/main/{index,selftest}.ts`, `src/preload/index.ts`, `src/renderer/index.html`, `src/renderer/src/{main,App}.tsx`, `src/shared/buildInfo.ts`, `tests/{setup-renderer.ts,global-setup.ts,smoke.test.ts}`
Foundation everything else relies on and cannot repair: pins and scripts (no inline env, no `type` field), the single alias source, tsconfigs, vitest projects (node, renderer, perf), typed ESLint with purity rules, the meta CSP, a minimal secure app, the `SELFTEST` schema, isolated builds, `check:scope`, `test:dir` with the gate table, stubs for every other script, then the initial commit. The orchestrator reads this diff.

### Wave 1

**T00b - Dev tooling and packaging check** | needs: T00a
Owns: `scripts/{shot,run-tz,test-e2e,pack,make-placeholder-icon}.mjs`, `scripts/lib/load-ts.mjs`, `electron-builder.yml`, `build/{icon.png,entitlements.mac.plist}`, `e2e/{boot.spec.ts,support/launch.ts}`, `tests/{tz,scripts}/**`
Tooling that replaces stubs: `shot`, `test:tz`, `loadTs`, `test:e2e` with a boot spec, `pack:*` with `electron-builder.yml`, placeholder icon. Verifies `pack:mac`, `pack:win` and the packaged selftest. It alone uses `out/` and `dist/` in wave 1.

**T01a - Shared contracts: types, schemas, IPC, test helpers** | needs: T00a
Owns: `src/shared/{types,constants,result,schema,contract,ipc,steam,ids,edition,testing}.ts`, `src/shared/locales/*/errors.json`, `src/shared/contract.test.ts`, `docs/dev/contract-log/T01a.md`
Transcribes the 5.9 skeleton and adds schemas (5.1 bounds, plan blocks included), `RULES` constants (the Steam caps included), error texts and the shared `testing.ts`; the orchestrator reviews it against 5.9, then the contract is frozen.

### Wave 2

**T01b - Data tables: achievements, stats, ranks, templates** | needs: T00a, T01a
Owns: `src/shared/{achievements,achievementData,stats,ranks}.ts`, `src/shared/templates/**`, `src/shared/tables.test.ts`
`getDefinitions(RULES)` (111 by default, 93 `onSteam`), `statsFor` (5 stats), the 12 ranks and six templates (AI: Math 1,000 h, Computer Science 1,500 h, a 90-minute leaf).

**T02 - Renderer foundation: design system, i18n, router, shell** | needs: T00a, T00b, T01a
Owns: `src/renderer/src/{app,ui,styles}/**`, `src/renderer/src/features/*/index.tsx`, `src/renderer/src/features/timer/TimerBar.tsx`, `src/renderer/src/features/celebrations/CelebrationHost.tsx`, `src/renderer/src/{main,App}.tsx`, `src/renderer/index.html`, `src/shared/i18n/**`, `src/shared/locales/*/{common,nav}.json`, `tests/i18n/**`, `tests/copy-lint.test.ts`, `scripts/check-i18n.mjs`, `docs/dev/copy-deck.md`
Tokens, primitives (DurationField with unit select, IME-safe ComboBox, Undo toast), shell with `HeaderSlots` and `DialogHosts`, hash router with an injectable route table (the `plan` route included), i18n (renderer-only glob loader, `resolveLanguage`), `check-i18n`, `copy-lint`, copy deck. No data layer.

**T03 - Tree domain** | needs: T01a
Owns: `src/core/tree/**`
Pure tree functions returning `Result<DocPatch>`, including delete with `flags.reassign` (plan blocks follow the delete batch), `restoreBatch`, `canStartTimer`, `fillUnplanned`, `distributeEvenly`.

**T04 - Time domain: days, credit, sessions, streaks** | needs: T01a
Owns: `src/core/time/**`
`days.ts` (with `wallToEpoch`), `tz.ts`, `credit.ts` and `streaks.ts` (both read `RULES`), `sessions.ts` (with the running-timer interval), `plan.ts` (plan supply with the live segment, allocation, `planStatus` and kept days, 5.10).

**T05 - Timer state machine** | needs: T01a
Owns: `src/core/timer/**`
Pure `step()` with effects, `applyTick`, `recoverFromFile`, `toView`, `reservedInterval`, a `Clock` and a fake clock.

**T06 - Sync: merge, repair, migrations, CSV** | needs: T01a
Owns: `src/core/sync/**`, `tests/fixtures/saves/**`
`applyEntity`, `mergeSaves`, `repair`, the rewritten `assertNoLoss` (all covering plan blocks), migrations, checksum, CSV, `planJsonImport`.

**T07b - Platform utilities: paths, logger, FsPort, atomic writer** | needs: T01a
Owns: `src/main/platform/**`
Paths, rotating logger, `FsPort` with `NodeFs` and a two-layer `MemFs` (crash, torn write, faults), `writeFileAtomic`, gzip backups, pruning.

### Wave 3

**T07a - Steam adapters and service** | needs: T01a, T01b
Owns: `src/main/steam/**`
Mock, Real (injected loader, synchronous `init`, `restartIfNeeded`, `cloud`) and Offline adapters, `createAdapter`, `SteamService` (retries, reverse reconcile, unlock queue, stat pushes, clock check; `onSteam` definitions only); no reset method.

**T08 - Feel engine: celebration director, audio, particles** | needs: T01a, T01b
Owns: `src/core/celebration/**`, `src/renderer/src/{audio,feel}/**`
Pure `planCelebration` (tiers from 7.4, ladder merges); `AudioEngine` with synthesized cues, `ParticleSystem`, `Confetti`, `useReducedMotion`.

**T09 - Visual kit and asset generator** | needs: T01a, T01b, T02
Owns: `src/renderer/src/visuals/**`, `steam/art/achievements/**`, `scripts/gen-assets.mjs`, `build/icon.png`
Pure SVG builders with React wrappers (RankSigil, Medal, Flame, Bonsai, TreeGraph, HourMosaic) taking a resolved palette; `gen-assets` writes the icon and 222 achievement PNGs (all 111 definitions, in-game-only ones included).

**T10 - Progress domain: benchmarks, ranks, metrics, achievements, stats** | needs: T01a, T01b, T03, T04
Owns: `src/core/progress/**`, `tests/fixtures/timelines/**`
Benchmarks, ranks, `computeMetrics(..., rules)` (20 metrics, the plan ones through the T04 plan functions), `evaluate`, stats and projection, golden timelines.

**T11 - Persistence repository** | needs: T01a, T06, T07b
Owns: `src/main/persistence/**`
`Repository.open` with load order and fallbacks, guarded foreign-file fold, debounced saves with `flushSync`, compare-before-write, backups, `preDestructiveBackup`, `device.json`, export/import I/O.

**T12 - Timer service** | needs: T01a, T05, T07b
Owns: `src/main/timer/**`
`TimerService`: 1 Hz tick, 15 s heartbeat, recovery, `PowerPort`, keys-only `NotificationPort` (`TIMER_MESSAGE_KEYS`), `createClock`, start-while-running, `reservedInterval`.

**T26 - Plan domain: block commands, repeats, overlaps** | needs: T01a, T03, T04
Owns: `src/core/plan/**`
Pure `plan.*` command functions (create, update, delete, restore, createRepeated, deleteBatch) with the 2.8 validation (restore refuses past the limits) and the inverse commands for Undo, plus `expandRepeat`, `weekdayOf` and `findOverlaps`.

### Wave 4

**T13a - Store: command execution and the progress pipeline** | needs: T01a, T01b, T03, T04, T06, T10, T26
Owns: `src/core/store/**`, `src/shared/{contract,types,constants,steam,result,ipc}.ts` (additive edits only, logged), `docs/dev/contract-log/T13a.md`
`createStore` with `execute(cmd, env?)` (`plan.*` included), `Applied` (with `undo`), `commitTimerSegment`, `mergeIn`, `reconcileDerived` and the pipeline (silent baseline rank marks, the plan line of the `ChangeSummary`). Gate: routing table, HOURS and TOTAL_HOURS ladders to 100 h, the dense streak ladder, plan unlocks, GLD-03, TMR-09a, UST-01, UST-02. Owns the final contract files (additive edits).

**T13b - Deterministic demo world** | needs: T01a, T01b, T03, T04
Owns: `src/core/demo/**`
`createDemoWorld({lang, now, scale})`: a deterministic `DocState` without unlocks, 3 masteries, about 400 nodes, 18 months, ids `demo-m1..m3`, about 20 plan blocks around `now`, a 20k scale and a sentinel string.

**T14a - View models** | needs: T01a, T01b, T03, T04, T10, T26
Owns: `src/core/views/**`, `src/shared/views.ts`, `docs/dev/contract-log/T14a.md`
Pure view builders typed by `@shared/views` (written here): home, header, mastery, tree, mosaic, log, stats, achievements (ladder groups, in-game-only flags), benchmarks, results (with the plan line), `todayPlanView`, `planView` and `nodePlanView` (rows with `status`; `live` for a running timer) and `nodePickerView`.

### Wave 5

**T14b - Renderer data layer, memory transport and test harness** | needs: T01a, T02, T05, T13a, T13b, T14a
Owns: `src/renderer/src/{data,dev}/**`, `src/renderer/src/app/providers.tsx`, `src/renderer/src/main.tsx`, `docs/dev/contract-log/T14b.md`
`electronTransport`, mirror, `CoreProvider`, hooks, intent bus (including `planEditor`); the memory transport over the real Store with an in-memory timer driver; `data/testing.ts` (`createTestCore`, `renderWithCore`, axe helper); `main.tsx` transport selection with demo precedence and a droppable release branch.

**T15a - IPC handlers and preload** | needs: T01a, T07a, T07b, T11, T12, T13a
Owns: `src/main/ipc/**`, `src/preload/**`
`registerIpc(deps)` with zod-validated handlers and the 4.4 routing (`plan.*` to the Store, never durable), durable flush before reply, pre-destructive backup before cascade delete, `data:*` and `system:*` behind ports, sender checks, broadcasts; the preload implementing `IwbamApi`. Shared contract files are read-only here.

### Wave 6

**T15b - Main process boot, window, security and selftest** | needs: T01a, T07a, T07b, T11, T12, T13a, T14b, T15a
Owns: `src/main/app/**`, `src/main/{index,selftest}.ts`, `scripts/steam-smoke.mjs`, `e2e/smoke.spec.ts`, `e2e/support/**`, `src/shared/locales/*/main.json`
Boot order (paths, `restartIfNeeded`, lock, ready, AUMID), service wiring, window, menu, security, quit handling, `main.json` with the main-side i18n and `NotificationPort`, extended selftest, `steam:smoke`, e2e smoke.

**T16 - Home and onboarding** | needs: T02, T09, T14a, T14b
Owns: `src/renderer/src/features/{home,onboarding}/**`, `src/shared/locales/*/{home,onboarding}.json`
Home (header ChainBadge slot, at-risk invitation, daily ring, Today's plan strip, Continue, cards, first-run redirect) and the onboarding wizard with the first-run script of 8.1.

**T17 - Masteries list and mastery workspace** | needs: T02, T09, T14a, T14b
Owns: `src/renderer/src/features/{masteries,mastery}/**`, `src/shared/locales/*/{masteries,mastery}.json`
Masteries list and workspace: Outline ARIA tree with an explicit keyboard map, side panel (DurationField, Fill unplanned, Distribute evenly, move, archive, delete whose Undo restores hours, Schedule this with the node's next blocks), allocation bar, Graph and Mosaic tabs.

**T18a - Timer bar, node picker and prompts** | needs: T02, T08, T14a, T14b
Owns: `src/renderer/src/features/timer/**`, `src/shared/locales/*/timer.json`
Timer bar: searchable node picker, mode, Start/Pause/Stop, switch-on-start, and the prompt, slept, recovered, goal-reached and missing-time dialogs.

**T18b - Log, manual entry and prior experience** | needs: T02, T14a, T14b
Owns: `src/renderer/src/features/log/**`, `src/shared/locales/*/log.json`
Log page plus the manual-entry (`wallToEpoch`, RULES-driven warning) and prior-experience dialogs hosted by `features/log/host.tsx`.

**T19a - Achievements page** | needs: T02, T09, T14a, T14b
Owns: `src/renderer/src/features/achievements/**`, `src/shared/locales/*/achievements.json`
Achievements page: ladders as earned rungs plus the next one, in-game-only marks, hidden entries, progress from `highWater`, Steam sync labels.

**T19b - Celebrations and Results screen** | needs: T02, T08, T09, T14a, T14b
Owns: `src/renderer/src/features/{celebrations,results}/**`, `src/shared/locales/*/{celebrations,results}.json`
CelebrationHost (T1 toast to T4 grand, Digest, Reduce Motion, Quiet) and the Results screen with the plan line and `resultsMode`.

**T20 - Benchmarks and Stats** | needs: T02, T09, T14a, T14b
Owns: `src/renderer/src/features/{benchmarks,stats}/**`, `src/shared/locales/*/{benchmarks,stats}.json`
Benchmarks page and editor (Steam yes/no reasons, linked HOURS rung) and Stats (heatmap, bars, averages, Road to 10,000, projection limits).

**T21 - Settings, Data, Honest Page and About** | needs: T02, T14a, T14b
Owns: `src/renderer/src/features/{settings,honest,about}/**`, `src/shared/locales/*/{settings,honest,about}.json`
Settings (incl. Results mode), the Steam dot header slot, banners, the Honest Page (credit text from `RULES`, plan and in-game-only notes) and About.

**T27 - Plan page and plan editor** | needs: T02, T14a, T14b, T26
Owns: `src/renderer/src/features/plan/**`, `src/shared/locales/*/plan.json`
Plan page (agenda, check-off, Start timer, Undo, Move to today) and the `planEditor` dialog host with repeat, overlap warning and series delete.

### Wave 7 (single task)

**T22 - Integration, polish, accessibility, performance and review pack** | needs: T15b, T16, T17, T18a, T18b, T19a, T19b, T20, T21, T27
Owns: `src/**`, `tests/{a11y,integration}/**`, `docs/dev/{PERF.md,contract-log/T22.md}`, `docs/release/{REVIEW.md,zh-CN-review.csv}`, `docs/release/review/**`, `scripts/export-copy.mjs`
Alone in wave 7 with repo-wide gates: integration, a11y and contrast, `test:perf` numbers in `PERF.md`, the zh-CN review CSV and the review pack (26 screenshots, try-this script).

### Wave 8 (single task)

**T23 - End-to-end tests and selftest scenarios** | needs: T22
Owns: `e2e/**`, `tests/seed/**`, `scripts/seed-save.mjs`, `src/main/selftest.ts`
Alone in wave 8: `seed-save`, nine Playwright scenarios (first-run budget, Chinese typing, a plan block) and the extended selftest (100 h, offline queue, kill-and-reload, UST-01, UST-02, in-game-only rungs never sent).

### Wave 9

**T24 - Packaging, SteamPipe, CI and release docs** | needs: T22, T23
Owns: `.github/**`, `steam/*.tmpl`, `steam/README.md`, `scripts/release/**`, `scripts/{check-bundle,pack-verify,steam-export}.mjs`, `electron-builder.yml`, `build/entitlements.mac.plist`, `README.md`, `docs/dev/{PACKAGING,CI}.md`, `docs/release/{CHECKLIST,STEAMWORKS,SIGNING,WINDOWS}.md`
Finalizes PLAN 11: builder config with fuses and notarize env, `pack-verify`, `check-bundle`, `steam-export` (93 rows, cap guard on `RULES.steamAchievementCap`, rehearsal flags), VDFs, steamcmd upload, workflows, the human checklist with the cap-lift procedure. It alone uses `out/` and `dist/` in wave 9; adds docs only.

**T25 - Optional: store art and store page drafts** | needs: T09, T22
Owns: `scripts/gen-store-art.mjs`, `steam/art/store/**`, `docs/release/{store-page.en.md,store-page.zh-CN.md,screenshots.md}`
Optional, cut first: capsule candidates at Steam sizes from the procedural art, 16 screenshots, and EN and zh-CN store text drafts. Nothing is uploaded without review.

## 13. Risks and mitigations

- **Real Steam behavior is unverified** (init, activate, stats, cloud on a live client): adapter isolation, read-only `steam:smoke`, a `beta` branch on our own App ID before the store page, the Pipelab alias, the ffi-node escape hatch.
- **Schedule:** onboarding is the critical path (6-8 weeks); start paperwork now, develop on App ID 480 and the mock.
- **Windows never runs on this Mac (95% of Steam users):** `windows-latest` CI, Windows smoke tests after wave 1 and T22, a clean Windows 11 beta test. **macOS signing, notarization, symlinks:** build and upload on a Mac with steamcmd, `pack-verify`, a beta install on a second Mac.
- **Data loss is the worst bug:** verified atomic writes, fsync-before-reply, backups, quarantine, a property-tested merge with a conservation guard, an export button.
- **Scope and integration:** tiers and cut order (2.1), the reviewed 5.9 skeleton, disjoint ownership, scoped gates and private build directories (12.0), tests between waves.
- **Quality gaps:** human review of procedural art before store art; zh-Hans readers are about 31% of Steam users, so Chinese wording and IME input are tested early (T02, T23) and the user proofreads the review CSV (native editor, else disclose); trademark search for the name.
- **Steam policy:** type Game with real systems (review fails unimplemented ticks), AI-localization disclosure, 100-achievement cap (93 used at launch; 18 more rungs are in-game only until the cap lifts, 7.8).
- **Playtime and refunds:** Steam counts process time, so the app quits with its window and the FAQ says Steam hours are not practice hours. **Footprint** (300-520 MB): claim only offline, no account, no telemetry.

## 14. Decisions for the user

**Answered 2026-10-04 (binding; applied in 2.8, 5.9, 5.10, 7.4 and 12).**
1. **Stack.** Electron + React + TypeScript, as planned. The consequences stand: no Steam overlay or Steam-native pop-up on either OS (we draw our own toast), a 300-520 MB install, a Windows build that has never run.
2. **Streaks.** Rest Tokens stay on (`RULES.restTokens`: 1 per 6 practice days, cap 3; a token covers a missed day without adding length, so a 100-day chain can span about 116 calendar days; a practice day is 15 minutes). The streak achievements are dense (65 rungs, 7.4); Valve's cap of 100 makes the 18 rungs above 1,000 days in-game only at launch (93 on Steam; 7.8).
3. **Hour achievements.** Both ladders: `HOURS_N` on the best single mastery and `TOTAL_HOURS_N` on all masteries together, the same 12 thresholds; the `hoursScope` switch is gone.
4. **"Plans to the minute".** Both: minute budgets on every node and scheduled plan blocks in 1.0 (2.8, 5.10), with two achievements inside the cap.

**Defaults that stand** (change in the named place): counted time is the timer plus manual entries up to 72 h old and 12 h long, everything else moves rank and charts only (`RULES.credit`); credit cap 16 h per day (`dayCapSec`); daily target 30 min (`DEFAULT_DAILY_TARGET_MIN`); price $9.99 with a free demo in 1.1 (decide by 15 Dec: Next Fest 22 Feb - 1 Mar 2027 needs registration by 10 Jan 2027, else June 2027); zh-CN is an AI draft: the user proofreads `docs/release/zh-CN-review.csv`, a native editor reviews it before launch, else the store page discloses it; Apple Developer Program now, Windows unsigned at launch; bonsai as hero visual (cut first); no tray, mini timer, hotkey or reminders in 1.0.

**Irreversible after release:** the App ID, the folder name `IWannaBeAMaster`, the Cloud path, achievement API names and, once published, their texts. Confirm the final developer or company name before T24; `RULES` must be final before the Steamworks entry (15.2).

## 15. Post-coding checklist for the human

1. **Today:** Steamworks account, $100 fee, identity, bank, tax; Apple Developer Program; trademark search; a Windows 11 PC or VM. Create the app (type Game), put its App ID in `steam/app-ids.json`, run `npm run steam:smoke` with Steam open. **Windows smoke 1** right after wave 1: copy the `pack:win` folder to Windows and check that the window opens, Chinese typing works and the selftest passes; **smoke 2** after T22.
2. **Configure** per 7.8 with `RULES` final: enter the 5 stats and 93 achievements by hand from `npm run steam:export` (most of a day), upload the icons of the sheet rows from `steam/art/achievements/` (256x256 recommended [unverified]; the folder holds the 93 pairs of the sheet rows), bind progress stats, **Publish**; then Cloud, redistributable, depots, launch options, Mac icon (half a day).
3. **Proofread the Chinese** in `docs/release/zh-CN-review.csv`; a native editor before launch, else disclose AI localization. Try Chinese IME typing in titles on Windows by hand.
4. **Build:** `node scripts/release/build-mac-release.mjs` (universal app: sign, notarize, staple; `npm run dist:mac` is only the arm64 release-mode dir) and `npm run dist:win`; upload both depots to `beta` with steamcmd from the Mac.
5. **Test from `beta`** on a clean Mac and a Windows 11 PC: launch from Steam, unlock, offline then online sync, force-quit with a running timer, Cloud sync between machines. To repeat unlock tests use the Steam console (`reset_all_stats <appid>`, `achievement_clear <appid> <API_NAME>`) and delete the local save; the app has no reset code.
6. **Store page** (research-1 section 6 assets; T25 drafts and capsule candidates if it ran), content survey, prices; submit page and build (about 7 business days each), Coming Soon public 2+ weeks, then Release; then v1.0.1 and v1.1 with the demo.
7. **Later: lift the achievement cap** once Steamworks allows more than 100: the procedure in 7.8 (two `RULES` literals, then the 18 entries).

## 16. Review-round changelog

N orchestrator notes, TECH and REQ critiques, D the user's answers: A accepted, M modified, R rejected.

- **N1a/TECH-01 M:** parallel waves judge only owned paths via `check:scope` (tsc with `--composite false --incremental false`, because `--noEmit` alone still writes tsbuildinfo); `tsc -b` stays the orchestrator's gate.
- **N1b-c/TECH-02 A:** private `.out/<id>-<pid>` builds through electron-vite `--outDir` (no new env var), `.coverage/<id>`, `.shots/<id>`, `.pw/<id>`, no ESLint cache.
- **N2/TECH-08 A:** T15b owns `main.json` and the main-side loader; T12 gets a keys-only `NotificationPort`; the glob loader moves to the renderer.
- **N3/TECH-03 M:** ten waves; T14 split so the data layer (T14b) follows T13a/T13b/T14a; the memory transport owns an in-memory timer.
- **N4/TECH-07 A:** T00, T01, T07, T13, T14, T15, T18 split in two: 33 tasks.
- **N5 A:** each acceptance command is owned in an earlier or the same task.
- **N6/TECH-11 M:** one `RULES` object (5.9); HOURS_10000 stays per mastery; separate `STAT_TOTAL_MIN`.
- **TECH-04 A:** 5.9 contract skeleton, reviewed after T01a.
- **TECH-05 A:** `assertNoLoss` = id survival plus value fidelity; replace and restore exempt.
- **TECH-06 A:** T00a checklist (aliases, vitest projects, defines, TZ, no `type` field, meta CSP); tsconfigs do not reference each other.
- **TECH-09 A:** synchronous `init` with an injected loader, `restartIfNeeded`, `cloud()`, slower drain above 3 queued.
- **TECH-10 M:** `demo=1` beats the bridge; `IWBAM_START_HASH`; sentinel strings (minification mangles names) prove release bundles exclude demo code.
- **TECH-12 M:** gate table, perf tests in their own project run by T22; T22 may fix any tree (alone in its wave).
- **TECH-13 A:** STK-04, GLD-03 to T13a, MRG-06 and file IO-01 to T11, RankUp wording, STM lines.
- **TECH-14 A:** `flags.reassign` so Undo restores hours.
- **TECH-15 A:** `env.timer`, `TimerGuard`, start-while-running, routing table.
- **TECH-16 A:** header slots, `cloud` status, first-run redirect, `benchmark.restore`, `node.archive {archived}`.
- **TECH-17 A:** launchers instead of inline env, env scrub.
- **TECH-18 A:** frozen-file list, `ipc.ts` to T13a, T24 adds docs only.
- **TECH-19 M:** TZ UTC default plus `wallToEpoch` with injected offsets.
- **TECH-20 A:** T02 in wave 2 with an injected route table.
- **TECH-21 A:** zod bounds (5.1).
- **TECH-22 A:** per-platform `electronLanguages`.
- **TECH-23 M:** selftest `ok` means the check passed; init reports `initialized` separately.
- **TECH-24 A:** `senderFrame` null check, AUMID, boot order, `sessionData`.
- **TECH-25 A:** polyfills in T00a, helpers in T14b.
- **TECH-26 A:** stop rule after 5 failures.
- **TECH-27 A:** orchestrator review points (12.0).
- **REQ-01 M:** keep stack (with overlay disclosure), streak and hours; replace "which time counts" by "plans to the minute"; counted time becomes a stated default.
- **REQ-02 M:** reading stated; blocks stay 1.1 unless answer 4 says otherwise (it did: D4).
- **REQ-03 A:** Steam-fixed-list note, HOURS-rung note (T20), streak benchmarks to 1.1.
- **REQ-04 A:** `GoalNode.origin`, ALL_ACCOUNTED rule, texts.
- **REQ-05 A:** plural-correct texts, DAY_ONE 900 s.
- **REQ-06 A:** zh-CN wording fixes.
- **REQ-07 A:** rank names.
- **REQ-08 M:** 25-term glossary, copy deck, plural categories, zh* fallback, suffix stripping, review CSV exported by T22 (before packaging).
- **REQ-09 A:** IME-safe keys, NFKC and CJK units.
- **REQ-10 A:** echo, unit select, fill and distribute.
- **REQ-11 M:** first-run script, silent baseline marks, AI numbers asserted, daily pace 30.
- **REQ-12 M:** searchable picker yes, compact timer no (1.1).
- **REQ-13 M:** `resultsMode`, 50-year cap, gentle copy yes; reminder (needs a resident process) and 12 h cap no.
- **REQ-14 M:** optional T25 (capsules, store drafts), cut first.
- **REQ-15 A:** Windows smoke tests, CJK path tests, Steam console resets.
- **REQ-16 A:** assumptions in 14.
- **REQ-17 R:** demo stays 1.1.
- **REQ-18 A:** UST-01.
- **REQ-19 M:** new cut order, review pack by T22, vertical-slice gate.

**Amendment after the user's answers, 2026-10-04:**

- **D1 A:** stack unchanged.
- **D2 M:** Rest Tokens unchanged; 65 streak rungs (STREAK_14 became 15), 19 named, most small rungs a T1 toast; the 18 above 1,000 days are in-game only (`onSteam`, `RULES.steamStreakMaxDays`) under Valve's cap: 93 on Steam, cap-lift procedure in 7.8.
- **D3 A:** `HOURS_N` per mastery and `TOTAL_HOURS_N` in total; `RULES.hoursScope` and `hoursSec` removed; `STAT_TOTAL_MIN` active (5 stats).
- **D4 A:** plan blocks in 1.0 (2.8, 5.10): `PlanBlock` in schema 1, six `plan.*` commands, an allocation that never counts a logged second twice, Today strip, Plan page, Results line, `PLAN_FIRST` and `PLAN_DAY_KEPT`; glossary plus 计划块 and 今日计划.
- **Structure:** T26 (plan commands) and T27 (Plan page) added, T19 split into T19a and T19b: 36 tasks.

**Finalization after an independent verification, 2026-10-04** (V1-V9 of the verifier; all accepted, V2 and V5 modified):

- **V1:** the Steam cap is a named literal, `RULES.steamAchievementCap` (100), read by `steam:export` and a T01b test; lifting the cap changes two literals (`steamStreakMaxDays`, `steamAchievementCap`); `--streak-max` rehearses it, `--cap` tests the guard.
- **V2 M:** the UI allocation serves checked-off blocks after the open ones, so a hand check-off never starves an open block (PLN-07); a grant is limited by the block's node and every ancestor, because a checked child served after an open parent would otherwise count the parent's minutes twice (found by simulation).
- **V3:** `plan.restore` answers PLAN_LIMIT past the limits; the node Undo (`restoreBatch`) is exempt; the T26 property covers single-state sequences.
- **V4:** `planStatus` (T04) is the one rule for Done / In progress / Planned / Not done; the plan views carry `status`.
- **V5 M:** plan bars follow a running timer: views take an optional `live` segment (UI supply only, never `creditedOnly`); `TimerView.startedAt` and `elapsedSec` are defined as the open segment's (5.9).
- **V6:** each block row or card root carries `plan-block-<id>` (T16, T27).
- **V7:** `test:tz` also reruns `src/core/plan` (T00b, 10).
- **V8:** UST-01, UST-02 and the T27 repeat example made runnable at their wave (ledger order instead of the Steam service, `ChangeSummary.plan` instead of the Results screen, a Monday start for 12 blocks).
- **V9:** the Chinese plan was rewritten to match this version.
