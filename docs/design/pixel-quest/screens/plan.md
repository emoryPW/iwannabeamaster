# Plan: the quest board (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/plan`, root `data-testid="page-plan"`; dialogs `plan-editor` and `plan-delete-dialog` are mounted by `features/plan/host.tsx` (intent `planEditor`) and by the page. Sources: spec D section 9 (Quest log) and the Home sample for the row look, `../maps/pages-b.md` section 4, `../maps/pages-a.md` 2 (Home `TodayPlan` duplicate), BRIEF 6.1. Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 计划页做成“任务板”：顶部一个页头窗口（标题、说明、“添加计划块”），一个“任务板”窗口（本周 7 个日期小牌，每个牌上用不同形状的小点表示当天各计划块的状态，上一周 / 今天 / 下一周在标题栏），下面是每一天一个窗口，窗口里是任务行。
- 任务行两行：状态图标加文字、时间、路径、计划时长；10 格进度条、已记录时长、开始计时 / 标为已完成 / 移到今天 / 编辑 / 删除。“未完成”照旧是中性词；没有“错过”“逾期”。
- 编辑器是像素对话框：目标、日期、开始时间、计划时长、备注、重叠提醒，以及“重复”（7 个星期开关、周数、会生成多少个计划块、超过 100 个的错误）。
- 保留全部 22 天的 `plan-day-<日期>` 窗口、两个分组的顺序（今天及以后在前，更早在后）、系列删除对话框和所有按钮 id。
- 与首页的“任务日志”共用同一种任务行外观；两处的文案 key 暂时分开。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Header window, **Quest board** window (week pins), then the two groups of day windows exactly as today (`Today and ahead` first, `Earlier` after, DOM order asserted by `PLN-UI-08 d`), 22 windows by default (7 before the shifted today, today, 14 ahead), empty days included (`plan-day-<YYYY-MM-DD>` and `plan-add-<day>` must exist for each). |
| Quest board | A week at a glance, not a second source of truth. The 7 days of the week that contains `today + weeks * 7` are drawn as pins; each pin shows weekday, day number and one small shape per block. A pin is a button that scrolls its day window into view and focuses the window heading. |
| Shapes | Block state is a shape plus text, never colour alone: done = filled square with a check pixel, in progress = square half filled by a dither, planned = hollow square, not done = dashed square. The same four shapes, 12 x 12, stand in front of the status word in every row. |
| Words | Window names are RPG titles ("Quest board"); functional labels keep the glossary words the tests pin (`Plan`, `Plan block`, `Today's plan`, `Move to today`, status words). Status words stay `Done`, `In progress`, `Planned`, `Not done`. |
| Meter | The 10-block row meter (15 of 30 min = 5 blocks). `ProgressBar` keeps `role=progressbar`, one per block, and `progress-fill`; `height` is ignored by the pixel skin (blocks are 8 high), `color` still picks lime (met) or yellow (not met). |
| Row duplication | Home's `TodayPlan` re-implements this row with other keys. The pixel skin gives both the same look through one `QuestRow` page component (props `row`, `variant: 'page' \| 'compact'`); merging the copy keys is the Home spec's decision. The ids are identical on both pages (they never mount together). |
| Read-only | Mutating controls are disabled as today and the board window shows `plan:readonly` (new) so the reason is visible. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3; `main` is the only page scroller. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high, untitled = minus 14 each. Title bar buttons have a 9 art px visual height inside a 12 x 12 hit area (WCAG 2.5.8). Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full (content 518 wide, page scrolls)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 42 | title bar `h2` "Plan"; body: intro (`plan:intro`, PQ Text, 1 line) left, primary `Add a block` (`plan-add`, 14 high) right |
| Quest board window | 0 | 46 | 518 | 60 | title bar: `Quest board`, `plan-week-summary`, and the week buttons (`plan-prev`, `plan-today`, `plan-next`, in a `nav` labelled `plan:nav.label`); body 504 x 35: seven pins 68 x 34 with 3 gaps (7 x 68 + 6 x 3 = 494) |
| Group label `Today and ahead` | 0 | 110 | 518 | 10 | `h3` as a slim title strip, `section` `plan-group-plan-ahead` |
| Day windows (15) | 0 | 124 | 518 | 33 empty, 59 with one block, +36 per extra block (+10 per note) | one per day, `Nothing planned.` when empty; today's window with the three demo blocks is 131 high |
| Group label `Earlier` | 0 | after ahead | 518 | 10 | `section` `plan-group-plan-earlier`, 7 day windows |

