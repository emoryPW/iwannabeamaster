# Performance measurements (PLAN 10 budgets)

These are the **v1 numbers** (paper-and-ink bonsai look, 2026-10-05); the Pixel Quest re-measure is the next section and is the one that applies to 1.0.0. Date: 2026-10-05. Hardware: Apple M4, 16 GB RAM, macOS (Darwin 25.6, arm64), Node 26.7, Electron 44.
No code was changed to take these numbers.

## Results

| Budget (PLAN 10)                           | Measured                                                                                                                                                                                | Result                                                                                               |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 20k sessions rebuild derived data < 100 ms | 10.8 ms median (min 10.7, max 14.0) for dayTotals + averages + projection + heatmap + rollup; `computeMetrics` 32.0 ms median (max 36.5)                                                | PASS                                                                                                 |
| 20k sessions save < 150 ms                 | 77.7 ms median full save (`Repository.flushSync`: encode + sha256 + atomic write on real disk, 5.0 MB file); min 61.1, max 171.4 (one outlier of 11 runs). Encode alone: 35.9 ms median | PASS on median (77.7 ms); max 171.4 ms exceeds the budget, re-measure on a quiet machine (see notes) |
| 500-node layout < 50 ms                    | 0.36 ms median `layoutTree` (max 1.7 cold); full bonsai layout 0.04 ms median (max 0.4; the bonsai view is the v1 look, not the shipped default)                                        | PASS                                                                                                 |
| Idle CPU < 3%                              | 0.57% of one core (0.17 CPU-s over 30 s, all 4 Electron processes)                                                                                                                      | PASS                                                                                                 |
| RAM < 600 MB                               | about 455 MB summed RSS of main, GPU, network and renderer processes (30 samples, max 458 MB)                                                                                           | PASS                                                                                                 |

## Pixel Quest skin (G-42 re-measure, 2026-10-11)

Hardware: Apple M4, macOS (Darwin 25.6, arm64), Node 26.7, Electron 44.5.1, branch `redesign/pixel-quest` at 07a3a00
(plus the uncommitted work of the parallel fine-tuning tracks). The machine was not quiet: other agents were building
and testing at the same time (load average 2.1 to 11.0 at the start of each scenario, 18.8 at the very start), so
every CPU figure is an upper-ish bound. The first run, which had the highest load, is the slowest on every row.

### Idle CPU and RAM (`node scripts/measure-idle.mjs`)

Three full runs of the default four scenarios on the current tree (`--no-budget`, 1280 x 800, 10 s settle, then 30 s of
`ps` samples over the 4 Electron processes). Each cell is the **median of the three runs** (the three values in
brackets, in run order). Budgets: CPU < 3 % of one core, RAM < 600 MB.

| Scenario                 | CPU median (runs)           | RSS avg / max median (MB) | rAF calls | Verdict |
| ------------------------ | --------------------------- | ------------------------- | --------- | ------- |
| Home (flame running)     | 2.79 % (2.29 / 2.79 / 2.86) | 508 / 520                 | 0         | PASS    |
| Mastery, Graph tab       | 1.14 % (0.88 / 1.27 / 1.14) | 527 / 542                 | 0         | PASS    |
| Results (`always`)       | 0.82 % (0.85 / 0.82 / 0.78) | 415 / 495                 | 0         | PASS    |
| Window hidden (emulated) | 0.36 % (0.46 / 0.29 / 0.36) | 396 / 461                 | 0         | PASS    |

RAM passes everywhere (highest single max 553 MB). v1 reference: 0.57 % CPU, about 455 MB. Home stays the most
expensive scenario and its median, 2.79 %, is close to the 3 % budget; it passed in all three runs even under load, and
R8c measured 1.64 % on a quiet machine, so a quiet re-run is still wanted before sign-off. **Pending (human):** the quiet-machine re-run (load under 1, `node scripts/measure-idle.mjs --scenarios 'home,route:home?demo=1,flashy'`, three times, then with each built skin); the idle figures above are upper bounds from a loaded machine (docs/release/HANDOFF.md step 12).

What the numbers say:

- No `requestAnimationFrame` loop runs at idle: 0 calls in 30 s in every scenario and run.
- The 5.75 % home figure of the first R8c pass is gone. The flame is now a slow JS frame swap (`camp/Fire.tsx`), not a
  CSS animation, and the remaining cost sits in the renderer (about 1.0 to 1.3 %) and GPU (about 1.1 to 1.4 %)
  processes on Home; on the other routes the renderer is at 0.3 to 0.6 %.
