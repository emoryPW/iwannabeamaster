# I Wanna Be A Master: Domain Specification (Research Track 3)

*2026-10-04. Normative for coding agents. Domain logic is a pure TypeScript core (`src/domain/`, no Electron or Node imports); I/O lives in the main process.*

**Verified while writing.** A real Electron 44.5.1 main process reports Node 24.21.0; `node:sqlite` loads there (SQLite 3.53.4; Stability 1.2, no flag). `Temporal` exists in Electron but not in the Node 26.7 used for tests, so domain code must not use it. steamworks.js 0.4.0 has `achievement.activate/isActivated/clear/names` and no unlock timestamp. Measured: 20,000 sessions = 7.7 MB JSON, atomic write median 38 ms; 100,000 sessions = 38 MB, about 100 ms.

## 0. Decisions at a glance

Sessions store integer **seconds**, targets integer **minutes**. Child targets never exceed the parent's, but sibling sums above it only warn; deleting a node reassigns its sessions to the parent. Days derive from each session's UTC offset plus a 04:00 day start. Timer time and manual time up to 72 h old earn full credit (streaks, Steam; 16 h/day cap); anything else is progress-only. Unlocks are a sticky ledger, never cleared. Storage is one atomic JSON file per device, merged by union, last-writer-wins and tombstones.

## 1. Conventions and entities

**Units.** The timer ticks in seconds, so minute-only storage would drop remainders (100 sessions of 59 s lose 98 min). Users plan in minutes, so targets are minutes. Compare `rolledSec >= targetMin*60` (never round up); display floors. Field names carry their unit.

```ts
type Id = string;        // crypto.randomUUID(); injected as ctx.newId in tests
type EpochMs = number;   // integer UTC; nextStamp() = max(Date.now(), data.clock + 1)
type DayKey = string;    // 'YYYY-MM-DD', DERIVED, never stored on sessions

interface Syncable { id: Id; createdAt: EpochMs; updatedAt: EpochMs; updatedBy: Id /*deviceId*/;
                     deletedAt: EpochMs | null }                 // tombstone; rows never removed
interface GoalNode extends Syncable {
  masteryId: Id;               // root's own id; immutable (no cross-mastery moves in v1)
  parentId: Id | null;         // null <=> mastery root
  title: string; note: string; // <= 80 / <= 2000 chars
  targetMin: number;           // int >= 1; root === 600_000
  sortKey: number;             // float, midpoint insertion among siblings
  color: string | null; icon: string | null;
  archivedAt: EpochMs | null;  // inherited by the subtree
  doneAt: EpochMs | null;      // manual "finished early"; never changes hours
}
interface Session extends Syncable {
  nodeId: Id; startedAt: EpochMs /*whole seconds*/; durationSec: number; // end = startedAt + durationSec*1000
  tzOffsetMin: number;         // minutes east of UTC at startedAt: -new Date(t).getTimezoneOffset()
  source: 'timer' | 'manual' | 'baseline';   // baseline = "prior experience", no real interval
  credit: 'full' | 'progress'; // full = counts for streaks and Steam
  note: string; runId: Id | null;            // runId groups segments of one timer run
  flags: { recovered?: true; autoCapped?: true; edited?: true; overlap?: true };
}
interface Benchmark extends Syncable { nodeId: Id; label: string; thresholdMin: number;
  targetDate: DayKey | null; reachedAt: EpochMs | null /*derived cache, section 6*/ }
interface UnlockRecord { key: string /*= Steam API name*/; unlockedAt: EpochMs; metric: string;
  value: number; steamSyncedAt: EpochMs | null }
interface Settings { dayStartHour: 0|1|2|3|4|5|6 /*4*/; minPracticeMin: number /*15; 5..120*/;
  weekStartsOn: 0|1 /*1*/; forgottenPromptHours: number /*4; 1..11*/; updatedAt: EpochMs; updatedBy: Id }
type ActiveTimer =             // timer.json: device-local, never synced
  | { v: 1; kind: 'idle' }
  | { v: 1; kind: 'running'; runId: Id; segmentId: Id; nodeId: Id; startedAt: EpochMs;
      elapsedMs: number; lastHeartbeatAt: EpochMs; tzOffsetMin: number }
  | { v: 1; kind: 'paused'; runId: Id; nodeId: Id; pausedAt: EpochMs; reason: 'user'|'sleep'|'gap'|'idle' };
interface SaveFile { format: 'iwbam-save'; schemaVersion: 1; checksum: string /*sha256 of JSON.stringify(data)*/;
  data: { deviceId: Id; writeSeq: number; savedAt: EpochMs; clock: EpochMs;
          nodes: GoalNode[]; sessions: Session[]; benchmarks: Benchmark[]; unlocks: UnlockRecord[];
          settings: Settings; devices: Record<Id, { name: string; lastSeenAt: EpochMs }> } }
```