Pin (68 x 34): weekday in PQ Text (`Mon`), day number in PQ Num, a row of 3 x 3 shapes at pitch 5 (up to 8, then `+N`). Today's pin has a yellow frame and the pointing hand above it; `aria-current="date"`. Day window title bar: `h4` date (`Mon, Oct 5`, the heading `plan-day-h-<day>`), a lime `Today` chip on today, right side `plan-day-totals-<day>` (`45 min logged of 1 h 30 min planned`) and a tiny `+` button (`plan-add-<day>`).

Quest row (inner 504 x 34, +10 with a note), two lines:

| Line | Items, left to right |
|---|---|
| 1 (12 high) | state shape 12, status word (`plan-status-<id>`, 40 wide), time (`plan-time-<id>`, `08:00` in PQ Num, 28), path (1 line, `›` separators, truncated with the full path in `title`), planned time (`30 min`, 46), overlap badge (`plan-overlap-<id>`: two-squares icon and `Overlaps another block`) |
| 2 (12 high) | 10-block meter (99 wide), `plan-logged-<id>` (`15 min of 30 min`, 90), then buttons right aligned: `Start timer` (`plan-start-<id>`, today only, play icon), `Mark done` or `Mark not done` (`plan-done-<id>`, `aria-pressed`), `Move to today` (`plan-move-<id>`, only for `Not done`), `Edit` (`plan-edit-<id>`), `Delete` (`plan-delete-<id>`), all 12 high secondary or ghost buttons with their words (about 215 wide in total) |
| 3 (optional, 10) | the note in reading sans, silver; and the archived reason `This goal is archived. Restore it to start a timer.` (linked with `aria-describedby` to the disabled start button) |

Demo example (today, Mon 5 Oct 2026): `08:00 Done AI > Math > Math: Basics > Exercise 4 30 min` with a full meter; `14:00 In progress AI > Math > Math: Review > Exercise 3 30 min`, meter 5 of 10 blocks, `15 min of 30 min`; `20:00 Planned Guitar > Technique > Technique: Drills > Exercise 1 30 min`, empty meter. The window title shows `45 min logged of 1 h 30 min planned`. Mon 2 Oct has one `Not done` block with `Move to today`.

Editor dialog (`plan-editor`, 224 wide, body 210; body scrolls inside when taller): fields in this order: Goal combobox (`plan-node`), Date (`plan-date`) and Start time (`plan-start-time`) side by side (native inputs, 100 wide each), Planned time (`plan-planned`, duration field with its echo line), Note (`plan-note`), overlap status (`plan-overlap-warning`, `role=status`), and for a new block the Repeat fieldset (`plan-repeat`): seven weekday toggle chips (`plan-weekday-1` to `7`, 12 high, 20 to 26 wide, pressed = yellow fill, ink text and a 3 x 3 tick pixel at the left), `plan-weeks`, `plan-repeat-count` (`12 blocks`, `aria-live=polite`), `plan-repeat-error` (`role=alert`, rose text with the `!` sprite). Footer: `Cancel` and primary `Save` (`plan-editor-save`).

### 1.2 Medium (content 358 x 216)

One column. Header 358 x 50 (intro wraps to two lines, button below it right aligned). Board: pins 46 x 34 (`Mon`, number, shapes), 7 x 46 + 6 x 3 = 340 of the 344 body; the week buttons move under the title bar into a 12 high row. Day windows 358 wide: row line 2 wraps (meter and logged on the left, the five buttons on a third line); the path wraps to two lines. The dialog is 224 wide and fits the 304 available height.

Medium regions:

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 50 |
| Quest board window | 0 | 54 | 358 | 75 (title bar, a 12 high row for the week buttons, pins 46 x 34) |
| Group label | 0 | 133 | 358 | 10 |
| Day windows | 0 | 147 | 358 | 33 empty, 69 with one block (three line rows of 44), +46 per extra block |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | pins show only the weekday initial and the shapes (`aria-label` keeps the date); rows have three lines; buttons show icon plus word in two columns. |
| Tight | pins become a two row grid (4 + 3); day windows collapse empty days to the title bar only (the body line moves into `aria-label`); dialog fields are one per row. |

## 2. Elements and data

Data stays as today: `useDerived('planPage', ..., { live: true, deps: [weeks] })` with `planView(state, ctx, { from: addDays(today, -7 + weeks * 7), live })` plus the per-day `logged` supply (`blockDaySupply`), `useDoc()` for series counts, `useDispatch()` for `plan.update`, `plan.delete`, `plan.deleteBatch` (undo kept), `timer.start`, `useReadonly()`. Editor logic (`parseHhmm`, `dateOk`, `expandRepeat`, `findOverlaps`, repeat limits 1 to 26 weeks and 100 blocks, `PLAN_MAX_MIN` 720, `PLAN_NOTE_MAX` 200) is unchanged.

