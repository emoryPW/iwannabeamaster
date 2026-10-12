# UI redesign brief (v2 proposals)

Shared input for every designer and mockup agent. The final proposal for the user is
`PROPOSALS.zh-CN.md` (Simplified Chinese); this brief, the specs and the mockups are in English.

## 1. The request (the user's words)

> "Re-evaluate the design of the UI for this game, it's quite boring as it looks more like a tool software but not
> a game. Better use more of pictures and symbols, together with more straightforward visualization features to make
> people see their progress and feel how strong they have achieved in their way to become a master in something.
> Provide more options for this, like 5 or 6 improvement methods, and make samples for them."

So every direction must answer four questions:

1. **Game, not tool.** Would a Steam player see a screenshot and think "game"?
2. **Pictures and symbols.** Images, emblems, icons and scenes carry the meaning; text is secondary.
3. **Straightforward progress.** In two seconds a player can tell where they are, how far they came, what is next.
4. **Feel strong.** The player feels the weight of what they have built (hours, ranks, streaks, trophies).

## 2. The product

"I Wanna Be A Master" is a Steam game (Electron desktop app, Windows and macOS, window 1280x800, minimum 960x640,
English and Simplified Chinese) about the 10,000-hour idea. The player creates **masteries** ("I wanna be a master of
Guitar"); each mastery is a **goal tree** (root = 10,000 h, sub-goals to any depth, each with an hour target). Time
comes from a **timer** (stopwatch or countdown, always in the header) or manual entries. Around that:

- **12 ranks** per mastery by hours (table below), each with a procedural sigil today.
- **Streak** ("chain") of practice days, protected by up to 3 earned **Rest Tokens**; a daily target ring (default
  30 min).
- **Plan blocks**: minute-level plans ("08:00 Math Basics, 30 min"); Today's plan strip on Home.
- **Benchmarks**: the player's own hour checkpoints on any node, optional target date.
- **111 achievements** (93 on Steam): ladders for hours on one mastery (HOURS_1..10000), total hours (TOTAL_HOURS),
  streak days (STREAK_1..10000), practice days, plus specials; medals in 4 metal tiers.
- **Stats**: today/week/month/all-time, 371-day heatmap, 28-day bars, "Road to 10,000" with what-if paces.
- **Mosaic**: 100x100 cells, one per hour of a mastery, coloured by top-level branch.
- **Results** after a session: "+45 min", where the time went, ring, chain +1, then queued celebrations (toast,
  banner, ceremony, grand ceremony at Master).
- **Honest page**: the 10,000-hour figure is an average from Ericsson et al. 1993, not a promise.

Navigation today: sidebar Home, Plan, Masteries, Achievements, Stats, Benchmarks, Log, Settings; a mastery page has
tabs Outline | Graph | Mosaic plus a node side panel. The redesign changes presentation, navigation and visuals; it
keeps every function.

## 3. The current design and what is wrong with it

Screenshots (1280x800, demo world): `docs/design/v1-paper-ink/screenshots/en-01-home.png` ... `en-13-onboarding.png`
(zh-CN versions next to them). Store capsules: `docs/design/v1-paper-ink/store-art/main.png`. Design notes:
`docs/design/v1-paper-ink/README.md`.

"Paper and ink": beige paper, ink text, vermilion buttons, jade 6 px progress bars, Inter, lucide line icons, a
sidebar and form controls in the header. Problems seen in the shots: it reads like a SaaS dashboard or a to-do app;
the bonsai (the one picture) is 60 px tall; ranks are a word in grey text; 10,000 hours is a 2.7 % sliver of a thin
bar; achievements are a list of identical clock circles; stats are number tiles and a text list of what-ifs; nothing
shows how far the player has come or how strong they are.

## 4. Fixed data

### Ranks (hours are rolled hours of one mastery; thresholds are fixed, names may be re-skinned visually)

| # | From | English | 中文 |
| -- | -----: | --- | --- |
| 0 | 0 h | Newcomer | 初出茅庐 |
| 1 | 10 h | Explorer | 初窥门径 |
| 2 | 50 h | Learner | 渐入佳境 |
| 3 | 100 h | Apprentice | 小有所成 |
| 4 | 250 h | Practitioner | 登堂入室 |
| 5 | 500 h | Journeyman | 驾轻就熟 |
| 6 | 1,000 h | Adept | 得心应手 |
| 7 | 2,500 h | Specialist | 融会贯通 |
| 8 | 5,000 h | Expert | 炉火纯青 |
| 9 | 7,500 h | Virtuoso | 登峰造极 |
| 10 | 9,000 h | Luminary | 出神入化 |
| 11 | 10,000 h | Master | 大师 |

### Achievement names (real ones, use them)

- One mastery: 1 h The First Hour, 10 h Warming Up, 50 h Getting Serious, 100 h The First Percent, 200 h Rain or
  Shine, 300 h Three Hundred Strong, 500 h Half a Thousand, 1,000 h Four Digits, 2,500 h Quarter-Master, 5,000 h
  Halfway Up the Mountain, 7,500 h The Last Stretch, 10,000 h I Wanna Be A Master.
- Total hours (water names): A Drop in the Ocean, Drop by Drop, Little by Little, A Small Stream, Steady Flow, Rising
  Water, A Strong Current, Deep Water, Open Water, All Rivers, One Sea, Riding the Tide, The Whole Ocean.
- Streak: 1 First Spark, 2 Back to Back, 3 Three in a Row, 5 High Five, 7 One Full Week, 10 Double Digits, 30 Thirty
  Days Strong, 50 Halfway to a Hundred, 60 It's Becoming a Habit, 90 A Full Season, 100 Hundred-Day Flame, 365 Once
  Around the Sun, 1000 Thousand-Day Flame (dense ladder: every day 1-10, then 15-100 step 5, ...).
- Practice days: 30 A Month of Practice, 100 A Hundred Practice Days, 365 A Year of Practice.
- Days, plan and specials (22): Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the
  Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive, Every Hour Accounted For,
  Milestone Maker, Rest Is Part of the Plan, the 3 practice-day rungs, and 5 hidden ones shown as "???".

## 5. The demo world (every mockup uses exactly these numbers)

Today is Monday 5 October 2026, 14:20. Values marked * are mockup values chosen to add up (the demo generator may
differ); everything else is what the app shows today.

- **Artificial Intelligence**: 273.0 h, rank 4 Practitioner (since 250 h), next Journeyman at 500 h (227 h to go),
  2.7 % of 10,000 h. Branches (target 1,000 h each): Math 51.8 h, Programming 41.8 h, Machine learning 58.6* h, Deep
  learning 47.3* h, Data 39.9* h, Research 33.6* h. Math children (200 h each): Basics 19.4, Drills 9.0, Projects 10.1,
  Review 13.3. Allocation 6,000 h planned, 4,000 h unplanned. At this mastery's own 30-day pace (about 24 min a day): Journeyman in
  about 18 months (around 19 Apr 2028). What-ifs to Master: 1 h a day 26.6 years, 2 h 13.3, 3 h 8.9, 4 h 6.7, 6 h 4.4.
- **Guitar**: 206.8 h, rank 3 Apprentice, next Practitioner at 250 h (43.2 h to go). Branches: Technique 40.6,
  Theory 35.2*, Repertoire 40.9, Ear training 30.4*, Improvisation 33.1*, Performance 26.6*.
- **Japanese**: 12.5 h, rank 1 Explorer, archived.
- **All time** 492 h 17 min; this month 2 h 50 min; this week 45 min; today 45 min of a 30 min target (met).
  Daily average 34 min (7 days), 53 min (30 days). Best day: 3 h 05 min*.
- **Streak** 7 days (best 24), Rest Tokens 1 of 3.
- **Today's plan** (1 of 3 done): 08:00 AI > Math > Math: Basics > Exercise 4, 30 min, done; 14:00 AI > Math > Math:
  Review > Exercise 3, 30 min, in progress (15 of 30 min); 20:00 Guitar > Technique > Technique: Drills > Exercise 1,
  30 min, planned.
- **Benchmarks**: "Next checkpoint" AI > Programming 41.8 of 51.8 h by 4 Nov 2026 (about 20 min a day); "Stretch
  goal" Guitar > Repertoire 40.9 of 60.9 h by 3 Jan 2027; "Earlier target" Guitar > Technique 40.6 of 45.6 h, past
  its date (show it neutrally: "Past target date. Pick a new one whenever you like.").
- **Achievements** 34 of 111 earned. One-mastery ladder 5 of 12 (1, 10, 50, 100, 200 h); next Three Hundred Strong,
  234 of 300 credited hours. Total ladder 6 of 12 (up to Rising Water, 300 h); next A Strong Current (500 h). Streak
  rungs up to 20 days earned (best 24). Recently earned: One Full Week, Rain or Shine.
- **Honest numbers**: credited hours (timer and fresh manual time) drive Steam achievements; rolled hours (including
  prior experience) drive ranks. 273 h rolled, 234 h credited on AI.

Optional honest derived numbers a direction may use (all exact arithmetic on the data above, nothing invented):
mastery level = floor(sqrt(hours)) so 10,000 h is level 100 (AI 273 h = level 16, level 17 at 289 h; Guitar 206.8 h =
level 14, level 15 at 225 h); 273 h = 11.4 days of nonstop practice = 6.8 forty-hour work weeks; 492 h total = 20.5
days nonstop; 10,000 h as 100 x 100 cells (AI has filled 273 of them).

## 6. Hard constraints (a direction that breaks one is rejected)

1. **Tone.** Celebrate at the end, never interrupt practice. Never guilt: no "streak lost", "don't break", "hurry",
   "last chance", "falling behind", "you failed", "grind", "missed", "overdue"; zh 断签, 最后机会, 限时, 落后, 失败了,
   内卷, 错过, 逾期. No leaderboards or comparison with other people, no loot boxes, no paid boosts, no energy timers.
2. **Honest numbers.** Every level, score, altitude or star count is a stated function of real hours or days. No
   currency that changes progress. A cosmetic reward may be earned only by practice.
3. **Accessibility** (WCAG 2.2 AA). Text contrast 4.5:1 (3:1 for large text and UI parts), never colour alone (add
   shape, icon or text), full keyboard, Reduce Motion gives a static version, UI scale 80-200 %, table alternative for
   every chart or picture that carries data, at most 3 flashes a second.
4. **Two languages.** Every layout must hold Simplified Chinese and English that is 30 % longer.
5. **No artist.** Art is made by code (SVG, Canvas, CSS) or comes from open licences: game-icons.net (CC BY 3.0,
   needs a credit line; 4,180 icons on this machine, see 7) and Google Fonts (OFL). No AI-generated raster art, no
   paid assets, no photos.
6. **Light at idle.** Near-zero CPU when nothing happens: no endless heavy animation; ambient motion is slow, small
   and paused when the window is hidden.
7. **Everything still works.** The timer is reachable from every screen in one click; all 8 sections stay reachable;
   the goal tree stays editable; data entry screens (Settings, Log, Plan editor) may stay plain but share the skin.

## 7. Resources for mockups

- **Icons**: `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/<author>/<name>.svg` (512x512 viewBox,
  white fill, CC BY 3.0, licence in `/tmp/iwbam-assets/game-icons/icons/license.txt`). Find names with
  `ls /tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/*/ | grep -i <word>`. Inline the `<path>` into the HTML
  with `fill="currentColor"` and list every icon (author/name) in the direction's `notes.md`. Shortcut:
  `node docs/design/v2-proposals/tools/icons.mjs --find <word>` searches names, and
  `node docs/design/v2-proposals/tools/icons.mjs lorc/laurel-crown delapouite/jewel-crown ...` prints a hidden SVG
  sprite to paste after `<body>`; draw with `<svg viewBox="0 0 512 512"><use href="#gi-laurel-crown"/></svg>`.
- **Fonts**: any Google Fonts family (OFL) through `https://fonts.googleapis.com/css2?...`; CJK families such as Noto
  Sans SC, Noto Serif SC, Ma Shan Zheng, ZCOOL XiaoWei, Long Cang are allowed.
- **Render**: `node docs/design/v2-proposals/tools/render.mjs <a.html> [b.html ...]` writes `<a>.png` next to each file
  at 1280x800 and prints page errors. It waits for fonts and for `window.__ready === true` when a script sets it.

## 8. Mockup rules (for the coders)

- Folder `docs/design/v2-proposals/<letter>-<id>/` with `home.html`, `mastery.html` (the AI mastery),
  `achievements.html`, their PNGs and `notes.md` (what the screens show, credits, deviations from the spec).
- Each HTML is self-contained: inline CSS and SVG, optional inline script (no external JS), Google Fonts links only, no
  external images. A shared style block is copied into each file.
- The 1280x800 viewport is the app window: the composition must look complete and polished in that frame (no scroll
  needed to understand it). No browser chrome, no OS title bar.
- Show the real shell: navigation to all 8 sections, a one-click "Start practice" timer control, the streak, a tiny
  Steam status dot. Use the demo world numbers exactly and the real names above.
- Every animation must look right in any frame (nothing hidden at t = 0) and stop under
  `@media (prefers-reduced-motion: reduce)`.
- It must look like a finished game screen, not a wireframe: real depth, light, texture and illustration.