- **Device-local, unsynced** (`device.json`): `deviceId`, `deviceName`, `idleMinutes` (0 = off, else 5-60), `launchAtLogin`, window state.
- **Representation.** Arrays on disk, `Map<Id,T>` in memory. Zod 4 schemas are the source of truth; the sketches are illustrative.
- **Stamps.** `createdAt/updatedAt` come from `nextStamp()`; after a merge `clock = max(all stamps)`, so an edit made after seeing another device's edit always wins even if this wall clock lags.
- **Tombstones** keep `{id, updatedAt, updatedBy, deletedAt}` forever (about 100 B); after 90 days their title and note are blanked. One operation stamps one shared `deletedAt` (batch restore).
- **Errors are values:** `{ok:false, code}` with `ROOT_TARGET_FIXED, CHILD_EXCEEDS_PARENT, TARGET_BELOW_CHILD, DEPTH_LIMIT, CHILD_LIMIT, NODE_LIMIT, CYCLE, CROSS_MASTERY, ROOT_IMMOVABLE, NODE_DELETED, NODE_ARCHIVED, OVERLAP, FUTURE, TOO_SHORT, TOO_LONG`.

## 2. Goal-tree rules

- **T1 Root.** Created with the mastery; `targetMin = 600_000`, immutable. Title, color, icon editable. Cannot move. Deleting a mastery is cascade-only, after a pre-destructive backup.
- **T2 Limits.** Depth <= 8 (root = 0); <= 100 live children per node; <= 1,000 live nodes per mastery; <= 20 live masteries; <= 20 benchmarks per node.
- **T3 Targets.** Integer minutes >= 1 at any depth. Hard: `child.targetMin <= parent.targetMin`, and a parent cannot drop below its largest child. Lowering a target below logged time is allowed (progress > 100%).
- **T4 Allocation (soft).** `allocated = Σ live children targetMin` (archived included); `unallocated = max(0, target - allocated)`; `over = max(0, allocated - target)`. Over-allocation is accepted with a persistent warning badge (a hard cap forces shrink-before-grow); unallocated renders as a hatched "Unplanned" segment. New-child default = `min(6000, max(1, unallocated))`.
- **T5 Logging anywhere.** Any live, non-archived node accepts time, including non-leaf nodes and the root ("general practice"). Adding a first child never moves existing sessions.
- **T6 Rollup.** `own(n) = Σ durationSec` of live sessions on n; `rolled(n) = own(n) + Σ rolled(child)` in one O(S+N) pass. `progress = rolled / (targetMin*60)`, uncapped (bars clamp, labels show the true %).
- **T7 Completion.** Automatic at `progress >= 1`, plus optional manual `doneAt`. Nothing locks; logging continues past 100%. `NodeCompleted` fires only from a local mutation that crosses 100% (same detection as benchmarks).
- **T8 Reorder.** `sortKey` = midpoint of neighbours; renormalise siblings to steps of 1000 when a gap < 1e-6.
- **T9 Move.** `moveNode(id, newParentId, index)` fails with `CYCLE` (new parent is self or a descendant), `CROSS_MASTERY`, `ROOT_IMMOVABLE`, `DEPTH_LIMIT` (new depth + subtree height > 8), `CHILD_LIMIT`, `CHILD_EXCEEDS_PARENT`. Over-allocation after a move only warns.
- **T10 Delete.** *Reassign* (default): subtree nodes and benchmarks are tombstoned, every subtree session gets `nodeId = deleted.parentId`, so no ancestor total changes. *Cascade* (typed confirmation): subtree nodes, benchmarks and sessions are tombstoned. Restore (Trash 30 days; undo stack) un-tombstones the batch sharing one `deletedAt`.
- **T11 Archive.** `archivedAt` hides the node and its subtree (inherited, never written to descendants). Archived time still counts everywhere; timers cannot start there.
- **T12 Invariants** (`validateTree`, run after every mutation in tests and after every merge): one root per `masteryId`; acyclic; live node => live parent; live session => live node; root target 600,000.

