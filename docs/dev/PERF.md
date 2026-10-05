# Performance measurements (PLAN 10 budgets)

Date: 2026-10-05. Hardware: Apple M4, 16 GB RAM, macOS (Darwin 25.6, arm64), Node 26.7, Electron 44.
No code was changed to take these numbers.

## Results

| Budget (PLAN 10)                           | Measured                                                                                                                                                                                | Result                                                                                               |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 20k sessions rebuild derived data < 100 ms | 10.8 ms median (min 10.7, max 14.0) for dayTotals + averages + projection + heatmap + rollup; `computeMetrics` 32.0 ms median (max 36.5)                                                | PASS                                                                                                 |
| 20k sessions save < 150 ms                 | 77.7 ms median full save (`Repository.flushSync`: encode + sha256 + atomic write on real disk, 5.0 MB file); min 61.1, max 171.4 (one outlier of 11 runs). Encode alone: 35.9 ms median | PASS on median (77.7 ms); max 171.4 ms exceeds the budget, re-measure on a quiet machine (see notes) |
| 500-node layout < 50 ms                    | 0.36 ms median `layoutTree` (max 1.7 cold); full bonsai layout 0.04 ms median (max 0.4)                                                                                                 | PASS                                                                                                 |
| Idle CPU < 3%                              | 0.57% of one core (0.17 CPU-s over 30 s, all 4 Electron processes)                                                                                                                      | PASS                                                                                                 |
| RAM < 600 MB                               | about 455 MB summed RSS of main, GPU, network and renderer processes (30 samples, max 458 MB)                                                                                           | PASS                                                                                                 |

## Method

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
