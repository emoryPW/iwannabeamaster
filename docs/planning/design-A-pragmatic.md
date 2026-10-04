# I Wanna Be A Master - Plan A (Pragmatic Shipper)

Lead architect A, 2026-10-04. Angle: lowest technical risk and the fastest polished Steam v1.0 that still satisfies every explicit request. Tasks cite sections as "PLAN section 5.2". The reports `docs/planning/research-1..4` stay normative for edge cases (test IDs, pseudo-code) except where section 2.8 overrides them.

## 0. Summary

Ship a Steam **Game** for Windows x64 and macOS (universal) as an Electron 44 app (electron-vite 5, Vite 7, React 19, TypeScript 6). All rules live in a pure TypeScript core (`src/core`) tested headlessly. The Electron main process owns the data (a Store executing typed commands, one atomic JSON save per device, other devices' Steam Cloud files merged by union), the renderer mirrors patches, and Steam is reached through a `SteamAdapter` (steamworks.js 0.4.0 in real builds, a mock everywhere else). v1.0 contains every explicit request: choose a mastery, count hours by timer or manual entry, track progress, user-defined benchmarks, 35 Steam achievements including 100/200/300 hours and 100/200/300-day streaks, an 8-level goal tree with minute-precise budgets under a fixed 10,000-hour root, Windows and Mac. Anything not cheap, data-driven and isolated is v1.1 or later.

The five decisions that matter most:

1. **Electron + steamworks.js behind an adapter.** The only stack whose Windows and macOS packages, Steam binding and tests were all verified on this Mac (research-4). Tauri, Godot and Unity are rejected (section 3).
2. **Main process owns the document; the pure core owns the rules.** One generic `dispatch(Command)` IPC, patches back. A renderer crash cannot lose hours, and every rule is unit-testable without Electron or Steam.
3. **Simple, honest integrity.** Sessions in seconds, targets in minutes. Timer time and manual time up to 72 h old is "credited"; older, imported and prior-experience hours move progress only. Steam unlocks are a sticky ledger synced offline-first.
4. **Disciplined scope.** 35 achievements, 12 ranks, derived Rest Tokens. Tray/mini-timer, idle detection, split, Trash UI, weekly review, Rich Presence, Pomodoro, demo and a third language are v1.1+ (section 2.1).
5. **Boring release path.** The macOS universal depot is built, signed, notarized and uploaded with steamcmd from a Mac; the Windows folder is cross-built on the Mac and smoke-tested on real Windows. Steamworks onboarding (6-8 weeks) is the critical path and starts today.

## 1. Product vision, pillars, positioning

**Vision.** A cozy, offline long-game for people who want to master one thing. EN tagline: "Everyone says it takes 10,000 hours. Find out, one honest hour at a time." ZH: "都说一万小时成就大师。那就从第一小时开始。"

**Pillars.** (1) Long game: one yardstick, 10,000 h, for every goal. (2) Your tree: minute-precise budgets and your own benchmarks. (3) Honest: an Honest Page and visible credit rules. (4) Gentle: Rest Tokens, no guilt copy, no default notifications. (5) Light and private: no account, no telemetry, nothing runs while idle.

**Players.** Self-learners (students, developers, musicians, language learners, artists), Windows first and Mac second; English and Simplified Chinese (31% of Steam users).

**Steam positioning.** Type **Game** (all 24 comparables are typed Game; Valve's non-game list excludes trackers). Genres Casual, Indie, Simulation. Tags: Utilities, Time Management, Cozy, Relaxing, Casual, Indie, Singleplayer, Education. Features ticked: Achievements, Stats, Cloud only (no overlay, no Rich Presence, so every ticked feature works in build review). Price **$9.99** one-time (about 15% launch discount; CNY 33-38); no DLC in 1.0, later cosmetic-only. Naming risk: "I Wanna Be..." collides with the I Wanna Be the Guy fangame family; use utility tags, a descriptive short description ("10,000-hour mastery tracker") and a trademark search before paying for capsule art.

## 2. Feature specification

### 2.1 Scope tiers

- **v1.0 (Steam launch):** everything in sections 2.2-2.7 plus 35 achievements with own toast, mock adapter and offline queue, Steam Cloud, JSON/CSV export and JSON import, backups, EN + zh-CN, light/dark, accessibility basics, Honest Page and Credits.
- **v1.1 (0-3 months):** free demo (needed before Next Fest registration on 10 Jan 2027), mini timer window/tray/hotkey, Pomodoro, idle detection, session split, Trash UI, Vacation mode, weekly review, drag-reparenting, zh-Hant/ja/ko, Rich Presence, server-time check, bonsai skin, more templates and achievements.
- **Later:** Workshop templates, friends view, Linux/SteamOS, cosmetic DLC. **Never:** leaderboards, paid freezes or boosts, loot boxes, forced accounts, ads, telemetry.
- **Cut order if late:** Rest Tokens, graph view, heatmap, templates beyond AI, sound; each sits behind one module.

### 2.2 Masteries and goal tree (decisions 3 and 4)

- **Many masteries** (<= 20 live). A mastery is a tree whose root has `targetMin = 600,000` (10,000 h), immutable. Root fields: title, color, optional "why" note (shown at rank-ups). Created from a template or blank.
- **Limits:** depth <= 8 (root = 0), <= 100 live children per node, <= 1,000 live nodes per mastery, title <= 80 chars, note <= 2,000.
- **Targets:** integer minutes >= 1 at any depth, edited as hours + minutes. Hard: child <= parent, and a parent cannot drop below its largest child. Soft: children may sum above the parent (warning badge, never blocks); a shortfall shows as a hatched "Unplanned" segment. New-child default = `min(6000, max(1, unplanned))`.
- **Logging** on any live, non-archived node (parents and root included); `rolled = own + sum(rolled(children))`. Progress is uncapped (bars clamp, labels show the true %); a node is "cleared" at >= 100% but nothing locks; `doneAt` is an optional check-off that never changes hours.
- **Structure edits:** add, rename, retarget, reorder (up/down), move (picker dialog, same mastery only, cycle/depth/child-limit checks), archive (hidden, hours still count, no new timers).
- **Delete never silently loses hours.** Default **Reassign**: the node and its sub-goals are removed and every session in the subtree moves to the deleted node's parent, so ancestor totals do not change. **Delete with hours** needs the typed title and first writes a `pre-destructive` backup. Both tombstone, so a Trash view is cheap later.
- **"Plans to the minute":** any sub-goal can carry a minute-sized budget and a note (AI > Math 1,000 h > Linear algebra 250 h > "Chapter 3 exercises" 90 min). A calendar of scheduled blocks is not in 1.0 (question 10).

### 2.3 Time capture (decision 5)

- **One global stopwatch timer.** Optional session goal (25/45/60/90 min or custom) gives a chime and toast; the timer keeps running. Switching node = stop + start. Pause, sleep and stop commit the segment as a Session, so each session is one contiguous interval; segments under 60 s are discarded. Pomodoro is v1.1.
- **Crash safety:** fsynced `timer.json` on start/pause/resume and every 30 s. On launch a running file is committed at its last heartbeat (at most 30 s lost, `flags.recovered`, idempotent because `Session.id = segmentId`) and a notice offers "Resume on the same goal". Never auto-resume.
- **Clocks:** elapsed accumulates monotonic deltas guarded against wall-clock edits (`applyTick`, research-3 section 3). `powerMonitor` suspend commits up to the suspend instant and pauses ("Paused while your computer slept"); a tick gap over 120 s with both clocks advancing pauses as `gap`; screen lock does not pause. `powerSaveBlocker('prevent-app-suspension')` runs while timing (stops macOS App Nap).
- **Forgotten timer:** after 120 min of a segment (`promptAfterMin`), then hourly, "Still practicing?" (in-app plus OS notification). Unanswered for 10 minutes: commit up to the moment the prompt appeared, stop, and offer "Add the missing 0:42" (a manual entry, full credit). Hard cap 12 h. **No idle detection in 1.0**: much practice (instrument, book, whiteboard) happens away from the keyboard.
- **Manual entry:** node, start date/time, duration, note; 60 s <= duration <= 12 h; not in the future (+60 s); no overlap with any timer/manual session or the running timer. **Prior experience** ("I already have N hours") creates a `baseline` session (no interval, progress only).
- Note and node are always editable; time edits revalidate; delete tombstones. No split in 1.0.

### 2.4 Days and streaks (decision 6)

- **Day:** each session stores `tzOffsetMin` (minutes east of UTC at its start), so travel or a system zone change never rewrites history. `dayKey = date(startedAt + offset - dayStartHour)`, default `dayStartHour = 4` (0-6). Sessions split exactly across day boundaries (`splitByDay`, research-3 section 4). Domain code is integer math: no tz database, no `Temporal` (absent in Node 26). A DST change inside one session shifts a boundary by at most an hour. Manual times are typed as local wall time and converted at the UI edge (a nonexistent spring-forward time resolves forward, an ambiguous time takes the earlier instant).
- **Practiced day:** >= `minPracticeMin` credited minutes across all masteries (default 15, range 10-120; the floor keeps Steam streaks meaningful); credited time per day is capped at 16 h.
- **Scopes:** the global streak drives the header and Steam; per-mastery streaks (same function over that mastery's time) show on the mastery page.
- **Rest Tokens (derived, nothing stored):** every 7th practiced day of a chain earns a token (cap 2). A missed day consumes a token, keeps the chain alive and adds nothing to its length. Too few tokens break the chain and reset tokens to 0. No purchases, no guilt modal; after a break: "Welcome back. Your best (N days) is still yours."
- **Steam:** no manual or paid freezes (Vacation mode is v1.1). The Steam streak stat is the longest chain ever (practiced days only), so bridged days never inflate it, and later edits never revoke an unlock.

### 2.5 Credit and integrity (decision 7)

| Source | Progress, ranks, benchmarks | Streak, daily goal | Heatmap, projection | Steam |
|---|---|---|---|---|
| timer | yes | yes | yes | yes |
| manual, ended <= 72 h ago | yes | yes | yes | yes |
| manual older, CSV import | yes | no | yes | no |
| prior experience (baseline) | yes | no | no | no |

- Credit (`full` or `progress`) is decided at write time. Per-entry cap 12 h; credited time per mastery-day and global day <= 16 h (applied at evaluation, raw data untouched). A timer commit overlapping an existing session (clock rollback, merge) is kept as `progress` with `flags.overlap`; future-dated sessions earn nothing until time catches up. Worst case on day one: 3 days x 16 h = 48 h, below the first 100 h step. Threat model: honest mistakes and casual inflation; the save file is user-editable and tamper-proofing is a non-goal.
- **Unlock ledger** is grow-only and sticky: deleting sessions never removes an unlock, in the app or on Steam. The UI shows "Earned on <date>" and, if the live metric later fell, a quiet "history edited" note. Re-crossing never re-unlocks. The 10,000 h capstone counts credited hours only, so prior experience alone can never earn it.

### 2.6 Benchmarks (decision 8)

- A benchmark is `{nodeId, label <= 60, thresholdMin in [1, node.targetMin], optional targetDate >= today at creation}`; hours-based, up to 20 per node.
- **Detection** runs after every mutation that can change totals (session add/edit/delete, node move/delete, merge, import): `reached = rolledSec >= thresholdMin * 60`. The first crossing sets `reachedAt` and emits `BenchmarkReached`; several in one mutation coalesce into one toast; merge/import show only a quiet badge.
- **Not sticky** (unlike Steam): if hours are later deleted, `reachedAt` clears silently and a re-crossing notifies again.
- **Status** (derived): reached, upcoming, overdue (`targetDate < today`, not reached); required pace = `ceil(remainingMin / daysLeft)` min/day.
- **Steam:** benchmarks are user data while achievements are fixed in Steamworks, so there is no 1:1 mapping; OWN_YARDSTICK, BENCHMARK_BEATEN and BENCH_5 reward using the feature.

### 2.7 Ranks, daily goal, projection, templates

- **12 ranks** per mastery by rolled hours (prior experience included): 0 Newcomer 初出茅庐; 10 Curious 初窥门径; 50 Learner 渐入佳境; 100 Apprentice 小有所成; 250 Practitioner 登堂入室; 500 Journeyman 驾轻就熟; 1,000 Adept 融会贯通; 2,500 Expert 得心应手; 5,000 Veteran 炉火纯青; 7,500 Virtuoso 登峰造极; 9,000 Luminary 出神入化; 10,000 Master 大师. After 10,000 h the mastery turns gold and keeps counting ("Master +N h"). The ceremony plays only when a local timer commit or manual entry crosses a threshold.
- **Daily goal:** default 60 min (15/30/60/120/custom), a ring on Home, separate from the streak threshold.
- **Projection** (after >= 7 practiced days in the last 30): rate = 30-day average minutes per calendar day; lead with the next-rank ETA, then Master; "over 100 years" above 100; what-if row at 1/2/3 h per day; neutral tone, never red.
- **Templates** (blank + 5, each exactly 10,000 h, depth <= 3): AI (Math 1,000 h and Computer Science 1,500 h as in the brief, each split into four sub-goals, plus Machine Learning 2,000, Applied projects 2,500, Research reading 1,000, Data and MLOps 700, Domain specialty 800, Communication 500), Software Engineering, Foreign Language, Musical Instrument, Drawing and Painting; exact splits in research-2 section 3.6. Titles are copied in the active language at creation; later language changes never rewrite user data.

### 2.8 Deliberate deviations from the research reports

- Streak: derived Rest Tokens (1 per 7 days, cap 2), no Vacation mode, no zone-jump bridge, 10-minute floor. The hours ladder uses credited hours of one mastery (research-2), not research-3's lifetime total. 35 achievements, not 41.
- Prompt policy 120 min/hourly/10-minute grace (research-3: 4 h; research-2: 90 min); credit window 72 h. Not built: tray, mini window, hotkey, idle detection, split, Trash UI, weekly review, Rich Presence, Pomodoro, server-time check, fs.watch merge, compare-before-write.
- Hand-rolled charts, graph, confetti and sound (no recharts, motion, date-fns, @xyflow/react, Tone.js, ZzFX); no Noto SC bundling; two themes; no music.

## 3. Tech stack

**Pins (exact, all installed by T00; versions verified 2026-10-04 or in research-4):**
- Shell/build: electron 44.5.1, electron-vite 5.0.0, vite 7.3.6, @vitejs/plugin-react 5.2.0, electron-builder 26.15.3, typescript 6.0.3, @types/node 24.19.1.
- UI: react and react-dom 19.3.0 (+ @types 19.3.0), tailwindcss and @tailwindcss/vite 4.3.3, zustand 5.0.15, i18next 26.4.2, react-i18next 17.0.15, d3-hierarchy 3.1.2 (+ @types/d3-hierarchy 3.1.7), lucide-react 1.52.0, @fontsource-variable/inter and /jetbrains-mono 5.3.0.
- Data: zod 4.6.5.
- Steam: **steamworks.js 0.4.0** (the only runtime `dependency`). Fallback, a one-line alias: `npm:@pipelab/steamworks.js@0.12.2`. Escape hatch (not installed): steamworks-ffi-node 0.11.3.
- Test and quality: vitest and @vitest/coverage-v8 5.0.3, jsdom 30.1.1, @testing-library/react 16.3.3, /dom 10.4.1, /jest-dom 7.0.1, /user-event 14.6.7, fast-check 4.10.2, axe-core 4.13.0, @playwright/test 1.63.0, eslint 10.12.0, typescript-eslint 8.71.0, eslint-plugin-react-hooks 7.1.1, prettier 3.9.9, @resvg/resvg-js 2.6.2 (asset generation, dev only).
- Avoid: TypeScript 7 (typescript-eslint aborts), Vite 8 with electron-vite 5 (ERESOLVE), `--legacy-peer-deps`, react-router, recharts, motion, date-fns, @xyflow/react, SQLite, electron-updater. Run `npm deny-scripts --all` and keep `allowScripts` in package.json.

**Why Electron.** The spike built a macOS arm64 app, a macOS universal app and a Windows x64 folder from this Mac, loaded steamworks.js in all of them and failed gracefully without Steam. React suits the form-heavy UI (tree editor, dialogs, CJK input). The Steam overlay does not work in macOS Electron, so 1.0 draws its own toasts.

**Rejected.** *Tauri:* no Rust toolchain, WebView differences, Steam plugins at 0.1.x. *Godot + GodotSteam:* best overlay and game feel, but weaker forms, IME input and headless agent verification. *Unity:* heavy install and licensing. *Flutter or native:* immature Steam bindings or two codebases. *SQLite or an event log:* cross-device merge is the hard requirement and JSON snapshots merge trivially without native packaging (research-3 section 7); revisit past about 100k sessions. *steamworks-ffi-node first:* needs a supplied SDK and koffi packaging; it stays the escape hatch if float stats or `IndicateAchievementProgress` become mandatory.

## 4. Architecture

### 4.1 Processes and modules

- **main (Node 24):** Repository (files, backups, cloud fold), Store (document, commands, pipeline), TimerService, SteamService, IPC, window/menu/security, logger.
- **preload:** `window.iwbam` through `contextBridge` only.
- **renderer:** React 19; a zustand mirror fed by snapshots and patches; screens derive view models with pure `@core/views`.
- **core (`src/core`):** pure TypeScript, no Node or DOM types (`tsconfig.core.json`: `lib: ES2023`, `types: []`), imported by main (authoritative) and renderer (display). Time, ids and device arrive via `Ctx { now(); newId(); deviceId; stamp() }`, so tests use fake clocks.

### 4.2 Data flow

1. UI calls `dispatch(Command)`; main validates with zod; the Store or TimerService runs a pure core function returning `Result<DocPatch>`.
2. A `DocPatch` (upserted nodes, sessions, benchmarks, unlocks, settings; a delete is an upsert with `deletedAt`) is the unit of change in every layer.
3. The Store applies it, runs the **pipeline** (benchmark detection, rank-up detection, achievement evaluation; these add to the patch and emit events), schedules a debounced save and broadcasts `core:change {version, patch, events}`.
4. The mirror upserts by id (a version gap triggers a snapshot refetch). The timer ticks only in main, at 1 Hz while running, and sends `timer:view`.
5. SteamService subscribes to Store changes and never blocks the UI.

### 4.3 Directory layout

```
package.json  electron.vite.config.mts  vitest.config.mts  playwright.config.ts  eslint.config.mjs
electron-builder.yml  tsconfig.json + tsconfig.{node,web,core,test}.json
build/        icon.png (generated), entitlements.mac.plist
steam/        app_build.vdf, depot_*.vdf, art/achievements/*.png (generated), README.md
scripts/      gen-assets.mjs  check-bundle.mjs  pack-verify.mjs  seed-save.mjs  release/*
src/shared/   types schema constants result contract ipc steam views achievements stats ranks templates/ ids edition
src/core/     tree/ time/ timer/ sync/ progress/ store/ views/        (pure)
src/main/     index.ts  app/ ipc/ persistence/ timer/ steam/ platform/ selftest.ts
src/preload/  index.ts
src/renderer/index.html  src/renderer/src/{main,App}.tsx
  app/ ui/ styles/ i18n/(locales/{en,zh-CN}/<ns>.json) audio/ data/ visuals/
  features/{home,onboarding,masteries,mastery,timer,log,achievements,celebrations,benchmarks,stats,settings,honest,about}/
tests/ (fixtures, seed, i18n, setup)   e2e/   docs/{planning,dev,release}/   .github/workflows/
```

### 4.4 Typed contract (`src/shared/contract.ts`, `ipc.ts`)

```ts
type Command =
 | { t:'mastery.create'; title:string; color?:string; templateId?:string|null; lang:'en'|'zh-CN'; baselineMin?:number; why?:string }
 | { t:'node.create'; parentId:Id; title:string; targetMin?:number; note?:string }
 | { t:'node.update'; id:Id; patch:{ title?:string; note?:string; targetMin?:number; color?:string|null; done?:boolean } }
 | { t:'node.move'; id:Id; newParentId:Id; index:number }
 | { t:'node.archive'; id:Id; archived:boolean }
 | { t:'node.delete'; id:Id; mode:'reassign'|'cascade' }
 | { t:'session.addManual'; nodeId:Id; startedAt:EpochMs; durationSec:number; note?:string }
 | { t:'session.addBaseline'; nodeId:Id; minutes:number; note?:string }
 | { t:'session.update'; id:Id; patch:{ nodeId?:Id; startedAt?:EpochMs; durationSec?:number; note?:string } }
 | { t:'session.delete'; id:Id }
 | { t:'benchmark.create'|'benchmark.update'|'benchmark.delete'; /* fields per 2.6 */ }
 | { t:'settings.update'; patch:Partial<Settings> } | { t:'prefs.update'; patch:Partial<DevicePrefs> }
 | { t:'meta.honestPageOpened' } | { t:'steam.retry' }
 | { t:'timer.start'; nodeId:Id; goalMin?:number|null } | { t:'timer.pause' } | { t:'timer.resume' }
 | { t:'timer.stop'; atMs?:EpochMs } | { t:'timer.answerPrompt'; action:'keep'|'stop' };
type Result<T> = { ok:true; value:T } | { ok:false; code:ErrorCode; detail?:string };
type DomainEvent = BenchmarkReached | NodeCompleted | RankUp | AchievementUnlocked | DailyGoalMet | PracticeDayCompleted | ...;
interface Snapshot { version:number; doc:SaveData; prefs:DevicePrefs; timer:TimerView; steam:SteamStatus; app:{version,platform,deviceId} }
```

Channels: invoke `core:snapshot`, `core:dispatch`, `data:export` (json|csv), `data:import` (json|csv, merge|replace), `system:openPath` (logs|saves|backups), `system:openExternal` (https allowlist), `system:setZoom`; events `core:change`, `timer:view`, `steam:status`, `app:notice` (timer recovered, slept, prompt, imported-from-device, restored-from-backup). Internal commands such as `unlock.markSynced` exist only in main and are rejected over IPC. There are no per-screen queries: the renderer derives views from the mirror.

### 4.5 Error handling

Core functions return `Result` with an `ErrorCode` (research-3 section 1 plus `INTERNAL`, `INVALID_INPUT`); the UI maps each code to an `errors.<CODE>` string (a test enforces coverage). IPC exceptions are logged and returned as `INTERNAL`. A React error boundary offers Reload and Open logs; main `uncaughtException` logs, attempts a synchronous flush and shows an error box. Corrupt data never crashes: quarantine, fall back, say which source was used.

### 4.6 Security

`contextIsolation`, `sandbox`, no `nodeIntegration`, `webSecurity` on. CSP meta: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'` (plus `ws://localhost:*` only unpackaged), `object-src 'none'; base-uri 'none'`. `setWindowOpenHandler` denies, `will-navigate` is blocked, permission requests are denied, `openExternal` allows only https to an allowlist (store.steampowered.com, steamcommunity.com). Every IPC payload is zod-validated; imports are size-limited (50 MB) and schema-validated. Electron fuses through electron-builder `electronFuses` (runAsNode, NODE_OPTIONS and inspect off) if the packaged selftest still passes (T24). `app.setAppUserModelId('com.iwannabeamaster.app')` for Windows notifications; `requestSingleInstanceLock` for one instance.

## 5. Domain model

### 5.1 Types (full zod schemas in `src/shared/schema.ts`)

```ts
type Id = string; type EpochMs = number; type DayKey = string;   // 'YYYY-MM-DD', derived, never stored
interface Syncable { id:Id; createdAt:EpochMs; updatedAt:EpochMs; updatedBy:Id; deletedAt:EpochMs|null }
interface GoalNode extends Syncable { masteryId:Id; parentId:Id|null; title:string; note:string; targetMin:number;
  sortKey:number; color:string|null; archivedAt:EpochMs|null; doneAt:EpochMs|null; fromTemplate:boolean }
interface Session extends Syncable { nodeId:Id; startedAt:EpochMs; durationSec:number; tzOffsetMin:number;
  source:'timer'|'manual'|'baseline'; credit:'full'|'progress'; note:string; runId:Id|null;
  flags:{ recovered?:true; autoCapped?:true; overlap?:true } }
interface Benchmark extends Syncable { nodeId:Id; label:string; thresholdMin:number; targetDate:DayKey|null; reachedAt:EpochMs|null }
interface UnlockRecord { key:string; unlockedAt:EpochMs; metric:string; value:number; steamSyncedAt:EpochMs|null }
interface Settings { dayStartHour:number; minPracticeMin:number; dailyGoalMin:number; weekStartsOn:0|1; promptAfterMin:number;
  honestOpenedAt:EpochMs|null; updatedAt:EpochMs; updatedBy:Id }                       // synced
interface DevicePrefs { deviceId:Id; deviceName:string; language:'auto'|'en'|'zh-CN'; theme:'system'|'light'|'dark';
  uiScale:number /*0.8-2*/; reduceMotion:'system'|'on'|'off'; sound:boolean; volume:number }   // device-local
interface SaveData { deviceId:Id; writeSeq:number; savedAt:EpochMs; clock:EpochMs; nodes:GoalNode[]; sessions:Session[];
  benchmarks:Benchmark[]; unlocks:UnlockRecord[]; settings:Settings; devices:Record<Id,{name:string;lastSeenAt:EpochMs}> }
interface SaveFile { format:'iwbam-save'; schemaVersion:1; checksum:string /*sha256 of JSON.stringify(data)*/; data:SaveData }
```
`ActiveTimer` (timer.json) is as in research-3 section 1. Units: sessions in integer seconds, targets in integer minutes; thresholds compare `rolledSec >= targetMin*60` and never round up. `nextStamp() = max(Date.now(), data.clock + 1)`.

### 5.2 Key algorithms

**Rollup and allocation** (O(nodes + sessions), one pass): `own(n)` = sum of `durationSec` of live sessions on n; `rolled(n) = own(n) + sum rolled(child)`. `allocation(n) = {allocated: sum child.targetMin, unplanned: max(0, target - allocated), over: max(0, allocated - target)}`. `createNode` and `updateNode` reject `CHILD_EXCEEDS_PARENT` and `TARGET_BELOW_CHILD`; over-allocation only warns.

**Day split**: `splitByDay(session, dayStartHour)` returns `Map<DayKey, seconds>` whose values sum to `durationSec`; copy research-3 section 4 verbatim (`dayKey`, `nextBoundary`).

**Credited days**: take live `credit==='full'` sessions with `startedAt <= now + 5 min`, split by day, cap each day at 57,600 s, keep `{sec}` per day (global, plus per mastery). A day is practiced when `sec >= minPracticeMin*60`.

**Streaks with Rest Tokens** (`computeStreaks`):
```
chain=0 tokens=0 since=0 best=0 bridges=0 prev=null
for d in practicedDays ascending:
  if prev==null: chain=1; since=1
  else:
    missed = dayNum(d)-dayNum(prev)-1
    if missed==0: chain++; since++
    elif missed<=tokens: tokens-=missed; bridges+=missed; chain++; since++     // missed days add nothing
    else: chain=1; tokens=0; since=1                                         // break
  if since>=7: tokens=min(2,tokens+1); since=0
  best=max(best,chain); prev=d
behind = prev ? dayNum(today)-dayNum(prev) : inf
alive = behind-1 <= tokens                                                  // today is not over yet
return { current: alive?chain:0, best, atRisk: alive&&behind>=1, tokens, bridgesUsed: bridges, practicedDays: count }
```

**Timer**: pure `step(state, event, clock, cfg) -> {state, effects}` (T05) with research-3's `applyTick`; TimerService executes the effects.

**Metrics and achievement evaluation** (pure, idempotent; run after every mutation, at launch, after merge, when Steam becomes ready):
```ts
evaluate(state, now) = ACHIEVEMENTS.filter(d => !state.unlocks.has(d.key) && metrics(state,now)[d.metric] >= d.threshold)
  .map(d => ({ key:d.key, unlockedAt:now, metric:d.metric, value:m[d.metric], steamSyncedAt:null }))
```
Metrics: `peakMasteryCreditedMin` (max over masteries of credited minutes, 16 h/day cap per mastery-day); `bestStreakDays`; `practiceDays` (global); `masteriesCreated` (roots ever created); `userSubGoals` (live non-root, `fromTemplate=false`); `minutePlans` (those with `targetMin < 120`); `benchmarksCreated`; `benchmarksReached` (live, `reachedAt != null`); `dailyGoalDays` (days with credited minutes >= `dailyGoalMin`); `clearedNodes` (live non-root, `targetMin >= 600`, credited rolled seconds >= target); `fullyAllocatedMasteries` (root with >= 4 live children each >= 6,000 min and children summing to >= 600,000); `restBridgesUsed`; `timerSessions10` (credited timer sessions >= 600 s); `returnedAfter30Days` (two consecutive practiced days >= 31 apart); `pivoted` (an archived mastery with >= 600 credited min and a mastery created after its `archivedAt`); `honestPageOpened`. Several thresholds crossed at once (merge, import) all unlock.

**Benchmark detection** and **merge/repair**: sections 2.6 and 6.

## 6. Persistence and sync (decision 10)

Per-device JSON snapshot, no database. Location `userData = <appData>/IWannaBeAMaster` (`%APPDATA%` on Windows, `~/Library/Application Support` on macOS) set with `app.setPath('userData', ...)` before ready; unpackaged runs use `IWannaBeAMaster-dev`; `IWBAM_USER_DATA` overrides (tests).

| Path under userData | Content | Synced by Steam Cloud |
|---|---|---|
| `saves/save-<deviceId>.json` | this device's SaveFile | yes (only this pattern) |
| `device.json` | deviceId, DevicePrefs, window bounds | no |
| `timer.json` | ActiveTimer heartbeat | no |
| `backups/` | `save.prev.json.gz`, `auto-YYYY-MM-DD` (keep 14), `pre-migrate-vN` (keep 3), `pre-destructive-<ts>` (keep 5), `corrupt/` | no |
| `logs/` | `main-YYYYMMDD.log` (keep 7) | no |

**Write protocol.** Debounce 300 ms (max wait 2 s); flush synchronously on timer commit, `before-quit`, `suspend` and window close. Steps: serialize, SHA-256, write `.tmp-<pid>`, `fsync`, `rename` over the target, fsync the directory (skip on Windows); retry `EPERM/EBUSY/EACCES` 3 times (50/150/400 ms). Temp names never match `save-*.json`. Research-3 measured 20k sessions = 7.7 MB, 38 ms.

**Load and recovery.** Parse, verify checksum, zod-validate, migrate forward (`MIGRATIONS[n]` upgrades n to n+1 after a `pre-migrate` backup; released migrations and their frozen fixtures are never edited; a newer `schemaVersion` opens read-only). On failure move the file to `corrupt/` (never delete), then try `save.prev`, `auto-*` newest first, other devices' files, else start empty, and say which source was used.

**Steam Cloud and multiple devices.** Auto-Cloud syncs at launch and exit, and a conflicting file makes Steam ask the user to keep one copy, losing the other. So each device writes only its own `saves/save-<deviceId>.json`. At launch (Steam has just downloaded the others) the Repository reads every `save-*.json`, folds them with `mergeSaves`, runs `repair`, and writes its own file if the result differs. Unreadable foreign files are skipped with a warning, never deleted. Merge is picked up at the next launch only.

```
mergeSaves(a,b): nodes/sessions/benchmarks: union by id, winner = max(updatedAt, then updatedBy)   // commutative, associative, idempotent
  settings: whole-entity LWW; unlocks: union by key (min unlockedAt, min non-null steamSyncedAt); devices: union; clock = max
repair(): live row under a tombstoned or missing parent -> nearest live ancestor, none left -> resurrect the root (a merge never destroys live hours)
          cycles from concurrent moves -> smallest id in the cycle re-parented to its root; recompute benchmark.reachedAt
```

**Export and import.** JSON export = the SaveFile (tombstones included). CSV: `sessions.csv` and `goals.csv` (RFC 4180, UTF-8 BOM, cells starting with `= + - @` get a leading apostrophe). Import is **merge** (default) or **replace** (typed confirmation, `pre-destructive` backup first). CSV import creates `manual` sessions with `credit='progress'`, all-or-nothing with line-numbered errors.

## 7. Steam integration (decisions 2, 7, 9)

### 7.1 Adapter and mock

```ts
interface SteamAdapter {
  readonly kind: 'real'|'mock';
  init(): { ok:boolean; reason?:string };        // never throws
  isAvailable(): boolean; language(): string|null;
  unlockAchievement(key:string): boolean;        // idempotent: already unlocked => true (real: activate = Set + Store)
  isAchievementUnlocked(key:string): boolean;
  setStatInt(name:string, v:number): boolean; getStatInt(name:string): number|null; storeStats(): boolean;
  shutdown(): void;
}   // no clear/reset method exists in production code
```
`MockSteamAdapter`: in memory in tests, `steam-mock.json` in dev, failure-injection hooks. `RealSteamAdapter`: lazy `await import('steamworks.js')` inside try/catch (a missing native file degrades to offline, never a crash), `init(appId)`, `achievement.activate/isActivated`, `stats.getInt/setInt/store`, `apps.currentGameLanguage()`; steamworks.js pumps callbacks at 30 Hz itself.

### 7.2 Init flow, offline behavior, overlay

1. Mode from `IWBAM_STEAM=mock|real|auto` (default real when packaged, mock otherwise). Dev uses App ID 480; releases read `MAIN_VITE_STEAM_APP_ID`; `steam_appid.txt` is never created or shipped.
2. Packaged only: `restartAppIfNecessary(APP_ID)` first; true means quit immediately (Steam relaunches). Skipped with `--no-steam-restart`, never run in dev or tests.
3. `init()`. On failure (Steam closed, no license) log the reason and run **offline**: unlocks stay in the ledger with `steamSyncedAt = null`, Settings shows a banner and Retry, and a later launch through Steam syncs them.
4. Reverse reconcile: a key Steam reports unlocked that the ledger lacks is added with `unlockedAt = now` (the API has no timestamp).
5. `syncPending()`: call `unlockAchievement` for each unsynced record, then mark it synced; failures retry after 30 s, then every 5 min while available.
6. Stats: `setStatInt(max(getStatInt(name) ?? 0, derived))`; `storeStats()` right after an unlock, otherwise at most every 5 minutes and at quit. Order per change: unlocks, then stats.
7. Default UI language: Steam `schinese` gives zh-CN, `english` en, else the system locale.
8. Our toast always shows; Steam's popup is a bonus. **Overlay off in 1.0** (it cannot hook Chromium on macOS and is hack-based on Windows; `electronEnableSteamOverlay` is never called). **Rich Presence is v1.1**: opt-in, needs an uploaded token file.
9. No UI is wired to `resetAll` or `achievement.clear`; `check:bundle` greps for them.

### 7.3 Achievements (35; the three in the last block are hidden)

**Hours ladder** (11): `HOURS_<N>`, metric `peakMasteryCreditedMin >= N*60`, progress stat `STAT_PEAK_MASTERY_MIN` (unlock value N*60). EN "Log {N} hours on a single mastery." (singular for 1) ZH "在同一个目标上累计 {N} 小时。" Names by N: 1 First Hour 第一小时; 10 Warming Up 热身完毕; 50 Getting Serious 动真格了; 100 The First Percent 百分之一; 200 Rain or Shine 风雨无阻; 300 Three Hundred Strong 三百壮士; 500 Half a Thousand 半千; 1000 Four Digits 四位数; 2500 Quarter-Master 四分之一大师; 5000 Halfway Up the Mountain 半山腰; 10000 I Wanna Be A Master 我想成为大师.

**Streak ladder** (8): `STREAK_<N>`, metric `bestStreakDays >= N`, progress stat `STAT_BEST_STREAK_DAYS`. EN "Practice {N} days in a chain. A Rest Token can bridge a missed day, but bridged days do not count." ZH "连续练习 {N} 天。休息券可以续上漏掉的一天，但被续上的那天不计入天数。" Names by N: 3 Three in a Row 连续三天; 7 One Full Week 整整一周; 30 Thirty Days Strong 三十而立; 100 Hundred-Day Flame 百日不辍; 200 Two-Hundred-Day Flame 二百日不辍; 300 Three-Hundred-Day Flame 三百日不辍; 365 Once Around the Sun 绕日一周; 1000 Thousand-Day Flame 千日不辍.

**Practice days** (2): `DAYS_30` A Month of Practice 练满一个月; `DAYS_100` A Hundred Practice Days 百日之功. Metric `practiceDays >= N`, progress stat `STAT_PRACTICE_DAYS`. EN "Practice on {N} different days." ZH "累计 {N} 个练习日。"

**Everything else** (14, hidden marked H; each metric as in 5.2):

| API | EN name: description | ZH name：description | Rule |
|---|---|---|---|
| FIRST_WISH | I Wanna Be...: Create your first mastery. | 我想成为……：创建你的第一个目标。 | masteriesCreated >= 1 |
| DAY_ONE | Day One: Finish a timed session of 10+ minutes. | 第一天：用计时器完成一次 10 分钟以上的练习。 | timerSessions10 >= 1 |
| DIVIDE_CONQUER | Divide and Conquer: Add 3 sub-goals of your own. | 分而治之：亲手添加 3 个子目标。 | userSubGoals >= 3 |
| PLAN_TO_MINUTE | Down to the Minute: Plan a sub-goal in minutes (under 2 hours). | 精确到分钟：用分钟制定一个子目标（少于 2 小时）。 | minutePlans >= 1 |
| OWN_YARDSTICK | Your Own Yardstick: Set a custom benchmark. | 自订标尺：设定一条自己的基准线。 | benchmarksCreated >= 1 |
| BENCHMARK_BEATEN | Benchmark Beaten: Reach a benchmark you set. | 达标：达成你自己设定的基准线。 | benchmarksReached >= 1 |
| BENCH_5 | Milestone Collector: Reach 5 of your own benchmarks. | 里程碑收藏家：达成 5 条自设基准线。 | benchmarksReached >= 5, stat `STAT_BENCHMARKS_REACHED` |
| DAILY_DOSE | Daily Dose: Meet your daily goal. | 今日份：完成一次每日目标。 | dailyGoalDays >= 1 |
| NODE_CLEARED | Node Cleared: Fill the hour budget of a sub-goal (10+ h). | 关卡通过：用满一个子目标的小时预算（至少 10 小时）。 | clearedNodes >= 1 |
| ALL_ACCOUNTED | Every Hour Accounted For: Allocate all 10,000 h across 4+ sub-goals. | 每一小时都有去处：把全部 10,000 小时分配给 4 个以上子目标。 | fullyAllocatedMasteries >= 1 |
| REST_WELL | Rest Is Part of the Plan: A Rest Token saved your chain. | 休息也是计划：休息券守住了你的连续练习。 | restBridgesUsed >= 1 |
| SECRET_FINE_PRINT (H) | Read the Fine Print: Open the Honest Page. | 细读小字：打开“诚实页”。 | honestPageOpened >= 1 |
| SECRET_COMEBACK (H) | Back in the Saddle: Practice again after 30+ days away. | 重整旗鼓：离开 30 天以上后重新开始练习。 | returnedAfter30Days >= 1 |
| SECRET_PIVOT (H) | A Wise Pivot: Archive a mastery with 10+ h and start another. That is not quitting. | 及时转向：归档已练 10 小时以上的目标并开启新目标。这不叫放弃。 | pivoted >= 1 |

Notes: comparables unlock 100 h at only 0.7-7.6% of owners, so 300 h, 300 days and 10,000 h will stay near zero for years; 11 on-ramp entries exist. Names stay under 30 characters, descriptions under 120. `src/shared/achievements.ts` is the single source for the app, the Steamworks entry sheet and the icon generator. The zh-CN text is an AI draft for the developer to review.

### 7.4 Steam stats (all INT, Increment Only)

`STAT_PEAK_MASTERY_MIN`, `STAT_BEST_STREAK_DAYS`, `STAT_PRACTICE_DAYS`, `STAT_BENCHMARKS_REACHED` (metrics of 5.2); no Max Change in 1.0. Binding Progress Stats in App Admin adds Community progress bars and server-side auto-unlock; the code still calls `unlockAchievement` itself, so binding is optional polish.

### 7.5 Cloud configuration

Enable Steam Cloud, then Auto-Cloud: Root `WinAppDataRoaming`, subdirectory `IWannaBeAMaster/saves`, pattern `save-*.json`, not recursive; Root Override for macOS to `MacAppSupport` with the same subdirectory. Quota 100 MB and 50 files. Save and Publish. Verify with `testappcloudpaths <AppId>` and `cloud_log.txt`.

### 7.6 Steamworks partner steps

1. Pay the $100 fee, finish identity, bank and tax (10-15 business days), create the app (type Game); allow 21-30 days before release plus 2 weeks of Coming Soon.
2. Stats and Achievements: create the 4 stats and 35 achievements exactly as in 7.3 (English and Simplified Chinese; icons `steam/art/achievements/<API>.png` and `<API>_locked.png`, 256x256, from `npm run assets`), then **Publish**; unpublished definitions make every call return false.
3. Cloud (7.5); tick the Visual C++ 2015-2022 redistributable; depots for Windows (64-bit) and macOS (64-bit, one universal depot); launch options `I Wanna Be A Master.exe` and `I Wanna Be A Master.app`; tick "64 Bit Binaries Included", and "App Bundles Are Notarized" only once true.
4. Store page, tags, interface languages (English, Simplified Chinese), content survey (disclose the AI-drafted Chinese localization), screenshots, capsules, trailer.

### 7.7 Development and testing

Dev and CI use the mock. With Steam running, `npm run steam:smoke` (`IWBAM_STEAM=real IWBAM_APPID=480`) prints init result, language and branch and reads a Spacewar achievement and stat; it is read-only unless `--unlock` is passed (unlocks the harmless `ACH_WIN_ONE_GAME`). Testing our own definitions needs our App ID and published definitions: `MAIN_VITE_STEAM_APP_ID=<id> IWBAM_STEAM=real npm run dev`, Steam running as the same non-elevated user.

## 8. UX/UI

### 8.1 Screens

Navigation: left sidebar (Home, Masteries, Achievements, Stats, Benchmarks, Log, Settings) and a header with the timer bar. Window 1280x800.

- **Onboarding / New mastery:** template card or "Something else", name and color, prior experience hours, "why" note, daily-goal preset. The first mastery unlocks FIRST_WISH.
- **Home:** streak flame with Rest Token pips and an "at risk" hint, daily-goal ring, Continue button, a card per mastery (rank sigil, hours/10,000, mini Mosaic), next achievements.
- **Mastery workspace:** header (rank, hours, next-rank ETA, streak) and tabs **Outline | Graph | Mosaic**. Outline is the canonical editor (ARIA tree; arrows move, Enter edits): rows show title, progress bar, benchmark flags; a side panel edits title, target (h + min), note, color, done, archive, move, delete, with "Start timer here", "Add manual time", "Add benchmark"; an allocation bar shows children, the hatched Unplanned segment and an over-allocation badge. Graph: d3-hierarchy tree in SVG with progress rings, pan/zoom, click-to-focus, cleared nodes gold. Mosaic: 100x100 canvas, one cell per hour in chronological order colored by top-level branch, prior experience hatched, the partial cell filled fractionally.
- **Timer bar:** idle shows node picker, Start, optional goal; running shows elapsed, node path, Pause/Stop, goal progress. The window title carries elapsed time and the macOS Dock badge shows minutes. Prompts and "slept"/"recovered" notices are dialogs.
- **Log:** sessions by day with "counts for achievements" or "progress only" badges; add manual entry (warns beyond 72 h), add prior experience, edit, delete. **Benchmarks:** list with status, pace, history; create/edit dialog. **Achievements:** medal grid (locked, unlocked, hidden "???"), progress bars, dates. **Stats:** 371-day heatmap, 28-day bars, averages, projection.
- **Settings:** General (language, theme, UI scale 80-200%, reduce motion, sound), Practice (day start, minimum practice minutes, daily goal, prompt timing), Data (export, import, folders), Steam (status, retry), About (version, logs, Credits). **Honest Page:** plain words on the 10,000-hour myth (Ericsson et al. 1993 reported an average), how credit works, privacy, and Steam hours not being practice hours.

### 8.2 Game feel and art direction (decision 11)

"Paper and ink": warm paper and charcoal themes, a vermilion accent, gold for mastery, Okabe-Ito colors for goals (#E69F00 #56B4E9 #009E73 #F0E442 #0072B2 #D55E00 #CC79A7 #999999). Tokens are CSS variables (`--paper --ink --muted --line --accent --gold`, spacing, radius, motion) in light and dark sets; a test checks 4.5:1 for text pairs. All art is procedural and original: parametric rank sigils (rings and petals grow with rank), flame by streak tier, medals from one SVG template (glyph by family, metal by tier, no numerals so no font is needed), Mosaic, graph. Juice is rare and skippable: session-end count-up, Mosaic cells popping in, a chime when the daily-goal ring closes, benchmark and node-cleared flourishes, a 3-second rank-up ceremony (sigil draws itself, CSS confetti, rising arpeggio, the user's "why" text), achievement toast with medal. Nothing flashes more than 3 times per second; Reduce Motion and mute are honored; stingers stay under 1.5 s.

### 8.3 Assets and licenses

Latin UI and digits: Inter and JetBrains Mono via @fontsource-variable, bundled (OFL-1.1). Chinese: system fonts (PingFang SC, Microsoft YaHei UI), nothing shipped. Icons: lucide-react (ISC). Sound effects: procedural WebAudio in `audio/sfx.ts`. Rank, medal, Mosaic and confetti art: procedural SVG, canvas and CSS (own code). No music in 1.0. The Credits screen carries OFL and ISC notices; Chromium licenses ship with Electron.

### 8.4 Accessibility

Full keyboard use and visible focus; ARIA tree outline; text alternatives for Mosaic and rings; `prefers-reduced-motion` plus a setting; color never the only signal; UI scale 80-200% through Electron zoom; targets >= 24 px; `aria-live` toasts; axe-core checks on key screens (T22).

## 9. Internationalization (decision 12)

Launch languages: **English and Simplified Chinese**, both reviewed by the developer. i18next + react-i18next; namespaces `common, home, onboarding, masteries, mastery, timer, log, achievements, celebrations, benchmarks, stats, settings, honest, about, errors` loaded with `import.meta.glob('./locales/*/*.json')`, so parallel tasks add files without editing a registry. Keys `ns:section.element[.state]` in camelCase, plurals `_one/_other`, interpolation `{{count}}`, no concatenation. Glossary: Mastery 目标, Sub-goal 子目标, Session 练习记录, Benchmark 基准线, Rest Token 休息券, Rank 段位, Streak 连续练习, Practice day 练习日, Prior experience 已有经验. Numbers, dates, durations and relative times use `Intl` via `format.ts`. Achievement, rank and template text is inline bilingual data in `src/shared`. Tests: locale key parity (including interpolation tokens), literal `t('...')` keys exist, every `ErrorCode` has a message. Tone: EN dry and warm without hustle slang; ZH relaxed, informal 你, no 鸡汤. The content survey discloses the AI-drafted localization.

## 10. Testing strategy

- **Core unit and property** (vitest node, fast-check): lines >= 90% for `src/core`.
- **Main services** (persistence, timer, steam, ipc; tmp dirs, fake clocks, fault injection): >= 80%. **Renderer** (jsdom, Testing Library, the real Store through the `createTestCore` loopback): >= 60%.
- **Selftest:** `IWBAM_SELFTEST=1 electron .` prints `SELFTEST {json}` lines and exits 0 with no window and no Steam; also run from the packaged app with `cwd=/`.
- **E2E and gates:** Playwright `_electron` (opens a window briefly), 6 scenarios below; typecheck, eslint, prettier, `check:bundle`.

**Critical cases.** Test names start with their ID; research-3 section 9 holds the given/when/then text: TREE-01..11, SES-01..05/07/08, TMR-01..07/09, DAY-01..05, STK-01..03/05..07, ACH-01..07, BMK-01..03, STA-01..03, PER-01..06, MRG-01..06, IO-01..03 (SES-06, TMR-08, STK-04 and PER-07 are dropped; TMR-10 lives in T15). TMR-07 uses the 120-minute/hourly/10-minute policy. New: **STK-T1** 7 consecutive days earn 1 token; **T2** the cap is 2; **T3** one missed day with a token bridges and adds nothing; **T4** two missed days with 1 token break the chain; **T5** a break resets tokens to 0; **T6** with `behind >= 2` and `tokens >= behind-1` the streak stays alive and `atRisk` is true. Property tests: random tree operations keep `validateTree` clean; `splitByDay` conserves seconds; merge is commutative, associative and idempotent; the tick guard never inflates elapsed past monotonic time. Performance: 20k sessions rebuild derived data in under 100 ms and save in under 150 ms; a 500-node tree lays out in under 50 ms; T22 reports idle CPU (target under 5%) and memory (under 600 MB) at 20k sessions.

**Stable `data-testid`s** every UI task must use: `nav-<route>`, `timer-start`, `timer-pause`, `timer-stop`, `timer-elapsed`, `mastery-card-<id>`, `node-row-<id>`, `node-add`, `manual-entry-open`, `manual-entry-save`, `achievement-toast`, `rank-up-dialog`, `settings-language`.

**E2E scenarios.** (1) first run, create a mastery from the AI template; (2) start and stop a timer with `IWBAM_TIME_SCALE=60` (unpackaged only), the session appears in Log; (3) a seeded save plus one manual entry unlocks HOURS_100 and shows the toast; (4) switch to zh-CN; (5) export JSON then merge-import; (6) SIGKILL with a running timer, relaunch, recovered notice.

## 11. Build, packaging and release (decision 13)

**Commands.** The scripts of T00 (`dev` runs electron-vite dev with the mock Steam). `pack:mac` builds an arm64 dir, `pack:mac:universal` a universal dir, `pack:win` an x64 dir cross-built on the Mac without wine; `dist:mac` and `dist:win` need `MAIN_VITE_STEAM_APP_ID`. Disk is tight: delete `dist/` and `out/` after each verification.

**electron-builder.** `dir` targets on both OSes (Steam needs a folder). `asarUnpack: node_modules/steamworks.js/dist/**`; `npmRebuild: false`; platform `files` drop the other OS's Steam binaries (platform patterns evaluate before global ones); `electronLanguages: [en-US, zh-CN]` to save about 45 MB (verify, drop if it breaks); mac `x64ArchFiles: '**/*.node'` for universal; icon from `build/icon.png`. Expect about 300 MB (arm64), 520 MB (universal), 375 MB (Windows).

**macOS.** Developer ID Application certificate, hardened runtime, notarization and stapling; entitlements `allow-jit`, `allow-unsigned-executable-memory`, `disable-library-validation`, `allow-dyld-environment-variables`; no App Sandbox; re-sign the third-party `.node` and `libsteam_api.dylib`. One universal depot, minimum macOS 13. **Upload with steamcmd from a Mac** so framework symlinks survive (zip, Windows or GUI uploads break "Electron Framework"), then install the `beta` branch on a clean Mac. **Windows.** Unsigned in 1.0 unless a certificate already exists (a CI-secret signing hook is ready); tick the VC++ redistributable; run the smoke checklist on a real Windows machine before submitting.

**SteamPipe.** `steam/app_build.vdf`, `depot_win.vdf`, `depot_mac.vdf`; content roots `steam/content/{win,mac}` (gitignored); `SetLive` `beta` first (`default` cannot be set by script); dedicated builder account; no `steam_appid.txt` and no electron-updater in any depot. The first releases are built and uploaded from the developer's Mac.

**CI (GitHub Actions).** `ci.yml`: ubuntu, macOS and Windows on Node 24: `npm ci`, typecheck, lint, test, build, `check:bundle`; selftest on macOS and Windows; Playwright nightly there. `release.yml` (manual): the Windows job builds the folder; the macOS job builds, signs, notarizes, assembles both depots and runs steamcmd (x86_64-only, so Rosetta or an Intel runner; unverified). Tar artifacts containing the mac app because GitHub zips drop symlinks.

**Versioning, logs.** SemVer from `package.json` (1.0.0); Steam build description `v<version>+<git sha>`; logs in `userData/logs`; nothing is uploaded.

## 12. Implementation task graph

**Standing rules for every task.** TypeScript strict, ESM, named exports, no `any`, files under about 400 lines; tests colocate as `*.test.ts(x)` and start each test name with its spec ID. Edit only your `ownedPaths` (a file may belong to different tasks in different waves). Never touch `package.json`, the lockfile or root configs: T00 installs every dependency; if one is missing, work around it locally and report it (no `--legacy-peer-deps`). `src/shared/**` is frozen after wave 1; T13 and T22 may add to it and must log changes in `docs/dev/CONTRACT_LOG.md`. No `git commit` (only T00 runs `git init`; the orchestrator commits per wave). Before finishing run `npm run typecheck`, `npm run lint` and your task's vitest paths, meeting the coverage target of section 10 for your directory; delete temp dirs and any `dist/` you created.

**Waves:** 0: T00; 1: T01-T02; 2: T03-T08; 3: T09-T12; 4: T13-T14; 5: T15-T21; 6: T22-T23; 7: T24.

**T00 - Scaffold, toolchain, repo** | wave 0 | dependsOn: none
Owns: root configs (`package.json`, lockfile, dotfiles, `tsconfig*.json`, tool configs), `build/entitlements.mac.plist`, placeholder files under `src/`, `docs/dev/DEPENDENCIES.md`, `README.md` stub.
`git init -b main`. `package.json` with exactly the pins of section 3 (every dependency for the whole project), `allowScripts` deny-all (`npm deny-scripts --all`), `main: ./out/main/index.js`, engines node >= 22.12, scripts dev, build, typecheck (`tsc -b`), lint, format, test, test:coverage, test:e2e, selftest, pack:mac, pack:mac:universal, pack:win, dist:mac, dist:win, clean, plus `steam:smoke`, `assets` and `check:bundle` pointing at script files later tasks create. Configs follow research-4 section 4 plus: aliases `@shared @core @main @renderer` everywhere; `tsconfig.core.json` (lib ES2023, `types: []`) so core cannot touch DOM or Node; `renderer.build.minify: true`; `.mts` configs; `MAIN_VITE_STEAM_APP_ID` typed in `src/main/env.d.ts`; vitest projects `node` and `renderer` (jsdom, RTL cleanup setup); typed eslint + react-hooks; electron-builder.yml from research-4 section 4.6 with the section 11 entitlements. A minimal running app: BrowserWindow with the 4.6 flags and CSP, preload `iwbam.ping()`, a React heading, and an `IWBAM_SELFTEST=1` path printing `SELFTEST` JSON lines then `app.exit(0)`.
Acceptance: `npm install` once for the lockfile, then `npm ci && npm run typecheck && npm run lint && npm test && npm run build && npm run selftest` all exit 0 (selftest under 5 s, Steam off); `npm run pack:mac` produces `dist/mac-arm64/*.app`, then delete `dist/`; a scratch file under `src/core` importing `electron` fails `tsc -b` (verify, then delete it).

**T01 - Shared contracts** | wave 1 | dependsOn: T00
Owns: `src/shared/**`.
Create `types.ts` (5.1 plus `DocState` as Maps keyed by id, `Ctx`, `TreeState`), `constants.ts` (every limit and default of section 2), `result.ts` (`Result`, `ErrorCode`, `ERROR_CODES`), `schema.ts` (zod 4: SaveFile, Settings, DevicePrefs, ActiveTimer; `parseSaveFile`), `contract.ts` (Command + `CommandSchema` discriminated union, DocPatch, DomainEvent, Snapshot, TimerView, AppNotice), `ipc.ts` (`IwbamApi`, `ApiTransport`, channel names), `steam.ts` (SteamAdapter, SteamStatus, `LedgerPort`), `views.ts` (view-model types for Home, Mastery, Tree, Mosaic, Log, Stats, Achievements; used by T12, T14 and the UI), `achievements.ts` (the 35 definitions of 7.3: key, bilingual name and description, metric, threshold, hidden, glyph family, tier, stat binding), `stats.ts`, `ranks.ts` (12 ranks, `rankIndexForMin`), `templates/*.ts` (5 templates, bilingual titles, 600,000 min each, depth <= 3), `ids.ts`, `edition.ts`.
Acceptance: `npx vitest run src/shared`; tests: achievements invariants (unique `^[A-Z0-9_]+$` keys, count 35, ladders include 100/200/300 for hours and streak, both languages non-empty, 3 hidden); templates sum to 600,000 and respect child <= parent; ranks monotonic; every Command variant has a schema and a sample that parses; schema rejects float or negative `durationSec`; `npm run typecheck`.

**T02 - Renderer foundation** | wave 1 | dependsOn: T00
Owns: `src/renderer/index.html`, `src/renderer/src/{main.tsx,App.tsx,app/**,ui/**,styles/**,i18n/**,audio/**}`, placeholder `features/<route>/index.tsx` for every route, `features/timer/TimerBar.tsx`, `features/celebrations/CelebrationHost.tsx`, `tests/i18n/**`.
Deliver: tokens (8.2) with light/dark and `data-reduce-motion`; Tailwind `@theme` mapping; ThemeProvider; i18n init with the glob loader, `resolveLanguage(pref, steamLang, systemLocale)`, `format.ts` (duration h/min, numbers, dates, relative), `common.json` en and zh-CN; typed router (Route union, history stack, Outlet) for routes home, masteries, mastery, benchmarks, achievements, stats, log, settings, honest, about, onboarding; shell (sidebar, header slot mounting `<TimerBar/>`, `<CelebrationHost/>`, `<DialogHosts/>`, toast region); primitives Button, IconButton, Dialog (focus trap, Esc), ConfirmDialog (typed confirm), Toast + `useToast`, ProgressBar, Ring, Tabs, Field, DurationField (hours + minutes), Select, Switch, EmptyState, Tooltip; `sfx.ts` (start, stop, benchmark, achievement, rankUp, prompt; honors mute and volume); an insertion point for T08 in `app/providers.tsx`.
Acceptance: typecheck, lint, `npx vitest run src/renderer tests/i18n` (focus trap, typed confirm, DurationField, router back/forward, format in en and zh-CN, locale parity, key usage), `npm run build`, and a Playwright `_electron` launch of the built app logs no console errors (CSP).

**T03 - Tree domain** | wave 2 | dependsOn: T01
Owns: `src/core/tree/**`.
Pure functions over `TreeState {nodes, sessions, benchmarks: Map}` returning `Result<DocPatch>`: `createMastery`, `createNode`, `updateNode`, `moveNode`, `reorder` (midpoint `sortKey`, renormalize gaps < 1e-6), `setArchived`, `deleteNode(reassign|cascade)`, plus `rollup`, `allocation`, `validateTree`, `liveChildren`, `depthOf`. Rules of 2.2 (limits, hard child <= parent, soft over-allocation, cycles, depth, delete semantics). Take `Ctx` for time, ids and stamps.
Acceptance: `npx vitest run src/core/tree` implementing TREE-01..11 including a fast-check run of random operations with `validateTree` after each; `npm run typecheck`.

**T04 - Time domain** | wave 2 | dependsOn: T01
Owns: `src/core/time/**`.
`days.ts` (`dayKey`, `nextBoundary`, `splitByDay`, `dayNum`, `weekStart`), `credit.ts` (`creditFor`, `creditedDays` with the 16 h cap, global and per mastery), `sessions.ts` (`addManual`, `addBaseline`, `editSession`, `deleteSession`, overlap and bounds, credit reclassification on time edits), `streaks.ts` (`computeStreaks` exactly as 5.2), `dailyGoal.ts`.
Acceptance: `npx vitest run src/core/time` implementing DAY-01..05, SES-01..05/07/08, STK-01..03/05..07, STK-T1..T6 and a property test that `splitByDay` conserves seconds.

**T05 - Timer state machine** | wave 2 | dependsOn: T01
Owns: `src/core/timer/**`.
Pure `step(state, event, clock, cfg) -> {state, effects}` with events start, pause, resume, stop, tick, suspend, power-resume, answerPrompt, recover; `applyTick` guard; prompt policy of 2.3; segment commit rule (>= 60 s, `floor`); `recoverFromFile`; `toView`. Effects: `CommitSegment`, `PersistTimerFile`, `Prompt`, `Notify` (goal reached).
Acceptance: `npx vitest run src/core/timer` implementing TMR-02..07 and 09 (revised policy) plus a property test that wall-clock edits never inflate elapsed beyond monotonic time.

**T06 - Sync, migrations, import/export formats** | wave 2 | dependsOn: T01
Owns: `src/core/sync/**`, `tests/fixtures/**`.
`mergeSaves`, `repair` (6), `migrations.ts` (`MIGRATIONS`, `migrateToLatest`, frozen `tests/fixtures/save-v1.json`), `checksum.ts` (takes an injected hash function because core has no Node), `csv.ts` (`sessionsToCsv`, `goalsToCsv`, `parseSessionsCsv` with line-numbered errors and formula-injection prefix), JSON export/import helpers.
Acceptance: `npx vitest run src/core/sync` implementing MRG-01..06 (fast-check for the three laws), IO-01..03, PER-03/04.

**T07 - Steam adapters/service and platform utilities** | wave 2 | dependsOn: T01
Owns: `src/main/steam/**`, `src/main/platform/**`.
Steam: `mock.ts`, `real.ts` (lazy import, try/catch), `select.ts` (`createAdapter(env, isPackaged)` per 7.2), `service.ts` (`SteamService` over `LedgerPort`: offline queue, retries 30 s then 5 min, reverse reconcile, stat flush policy, flush on quit, `restartAppIfNecessary` gating). Platform: `paths.ts` (userData, saves, backups, logs; env overrides), `logger.ts` (rotating files), `atomic.ts` (`writeFileAtomic` with fsync and EPERM retry, `gzipBackup`, `pruneBackups`, stale temp cleanup).
Acceptance: `npx vitest run src/main/steam src/main/platform` implementing ACH-05, ACH-06, PER-01, PER-05 (file level), PER-06 retry; a test asserting `src/main/steam` contains no `resetAll` or `achievement.clear`.

**T08 - Renderer data layer** | wave 2 | dependsOn: T01, T02
Owns: `src/renderer/src/data/**`, `src/renderer/src/app/providers.tsx` (insertion point only).
`electronTransport()` over `window.iwbam`, zustand `mirror` (Maps; `applySnapshot`, `applyPatch` upserts, version-gap resync), `CoreProvider`, hooks `useDispatch` (shows error toasts from `errors.*`), `useDerived(name, fn)` memoized per document version, `useTimerView`, `useSteamStatus`, `usePrefs`, `useDomainEvents`, `useNotices`, a typed UI intent bus (`manualEntry`, `quickStart`) so features can open each other's dialogs, and `testing.tsx` with `renderWithCore(ui, {transport})`.
Acceptance: `npx vitest run src/renderer/src/data` using a stub transport (out-of-order patch triggers resync; patches are idempotent); typecheck.

**T09 - Progress domain** | wave 3 | dependsOn: T01, T03, T04
Owns: `src/core/progress/**`.
`benchmarks.ts` (`detectReached`, `benchmarkStatus`, pace), `ranks.ts` (`rankFor`, `rankProgress`, `detectRankUp`), `metrics.ts` (`computeMetrics` per 5.2), `evaluate.ts`, `stats.ts` (`dayTotals`, `averageDaily`, `projection`, `heatmapLevels`, `steamStatsFrom(metrics)`).
Acceptance: `npx vitest run src/core/progress` implementing BMK-01..03, ACH-01..04, STA-01..03 including the 20k-session performance case.

**T10 - Persistence repository** | wave 3 | dependsOn: T01, T06, T07
Owns: `src/main/persistence/**`.
`Repository.open(dirs, deviceInfo, logger)` returning `{repo, loaded}`; load order, quarantine and fallback of section 6; cloud fold (`mergeSaves` + `repair` over all `save-*.json`); debounced save scheduler with `flushSync`; backups; `device.json`; export and import file I/O (dialog-free; T15 adds dialogs).
Acceptance: `npx vitest run src/main/persistence` with tmp dirs and injected faults: PER-01, PER-02, PER-05, PER-06, MRG-06, IO-01 at file level; two-device fold scenario.

**T11 - Timer service** | wave 3 | dependsOn: T01, T05, T07
Owns: `src/main/timer/**`.
`TimerService` executing T05 effects: 1 Hz tick only while running, 30 s fsynced `timer.json` heartbeat, boot recovery, `powerMonitor` and `powerSaveBlocker` abstraction, prompt scheduling and OS notifications, window-title and Dock-badge hooks, injected clock (`createClock({scale})`, scale only when unpackaged), commits through a `commitSegment` port.
Acceptance: `npx vitest run src/main/timer` with fake clock and fake power source: TMR-01, TMR-02, TMR-05, TMR-06, TMR-07, recovery idempotency.

**T12 - Visual kit and asset generator** | wave 3 | dependsOn: T01, T02
Owns: `src/renderer/src/visuals/**`, `scripts/gen-assets.mjs`, `steam/art/**`, `build/icon.png`.
Components: `RankSigil` (parametric by rank), `Flame` (by streak tier), `Medal` (glyph family, metal tier, locked), `HourMosaic` (draws from a `MosaicData` view model through a minimal 2D-context interface), `TreeGraph` (`layoutTree` with d3-hierarchy, SVG, pan/zoom, click-to-focus, rings), `Confetti` (CSS). `gen-assets.mjs` uses @resvg/resvg-js to write `build/icon.png` (1024) and 256x256 `steam/art/achievements/<API>.png` and `<API>_locked.png` for all 35.
Acceptance: `npx vitest run src/renderer/src/visuals` (layout determinism, mosaic draw calls with a recording context, medal SVG is valid); `npm run assets` writes 71 PNGs of the right sizes; typecheck.

**T13 - Store** | wave 4 | dependsOn: T01, T03, T04, T06, T09
Owns: `src/core/store/**`; additive edits to `src/shared/**` (logged).
`Store` holding `DocState`; `execute(DocCommand)` mapping every non-timer command to T03/T04/T09 functions; `commitTimerSegment`; `markSynced`; `mergeIn(remote)`; `getMetrics()` cached per version; `subscribe`; `toSaveData`/`fromSaveData`; the pipeline of 4.2 (benchmark detection, rank-up only on local time-adding mutations, `evaluate`, event building, patch assembly); `createTestCore({now})` in `testing.ts`, a loopback `ApiTransport` with a fake clock for renderer tests.
Acceptance: `npx vitest run src/core/store`: exhaustiveness (every Command `t` handled), template-to-100-hours scenario with a day-by-day fake clock unlocking HOURS_1, HOURS_10, HOURS_100 and a coalesced rank-up, delete reassign keeps ancestor totals, unlock stickiness after session deletion.

**T14 - View models** | wave 4 | dependsOn: T01, T03, T04, T09
Owns: `src/core/views/**`.
Pure builders typed by `@shared/views`: `homeView`, `masteryView`, `treeView` (rows with rollup, allocation, status flags), `mosaicView`, `logView`, `statsView`, `achievementsView`, `benchmarksView`, each taking `DocState`, settings, `now`, `tzOffsetMin`.
Acceptance: `npx vitest run src/core/views` with fixture states (mosaic cell counts equal credited plus baseline hours; tree rows sum correctly; achievements progress ratios).

**T15 - Main integration** | wave 5 | dependsOn: T01, T07, T10, T11, T13
Owns: `src/main/index.ts`, `src/main/app/**` (window, menu with macOS edit roles, security, quit handling, zoom), `src/main/ipc/**`, `src/main/selftest.ts`, `src/preload/**`, `scripts/steam-smoke.mjs`.
Boot per 7.2 and 6; zod-validated IPC (`core:*`, `data:*` with native dialogs, `system:*`); route `timer.*` to TimerService and `steam.retry` to SteamService; reject internal commands; broadcast patches, timer view, steam status, notices; quit with a running timer asks "Save and quit / Keep practicing"; `window-all-closed` always quits; single instance; uncaught-exception handler; `IWBAM_*` env switches; `preload` implements `IwbamApi`.
Acceptance: `npm run selftest` boots Repository, Store, TimerService and SteamService on the mock in a temp dir and passes (< 10 s, Steam off); `npx vitest run src/main/ipc src/main/app` (invalid payload rejected, `unlock.markSynced` rejected, will-navigate blocked, TMR-10 lock); a Playwright smoke test (`IWBAM_USER_DATA=tmp IWBAM_STEAM=mock`) shows Home and a dispatch round trip returns a patch.

**T16 - Home and onboarding** | wave 5 | dependsOn: T02, T08, T12, T13, T14
Owns: `features/home/**`, `features/onboarding/**`, locale files `home.json`, `onboarding.json` (en and zh-CN).
Home and the first-run wizard of 8.1, built on `homeView` and the visual kit.
Acceptance: `npx vitest run src/renderer/src/features/home src/renderer/src/features/onboarding` using `createTestCore`: creating a mastery from the AI template shows its card; prior experience adds a baseline session; streak, token and daily-goal ring render; both locales render without missing keys.

**T17 - Masteries and mastery workspace** | wave 5 | dependsOn: T02, T08, T12, T13, T14
Owns: `features/masteries/**`, `features/mastery/**`, locale `masteries.json`, `mastery.json`.
Mastery list, workspace header, tabs Outline | Graph | Mosaic, ARIA-tree outline, side panel, allocation bar, move/delete/archive dialogs (typed-title confirm for cascade).
Acceptance: component tests: add, rename, retarget (h + min), reorder, move, archive, reassign-delete keeps hours, cascade needs the typed title, over-allocation badge, keyboard navigation.

**T18 - Timer bar and Log** | wave 5 | dependsOn: T02, T08, T13, T14
Owns: `features/timer/**` (replacing the placeholder), `features/log/**`, locale `timer.json`, `log.json`.
Timer bar with node picker and goal, prompt and notice dialogs (still practicing, slept, recovered, goal reached), manual entry dialog (72 h warning), prior-experience dialog, session list by day with credit badges, edit and delete; registers the `manualEntry` and `quickStart` intents.
Acceptance: component tests: start, pause, stop creates a session; validation errors map to messages; an entry older than 72 h shows the progress-only warning; the section 10 test IDs exist.

**T19 - Achievements and celebrations** | wave 5 | dependsOn: T02, T08, T12, T13, T14
Owns: `features/achievements/**`, `features/celebrations/**` (replacing the placeholder), locale `achievements.json`, `celebrations.json`.
Achievements grid and detail, hidden state, `CelebrationHost` listening to domain events: achievement toast queue (coalescing multiples), benchmark toast, rank-up ceremony (skippable, shows the "why" note), node-cleared pulse, sfx triggers.
Acceptance: tests: an unlock event renders `achievement-toast` with the localized name; several queue; Reduce Motion removes animation; hidden achievements show "???" until earned.

**T20 - Benchmarks and Stats** | wave 5 | dependsOn: T02, T08, T12, T13, T14
Owns: `features/benchmarks/**`, `features/stats/**`, locale `benchmarks.json`, `stats.json`.
Benchmarks page with create/edit dialog (threshold <= node target, optional date), status, pace and history. Stats page: 371-day heatmap, 28-day bars (hand-rolled SVG), averages, projection with what-if.
Acceptance: tests: the benchmark dialog rejects thresholds above the node target; status badges; heatmap levels from a fixture; projection hidden below 7 practiced days; axe has no violations.

**T21 - Settings, Honest Page, About** | wave 5 | dependsOn: T02, T08, T13, T14
Owns: `features/settings/**`, `features/honest/**`, `features/about/**`, locale `settings.json`, `honest.json`, `about.json`.
Settings tabs of 8.1 (language and prefs apply immediately; UI scale via zoom IPC), Data tab calling `data:export`/`data:import` with typed confirmation for replace, Steam panel (kind, status, App ID, pending unlocks, Retry, dev-only mock controls), About with logs/folder buttons and Credits (licenses), Honest Page (opening it dispatches `meta.honestPageOpened`).
Acceptance: tests: changing language re-renders in zh-CN; invalid day-start rejected; replace-import needs typed confirmation; Honest Page dispatches once.

**T22 - Polish, accessibility, performance** | wave 6 | dependsOn: T15, T16, T17, T18, T19, T20, T21
Owns: `src/renderer/**` (fixes only, test IDs stay stable), additive `src/shared/**`, `vitest.config.mts` (coverage thresholds).
Error boundary, global shortcuts (Space toggles the timer when no input is focused, Cmd/Ctrl+N new node), empty and loading states, axe-core pass on Home, Mastery, Log, Achievements, Settings, contrast tests, 500-node and 20k-session performance checks, idle CPU and memory report, Playwright screenshots to review zh-CN layout, coverage thresholds.
Acceptance: `npm run typecheck && npm run lint && npm run test:coverage` pass with the targets of section 10; zero axe violations on the listed screens; a written report of measured performance in `docs/dev/PERF.md`.

**T23 - E2E and selftest scenarios** | wave 6 | dependsOn: T15, T16, T17, T18, T19, T20, T21
Owns: `e2e/**`, `tests/seed/**`, `scripts/seed-save.mjs`, `src/main/selftest.ts` (extension), `playwright.config.ts`.
The six E2E scenarios of section 10, a seed script producing a valid SaveFile (N sessions over D days), and a headless selftest scenario on the same flows (day-by-day fake clock to 100 h, offline Steam queue then sync, kill and reload equality).
Acceptance: `npm run selftest` and `npm run test:e2e` pass on this Mac; no leftover temp dirs.

**T24 - Packaging, CI, release docs** | wave 7 | dependsOn: T22, T23
Owns: `electron-builder.yml`, `build/**` (except `icon.png`), `.github/**`, `steam/*.vdf`, `steam/README.md`, `scripts/release/**`, `scripts/pack-verify.mjs`, `scripts/check-bundle.mjs`, `docs/dev/**`, `docs/release/**`, `README.md`.
Finalize electron-builder (section 11, fuses and `electronLanguages` as optional attempts), `check:bundle` (no `resetAll`/`achievement.clear`, no `eval`, only `steamworks.js` externalized, App ID not 480 when `IWBAM_RELEASE=1`), `pack-verify.mjs` (packaged selftest from `cwd=/`, Steam binaries outside the asar, `lipo` check for universal), VDF templates, `upload-mac.sh`, CI workflows, developer and release docs with section 15 as `docs/release/CHECKLIST.md`.
Acceptance: `pack:mac`, `pack:mac:universal` and `pack:win` succeed and `pack-verify` passes for the two mac builds (delete `dist/` after each); the Windows folder contains `steamworks.js/dist/win64/*.node` and `steam_api64.dll` unpacked; `npm run check:bundle` passes; workflows lint with `actionlint` if available.

## 13. Risks and mitigations

- **Real Steam behavior is unverified:** adapter isolation, early `steam:smoke`, the Pipelab alias, the ffi-node escape hatch.
- **Onboarding is the critical path (6-8 weeks):** paperwork and fee today; develop against App 480 and the mock.
- **Windows never runs on this Mac:** real-Windows smoke checklist and CI; VC++ redistributable. **macOS signing, notarization, symlinks:** build and upload on a Mac with steamcmd; verify a `beta` install on a clean Mac; notarize although one Valve page only suggests it.
- **Data loss is the worst bug:** atomic writes, checksum, gzip backups, quarantine, property-tested merge, synchronous flush on quit, export button.
- **Scope creep and parallel-agent integration:** frozen tiers and cut order (2.1); contracts first, disjoint ownership, typecheck and tests between waves.
- **zh-CN copy is an AI draft:** developer review plus the content-survey disclosure. **Name collision** with the I Wanna Be the Guy family: tags, short description, trademark search.
- **Playtime and refunds:** process runtime is playtime, so the app quits when its window closes; the FAQ says Steam hours are not practice hours.
- **Electron footprint** (300-520 MB): claim only no account, offline, no telemetry; T22 measures idle CPU and memory. **Toolchain drift:** exact pins.

## 14. Open questions (recommended default in brackets)

1. Hours achievements per mastery or lifetime? [per mastery; streaks and practice days global]
2. Older manual, imported and prior-experience hours earn no Steam credit? [yes]
3. Rest Tokens in 1.0? [yes; first cut if late]
4. Price? [$9.99, 15% launch discount, CNY 33-38]
5. Name and short description? [name unchanged; short description starts "10,000-hour mastery tracker"]
6. Will you review the zh-CN text and accept the AI-localization disclosure? [yes]
7. Windows signing at launch? [no] 8. Apple Developer Program for notarization? [required]
9. Defaults of 15 minutes per practiced day and a 60-minute daily goal? [yes]
10. "Plans to the minute": minute-sized budgets (built) or also a scheduling calendar? [budgets now, calendar later]
11. Free demo before the 22 Feb 2027 Next Fest (register by 10 Jan)? [yes, v1.1]
12. Overlay-free 1.0 and Steam Cloud at launch? [yes, yes] 13. An Intel Mac for universal tests? [else a Rosetta smoke test]

## 15. Post-coding checklist for the human

1. **Today:** Steamworks account, $100 fee, identity, bank and tax paperwork; Apple Developer Program; decide on Windows signing; trademark search.
2. **Create the app** (type Game); set `MAIN_VITE_STEAM_APP_ID` for release builds; run `npm run steam:smoke` with Steam running (App 480).
3. **Steamworks configuration** per 7.6: stats and achievements (3 hidden) published, Cloud, VC++ redistributable, depots, launch options, platform ticks; optionally bind Progress Stats.
4. **Review the zh-CN text** in `src/shared` and the locale files.
5. **Build** with `npm run dist:mac` (sign, notarize, staple) and `npm run dist:win`; upload both depots to `beta` from the Mac with steamcmd.
6. **Test on real hardware** from `beta` (clean Mac, Windows PC or VM): launch from Steam, unlock an achievement and check the profile, force-quit with a running timer and relaunch, sync between machines through Steam Cloud.
7. **Store page:** capsules and art per research-1 section 6, five or more 1920x1080 screenshots, trailer, honest FAQ, system requirements (macOS 13+, 64-bit Windows).
8. **Submit** store page and build (about 7 business days each), keep Coming Soon public 2+ weeks, then Release. After launch: v1.0.1 fixes, then v1.1 (demo first).
