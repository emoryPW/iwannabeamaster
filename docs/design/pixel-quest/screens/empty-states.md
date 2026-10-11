# Empty states and first run (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. This file fixes the look of `ui/EmptyState` and lists every empty, first-run and "nothing yet" state of the app with its picture, words and ids. Sources: `ui/EmptyState.tsx`, `docs/dev/copy-deck.md` (Empty states), `../maps/pages-a.md` and `pages-b.md`, `../DESIGN-SYSTEM.md` 4.4 and 5.9, BRIEF 6.1 (no guilt, celebrate at the end, nothing that nags). Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 空状态统一成一个窗口：32 艺术像素的小图（地图、帐篷、路牌、没点着的篝火、合上的日志、空宝箱……）、一句标题、一两句说明、可选的一个按钮。没有表示“你做得不够”的表情，也没有倒计时；说明永远指向“下一步很小”。
- 窗口外观沿用原来的“虚线框”含义：用沙漏色深底加一圈 1 艺术像素的银色点线，和“未获得”的剪影格是同一种语言。
- 本文件列出全部 20 多个空状态（目标列表、练习记录、里程碑、成就、统计、计划、结果、首页、目标页、备份、下拉框无结果等）：触发条件、图、中英文文字（全部沿用已有 key）、按钮、测试 id；少数新句子放在各自页面的规格里。
- 所有 `testId` 保持在同一个根元素上，文字一字不改（测试按文字和 id 查找）。

## 0. Decisions

| Question | Decision |
|---|---|
| Component | `EmptyState` keeps its props (`title`, `body?`, `action?`, `testId?`) and DOM (`div[data-testid]`, a title `p`, an optional body `p`, an optional action `div`). The skin layer draws it as a sunken window with a dotted inner line and, new, an optional `icon` prop (an `IconName`) drawn above the title. No page needs an edit to get the look, only to pick an icon. |
| Tone | An empty state says what is here, then one small next step: "Ten minutes is plenty to begin." Never "you have not", never a count of days missed, never a sad picture. Pictures are static, neutral objects (an unlit campfire is "ready", not "dead"). |
| Pictures | Icons from the game-icons library rasterised at 32 art px (DESIGN-SYSTEM 6.1), `aria-hidden`, drawn in the `ui` ramp (white to silver) with one accent pixel group. Every sprite needs a look at 32 art px before use (6.2). |
| Words | All existing strings stay exactly as they are. New sentences (Stats garden, Plan board, Achievements recent list, Results level) live in their own screen specs. |
| No guilt words | The existing empty copy was checked against BRIEF 6.1: none contains a banned word. |

## 1. Anatomy

| Part | Spec |
|---|---|
| Window | outer width `min(300, available)`, height about 100 to 130 art px; `Panel tone="sunken"` (deep fill `#12131F`), frame silver, a 1 art px dotted `--ink-soft` line 3 art px inside the frame; padding 12 sides, 10 top and bottom |
| Icon | 32 x 32 centred, 4 art px above the title; absent when no icon is given |
| Title | PQ Text in `--accent` (the window title style; `text-lg` maps to it), centred, up to 2 lines |
| Body | reading sans, silver, centred, up to 3 lines at 256 art px; hidden when absent |
| Action | primary or secondary button 14 high, centred, 8 art px below the body; absent when the page has its own button in the header |
| Variants | `compact` (no icon, 56 high) for panels inside windows (Plan day, Mastery tabs); inline (one silver line, no window) for list-level notes such as a day with no blocks |

Contrast: yellow on `#12131F` 12.51, silver on `#12131F` 8.12, white 16.77. Reflow: at Compact and Tight the icon hides and the window is full width.

## 2. Catalogue

