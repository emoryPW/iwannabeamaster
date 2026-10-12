# Log: the adventure journal (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/log` (menu label `Log`, zh `练习记录`), root `data-testid="page-log"`; the dialogs `manual-entry-dialog` and `baseline-dialog` are mounted by `features/log/host.tsx` (intents `manualEntry`, `baselineEntry`; also opened from the mastery node panel and the timer notices). Sources: `../maps/pages-b.md` section 6, spec D (menu icon `scroll-unfurled`), `../maps/data-visuals.md` 3.1 (copy impact of Level), BRIEF 6.1. Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 练习记录做成“冒险日志”：每一天一个窗口（标题栏：长日期和“当天 45 分钟”），里面每条记录一行：来源图标（计时器、手动、已有经验、导入）、时间、路径和备注、时长、计入规则的说明、“计入成就 / 仅计进度”标记（仍然链接到实话实说页）、编辑和删除（图标按钮加提示）。
- 日志是全应用最长的列表（演示世界 153 天，每页 200 条），所以每个窗口用 `content-visibility: auto` 省绘制，保留“显示更早的记录”按钮和已显示数量。
- 补记时间和已有经验两个对话框换成像素对话框；表单逻辑、时区处理、警告、错误提示（`entry-error`）都不变。
- 等级按“滚动小时”计算后，“已有经验只提高段位”这句话不再成立：本页两处文案改成“段位和等级”，对应测试同一次提交里改。
- 空状态是一本合上的日志。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Header window, then one **day window** per day (newest first), then the paging line and `log-more`. Same day-window component as Plan (`Panel` with title bar actions). |
| Row | One `li` per session, in a single line at Full (two at Medium): source icon, time, path and note, duration, reason, credit badge, edit, delete. |
| Badge | A real link (`<a href="#/honest">`) shaped like a chip: lime with a check pixel for `Counts for Steam`, silver with a dash pixel for `Progress only`; the link cue is a small arrow drawn by CSS (not in `textContent`) plus the focus ring. `data-badge` stays. |
| Row actions | Icon buttons 12 x 12 (pencil, trash) with `aria-label` (`row.editLabel`, `row.deleteLabel`, which carry the path) and a tooltip. Rows are dense and there are up to 200 per page; words stay in the label and the tooltip. |
| Reason text | The sentence from `reasonOf(row, RULES)` stays visible beside the badge (also the badge `title`), PQ Text silver, two lines at most. |
| Cost | `content-visibility: auto` with `contain-intrinsic-size` on day windows; no virtualisation, no canvas. |
| Honest words | Level counts rolled hours, so the two sentences that say prior experience "raises your rank, nothing else" change to "rank and level" (section 6). |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full (content 518 wide, page scrolls)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 42 | title bar `h2` "Log"; body: intro (`log:intro`) left, `Add time` (primary, `manual-entry-open`) and `Prior experience` (secondary, `baseline-open`) right |
| Day window | 0 | 46 | 518 | 25 + 24 per row | title bar: `h3` long date (PQ Text; the day total carries `.pq-figs`) and `log:day.total` (`45 min that day`, PQ Num) |
| Paging line | 0 | after the last day | 518 | 28 | `log-paging`: `Showing 200 of 544 sessions` and `Show older sessions` (`log-more`, secondary, 14 high) |
| Empty window | 109 | 46 | 300 | 100 | closed journal sprite, `log:empty.title`, `log:empty.body`, no button (the header buttons are the actions) |

Row (inner 504 x 22, 32 when the note wraps), left to right with 4 art px gaps: source icon 12 (a 1 art px dotted line runs through the icons of a day, the journal trail); time 28 (`14:20` in PQ Num, `--` for a baseline); path and note (flex, about 174: line 1 path with ` > ` separators and ` (deleted goal)` when the goal is gone, line 2 the note in silver, `Prior experience: ` prefix for a baseline); duration 46 (`45 min`); reason 130 (two lines); badge chip 62; edit 12; delete 12. Order and ids as today.

Demo example (5 Oct 2026): window `Monday, October 5, 2026 - 45 min that day` with `14:20 [stopwatch] AI > Math > Math: Review > Exercise 3, 45 min, Timed with the timer., [Counts for Steam]`; an older day with a manual entry `Entered more than 72 hours after it ended. [Progress only]`.

