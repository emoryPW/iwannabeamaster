# The honest page (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/honest` (not in the menu; linked from Settings, About, Achievements and every Log badge), root `data-testid="page-honest"`. Sources: `../maps/pages-b.md` section 8, `../DESIGN-SYSTEM.md` 3.4 (reading text) and 4, TOOLKIT item 4 (level formula), BRIEF 6.2 (every level is a stated function of real hours; no currency). Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 实话实说页是全应用字最多的页面（英文 2,540 个字符），所以正文一律用已打包的无衬线字体（Inter / 思源黑体），只有窗口标题用像素字；正文行宽限制在 256 艺术像素（约 65 个字符），不会拉成一整行。
- 左边是每个小节一个窗口：一万小时不是定律、练习时间怎么计入、**等级和段位怎么算（新增）**、为什么有些成就标着“仅限游戏内”、哪些数据只留在你的电脑里、Steam 游戏时长不等于练习时长。右边是一个“一眼看懂”窗口：两种标记（计入成就 / 仅计进度）的含义，以及六个小节的跳转按钮。
- 新增小节写明等级公式：等级 = 小时数的平方根向下取整，L 级长 2L + 1 小时；装备、区域、篝火只是画面，没有可买可加速的东西。
- 两句旧文案要改：“补上漏掉的一天”里的 missed 改成“休息的一天”；“仍会增加小时数和段位”加上“等级”。
- 进入此页仍会记一次 `seen:honest`（隐藏成就“细则”依赖它），行为不变。

## 0. Decisions

| Question | Decision |
|---|---|
| Frame | A reading column of section windows (270 wide, text measure 256 art px, about 65 characters of the reading sans) and a sticky side window "At a glance" (244 wide) at Full; one column at Medium and below. |
| Type | Window titles and chips in PQ Text; **every paragraph and list item in the reading sans** (`pq-read`, 14 / 20, zh 14 / 24, weight 500), because the page is the longest block of running text (the longest string is 238 English characters). `main` carries `data-read` so unmigrated paragraphs are sans too. "Readable text" changes nothing here. |
| New section | `How levels and ranks work` between "How credit works" and "Why some achievements say in-game only". It states the level function, the rank marks and that nothing can be bought or boosted. |
| Side effect | The one-time `meta.mark seen:honest` on mount stays exactly as is (`HON-01`): once per save, not read-only, `noUndo`, `silent`. Restyling or lazy loading must keep it (it unlocks the hidden achievement "Read the Fine Print"). |
| Citations | The zh page keeps 格拉德威尔《异类》 and 艾利克森《刻意练习》 (`HON-03`). |
| Links in | A Log badge links to `#/honest` without a fragment; the page always opens at the top. The router's hash cannot carry an in-page anchor, so jumps inside the page use buttons. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Reading lines are 10 high (zh 12).

### 1.1 Full (content 518 wide, page scrolls, about 720 art px)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 270 | 52 | title bar `h2` "The honest page"; body: `honest:intro` (85 characters, sans, 2 lines) |
| Section windows | 0 | 56 | 270 | 60 to 250 | one per section, `h3` in the title bar; paragraphs 256 wide with 8 art px between them |
| At a glance (sticky) | 274 | 0 | 244 | about 190 | `position: sticky; top: 0`; legend and jump buttons |

Section sizes at the English text (measure 256 art px, about 66 characters a line, 10 high lines): myth 123 (three paragraphs of 4, 3, 2 lines), credit about 250 (intro 3 lines and seven list items of 1 to 4 lines), level about 100 (new), in-game about 90, privacy about 70, Steam hours about 60.

At a glance (body 230): `h3` "At a glance"; the legend with two chips and their sentences (`Counts for Steam` lime chip with a check pixel, `Progress only` silver chip with a dash pixel, the same chips as the Log badges) in the sans (3 lines each); under it `On this page` and six full width buttons 12 high (`honest-nav-myth`, `credit`, `level`, `in-game`, `privacy`, `steam-hours`), the section in view in `--band` with white text.

