# Masteries: the roster, live and archived (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/masteries`, root `data-testid="page-masteries"`. Binding inputs: `../DESIGN-SYSTEM.md` (5.1, 5.8, 5.9, 6.3), `../SKINS.md` (3.3), `../maps/pages-a.md` section 3 (ids, flows, tests MST-09), `../maps/data-visuals.md` 3.1 and 3.4. Frame, HUD, number helpers and example data: `shell.md` (read 0.1 to 0.4). The sample has no roster screen; the card look is the HUD hero window and the Home party rows grown into a card.

## 中文摘要

- **目标列表做成“角色名册”**：一个“目标”大窗口，里面是每个目标一张卡片（头像、名字、等级、段位和所在区域、10 格总进度条、“273.0 / 10,000 小时”、“距驾轻就熟还差 227 小时”），下面一排“归档”“删除”按钮；已归档的目标放进第二个“已归档”窗口，变暗、带“已归档”字样。
- 新建目标按钮在窗口顶部的工具行，是醒目的主按钮；窗口里还有一行“2 个进行中，1 个已归档”的小结。
- 删除仍然要输入目标名确认（原来的确认对话框，加上像素外观和红色垃圾桶图标），删除后 6 秒内可撤销；归档和取消归档不需要确认，卡片换窗口后焦点跟着卡片，并用语音提示一句。
- 所有 id、链接和测试断言保持：卡片仍是 `article`，标题仍是指向 `#/mastery/<id>` 的链接，“已归档”标题只在有归档目标时出现。
- 等级按累计小时（含已有经验）；数字保留一位小数。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | One window `Masteries` (title bar `h2`, a toolbar row with the summary and the primary `New mastery`, then the card grid) and, only when something is archived, a second window `Archived` (`h3`, the same card grid, dimmed). Cards use `h3` for the title (as today). |
| Card | A status card: portrait, name, `Lv`, rank and region, 10-block progress to 10,000 h, hours, hours to the next rank, `Archive` and `Delete`. It reuses the HUD vocabulary so the same fact reads the same everywhere. |
| New mastery | One element with `data-testid="mastery-new"`: the primary button in the toolbar (14 high). No second "empty slot" card, so Playwright's strict locator stays unique. |
| Level | `Lv` from rolled seconds, as everywhere (`shell.md` 0, open question 1). |
| Archive | No confirmation (as today, no undo toast); the card moves between windows, an announcement tells the reader, focus follows the card. |
| Delete | Existing typed-title `ConfirmDialog` with the undo toast; copy unchanged. |
| Identity | The mastery colour shows as a 8 x 8 `BranchMark` (shape plus colour, never colour alone) before the name; no colour means no mark. |

## 1. Layout

**Units and boxes.** As `shell.md` 0.1: art px (1 art px = 2 CSS px at m = 1), usable content box after the gutter **518 x 296** (Full) and **358 x 216** (Medium); a titled window body is the outer size minus 14 wide and 25 high; line heights PQ Text 8, figures 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full (content 518 x 296, demo: AI and Guitar live, Japanese archived)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Masteries window | 0 | 0 | 518 | 119 (25 + 14 + 4 + 76 for one row, then +80 per row) | title bar `h2` `Masteries`; body 504: toolbar (14), gap 4, grid |
| Toolbar | | | 504 | 14 | left: summary `2 active, 1 archived` (`masteries-summary`, PQ Text silver, numbers figs); right: primary `New mastery` (`mastery-new`, md, plus sprite) |
| Card grid | | | 504 | 76 per row | two columns of 250, gap 4 (CSS grid, `repeat(auto-fill, minmax(240, 1fr))`) |
| Archived window | 0 | 123 | 518 | 101 (25 + 76) | title bar `h3` `Archived`; same grid |

Both windows fit the first screen (224 of 296); with up to 20 masteries (`LIMITS.full`) the page scrolls.

**Card (250 x 76, an `article`).** Frame 3, padding 4, content 62 high:

| Part | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Portrait | 0 | 0 | 36 | 36 | `MasteryPortrait size='hud'` (32 x 32 sprite in a 2 art px frame), outfit by rank group |
| Line 1 | 40 | 0 | 196 | 16 | `BranchMark` 8 x 8, the title as a link (`h3 > a`, PQ Head, white, ellipsis, full text in `title`), `Lv 16` (figs, yellow) at the right edge |
| Line 2 | 40 | 18 | 196 | 8 | rank name (cyan) and region name (silver), for example `Practitioner  Hilltop Town`; archived: a silver `Archived` chip at the right |
| Line 3 | 40 | 28 | 196 | 10 | the 10-block bar (S, 99 wide, `progressbar` named `Progress of AI`) and `273.0 h of 10,000 h` (figs) |
| Line 4 | 40 | 40 | 196 | 8 | `227 h to Journeyman` (silver; `Top rank reached` at Master) |
| Actions | 40 | 50 | 196 | 12 | `Archive` (or `Unarchive`) and `Delete` (danger), small 12 high buttons with their words, left aligned, gap 4 |