| Element | Data source | Notes |
|---|---|---|
| Pins | **`weekPins(plan, anchorDay): WeekPin[]`** (pure, `features/plan/week.ts`): for Monday to Sunday of the week of `anchorDay = addDays(today, weeks * 7)` returns `{ day, weekday, dom, shapes: { id, status }[], isToday }`; `shapes` come from `plan.days[].rows[].status` | the week is always inside the 22 day window (`anchor - 6` to `anchor + 6`) |
| Week summary | `done = count(status === 'done')`, `total = rows` over the 7 pins | `plan:board.summary` |
| Week buttons | `weeks` state | `plan-prev`, `plan-today` (disabled at `weeks === 0`), `plan-next` |
| Day window | `PlanView.days[i]`, `loggedSec` | totals shown only with at least one block; `tooOld` (before yesterday) disables the add button |
| Row | `PlanRowView` (`id`, `path`, `startMin`, `plannedMin`, `fraction`, `met`, `checked`, `status`, `overlaps`, `nodeArchived`, `batchId`, `note`) | status word from `plan:status.*`; shape from `status`; series mark (repeat icon, `plan:block.series`) when `batchId` |
| Meter | `ProgressBar(value=fraction, max=1, color=met ? --jade : --gold, label=block.progress)` | recomputed every second while a timer runs; no transition |
| Start | `timer.start { nodeId, mode: 'stopwatch' }` with `noUndo` | disabled when read-only or the node is archived |
| Delete series | `plan.deleteBatch { batchId, fromDay }` with `toast.deletedMany` | dialog `plan-delete-dialog`, buttons `plan-delete-only`, `plan-delete-following` (danger), `Keep it` |

## 3. States

| State | Look |
|---|---|
| Empty day | title bar only plus one line `Nothing planned.`; add button enabled unless too old |
| Today | lime `Today` chip, yellow frame on the pin, hand sprite |
| Done / In progress / Planned / Not done | shape, word and meter as in 1.1; `Not done` shows `Move to today` and nothing harsher |
| Overlap | badge in line 1; in the editor a status line, saving stays allowed |
| Archived goal | start disabled, reason text under the row, `aria-describedby` |
| Series block | repeat icon before the path; deleting opens the series dialog |
| Read-only save | all mutating buttons disabled; `plan:readonly` line in the board window |
| Day limit (24) or total limit | the action fails with the existing toast (`PLAN_LIMIT`), nothing else changes |
| No blocks anywhere | pins show no shapes; the board body shows `plan:board.empty` under them |
| Long path | one line with `...`, two lines at Medium; full path in `title` and in the button `aria-label`s |
| Timer running on a block's node | meter, `plan-logged` and the status update each second; nothing is announced |
| Chinese | 12 px glyph labels, `计划 {{planned}}，已记录 {{logged}}` order, weekday chips `周一` |
| Loading, error | route `Suspense` and `ErrorBoundary` only |

## 4. Interactions

Focus order: `Add a block`, week buttons (`plan-prev`, `plan-today`, `plan-next`), the pin toolbar (`role=toolbar`, one tab stop, Left and Right move between pins, Home and End jump, Enter or Space activates), then for each day in DOM order the add button and the row buttons. A pin click scrolls its `plan-day-<day>` window to the top of `main` and focuses its `h4` (`tabIndex=-1`) so a screen reader announces the day. After `Delete` focus moves to the next row's first button, or to the day's add button; after `Move to today` to the heading of today's window; after the editor closes it returns to the opener (Dialog behaviour). Dialog: Escape closes (not while composing), Enter in the note and duration fields saves unless an IME is composing (`PLN-UI-07 a`), the combobox follows ARIA 1.2 and opens downward. Space toggles the timer from the page body unless a field or button has focus (unchanged guard); the toolbar adds no role to the Space guard list because pins are buttons.

## 5. Test ids