## 3. Time tracking

```
idle    --start(node)------------> running   (timer.json written first)
running --pause | sleep | gap ---> paused    (segment committed as a Session NOW)
running --stop | 12 h cap -------> idle      (segment committed)
paused  --resume----------------> running    (new segmentId, same runId)
paused  --stop------------------> idle
```
One timer exists; switching node = stop + start (new runId). Commit: `durationSec = floor(elapsedMs/1000)`; under 60 s nothing is saved; else `Session{source:'timer', id: segmentId, startedAt, tzOffsetMin, runId}`. Pause commits immediately, so every session is one contiguous interval, which keeps overlap and day-split logic simple.

**Crash safety.** `timer.json` is written temp+fsync+rename on start/pause/resume and as a 30 s heartbeat; the UI shows "running" only after the first write succeeds. On launch a `running` file is committed at its last heartbeat (at most 30 s lost) with `flags.recovered`, then removed; this is idempotent because `Session.id = segmentId`. Never auto-resume; offer "Resume on the same goal". While running, hold `powerSaveBlocker('prevent-app-suspension')`.

**Clocks.** Elapsed uses monotonic deltas guarded against wall-clock edits:
```ts
function applyTick(t, wall, mono) {                 // every 1 s tick and heartbeat
  const dW = wall - t.lastWall, dM = mono - t.lastMono;
  const delta = Math.abs(dW - dM) <= 2000 ? dW                    // clocks agree
              : Math.max(0, Math.min(dM, 120_000));                // wall clock edited: trust monotonic
  if (delta > 120_000) return pause(t, 'gap');                     // both advanced: suspend/hang, uncounted
  return { ...t, elapsedMs: t.elapsedMs + Math.max(0, delta), lastWall: wall, lastMono: mono };
}
```
Monotonic clocks differ on whether they advance during sleep (macOS no, Windows possibly), so `powerMonitor 'suspend'` is the primary signal: commit up to the suspend instant, pause with reason `sleep`, show "Paused while your computer slept" on `resume`. `gap` is the fallback. Screen lock does not pause (people practise away from the PC).

**Forgotten timer.** At `forgottenPromptHours` (4) of segment time, then every 2 h: Keep / Stop now / Stop at HH:MM (within [start+60 s, now]). Unanswered, a 12 h hard cap commits with `autoCapped` and goes idle.

**Idle detection** (device setting, default off): poll `powerMonitor.getSystemIdleTime()` every 15 s; at >= N minutes remember `idleSince = now - idleSec`; on return offer Keep / Trim to `idleSince` / Trim and stop (a trim under 60 s discards).

**Single instance.** `app.requestSingleInstanceLock()`; a second launch only focuses the first window.

**Session editing.**
- *Overlap.* No two live `timer`/`manual` sessions overlap (`a.start < b.end && b.start < a.end`; touching is fine); baseline is exempt; the running timer reserves `[startedAt, now]`. A timer commit that still overlaps (clock rolled back, cloud merge) is kept with `credit='progress'` and `flags.overlap`; time is never dropped.
- *Bounds.* 60 s <= duration <= 43,200 s; manual end <= now + 60 s; start >= 2000-01-01; `startedAt` truncated to whole seconds.
- *Edit.* `note` and `nodeId` always allowed. Time edits revalidate; `credit` survives only if the new interval lies inside the old one, else the session is reclassified as manual at `now`.
- *Split(id, at).* Both parts >= 60 s. Part 1 keeps the id; part 2 gets a new id and may pick another node. Both inherit source, credit, runId.
- *Delete* = tombstone.

## 4. Days and streaks

**Which zone defines a day.** Each session stores `tzOffsetMin`, not an IANA zone: history stays stable when the user travels or changes system zone, and domain maths is integer-only with no tz database (Node 26 test runs lack Temporal). DST inside one session shifts a boundary by at most 1 h, which is accepted. Manual times are typed as local wall time and converted at the UI edge (a nonexistent spring-forward time resolves forward; an ambiguous fall-back time takes the earlier instant).

