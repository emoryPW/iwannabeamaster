# Results: after a session (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/results` (not in the menu; `CelebrationHost` navigates here), root `data-testid="results-screen"` (both the filled and the empty state). The celebrations that play with it are in `celebrations.md`. Binding inputs: `../DESIGN-SYSTEM.md`, `../SKINS.md`; data rules `../maps/pages-a.md` section 7 and `../maps/data-visuals.md` 3.1, 3.2 and 3.9; TOOLKIT item 12 (session deltas).

## 中文摘要

- 结果页回答三件事：这次加了多少（“+45 分钟”大数字加原有句子）、等级条走了多少（经验条按“小时”逐格点亮，+0.75 格）、时间花在了哪里。
- 新增“推进了多少”窗口：等级、段位、大师三把尺子的前后百分比和精确增量（例如 +2.3、+0.3、+0.01），显示的数字相减一定对得上，绝不出现奖励货币。
- 保留原有全部功能：路径逐行进度条、今日圆环（带奖励圈）、连续练习和休息券、段位提升、计划行、值得一提的列表、回到首页。
- 经验条动画：每格 90 毫秒，最长 1.5 秒，带轻微“滴”声；安静模式无声，减少动效直接显示最终状态。
- 升级只在结果页上庆祝（升级横幅），练习途中不会打断。

## 0. Decisions

| Question | Decision |
|---|---|
| Frame | One page of seven small windows in two columns, `main` scrolls if the moments list is long. The essential facts (line, level, deltas, where it went, day, chain) are above the fold at Full. |
| Level | `Level N` window on the mastery root. Level and XP use **rolled seconds**, so a progress-only session still moves the bar (rolled hours drive rank and level, credited hours drive Steam; the chip says which one this session was). |
| Level bar | The XP bar of the HUD (pip 4 x 6, pitch 5, `pipLayout(level, maxPips)` from `shell.md` 2: `2L + 1` pips while they fit, else one pip is `k` hours). Here `maxPips = floor(204 / 5) = 40` at Full, so levels up to 19 show one pip per hour and level 20 and above group two or more hours per pip. Gained pips are outlined in cyan until the animation ends, then drawn like any lit pip. When pips are grouped the caption reuses `hud:hero.pip` (`1 pip = 2 h`, DESIGN-SYSTEM 5.8). |
| Deltas | The "How far it moved" window shows the same hours on three scales (TOOLKIT 1 and 12). Each row prints the after value and a delta computed from the **displayed** values, so the arithmetic on screen always adds up; if that difference is 0 but the true change is above 0 it prints `+less than 0.1` (`0.01` for the Master row). |
| Level-up | A level crossed in this change is shown **here** as a banner row inside the Level window (and as a T2 or T3 beat by `celebrations.md`). No celebration plays during practice. |
| Currency | None. XP is a unit (1 XP = 1 minute), never a balance. |
| Focus on arrival | On mount the `h2` takes focus (`tabIndex=-1`), because the page appears after Stop without a click. |
| Numbers | `results-line` keeps its pinned sentence (`Nice. 47 min closer to ten thousand hours.`) and the big `+45 min` stamp beside it is a decorative copy in PQ Display (`aria-hidden`). Figures are made larger **by CSS only**: elements that are mostly figures (the caption, the delta chips, the path change text, the day sentence; the stamp is PQ Display, where the class would be a no-op) carry the class `.pq-figs` of `shell.md` 0.2 (digits and numeric punctuation from the digits-only family `PQ Num`, everything else in PQ Text, one text node, no `<span>` around digits, so `getByText('1 h to 1 h 47 min')` style queries still match). Percent prints with a space (`51.6 %`, `formatPercentSpaced`); hours with one fixed decimal (`formatHoursFixed`). |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 art px at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping the row heights HUD 36 and bar 44 and the gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** (m = 2, or UI scale 150 to 200 %) and **Tight** (under 300 art px) reflow as in 1.3; `main` is the only page scroller. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: a titled body is the outer size minus 14 wide and 25 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, PQ Display 20, reading sans 10 (zh 12).