The credit list is a real `ul`; bullets are 3 x 3 art px squares drawn by CSS; each `li[data-testid=honest-credit-<id>]` gets a 12 x 12 icon in front (`aria-hidden`): stopwatch (`timer`), scroll-quill (`manual`), a sun (`cap`, `practice-day`), tent (`rest`), dotted square (`progress-only`), spell-book (`plan`). The text of each `li` is exactly the sentence `creditLines` builds, so `HON-02` reads the same strings.

### 1.2 Medium (content 358 x 216)

One column of 358 wide windows, in this order: header, At a glance (not sticky, legend only, the six jump buttons in a 3 x 2 grid), then the six section windows. Paragraphs keep a 256 art px measure (left aligned in the window) so the line length stays near 65 characters.

Medium regions (heights about):

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 52 |
| At a glance | 0 | 56 | 358 | 150 |
| Section windows | 0 | 210 | 358 | 60 to 250 each, text measure 256 left aligned |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | windows full width; the measure follows the width (about 60 characters); jump buttons wrap. |
| Tight | the At a glance window collapses to the legend; the jump buttons hide. |

## 2. Elements and data

Unchanged: `HonestPage` (mark effect), `HonestBody({ rules = RULES })` (pure), `creditLines(rules, capText)` (ids `timer`, `manual`, `cap`, `practice-day`, `rest`, `progress-only`, `plan`; the manual variant follows `RULES.credit.manualWindowH`), `inGameCounts(rules)` (111 definitions, 18 in-game only, `RULES.steamStreakMaxDays`). New: the `level` section (static text with two numbers from `RULES`: none; the rank marks are `RANKS[i].minHours` for `i = 1..11`), the legend (static) and the jump buttons (local state, `IntersectionObserver`; a no-op in jsdom).

| Element | Source | Notes |
|---|---|---|
| Sections | `honest:<id>.*` keys | `Section id` renders `section[aria-labelledby][data-testid="honest-<id>"]` as today, now inside a `Panel` whose title is the `h3` |
| Level section | `honest:level.*` | rank marks printed through `formatNumber` of `RANKS.slice(1).map(r => r.minHours)` (10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000, 10,000) |
| Legend | `honest:glance.counts`, `honest:glance.progress` | same chip component as the Log badges |
| Jump | button `onClick`: `section.scrollIntoView({ block: 'start' })` and focus the `h3` (`tabIndex=-1`) | instant scroll |

## 3. States

| State | Look |
|---|---|
| Default (`RULES`) | as in 1.1; manual line "Manual entries count when they ended within the last 72 h and are 12 h or shorter." |
| Manual variants | window 0: "Manual entries are progress only. Only timer time counts for Steam." (`HON-02` matches `/progress only/`); window null: "Manual entries count whenever you add them, if they are 8 h or shorter." |
| No Rest Tokens | the `rest` line becomes `honest:credit.noRestTokens` |
| Read-only save | the page renders; the mark is not dispatched |
| Mark already set | no dispatch (once per save) |
| Chinese | same structure; 14 / 24 sans, the longest zh paragraph is under 100 characters; citations kept |
| Long text | none truncated; the page scrolls in `main` |
| Loading, error | route boundary only |

## 4. Interactions

DOM order is header, At a glance, then the sections (at Full the CSS grid puts At a glance in the right column; at Medium it sits under the header), so the focus order is the same at every tier: the six jump buttons, then the page text (no links inside it). A jump moves the scroll position and the focus to the section heading (`h3`, `tabIndex=-1`), which a screen reader reads. Space scrolls the page when nothing has focus and toggles the timer from the body (unchanged guard). No new shortcuts. Text is selectable.

## 5. Test ids

Kept: `page-honest`, `honest-myth`, `honest-credit`, `honest-in-game`, `honest-privacy`, `honest-steam-hours`, `honest-credit-timer`, `honest-credit-manual`, `honest-credit-cap`, `honest-credit-practice-day`, `honest-credit-rest`, `honest-credit-progress-only`, `honest-credit-plan`. New: `honest-level`, `honest-glance`, `honest-nav`, `honest-nav-myth`, `honest-nav-credit`, `honest-nav-level`, `honest-nav-in-game`, `honest-nav-privacy`, `honest-nav-steam-hours`. `HON-01` to `HON-04` stand: the mark is dispatched once, the credit sentences are unchanged text, the in-game section still contains `Steam allows {{cap}} achievements` and `{{total}}, so {{count}}`, the zh citations are present, and axe finds no violations (new elements are named buttons, headings keep the order `h2`, `h3`).

