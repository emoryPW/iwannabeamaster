# Benchmarks: signposts (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/benchmarks`, root `data-testid="page-benchmarks"`; the editor dialog `benchmark-editor` is mounted by `features/benchmarks/host.tsx` (intent `benchmarkEditor`) and is also opened from the mastery node panel. Sources: spec D section 2 ("Benchmarks = signposts") and section 10 (the flag chip on a node row), `../maps/pages-b.md` section 5, BRIEF 6.1. Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 里程碑页做成“路标”：每个里程碑是一个窗口，左边是路标精灵（已达成插了旗、即将到达是指向前方的牌子、已过目标日期是虚线牌子），标题栏里是名称和状态标签，窗口里是路径、进度条（10 格）、小时数、目标日期和每天需要的时间、是否计入 Steam 及原因、编辑和删除。
- 状态用图案加文字表达，不只靠颜色；“已过目标日期”保持中性措辞，不出现“逾期”“错过”。
- 1280 宽时两列排列（共 6 个也只需 3 行），960 宽时单列。
- 编辑器是像素对话框：目标、名称、达到时长（带 100 / 200 / 300 小时快捷键）、目标日期、Steam 提示。
- 演示数据里有一个叫“Missed deadline”的里程碑，含禁用词，需要改成“Earlier target”（zh：更早的目标）。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Header window (title, intro, `Add a benchmark`), then one **signpost window** per benchmark in a two column grid (one column below 400 art px). Order is the view's order: unreached first (by target date, then threshold), then reached, newest first. |
| Status | Three states, each a sprite **and** a word: Reached (flag planted on the post, lime chip), Upcoming (plank pointing ahead, cyan chip), Past target date (dashed plank, silver chip). The internal status key `overdue` never reaches the screen. |
| Progress | The row meter is 10 blocks from 0 to the threshold (`ProgressBar` keeps `role=progressbar`, `progress-fill`, label `row.progress`); the hours line prints `41.8 h of 51.8 h` (one fixed decimal, `formatHoursFixed`). |
| Steam line | `Counts for Steam: yes` or `no` is a chip (lime with a check pixel, or silver with a dash pixel), followed by the reason sentence in reading sans. `data-counts` stays on the element. |
| Read-only | The page does not read `useReadonly()` today (a write fails with the `READONLY` toast). This spec recommends disabling add, edit and delete and showing `benchmarks:readonly`, like Plan and Log; no test depends on it. |
| Sprites | One semantic icon per state (`benchmark.reached`, `benchmark.upcoming`, `benchmark.past`): the raster of `lorc/wooden-sign` plus hand-placed pixels (an 8 x 8 flag, a dotted outline), 32 x 32 art px. Other skins map the same names to their own icons. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full (content 518 wide, page scrolls)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 42 | title bar `h2` "Benchmarks"; body: intro (`benchmarks:intro`) left, primary `Add a benchmark` (`benchmark-add`) right |
| Signpost windows | 0 and 261 | 46 | 257 each | about 160 | two columns, gap 4, rows of two (the demo has six: three grid rows, about 500 art px) |
| Empty window | 109 | 46 | 300 | 100 | when there are no rows |

Signpost window (257 x about 160; body 243 wide). Title bar (11): `h3` label (PQ Text white, one line, truncated, `title` carries the full label, up to 80 characters), status chip right (`benchmark-status`, 8 high, ink text on lime, cyan or silver). Body, top to bottom:

| Part | y | h | Content |
|---|--:|--:|---|
| Post and facts | 0 | 32 | sprite 32 x 32 at x 0; right column (203 wide): path (PQ Text silver, `A > B` with ASCII `>`, 2 lines max), hours line (`41.8 h of 51.8 h`) |
| Meter | 36 | 8 | 10 blocks, S size (99 wide), label `row.progress`, percent text right |
| Dates | 48 | 10 or 20 | reached: `Reached on Nov 4, 2026.`; else the `benchmark-target` paragraph: `Target date: Nov 4, 2026.` plus ` About 20 min a day gets you there.` (pace only for unreached rows with a date); past target date: `Past target date (Sep 21, 2026). Pick a new one whenever you like.` |
| Steam | 62 | 8 + up to 30 | `benchmark-steam` row: chip, then the reason (reading sans, 82 to 87 characters in English, up to 3 lines at 243 wide) |
| Rung | | 10 or 20 | `benchmark-rung`: `It also unlocks the achievement The First Percent.` (only on a mastery root at an HOURS rung) |
| Buttons | | 12 | `Edit` (secondary sm) and `Delete` (ghost sm), left aligned, words visible |