Dialogs (224 wide, body 210, scroll inside when taller): `manual-entry-dialog`: Goal (`entry-goal`), Date (`manual-entry-date`) and Started at (`manual-entry-time`) side by side, How long (`manual-entry-duration`, minimum 0), Note (`manual-entry-note`, max 500, new id), the neutral warning line (`manual-entry-warning`, cyan `!` sprite, ink on Navy text; never rose), the error (`entry-error`, `role=alert`, rose text and the `!` sprite), footer `Cancel` and primary `Save` (`manual-entry-save`, disabled until valid). `baseline-dialog`: the caption (`baseline-caption`, reading sans), Goal, How much (`baseline-duration`, unit defaults to hours), Note, `baseline-save`.

### 1.2 Medium (content 358 x 216)

Day windows 358 wide, rows in two lines: line 1 source icon, time, path, duration; line 2 reason (flex), badge, edit, delete. Header buttons wrap under the intro. The paging line stacks.

Medium regions:

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 50 |
| Day windows | 0 | 54 | 358 | 25 + 34 per row (rows have two lines) |
| Paging line | 0 | after the last day | 358 | 40 (count above the button) |
| Empty window | 29 | 54 | 300 | 100 |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | rows in three lines (note and reason on their own lines); the trail line hides. |
| Tight | the reason moves into the badge `title` and the `aria-label` only (the row keeps the badge); dialogs one field per row. |

## 2. Elements and data

Data as today: `useDerived('log', ({ state }) => logView(state, { limit }), { deps: [limit] })` (`LogView`: `days[]`, `totalRows`; row `{ id, nodeId, path, nodeDeleted, startedAt, durationSec, source, badge, note, flags }`), `useDoc()` for each session's stored `tzOffsetMin` (times are shown in the zone the session was logged in), `useReadonly()`, `useDispatch()` for `session.delete` (Undo kept), `reasonOf(row, RULES)`, `manualWarning`, `wallParts`, `wallToEpoch`. `PAGE_ROWS` 200 per step. No new pure function is required except the label helpers below.

| Element | Source | Notes |
|---|---|---|
| Day title | `formatDate(lang, day, 'long')`, `formatDuration(day.totalSec)` | the `h3` text is the date only; the total is a sibling `span` as today |
| Source icon | `row.source` | `Icon name="log.<timer\|manual\|baseline\|import>"`: `lorc/stopwatch`, `delapouite/scroll-quill`, `delapouite/backpack`, `lorc/scroll-unfurled`; `aria-hidden`, `title` from `log:source.*` |
| Time | `formatTime(startedAt, rowZone)` | 24 hour clock, `--` for baselines |
| Duration | `formatDuration`, element class `.pq-figs` (`shell.md` 0.2) | no `<span>` around digits |
| Reason | `reasonOf(row, RULES)` | plural keys with the hour counts |
| Badge | `row.badge` | `log-badge-<id>` with `data-badge`, `title` = reason, `aria-label` = `log:badge.link` |
| Paging | `totalRows`, shown count = sum of day rows | new `log:paging.showing`; announced politely (`live-polite`) after `log-more` |
| Edit and delete | `source === 'baseline' ? BaselineDialog : ManualDialog` | unchanged flow |

## 3. States

| State | Look |
|---|---|
| Empty | `log-empty` window with a closed journal sprite; the header actions stay |
| Normal, baseline row, import row, deleted goal | as in 1.1; the baseline row has the backpack icon, `--` as time, `Prior experience` note prefix, a silver `Progress only` badge |
| Long note | clamped to 2 lines with the full text in `title`; the edit dialog shows it all |
| Zone differs from the host | time shows in the stored zone (for example `00:30` for a +08:00 session); the edit dialog reads in that zone |
| More than 200 rows | the paging line appears; `log-more` adds 200 and keeps focus on itself; the count updates and is announced |
| Read-only save | header buttons and row buttons disabled; `log:readonly` line under the header |
| Dialog warnings | `manual-entry-warning` when the entry ended outside the manual credit window; `entry-error` for `OVERLAP`, `FUTURE`, `TOO_SHORT`, `TOO_LONG` in the player's language |
| Chinese | `练习记录` heading; badge `计入成就` or `仅计进度`; path separators stay ` > `; times 24 hour |
| Archived goal | the row looks like any other (the view does not flag archived nodes); edit and delete work as today |
| Loading, error | route boundary only |