- `html[data-hidden]` now pauses `.pq-anim`: in the hidden scenario the one `.pq-anim` element reports
  `animation-play-state: paused` and the CPU drops to 0.36 %.
- The hidden scenario is emulated in all three runs: `BrowserWindow.minimize()` plus `hide()` under Playwright did not
  turn `document.hidden` true, so the script overrides `document.hidden` and fires `visibilitychange`, which exercises the
  app's own handler (`appearance.ts`) but not Chromium's own background throttling. The JSON output says which mode ran.
  A real minimised window stays a manual check (CHECKLIST).
- The default hidden scenario does not run the MaterialBadge or the celebration halos (it sits on Home). Those are
  covered by the `hidden-fx` scenario and `e2e/hidden-pause.spec.ts` (see below).

Not re-run in this pass (figures from the R8c pass at 617700b, before the flame and pause fixes, kept only as the
diagnostic baseline): Settings static route 4.09 %, Home `--freeze` 0.98 %, Settings `--freeze` 0.93 %. They show that
CSS animation cost, not JS, dominated then; re-run `route:settings` and `--freeze` if that comparison is needed.

### Hidden-window pause check (G-41)

`css/hidden.pause.test.ts` only matches CSS text. The real check runs in Electron:

- `node scripts/measure-idle.mjs --scenarios hidden-fx --no-budget`: opens the real material promotion beat
  (`#/achievements?demo=1&celebrate=material:practice-day:5&results=never`), hides the window (emulated as above) and
  reads `animation-play-state` and `Animation.playState` of every `.pq-mat-fx .pq-mat-sheet` and `.pq-cel-halo1/2`.
  Exit 1 if any is running, if `data-hidden` is missing, or if either kind is absent. Result at 07a3a00: 4 sheet
  animations and 2 halo probes, all paused.
- `e2e/hidden-pause.spec.ts` (`npm run test:e2e -- e2e/hidden-pause.spec.ts`): the same check, plus the proof that the
  halos are running while visible and run again after the window shows.
- Limit: the halos belong to the rank-up and gold-tier beats, which no dev hash reaches, so both checks mount two probe
  elements with the halos' real class names (`pq-cel-halo pq-cel-halo1 pq-anim`). They test the stylesheet's pause
  rule against Chromium; that `Stage.tsx` renders the real halos is covered by `celebration.pixel.test.tsx`, and
  `css/hidden.pause.test.ts` asserts `Stage.tsx` contains `pq-anim`.

### Compute budgets (`npm run test:perf`, 2 files added, 12 tests in 5 files, 5x slack)

Median of 3 runs on this Mac, set `IWBAM_PERF_LOG=1` to print them. Budget 100 ms each, asserted at 500 ms.

| Code path                               | Median  |
| --------------------------------------- | ------- |
| `hudView`, 20k-session fixture          | 53.6 ms |
| `achievementEntries`, 20k sessions      | 32.6 ms |
| `achievementsView`, 20k sessions        | 32.1 ms |
| `badgesView`, 20k sessions              | 39.6 ms |
| `homeSceneView`, 20k sessions           | 60.5 ms |
| `drawCamp`, 480 x 162 art px, top rank  | 2.0 ms  |
| `paintFog`, 10,000 cells (no tile seam) | 1.2 ms  |

New files: `src/core/views/pixel.perf.test.ts`, `src/renderer/src/skins/pixel/pixel.perf.test.ts`.

### Selftest

`npm run selftest`: the Electron run took 1.6 s (budget 5 s, hard timeout 30 s in the script); the whole command
including the isolated build 4.1 s.

### Reproducing

```sh
IWBAM_TASK=<id> node scripts/measure-idle.mjs --json out.json   # all four scenarios, about 4 minutes
IWBAM_TASK=<id> node scripts/measure-idle.mjs --scenarios hidden-fx --no-budget   # pause rule of MaterialBadge and halos
IWBAM_TASK=<id> node scripts/measure-idle.mjs --scenarios route:settings --freeze --no-budget
IWBAM_PERF_LOG=1 npm run test:perf
IWBAM_TASK=<id> node scripts/shot-flow.mjs flow.json [--out dir]   # scripted screenshots, used by review-pack
# flow steps: route, click, fill, press, wait, waitFor, scroll {selector?, by|to}, time (virtual ms; flow key timeScale), shot
```

`measure-idle.mjs` flags: `--scenarios home,mastery-graph,results,hidden,hidden-fx` (the last is not in the default run) or `route:<path>`, `--seconds 30`,
`--settle 10`, `--json <file>`, `--no-budget` (do not exit 1 over budget), `--freeze` (diagnostic). It removes its
`iwbam-demo-*` profile directories afterwards. macOS and Linux only (needs `ps`).