Demo example (world of 5 Oct 2026): `Next checkpoint`, AI > Programming, `41.8 h of 51.8 h`, 8 of 10 blocks, `Target date: Nov 4, 2026. About 20 min a day gets you there.`, `Counts for Steam: yes`; `Stretch goal`, Guitar > Repertoire, `40.9 h of 60.9 h`, `Jan 3, 2027`, `About 14 min a day`; `Earlier target` (renamed, see section 6), Guitar > Technique, `40.6 h of 45.6 h`, `Past target date (Sep 21, 2026). Pick a new one whenever you like.`; `Open ended`, Guitar > Theory, no date line; `Beaten early` and `First milestone`, Reached.

Editor dialog (`benchmark-editor`, 224 wide, body 210, scrolls inside when taller): Goal combobox (`benchmark-node`, new benchmarks only), Label (`benchmark-label`, max 80), `Reach at` duration field (`benchmark-threshold`, maximum = the node target) with its echo, the `Quick picks` group (`benchmark-chip-100`, `-200`, `-300`; 12 high toggle chips shown only when they fit the node target; pressed when the threshold equals that many hours: `aria-pressed`, yellow fill, tick pixel), Target date (`benchmark-date`, native, hint `benchmarks:editor.dateHint`), the Steam paragraph (reading sans). Footer `Cancel` and primary `Save` (`benchmark-editor-save`).

### 1.2 Medium (content 358 x 216)

One column of 358 wide windows (body 344; the reason sentence uses 2 lines). The editor dialog is unchanged (224 wide).

Medium regions:

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 50 |
| Signpost windows | 0 | 54 | 358 | about 150 each, gap 4 |
| Empty window | 29 | 54 | 300 | 100 |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | one column; the post sprite drops to 24; the status chip moves under the title. |
| Tight | one column; the sprite hides (the chip carries the state); buttons stack. |

## 2. Elements and data

All data from `benchmarksView(state, ctx)` (`BenchmarkRowView`: `id`, `nodeId`, `path[]`, `label`, `thresholdMin`, `targetDate`, `status`, `rolledSec`, `pct`, `paceMin`, `steamReason`, `reachedAt`), `useDoc()` for `isRoot`, `useCore()` for the zone of `reachedAt`, `hoursRungFor(thresholdMin, isRoot)` for the rung note. Rules unchanged: reached = `rolledSec >= thresholdMin * 60` (never rounded up); the Steam rule is "set at least 60 minutes above the credited hours at creation". No new pure function is required.

| Element | Source | Notes |
|---|---|---|
| Title and chip | `label`, `t('status.<key>')` | `benchmark-status` text is exactly `Reached`, `Upcoming` or `Past target date` (the sprite is a sibling, never inside the chip) |
| Post | `status` | `Icon name="benchmark.<reached\|upcoming\|past>"`, `aria-hidden` |
| Hours | `rolledSec`, `thresholdMin` | `formatHoursFixed` (`41.8 h of 51.8 h`, a whole number prints `41.0 h`), `row.hours` |
| Meter | `rolledSec` over `thresholdMin * 60` | exact fill, partial block honest |
| Dates and pace | `reachedAt`, `targetDate`, `paceMin`, `status` | `formatDate(lang, at, tz)`; `dayLabel` for target dates; pace only when `status !== 'reached'` and `paceMin` is set |
| Steam | `steamReason` | four sentences (`counts`, `notReached`, `progressOnly`, `tooClose`) and the chip text `steam.yes` or `steam.no` |
| Rung | `hoursRungFor` | TOTAL_HOURS rungs are never linked |
| Delete | `benchmark.delete` with `undoMessage` | Undo toast kept |

## 3. States

