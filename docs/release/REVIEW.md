# Review pack

Screenshots of the demo world at 1280x800, one set per language, for a quick visual review before a build goes out.
They were taken on the demo world (`#/<route>?demo=1&lang=<en|zh-CN>`), light theme, with the real main process and a mock Steam.

## How to run the app

```
npm install
npm run dev
```

The dev window has no address bar, so the demo world is opened with environment variables (macOS or Linux shell):

- Demo world in the renderer: `IWBAM_START_HASH='#/home?demo=1' npm run dev`. `demo=1` in the hash wins over the real save,
  so your own profile is not touched; the demo lives in memory and resets on every launch. Append `&lang=zh-CN` or
  `&theme=dark` inside the hash, for example `IWBAM_START_HASH='#/home?demo=1&lang=zh-CN' npm run dev`.
- Demo world in the main process: `IWBAM_DEMO=1 npm run dev` creates a throw-away profile folder holding the demo world
  (dev builds only, never packaged or release builds) and opens on the default route.
- Fresh first run for the "Try this" script below (empty save): `export IWBAM_USER_DATA=$(mktemp -d); npm run dev`.
  Relaunch with the same `IWBAM_USER_DATA` for step 10, otherwise you get another empty profile.

The demo world has 3 masteries, a plan for today, 34 achievements and a 7-day chain.
A screenshot of any route: `npm run shot -- "home?demo=1&lang=zh-CN" home-zh`.

## Screenshots

| Screen                  | English                                               | Chinese                                                     | Look at                                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 Home                 | [en-01-home](review/en-01-home.png)                   | [zh-CN-01-home](review/zh-CN-01-home.png)                   | Today's plan strip (3 blocks, one done, one in progress), flame with Rest Tokens, daily ring.                                                                                          |
| 02 Plan                 | [en-02-plan](review/en-02-plan.png)                   | [zh-CN-02-plan](review/zh-CN-02-plan.png)                   | Week list with today's blocks, progress bars and Start/Done/Edit/Delete actions.                                                                                                       |
| 03 Mastery, Outline tab | [en-03-outline](review/en-03-outline.png)             | [zh-CN-03-outline](review/zh-CN-03-outline.png)             | Artificial Intelligence tree with hours per branch, allocation bar and the node side panel.                                                                                            |
| 04 Mastery, Graph tab   | [en-04-graph](review/en-04-graph.png)                 | [zh-CN-04-graph](review/zh-CN-04-graph.png)                 | Graph tab of the 133-node AI mastery at its default zoom. Nodes are barely legible at this zoom; check zoom/pan and whether fit-to-view should start larger (open issue for GraphTab). |
| 05 Mastery, Mosaic tab  | [en-05-mosaic](review/en-05-mosaic.png)               | [zh-CN-05-mosaic](review/zh-CN-05-mosaic.png)               | One square per hour, coloured by branch, unreached hours greyed.                                                                                                                       |
| 06 Timer running        | [en-06-timer-running](review/en-06-timer-running.png) | [zh-CN-06-timer-running](review/zh-CN-06-timer-running.png) | Header bar shows Practicing, elapsed seconds, Switch here / Pause / Stop enabled.                                                                                                      |
| 07 Results              | [en-07-results](review/en-07-results.png)             | [zh-CN-07-results](review/zh-CN-07-results.png)             | This session: where the minutes went by branch, daily ring, chain, plan line (results mode set to Always).                                                                             |
| 08 Achievements         | [en-08-achievements](review/en-08-achievements.png)   | [zh-CN-08-achievements](review/zh-CN-08-achievements.png)   | 34 of 111 earned, rung grids, synced badges (one recent unlock still 'Waiting for Steam'); scroll for the in-game-only rungs.                                                          |
| 09 Benchmarks           | [en-09-benchmarks](review/en-09-benchmarks.png)       | [zh-CN-09-benchmarks](review/zh-CN-09-benchmarks.png)       | Past-target, upcoming and stretch benchmarks with the Counts for Steam explanation.                                                                                                    |
| 10 Stats                | [en-10-stats](review/en-10-stats.png)                 | [zh-CN-10-stats](review/zh-CN-10-stats.png)                 | Totals, Road to 10,000 estimate, what-if paces, past-year heat map.                                                                                                                    |
| 11 Settings             | [en-11-settings](review/en-11-settings.png)           | [zh-CN-11-settings](review/zh-CN-11-settings.png)           | Language, theme, scale, results screen mode, practice day and daily target.                                                                                                            |
| 12 Honest page          | [en-12-honest](review/en-12-honest.png)               | [zh-CN-12-honest](review/zh-CN-12-honest.png)               | Plain explanation of the 10,000-hour myth and how credit works.                                                                                                                        |
| 13 Onboarding           | [en-13-onboarding](review/en-13-onboarding.png)       | [zh-CN-13-onboarding](review/zh-CN-13-onboarding.png)       | 'I wanna be a master of ...' with the template picker.                                                                                                                                 |

## Try this

1. First run (empty save, no `?demo=1`): on Onboarding type a goal and pick the Artificial Intelligence template, then Plant my bonsai.
2. Open the mastery and pick a sub-goal such as Math. Use Add sub-goal and Distribute evenly to divide it down until a leaf has a 90-minute target.
3. Select that leaf and press Start timer here. Let it run past one minute; try Pause and Resume.
4. Press Stop. Open Settings, set Results screen to Always, then time another minute to see the Results screen (otherwise a short toast appears).
5. On the mastery panel use Add benchmark, set a target date and hours at least 1 h above where you are, then check it on Benchmarks.
6. On Plan press Add a block and schedule a block for today; see it in Today's plan on Home and start its timer from there.
7. Add manual time for yesterday and check it on Log and Stats (Honest page explains what counts).
8. In Settings switch Language to Chinese; walk Home, Plan, Masteries and Achievements and look for clipped or untranslated text.
9. Open Achievements: look at the earned rungs, the progress bars, and the rungs marked as in-game only (they never unlock from the app alone; Show all rungs lists every one).
10. Close and reopen the app with the same `IWBAM_USER_DATA`: the timer state, plan and settings should be restored.