### 1.1 Full (1280 x 800, content 518 x 296)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 54 | `h2` in the title bar; `results-line` (PQ Head, 1 line); the credit chip and sentence; the `+45 min` stamp right aligned |
| Level window | 0 | 58 | 258 | 68 | portrait 36 x 36, title and `Lv 16`, rank name, XP pips, caption, level-up banner row when it applies |
| How far it moved | 262 | 58 | 256 | 68 | three rows of 14: label, 10-block bar (S, 99 wide), after value, delta chip |
| Where it went | 0 | 130 | 258 | 82 | one row per path node (22 high), 3 rows visible, the rest scrolls inside (`role=region`, `tabIndex=0`) |
| Today window | 262 | 130 | 127 | 82 | dotted day ring 40 x 40, ring sentence, `Daily target reached.` |
| Chain window | 393 | 130 | 125 | 82 | flame 24 x 24, chain sentence, Rest Token tents, `results-rank` line |
| Plan and moments | 0 | 216 | 518 | 40 | `results-plan` line, then `Worth noting` and the moments as inline chips (wraps; grows downward) |
| Back button | 0 | 260 | 100 | 14 | primary `Back to Home` |
| spare | | 274 | | 22 | |

Level window body (244 x 43): portrait left (36 x 36). Right column (204 wide), top to bottom: row 1 (8) mastery title and rank name in cyan, with `Lv 16` in PQ Display (20 high, yellow) aligned to the right edge and spanning rows 1 and 2; the XP pips bar (8); the caption (two lines of 10): `17 h of 33 h into this level. 16 h to level 17.` and `1,022 of 1,980 XP` (the second line right aligned when both fit one line). That is 42 of 43. When a level was crossed the caption becomes one cyan banner line `You reached level 17.` with a `New level` chip.

### 1.2 Medium (960 x 640, content 358 x 216)

One column, in this order: header (358 x 56, stamp wraps under the line), Level (358 x 68), How far it moved (358 x 68), Where it went (358 x 82), Today and Chain side by side (177 x 82 each), Plan and moments, button. About 430 art px in total, so `main` scrolls twice. The 33-pip bar (165 wide) fits the 344 body.

Medium regions:

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 56 |
| Level window | 0 | 60 | 358 | 68 |
| How far it moved | 0 | 132 | 358 | 68 |
| Where it went | 0 | 204 | 358 | 82 |
| Today window | 0 | 290 | 177 | 82 |
| Chain window | 181 | 290 | 177 | 82 |
| Plan and moments | 0 | 376 | 358 | 40 and growing |
| Back button | 0 | 420 | 100 | 14 |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact | single column, portrait hides, deltas use S bars, Today and Chain stack. |
| Tight | single column, the stamp hides (the line says the same), bars use 6-block rows, Level caption shows only `to go`. |

## 2. Elements and data

Data source for everything: `resultsView(session.summary)` (existing, `core/views/benchmarks.ts`) and `session.beats`. New pure functions (proposed owner `src/core/views/quest.ts` and `src/core/progress/levels.ts`, data wave): `levelProgress(sec)` (`LevelProgress` in `SKINS.md` 3.2), `resultsZoom(view)`, `deltaPoints(before, after, decimals)`, `dayRingDots(sec, targetSec)`.

| Element | Data | Notes |
|---|---|---|
| `h2` | `results:title` | title bar of the header window |
| `results-line` | `results:line` with `formatDuration(view.addedSec)` | pinned text; PQ Head |
| Stamp | `+` and the same duration | PQ Display on a chip, `aria-hidden` |
| Credit chip | `view.counted` | lime chip `results:counted` (ink text); else silver chip `results:chip.progress` plus the sentence `results:progressOnly` |
| Level window | `levelProgress(root.beforeSec)` and `levelProgress(root.afterSec)` where `root = view.path.at(-1)` (the last path entry is the mastery root) | `leveledUp = after.level > before.level` |
| XP bar | `ProgressBar variant="pips"` with `segments = pipLayout(after.level, 40).pips`, `value = after.intoSec`, `max = after.spanSec`, label `results:level.bar`; lit whole pips `after.litPips`, partial `after.partial` | exact: `progress-fill` width is `after.fraction`; the same element carries `--from` for the animation |
| Caption | `after.intoSec`, `after.spanSec`, `after.remainingSec`, `xpInto`, `xpSpan` | hours truncated beside a level, `to go` rounded up; XP is whole minutes (`1,022 of 1,980`) |
| Deltas | `resultsZoom(view)`: rows `level`, `rank` (absent at Master, `view.rank.after === 11`), `master`; each `{ beforePct, afterPct, decimals }` | percent from exact seconds; decimals 1, 1 and 2 |
| Delta chip | `deltaPoints(beforePct, afterPct, decimals)` returns `{ before, after, delta, tiny }` with `delta = round(after) - round(before)` | demo (45 min on AI): level 49.3 to 51.6, `+2.3`; rank 8.9 to 9.2, `+0.3`; Master 2.72 to 2.73, `+0.01` |
| Path rows | `view.path` leaf to root, each a `ProgressBar` (`value=afterSec`, `max=targetSec`, label `results:path.bar`) | text `results:path.change` (`1 h to 1 h 47 min`); the root bar is a 4 art px sliver of its own 10,000 h target |
| Day | `view.day`, `view.planLine`, `useToday()` | three variants unchanged (`ring`, `ringOther`, `ringNeutral`); `DayRing` label = that string (the only `img` with it) |
| Day dots | `dayRingDots(afterSec, targetSec)`: lit = `min(30, floor(30 * after / target))`, bonus = `min(15, floor(30 * max(0, after / target - 1)))` | 1 dot = target / 30; 45 of 30 min = 30 dots and 15 bonus dots; the number in the sentence never caps |
| Chain | `view.chain`, `view.rank` | `results:chain.gained` or `same`; tokens `results:chain.tokens` with the tent sprites (`RestTokens`); `results-rank` only when `view.rank.up` |
| Plan line | `view.planLine` | `PlanLine` unchanged (`results-plan`) |
| Moments | `session.beats`, `beatText(beat, t, lang, today).title` | one `li[data-testid=results-moment]` per beat; a `digest` beat also lists the names of its `keys` in a nested list without the test id |
| Back | `navigate('home')` | |