```ts
const DAY = 86_400_000, H = 3_600_000, dayNum = (k) => Date.parse(k + 'T00:00:00Z') / DAY;
const dayKey = (t, off, dsh) => new Date(t + off*60_000 - dsh*H).toISOString().slice(0, 10);
const nextBoundary = (t, off, dsh) => { const sh = off*60_000 - dsh*H; return Math.floor((t + sh)/DAY)*DAY + DAY - sh; };
function splitByDay(s, dsh): Map<DayKey, number> {      // seconds per day; sum === durationSec
  const end = s.startedAt + s.durationSec*1000, out = new Map(); let t = s.startedAt;
  while (t < end) { const b = Math.min(nextBoundary(t, s.tzOffsetMin, dsh), end), k = dayKey(t, s.tzOffsetMin, dsh);
    out.set(k, (out.get(k) ?? 0) + (b - t)/1000); t = b; }
  return out; }
```
Whole-second starts and whole-minute offsets make every piece an exact integer. `today = dayKey(now, currentOffset, dsh)`. Changing `dayStartHour` re-derives all history at once.

**Credited day totals.** Take live `credit==='full'` sessions with `startedAt <= now + 5 min`, `splitByDay`, and keep per day `{sec, firstStart, lastEnd}`. Global days are capped at 57,600 s (16 h). Baseline never appears. A day is **practiced** at `sec >= minPracticeMin*60`; a boundary-crossing session counts per day segment.

```ts
function streaks(days /*Map<DayKey,{sec,firstStart,lastEnd}>*/, minSec, today) {
  const keys = [...days].filter(([, d]) => d.sec >= minSec).map(([k]) => k).sort();
  const consecutive = (a, b) => { const gap = dayNum(b) - dayNum(a);
    return gap === 1 || (gap === 2 && days.get(b).firstStart - days.get(a).lastEnd < 22*H); }; // zone-jump bridge
  let run = 0, longest = 0;
  keys.forEach((k, i) => { run = i && consecutive(keys[i-1], k) ? run + 1 : 1; longest = Math.max(longest, run); });
  const behind = keys.length ? dayNum(today) - dayNum(keys.at(-1)) : Infinity;
  return { current: behind <= 1 ? run : 0, longest, atRisk: behind === 1 };
}
```
*Bridge rule.* Flying east can skip a calendar date. Two practiced days two dates apart but under 22 h apart in real time cannot hide an unpracticed 24 h day, so they chain; 22 h also keeps a 23 h DST day from bridging a genuinely missed day.

- **Scopes.** *Global* = sum of all masteries per day (Steam, header). *Per-mastery* = that mastery's own credited seconds against the same threshold. Archived masteries still count in global history.
- **Grace.** The streak stays alive while the last practiced day is today or yesterday; yesterday sets `atRisk`, and the next boundary without practice breaks it. A manual entry for yesterday inside the 72 h window repairs it; older backfill does not.
- **No freezes in v1.** If added later, a frozen day bridges a gap without adding length and never counts for achievements. Changing `minPracticeMin` or `dayStartHour` recomputes displays but never revokes unlocks.

## 5. Integrity, credit and Steam

**Threat model.** Protect against honest mistakes and casual inflation through the UI. The save file is user-editable; cryptographic anti-tamper is a non-goal.

| Minutes | Node progress, benchmarks | Day stats, heatmap, projection | Streak | Steam hours and streak |
|---|---|---|---|---|
| timer | yes | yes | yes | yes |
| manual, ended <= 72 h ago | yes | yes | yes | yes |
| manual older, CSV import | yes | yes | no | no |
| baseline | yes | no | no | no |

**Credit** is stored at write time: `timer -> full` (`progress` if overlapping or future); `manual -> full` iff `endedAt >= now - 72 h`; `baseline -> progress`. Plausibility: <= 12 h per entry, no overlap, no future, and credited time <= 16 h per local day (applied at evaluation; raw data untouched). Worst case on day 1: 3 days x 16 h = 48 h, below the first 100 h step. A future-dated timer session (clock set forward, then restored) earns nothing until real time catches up.