| State | Look |
|---|---|
| Reached | flag on the post, lime chip `Reached`, full meter, `Reached on {{date}}.` (zone of `reachedAt`), no pace |
| Upcoming with date | cyan chip, target and pace line |
| Upcoming without date | cyan chip, no date line |
| Past target date | silver chip, dashed plank, the neutral sentence; never rose or orange text |
| Steam yes / no | lime check chip or silver dash chip plus the reason; `data-counts` true or false |
| Rung | extra line on root rows at 1, 10, 50, ... hour rungs |
| Empty | `benchmarks-empty`: window 300 x 100, empty signpost sprite (the plank without text), `benchmarks:empty.title`, `empty.body`, action button `Add a benchmark` (no id on the button, as today) |
| 20 benchmarks on a node | the editor shows the limit error from `BENCHMARK_LIMIT` (`errors:...`); nothing else changes |
| Read-only (recommended) | buttons disabled and the `benchmarks:readonly` line under the header |
| Long label, zh | one line with `...` and a `title`; zh 12 px glyphs, reason sentences about 30 characters |
| Loading, error | none specific; route boundary |
| Archived goals | rows of archived nodes are not in the view (as today); the editor's goal list excludes them |

## 4. Interactions

Focus order: `Add a benchmark`; then for each window `Edit` and `Delete` (window order is DOM order). `Delete` removes the row and shows the Undo toast; focus moves to the next window's `Edit`, or to `Add a benchmark` when none is left. Editor: Escape closes (not while composing), Enter in the label field saves (not while composing, `BEN-UI-01 c`), the combobox and duration echo follow the shared primitives, chips set the threshold and update `aria-pressed`. No new global keys. The page has no selection model.

## 5. Test ids

Kept, same element meaning: `page-benchmarks`, `benchmark-add`, `benchmarks-empty`, `benchmark-row-<id>` (an `li`, with `data-status` `reached`, `upcoming` or `overdue`; the `h3` label and the `Delete` button stay inside it), `benchmark-status`, `benchmark-target` (target text and pace in one `p`), `benchmark-steam` (`data-counts`), `benchmark-rung`, `benchmark-editor`, `benchmark-editor-save`, `benchmark-node`, `benchmark-label`, `benchmark-threshold`, `benchmark-date`, `benchmark-chip-100`, `-200`, `-300`, `progress-fill`. New: `benchmark-list` (the `ul`, labelled `benchmarks:list`). All of `BEN-UI-01` to `03` remain valid, including the `role=alert` on an invalid threshold, the zone test (`Reached on` with a shifted day), and "row text does not match `/overdue/i`" (the status word is `Past target date`).

## 6. Copy

Existing keys stay unchanged (all 36). New keys in `benchmarks` (no ban list on this namespace today; add `benchmarks` to `BAN_NAMESPACES` in `tests/i18n/copyLint.ts`). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `list` | Your benchmarks | 你的里程碑 |
| `readonly` | This save is read-only, so benchmarks cannot change. | 这份存档是只读的，所以不能修改里程碑。 |

**Copy hazard.** The demo world titles one benchmark `Missed deadline` / `错过的期限` (`src/core/demo/titles.ts:51`), which contains a banned word and appears on `#/benchmarks?demo=1`. Rename to `Earlier target` / `更早的目标` (the mockups and BRIEF use the same wording); `demo.test.ts` only checks that every status exists, so the rename is safe. Also review the honest page sentence "covers one missed day" (`honest.md`).

## 7. Motion and Reduce Motion

None. Sprites and meters are drawn once; hover and press states are CSS state changes with no transition; the Undo toast follows `Toast` rules. Reduce Motion needs no alternative.

## 8. Skin components

`Panel` (header and one window per row, `level` prop of `shell.md` A6 for `h2` and `h3`), `Icon` (`benchmark.*`, `ui.close`, chevrons), `ProgressBar` (`blocks`), `Button`, `Field`, `DurationField`, `ComboBox`, `Dialog`, `EmptyState` (skin layer); figures use the CSS class `.pq-figs` of `shell.md` 0.2. No dedicated part: the post is an icon name the skin resolves. A later skin gives the same three names its own pictures (Summit: pennant flags, Card Album: a stamped card corner, Guild Forge: a struck plate) and keeps the chip words, ids and the neutral wording.

## 9. Open questions

1. Disable add, edit and delete in a read-only save (recommended) or keep today's toast-only behaviour.
2. Two columns at Full make the longest page about 500 art px; one column would be about 800. Confirm the two column grid (it keeps row order left to right).
3. The three post sprites need a look at 32 art px before use (DESIGN-SYSTEM 6.2); the wooden-sign raster is already in the region icon plan.
