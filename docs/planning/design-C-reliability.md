# I Wanna Be A Master: Implementation Plan (Design C, Reliability Engineer)

*2026-10-04. Normative for coding agents. Evidence base: research-1 (Steamworks), research-2 (product), research-3 (domain), research-4 (spike) in this folder. Where this plan deviates from a research track it says so.*

## 0. Summary

"I Wanna Be A Master" ships on Steam as a **Game** for Windows x64 and macOS (universal): an offline-first Electron app in which every mastery is a fixed 10,000-hour goal tree, time is captured by a crash-proof timer or manual entries, and ranks, streaks, benchmarks and 46 Steam achievements are *derived* from one durable time log. A lost or corrupted minute is treated as the one unforgivable defect. The design combines a pure integer-only domain core, a main-process timer state machine with heartbeat recovery, an "ack = durable" commit path (device-local redo log, atomic per-device snapshots, tiered backups), deterministic multi-device merge guarded by a conservation check, a sticky achievement ledger, and a fault-injection test suite that runs headlessly against a mock Steam.

The five decisions that matter most:

1. **Stack.** Electron 44.5.1, electron-vite 5.0.0, vite 7.3.6, React 19.3.0, TypeScript 6.0.3 (the spike's verified STABLE matrix). `steamworks.js` 0.4.0 sits behind a `SteamPort`; `MockSteam` is the default for dev, CI and tests.
2. **One log, one reducer.** Time entries are the source of truth; day keys, rollups, streaks, ranks, benchmarks and achievements are pure functions of them. A single `applyEntity` reducer serves live commands, WAL replay and cloud merge.
3. **Crash-only persistence.** A command is acknowledged only after its WAL line is fsynced. Snapshots are atomic per-device checkpoints; only `saves/save-<deviceId>.json` syncs through Steam Cloud, so no file ever has two writers. Startup always runs recovery.
4. **Exact semantics.** Credited minutes (timer, or manual within 72 h) feed streaks and Steam; the rest is progress-only. A practice day is 15 credited minutes, day start 04:00, Rest Tokens bridge gaps (1 per 7 chain days, cap 2). Achievements are declarative `metric >= threshold` rows and are never revoked.
5. **Steam is an output, not a source of truth.** Unlocks and high-water stats are pushed offline-first with read-back verification. No overlay (own toasts), no clear/reset path in production code, manual SteamPipe uploads from a Mac for 1.0.

**Graft candidates:** invariants I1-I10 (4.2); crash-point enumeration on a fault-injecting `MemFs` (10); the single `applyEntity` reducer (5.1); the conservation guard (5.7); the pure Rest Token streak with oracle tests (5.4); the declarative achievement table with golden timelines (7.4, 10); bundle guards (11.4).

## 1. Product vision, pillars, players, positioning

**Vision.** Everyone quotes 10,000 hours. We make it a long, honest game: pick something to master, split it into sub-goals down to minute-sized steps, log every hour, and watch rank, tree and mosaic grow.

**Pillars.** (1) *Trust:* hours are never lost, and the Data Health screen shows the safety work. (2) *Long game:* every mastery is 10,000 h. (3) *Your tree:* sub-goals, minute targets, your own benchmarks. (4) *Honest:* an in-app Honest Page (Ericsson: 10,000 h was an average; Steam hours are not practice hours). (5) *Gentle:* Rest Tokens, no guilt copy, no default notifications. (6) *Light and private:* offline, no account, no telemetry.

**Players.** Self-taught learners, students, musicians, programmers, language learners. Simplified Chinese is co-dominant on Steam (31.4% of users), so English and Simplified Chinese ship together.

**Steam positioning.** Type **Game**: Valve accepts non-game software only in a fixed list that excludes trackers, and all 24 comparables are games. Genres Casual/Indie/Simulation, tags Utilities, Time Management, Idler. The subtitle "10,000-Hour Mastery Tracker" separates the title from the *I Wanna Be the Guy* family; search trademarks before paying for capsule art. Price **$9.99** (about 34 yuan), a permanent free demo in v1.x, cosmetic-only DLC later, macOS support as a differentiator.

## 2. Feature specification

### 2.1 Tiers

|Tier|Scope|
|---|---|
|**v1.0 (Steam launch)**|Masteries and goal tree with 4 templates; stopwatch and countdown timer; manual and "prior experience" entries, edit, split, trash; today ring, heatmap, averages, ETA; streaks with Rest Tokens; 12 ranks with ceremony; benchmarks; 46 achievements with toasts and a gallery; Hour Mosaic and tree graph; Data Health, backups, JSON/CSV export and import; Steam Cloud merge; EN + zh-CN; 3 themes, accessibility; Honest Page; Credits|
|**v1.x**|Free demo build (`EDITION=demo` limits already in constants), Pomodoro cycles, scheduled plan blocks, weekly review, Vacation mode, tray/mini window/global hotkey, zh-Hant/ja/ko and more languages, Rich Presence, bonsai skin, theme DLC, stale-device compaction|
|**Later / never**|Workshop templates, friends view. Never: leaderboards, paid freezes or boosts, forced accounts, ads, telemetry|

Weekly review, Vacation, tray/hotkey and plan blocks (research-2 P0) move to v1.x: each adds state that must be proven before it is trusted.

### 2.2 Masteries and goal tree (decisions 3, 4)

- **Many masteries.** Up to 20 live masteries. A mastery is a root `GoalNode` with target fixed at 600,000 min (10,000 h); title 2-80 chars, colour, icon. Templates (research-2 3.6; each sums to exactly 10,000 h): AI (the user's example: Math 1,000 h and Computer Science 1,500 h, each with four sub-goals, plus ML 2,000, projects 2,500, research 1,000, data/MLOps 700, domain 800, communication 500), Software Engineer, Language, Music.
- **Aggregation.** Hour achievements use the peak credited hours of any single mastery (two extra achievements use the all-mastery total); streaks are global (any mastery on a day); per-mastery streaks feed the UI only.
- **Limits.** Depth <= 8 (root 0), <= 100 children per node, <= 1,000 live nodes per mastery. Targets are integer **minutes >= 1** at any depth, so plans reach minute granularity; the UI accepts `h:mm` or minutes and shows sub-hour targets as "45 min".
- **Allocation.** `child.targetMin <= parent.targetMin` is a hard rule and a parent cannot drop below its largest child. Sibling sums above the parent only warn; the remainder renders as a hatched "Unplanned" segment.
- **Logging anywhere.** Time can be logged on any live, non-archived node, including non-leaf nodes and the root. `rolled = own + Σ children`; progress is uncapped (bars clamp, labels show the true %). Completion is automatic at >= 100% (plus an optional manual "done"); nothing locks.
- **Move, delete, archive.** Move within one mastery only. Delete defaults to **reassign**: the subtree's sessions move to the deleted node's parent, so no ancestor total changes. **Cascade** needs a typed title, writes a `pre-destructive` backup and is restorable from Trash for 30 days (shared `deletedAt`). Archive hides a subtree, keeps its hours everywhere and blocks new timers. Hours are never silently lost.

### 2.3 Time capture (decision 5)

- **One global timer**, owned by the main process. Modes: *stopwatch* and *countdown* focus blocks (presets 25/50/90/custom; at zero it chimes, prompts and **keeps counting**, never auto-stops). Switching node = stop + start.
- **Pause, sleep and gaps commit the running segment as a Session at once**, so every session is one contiguous interval. A timer segment under 5 s is discarded as accidental; longer ones are kept (the log counts seconds). This replaces research-3's 60 s floor, which would silently drop minutes in pause/resume habits.
- **Crash and sleep.** A fsynced `timer.json` heartbeat every 15 s means a kill loses at most 15 s; recovery commits the segment with `flags.recovered` and never auto-resumes. `powerMonitor` suspend commits up to the suspend instant. Elapsed uses monotonic deltas, so wall-clock edits and DST cannot add or remove time. A tick gap > 120 s without a suspend event pauses with reason `gap` and offers "add the missing N min as a manual entry".
- **Forgotten timer.** Prompt at 4 h (setting 1-11 h), then every 2 h: Keep / Stop now / Stop at HH:MM. Unanswered, a 12 h hard cap commits with `autoCapped` and goes idle. Optional idle detection (off by default) offers Keep / Trim / Trim and stop.
- Closing the window or quitting while running asks to stop and save; OS shutdown commits synchronously. A running timer holds `powerSaveBlocker('prevent-app-suspension')` (setting, default on). The app quits when the last window closes, on every OS.

### 2.4 Manual entries and editing

Manual entries: local start + duration (1 min to 12 h), not in the future (+60 s tolerance), no overlap with other timer/manual sessions or the running timer. **Prior experience** ("baseline") entries have no interval, count for rank and progress only, and are labelled everywhere. Note and node can always be edited; time edits revalidate and drop credit unless the new interval lies inside the old one. Split (both parts >= 60 s), delete (tombstone, Trash 30 days, restore).

### 2.5 Days and streaks (decision 6)

- A day starts at `dayStartHour` (default 04:00, setting 0-6). Each session stores `tzOffsetMin`; day keys are derived and sessions split exactly across boundaries, so history is stable when the player travels.
- A **practice day** has >= 15 credited minutes, a fixed constant rather than a setting, so UI and Steam never disagree. The **global** chain feeds Steam; per-mastery chains (same rules, own tokens) feed the UI.
- **Rest Tokens:** every 7th practice day of a chain earns one token (cap 2). A completed unpracticed day consumes a token and keeps the chain without adding length; with no token the chain breaks. Eastward travel can skip a calendar date: two practice days two dates apart but under 22 h apart in real time chain for free. A manual entry for a missed day within 72 h repairs it. The best chain is kept forever; there is no paid repair and no "streak lost" modal.

### 2.6 Credit and integrity (decision 7)

Each session carries `credit`: **full** (counts for streaks and Steam) or **progress** (rank, tree, benchmarks, charts only). Timer segments are full; manual entries are full iff they end <= 72 h before entry; older manual entries, CSV imports, baseline and any overlapping or clock-suspect segment are progress. Credited time is capped at 16 h per local day. When Steam is up, a start or stop with the system clock more than 5 min from Steam's server time marks the segment progress and tells the player. Future-dated timer data earns nothing until real time catches up. The threat model is honest mistakes and casual inflation; tamper-proof saves are a non-goal.

### 2.7 Ranks, benchmarks, projections (decision 8)

- **12 ranks** per mastery at 0/10/50/100/250/500/1,000/2,500/5,000/7,500/9,000/10,000 h of all-credit progress; a ceremony fires only on a live local crossing. After 10,000 h the mastery turns gold and keeps counting.
- **Benchmarks.** Hours threshold on any node (1..node target), optional target date, <= 20 per node, "quick add 100/200/300 h" chips. Reached = `rolledSec >= thresholdMin*60`; `reachedAt` is derived and may clear if hours are later deleted. Crossings after any totals-changing mutation coalesce into one toast. Steam's list is fixed per App ID, so user benchmarks cannot be 1:1 achievements; three generic ones reward using them.
- **Projection.** Pace = 30-day average of tracked minutes per day (needs >= 7 practiced days); lead with the next rank's ETA, then Master; what-if slider 1-6 h/day; never red.

### 2.8 Safety features

Data Health screen (last save, WAL state, backups, quarantined files, cloud devices, Steam status, "Verify data now"); restore from any backup; Trash; JSON/CSV export; read-only safe mode when validation fails; diagnostics copy without goal titles.

## 3. Tech stack (decision 1)

|Layer|Pin (exact)|Rationale|
|---|---|---|
|Shell|electron 44.5.1 (Node 24.21.0, Chromium 152)|dev, packaged and Rosetta runs verified; macOS 13+|
|Build|electron-vite 5.0.0, vite 7.3.6, @vitejs/plugin-react 5.2.0|electron-vite 5 rejects vite 8 (ERESOLVE); EDGE rests on a beta|
|Language|typescript 6.0.3, @types/node 24.19.1|TS 7 has no JS API and breaks typescript-eslint; CI on Node 24|
|UI|react, react-dom 19.3.0 (+@types 19.3.0), tailwindcss + @tailwindcss/vite 4.3.3, zustand 5.0.15, d3-hierarchy 3.1.2 (+@types 3.1.7); own SVG/canvas charts|fewest moving parts; no recharts or xyflow|
|Data|zod 4.6.5|one schema source for saves, IPC and WAL|
|i18n|i18next 26.4.2, react-i18next 17.0.15, `Intl`|no date library: integer day math plus `Intl`|
|Fonts, audio|@fontsource-variable/inter, /jetbrains-mono, /noto-sans-sc (all 5.3.0); zzfx 1.4.0|OFL, MIT|
|Steam|steamworks.js 0.4.0; fallback alias `npm:@pipelab/steamworks.js@0.12.2`; hatch steamworks-ffi-node 0.11.3 (not installed)|matched `.node` + Valve library pair|
|Test|vitest + @vitest/coverage-v8 5.0.3, jsdom 30.1.1, @testing-library/react 16.3.3, /dom 10.4.1, /jest-dom 7.0.1, /user-event 14.6.7, fast-check 4.10.2, axe-core 4.13.0, @playwright/test 1.63.0|spike-verified runners|
|Lint, format|eslint 10.12.0, typescript-eslint 8.71.0, @eslint/js 10.0.1, globals 17.13.0, prettier 3.9.9|typed linting verified in the spike|
|Package|electron-builder 26.15.3|mac universal; win dir cross-build without wine|

No `electron-updater`, no SQLite, no analytics. Everything except `steamworks.js` is a `devDependency` (Vite bundles it); `allowScripts` denies every install script.

**Rejected.** *Tauri 2:* no Rust toolchain on the 9 GB dev Mac, two web engines to test for CJK/IME, young Steam plugins, same overlay problem. *Godot + GodotSteam:* best overlay, but text forms, CJK IME, screen-reader support and the Vitest/RTL/Playwright toolchain are far weaker. *Unity:* heavy install, weak text UI. *SQLite (`node:sqlite` is RC):* WAL sidecars cannot be union-merged by Steam Cloud. *Event sourcing:* only a device-local redo log. *steamworks-ffi-node primary:* you supply the SDK; koffi breaks cross-builds. *EDGE (vite 8, TS 7):* beta dependency. *recharts, @xyflow:* heavy, awkward in jsdom.

## 4. Architecture

### 4.1 Layers and data flow

Hexagonal, enforced by tsconfig and ESLint:

- `src/domain` (**pure**): entities, Zod schemas, algorithms. Compiles with `types: []` (no Node, DOM or Electron types); `Date.now`, `Math.random` and id generation are banned, so time and ids arrive through `DomainCtx`.
- `src/core` (**Electron-free application layer**): ports (`FsPort`, `ClockPort`, `IdPort`, `PowerPort`, `SteamPort`, `LoggerPort`, `DialogPort`), persistence, timer engine, Steam sync, data IO and `createApp()` implementing `AppApi`. Testable in Vitest with `MemFs`, `FakeClock`, `FakePower`, `MockSteam`.
- `src/main` (Electron adapters): windows, lifecycle, `powerMonitor`/dialog/fs adapters, real Steam loader, logging, IPC registry. `src/preload`: typed `contextBridge` API. `src/renderer`: React UI over a **read-only replica**.

Flow: renderer `invoke(command)` -> main validates (Zod) -> domain returns a `Patch` (entity upserts) -> `PersistenceEngine.commit` appends it to the WAL (fsync) -> `applyEntity` updates in-memory state -> `state.patch` event -> the renderer applies it to its replica and recomputes memoized selectors with the same pure domain functions -> derived follow-ups (benchmark `reachedAt`, unlocks, high-water) are further commits -> Steam sync queue. Startup: single-instance lock, paths, logger, non-blocking Steam init, recovery (6.4), window.

### 4.2 Reliability invariants (each has a named test)

- **I1 Ack = durable:** a command returns ok only after its WAL line is fsynced; a failure leaves memory unchanged.
- **I2 Conservation:** live session seconds never decrease except through an explicit user delete or edit; merges, migrations, imports and repairs pass `assertNoLoss`.
- **I3 One idempotent reducer:** `applyEntity` is commutative, associative and idempotent per entity, so replaying a WAL prefix twice is harmless.
- **I4 Single writer** per synced file.
- **I5 Verify before replace:** a snapshot replaces the current file only after its temp file was re-read and validated; the replaced file becomes `backups/prev`.
- **I6 Monotonic ledger:** unlocks and high-water never decrease; no production code path can clear a Steam achievement.
- **I7 Derived, not stored:** day keys, rollups, streaks, ranks; `reachedAt` is a recomputable cache.
- **I8 Purity** of the domain, checked at compile time.
- **I9 Foreign files are read-only;** unreadable ones are skipped, never deleted.
- **I10 Unknown fields survive** (`passthrough`), so an older device never strips a newer device's data.

### 4.3 Directory layout

```
iwannabeamaster/
  package.json .npmrc electron.vite.config.mts vitest.config.mts electron-builder.yml playwright.config.ts eslint.config.mjs tsconfig*.json
  build/ (icon.png, entitlements.mac.plist)   steam/ (achievements.csv, *.tmpl, upload.sh, store/)   licenses/ (ASSETS.json, OFL.txt)
  scripts/ selftest test-tz purity-check gen-steam-data render-assets check-i18n check-licenses bundle-guards pack-verify
  src/domain/ constants errors result types/ schema/ time/ sessions/ tree/ templates/ streaks/ ranks/ calendar/ benchmarks/ stats/
              achievements/ merge/ migrations/
  src/core/   ports fs/ wal/ persistence/ timer/ steam/ io/ app/
  src/shared/ ipc/ api edition i18n/ locales/{en,zh-CN}/<namespace>.json
  src/main/   index window ipc adapters/ logging selftest testHooks      src/preload/index
  src/renderer/ index.html src/{app,ui,state,audio,styles,features/{home,onboarding,tree,timer,log,stats,achievements,celebrate,settings,data,honest,credits}}
  tests/      setup-renderer e2e/ helpers/ fixtures/{saves,timelines}/        docs/planning/ research-1..4, design-*.md, PLAN.en.md
```

### 4.4 Typed IPC contract (`src/shared/ipc/contract.ts`, written by T01)

One invoke channel `iwbam:invoke` and one event channel `iwbam:event`. Names are allow-listed in a registry `{ name: { in: ZodSchema, out: ZodSchema } }`; every handler checks `event.senderFrame` origin and validates input. The preload exposes only `window.iwbam = { invoke, on, version }`.

- **Commands** (return `Result<T, AppError>`): `mastery.create`; `node.create|update|move|setArchived|setDone|delete|restore`; `benchmark.upsert|delete`; `session.addManual|addBaseline|update|split|delete|restore`; `timer.start|pause|resume|stop|answerPrompt`; `settings.update {scope: synced|device}`; `ui.markSeen`; `data.export|import|verify|listBackups|restoreBackup|openFolder`; `steam.retry`.
- **Queries:** `app.hydrate` (full replica: entities, settings, timer, steam status, devices, `seq`), `app.info`, `data.health`, `steam.status`.
- **Events:** `state.patch {seq, puts}` (a gap in `seq` triggers re-hydrate), `timer.state` (also a 15 s heartbeat), `toast {kind: achievement|rank|benchmark|info|warn}`, `prompt {id, kind: forgotten|idle|sleep-gap|quit-confirm}`, `steam.status`, `data.health`, `app.fatal`.

### 4.5 Error handling

Domain and core return `Result<T, E>` with codes `ROOT_TARGET_FIXED, CHILD_EXCEEDS_PARENT, TARGET_BELOW_CHILD, DEPTH_LIMIT, CHILD_LIMIT, NODE_LIMIT, MASTERY_LIMIT, CYCLE, CROSS_MASTERY, ROOT_IMMOVABLE, NODE_DELETED, NODE_ARCHIVED, OVERLAP, FUTURE, TOO_SHORT, TOO_LONG, E_INVALID, E_STORAGE, E_READONLY, E_INTERNAL`. Exceptions mean bugs. A storage failure shows a "not saved" banner and retries every 5 s while timer data stays in `timer.json`. A validation failure after load or merge enters **safe mode** (read-only, backup taken, restore and diagnostics offered). `uncaughtException` in main logs, shows a dialog and calls `app.relaunch()`: crash-only, since recovery is the normal startup. A renderer crash reloads the window and leaves the timer alone; every screen has an error boundary.

### 4.6 Security

`contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`; navigation and `window.open` denied; permission requests denied; `shell.openExternal` only for allow-listed https URLs; no remote content. CSP meta: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'`. Release fuses: `runAsNode` off, `enableNodeOptionsEnvironmentVariable` off, `enableNodeCliInspectArguments` off, embedded asar integrity on, `onlyLoadAppFromAsar` on; `grantFileProtocolExtraPrivileges` stays default because the renderer loads over `file://` (the packaged selftest decides whether any fuse must be relaxed; the inspect fuse also means Playwright E2E runs against the unpackaged build). CSV cells starting `=+-@` get a `'` prefix; test hooks are compiled out of production (bundle guard).

## 5. Domain model

### 5.1 Entities and the single reducer

```ts
type Id = string; type EpochMs = number; type DayKey = string;            // DayKey is derived, never stored
interface Syncable { id: Id; createdAt: EpochMs; updatedAt: EpochMs; updatedBy: Id; deletedAt: EpochMs | null }
interface GoalNode extends Syncable { masteryId: Id; parentId: Id | null; title: string; note: string; targetMin: number;
  sortKey: number; color: string | null; icon: string | null; archivedAt: EpochMs | null; doneAt: EpochMs | null; fromTemplate: boolean }
interface Session extends Syncable { nodeId: Id; startedAt: EpochMs; durationSec: number; tzOffsetMin: number;
  source: 'timer' | 'manual' | 'baseline' | 'import'; credit: 'full' | 'progress'; note: string; runId: Id | null;
  flags: { recovered?: true; autoCapped?: true; edited?: true; overlap?: true; clockSkew?: true } }  // timer: id = segmentId
interface Benchmark extends Syncable { nodeId: Id; label: string; thresholdMin: number; targetDate: DayKey | null;
  creditedAtCreationSec: number; reachedAt: EpochMs | null }
interface UnlockRecord { key: string; unlockedAt: EpochMs; metric: string; value: number; steamSyncedAt: EpochMs | null; origin: 'local' | 'steam' }
type HighWater = Record<StatName, number>;                                 // grow-only
interface Settings { dayStartHour: 0|1|2|3|4|5|6; weekStartsOn: 0|1; dailyTargetMin: number; forgottenPromptHours: number;
  locale: 'auto' | 'en' | 'zh-CN'; theme: 'paper' | 'ink' | 'contrast'; seen: Record<string, true>; updatedAt: EpochMs; updatedBy: Id }
type Entity = { k: 'node'; v: GoalNode } | { k: 'session'; v: Session } | { k: 'benchmark'; v: Benchmark }
            | { k: 'unlock'; v: UnlockRecord } | { k: 'highWater'; v: HighWater } | { k: 'settings'; v: Settings };
type Patch = readonly Entity[];            // returned by every command, stored as one WAL line, sent as one event
interface DomainCtx { now: EpochMs; deviceId: Id; newId(): Id; stamp(): EpochMs; limits: Limits; dayStartHour: number }
```

`applyEntity(state, e)`: nodes, sessions and benchmarks keep the version with the larger `(updatedAt, updatedBy)`; tombstones are ordinary versions with `deletedAt` set, so a later edit resurrects and an earlier edit loses; unlocks union by key (min `unlockedAt`, min non-null `steamSyncedAt`); high-water is a per-key max; settings are last-writer-wins. `stamp() = max(wallNow, clock + 1)` with `clock = max(all stamps seen)`, so an edit made after seeing another device's data always wins. Device-local files (`device.json`, `timer.json`) never enter a `Patch`. Editing a node's title or target clears `fromTemplate`.

### 5.2 Tree algorithms

- `rollup`: one O(S+N) pass. `own[n] = Σ durationSec` of live sessions; nodes sorted by depth descending add `rolled[child]` into the parent. Credited variants sum only `credit === 'full'`.
- `allocation(n) = {allocated: Σ live children target (archived included), unallocated: max(0, target - allocated), over: max(0, allocated - target)}`.
- Every mutation (`createMastery, createNode, updateNode, moveNode, reorderNode, setArchived, deleteNode(reassign|cascade), restoreBatch`) is pure: `(ReadState, input, DomainCtx) -> Result<Patch>`. Siblings order by midpoint `sortKey`, renormalised to steps of 1000 when a gap drops below 1e-6. `validateTree`: one root per mastery, acyclic, live node => live parent, live session => live node, root target 600,000.

### 5.3 Day bucketing and credit

```ts
const DAY = 86_400_000, H = 3_600_000;
const dayKey = (t, off, dsh) => new Date(t + off*60_000 - dsh*H).toISOString().slice(0, 10);
const nextBoundary = (t, off, dsh) => { const sh = off*60_000 - dsh*H; return Math.floor((t + sh)/DAY)*DAY + DAY - sh; };
function splitByDay(s, dsh): Map<DayKey, number> {          // seconds per day; Σ === durationSec exactly
  const end = s.startedAt + s.durationSec*1000, out = new Map(); let t = s.startedAt;
  while (t < end) { const b = Math.min(nextBoundary(t, s.tzOffsetMin, dsh), end), k = dayKey(t, s.tzOffsetMin, dsh);
    out.set(k, (out.get(k) ?? 0) + (b - t)/1000); t = b; }
  return out; }
```

`creditedDays(sessions, {dsh, nowMs})` splits live `credit === 'full'` sessions with `startedAt <= nowMs + 5 min`, caps each day at 57,600 s and returns `Map<DayKey, {sec, firstStart, lastEnd}>`; per-mastery metrics cap per mastery per day. `creditFor(source, endedAt, enteredAt)`: timer -> full; manual -> full iff `endedAt >= enteredAt - 72 h`; baseline and import -> progress. The domain uses integers and UTC getters only (no `Temporal`, no tz database); zone conversion happens at the UI edge with `new Date(y, m, d, h, mi)` (gaps resolve forward, ambiguous times take the earlier instant).

### 5.4 Streaks with Rest Tokens

```ts
function computeStreak(days: ReadonlyMap<DayKey, DayInfo>, today: DayKey): StreakResult {
  const minSec = PRACTICE_DAY_MIN * 60, practiced = (n: number) => (days.get(keyOf(n))?.sec ?? 0) >= minSec;
  const nums = [...days].filter(([, d]) => d.sec >= minSec).map(([k]) => dayNum(k)).sort((a, b) => a - b);
  if (!nums.length) return EMPTY; const t = dayNum(today);
  const zoneJump = (n: number) => practiced(n-1) && practiced(n+1) && days.get(keyOf(n+1))!.firstStart - days.get(keyOf(n-1))!.lastEnd < 22*H;
  let len = 0, tokens = 0, longest = 0, used = 0; const bridged: DayKey[] = [];
  for (let n = nums[0]; n <= t; n++) {
    if (practiced(n)) { len++; if (len % REST_TOKEN_EVERY === 0) tokens = Math.min(REST_TOKEN_CAP, tokens + 1); longest = Math.max(longest, len); }
    else if (n === t) { /* today is still open: neither extends nor breaks */ }
    else if (zoneJump(n)) { /* a calendar date skipped by eastward travel: free bridge */ }
    else if (tokens > 0) { tokens--; used++; bridged.push(keyOf(n)); }
    else len = 0;                                   // chain broken (tokens is already 0)
  }
  return { current: len, longest, tokens, tokensUsed: used, bridgedDays: bridged, atRisk: len > 0 && !practiced(t) };
}
```

The function is pure, so a backfilled day within 72 h simply re-derives a longer chain and un-consumes the token. Tests compare it with a day-by-day brute-force oracle and hand-computed goldens.

### 5.5 Ranks, benchmarks, statistics

`RANKS` are the 12 hour thresholds of 2.7 with EN and 简体中文 names from research-2 section 3.1 (Newcomer 初出茅庐 ... Master 大师), stored as data and i18n keys. Rank index = highest threshold with `rolledSec >= h*3600`.

`detectBenchmarkChanges(before, after, ctx) -> Patch`: for benchmarks on nodes whose rollup changed, `reachedAt` goes null -> `stamp()` on a crossing (event) and non-null -> null if hours fell below. A benchmark counts as *beaten* for Steam only if `creditedRolledSec >= threshold` and `threshold*60 - creditedAtCreationSec >= 3600`.

Statistics are pure, with a brute-force oracle in tests: `dayTotals` over non-baseline sessions of any credit, a 371-day heatmap (`level = ceil(4*sec/ref)`, `ref = max(1800, p95)`), 7/30-day averages (denominator `min(N, days since first session + 1)`), projection (`null` under 7 practiced days in 30 or at rate 0; `eta = today + ceil(remainingSec/rateSec)`), per-node breakdown, and `mosaicCells` (one cell per whole hour, chronological, baseline first, coloured by root branch).

### 5.6 Achievement evaluation

```ts
interface AchievementDef { key: string; metric: MetricKey; threshold: number; hidden: boolean; stat?: { name: StatName; unlockValue: number } }
computeMetrics(state, now): Metrics                          // names in 7.4; all pure functions of the log
evaluate(defs, metrics, ledger, now): UnlockRecord[]         // returns only keys absent from the ledger
nextHighWater(metrics, highWater): HighWater                 // per-stat max(old, new)
```

Evaluation runs after each commit (immediately after a timer commit, otherwise debounced 250 ms), at startup, after a merge and when Steam becomes ready. Thresholds crossed together (merge, import) unlock together. A crash between a session commit and its unlock is healed by `reconcileDerived()` at the next start. Deleting sessions never revokes anything; the UI says "Earned on <date>" and adds a quiet "history edited" note if the live metric fell.

### 5.7 Merge, repair, conservation guard

`mergeSaveData(a, b)` folds with `applyEntity` semantics (`devices` union, `clock` max). `repair(state)` is deterministic and follows a merge: (1) a live session whose node is tombstoned or missing moves to the nearest live ancestor, and a tombstoned root with live sessions is resurrected; (2) cycles from concurrent opposite moves are cut by re-parenting the smallest id to its mastery root. Benchmark `reachedAt` is recomputed afterwards by `reconcileDerived()`. Repair writes use stamp `clock + 1` and `updatedBy = 'repair'`, so devices that merged the same inputs converge. Tests assert the three merge laws on `mergeSaveData`, and commutativity, idempotence, validity and no loss on `repair ∘ merge`.

`assertNoLoss(inputs, output)`: every session, node and benchmark id live in at least one input and tombstoned in none must be live in the output, and `Σ live seconds(output) >= max Σ live seconds(input) - Σ seconds tombstoned in some input`. A failing guard aborts the write, keeps the previous file and enters safe mode.

### 5.8 Constants (`src/domain/constants.ts`)

MASTERY_TARGET_MIN 600000 · MAX_DEPTH 8 · MAX_CHILDREN 100 · MAX_NODES_PER_MASTERY 1000 · MAX_MASTERIES 20 · MAX_BENCHMARKS_PER_NODE 20 · MIN_TIMER_SEGMENT_SEC 5 · MIN_MANUAL_SEC 60 · MAX_SESSION_SEC 43200 · MANUAL_CREDIT_WINDOW_H 72 · DAILY_CREDIT_CAP_SEC 57600 · PRACTICE_DAY_MIN 15 · REST_TOKEN_EVERY 7 · REST_TOKEN_CAP 2 · ZONE_JUMP_BRIDGE_H 22 · HEARTBEAT_SEC 15 · GAP_THRESHOLD_MS 120000 · TICK_AGREE_MS 2000 · HARD_CAP_H 12 · CLOCK_SKEW_TOLERANCE_SEC 300 · CHECKPOINT_DEBOUNCE_MS 5000 · CHECKPOINT_MAX_WAIT_MS 30000 · TRASH_DAYS 30 · TOMBSTONE_BLANK_DAYS 90. A `LIMITS` object keyed by `EDITION` (`'full' | 'demo'`) holds the limits, so a demo build is a configuration change.

## 6. Persistence and sync (decision 10)

### 6.1 Files

`app.setPath('userData', <appData>/IWannaBeAMaster)` is frozen before `ready` (dev builds use `IWannaBeAMaster-dev`; `IWBAM_DATA_DIR` overrides; tests and E2E refuse the real directory). Windows `%APPDATA%\IWannaBeAMaster`, macOS `~/Library/Application Support/IWannaBeAMaster`:

```
saves/save-<deviceId>.json              synced by Auto-Cloud; written only by this device
device.json  timer.json                 device-local (deviceId, name, idle, keep-awake, UI scale, sounds; heartbeat)
wal/wal-<deviceId>-<firstSeq>.jsonl     device-local redo log, one fsynced line per commit: crc32hex TAB {"seq","ts","puts"} LF
backups/{prev,auto,weekly,monthly,pre-migrate,pre-destructive}/*.json.gz
quarantine/  logs/                      never synced, never auto-deleted (logs rotate)
```

JSON keeps saves inspectable and mergeable (measured: 20k sessions = 7.7 MB, 38 ms write). Envelope `{format:'iwbam-save', schemaVersion, checksum, meta:{deviceId, writeSeq, walSeq, savedAt, appVersion}, data}`; `checksum` is sha256 over the key-sorted `data`.

### 6.2 Commit path (I1)

validate -> domain `Patch` -> `wal.append` (write + fsync; libuv issues `F_FULLFSYNC` on macOS) -> `applyEntity` -> events. Why a redo log on top of snapshots: rewriting a multi-MB file per edit is slow and is the step most exposed to Windows antivirus rename failures and full disks, while a 300-byte fsynced append is not. Critical paths (timer commit, suspend, quit) use the synchronous variant. Batches over 2,000 entities (imports) skip the WAL and force a checkpoint after a `pre-destructive` backup. One queue serialises writes; a failed append returns `E_STORAGE` and changes nothing. A timer commit appends to the WAL, then updates memory, then deletes `timer.json`; a crash in between is harmless because `Session.id = segmentId` makes the replay idempotent.

### 6.3 Checkpoint and backups

Debounced 5 s after the last commit (max wait 30 s), and forced on quit, suspend and before any merge: canonical checksum -> write `.tmp-<pid>` -> fsync -> **re-read the temp file, parse, checksum, validate** -> copy the current file to `backups/prev` (at most every 5 min) -> rename the temp over it (retry `EPERM/EBUSY/EACCES` at 50/150/400 ms) -> fsync the directory (POSIX only). WAL segments rotate daily (or at 4 MB) and are deleted only after 14 days, so a bad snapshot is recoverable losslessly from an older backup plus WAL replay. Backups are gzip: `prev`, 14 daily, 8 weekly, 12 monthly, `pre-migrate-v{n}` x3, `pre-destructive-{ts}` x5; a 300 MB cap trims oldest dailies first.

### 6.4 Load and recovery (the only startup path)

1. Remove stale `.tmp-*`. 2. Load the own snapshot: parse, checksum, Zod, migrate (after a `pre-migrate` backup). On failure move it to `quarantine/` and try `backups/prev`, dailies newest first, then other devices' files, else start empty without overwriting anything. 3. Replay every WAL segment through `applyEntity` (a torn last line is ignored, a bad middle line is skipped and logged); this also closes the gap after a restore. 4. Read foreign `saves/save-*.json` read-only (invalid or newer-schema files are skipped with a warning), `mergeSaveData` all, `repair`, `assertNoLoss`. 5. If the result differs from the snapshot, checkpoint. 6. Recover `timer.json` (commit the segment, then delete the file). 7. `reconcileDerived()`: recompute benchmarks, evaluate achievements, enqueue Steam sync. The UI states which source was restored.

### 6.5 Migrations

`MIGRATIONS[n]` upgrades raw JSON n -> n+1 before Zod and after a backup. A released migration and its frozen `tests/fixtures/saves/save-v{n}.json` never change. Additive optional fields use Zod defaults without a version bump. A newer `schemaVersion` opens read-only for that file.

### 6.6 Steam Cloud and multi-device

Auto-Cloud syncs `saves/` only (7.6). On a new machine Steam downloads the other devices' files before launch; we merge and write our own. Merge also runs on window focus when a foreign file's mtime or size changed. Per-entity last-writer-wins loses only the older of two concurrent edits to the *same* record. Cloned profiles (same `deviceId`) are undetectable; compare-before-write and the backups bound the damage. If Steam Cloud is disabled, Data Health says so and points to export.

### 6.7 Export and import

JSON export is the save envelope. CSV: `sessions.csv` and `goals.csv` (RFC 4180, UTF-8 BOM, formula-prefix guard). Import is merge (default) or replace (after `pre-destructive`); CSV rows become `source: 'import'`, `credit: 'progress'`, all-or-nothing with line-numbered errors.

## 7. Steam integration (decision 2)

### 7.1 Port and adapters

```ts
interface SteamPort { readonly kind: 'real' | 'mock' | 'offline'; init(): { ok: boolean; reason?: string };   // never throws
  shutdown(): void; available(): boolean; language(): string | null; serverTimeSec(): number | null; cloudEnabled(): boolean | null;
  achievementUnlocked(key: string): boolean | null; unlockAchievement(key: string): boolean;                 // no clear method exists
  statInt(name: string): number | null; setStatInt(name: string, v: number): boolean; storeStats(): boolean;
  setRichPresence(key: string, value: string | null): void }
```

`MockSteam` (default in dev, CI and tests; in memory plus an optional `steam-mock.json` so E2E can assert) and `OfflineSteam` (`available()` false, used when init fails) implement it. `RealSteamAdapter` lazy-imports `steamworks.js` inside try/catch; `serverTimeSec` uses `utils.getServerRealTime()` (present in steamworks.js `main`; T12 checks the installed d.ts and returns null if absent). `IWBAM_STEAM=mock|real|auto` (packaged default `auto`); a packaged build without `IWBAM_APPID` runs `offline`.

### 7.2 Init flow

Only when packaged and `auto`: `restartAppIfNecessary(APP_ID)` before any window (true -> quit); never in dev or test. Then `init(APP_ID)` in try/catch and a `steam.status` event. No `steam_appid.txt` ships. While unavailable, retry init every 60 s for 10 min, then every 5 min. The app quits when the last window closes so Steam playtime stops. The overlay stays off.

### 7.3 Sync algorithm (`AchievementSyncService`)

Queue = ledger records with `steamSyncedAt == null`, plus stats whose high-water exceeds Steam's value. When `available()`: `unlockAchievement(key)` (steamworks.js `activate` = set + store), then **verify with `achievementUnlocked(key)`** before writing `steamSyncedAt`. Stats: read `statInt`, `setStatInt` only if higher, then one `storeStats()` (right after an unlock, otherwise at most every 5 min and at quit). Failures retry at 30 s, 5 min, 30 min. After init, a key Steam reports unlocked but the ledger lacks is added with `origin: 'steam'` and no toast. Our own toast is always drawn.

### 7.4 Achievements (46 of the 100 allowed)

Text is entered in Steamworks for `english` and `schinese`; "credited" is defined in 2.6. Hour and streak descriptions: EN "Log {N} verified hours on a single mastery." / ZH "在同一个目标上累计 {N} 个有效小时。"; EN "Practice at least 15 minutes a day, {N} days in a chain (Rest Tokens bridge gaps but add nothing)." / ZH "连续 {N} 天每天至少练习 15 分钟（休息券可续链，但不计入天数）。"

**`HOURS_{N}`** (metric `peakMasteryMin >= N*60`; progress stat `STAT_PEAK_MASTERY_MIN`, unlock value N*60): 1 First Hour/第一小时; 10 Warming Up/热身完毕; 50 Getting Serious/动真格了; **100 The First Percent/百分之一; 200 Rain or Shine/风雨无阻; 300 Three Hundred Strong/三百壮士**; 500 Half a Thousand/半千; 1000 Four Digits/四位数; 2500 Quarter-Master/四分之一大师; 5000 Halfway Up the Mountain/半山腰; 7500 The Last Quarter/最后四分之一; 10000 I Wanna Be A Master/我想成为大师.

**`TOTAL_1000`, `TOTAL_10000`** (`totalCreditedMin`; `STAT_TOTAL_MIN` 60,000 / 600,000; "Credit N hours across all masteries" / "所有目标累计 N 个有效小时"): Thousand Hours, Many Roads/千时殊途; A Life of Practice/一生功课.

**`STREAK_{N}`** (metric `bestStreakDays >= N`; `STAT_BEST_STREAK_DAYS`): 3 Spark/星火; 7 One Full Week/整整一周; 14 Fortnight/两周不辍; 30 Thirty Days Strong/三十而立; 60 Two Months Steady/两月如一; **100 Hundred-Day Flame/百日不辍; 200 Two-Hundred-Day Flame/二百日不辍; 300 Three-Hundred-Day Flame/三百日不辍**; 365 Once Around the Sun/绕日一周; 500 Five Hundred Days/五百日长明; 1000 Thousand-Day Flame/千日不辍.

|API (H = hidden)|EN name: description|ZH name: description|Metric >= value|Stat|
|---|---|---|---|---|
|FIRST_WISH|I Wanna Be...: Create your first mastery.|我想成为……：创建你的第一个目标。|masteriesCreated 1||
|DAY_ONE|Day One: Credit 15 minutes in one session.|第一天：单次练习满 15 分钟。|maxCreditedSessionMin 15||
|DIVIDE_CONQUER|Divide and Conquer: Split a goal into sub-goals.|分而治之：把目标拆成子目标。|userSplitNodes 1||
|GO_DEEP|Three Levels Deep: Log time on a leaf three levels down.|深耕三层：在第三层的子目标上记录时间。|deepLeafLogged 1 (depth >= 3, 30 own credited min)||
|TREE_BRANCHES_10|Fully Branched: Log time in 10 sub-goals of one mastery.|枝繁叶茂：在同一目标的 10 个子目标中记录时间。|branchesLogged 10 (>= 10 credited min each)|BRANCHES_LOGGED 10|
|TO_THE_MINUTE|Plan to the Minute: Fill a sub-goal planned under an hour.|精确到分钟：完成一个计划不足一小时的子目标。|minuteNodesCleared 1 (5 <= target < 60 min, depth >= 2)||
|NODE_CLEARED|Node Cleared: Fill a sub-goal budget of 10 hours or more.|关卡通过：用满一个 10 小时以上的子目标预算。|bigNodesCleared 1||
|ALL_ACCOUNTED|Every Hour Accounted For: Allocate all 10,000 hours to sub-goals.|每一小时都有去处：把 10,000 小时全部分配给子目标。|allAccounted 1 (>= 4 user-made children of >= 100 h summing to 10,000 h)||
|OWN_YARDSTICK|Your Own Yardstick: Set a custom benchmark.|自订标尺：设定自己的基准线。|benchmarksCreated 1||
|BENCHMARK_BEATEN|Benchmark Beaten: Reach a benchmark you set.|达标：达成你自己设定的基准线。|benchmarksBeaten 1||
|MILESTONE_MAKER|Milestone Maker: Reach 5 of your own benchmarks.|里程碑收藏家：达成 5 个自设基准线。|benchmarksBeaten 5|BENCH_HIT 5|
|DAILY_HOUR|A Solid Hour: Credit 60 minutes in one day.|扎实一小时：单日有效练习满 60 分钟。|bestDayMin 60||
|GOOD_DAYS_30|Thirty Good Days: Reach 60 minutes on 30 different days.|三十个好日子：在 30 个不同的日子里各练满 60 分钟。|goodDays 30|GOOD_DAYS 30|
|DEEP_DIVE|Deep Dive: One uninterrupted 90-minute timer session.|深潜：一次不间断的 90 分钟计时。|longestTimerSegmentMin 90||
|REST_WELL|Rest Is Part of the Plan: A Rest Token saves your chain.|休息也是计划：休息券守住了你的连续练习。|restTokensUsed 1||
|MANY_PATHS|Many Paths: Credit 50 hours in each of 3 masteries.|多线并进：在 3 个目标上各累计 50 个有效小时。|masteriesAt50h 3|MASTERIES_50H 3|
|SECRET_FINE_PRINT (H)|Read the Fine Print: Open the Honest Page.|细读小字：打开「诚实页」。|honestPageOpened 1||
|SECRET_ROOSTER (H)|Rooster's Call: Practice 30 minutes starting between 05:00 and 07:00.|闻鸡起舞：05:00 至 07:00 之间开始并练满 30 分钟。|roosterSessions 1||
|SECRET_NEW_YEAR (H)|New Year, Same Practice: Practice on 1 January or Lunar New Year.|新年也练习：在元旦或春节当天练习。|newYearDays 1 (hard-coded date table)||
|SECRET_COMEBACK (H)|Back in the Saddle: Return after 30 or more days away.|重整旗鼓：离开 30 天以上后重新开始练习。|comebacks 1||
|SECRET_PIVOT (H)|A Wise Pivot: Archive a goal with 10+ hours and start another. That is not quitting.|及时转向：归档一个已练 10 小时以上的目标并开启新目标。这不叫放弃。|pivots 1||

Count: 12 + 2 + 11 + 21 = 46. Creation-style metrics (`userSplitNodes`, `allAccounted`) ignore `fromTemplate` nodes; time-based metrics use credited time only, in floored minutes; `honestPageOpened` reads `settings.seen`. Steam-facing rules use fixed constants plus `dayStartHour`, never other user settings.

### 7.5 Stats (all INT, Increment Only, no Max Change, Min 0)

`STAT_PEAK_MASTERY_MIN`, `STAT_TOTAL_MIN`, `STAT_BEST_STREAK_DAYS`, `STAT_BRANCHES_LOGGED`, `STAT_BENCH_HIT`, `STAT_GOOD_DAYS`, `STAT_MASTERIES_50H` (the table drops the `STAT_` prefix). Values are high-water marks, so deleting data never lowers them. Max Change stays unset: Valve does not document what happens when it is exceeded, and values legitimately jump after offline play or a device merge. Each stat is the Progress Stat of its ladder, so Steam also unlocks from the stat if our `activate` call fails; both read the same credited data.

### 7.6 Cloud, Rich Presence, overlay

**Auto-Cloud:** root `WinAppDataRoaming`, subdirectory `IWannaBeAMaster/saves`, pattern `save-*.json`, not recursive, macOS root override `MacAppSupport` with the same subdirectory, quota 128 MB and 64 files; Chromium state stays outside this folder. **Rich Presence (v1.x, opt-in):** token `#Status_Practicing` in `english` and `schinese`, hours only, never goal names. **Overlay:** off in 1.0; the store page makes no overlay claims.

### 7.7 Dev testing and partner steps

Dev and CI use `MockSteam`. `IWBAM_STEAM=real IWBAM_APPID=480` smoke-tests `init` only: our achievement names do not exist under Spacewar, so unlocks fail and the service backs off, which exercises failure handling. Real unlocks need our own App ID with stats and achievements published (section 15).

## 8. UX/UI

### 8.1 Screens

Left rail (Home, Masteries, Log, Stats, Achievements, Settings) plus a persistent **timer dock**.

1. **Home:** global streak flame with tokens, today ring (`42 / 60 min`), Steam status dot, mastery cards (rank sigil, `h / 10,000`, next-rank ETA), Resume button.
2. **Mastery:** *Tree* tab (ARIA `tree` outline with progress bars and hatched "Unplanned"; right panel: title, target, own/rolled, benchmarks with quick-add 100/200/300 h, recent sessions, Start; toggle to **graph view**: d3-hierarchy layout, SVG progress-ring nodes, gold edges on cleared paths); *Mosaic* tab (100x100 canvas, one cell per hour, coloured by branch, table alternative); *Stats* tab (heatmap, 7/30-day averages, Road to 10,000 with what-if slider).
3. **Log:** sessions table with a credit badge ("counts for Steam" or "progress only"), edit/split/delete/Trash; Add time dialog with a *Prior experience* tab.
4. **Achievements:** grid with progress bars from the stats; hidden ones show "???".
5. **Settings:** language, theme (Paper, Ink, High contrast), UI scale 80-200%, Reduce Motion, sounds, day start, daily target, idle detection, forgotten-timer hours, keep awake.
6. **Data & Backups** (2.8), **Honest Page**, **Onboarding** (template or blank, first benchmark), **Credits**. Modal prompts: forgotten timer, idle, sleep gap, quit-confirm, safe mode.

### 8.2 Game feel without an artist (decision 11)

Everything is procedural: rank sigils (SVG; petals, rings and gems grow with rank), mosaic, tree graph, and achievement medals (one SVG template rendered through Electron into 46 locked/unlocked PNG pairs). Rank-up ceremony: 3-4 s, skippable, the sigil draws stroke by stroke, a small canvas particle burst, a Kenney CC0 jingle, the player's own "why" text. Session end: "+47 min" floats; at most 3 toasts stack. Everything honours Reduce Motion and Mute; nothing flashes above 3 Hz. Audio: ZzFX UI sounds, 3 Kenney CC0 jingles, no ambient in 1.0. Fonts are OFL (Inter, JetBrains Mono, Noto Sans SC), icons Lucide (ISC). `licenses/ASSETS.json` lists every asset with source and licence, enforced by `check-licenses`.

### 8.3 Accessibility

WCAG 2.2 AA targets: full keyboard use, ARIA tree and dialog patterns, `aria-live` toasts, 4.5:1 contrast, colour never the only signal, 24 px minimum targets, UI scale, axe checks in component tests.

## 9. Internationalization (decision 12)

English and Simplified Chinese at native quality for 1.0, then zh-Hant, ja, ko. i18next 26 with one namespace per feature in `src/shared/locales/<lng>/<ns>.json`, loaded with `import.meta.glob` (a new file needs no barrel edit; main reuses the files for native dialogs). Keys are `feature.screen.element[.state]`; plurals use `_one/_other`; no concatenation. Language resolution: setting, then Steam `currentGameLanguage` (`schinese` -> zh-CN), then OS, then en. Dates, numbers and durations go through `Intl` (unit style); the domain never formats. `scripts/check-i18n.mjs` fails on missing keys, placeholder mismatch, missing plural forms and hard-coded JSX text; dev has a pseudo-locale `en-XA`. Fonts are bundled, line-height is tuned for CJK. All Chinese copy here is AI-written: have a native editor review it, or disclose AI localization in the Steam content survey.

## 10. Testing strategy

`npm run verify:fast` = typecheck, lint, i18n/licence/bundle checks and all Vitest projects with coverage; `verify` adds build and the packaged selftest.

1. **Domain unit and property tests** (node env, fast-check): day-split conservation, merge laws, tree invariants after every random operation, streak oracle, rollup equals naive recompute, achievement idempotency. `npm run test:tz` reruns them under `TZ` = UTC, Asia/Kolkata, America/Los_Angeles, Pacific/Auckland; results must not depend on `TZ`.
2. **Core integration with fakes:** `MemFs` records every call and injects `EPERM/ENOSPC/EIO`, torn writes and **a crash after the Nth call**; `FakeClock` (wall plus monotonic, can jump), `FakePower`, `MockSteam`. **Crash-point enumeration:** per scenario (timer stop, manual add, checkpoint, WAL rotation, merge write, migration, import) count the fs calls, re-run crashing after call i = 1..n, restart from the surviving files and assert I1-I5: acknowledged commits survive, no corrupt file is trusted, no live second is lost.
3. **Golden timelines:** `tests/fixtures/timelines/*.json` (400 days with skips, an eastward flight, DST weeks, a 3-device merge) with expected day totals, streaks, tokens, unlock dates and stats. Changing a rule means updating the golden file in the same commit.
4. **Component tests** (jsdom, RTL, axe-core): keyboard paths, focus traps, ARIA tree, i18n parity, Reduce Motion.
5. **E2E** (Playwright `_electron`, GUI session needed; isolated `IWBAM_DATA_DIR`, `MockSteam`, test clock): create from template, add manual time, timer on an accelerated clock, **SIGKILL mid-timer then relaunch and see the recovered session**, achievement toast and `steam-mock.json`, backup restore, quit-confirm.
6. **Packaged selftest** (headless, from `cwd=/`): versions, fsync, persistence round-trip with a torn WAL tail, Steam load and graceful init failure, cold start with a 20k-session fixture under 1.5 s, idle CPU under 2% over 10 s.

**Coverage gates:** domain >= 95% lines and 90% branches; core >= 90 / 85; renderer >= 70 / 60.

**Critical case IDs.** Adopted from research-3 section 9 unless changed: TREE-01..11, SES-01..08 and TMR-01..10 (timer floor 5 s, manual floor 60 s, so SES-01 and TMR-03 change), DAY-01..05, STK-01..07, ACH-01..07, BMK-01..03, STA-01..03, PER-01..07, MRG-01..06, IO-01..03. New: STK-08..14 (token earned at 7, bridge keeps length, cap 2, no token breaks, token plus zone jump, backfill un-consumes, oracle property); WAL-01..05 (torn tail, mid-file CRC error, replay twice, replay a prefix, rotation and retention); CON-01..04 (the guard aborts a deliberately buggy merge, migration, import, repair); DUR-01..06 (crash enumeration); STM-01..06 (offline queue, backoff, read-back, reverse reconcile, high-water only grows, Mock/Real parity); SAF-01..03; BND-01..04; GLD-01..03; PERF-01..03; I18N-01..03; A11Y-01..03.

## 11. Build, packaging and release (decision 13)

**11.1 Commands.** `dev`, `build`, `typecheck` (tsc -b), `lint`, `test`, `test:tz`, `test:crash`, `test:e2e`, `selftest`, `i18n:check`, `verify:fast`, `verify`, `dist:mac:arm64` (fast local), `dist:mac` (universal dir), `dist:win` (x64 dir, cross-built on the Mac without wine), `steam:data`.

**11.2 macOS.** electron-builder `mac.target: dir`, universal (one depot; `x64ArchFiles: '**/*.node'`), `hardenedRuntime`, entitlements `allow-jit`, `allow-unsigned-executable-memory`, `disable-library-validation`, `allow-dyld-environment-variables` (no App Sandbox), `asarUnpack: node_modules/steamworks.js/dist/**`, `npmRebuild: false`, Developer ID Application signing with `mac.notarize: true` (App Store Connect API key in env). Minimum macOS 13.

**11.3 Windows.** `win.target: dir`, `executableName: IWannaBeAMaster`, x64 only. Authenticode signing is recommended (OV/EV certificate or Azure Trusted Signing), not required by Valve. `electronLanguages` keeps `en-US` and `zh-CN` (plus `en`, `zh_CN` for macOS lproj); removing `en-US.pak` blanks the window, so the Windows packaged selftest must pass. This Mac cannot run the Windows build: CI `windows-latest` and one manual Windows 11 test gate the release.

**11.4 Bundle guards** (`bundle-guards.mjs`, `pack-verify.mjs`). The production bundle has no `clearAchievement`, `achievement.clear`, `resetAll`, `iwbamTest` or `IWBAM_E2E`; no `steam_appid.txt`; no `electron-updater`; every `*.node`, `libsteam_api.dylib` and `steam_api64.dll` sits in `app.asar.unpacked` side by side; `ASSETS.json` covers every shipped asset; `lipo -archs` shows x86_64 and arm64.

**11.5 SteamPipe.** One app build VDF, two depots (Windows, macOS universal), `SetLive` to a beta branch first, a dedicated build account, `steam/upload.sh` run with `steamcmd` on the developer Mac (Rosetta) so framework symlinks survive; prove it by installing the beta build on a second Mac. `default` only after both OS smoke tests pass. No auto-update.

**11.6 CI (GitHub Actions).** `ci.yml`: `verify` (ubuntu, Node 24: verify:fast, test:tz, test:crash), `mac` (macos-latest: build, E2E, `dist:mac:arm64`, packaged selftest), `win` (windows-latest: the same with `dist:win`). `release.yml` (manual): signed universal mac and signed win artifacts; Steam upload stays manual until symlink preservation in CI is proven.

**11.7 Versioning and diagnostics.** SemVer in `package.json`; git sha and date shown on Data Health; Steam build description `v1.0.0+sha`. Logs: `logs/main-YYYY-MM-DD.log` JSON lines without goal titles or notes, 7 files kept; `crashReporter.start({ uploadToServer: false })` writes local dumps; a "Copy diagnostics" button.

## 12. Implementation task graph

Waves run in order; tasks inside a wave run in parallel in one working tree and own disjoint paths. W0: T00. W1: T01, T02 (two contract tasks on disjoint paths: backend contracts and UI foundation, so later waves only fill their own files). W2: T03-T08. W3: T09-T13. W4: T14, T15. W5: T16-T20. W6: T21-T23. 24 tasks.

**Rules for every task.** Touch only `ownedPaths` (tests live beside sources); a later-wave owner may modify earlier-wave files, and in wave 6 may fix a defect elsewhere only when a failing acceptance test proves it, noting each change in the final message. No new dependencies (T00 pins all), no network in tests, tests independent of `TZ`. Use the aliases `@domain @core @shared @main @renderer`; never import backwards across layers (4.1). UI strings only via i18n keys. Run scoped checks (`npx vitest run <paths>`, `npx tsc -b`); a failure in another task's unfinished files is not yours. Do not `git commit`: the orchestrator commits after each wave (T00 makes the first).

**T00 · Scaffold and toolchain** · wave 0 · dependsOn: none
*ownedPaths:* root configs (`package.json`, lockfile, `.npmrc`, `.gitignore`, `.editorconfig`, `.prettierrc.json`, `eslint.config.mjs`, `tsconfig*.json`, `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `electron-builder.yml`), `build/**`, `scripts/**` stubs, `licenses/ASSETS.json` (empty list), `src/main/selftest.ts`, placeholder `index.ts` files for the layout in 4.3, `tests/setup-renderer.ts`.
*Do:* `git init`; `package.json` with every dependency of section 3 pinned exactly, the scripts of 11.1, `allowScripts` denying everything (`npm deny-scripts --all`), `engines` node >= 22.12. Adapt the configs verified in research-4 section 4: five tsconfigs (`tsconfig.domain.json` has `types: []`), the five aliases, ESLint purity rules (domain: no `electron`, `node:*`, `react`, `Date.now`, `Math.random`, argument-less `new Date()`; core: `node:*` only in `src/core/fs/node*.ts`), Vitest projects `domain | core | main | renderer`, `renderer.build.minify: true`. A selftest harness printing `SELFTEST {json}` lines, a generated 1024x1024 `build/icon.png`, a baseline `electron-builder.yml`. Stub every script named in `package.json` (print "not implemented", exit 0) so later tasks only fill their own files. Add react-hooks and jsx-a11y ESLint plugins only if peer-compatible with ESLint 10.
*Accept:* clean checkout: `npm ci && npm run typecheck && npm run lint && npm test && npm run build` pass; `npm run selftest` exits 0 with `versions`, `fs-fsync`, `steamworks.js:load ok:true`, `steamworks.js:init ok:false graceful:true`; `dist:mac:arm64` and `dist:win` succeed and the packaged mac selftest passes from `cwd=/`; `scripts/purity-check.mjs` proves `import 'node:fs'` in `src/domain` fails lint and typecheck.

**T01 · Shared contracts** · wave 1 · dependsOn T00
*ownedPaths:* `src/domain/{types,schema}/**`, `src/domain/{constants,errors,result}.ts`, `src/core/ports.ts`, `src/core/app/index.ts` (stub `createApp` that throws), `src/shared/{ipc/**,api.ts,edition.ts}`.
*Do:* section 5.1 types and Zod 4 schemas (known fields strict, `passthrough` on entities, integer seconds); 5.8 constants with `LIMITS` per edition; `Result` and the codes of 4.5; `DomainCtx`; a `ReadState` interface (maps plus `childrenOf`, `sessionsOf`); the ports of 4.1 (`FsPort` = read, write, append, fsync, rename, readdir, stat, unlink, mkdir, with sync variants for critical paths); `AchievementDef`, `Metrics`, `StatName`; `SteamPort` (7.1); the IPC contract of 4.4 as name -> Zod in/out maps, the `AppApi` interface and the event union.
*Accept:* `npm run typecheck`; `npx vitest run src/domain/schema src/shared`: schemas round-trip, unknown fields survive, float or negative `durationSec` rejected, every command has input and output schemas.

**T02 · UI foundation** · wave 1 · dependsOn T00
*ownedPaths:* `src/renderer/index.html`, `src/renderer/src/{app,ui,styles,audio}/**`, placeholder `src/renderer/src/features/*/index.tsx` for every folder in 4.3 (plus `timer/TimerDock.tsx`, `celebrate/CelebrationHost.tsx`), `src/shared/i18n/**`, `src/shared/locales/*/{common,shell}.json`, `scripts/check-i18n.mjs`.
*Do:* design tokens (CSS variables; themes Paper, Ink, High contrast; UI scale; Okabe-Ito palette; motion tokens honouring Reduce Motion); app shell (left rail, timer dock slot, toast host); router with lazy placeholder routes; primitives (Button, Dialog with focus trap, Tabs, Tooltip, ProgressBar, ProgressRing, Field, NumberInput, Select, Switch, Toast, ErrorBoundary, Lucide icons); i18next setup (9); ZzFX audio helper with mute; `check-i18n.mjs`.
*Accept:* `npx vitest run --project renderer` green including an axe check per primitive; `npm run i18n:check`; `npm run build` yields a renderer that shows the shell.

**T03 · Time and sessions domain** · wave 2 · dependsOn T01
*ownedPaths:* `src/domain/{time,sessions}/**`.
*Do:* 5.3, 2.3-2.4, 2.6: `dayKey, nextBoundary, dayNum, keyOf, splitByDay, creditedDays, creditFor` and pure mutations `addManualSession, addBaselineSession, commitTimerSegment, editSession, splitSession, deleteSession, restoreSession` (each `(ReadState, input, DomainCtx) -> Result<Patch>`) with overlap and bound checks.
*Accept:* DAY-01..05, SES-01..08 (5 s and 60 s floors), a property test that splitting conserves seconds for random sessions, offsets and day starts; >= 95% coverage; `npm run test:tz -- src/domain/time` green.

**T04 · Goal tree and templates domain** · wave 2 · dependsOn T01
*ownedPaths:* `src/domain/{tree,templates}/**`, `src/shared/locales/*/templates.json`.
*Do:* 5.2 and 2.2: `rollup, allocation, createMastery, createNode, updateNode, moveNode, reorderNode, setArchived, deleteNode(mode), restoreBatch, validateTree`; template schema, 4 JSON templates (AI, Software Engineer, Language, Music; i18n keys; each exactly 600,000 min) and `instantiateTemplate`.
*Accept:* TREE-01..11 including a property test (random operation sequences keep `validateTree` true; reassign-delete never changes an ancestor's rolled seconds); template sums asserted; >= 95% coverage.

**T05 · Streaks, ranks, calendar** · wave 2 · dependsOn T01
*ownedPaths:* `src/domain/{streaks,ranks,calendar}/**`, `src/shared/locales/*/ranks.json`.
*Do:* `computeStreak` exactly as 5.4, `RANKS`, `rankFor`, `nextRank`, `etaDays`, and a `LUNAR_NEW_YEAR` table for 2026-2040 with `isNewYearDay` (comment the table as unverified; the human checks it, section 15).
*Accept:* STK-01..14 including a day-by-day brute-force oracle property test and hand-computed goldens (token earned at 7, cap 2, consumed, chain break, zone jump, backfill); rank boundary tests; >= 95% coverage.

**T06 · Benchmarks and statistics** · wave 2 · dependsOn T01
*ownedPaths:* `src/domain/{benchmarks,stats}/**`.
*Do:* 5.5: `detectBenchmarkChanges, benchmarkStatus, requiredPace, isBeatenForSteam, heatmap, averages, projection, nodeBreakdown, mosaicCells, weekTotals`. Inputs are precomputed rollup maps typed in T01, so this task never imports T04.
*Accept:* BMK-01..03, STA-01..03 (incremental equals brute force; 20k sessions rebuild in < 50 ms); >= 95% coverage.

**T07 · Merge, repair, migrations** · wave 2 · dependsOn T01
*ownedPaths:* `src/domain/{merge,migrations}/**`, `tests/fixtures/saves/**`.
*Do:* `applyEntity` and `stamp` (5.1), `mergeSaveData, mergeAll, repair, assertNoLoss` (5.7), `MIGRATIONS` plus `migrateToLatest`, a frozen `save-v1.json` fixture.
*Accept:* MRG-01..06, CON-01..04, PER-03; fast-check laws (commutative, associative, idempotent) on random states; a deliberately buggy merge makes `assertNoLoss` fail.

**T08 · FS port, atomic writes, WAL** · wave 2 · dependsOn T01
*ownedPaths:* `src/core/fs/**`, `src/core/wal/**`.
*Do:* `NodeFs` (async and sync, fsync via libuv), `MemFs` (call log, fault injection, `crashAfter(n)`), `atomicWriteFile` per 6.3 (verify before replace, retries), `stableStringify`, `sha256Hex`, `crc32`, `WalWriter.append/appendSync`, `readWal` (torn tail, CRC), daily rotation and 14-day retention helpers.
*Accept:* PER-01, PER-06, WAL-01..05; crash-point enumeration over `atomicWriteFile` and `append` shows the old or the new file is always intact; >= 90% coverage.

**T09 · Achievements domain** · wave 3 · dependsOn T03-T06
*ownedPaths:* `src/domain/achievements/**`, `src/shared/locales/*/achievements.json`, `scripts/gen-steam-data.mjs`, `steam/achievements.csv`, `tests/fixtures/timelines/**`.
*Do:* the 46 `AchievementDef` rows of 7.4 as data, `computeMetrics`, `evaluate`, `nextHighWater`, EN and zh-CN texts, a pure `runTimeline(script)` helper, and a generator writing the Steamworks CSV (names, descriptions, hidden, stat binding).
*Accept:* ACH-01..04, GLD-01..02 (400-day timeline; eastward flight plus DST weeks); table test: 46 unique names, HOURS_100/200/300 and STREAK_100/200/300 exist, each stat-bound unlock value matches its threshold, en/zh parity.

**T10 · Persistence engine** · wave 3 · dependsOn T07, T08
*ownedPaths:* `src/core/persistence/**`.
*Do:* `PersistenceEngine` (`open` runs 6.4, `commit`, `commitSync`, `checkpoint`, `close`), `BackupManager` (tiers, prune, list, restore), `CloudFolder` (scan and merge foreign files, compare-before-write), quarantine, safe-mode signal.
*Accept:* PER-01..07, MRG-06, DUR-01..06 (crash enumeration of commit, checkpoint, WAL rotation, merge write, migration, restore on `MemFs`); backup retention test.

**T11 · Timer engine** · wave 3 · dependsOn T03, T08
*ownedPaths:* `src/core/timer/**`.
*Do:* a pure reducer plus `TimerEngine` (ports: clock, power, fs, commit callback, clock guard): stopwatch and countdown, heartbeat file, recovery, sleep and gap handling, forgotten prompts, idle trim, skew marking.
*Accept:* TMR-01..10 plus crash enumeration and `FakeClock` jumps (wall edit, DST, 8 h sleep); no real timers in tests.

**T12 · Steam layer** · wave 3 · dependsOn T01, T08
*ownedPaths:* `src/core/steam/**`, `scripts/bundle-guards.mjs`.
*Do:* `MockSteam`, `OfflineSteam`, `RealSteamAdapter` (lazy import, graceful), `createSteam(mode)`, `AchievementSyncService` per 7.3, the bundle guards of 11.4.
*Accept:* STM-01..06, ACH-05..07; the contract suite passes for Mock and a steamworks.js-shaped stub; the guard flags a planted `clearAchievement` string.

**T13 · Data IO** · wave 3 · dependsOn T03, T07, T08
*ownedPaths:* `src/core/io/**`.
*Do:* JSON export and import (merge or replace through the guard), CSV export and import (RFC 4180, BOM, formula prefix, all-or-nothing with line numbers), diagnostics text without titles.
*Accept:* IO-01..03; replace-import writes a `pre-destructive` backup first.

**T14 · App core** · wave 4 · dependsOn T03-T13
*ownedPaths:* `src/core/app/**` (replaces the stub).
*Do:* `createApp(ports, config)` implementing every `AppApi` command and query: indexed in-memory state, `transact` (validate, `Patch`, commit, apply, emit), derived follow-ups and `reconcileDerived`, achievement scheduling, timer and Steam wiring, the event bus (patch `seq`, toasts, prompts), the startup sequence of 4.1 and 6.4, safe mode, `data.*` commands, hydrate.
*Accept:* integration tests on `MemFs`, `FakeClock`, `MockSteam`: crash then restart recovers the timer; a simulated 400-day user unlocks HOURS_100/200/300 and STREAK_100/200/300 on the expected days, once each; a three-device merge (GLD-03) converges; a failing WAL append leaves state unchanged; safe mode blocks writes.

**T15 · IPC bridge and Electron shell** · wave 4 · dependsOn T01, T02
*ownedPaths:* `src/main/**`, `src/preload/**`, `src/renderer/src/state/**`.
*Do:* the registry built from the contract (Zod validation, sender check), windows and the security settings of 4.6, `userData` path, single instance, adapters (`ElectronPower`, `ElectronDialog`), rotating logs, quit and shutdown handling, process-level handlers, the preload API; the renderer replica store (hydrate, ordered patches, resync on a gap), memoized selectors (rollups, streaks, ranks), `useApi` hooks and a `FakeApi` for component tests. It calls `createApp` through the T01 stub signature.
*Accept:* unit tests for registry validation, gap resync and preload shape; `npm run dev` starts, hydrates an empty profile and shows the shell; `npm run selftest` still passes.

**T16 · UI: home and onboarding** · wave 5 · dependsOn T02, T15
*ownedPaths:* `src/renderer/src/features/{home,onboarding}/**`, `src/shared/locales/*/{home,onboarding}.json`.
*Do:* dashboard, mastery cards, today ring, streak flame and tokens, template picker, first benchmark, empty states.
*Accept:* RTL and axe tests against `FakeApi`, i18n parity, a Playwright smoke that creates the AI template.

**T17 · UI: tree, benchmarks, graph** · wave 5 · dependsOn T02, T15
*ownedPaths:* `src/renderer/src/features/tree/**`, `src/shared/locales/*/tree.json`.
*Do:* ARIA tree outline editor with keyboard operation, node panel, allocation warnings and "Unplanned", move dialog, delete (reassign or typed cascade), archive, Trash restore, benchmark UI with quick-add chips, pure `layoutTree`, SVG graph view.
*Accept:* component tests for keyboard paths and a message per error code; `layoutTree` of 500 nodes in < 50 ms; axe clean.

**T18 · UI: timer and log** · wave 5 · dependsOn T02, T15
*ownedPaths:* `src/renderer/src/features/{timer,log}/**`, `src/shared/locales/*/{timer,log}.json`.
*Do:* timer dock (start, pause, resume, stop, node picker, countdown presets, local display tick), prompts (forgotten, idle, sleep gap, quit-confirm), manual-entry dialog with local-time to epoch conversion, prior-experience tab, sessions table (edit, split, delete, Trash, credit badges).
*Accept:* tests for DST-gap entry conversion, overlap and future errors, prompt flows; axe clean.

**T19 · UI: stats, achievements, celebrations** · wave 5 · dependsOn T02, T15
*ownedPaths:* `src/renderer/src/features/{stats,achievements,celebrate}/**`, `src/shared/locales/*/{stats,achievements-ui,celebrate}.json`.
*Do:* heatmap, averages, Road to 10,000 with what-if slider, Mosaic canvas with table alternative, achievements grid (progress from stats, hidden as "???"), toast host, rank-up ceremony, audio hooks, Reduce Motion paths.
*Accept:* tests for each chart's data mapping and accessible alternative; the ceremony is skippable and static under Reduce Motion.

**T20 · UI: settings, data, honest, credits** · wave 5 · dependsOn T02, T15
*ownedPaths:* `src/renderer/src/features/{settings,data,honest,credits}/**`, `src/shared/locales/*/{settings,data,honest,credits}.json`.
*Do:* settings form; Data Health (backups and restore, verify, export and import with preview, quarantine list, cloud devices, Steam status, safe-mode screen); Honest Page (marks `seen`); Credits from `licenses/ASSETS.json`.
*Accept:* tests for restore confirmation, import errors with line numbers, the safe-mode read-only banner; axe clean.

**T21 · Integration and E2E** · wave 6 · dependsOn T14-T20
*ownedPaths:* `tests/e2e/**`, `tests/helpers/**`, `src/main/selftest.ts`, `src/main/testHooks.ts`.
*Do:* the full selftest of section 10 item 6; a test-only clock and `iwbamTest` bridge compiled out of production; the Playwright flows of section 10 item 5; PERF-01..03.
*Accept:* `npm run verify` (headless) green; `npm run test:e2e` green in the logged-in GUI session (it opens windows); the SIGKILL-mid-timer flow recovers the session; the bundle guard finds no test hooks in the production build.

**T22 · Packaging, CI, SteamPipe** · wave 6 · dependsOn T00, T15
*ownedPaths:* `electron-builder.yml`, `build/**`, `.github/workflows/**`, `steam/*.tmpl`, `steam/upload.sh`, `scripts/pack-verify.mjs`.
*Do:* section 11: universal mac, win dir, entitlements, fuses, `electronLanguages`, `asarUnpack`, `pack-verify.mjs`, CI workflows, SteamPipe VDF templates and upload script.
*Accept:* `npm run dist:mac` gives a universal `.app` (`lipo -archs`: x86_64 arm64) whose selftest passes natively and under `arch -x86_64`; `npm run dist:win` gives `win-unpacked`; `pack-verify` green; workflow YAML parses; a fuse that breaks the packaged selftest is relaxed and the reason recorded.

**T23 · Release assets and docs** · wave 6 · dependsOn T09
*ownedPaths:* `scripts/{render-assets,check-licenses}.mjs`, `licenses/**`, `steam/{steam_display.vdf,cloud.md,store/**}`, `README.md`, `docs/{CONTRIBUTING,OPERATIONS}.md`.
*Do:* Electron-offscreen rendering of 46 achievement icon pairs (256x256), a 1024 app icon and placeholder capsules from SVG; a complete `ASSETS.json`; docs: pointer to this plan, a data-recovery runbook, the release steps of section 15.
*Accept:* `npm run steam:data` regenerates CSV and icons deterministically; `check-licenses` green; docs cite real commands.

## 13. Risks and mitigations

|Risk|Mitigation|
|---|---|
|Data-loss bug in new persistence code|I1-I10, crash enumeration, conservation guard, five backup tiers, safe mode, a `reviewer` pass on T07, T08, T10 diffs|
|steamworks.js stale or broken by an Electron or macOS update|`SteamPort`; Pipelab alias already verified; ffi-node hatch; Electron pinned|
|Windows never executed here|`windows-latest` CI, one manual Windows 11 test, VC++ redistributable ticked|
|macOS upload breaks framework symlinks; notarization or entitlement failure|`steamcmd` from the Mac only, beta install on a second Mac; hardened-runtime builds in CI early; `pack-verify`|
|Undocumented Cloud conflict dialog|single writer per file, in-app merge, clone caveat|
|AI-written Chinese copy|native editor, otherwise disclose in the content survey|
|Schedule: 21-30 day Steam wait; Next Fest 22 Feb 2027 needs a demo and registration by 10 Jan|start onboarding now; demo is a config build; else June 2027|
|Name collision, UI scope creep, Electron CPU and memory|subtitle and trademark search; tiers in 2.1; PERF tests, throttle when hidden, no WebGL|
|Cheating via clock or edits|credit model, Steam time check, caps; tamper-proofing is a non-goal|
|Valve category and 100-achievement cap|type Game, 46 achievements, store claims limited to shipped features|

## 14. Open questions for the user (recommended default)

1. Do the 100/200/300 hour achievements mean one mastery or all? *Default:* peak of a single mastery, plus two all-mastery achievements.
2. Do hours entered after the fact count for Steam? *Default:* manual entries up to 72 h old count; older, imported and prior-experience hours move rank and progress only.
3. Should each user benchmark be its own Steam achievement? *Impossible:* Steam's list is fixed per App ID. *Default:* generic benchmark achievements plus fixed ladders.
4. A 15-minute practice day and Rest Tokens in 1.0? *Default:* yes.
5. Scheduled plan blocks (a calendar) in 1.0? *Default:* no, v1.1; 1.0 offers minute-sized sub-goals.
6. Title, subtitle, trademark? *Default:* the subtitle of section 1, searched before art.
7. Price, demo, Next Fest? *Default:* $9.99; demo as a config build; target 22 Feb 2027 only if the demo exists by 10 Jan.
8. Native Chinese editor or disclose AI localization? *Default:* editor.
9. Apple Developer Program and a Windows certificate? *Default:* Apple yes (notarization); Windows optional at launch. This Mac is the release machine.
10. Cloud merge without asking the player? *Default:* yes, automatic and lossless.

## 15. Post-coding checklist for the human

1. **Steamworks account:** partner sign-up, $100 app fee, tax and bank verification (10-15 business days); note the App ID and set `IWBAM_APPID` for release builds.
2. **App setup:** type Game; depots (Windows, macOS universal); launch options `IWannaBeAMaster.exe` and `I Wanna Be A Master.app`; tick the Visual C++ redistributable; tick the macOS 64-bit and notarized flags only when true.
3. **Stats and achievements:** enter the 7 stats (INT, increment-only, no Max Change) and 46 achievements from `steam/achievements.csv` in `english` and `schinese`, set Progress Stats and hidden flags, upload the 92 icons (256x256 recommended; confirm in the upload form), then **publish**.
4. **Cloud:** configure 7.6, Save and Publish, check with `testappcloudpaths <AppId>`.
5. **Store page:** capsules, 5+ screenshots, description limited to shipped features, tags, languages, prices, content survey (AI localization if applicable); Coming Soon for 2+ weeks.
6. **Verify data:** the Lunar New Year dates 2026-2040 and all Chinese copy.
7. **Apple:** Developer ID certificate, notarization API key, `dist:mac`, then `steam/upload.sh` to a beta branch.
8. **Real-world tests:** install the beta on a real Mac and a real Windows 11 machine; check launch, the `HOURS_1` unlock under the real App ID, offline-then-online sync, a Mac-to-Windows Cloud merge, SIGKILL timer recovery.
9. **Review and release:** build review (3-5 business days), the 21-30 day wait, then Release; keep the previous build on a branch for rollback.