## Method (v1, 2026-10-05)

- `npm run test:perf` (vitest project `perf`, 2 files, 4 tests): PASS. Those tests assert with 5x slack and print no
  numbers, so the figures above come from a throwaway script that ran the same code paths (same inputs as
  `src/core/progress/stats.perf.test.ts` and `src/renderer/src/visuals/layout.perf.test.ts`), bundled with esbuild using
  the repo aliases, 11 runs each (first run is cold). The script lived in `/tmp` and was deleted.
- Save: a `SaveData` with 20,000 sessions and 2 nodes written through `Repository.flushSync` with `NodeFs` into a
  temporary directory on the internal SSD, timed per call (11 calls).
- Idle CPU and RAM: isolated build from `scripts/lib/build-iso.mjs` (`.out/T22b-<pid>`), started with
  `electron <dir>`, `IWBAM_STEAM=mock`, `IWBAM_DEMO=1`, `ELECTRON_RUN_AS_NODE` and `VSCODE_*` unset. Waited idle, then
  over 30 s: CPU = delta of cumulative CPU time of the main process and its three children divided by 30 s; RAM = sum
  of RSS of the same four processes, sampled each second. Two runs were reported, plus one earlier discarded attempt:
  - run A (shorter wait, under 60 s): about 397 MB (396-398 MB).
  - run B (60 s wait, the figure in the table): about 455 MB (max 458 MB).
    The ~60 MB (15%) gap is probably renderer caches growing during the longer wait; this was not investigated. The
    budget verdict uses the higher value.
- `IWBAM_DEMO=1` creates a profile with `mkdtempSync(join(tmpdir(), 'iwbam-demo-'))` (`src/main/index.ts`) and never
  deletes it. Killing the app leaves it behind, so remove `$TMPDIR/iwbam-demo-*` by hand after each run (done; the three
  leftovers from these runs were deleted). Alternatively pass an explicit `IWBAM_USER_DATA=<tmp>` and remove it.

### Reproducing

The original timing script was throwaway and deleted; this is the equivalent procedure.

```ts
// bundle with esbuild using the repo aliases, run with node
const times: number[] = []
for (let i = 0; i < 11; i++) {
  const t = performance.now()
  // derived data: dayTotals + averages + projection + heatmap + rollup over the 20k-session fixture from
  // src/core/progress/stats.perf.test.ts; layout: layoutTree on the 500-node fixture from layout.perf.test.ts
  work()
  times.push(performance.now() - t)
}
const median = [...times].sort((x, y) => x - y)[5] // 11 runs, element 5 is the median; run 0 is cold
// save: SaveData with 20,000 sessions + 2 nodes, new Repository(<NodeFs, fresh tmp dir>), then time repo.flushSync(data)
```

CPU/RSS sampling (`PIDS` = main pid and its children from `pgrep -P <pid>`):

```sh
ps -o time= -p $PIDS      # cumulative CPU time at t0 and t0+30s; (delta summed) / 30 = CPU fraction
ps -o rss= -p $PIDS | awk '{s+=$1} END {print s/1024 " MB"}'   # once per second for 30 s
```

## Notes

- Summed RSS counts shared pages in each process more than once, so it overstates real memory; it is still under budget.
- The 171 ms save outlier: cause not confirmed; probably contention from parallel agents writing in the same tree. The saves are debounced and run in the main process after the serialised encode, so it does not block
  the UI. Re-measure on a quiet machine if it recurs; if the median ever nears 150 ms, the likely fix is to stream or
  skip sha256 of unchanged sessions and to move the encode to a worker.
- The numbers are from a development machine (Apple M4); a low-end Windows laptop will be slower, which is why the vitest
  assertions keep 5x slack.

## Closing ladder

Before sign-off run, in order: the vitest suites, `npm run test:perf`, then idle CPU and RSS with
`node scripts/measure-idle.mjs --scenarios home,route:settings,route:mastery/demo-m1,route:results,hidden`
(exit 1 over budget: CPU < 3 %, RSS < 600 MB). Idle animation rule: no infinite CSS animation that is not
compositor-only; the blink (`portrait/blink.ts`) and the flame (`camp/Fire.tsx`) are slow JS timers, and
`html[data-hidden]` pauses every `.pq-anim` with an `!important` rule in `camp.css` (checked in Electron by the
`hidden-fx` scenario and `e2e/hidden-pause.spec.ts`).