**Ledger.** `unlocks` is grow-only and sticky: deleting or editing sessions never removes an unlock, in the app or on Steam. The UI shows "Earned on <date>" and, if the live metric later fell below the threshold, a quiet "history edited" note. Re-crossing never re-unlocks (keyed by `key`).

```ts
function evaluate(state, defs, now): UnlockRecord[] {           // pure, idempotent
  const m = metrics(state, now);  // creditedHours, longestStreakDays (both global), masteryCreditedHours (max),
                                  // benchmarksReached, masteriesStarted
  return defs.filter(d => !state.unlocks.has(d.key) && m[d.metric] >= d.threshold)
             .map(d => ({ key: d.key, unlockedAt: now, metric: d.metric, value: m[d.metric], steamSyncedAt: null }));
}
```
Evaluate after every mutation, at launch, after merge and when Steam becomes ready. Crossing several thresholds at once (merge, import) unlocks all of them. The 10,000 h capstone uses `masteryCreditedHours`, so baseline hours alone can never earn it.

**Steam sync (offline-first).** `SteamAdapter { available(): boolean; isUnlocked(key): boolean; unlock(key): boolean }` has **no clear method**. `syncPending()`: if available, for each record with `steamSyncedAt == null` call `unlock(key)`, then set `steamSyncedAt`; on failure leave null and retry (30 s, then 5 min). Reverse reconcile: a key Steam reports unlocked but the ledger lacks is added with `unlockedAt = now` (the API gives no timestamp). `ClearAchievement`/`resetAll` exist only in a dev-only module excluded from production builds; a test greps the bundle.

## 6. Benchmarks

- Fields in section 1. `thresholdMin` in [1, node.targetMin]; label <= 60 chars; optional `targetDate` (>= today at creation). Hours-based only in v1.
- **Detection.** After every mutation that can change totals (session add/edit/delete/split/move, node move/delete, merge, import), recompute `rolled(node)` for nodes with benchmarks. `reached = rolledSec >= thresholdMin*60`. On null -> set: `reachedAt = nextStamp()`, emit `BenchmarkReached`; several in one mutation coalesce into one toast. Merge-induced reaches show quietly as a badge.
- **Not sticky**, unlike Steam: if a delete drops the total below the threshold, `reachedAt` clears silently and a later re-crossing notifies again. Merge keeps the earliest non-null `reachedAt`, then re-evaluates.
- **Status** (derived): `reached | upcoming | overdue` (`targetDate < today && !reached`). Required pace = `ceil(remainingMin / max(1, daysLeft))` min/day, `daysLeft = dayNum(targetDate) - dayNum(today) + 1`. **History** = benchmarks with `reachedAt`, newest first.

## 7. Persistence

| | JSON snapshot | SQLite (better-sqlite3 13 or `node:sqlite`) | Append-only event log |
|---|---|---|---|
| Steam Cloud merge | trivial (per-device files) | binary DB plus WAL sidecars cannot be union-merged | best |
| Packaging | none | better-sqlite3 is native (universal macOS needs `asarUnpack` + `x64ArchFiles`); `node:sqlite` is RC | none |
| Complexity | lowest | medium (SQL migrations) | highest (reducers, event versions) |

**Recommendation: per-device JSON snapshot.** Data is small, merge is the hard requirement, and in-memory indexes cover all queries. Keep storage behind a `Repository` interface; revisit `node:sqlite` only if a real save passes about 100k sessions.

**Files.** `userData/saves/save-<deviceId>.json` is this device's canonical file and the only synced path; `timer.json`, `device.json` and `backups/` are never synced. Temp files are `.tmp-*`, never matching `save-*.json`.

**Write protocol.** Debounce 300 ms after the last mutation (max wait 2 s); flush synchronously on timer commit, `before-quit`, `suspend` and window close. Steps: serialise, checksum, write `.tmp-<pid>`, `fsync(fd)` (libuv issues `F_FULLFSYNC` on macOS), close, `rename` over the target, `fsync` the directory (skip on Windows); retry `EPERM/EBUSY/EACCES` on rename 3 times (50/150/400 ms). *Compare-before-write:* if the file's `mtime/size` differs from our last write, read, merge, then write (covers a second process or a cloud-replaced file). Increment `writeSeq`.