The portrait column ends at y 36; the actions row (y 50 to 62) is the last row of the content box.

### 1.2 Medium (content 358 x 216)

One column: Masteries window 358 wide (card 344 x 76, lines 2 to 4 wider, the bar in line 3 is M, 139 wide), then the Archived window. Toolbar: the summary shortens to `2 active` when it would wrap.

### 1.3 Reflow

| Tier | Change |
|---|---|
| Wide (content 678) | the grid stays two columns of 330 (three would need 728); the card's line 3 uses the L bar (159 wide) |
| Compact | one column; portrait 28 (24 sprite); lines 2 and 4 merge into one (`Practitioner, 227 h to go`); actions icon plus word stay |
| Tight | portrait hides; the bar is 6 blocks; actions become two 12 x 12 icon buttons with `aria-label`s and tooltips |

## 2. Elements and data

Data unchanged: `useDerived('masteryCards', ({ state, ctx }) => roots(state).flatMap(masteryCard))` (roots include archived ones, split by `archived`); dispatches `node.archive { id, archived }` with `noUndo`, `node.delete { mode: 'cascade', confirmTitle }` with `undoMessage` `masteries:delete.done`; `emitIntent('newMastery')`. New pure helper (renderer-pure, `src/core/views/quest.ts` next to the other quest views): `cardQuest(card: MasteryCardView): { level: LevelProgress; region: Region; outfit: OutfitView }` from `levelProgress(card.rolledSec)`, `REGIONS[card.rank.index]` and `outfitTier(card.rank.index)`.

| Element | Data | Notes |
|---|---|---|
| `h2`, summary | `masteries:title`; counts of live and archived cards | `masteries:summary` or `summaryOnly`; hidden at zero masteries |
| `New mastery` | `masteries:new` | primary, `emitIntent('newMastery')`, enabled even at the mastery limit (the data layer answers with the `MASTERY_LIMIT` toast, as today) |
| Card root | `article[aria-label=title]` | `mastery-card-<id>`; dimmed (`opacity` is not used: a dither over the portrait and silver text) when archived |
| Title link | `a[href="#/mastery/<id>"]` | `mastery-open-<id>`; the whole card is not a link, so the buttons stay separate targets |
| Portrait, `Lv`, region | `cardQuest` | portrait is decorative (`aria-hidden`) because the title and `Lv` are text |
| Bar and hours | `rolledSec`, `targetSec`; `ProgressBar variant="blocks" segments=10`, `formatHoursFixed` | label `masteries:card.progress` (`Progress of {{title}}`); text `masteries:card.hours` with the fixed-decimal hours and the target `10,000` (`273.0 h of 10,000 h`) |
| To next rank | `card.rank.remainingSec`, `card.rank.nextName` | `formatHoursCeil`, key `hud:others.toRank` (`227 h to Journeyman`); at Master `home:home.masteries.top` |
| Archive and Delete | `card.archived` | texts `masteries:card.archive` or `unarchive`, `delete` |
| Delete dialog | `ConfirmDialog` with `confirmWord = title` | `confirm-dialog`, `confirm-input` (autofocus), `confirm-ok` (danger, disabled until the typed word matches after NFKC and lower-casing), `confirm-cancel`; title `Delete {{title}}?`, message in reading sans, a rose trash sprite in the title bar; on success the undo toast `Deleted {{title}}.` with `toast-undo` |

## 3. States

| State | Look |
|---|---|
| Normal | as 1.1 |
| First run | the page cannot be reached before the first mastery exists (Home redirects an empty profile to onboarding); after onboarding it shows one card with `Lv 0`, `0.0 h of 10,000 h` and `Newcomer`, and no Archived window |
| Empty (no masteries) | the toolbar keeps `New mastery`; the grid area shows `EmptyState` (`masteries-empty`): a dashed window with an unlit tent sprite 32, `Nothing here yet.` and `Pick something you want to be good at.`; no Archived window |
| Only archived | the live grid shows the empty state, the Archived window below |
| Archived card | silver text, dither over the portrait, `Archived` chip, the bar stays, button reads `Unarchive` |
| Master rank | line 4 `Top rank reached`; the portrait uses the gold outfit |
| Mastery limit | creating fails with the existing error toast; nothing else changes |
| Long title, zh | the title ellipsizes in one line with `title`; zh names, region and rank names are 2 to 5 characters; hours lines keep their numbers |
| Many (20) | the grid grows, `main` scrolls |
| Deleting | dialog; after success focus goes to the next card's title link, or to `New mastery` when none is left |
| Archiving | the card moves to the other window; focus goes to the same card's toggle button at its new place; `useAnnounce` says `Archived {{title}}.` or `Restored {{title}}.` |
| Loading, error | route `Suspense` and `ErrorBoundary` only |