## 4. Interactions

Focus order: `Add time`, `Prior experience`, then per row: the badge link, `Edit`, `Delete` (as today), then `Show older sessions`. Deleting removes the row, shows the Undo toast and moves focus to the next row's badge, or to `Add time` when the list is empty. The badge link goes to `#/honest`. Dialogs: Escape closes (never while composing); Enter in a field saves only when valid and not composing; the combobox opens downward; date and time stay native inputs. New Enter and Escape behaviour: none. No shortcuts. Space toggles the timer from the page body (unchanged guard). Known limit kept: 3 tab stops per row, up to 600 on a long page; the paging line is reachable with `End` because `main` scrolls.

## 5. Test ids

Kept: `page-log`, `manual-entry-open`, `baseline-open`, `log-empty`, `log-day-<YYYY-MM-DD>`, `log-row-<id>`, `log-badge-<id>` (`data-badge`, `href="#/honest"`), `log-edit-<id>`, `log-delete-<id>`, `log-more`, `manual-entry-dialog`, `manual-entry-save`, `manual-entry-date`, `manual-entry-time`, `manual-entry-duration`, `manual-entry-warning`, `baseline-dialog`, `baseline-save`, `baseline-caption`, `baseline-duration`, `entry-goal`, `entry-error`. New: `manual-entry-note`, `log-paging`, `log-trail` (the decorative line, `aria-hidden`). The row text must still contain the time and the reason text (`LOG cleanup a`); the badge `aria-label` must not contain `..`. `e2e/hours100.spec.ts` (`manual-entry-open`, `manual-entry-dialog`, `manual-entry-save`) is unaffected. `LOG-04 a` changes (copy below).

## 6. Copy

Existing keys stay except the two below. New keys in `log` (add `log` to `BAN_NAMESPACES`). Plurals: English `_one` and `_other`, zh only `_other`.

| Key | EN | ZH |
|---|---|---|
| `baseline.caption` (changed) | Hours you already have. They raise your rank and level, nothing else. | 你已有的练习小时数。只会提高段位和等级，不影响别的。 |
| `reason.baseline` (changed) | Prior experience raises your rank and level only. | 已有经验只会提高段位和等级。 |
| `paging.showing_one` | Showing {{shown}} of {{count}} session | (zh has no `_one`) |
| `paging.showing_other` | Showing {{shown}} of {{count}} sessions | 显示 {{shown}} / {{count}} 条记录 |
| `source.timer` | Timer | 计时器 |
| `source.manual` | Added by hand | 手动补记 |
| `source.baseline` | Prior experience | 已有经验 |
| `source.import` | Imported | 导入 |
| `readonly` | This save is read-only, so the log cannot change. | 这份存档是只读的，所以不能修改记录。 |

The two changed sentences depend on the open decision "level counts rolled hours" (`../maps/data-visuals.md` 3.1). The same wording change touches `onboarding.json` (the prior experience hint), `docs/dev/copy-deck.md:28`, the four zh counterparts and `docs/release/zh-CN-review.csv` (rerun `npm run export:copy`). `LOG-04 a` must change from "raise your rank, nothing else" to the new sentence in the same commit.

## 7. Motion and Reduce Motion

None. Rows, trail and badges are static. The Undo toast uses two `steps()` frames (Toast rules). Opening a dialog has no animation (or two frames, off under Reduce Motion).

## 8. Skin components

`Panel` (header and day windows), `Icon` (source icons, edit, delete), `Tooltip`, `Button`, `Field`, `DurationField`, `ComboBox`, `Dialog`, `EmptyState`. No dedicated part; the journal trail and chip shapes are skin CSS. A later skin restyles the day window and chips (Card Album: ledger pages; Guild Forge: tickets) through `Panel` and tokens; ids, words, the `Counts for Steam` link and the reason sentences stay.

## 9. Open questions

1. Icon-only row buttons (this spec) versus text buttons; text costs about 40 art px per row and forces two lines at Full.
2. `content-visibility: auto` is not covered by jsdom; confirm there is no snapshot of off-screen rows.
3. The exact wording of the two rank-and-level sentences is a decision for the lead and the zh reviewer.
