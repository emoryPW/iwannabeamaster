# R8c findings: performance and capture tools

Measured 2026-10-11 on Apple M4, Electron 44.5.1, HEAD 617700b. Numbers and method: `docs/dev/PERF.md`.
CPU was measured while sibling agents ran builds (load 1.5 to 2.8); the freeze diagnostic (item 1) shows the
conclusion does not depend on that noise. Re-run on a quiet machine after the fix.

1. **Idle CPU over budget on every route (4 to 6 %, budget 3 %)**
   - File: `src/renderer/src/skins/pixel/css/character.css` (`pq-blink`, lines 7 to 33), `css/camp.css` (`pq-flame`, lines 71 to 86).
   - Symptom: Home 5.75 %, Mastery Graph 3.67 %, Results 3.32 %, Settings 4.09 % of one core (renderer about 2.5 %, GPU about 1.2 %). RSS is fine (max 538 MB).
   - Repro: `IWBAM_TASK=x node scripts/measure-idle.mjs --scenarios home,route:settings`; add `--freeze` and both fall to about 1 %.
   - Severity: high (release budget PLAN 10; CP4 sign-off).
   - Suggested fix: `pq-blink` animates `visibility`, which is not compositable, so the renderer produces a main-thread frame at 60 Hz for ever. Drive the blink with a JS timer that toggles a class every few seconds (or animate `opacity` with `steps()`), and give the flame a compositor-only animation (`transform` steps are fine) or a `setInterval` frame swap at 6 to 8 fps. Re-measure with `--freeze` off; target below 3 %.

2. **`html[data-hidden]` does not pause the flame**
   - File: `src/renderer/src/skins/pixel/css/camp.css` lines 75 to 77 and 87 to 89.
   - Symptom: with `data-hidden` set, `.pq-flame-sheet.pq-anim` keeps `animation-play-state: running` (computed style and `getAnimations()` both say running); the hidden window measured 4.15 % CPU.
   - Cause: `html[data-skin='pixel'] .pq-flame-sheet.pq-anim { animation: ... }` (specificity 0,3,1) sets the `animation` shorthand, which resets play-state and outranks `html[data-hidden] .pq-anim` (0,2,1).
   - Repro: `node scripts/measure-idle.mjs --scenarios hidden --json o.json`, read `pqAnimPlayStates` (`["running"]`).
   - Severity: high (the card requires this to work; a minimised game burns CPU).
   - Suggested fix: raise the pause rule (`html[data-hidden][data-skin='pixel'] .pq-anim { animation-play-state: paused }`, or `animation: none` like `pq-blink` does) and check the same for `pq-mat-fx` (MaterialBadge) and `pq-cel-halo` (celebration Stage), which share the class. Add a unit test that reads the computed rule.

3. **Real window hiding does not reach `document.hidden` under automation (unverified in the shipped app)**
   - File: none (measurement limit); `src/renderer/src/app/appearance.ts` lines 126 to 131 is the handler.
   - Symptom: `BrowserWindow.minimize()` and `hide()` under Playwright left `document.hidden` false, so the hidden scenario is emulated (`hiddenMode` in the JSON says so).
   - Severity: low. Needs a manual check on a packaged build: minimise the window, then `ps` the renderer; also on Windows.
   - Suggested fix: none; add the manual check to the human checklist (R10).

4. **Perf tests cannot catch item 1 or 2** (informational)
   - The new `*.perf.test.ts` cover only compute (hudView 54 ms, achievementEntries 33 ms, drawCamp 2 ms, paintFog 1 ms: all within the 100 ms budget). Idle CPU needs the real app, so it is `scripts/measure-idle.mjs`, which exits 1 over budget. R9 should run it as part of the closing ladder.

Not done: `scripts/review-pack.mjs` is owned by R10 in the card (not by R8c); `shot-flow.mjs` is ready for it (JSON flows, `--out`, `@first` mastery route). There is no `badgesView` or per-page timing beyond the views above because no other view has a 20k-session cost path of note.