## 3. States

| State | What changes |
|---|---|
| Empty (no session, for example after a reload) | one window 300 x 96 centred: unlit campfire sprite 32, `results:empty.title`, `results:empty.body`, `Back to Home`; root keeps `results-screen`. Focus goes to the button. |
| First session (Lv 0) | the bar has one pip (`2 * 0 + 1`), 25 % lit after 15 min; the caption reads `45 min to level 1`. |
| Normal | as in 1.1. |
| Progress only (`counted=false`) | silver chip and sentence; level and rank still move, the Master row too. |
| Level up (`leveledUp`) | banner row and `New level` chip, window frame ring in `--gold`, attribute `data-levelup="true"` on `results-level`; more than one level: `results:level.reachedMany`. |
| Rank up | `results-rank` line, the rank row of "How far it moved" restarts near 0 %. |
| Master | no rank row; Level row keeps counting; the header window title bar uses the gold ramp. |
| Other day entry (manual time for another date) | day heading `results:day.headingOther`; plan line `results:plan.other`. |
| No plan for the day | `results:day.headingNeutral` and `ringNeutral`; no `results-plan`. |
| Path deeper than 3 rows (up to depth 8) | the window scrolls inside; the region is focusable and labelled `results:path.heading`. |
| Many moments | the strip grows; `main` scrolls. |
| Long titles, zh | titles truncate with `...` and a `title` attribute; zh uses 12 px glyphs with 20 px lines in paragraphs. |
| Archived mastery (archived after the session) | no special look; titles are plain text in the session summary |
| Loading, error | none specific (the page reads a module-level session); route boundary otherwise. |

## 4. Interactions

Focus order: `h2` (on mount, programmatic only), the path region (when it scrolls), `Back to Home`. Nothing else is interactive. Space still toggles the timer from the page body (the page is not a text field). `Back to Home` is also reachable with the menu. No new shortcuts. The page is left by the menu, by the button, or by starting a timer.

## 5. Test ids

Kept: `results-screen`, `results-line`, `results-path-<nodeId>` (one `progressbar` per row, `aria-valuenow` in seconds), `results-chain`, `results-rank`, `results-plan`, `results-moments`, `results-moment`; the `img` named by `results:day.ring`. New: `results-level` (with `data-levelup`), `results-level-bar`, `results-delta` (the stamp), `results-zoom`, `results-zoom-level`, `results-zoom-rank`, `results-zoom-master`, `results-back`. RES-01 to RES-04 stay valid: the new bars sit outside the path rows, the new strings are additions. The XP bar is a `progressbar` named `results:level.bar`, so a test that counts all progressbars on the page must scope to a row.

## 6. Copy

