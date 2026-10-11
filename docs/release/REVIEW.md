# Review pack

Screenshots of the Pixel Quest look on the demo world, one set per language, for the owner's visual review (checkpoint
CP4) before a build goes out. Every image is taken by `node scripts/review-pack.mjs` through `scripts/shot-flow.mjs`
with the real renderer, the demo world (`#/<route>?demo=1&lang=<en|zh-CN>`), `now=2026-10-05T14:20:00Z` and `tz=0`
pinned, dark and grain 1. The file list with sizes is [review/INDEX.md](review/INDEX.md); what is known to be rough is in
`docs/design/pixel-quest/KNOWN-GAPS-2026-10-11.zh-CN.md`.

## How to run the app

```
npm install
npm run dev
```

The dev window has no address bar, so the demo world is opened with environment variables (macOS or Linux shell):

- Demo world in the renderer: `IWBAM_START_HASH='#/home?demo=1' npm run dev`. `demo=1` in the hash wins over the real save,
  so your own profile is not touched; the demo lives in memory and resets on every launch. Append `&lang=zh-CN`, `&grain=2`
  (the pixel size, 1 to 3), `&readable=1` or `&results=always` inside the hash, for example
  `IWBAM_START_HASH='#/home?demo=1&lang=zh-CN&grain=2' npm run dev`. The Pixel Quest look is dark only.
- Demo world in the main process: `IWBAM_DEMO=1 npm run dev` creates a throw-away profile folder holding the demo world
  (dev builds only, never packaged or release builds) and opens on the default route. The language then comes from Settings.
- Fresh first run for the "Try this" script below (empty save): `export IWBAM_USER_DATA=$(mktemp -d); npm run dev`.
  Relaunch with the same `IWBAM_USER_DATA` for step 11, otherwise you get another empty profile.

The demo world has 3 masteries, a plan for today, 34 achievements, 6 practice badges and a 7-day chain.
One picture of any route: `npm run shot -- "home?demo=1&lang=zh-CN" home-zh --now 2026-10-05T14:20:00Z --tz 0`.
The whole pack: `node scripts/review-pack.mjs` (about ten minutes: each language waits one real minute so the Results
screen has a session to show); `--set review|extra|store` retakes one part, `--dry-run` lists the plan and `--check` verifies
files, sizes and the links of this page.

## Screenshots (1280x800)

Screens 03 to 07 are scripted steps: Outline, Graph and Mosaic by clicking the tabs (the page is scrolled with the arrow
keys so the tabs sit under the character sheet), the timer running after Start on a plan block, and Results after Stop
with the results mode set to Always.

| Screen                  | English                                               | Chinese                                                     | Look at                                                                                                                                                                                                                |
| ----------------------- | ----------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01 Home                 | [en-01-home](review/en-01-home.png)                   | [zh-CN-01-home](review/zh-CN-01-home.png)                   | Camp with the hero and the lit campfire, Today's plan (3 blocks: done, in progress, planned), the daily ring with the extra-minutes line, the 12-region Overworld road, level, rank and master meters, HUD row on top. |
| 02 Plan                 | [en-02-plan](review/en-02-plan.png)                   | [zh-CN-02-plan](review/zh-CN-02-plan.png)                   | Quest board week strip (today selected, block pips per day) and the day list with Start timer, Mark done, Edit and Delete.                                                                                             |
| 03 Mastery, Outline tab | [en-03-outline](review/en-03-outline.png)             | [zh-CN-03-outline](review/zh-CN-03-outline.png)             | Character sheet (hero, three gear slots, level, rank and master meters), skills, the outline rows with hours and mini meters, the Edit goal window. The outline is partly below the fold at 800 px.                    |
| 04 Mastery, Graph tab   | [en-04-graph](review/en-04-graph.png)                 | [zh-CN-04-graph](review/zh-CN-04-graph.png)                 | The goal tree opened one level deep with +N badges for the rooms behind. In English the label "Programming" still touches its badge and the root label is cut short (a known gap).                                     |
| 05 Mastery, Mosaic tab  | [en-05-mosaic](review/en-05-mosaic.png)               | [zh-CN-05-mosaic](review/zh-CN-05-mosaic.png)               | One square per hour, coloured by branch (273 of 10,000 tiles explored), the outlined level square and the legend.                                                                                                      |
| 06 Timer running        | [en-06-timer-running](review/en-06-timer-running.png) | [zh-CN-06-timer-running](review/zh-CN-06-timer-running.png) | Timer bar: elapsed time in gold, Pause and Stop enabled, Switch here disabled while practising.                                                                                                                        |
| 07 Results              | [en-07-results](review/en-07-results.png)             | [zh-CN-07-results](review/zh-CN-07-results.png)             | This session (+1 min, Counts for Steam), level window, how far it moved, where the time went, today ring, chain and the plan line.                                                                                     |
| 08 Achievements         | [en-08-achievements](review/en-08-achievements.png)   | [zh-CN-08-achievements](review/zh-CN-08-achievements.png)   | Practice badges first (three earned in the Master material, three not yet earned), then 34 of 111 earned in the medal wall. Practice badges exist in the game only; they never reach Steam.                            |
| 09 Benchmarks           | [en-09-benchmarks](review/en-09-benchmarks.png)       | [zh-CN-09-benchmarks](review/zh-CN-09-benchmarks.png)       | Benchmark cards with the percent beside each meter and the Counts for Steam explanation. The overdue sprite (Earlier target) is dithered and reads heavy (known gap).                                                  |
| 10 Stats                | [en-10-stats](review/en-10-stats.png)                 | [zh-CN-10-stats](review/zh-CN-10-stats.png)                 | Totals, Road to 10,000 with the pace estimate and the what-if paces; the past-year heat map is below the fold.                                                                                                         |
| 11 Settings             | [en-11-settings](review/en-11-settings.png)           | [zh-CN-11-settings](review/zh-CN-11-settings.png)           | The skin picker (Pixel Quest in use, three locked cards), language, fixed theme, UI scale, results screen, quiet, sound and Readable text.                                                                             |
| 12 Honest page          | [en-12-honest](review/en-12-honest.png)               | [zh-CN-12-honest](review/zh-CN-12-honest.png)               | The 10,000-hour myth and how credit works. The top-right toast ("Read the Fine Print") is the 16 px light celebration; it covers the heading of the right-hand window.                                                 |
| 13 Onboarding           | [en-13-onboarding](review/en-13-onboarding.png)       | [zh-CN-13-onboarding](review/zh-CN-13-onboarding.png)       | "I wanna be a master of ..." with the preview hero and the template cards.                                                                                                                                             |