Icons are semantic names resolved by the skin (`skins/_kit/icons.ts`): `empty.map` = `lorc/treasure-map`, `empty.journal` = `lorc/book-cover`, `empty.signpost` = `lorc/wooden-sign`, `empty.fire` = `lorc/campfire` (ghost logs, no flame), `empty.tent` = `delapouite/camping-tent` (the Rest Token tent sprite of DESIGN-SYSTEM 6.3; the variant with a rolled-out bedroll is used by `error-boundary.md`), `empty.chest` = `skoll/open-treasure-chest`, `empty.hourglass` = `lorc/empty-hourglass`, `empty.backpack` = `delapouite/backpack`.

| Id | Where and when | Icon | Title and body (EN / ZH) | Action |
|---|---|---|---|---|
| `masteries-empty` | Masteries list with no masteries | `empty.tent` (as in `masteries.md`: the camping tent, no bedroll rolled out) | `Nothing here yet.` `Pick something you want to be good at.` / `这里还空着。` `选一件你想练好的事吧。` | none (the header button `mastery-new` starts one) |
| `log-empty` | Log, no sessions at all | `empty.journal` | `No practice logged yet. Ten minutes is plenty to begin.` `Start the timer, or add time you already practised.` / `还没有练习记录。十分钟就够开个头。` `开始计时，或者补记你已经练过的时间。` | none (header buttons `manual-entry-open`, `baseline-open`) |
| `benchmarks-empty` | Benchmarks, none | `empty.signpost` | `No benchmarks yet` `Add a benchmark to mark a point worth reaching.` / `还没有里程碑` `添加一个里程碑，给自己标出一个值得到达的点。` | `Add a benchmark` (no id, as today) |
| `results-screen` (empty variant) | Results opened without a session (after a reload) | `empty.fire` | `Nothing to show yet` `Your next session will show up here.` / `暂时没有内容` `下一次练习的结果会出现在这里。` | `Back to Home` |
| `mosaic-empty` | Mastery, Mosaic tab with no hours (the fog map) | `empty.map` | `No hours yet. Each hour you log reveals a tile here.` / `还没有小时记录。你记下的每一小时都会揭开一块地图。` (the text `mastery.md` gives `mosaic.empty`, taken from its `fog.empty`; the old text said `No credited hours yet`) | none |
| (`EmptyState`, no id) | Mastery, node not found (`mastery.notFound`) | `empty.signpost` | `That mastery isn't here` `It may have been deleted.` / `找不到这个目标` `它可能已被删除。` | link `Back to Masteries` |
| `first-run` | Home right after the first mastery is planted | owned by `home.md` | `Your camp is ready` (`home.first.title`, text changed by `home.md` 6 from `Your bonsai is planted`) and `Fifteen minutes is enough for a first step.` / `你的营地搭好了` and `十五分钟，足够迈出第一步。` | `Start your first 15 minutes` (`first-start`) |
| `plan-empty` | Home quest log, no blocks today | `empty.backpack` in the compact variant | `Nothing planned today. Add a block if it helps.` / `今天还没有计划。需要的话，添加一个计划块。` | `plan-add` |
| `plan-all-done` | Home quest log, every block met | owned by `home.md` (a check) | `Today's plan is done. Nice.` / `今天的计划完成了。不错。` | none |
| (inline) | Plan, a day without blocks | none, inline line | `Nothing planned.` / `还没有安排。` | the day's add button |
| `plan-board-empty` | Plan, no block in any of the 22 days | `empty.backpack` compact | new `plan.board.empty` (`plan.md`) | `plan-add` |
| (inline) | Mastery node panel, no plan blocks (`mastery.plan.none`) | none | `Nothing scheduled for this goal.` / `这个目标还没有安排计划块。` | `schedule-this` |
| (inline) | Home continue card (`home.continue.none`) | none | `Nothing to continue yet. Pick a mastery below.` / `暂时没有可继续的内容。先在下面选一个目标吧。` | none |
| (inline) | Achievements, nothing earned (`achievements.noneYet`, `home.achievements.none`) | none | `Your first one is closer than it looks.` / `第一个成就比你想的要近。` | none |
| (inline) | Achievements, no recent unlocks (`inv.recent.none`) | none | `Nothing found yet.` / `还没有获得任何成就。` | none |
| `projection-hidden` | Stats, fewer than 7 practised days in 30 | `empty.hourglass` 16 inline | `Practice on 7 of the last 30 days and a projection shows up here.` / `最近 30 天里练习满 7 天，这里就会出现预测。` | none |
| (inline) | Stats, no practice at all (`stats.garden.empty`) | none | `Nothing to chart yet. Your first session plants the first crop.` / `还没有可画的内容。第一次练习会种下第一株作物。` | none |
| `backups-empty` | Settings, no backups | none, inline | `No backups yet.` / `还没有备份。` | none |
| (inline) | Settings, verify finds nothing wrong (`verify-result`) | none | `Checked N items. Nothing wrong found.` / `已检查 N 项，没有发现问题。` | none |
| (inline) | Combobox with no match (`common.combobox.noResults`) | none | `No matches` / `没有匹配项` | none |
| (inline) | Timer node picker with no goals | none | placeholder `Search goals` / `搜索目标`; Start stays disabled | none |
| `page-loading` | any route while its chunk loads | hourglass 12 | `Loading` / `加载中` | none (see `error-boundary.md`) |