All keys are new in namespace `results` (ban and strict lists apply: no `missed`, `overdue`, `hurry`, `behind`). Existing keys are untouched. Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `level.heading` | Level | 等级 |
| `level.bar` | {{title}}, level {{level}}: {{done}} of {{total}} | {{title}}，{{level}} 级：{{done}} / {{total}} |
| `level.into` | {{done}} of {{total}} into this level | 本级已完成 {{done}} / {{total}} |
| `level.toGo` | {{left}} to level {{next}} | 距离 {{next}} 级还差 {{left}} |
| `level.xp` | {{done}} of {{total}} {{unit}} | {{done}} / {{total}} {{unit}} |
| `level.gained` | +{{count}} {{unit}} | +{{count}} {{unit}} |
| `level.reached` | You reached level {{level}}. | 你升到了 {{level}} 级。 |
| `level.reachedMany` | You moved from level {{from}} to level {{to}}. | 你从 {{from}} 级升到了 {{to}} 级。 |
| `level.new` | New level | 新等级 |
| `zoom.heading` | How far it moved | 这次推进了多少 |
| `zoom.level` | Level | 等级 |
| `zoom.rank` | Rank | 段位 |
| `zoom.master` | Master | 大师 |
| `zoom.bar` | {{scale}}: {{after}} | {{scale}}：{{after}} |
| `zoom.delta` | +{{delta}} | +{{delta}} |
| `zoom.deltaTiny` | +less than {{min}} | +不到 {{min}} |
| `zoom.deltaHint` | Change in percentage points | 百分点的变化 |
| `chip.progress` | Progress only | 仅计进度 |

`{{unit}}` is `common:xp.unit` (`XP` / `点经验`). Shared keys defined in `shell.md` 6 and reused here, not redefined: `common:level.short` (`Lv {{level}}`), `common:level.long` (`Level 16` / `等级 16`), `common:xp.unit`, `common:xp.hint` (`1 XP is 1 minute of practice.`, shown as the `title` of the XP caption) and `hud:hero.pip` (`1 pip = {{count}} {{unit}}`). "Level" is 等级 (new glossary word, needs a `docs/dev/copy-deck.md` entry). Keep real rank names visible. Hours printed next to a level are truncated (`formatHoursFloor`), never rounded up.

## 7. Motion and Reduce Motion

| Moment | Normal | Reduce Motion | Quiet |
|---|---|---|---|
| XP fill | on mount the bar draws the **before** state, waits 250 ms, then fills the gained pips one by one, 90 ms each (`steps(N)` on the `progress-fill` width via `@keyframes` from `--from`; the inline `style.width` is already the final percent, so tests and screenshots see the end state). Total at most 1.5 s: step = `min(90, 1500 / N)` ms. | final state at once (the blanket `0.01ms` rule; no JS timers) | same animation, no sound |
| Tick sound | one soft tick per pip through a new cue `tick` (needs a recipe in `sfx.ts` and a name in `aud.test.ts`), at most 12 ticks, only while the fill runs and `prefs.sound` is on | none | none |
| Level-up banner | appears after the fill in two `steps()` frames (120 ms) | present from the start | present from the start |
| Zoom bars, path bars, day ring | drawn once, no animation | same | same |

JS timers use the CelebrationHost rule for Reduce Motion (an explicit `off` beats the OS setting, R14). The fill is not a flash: one small area changing at 11 Hz is far below the large-area limit, and nothing on the page changes the whole window luminance. Idle cost after the fill: none.

## 8. Skin components

`Panel` (seven windows, heading levels `h2` and `h3` through the `level` prop of `shell.md` A6), `MasteryPortrait` (`token`), `DayRing`, `StreakEmblem` (`hud`), `RestTokens` (`hud`), `Icon`, `ProgressBar` (variants `pips` and `blocks`, both keep `progress-fill`), `Tooltip`. A later skin supplies its own portrait, ring, flame and tents and its own bar look; the bar keeps `progress-fill`, the ring keeps `role=img`, and the page keeps every id above. Text never sits on a picture; chips carry it.

## 9. Open questions

1. A new cue `tick` (and a CueName) is the only way to get the "chiptune tick"; confirm it is worth the `sfx.ts` and `aud.test.ts` edits.
2. "Level" on rolled hours changes six "raises your rank, nothing else" strings (listed in `log.md`); this page assumes the recommended "rank and level" wording.
3. `PanelProps.level` is requested by `shell.md` A6 (`2 | 3 | 4 | 'none'`); this spec assumes it is accepted.
4. Whether `resultsMode = events` should show this screen for a level-up with no other beat: this spec says yes, which means `decideResults` must see the planned level beat (`celebrations.md` section 6).