**Backups** (gzip, outside `saves/`): `save.prev` (previous good snapshot, at most every 5 min); `auto-YYYY-MM-DD` on the day's first save, keep 14; `pre-migrate-v{n}` keep 3; `pre-destructive-{ts}` (mastery cascade delete, replace-import, restore) keep 5.

**Load and recovery.** Parse, verify checksum, Zod-validate, migrate. On failure: quarantine the file to `corrupt/` (never delete), then try `save.prev`, the `auto-*` backups newest first, then other devices' cloud files, else start empty. Always say which source was restored.

**Migrations.** `MIGRATIONS[n]` upgrades raw JSON from n to n+1, in order, before Zod, after a backup. Never edit a released migration or its frozen fixture `test/fixtures/save-v{n}.json`. A newer `schemaVersion` opens read-only. Additive optional fields use Zod defaults and do not bump the version.

**Export / import.** JSON export = the SaveFile (tombstones included). CSV: `sessions.csv` (`id,mastery,path,started_at_iso,duration_sec,duration_min,source,credit,tz_offset_min,note`) and `goals.csv` (`id,path,target_min,rolled_min,progress_pct`); RFC 4180 quoting, UTF-8 BOM, a leading `=+-@` in text cells gets a `'` prefix. Import is **merge** (default) or **replace** (after `pre-destructive`). CSV import creates `manual` sessions with `credit='progress'`, validated all-or-nothing with line-numbered errors.

**Multi-device merge (Steam Cloud).** Never share one file: on a same-file conflict Steam makes the user keep one copy and lose the other. Auto-Cloud syncs at launch and exit. Each device writes only its own `save-<deviceId>.json` (Auto-Cloud roots `MacAppSupport` and `WinAppDataRoaming`, pattern `saves/save-*.json`; quotas about 20 files, 100 MB). At launch (Steam has just downloaded the others) and on a debounced `fs.watch`, read every `save-*.json`, fold with `mergeSaves`, write our file if the result differs. Unreadable foreign files are skipped with a warning, never deleted.

```
mergeSaves(a, b):
  nodes, sessions, benchmarks: union by id; winner = max (updatedAt, then updatedBy string)  -> commutative, associative, idempotent
  settings: whole-entity LWW; unlocks: union by key (min unlockedAt, min non-null steamSyncedAt); devices: union; clock = max
  repair():
    1. live node/session whose parent/node is tombstoned or missing -> nearest live ancestor; none left -> RESURRECT the root
       (a merge never destroys live hours)
    2. cycles (concurrent opposite moves) -> the smallest id in the cycle is re-parented to its masteryId
    3. recompute benchmark.reachedAt; flag overlapping sessions (kept; day cap still applies)
```

## 8. Derived statistics

`dayTotals: Map<DayKey, sec>` from `splitByDay` over live non-baseline sessions (any credit, raw seconds), built in one pass and updated incrementally.
- **Week / month.** `weekStart(d)` honours `weekStartsOn`; month = `dayKey.slice(0,7)`.
- **Heatmap.** Last 371 days. `level = 0` if sec = 0 else `min(4, ceil(4*sec/ref))`, `ref = max(1800, p95 of non-zero days)`.
- **Average daily minutes (7/30).** Last N days including today; denominator `min(N, days since first session + 1)`, so new users are not penalised.
- **Projection.** `remaining = target - rolled` (baseline included). `rate` = 30-day average. Fewer than 7 practiced days in the last 30, or rate 0, gives `null`. Else `eta = today + ceil(remainingSec / rateSec)` days; above 36,500 show "over 100 years".
- **Per-node breakdown.** `{own, rolled, pct, shareOfParent, unallocated, over}`; child shares plus unallocated sum to the parent target.

## 9. Edge cases and required unit tests

One line each (given / when / then). "Property" = randomised (fast-check).