## Minimum window (960x640, Medium layout)

| Screen       | English                                               | Chinese                                                     |
| ------------ | ----------------------------------------------------- | ----------------------------------------------------------- |
| Home         | [en-960-home](review/en-960-home.png)                 | [zh-CN-960-home](review/zh-CN-960-home.png)                 |
| Mastery      | [en-960-mastery](review/en-960-mastery.png)           | [zh-CN-960-mastery](review/zh-CN-960-mastery.png)           |
| Achievements | [en-960-achievements](review/en-960-achievements.png) | [zh-CN-960-achievements](review/zh-CN-960-achievements.png) |
| Plan         | [en-960-plan](review/en-960-plan.png)                 | [zh-CN-960-plan](review/zh-CN-960-plan.png)                 |

At this size the HUD shows icon-only slots, the road and the outline scroll, and the badge cards sit two to a row with the art at half size.

## Extra: the other screens, practice badges, the promotion beat, grain 2

| Shows                                  | English                                                               | Chinese                                                                     |
| -------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Masteries                              | [en-14-masteries](review/extra/en-14-masteries.png)                   | [zh-CN-14-masteries](review/extra/zh-CN-14-masteries.png)                   |
| Log                                    | [en-15-log](review/extra/en-15-log.png)                               | [zh-CN-15-log](review/extra/zh-CN-15-log.png)                               |
| About                                  | [en-16-about](review/extra/en-16-about.png)                           | [zh-CN-16-about](review/extra/zh-CN-16-about.png)                           |
| Practice badges, ladder open           | [en-17-badges-ladder](review/extra/en-17-badges-ladder.png)           | [zh-CN-17-badges-ladder](review/extra/zh-CN-17-badges-ladder.png)           |
| Material promotion beat (a badge grew) | [en-18-material-promotion](review/extra/en-18-material-promotion.png) | [zh-CN-18-material-promotion](review/extra/zh-CN-18-material-promotion.png) |

The promotion beat is a dev-only trigger: `#/achievements?demo=1&celebrate=material:<badge>:<n>&results=never` (here Practice day to Starlight in English, Plan kept to the top material in Chinese). It is folded away in release builds.

Grain 2 (every art pixel is twice as large; at 1280x800 this is the Compact layout: icon rail, an Options button, one window at a time; note the rail shows five of the eight links without a visible scroll cue), English only: [home](review/extra/en-grain2-home.png), [mastery](review/extra/en-grain2-mastery.png), [achievements](review/extra/en-grain2-achievements.png).

## Try this

1. First run (empty save, no `?demo=1`): on Onboarding type a goal such as Guitar or pick the Artificial Intelligence template, then Start my mastery. The preview hero beside the name shows the Newcomer look.
2. Open Settings. In General the Skin picker shows Pixel Quest in use and three locked looks; try UI scale, Readable text (plain sans text instead of the pixel face; the settings hint explains it) and Reduce motion, then go back to Home.
3. Open the mastery and pick a sub-goal such as Math. Use Add sub-goal and Distribute evenly to divide it down until a leaf has a 90-minute target. Check the Graph and Mosaic tabs.
4. Select that leaf and press Start timer here. Let it run past one minute; try Pause and Resume.
5. Press Stop. In Settings set Results screen to Always, then time another minute to see the Results screen (otherwise a short toast appears).
6. On the mastery panel use Add benchmark, set a target date and hours at least 1 h above where you are, then check it on Benchmarks.
7. On Plan press Add a block and schedule a block for today (try the Repeat weekday chips); see it in Today's plan on Home and start its timer from there.
8. Add manual time for yesterday and check it on Log and Stats (Honest page explains what counts).
9. In Settings switch Language to Chinese; walk Home, Plan, Masteries and Achievements and look for clipped or untranslated text, then shrink the window to 960x640.
10. Open Achievements: the six Practice badges at the top (Show ladder lists the 11 materials), then the earned rungs, the progress bars and the rungs marked as in-game only (they never unlock from the app alone; Show all rungs lists every one).
11. Close and reopen the app with the same `IWBAM_USER_DATA`: the timer state, plan and settings should be restored.