Kept, same meaning: `page-plan`, `plan-add`, `plan-prev`, `plan-today`, `plan-next`, `plan-group-plan-ahead`, `plan-group-plan-earlier`, `plan-day-<YYYY-MM-DD>`, `plan-day-totals-<day>`, `plan-add-<day>`, `plan-block-<id>` (`data-status`), `plan-time-<id>`, `plan-status-<id>`, `plan-overlap-<id>`, `plan-logged-<id>`, `plan-start-<id>`, `plan-done-<id>`, `plan-move-<id>`, `plan-edit-<id>`, `plan-delete-<id>`, `plan-delete-dialog`, `plan-delete-only`, `plan-delete-following`, `plan-editor`, `plan-editor-save`, `plan-node`, `plan-date`, `plan-start-time`, `plan-planned`, `plan-note`, `plan-overlap-warning`, `plan-repeat`, `plan-weekday-1..7`, `plan-weeks`, `plan-repeat-count`, `plan-repeat-error`. New: `plan-board`, `plan-week`, `plan-pin-<day>`, `plan-week-summary`, `plan-board-empty`. Hazards respected: no new id starts with `plan-block-` (Home counts it by regexp) or `plan-overlap-` (counted by `PLN-UI-03`). Required structure: one `progressbar` per block, `h4` per day, `nav` named `plan:nav.label`, `aria-pressed` on done and weekday chips, `role=progressbar` label `Progress of {{path}}`. All `PLN-UI-01` to `08` remain valid.

## 6. Copy

Existing keys are untouched. New keys in `plan` (the ban lists and the strict list apply: no `missed`, `overdue`, `hurry`, `behind`; zh glossary keeps 计划块). Plurals: English `_one` and `_other`, zh only `_other`.

| Key | EN | ZH |
|---|---|---|
| `board.title` | Quest board | 任务板 |
| `board.week` | Days of this week | 本周的每一天 |
| `board.summary_one` | {{done}} of {{count}} block done this week | (zh has no `_one`) |
| `board.summary_other` | {{done}} of {{count}} blocks done this week | 本周已完成 {{done}} / {{count}} 个计划块 |
| `board.pin_one` | {{date}}: {{count}} block, {{done}} done | (zh has no `_one`) |
| `board.pin_other` | {{date}}: {{count}} blocks, {{done}} done | {{date}}：{{count}} 个计划块，已完成 {{done}} 个 |
| `board.pinEmpty` | {{date}}: nothing planned | {{date}}：还没有安排 |
| `board.empty` | No blocks yet. Add one and it will show up on the board. | 还没有计划块。添加一个，它就会出现在这块板上。 |
| `block.series` | Part of a repeating series | 属于一个重复系列 |
| `readonly` | This save is read-only, so the plan cannot change. | 这份存档是只读的，所以不能修改计划。 |

## 7. Motion and Reduce Motion

| Moment | Normal | Reduce Motion |
|---|---|---|
| Mark done | the check pixel appears in two `steps()` frames (120 ms) | present at once |
| Meter while a timer runs | the fill width updates each second with no transition | same |
| Pin dots | update instantly | same |
| Dialog open | none, or two `steps()` frames (120 ms) | none |
| Scroll to a day | `scrollIntoView({ block: 'start' })` with instant behaviour (never smooth) | same |

Nothing animates at idle. The only timer is the existing 1 Hz live recomputation while a timer runs.

## 8. Skin components

`Panel` (header, board and day windows; `title`, `actions`, heading level prop), `Icon` (state shapes, play, check, pencil, trash, plus, chevrons, repeat), `ProgressBar` (`blocks`, keeps `progress-fill` and the inline percent), `Button` (primary, secondary, ghost, danger; `sm` 12 high), `Select`, `Field`, `DurationField`, `ComboBox`, `Dialog`. Page component `QuestRow` (shared with Home) and pure `weekPins`. A later skin restyles windows, shapes and pins (Summit: pitch cards; Card Album: a hand of three cards; Guild Forge: tickets, per TOOLKIT section 3) through `Panel` and tokens only; the ids, shapes-plus-words rule and DOM order stay.

## 9. Open questions

1. "Quest board" and "task" words: this spec keeps `Plan`, `Plan block` and `Today's plan` as functional labels and uses `Quest board` only as a window title (DESIGN-SYSTEM 5.16). If the lead wants "Quest" everywhere, the glossary, `copy-deck.md`, the zh forbidden list and tests such as `PLN-UI-07 b` change together.
2. A 9 art px title bar button with a `--target` hit area (12 x 12 art px at least) is a new component size (DESIGN-SYSTEM 5.2 lists 12 and 14).
3. Focus management after delete and move is an improvement, not required by a test; it can be dropped without changing any id.
4. Week pins assume the anchor week is Monday to Sunday (the existing Stats week also starts on Monday); locales that start the week on Sunday are not handled by `plan` today.