## 4. Interactions

Focus order: `New mastery`; then for each card in DOM order the title link, `Archive` or `Unarchive`, `Delete` (cards are not a composite widget, so there are no arrow keys; with 20 masteries that is 60 stops, as today). The Archived window follows the live window. Enter on the title link opens `#/mastery/<id>`. In the delete dialog: Tab cycles close, input, `Cancel`, `Delete mastery`; Enter in the input confirms when it matches and no IME is composing; Esc cancels. Space keeps toggling the timer from the page body. No new shortcuts.

## 5. Test ids

Kept: `page-masteries`, `mastery-new`, `masteries-empty`, `mastery-card-<id>` (an `article`), `mastery-open-<id>` (the link), `mastery-archive-<id>`, `mastery-delete-<id>`, `confirm-dialog`, `confirm-input`, `confirm-ok`, `confirm-cancel`, `toast-undo`, `progress-fill`. Pinned structure (MST-09): `mastery-card-<ai>` has the text `AI`; `mastery-open-<piano>` has `href="#/mastery/<id>"`; `mastery-new` fires the `newMastery` intent once; exactly one `heading` named `Archived` while something is archived and none otherwise; the toggle text becomes `Unarchive` and back; `confirm-ok` is disabled until `Piano` is typed; the undo restores both; `Nothing here yet.` in the empty state; axe clean (the pixel dialog is the one that must pass: `aria-modal`, labelled, focus trapped). New: `masteries-summary`, `masteries-live`, `masteries-archived` (the two windows), `mastery-level-<id>`, `mastery-region-<id>`. `mastery-card-<id>` also exists on Home as a button; the two routes never mount together.

## 6. Copy

New keys in `masteries` (no `missed`, `overdue`, `hurry`, `behind`; zh glossary 目标, 归档, 段位). Plurals: English `_one` and `_other`, zh `_other` only.

| Key | EN | ZH |
|---|---|---|
| `summary` | {{live}} active, {{archived}} archived | {{live}} 个进行中，{{archived}} 个已归档 |
| `summaryOnly_one` | {{count}} mastery | (zh has no `_one`) |
| `summaryOnly_other` | {{count}} masteries | {{count}} 个目标 |
| `list.live` | Your masteries | 你的目标 |
| `list.archived` | Archived masteries | 已归档的目标 |
| `announce.archived` | Archived {{title}}. | 已归档“{{title}}”。 |
| `announce.unarchived` | Restored {{title}}. | 已取消归档“{{title}}”。 |

Reused unchanged: `masteries:title|new|archivedTitle|empty.*|card.*|delete.*`, `hud:others.toRank`, `home:home.masteries.top`, `common:level.short`, `common:action.cancel`, `common:dialog.typeToConfirm`. `masteries:card.hours` keeps its wording (`{{done}} of {{target}} h`); the first number now comes from `formatHoursFixed`.

## 7. Motion and Reduce Motion

No animation on this page. A card changing window is instant (no slide). Dialog opening follows the shell rule (two `steps()` frames, none under Reduce Motion). Nothing runs at idle.

## 8. Skin components

`Panel` (two windows, `level` 2 and 3), `MasteryPortrait` (`hud`), `BranchMark` (`chip`), `Icon` (plus, archive box, trash), `ProgressBar` (`blocks`), `Button`, `ConfirmDialog` (skin layer), `EmptyState` (skin layer). A later skin redraws portraits, marks and windows (Card Album: hero cards in a binder; Guild Forge: iron plates; Summit: pennant flags) through the same props and keeps the ids, the link and the two windows.

## 9. Open questions

1. **Summary line and the toolbar** are additions (the page had none); drop the summary if a plainer header is wanted, the button stays.
2. **Region next to the rank** adds a RPG noun to a management page; it is the same fact as the HUD, so it stays unless the product owner prefers rank only.
3. **Focus after archive** and the announcement are improvements, not required by a test.
4. **Reordering masteries** (the data has sort keys) is not offered today and is not added here.
5. **Level on rolled hours** (see `shell.md` open question 1) also changes what a card says for a mastery that is mostly prior experience (Lv 16 with 0 credited hours).