**TREE**
- TREE-01 Given a new mastery, when created or its target edited, then 600000 or `ROOT_TARGET_FIXED`.
- TREE-02 Given parent 100 min, a child set to 101 or the parent lowered below its largest child gives `CHILD_EXCEEDS_PARENT` / `TARGET_BELOW_CHILD`.
- TREE-03 Given children 400k+300k under 600k, then over=100k, edit accepted with a warning; 90k+60k gives unallocated=450k.
- TREE-04 Given a depth-8 node, adding a child gives `DEPTH_LIMIT`; given 100 live children plus tombstones, adding one gives `CHILD_LIMIT`.
- TREE-05 Given 60 min on a parent and 30 on its child, when rolled up, then 90 and 30; 150% progress is allowed.
- TREE-06 Given X moved under its descendant, the root moved, or X moved to another mastery, then `CYCLE` / `ROOT_IMMOVABLE` / `CROSS_MASTERY`.
- TREE-07 Given a node with 3 descendants and 5 sessions, when reassign-deleted, then sessions sit on its parent and no ancestor total changes.
- TREE-08 Given a cascade delete, when restored by batch `deletedAt`, then nodes, benchmarks and sessions all return.
- TREE-09 Given an archived parent, then descendants still count in totals and a timer start gives `NODE_ARCHIVED`.
- TREE-10 Given 60 midpoint insertions into one gap, then order survives renormalisation.
- TREE-11 Given random operations (property), when `validateTree` runs after each, then all invariants hold.

**SES**
- SES-01 Given manual entries ending 61 s ahead, lasting 59 s or 43,201 s, then `FUTURE`, `TOO_SHORT`, `TOO_LONG`; milliseconds are truncated.
- SES-02 Given a manual end 71 h / 73 h ago, then credit full / progress.
- SES-03 Given [10:00,11:00) exists, when adding [11:00,12:00) / [10:30,11:30), then allowed / `OVERLAP`.
- SES-04 Given a baseline session, then it skips overlap checks, counts in rollups, and is absent from day stats.
- SES-05 Given an edit of note or node / a shrink / an extension, then credit kept / kept / reclassified at now.
- SES-06 Given a 90 min session split at 30 min, then parts are 30 and 60 min; a part under 60 s is rejected.
- SES-07 Given a deleted session, then totals exclude it; moving a session to a tombstoned node gives `NODE_DELETED`.
- SES-08 Given 20 h credited in one day (merged devices), then credited seconds = 57,600 while raw stats show 20 h.

**TMR**
- TMR-01 Given idle, when started, then `timer.json` is fsynced before state reports running.
- TMR-02 Given a kill 90 s in and two relaunches, then exactly one recovered session (about 90 s) and an idle timer.
- TMR-03 Given 59 s elapsed at stop or recovery, then no session; 60 s creates one; pause then resume gives two sessions sharing `runId`.
- TMR-04 Given wall clock +1 h but monotonic +1 s in a tick, then elapsed grows 1 s; a wall clock set back never decreases elapsed.
- TMR-05 Given suspend at T and resume at T+8 h, then the session ends at T, state is paused(sleep), 8 h uncounted.
- TMR-06 Given a tick gap over 120 s with both clocks advancing, then paused(gap), uncounted.
- TMR-07 Given the 4 h prompt setting, then prompts at 4 h and every 2 h; at 12 h it commits `autoCapped` and goes idle.
- TMR-08 Given 25 idle minutes (threshold 10) and "Trim", then duration = elapsed - 25 min, discarded if under 60 s.
- TMR-09 Given a manual entry overlapping the running interval, then `OVERLAP`; a timer commit overlapping a merged session is kept with `credit='progress'`.
- TMR-10 Given a second app instance, then the lock is denied and the first window focused.

**DAY / STK**
- DAY-01 Given dayStart 4, when 03:59 vs 04:00 local, then previous day vs new day.
- DAY-02 Given 03:00-06:00 with dayStart 4, then 3600 s go to the prior day, 7200 s to the new; random sessions conserve seconds (property).
- DAY-03 Given offsets +05:30 and +05:45, then days are assigned correctly; a session stored at -300 keeps its day after the device moves to +540.
- DAY-04 Given a DST change, a 31 Dec rollover and 29 Feb 2028, then splits are correct and no seconds are lost.
- DAY-05 Given `dayStartHour` changed 0 to 4, then history re-derives and no day keys are stored; a nonexistent spring-forward manual time resolves forward.
- STK-01 Given no sessions, then 0/0; given practice yesterday only, then atRisk until the boundary passes; after a 120-day run and a break, longest stays 120.
- STK-02 Given 14 min / 15 min / 8+7 min over two sessions, then not practiced / practiced / practiced.
- STK-03 Given progress-only sessions, then they never extend a streak.
- STK-04 Given dates two apart after an eastward zone jump (under 22 h) / a same-zone missed day / a 23 h DST day, then bridged / broken / broken.
- STK-05 Given A on Monday and B on Tuesday, then global 2, A=1, B=1.
- STK-06 Given 10+10 min across the day boundary at threshold 15, then neither day is practiced.
- STK-07 Given a manual entry for yesterday within 72 h, then yesterday counts and the streak extends.