**Wording note for `first-run`.** `home.first.title` used to say "Your bonsai is planted" (zh `你的盆景已经种下`), which is false under the pixel skin; `home.md` changes the text to a skin neutral `Your camp is ready` / `你的营地搭好了`. The banned zh variant `盆栽` must not appear anywhere (write `盆景` if the old picture is mentioned).

## 3. First run on the screens of this batch

An empty profile cannot reach most pages (Home redirects to onboarding until the first mastery exists). After the wizard (or Skip) there is one mastery and no practice. The pages then show:

| Screen | After the wizard, before the first session |
|---|---|
| Achievements | 0 of 111 earned: every slot a silhouette, The First Hour is `next` (`0 of 1 credited hours`, `1 h to go`), `noneYet` above the grid, Recently found `Nothing found yet.` |
| Results | the empty variant until the first session ends |
| Stats | tiles `0 min`, the road at 0.0 h, `projection-hidden`, an all bare garden with its empty line, no breakdown rows |
| Plan | seven pins without shapes and `plan-board-empty`, every day `Nothing planned.` |
| Benchmarks | `benchmarks-empty` |
| Log | `log-empty` |
| Settings | all sections; `backups-empty` |
| Honest, About | no empty state (static pages) |

The first session itself ends on Results with `Level 0` and one pip 25 % lit (`results.md`), which is the first celebration the player sees.

## 4. Interactions and ids

An empty state has at most one focusable element, its action. When a page replaces its list with an empty state (the last row deleted), focus moves to the action if there is one, else to the page's primary header button. `testId` stays on the window root. Titles and bodies keep their exact text; `masteries-empty`, `mosaic-empty`, `benchmarks-empty`, `log-empty`, `results-screen`, `backups-empty`, `plan-empty`, `plan-all-done`, `projection-hidden`, `first-run` are asserted by tests or e2e and must not move. New: `plan-board-empty`.

## 5. Motion, Reduce Motion, skins

No motion anywhere in empty states (sprites are frame 1). Skin components: `Panel` (`tone="sunken"`), `Icon`, `Button`; the dotted inner line and the title colour are skin CSS. A later skin draws its own window and sprites for the same icon names and keeps the words and ids.

## 6. Open questions

1. `EmptyState` gets an optional `icon` prop (additive). The alternative is to pass the sprite as the first child of `action`; the prop keeps pages simple.
2. `empty.fire` as an unlit campfire needs the ghost log outline set of the Home campfire; if that sprite is not ready, use `empty.tent`.
3. The first-run wording is `home.md`'s change of `home.first.title`; this file only lists it. If the classic skin must keep the bonsai sentence, `home.md` needs a second key.