## 6. Copy

Existing keys stay except the two changes below. New keys in `honest` (not in the ban lists today; add `honest` to `BAN_NAMESPACES`; do **not** add it to the strict list unless the changed sentence below ships). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `level.heading` | How levels and ranks work | 等级和段位怎么算 |
| `level.p1` | Your level is the square root of your hours, rounded down. Level 16 runs from 256 to 289 hours, so each level takes two hours more than the last: level L is 2L + 1 hours long. | 你的等级是小时数的平方根，向下取整。16 级从 256 小时到 289 小时，所以每一级都比上一级多两个小时：L 级需要 2L + 1 小时。 |
| `level.p2` | Ranks start at fixed hour marks: {{marks}}. Outfits, regions and the campfire are pictures of those numbers and nothing else. Nothing in the game can be bought or boosted. | 段位从固定的小时数开始：{{marks}}。装备、区域和篝火只是这些数字的画面，没有别的含义。游戏里没有任何东西可以购买或加速。 |
| `level.p3` | Level and rank count every hour you log, prior experience included. Only credited time can unlock a Steam achievement. | 等级和段位会把你记下的每一个小时都算上，包括已有经验。只有计入成就的时间才能解锁 Steam 成就。 |
| `glance.title` | At a glance | 一眼看懂 |
| `glance.counts` | Counts for Steam: credited time. It moves your hours, level and rank, and it can unlock Steam achievements. | 计入成就：被计入的时间。它会增加你的小时数、等级和段位，也可以解锁 Steam 成就。 |
| `glance.progress` | Progress only: it moves your hours, level and rank, but never unlocks a Steam achievement. | 仅计进度：它会增加你的小时数、等级和段位，但不会解锁 Steam 成就。 |
| `nav.label` | On this page | 本页内容 |
| `credit.restTokens` (changed) | Rest Tokens: you earn one every {{every}} practice days and can hold {{cap}}. A token covers one day off in your chain. | (zh unchanged) |
| `credit.progressOnly` (changed) | Progress only, never counted for Steam: imported sessions, prior-experience hours, overlapping sessions, sessions dated in the future and sessions logged while the system clock disagrees with Steam. They still move your hours, level and rank. | 仅计进度、不计入成就的有：导入的记录、已有经验的小时、互相重叠的记录、日期在未来的记录，以及系统时钟和 Steam 对不上时记下的记录。它们仍会增加你的小时数、等级和段位。 |

`{{marks}}` is the formatted list `10, 50, 100, 250, 500, 1,000, 2,500, 5,000, 7,500, 9,000 and 10,000` (zh `10、50、100……`), built with `Intl.ListFormat`. The honest page is the product's statement of honesty: no sentence is shortened for fit, and the numbers it quotes (111, 18, 100, the 15 minute practice day) still come from `RULES` and `getDefinitions`.

## 7. Motion and Reduce Motion

None. Jump scrolls are instant (never smooth). The sticky window does not animate. Reduce Motion needs no alternative.

## 8. Skin components

`Panel` (title bar as `h2` or `h3` through the heading level prop), `Icon` (list icons), the shared chip. No picture part and no table (the page carries no chart). A later skin restyles the windows and the chips; the reading sans, the ids, the one-time mark and the sentences are skin independent.

## 9. Open questions

1. The new level section and the two changed sentences (`restTokens`, `progressOnly`) need the lead's and the zh reviewer's wording; `docs/release/zh-CN-review.csv` is regenerated with `npm run export:copy`.
2. A 256 art px text measure leaves 244 art px for the side window at Full; if the side window is not wanted, the sections can use the full 518 width with the same measure (centred), at the cost of the jump buttons.
3. Linking a Log badge straight to the credit section needs a router change (a query parameter); `href="#/honest"` is pinned by `LOG-02 a`, so it is left as is.