**ACH**
- ACH-01 Given two evaluations in a row, then the second returns nothing; given a merge taking 0 to 350 h, then 100, 200 and 300 unlock together.
- ACH-02 Given sessions deleted or `minPracticeMin` raised after an unlock, then the ledger is unchanged and re-crossing does not re-unlock.
- ACH-03 Given 9,000 h baseline plus 500 h credited, then the 10,000 h capstone stays locked.
- ACH-04 Given a future-dated timer session, then it is not credited until time passes.
- ACH-05 Given Steam down then up, then the unlock is stored unsynced, sent once per key, then marked; failures retry.
- ACH-06 Given Steam reports an unlock the ledger lacks, then it is imported with `unlockedAt = now`.
- ACH-07 Given the production bundle, then it contains no Steam `clear`/`resetAll` call.

**BMK / STA**
- BMK-01 Given threshold 6000 min, when total is 5999m59s, then not reached; given one entry crossing three benchmarks, then all are set at once with one coalesced event.
- BMK-02 Given a delete dropping below the threshold, then `reachedAt` clears silently and re-crossing notifies again.
- BMK-03 Given a threshold above the node target or a 21st benchmark, then rejected; an unreached past `targetDate` is overdue.
- STA-01 Given weekStartsOn 1 and a month boundary, then totals are correct; given 3 days of history, then 7/30-day averages divide by 3.
- STA-02 Given 100 h remaining at 2 h/day, then ETA is 50 days; zero rate or under 7 practiced days gives `null`; over 100 years is capped.
- STA-03 Given random data (property), then incremental stats equal a brute-force recompute, and 20k sessions rebuild in under 50 ms.

**PER**
- PER-01 Given a kill between temp write and rename, then the old file is intact and stale temps are cleaned at boot.
- PER-02 Given a truncated save file or wrong checksum, then fall back to `save.prev` and quarantine it; with every source corrupt, start empty without overwriting it.
- PER-03 Given fixtures v1..vN, then each migrates to latest and passes Zod, a pre-migrate backup exists, and latest is a no-op.
- PER-04 Given a newer `schemaVersion`, then read-only with no writes; given a float or negative `durationSec`, then validation rejects the file.
- PER-05 Given 20 days of saves, then 14 daily backups remain; cascade-deleting a mastery first writes `pre-destructive`.
- PER-06 Given 50 mutations in 300 ms, then one write and a synchronous flush on quit; rename throwing `EPERM` retries 3 times, then surfaces.
- PER-07 Given the file changed externally, then compare-before-write merges and loses no update.

**MRG / IO**
- MRG-01 Given random state pairs (property), then merge is commutative, associative and idempotent.
- MRG-02 Given one session edited on both devices, then higher `updatedAt` wins; ties go to the larger `updatedBy` in either argument order.
- MRG-03 Given a delete versus a later edit on another device, then the edit resurrects; an earlier edit loses.
- MRG-04 Given concurrent opposite moves, then no cycle remains; given a session on a node tombstoned elsewhere, then it moves to the nearest live ancestor, and a tombstoned root is resurrected.
- MRG-05 Given a device clock one year ahead, then after merge `nextStamp()` exceeds every stamp and later local edits win.
- MRG-06 Given an unreadable foreign file, then it is skipped with a warning, not deleted.
- IO-01 Given JSON export then import into an empty app, then state deep-equals; merge-import twice is a no-op; replace-import writes `pre-destructive` first.
- IO-02 Given notes with commas, quotes, newlines, `=cmd` and Chinese text, then CSV quoting, `'` prefix and round-trip are correct.
- IO-03 Given a CSV with one bad row, then nothing imports and the error names the line.

## 10. Non-goals and open questions

Non-goals for v1: freezes or rest days, cross-mastery moves, tamper-proof saves, live cross-device timers. Open for the Steam track: achievement keys and thresholds, quota values.
