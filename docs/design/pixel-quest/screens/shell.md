# Shell: menu, HUD, bottom timer bar, dialogs, toasts, header slots (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Applies to every route; it is the `pixel` skin's `ShellFrame` part plus the skin layer for `TimerBar`, `NodePicker`, the timer dialogs, `Toast` and the two header slots. Binding inputs: `../DESIGN-SYSTEM.md` (2, 3, 4, 5, 7), `../SKINS.md` (3.3, 4, 6), sample `../../v2-proposals/D-pixel-quest/home.png` (HUD, menu, bottom bar), `../maps/shell-ui.md` (every id and risk R1 to R20 cited below), `../maps/pages-a.md` section 6 (timer), `../maps/data-visuals.md` 3.1 to 3.3, 3.8, 3.11 and 4.

## 中文摘要

- **外框**：顶部是 36 艺术像素高的状态栏（头像、英雄窗口带 33 格经验条、练习等级、另外两个目标、连续练习、休息券、Steam 指示灯），左边是 8 项菜单窗口和“今天”小窗口，底部是 44 高的计时条。1280x800 是 640x400 艺术像素；960x640 是 480x320，状态栏把两个小目标收进“更多目标”按钮，目标芯片只留数字。
- **计时条一个功能都不少**：搜索式目标选择（向上弹出）、模式（正向计时、5 个倒计时预设、自定义长度）、开始/切换、暂停、继续、停止、倒计时进度、三个“下一个”芯片。模式下拉框保持原生 `<select>`（测试和 e2e 都依赖），只是外面套一层像素外观；自定义长度放进模式旁边弹出的小面板。暂停时“继续”占用“暂停”的位置。
- **数字更清楚**：数字用大一号的 Jersey 15，单位和文字用 Jersey 10；做法是字体族 `PQ Num`（**只含数字和数字标点**，`unicode-range`）加一个 CSS 类 `.pq-figs`，**不往 DOM 里加 `<span>`**——这样 `getByText('1,000 h')` 这类测试不会被拆开的文字节点弄坏。实测（`font-tests/07-figs.png`）Jersey 15 的数字高 15，放在 16 的行里会冒出 2 像素，所以**带数字的行一律 20 CSS 像素（10 艺术像素）高**，顶部状态栏的窗口因此不留上下内边距（内高 30）；在标题和显示字号（Head、Display）里这个类不起作用。小时一律保留一位小数（273.0 h）；等级旁边的小时向下取整，“还差多少”向上取整（规则表见 DESIGN-SYSTEM 3.3）。
- **等级和英雄**：等级按**累计小时（含已有经验）**算，`Lv 16`；选哪个目标当“英雄”有明确的优先顺序（当前页面的目标，正在计时的目标，上次用的目标，第一个未归档目标）。
- **键盘**：菜单可用上下键移动（只有一个 Tab 停靠点）、数字 1 到 8 直达，守卫规则和空格完全一致（输入框、下拉框、输入法组合、对话框打开时都不触发）；新增一个“跳到页面内容”按钮。
- **对话框和提示**：所有对话框是像素窗口，正文用无衬线字体；还在练习吗、目标达成、电脑休眠、已恢复、缺少时间五个对话框的 id 和按钮都不变。提示条在计时条上方，有三种形状的图标（信息、成功、错误），不再只靠颜色。
- **动画**：只有篝火 3 帧循环在首页；壳层本身不动。减少动效时没有任何动画；页面隐藏时暂停。

## 0. Decisions

| Question | Decision |
|---|---|
| Frame | One grid shell: HUD row (y 4 to 40), menu column (x 4 to 108), `main` (x 112 to 636, y 52 to 348), fixed bottom bar window (y 352 to 396). DOM order and landmarks follow `SKINS.md` 6; `app-header` contains the HUD, `header-slots`, `celebration-host` and the bar (R2). The grid lives in the `ShellFrame` part of the `pixel` skin; `Shell` keeps building `nav`, `timer`, `celebrations`, `status`, `overlays`. |
| Hero mastery | The HUD shows one "hero" mastery. Rule (pure `pickHeroMastery`): 1 the mastery of the current route `mastery/:id`; 2 else the mastery of the running or paused timer's node; 3 else the mastery of `prefs.lastNodeId`; 4 else the first live root by sort key. Rules 2 to 4 skip archived roots unless nothing else exists. Home uses the same rule without rule 1. The other live roots fill the two mastery slots (archived last, dimmed). |
| HUD data | One non-live `useDerived('hud')` over a pure `hudView` that calls `rollup` once (no `computeMetrics` except through `nextItem`). The streak, the Rest Token tents and the Steam LED stay **header slot modules** (`features/home/header.tsx`, `features/settings/header.tsx`) so their ids and standalone tests stay valid; `ShellFrame` only positions them (`SKINS.md` `status`). |
| Level | `Lv N` from **rolled seconds** (same hours as rank, prior experience included): `levelProgress(sec)`. Printed `Lv 16`; spoken `Level 16` / `等级 16`. See open question 1 (six strings say prior experience "raises your rank, nothing else"). |
| Bottom bar | Keeps every function of `TimerBar` (node picker, mode with presets and custom length, start or switch, pause, resume, stop, countdown progress, Space). Visual changes only: the mode `<select>` stays native with a pixel face on top, the custom length opens in a small panel, Resume takes the Pause slot while paused, the countdown meter becomes a strip under the clock. Three goal chips are new and read-only. |
| Numbers | Hours print with one fixed decimal (`273.0 h`); a label beside a level truncates hours (`formatHoursFloor`); "to go" rounds up (`formatHoursCeil`); XP is whole minutes; percent prints `51.6 %` with a space (same as `results.md`). Figures are made larger by CSS only (`.pq-figs`, section 0.2), never by splitting text nodes. The one table of number rules is DESIGN-SYSTEM 3.3. |
| Menu keys | The 8 links stay real `<a>` links in a `<nav>`. Up and Down move focus (roving, one Tab stop), Home and End jump, digits 1 to 8 go to that entry. Digits use exactly the Space guard (R10). |
| Wide windows | The shell lays out inside a centred **stage** of at most 800 art px (1600 CSS px at m = 1); beyond that the void backdrop shows (a static star field drawn once). Inside the stage, pages flex as stated in their own files. Open question 6. |
| Today window | The sample's lower-left "Today 14:20" window becomes a **Today** window: practice-day date and the daily target meter. The clock is dropped (it is not data of the game and would add a one-minute timer). It is hidden below the Full tier. |
| Rest Tokens | The HUD label is the glossary word `Rest Tokens` (with tent sprites), not "Tent" (DESIGN-SYSTEM 5.16). |

### 0.1 Units, boxes, tiers

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are viewport coordinates of the **outer** box (frame included, the 2 art px hard shadow not counted). **Full** = 1280 x 800 at m = 1, a 640 x 400 art px frame; **Medium** = 960 x 640 at m = 1, 480 x 320. `main` is the only page scroller: its box is x 112 to the viewport width minus 4, y 52 to the top of the bar zone, with a 6 art px stable scrollbar gutter, so the usable content box is **518 x 296 at Full and 358 x 216 at Medium** (the same numbers the other screen files use: content width `W = viewportW - 122`). A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: a titled body is the outer size minus 14 wide and 25 high; a window without a title bar loses 14 and 14. Line heights in art px: PQ Text 8, a line that holds numbers (PQ Num) 10, PQ Head 16, PQ Display 20, reading sans 10 (zh 12). The frame publishes the overlay variables of `SKINS.md` 6, in art px converted through `--px`: `--frame-top` = 52 (HUD zone: 4 + 36 + 12), `--frame-bottom` = 52 (bar zone: 4 gap + 44 window + 4 margin), `--frame-left` = 112 (4 + 104 menu + 4), `--frame-right` = 4; `--hud-h` and `--bar-h` of DESIGN-SYSTEM 2.3 are aliases of top and bottom. Under `data-short` top and bottom are 44 and 40; at Compact left is 40 (4 + the 32 art px rail + 4) and at Tight 0. Overlays use them (R11): toasts at `bottom: calc(var(--frame-bottom) + 4 * var(--px))`, `right: calc(var(--frame-right) + 4 * var(--px))`; the celebration host at `top: calc(var(--frame-top) + 4 * var(--px))` (as `celebrations.md` expects); the `main` box and the combobox and tooltip placement read the same values.

**Tiers** (`html[data-tier]`, DESIGN-SYSTEM 2.3): `full` 576 art px and wider, `medium` 440 to 575, `compact` 300 to 439, `tight` under 300; `data-short` under 280 high. The engine measures art px as `innerWidth * R / (2m)`; a `ResizeObserver` on `<html>` updates the attribute (no polling).

### 0.2 Type and figures

Roles are DESIGN-SYSTEM 3.3: PQ Text (body, labels, menu, buttons), PQ Num (the figures of a line, always through `.pq-figs`), PQ Head (names, the clock, goal chip values), PQ Display (the Level numeral and the Results stamp), `--font-read` for anything of three lines or 80 characters and more (dialog bodies, error messages, popover help). In Chinese, Head and Display draw their ideographs in the bundled sans; digits and Latin stay Jersey (DESIGN-SYSTEM 3.3).

**Figures without markup (`.pq-figs`).** One CSS class and one digits-only family, `PQ Num` (`unicode-range: U+0025, U+002B-002C, U+002E-003A`: digits and `% + , . : /`, no space and no letter), from the already subset `jersey-15-latin.woff2` with `size-adjust: 225%`. `.pq-figs` sets `font-family: var(--font-figs)` and `line-height: var(--lh-figs)`; each role redeclares both variables (Text: `PQ Num` and 20 px; Head and Display: their own family and line), so the class is a **no-op inside Head and Display** and acts on 12 px elements only. It makes digits one size larger than the words and units of the same text node, which is what DESIGN-SYSTEM 3.3 asks ("numbers in PQ Num, units in PQ Text") without wrapping anything. The block is `font-tests/pixel-fonts.css` (change A3 below is done). Rules: the class is set on elements that are mostly figures (clock, hours, levels, counts, dates, table cells, captions of meters), never on prose or user text (a node called "Exercise 3" keeps its small 3); tabular digits stay on; in Chinese every chrome string with digits carries it too (`7 天`, `最长 24 天`).

**A line that carries figures is 10 art px (20 CSS px) high, not 8.** Measured in `font-tests/07-figs.png`: Jersey 15 digits are 15 px tall, and on the 16 px Text line their ink overhangs the top by 2 px at tier 1 and 4 px at tier 2, so they collide with the line above when wrapped and are clipped in clipped boxes (the HUD line, ellipsis chips). At 20 px nothing overhangs. The first version of this section claimed the opposite ("digit cap 15 fits the 16 px line"); it was never rendered. Where a box below says 8 for a line with figures, read 10; the HUD windows have no vertical padding for that reason (2.2, A12).

**Why not wrap digits in `<span>`**: `getByText('1,000 h')`, `getByText('Prior experience: 2 h')` and similar pinned queries match an element's own text nodes, so a wrapped `1,000` would fail them (`onboarding.test.tsx` 47 to 49 and 277, `mastery.views.test.tsx` 58). A figure on a page is therefore an element with the class `pq-figs`, never a component that splits the text; the `Quantity` helper an early `results.md` draft planned is dropped (IMPLEMENTATION D8, open question 3 below).

### 0.3 Number helpers (pure, `src/shared/i18n/format.ts`, additive)

| Name | Behaviour | Example (AI at the pinned instant) |
|---|---|---|
| `formatHoursFixed(lang, sec, units, digits = 1)` | `minimumFractionDigits = maximumFractionDigits = digits` | 982,920 s gives `273.0 h` |
| `formatHoursFloor(lang, sec, units, digits = 1)` | truncates, never rounds | 8.98 h gives `8.9 h` (Lv 2) |
| `formatHoursCeil(lang, sec, units, digits = 0)` | rounds up | 15.97 h gives `16 h`; 226.97 h gives `227 h`; 65.52 h gives `66 h`; at one decimal 43.25 h gives `43.3 h` |
| `formatPercentSpaced(lang, fraction, digits = 1)` | `51.6 %` (en), `51.6%` stays valid for zh if the native review prefers it | 0.5162 gives `51.6 %` |
| `xpMinutes(intoSec)` | `floor(intoSec / 60)` | 17.0333 h gives `1,022` |

### 0.4 Example data (the demo world, Monday 5 October 2026, 14:20)

| Quantity | Exact | Printed |
|---|---|---|
| AI rolled, credited | 982,920 s, 844,140 s | `273.0 h`, `234.5 h` |
| AI level | Lv 16 (256 h to 289 h, span 33 h), into 17.033 h, 51.62 % | `17/33 h`, `51.6 %`, `1,022 / 1,980 XP`, `16 h to Lv 17` (15.97 ceil), 17 lit pips and 3 % of the 18th |
| AI rank | Practitioner since 250 h, into 23.03 h of 250 h (9.21 %), 226.97 h to Journeyman | `23/250 h`, `9.2 %`, `227 h` |
| AI Master | 2.73 % of 10,000 h | `273.0 / 10,000 h`, `2.7 %` |
| AI region, outfit | Hilltop Town (rank 4), position 4.092 of 11, outfit tier 1 (leather and mail), next outfit at rank 6 (1,000 h) | |
| Practice | all time 492 h 17 min, Lv 22 (span 45 h, 18.4 %), 2 gold rings | `Practice Lv 22`, `492 h 17 min` |
| Guitar | 206.75 h, Lv 14, Apprentice, 43.25 h to Practitioner | `Guitar`, `Lv 14`, `206.7 h`, `43.3 h to Practitioner` |
| Japanese | 12.5 h, Lv 3, archived | `12.5 h`, `Archived` |
| Streak, tokens | 7 days, best 24; 1 of 3 | `7 days`, `Best: 24`, three tents with one lit (the count `1/3` is in the `aria-label` and the title, A13) |
| Today | 2,700 s of 1,800 s, met, 15 min bonus | `45 of 30 min`, `Daily target met`, `+15 min extra` |
| Goal chips | 15.97 h, 226.97 h, 65.52 h (Three Hundred Strong, credited) | `16 h`, `227 h`, `66 h` |
| Timer | node `AI > Math > Math: Review > Exercise 3`, picker path text with ` > ` | `00:00`, `15:00` |

The BRIEF's starred values and the real demo world differ (`../maps/data-visuals.md` 2.3: branch levels 7, 6, 6, 6, 6, 7 = 38 against the sample's 37, XP 1,022 against 1,020, 235 Mosaic cells against 273). This file prints the exact values; screenshots need a pinned `now`.

### 0.5 Changes to `DESIGN-SYSTEM.md` and `SKINS.md` this file asks for

| # | Change | Why |
|---|---|---|
| A1 | Menu window is 241 high (3 + 11 + 8 x 28 + 3), not 238; the Today window sits at y 297, 51 high. Medium: menu rows 24 (20 art px icons), window 209 high; Today hidden. | 238 counted the title bar inside the top frame; 241 keeps the 28 art px rows of DESIGN-SYSTEM 5.11 |
| A2 | Content box 518 x 296 / 358 x 216 (gutter 6, right margin 4). | shared by all screen files |
| A3 | Done in the review pass: `PQ Num` is the digits-only family and `.pq-figs` with the `--font-figs` and `--lh-figs` variables lives in `font-tests/pixel-fonts.css` (section 0.2; the first draft called the family `PQ Figs`). | digits one size up without markup |
| A4 | Portrait frame is 2 art px (void line, silver line, no bevel, no notch) so the 32 x 32 sprite fits a 36 x 36 window. | 3 art px frames leave 30 |
| A5 | `HudView` gains `today: { sec; targetSec; met; bonusSec }` and `goals: { nextLevelSec; nextRankSec; nextItem: NextItemView \| null }`; `HeroView` gains `rankIntoSec`, `rankSpanSec`, `rankName`/`nextRankName` as `Bi`, `color`; `HudView.streak`, `tokens`, `steam` are not used by the pixel frame (the slot modules supply them). `HomeSceneView.paceText` becomes `pace: { nextRank: Bi \| null; etaDays: number \| null }` (the renderer composes the sentence with `stats:road.nextRank`). | data the screens need; names follow `SKINS.md` 3.2 |
| A6 | `Panel` gets `level?: 2 \| 3 \| 4 \| 'none'` (heading level of the title bar; `none` renders a labelled landmark without a heading). Same as `results.md` and `achievements.md`. | page `h2` and window `h3` structure |
| A7 | `ProgressBar` variants (CSS variables only, DOM unchanged): `pips` (XP), `blocks` (horizon, plan, outline mini), `strip` (countdown), `alloc` (40 blocks). | DESIGN-SYSTEM 5.8 |
| A8 | `ComboBox` and `Tooltip` get `placement: 'up' \| 'down' \| 'auto'`. `TimerBar` wraps the mode `Select` in `<div class="pq-mode">`; skin CSS hides its label and draws the face. | R11 |
| A9 | `CelebrationArtProps.progress?: number` (0 to 1) for the planting scene. | `onboarding.md` |
| A10 | Stage cap 800 art px (section 0, "Wide windows"). | 1080p and 4K windows |
| A11 | The HUD hero name uses PQ Head on a 14 art px line (28 CSS px, a multiple of 4) instead of 16, so name (14), pips (6) and the progress line (10, it carries figures) fit the 30 art px inner height of a HUD window (A12). | DESIGN-SYSTEM 3.3 lists 16, 20, 32 and 40 CSS px |
| A12 | HUD windows have a 3 art px frame, 4 art px horizontal padding and **no vertical padding**: inner height 30 (it was 28 with 1 art px of padding). | a line that carries figures is 10 art px (0.2), so three lines need 14 + 6 + 10 or 10 + 10 + 10 |
| A13 | The Rest Token window is 44 art px wide and its label `Rest Tokens` does not fit one line in the 34 art px inside it: it breaks into two lines (`Rest`, `Tokens`) and the three tents carry the count; `1/3` is in the `aria-label` and the title, not drawn. | `grain-tests/kit-sheet.png` shows it |

## 1. Layout

### 1.1 Full (1280 x 800, frame 640 x 400)

```
x:    4 46                 250     326         430     504     578   623
y 4   +-+------------------+-------+-----------+-------+-------+-----+--+
      |P| hero 196x36      |Practice| mastery A |mast. B|Streak |Tents|o |  HUD, 36 high
      +-+------------------+-------+-----------+-------+-------+-----+--+
y 52  +--------+ +----------------------------------------------------+
      | Menu   | | main: the page (scrolls), content 518 x 296        |
      | 104x241| |                                                    |
y 293 +--------+ |                                                    |
y 297 +--------+ |                                                    |
      | Today  | |                                                    |
      | 104x51 | +----------------------------------------------------+ y 348
y 352 +---------------------------------------------------------------+
      |[Start][node chip       ][clock][mode][ii][#][chip][chip][chip]|  bar, 44 high
      +---------------------------------------------------------------+ y 396
```

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| HUD portrait | 4 | 4 | 36 | 36 | 32 x 32 sprite in a 2 art px frame (a link to the hero mastery) |
| HUD hero window | 46 | 4 | 196 | 36 | name, `Lv`, rank, XP pips, progress line |
| Practice window | 250 | 4 | 72 | 36 | `Practice Lv 22`, `492 h 17 min`, `all time`, gold rings |
| Mastery slot A | 326 | 4 | 100 | 36 | first other mastery (Guitar) |
| Mastery slot B | 430 | 4 | 70 | 36 | second other mastery (Japanese, archived), or the `More masteries` chip when there are three or more others |
| Streak window | 504 | 4 | 70 | 36 | slot `features/home/header.tsx` |
| Rest Token window | 578 | 4 | 44 | 36 | same slot module |
| Steam LED | 623 | 17 | 12 | 12 | hit area; the LED is 6 x 6 at (626, 20); slot `features/settings/header.tsx` |
| Menu window | 4 | 52 | 104 | 241 | title bar `Menu` and eight rows of 28 |
| Today window | 4 | 297 | 104 | 51 | date, daily meter, status |
| `main` | 112 | 52 | 524 | 296 | the page; content 518 wide after the 6 art px gutter |
| Bottom bar window | 0 | 352 | 640 | 44 | controls in a 32 high row at y 358 |

Bottom bar row at Full (controls y 358, h 32, gaps 4; the controls span x 8 to 632, 624 art px):

| Control | x | w | Notes |
|---|--:|--:|---|
| Start or Switch (`timer-start`) | 8 | 108 | large button, hourglass sprite 20, `Start` in PQ Head and `practice` in PQ Text; while a timer exists it is a secondary button reading `Switch here` |
| Node chip (`timer-node`) | 120 | 190 | small window: visible label (8) and the combobox field (14) |
| Elapsed block (`timer-elapsed`) | 314 | 52 | label (8), clock in PQ Head (16), countdown strip (2) |
| Mode (`timer-mode`) | 370 | 56 | pixel face (icon 12 + short text) over the native select |
| Pause or Resume, Stop | 430 | 46 | two slots of 22 x 32 with a 2 art px gap; Resume takes the Pause slot while paused |
| Goal chips | 480 | 152 | three chips of 48 x 32, gap 4 |

(108 + 190 + 52 + 56 + 46 + 152 = 604, plus five gaps of 4 = 624.)

### 1.2 Medium (960 x 640, frame 480 x 320)

| Region | x | y | w | h | Change from Full |
|---|--:|--:|--:|--:|---|
| HUD portrait | 4 | 4 | 36 | 36 | same |
| HUD hero window | 44 | 4 | 188 | 36 | 8 narrower; the XP parenthesis drops from the progress line |
| Practice window | 236 | 4 | 68 | 36 | |
| `More masteries` chip | 308 | 4 | 36 | 36 | replaces both mastery slots; `+2` and a party sprite; opens a list |
| Streak window | 348 | 4 | 64 | 36 | |
| Rest Token window | 416 | 4 | 44 | 36 | |
| Steam LED | 463 | 17 | 12 | 12 | |
| Menu window | 4 | 52 | 104 | 209 | rows 24, icons 20 |
| Today window | | | | | hidden |
| `main` | 112 | 52 | 364 | 216 | content 358 x 216 |
| Bottom bar window | 0 | 272 | 480 | 44 | |

Bottom bar row at Medium (controls y 278, h 32; x 8 to 472, 464 art px):

| Control | x | w | Change from Full |
|---|--:|--:|---|
| Start or Switch | 8 | 84 | hourglass 16, `Start` only (no sub-label) |
| Node chip | 96 | 130 | label stays |
| Elapsed block | 230 | 44 | |
| Mode | 278 | 40 | text only (the icon hides) |
| Pause or Resume, Stop | 322 | 42 | two slots of 20 and a gap of 2 |
| Goal chips | 368 | 104 | three chips of 32 x 32, **value only** with an 8 x 8 sprite above it; the label lives in `aria-label` and `title` |

(84 + 130 + 44 + 40 + 42 + 104 = 444, plus five gaps of 4 = 464.)

Medium needs the popovers of 2.2 (`More masteries`) and the countdown length (2.3) at the same width as Full; nothing else changes.

### 1.3 Reflow

| Tier | Change |
|---|---|
| Wide (stage over 800 art px, for example 1920 x 1080 at m = 1 is 960) | the stage is centred and 800 wide; the backdrop outside is `--paper` with 120 seeded star pixels (a canvas the size of the window, drawn on mount and on resize, 200 ms debounce). The bar's background strip (the window frame) spans the stage only. Pages decide how the extra 160 art px of content width are used. |
| Compact (300 to 439 art px; 1280 x 800 at m = 2 is 320 x 200) | the menu becomes a 32 art px **icon rail** (labels stay in the DOM as `sr-only` text and show as a tooltip on hover and focus); HUD = portrait, hero window (name, `Lv`, pips, no line), streak window; Practice, slots, Rest Tokens and LED hide (the LED moves into the menu rail's last row as a 12 x 12 link); the bar shows Start, the clock, Pause or Resume, Stop, and a `Practice options` button that opens a panel with the node chip, mode, custom length and the goal chips. `main` is one column. |
| Tight (under 300; 960 x 640 at m = 2 is 240 x 160) | single column; the HUD is the hero window (24 high: name, `Lv`, pips) and the streak flame; the bar is 28 high with Start and the clock, everything else in the options panel; the rail becomes a 20 art px icon row at the bottom edge of the HUD zone (8 icons of 20 x 20, 24 CSS px hit area each). |
| `data-short` (under 280 high) | HUD is one row of 28 (portrait 28, hero window two lines), the bar is 32 (controls 24); the Today window and the Practice window hide. |
| UI scale 80 and 90 % | the tier cannot go below m = 1: these presets select compact density (one art px less padding, the secondary HUD slots folded as in Medium). Documented limit (DESIGN-SYSTEM 2.2). |

Layout rules: every width above is an integer number of art px; text never ellipsizes a **number** (a window grows or drops a lower-priority text part first, see 2.2); user text (node and mastery titles) truncates with `title` attribute and full text in the focus tooltip.

## 2. Elements and data

New pure code (owner `src/core/views/quest.ts`, `src/core/progress/levels.ts`, `src/shared/regions.ts`; data wave, `../maps/data-visuals.md` section 4; all under the core and shared 90 / 85 coverage gate): `levelProgress(sec)` (`LevelProgress`, `SKINS.md` 3.2), `pipLayout(level, maxPips)`, `practiceRings(level)`, `pickHeroMastery(state, { routeMasteryId, timerNodeId, lastNodeId })`, `hudView(state, ctx, { heroId })`, `nextItem(entries)` (the rule of `achievements.md` section 2: smaller remaining seconds of the next HOURS or TOTAL_HOURS rung, ties to HOURS, else the next STREAK rung in days, else null), `outfitTier(rankIndex)`, the number helpers of 0.3. Nothing here stores data.

### 2.1 Menu window (`ShellFrame`)

| Part | Spec | Data |
|---|---|---|
| Window | 104 x 241 at Full (title bar 11 `Menu`, eight rows of 28, frames 3), 104 x 209 at Medium (rows 24). A `<nav aria-label>` (`nav:nav.label`, test text `Main navigation`) is the window body; the title bar is a sibling `div` (not a heading: the page owns the headings) | `NAV_ITEMS` order: home, plan, masteries, achievements, stats, benchmarks, log, settings |
| Row | `<a href="#/route" data-testid="nav-route">` 98 x 28: hand sprite (11 x 8, white, only on the current row) at x 3, icon 24 at x 16 (`Icon name="nav.<route>"`, `aria-hidden`), label in PQ Text from x 44, `t('nav:nav.<route>')`. the longest English labels, `Achievements` and `Benchmarks`, fit the 54 art px label box; zh labels are 2 to 4 characters (`练习记录`) | `useRoute()`; `mastery/:id` highlights `masteries` |
| States | default `--paper-raised`; hover adds a 1 art px `--band-hi` top edge; current `--band` fill, white text, hand sprite, `aria-current="page"`; focus: 2 art px cyan ring drawn **inset** by 3 art px so it is not clipped by the window; pressed shifts 1 art px | DESIGN-SYSTEM 4.4 and 5.12 |
| Icons | `delapouite/house`, hand-drawn calendar, `delapouite/island` (bold 14), `lorc/trophy`, `delapouite/chart` (bold 14), `delapouite/flag-objective` (bold 14), `lorc/scroll-unfurled`, `lorc/cog`; sizes 24 (Full) and 20 (Medium) from the same generator run (add N = 20 to the icon plan) | DESIGN-SYSTEM 6.2 |

### 2.2 HUD (`ShellFrame`, 36 high)

HUD windows have a 3 art px frame, 4 art px horizontal padding and no vertical padding: inner height 30 (A12). A line that carries figures is 10 art px high, a plain text line 8, a Head line 14. All of them are `role="group"` with an `aria-label` that spells the content out (the figures are read once, not twice).

| Window | Content (Full) | Data | Notes |
|---|---|---|---|
| Portrait 36 x 36 | `MasteryPortrait size='hud'`: 32 x 32 face and shoulders, outfit by `hero.outfit.tier` (cloth, leather and mail, plate, gold with a cyan halo), 2 art px frame | `HudView.hero` | wrapped in `<a href="#/mastery/<id>" aria-label="Open {{title}}: Level 16, Practitioner" data-testid="hud-portrait">`; archived hero: dither overlay. No hero: silhouette (`--track` pixels, dither) and no link |
| Hero 196 x 36 | line 1 (14 high): name in PQ Head white (ellipsis, `title`), `Lv 16` (its own 12 px element beside the Head name, `.pq-figs`, yellow), rank name in cyan PQ Text; line 2 (6 high): XP pips; line 3 (10 high, it carries figures): `17/33 h to Lv 17: 16 h (1,022 / 1,980 XP)` | `hero.level`, `hero.rankName` | line 1 is set on a 14 art px line (28 CSS px, A11) and its priority is `Lv` > rank > name (the name shrinks first; the rank name hides when the window is narrower than 120 art px, as at Compact); line 3 is a clipped one-line flex box (`flex-wrap: wrap; height: 10; overflow: hidden`): the parenthesis wraps out of view when there is no room (full text in `title` and in the group label). `data-testid="hud-hero"` |
| XP pips | `ProgressBar variant="pips"`: pip 4 x 6, pitch 5; `pips = pipLayout(level, maxPips)`; lit = `--accent` with a `#FFEBB5` top row, unlit = `--track` fill with a silver outline; the fill width is the exact fraction, so 17 pips and 3 % of the 18th show honestly | `value = hero.level.xpInto`, `max = hero.level.xpSpan` (minutes), label `hud:hero.xpBar` | `maxPips = floor(innerWidth / 5)`: 36 at Full, 34 at Medium. When `2L + 1 > maxPips` one pip is `k = ceil(span / maxPips)` hours and the text `1 pip = 2 h` (`hud:hero.pip`) is added to the group label and the `title`. Level 100 has 201 hours: 6 h per pip. `data-testid="hud-xp"`, inner `progress-fill` kept |
| Practice 72 x 36 | line 1 `Practice Lv 22` (PQ Text, the level in figs), line 2 `492 h 17 min` (`.pq-figs`, yellow) with `practiceRings(22)` = 2 gold rings (7 x 7 sprites) to its right, line 3 `all time` (silver) | `HudView.practice` | help text `hud:practice.help` in `title` and the group's `aria-label`. Level counts all live roots including archived and prior experience (data-visuals 3.3 option a), so it is never below the highest mastery level. `data-testid="hud-practice"` |
| Mastery slot A 100 x 36 | line 1 name (PQ Text white) and `Lv 14` (figs yellow); line 2 `206.7 h Apprentice` (hours `formatHoursFloor`); line 3 `43.3 h to Practitioner` (silver, `formatHoursCeil`, one decimal); three figure lines of 10 art px fill the 30 art px interior | `HudView.others[0]` | a link `<a href="#/mastery/<id>" data-testid="hud-mastery-<id>">`; archived: text in silver on the plain window fill (dither only over the sprites, never behind text), line 3 reads `Archived`; top rank: line 3 reads `Top rank reached` (`home.masteries.top`) |
| Mastery slot B 70 x 36 | same three lines, narrower (`Japanese Lv 3`, `12.5 h Explorer`, `Archived`) | `HudView.others[1]` | with three or more others this slot becomes the `More masteries` chip (below) |
| `More masteries` 70 x 36 at Full (36 x 36 at Medium) | party sprite 12, text `+{{count}}`, popover button | `others.slice(1)` (Full) or all `others` (Medium) | `<button aria-expanded aria-controls data-testid="hud-more">`; opens `hud-more-panel` below the HUD: 150 art px wide, rows of 14 (portrait 12, title, `Lv`, rank), one link per mastery, 6 rows visible then a pixel scrollbar; Esc or outside click closes and returns focus to the button; no focus trap (not modal) |
| Streak 70 x 36 | `StreakEmblem size='hud'`: flame 24 (level 1 to 4 by `flameLevel`), `7 days` (figs), `Best: 24` | slot module `features/home/header.tsx` (`headerView`) | inside `data-testid="chain-badge"`; `chain-days` holds `home.chain.days`; zero chain: `home.chain.none`, dim flame frame; `Best` hides when 0. The at-risk hint is **not** shown here (Home shows it) |
| Rest Tokens 44 x 36 | label `Rest Tokens` on two lines (A13), three tent sprites (10 x 8, lit = yellow, unused = outline) that carry the count, no drawn `1/3` | same slot module (`header.tokens`) | `rest-pips` keeps `role="img"` and `aria-label` `home.tokens.summary`; each tent is `rest-pip` with `data-full`; hidden when Rest Tokens are disabled (`tokens` undefined) |
| Steam LED 12 x 12 hit, 6 x 6 drawn | three shapes: solid square (connected), hollow square (practice mode), square with a diagonal cut (not connected); colours green, silver, rose are secondary | slot module `features/settings/header.tsx` (`useSteamStatus`, `steamDotState`) | `<a href="#/settings" data-testid="steam-dot" data-state aria-label title>` with the existing `settings.steam.dot.*` text; a pixel tooltip on hover and focus |
| Today 104 x 51 (Full only) | no title bar; line 1 `Today` left and `Mon, Oct 5` right (figs); line 2 `45 of 30 min` (figs, yellow); a 10-block meter (S, 8 high); line 3 `Daily target met` with a lime check, or `15 min to go`, plus `+15 min extra` in cyan when over | `HudView.today`, `useToday()` for the practice day, `dayLabel` (plan model) | `role="group" aria-label` = the sentence; `ProgressBar variant="blocks"` label `home:home.ring.label`; meter value `min(sec, target)`. `data-testid="hud-today"` |

`hudView` returns `HudView` (`SKINS.md` 3.2 with the additions of A5): `hero: HeroView | null`, `practice: { level: LevelProgress; allSec; rings }`, `others[]` (`id, title, color, level, rolledSec, rankName: Bi, nextRankName: Bi | null, archived, toNextRankSec | null`), `today`, `goals`. It reads one `rollup` and `dayTotals`; `nextItem` reads `achievementEntries` (`computeMetrics`, 32 ms at 20k sessions, `docs/dev/PERF.md`), so the HUD recomputes only when the document, the day or the prefs change, never per second (idle budget 3 %). `useDerived('hud', ..., { deps: [heroId] })` is **not** `live`.

### 2.3 Bottom bar (`TimerBar` inside `app-header`, fixed, 44 high)

Markup changes to `TimerBar.tsx` are wrappers and class hooks only, no behaviour: wrap the mode `Select` in `<div class="pq-mode">`; replace the inline `maxWidth: 360` of `NodePicker` by a class; replace the inline `width: 150` of the custom field by a class; reorder the DOM to Start or Switch, node picker, elapsed block, mode (and the custom length), Resume, Pause, Stop, [countdown meter], dialogs, so that focus follows the picture (section 4). The goal chips are rendered by `ShellFrame` next to `timer-bar`, not by `TimerBar`.

| Control | Spec | Data and behaviour |
|---|---|---|
| Start or Switch `timer-start` | Large button (32 high, yellow frame, `--accent` fill, ink text, hourglass 20 at the left, `Start` in PQ Head over `practice` in PQ Text, a play triangle 8 at the right). While a timer exists it is a **secondary** button of the same size reading `Switch here` (PQ Text) | label `timer.bar.start` or `bar.switch`, new sub-label `bar.startSub`; disabled when `!canStart || sameNode`; disabled = dither over the fill |
| Node chip | small window, visible label `What are you practicing?` (`bar.node`, PQ Text silver), combobox field below (14 high, PQ Text, hand sprite is not used here), placeholder `Search goals`; empty goal list: placeholder `bar.nodeNone` (`Add a goal to start the timer`, a key that exists and is unused today) | `NodePicker` + `usePickerItems()`; selection rules unchanged (picked, running node, `prefs.lastNodeId`, first item) |
| Picker list | `ComboBox placement="up"`: the `listbox` opens **upward**, anchored to the chip's left edge, 280 art px wide at Full (200 at Medium), at most 8 rows of 14 visible then a pixel scrollbar; rows show the path text (` > ` separators), the active row has the `--band` fill, white text and the hand sprite; recents come first because the data already orders them (no new marker); `No matches` row when empty | filtering NFKC and case-insensitive over label and hint, arrows, Enter, Esc, blur closing: all unchanged. Long paths truncate in the field with `title`; the listbox rows truncate too and the active row shows its full path in a one-line tooltip above the list |
| Elapsed block | label (PQ Text silver, 8): `Elapsed`, `Time left`, `Past goal` or `Paused` (short keys; the long sentence `Elapsed time · Practicing` stays in the group's `aria-label` and `title`); clock `timer-elapsed` in PQ Head (16), `H:MM:SS` from one hour (`clock()`); strip (2 high) under the clock only while a countdown runs | `shown` as today; clock colour: idle silver, running yellow, paused white; `data-seconds` and no `aria-live` kept; `ProgressBar variant="strip"` (10 blocks of 3 plus 1 gap, 39 wide) named `Countdown progress` (`aria-valuemax`, `aria-valuenow` as today, exactly one such progressbar) |
| Mode `timer-mode` | the native `<select>` stays (R3): `appearance: none`, `opacity: 0`, covering the whole control, so mouse, keyboard, `selectOptions` and Playwright `selectOption` keep working. The visible **face** (aria-hidden) shows icon (stopwatch for `sw`, hourglass for a countdown) and a short text: `Stopwatch`, `25 min`, `Custom` | options and values unchanged (`sw`, 15, 25, 45, 60, 90, `custom`); the label `Mode` is visually hidden by the skin; the native popup list is dark through `color-scheme: dark` and cannot be pixel styled (accepted, DESIGN-SYSTEM 5.4); focus ring on the face via `:focus-within` |
| Countdown length `timer-custom` | when the mode is `custom` a small panel (`pq-pop`, 150 art px wide, `role="group"`, `aria-label` `Countdown length`) opens **above** the mode control and focuses `duration-input`; it holds the existing `DurationField` (`duration-input`, `duration-unit`, `duration-echo`, `duration-hint`, error `role="alert"`); Esc or a click outside closes it (the value stays), clicking the mode face reopens it; Start stays disabled while the length is empty | `custom` state of `TimerBar`; max 720 min; the face text shows `{{n}} min` once a length exists |
| Pause or Resume `timer-pause` / `timer-resume` | two slots of 22 x 32: icon 14 above a PQ Text label (`Pause`, `Resume`, `Stop`). **Resume** (primary, yellow) takes the Pause slot while paused; `timer-pause` stays in the DOM, `hidden`, so ids and the disabled-while-idle assertion keep working | `useDispatch` calls unchanged; idle: Pause and Stop disabled (dither, `#566C86` label) |
| Stop `timer-stop` | secondary button with a square icon | disabled while idle |
| Goal chips | `role="group" aria-label="Next goals"`; three chips of 48 x 32 (Full): label (PQ Text silver, 8), value (PQ Head yellow, 16) such as `16 h`; non-interactive; `title` and `aria-label` carry the exact figure (`15 h 58 min of practice to Lv 17`) | `HudView.goals`: `nextLevelSec = hero.level.remainingSec`, `nextRankSec = hero.remainingToRankSec`, `nextItem`; values `formatHoursCeil` (`16 h`, `227 h`, `66 h`; a days item reads `14 days`); Master: the rank chip reads `Top rank`; no hero: chips show an em dash |

States of the bar:

| State | Start / Switch | Slot 1 | Stop | Clock and label | Strip | Notes |
|---|---|---|---|---|---|---|
| Idle, can start | `Start practice`, primary, enabled | Pause, disabled | disabled | `00:00` silver, `Elapsed` | hidden | node and mode editable |
| Idle, no goal yet | primary, disabled | Pause disabled | disabled | `00:00` | hidden | node placeholder `bar.nodeNone` |
| Idle, custom length empty | primary, disabled | | | | | panel open |
| Running, stopwatch | `Switch here`, secondary, disabled when the picked node is the running one | Pause, enabled | enabled | yellow, `Elapsed` | hidden | `bar.running` in the label's `aria-label` |
| Running, countdown | same | Pause | enabled | yellow, counts down, `Time left` | progress | |
| Running, goal passed | same | Pause | enabled | `clock(|total - live|)`, `Past goal` | full | the `Goal reached` dialog is open (2.4) |
| Paused (user, sleep or clock jump) | `Switch here` | **Resume** (primary) | enabled | white, static, `Paused`; the reason is in the label's `aria-label` | hidden | `bar.pausedSleep` and `bar.pausedGap` stay as long labels |
| Prompt due | as running | | | | | `Still practicing?` dialog on top |
| Readonly save | unchanged | | | | | the dispatch fails with the existing toast; no special look |

### 2.4 Timer dialogs

**Pixel dialog frame** (all `Dialog` and `ConfirmDialog` users; selectors start at `html[data-skin='pixel']` because dialogs render outside `#root`, R15): scrim is the 1 art px checkerboard of `--void` (the existing `var(--scrim)` token carries it); the scrim stays the **direct parent** of `role="dialog"` (the existing close-on-scrim test). Panel = window frame (3), title bar 14 high (icon 12, `h2` in PQ Text white on `--band`, a 12 x 12 close button with a pixel `×` and `aria-label` `Close dialog` as the first focusable), body padding 4, footer 18 high with right aligned buttons and a gap of 4. Widths `sm` 160, `md` 224 (the old `max-w-md`), `lg` 288 art px. Height: `max-height: calc(100% - 16 art px)` with the body scrolling inside (the old dialog had none). Body text uses `--font-read` (14 / 20, zh 14 / 24); any number in the body is plain text (messages are strings). Opening: two `steps()` frames of 120 ms, none under Reduce Motion. Focus, trap, Escape, `data-autofocus`, `aria-modal`, `aria-labelledby` and focus return are unchanged.

| Dialog (`testId`) | Title key | Icon | Width | Body | Buttons (ids) | Close, Esc |
|---|---|---|---|---|---|---|
| Still practicing? (`timer-prompt`) | `prompt.title` | hourglass | md | `prompt.body` with `clock(elapsed)` and the node title; a native `type="time"` field `Time you stopped` (`prompt-time`, `color-scheme: dark`) | `Keep going` primary, autofocus (`prompt-keep`); `Stop now` (`prompt-stop-now`); `Stop at 14:00` (`prompt-stop-at`, disabled until a valid time not before the start) | close and Esc keep the timer running |
| Goal reached (`timer-goal`) | `goal.title` | flag | sm | `goal.body` (`You hit your 25 minutes on {{node}}. Nice work.`) | `Keep going` primary, autofocus (`goal-keep`); `Stop` (`goal-stop`) | keep |
| Your computer slept (`timer-slept`) | `slept.title` | moon | md | `slept.body` | `Resume timer` primary, autofocus, only when paused for sleep (`slept-resume`); `OK` (`slept-ok`) | dismiss |
| We saved your time (`timer-recovered`) | `recovered.title` | floppy | md | `recovered.body` (`We saved 30 minutes of {{node}}.`) | `OK` primary, autofocus (`recovered-ok`) | dismiss |
| The timer stopped on its own (`timer-missing`) | `missing.title` | hourglass with a question mark | md | `missing.body` | `Add the missing time` primary, autofocus, opens the manual-entry dialog for that node (`missing-add`); `Not now` (`missing-dismiss`) | dismiss |

These five wordings are kept as they are (all are calm: `Goal reached`, `We saved your time`). Their order of precedence is the existing one: prompt, then goal, then notices.

### 2.5 Toasts and the celebration host

| Part | Spec |
|---|---|
| Toast region `toast-region` | `role="region"`, `aria-live="polite"`, `aria-label` `Notifications`; fixed at the right edge: `right: calc(var(--frame-right) + 4 * var(--px))`, `bottom: calc(var(--frame-bottom) + 4 * var(--px))`; stack grows upward, gap 2; at most 4 kept (`slice(-3)` plus the new one) |
| Toast `toast` | small window (outline and silver line, notch 1, no bevel), 96 to 192 art px wide, 1 to 2 lines of PQ Text (messages over 80 characters switch to the reading sans); left: a 16 art px **shape** by `data-tone`: info = circle with an `i`, success = check mark, error = triangle with `!` (three shapes, not three colours); `data-tone` is styled for the first time. Right: `Undo` (`toast-undo`, yellow, underlined, 12 high hit area) and a 12 x 12 pixel `×` (`aria-label` `Dismiss`). Life 5 s, 6 s with Undo (`UNDO_MS`), unchanged |
| Appear | two `steps()` frames of 90 ms; removal is instant; none under Reduce Motion |
| Celebration host `celebration-host` | `role="region"`, `aria-label` `Celebrations`, `pointer-events: none` with auto children; `top: calc(var(--frame-top) + 4 * var(--px))`, `right: calc(var(--frame-right) + 4 * var(--px))`, max width 192; it may overlap `main` but never the HUD or the bar; z order: toast 60, celebration 55, dialog 50, listbox and popovers 40 |

### 2.6 Header slots and dialog hosts

`HeaderSlots` keeps rendering the glob-discovered `features/*/header.tsx` modules sorted by path inside `<div data-testid="header-slots">`; the pixel frame styles that container `display: contents` so each module's windows are direct HUD cells in this order: streak, Rest Tokens, Steam LED. `ChainBadge` (`chain-badge`) becomes a `display: contents` wrapper around `StreakEmblem` and `RestTokens`, so `chain-badge` still contains `chain-days` and three `rest-pip` (`home.test.tsx` 68 to 72). `DialogHosts` (`dialog-hosts`) is unchanged: each host mounts one pixel dialog. A feature that adds a slot later appears right of the LED and wraps to a second HUD row at Full only if the row is full (not expected).

### 2.7 Shell level loading, error and empty states

| State | Spec |
|---|---|
| `core-loading` (before the first snapshot; `applyAppearance` has not run) | an empty `aria-busy` div on the `--paper` background with a static 16 art px hourglass drawn by a data-URI background (no animation, no fonts) |
| `page-loading` (Suspense fallback, `role="status"`) | a 96 x 24 window centred in `main`: hourglass 12 and the text `Loading` (`common:app.loading`) |
| `error-boundary` | window with a rose `!` triangle, `h2` `Something went wrong on this page.`, a reading-sans body, primary `Try again` and the `Back to Home` link (`border-line-strong` stays in the source, A11Y-04). The full screen (tent sprite, the app-level boundary, `bridge-missing`, error toasts) is specified in `error-boundary.md`; empty and first-run states are listed in `empty-states.md` |
| `bridge-missing` | unchanged (English only, inline styles, release builds only) |
| Empty profile (first run, no live mastery) | HUD: portrait silhouette, hero window `No mastery yet` and `Start one and your level shows up here.`, Practice `Lv 0` and `0.0 h`, no mastery slots, streak `No chain yet`, tents `0/3`, LED as usual; bar: Start disabled, chips show an em dash; menu complete (every route stays reachable) |

## 3. States and function coverage

| State | What the shell does |
|---|---|
| First run, empty profile | see 2.7; Home redirects to `#/onboarding`; the menu and the bar are present and inert where they need a goal |
| Loading | `core-loading`, then `page-loading` for lazy routes (2.7) |
| Error | `error-boundary` per route (resets on navigation); the HUD and the bar stay usable |
| Long text | node and mastery titles truncate with `title`; numbers never truncate; the hero line drops its parenthesis first (2.2); zh paragraphs use the reading sans at 14 / 24; windows size to their content in whole art px steps |
| Chinese | menu labels 2 to 4 characters; `Lv` stays Latin; the goal chip labels `下一等级`, `下一段位`, `下一件成就` fit 48 art px (4 to 5 characters of 12 CSS px); `最长 24 天` fits the streak window; IME safety: Enter and Escape are ignored while composing everywhere (`isComposing`); headings and names in Chinese are the bundled sans (PQ Head), chrome text is Fusion Pixel 12, and Head and Display text never wraps inside a row (`nowrap`, the container clips) |
| Archived hero or slot | silver text, dither over the portrait, `Archived` instead of the to-go line; the node picker never lists nodes of an archived mastery, so Start cannot begin there (existing rule) |
| Timer states | 2.3 table; the HUD never changes while practising (celebrations wait, `CelebrationHost` rule) |
| Window hidden | `html[data-hidden="1"]` pauses CSS animation (`.pq-anim { animation-play-state: paused }`); nothing polls |
| Save newer than the app (`useReadonly`) | no new chrome; mutating controls are already disabled by their features |

**Every existing function and where it lives now**

| Function today | Now |
|---|---|
| Eight sections reachable (sidebar) | menu window, same order, same links; digits 1 to 8; the rail at Compact |
| `Honest`, `About`, `Onboarding`, `Results` (not in the menu) | unchanged routes; reachable by their existing links (Settings, Achievements, Home first run, the celebration host) |
| Timer reachable from every screen, one click | bottom bar on every route; Space |
| Pick the goal to practise (searchable, full path, recents) | node chip combobox opening upward |
| Stopwatch, 15 / 25 / 45 / 60 / 90 min countdown, custom length | mode select (native) and the countdown length panel |
| Start, Switch here, Pause, Resume, Stop | Start or Switch, Pause or Resume slot, Stop |
| Countdown progress, elapsed or remaining, past the goal by | elapsed block and strip; short labels, long sentences in `aria-label` |
| Still practicing, Goal reached, slept, recovered, missing time | five pixel dialogs, same ids and buttons |
| Chain flame, days, Rest Token pips | streak and Rest Token windows |
| Steam status dot with accessible name | LED link |
| Celebrations (toast, banner, ceremony) | `celebration-host` position and the dialog frame |
| Toasts with Undo | toast region above the bar |
| Dialog hosts (plan, benchmark, log, new mastery) | unchanged hosts, pixel dialog frame |
| UI scale, language, theme, Reduce Motion | `applyAppearance` and the grain engine (DESIGN-SYSTEM 2.2); the theme select is disabled with a hint under a dark-only skin |

## 4. Interactions

**Focus order** (DOM order = tab order = reading order; the grid places the pieces visually): sr-only `h1` (not focusable); `Skip to the page` button (visible only while focused, drawn over the portrait); menu (**one** Tab stop: the current link, or the first link on routes that have no menu entry); HUD links in visual order (portrait, mastery slot A, slot B or `More masteries`, Steam LED); bottom bar in visual order (Start or Switch, node field, mode select, the countdown length panel when open, Resume or Pause, Stop); then `main` content; dialogs trap focus as today. `Skip to the page` is a `button` (not a hash link: the router owns the hash) that focuses `main` (`tabIndex=-1`, no outline on programmatic focus). The `TimerBar` DOM order changes to Start, node picker, elapsed block, mode (and custom), Resume, Pause, Stop, countdown meter, dialogs so that focus follows the picture (today's order is node, mode, custom, elapsed, Resume, Start, Pause, Stop). Ids and behaviour do not change; only the classic skin's header row would show Start first, which is acceptable (open question 5).

| Key | Where | Action | Guard |
|---|---|---|---|
| Space | anywhere | start (idle), pause (running), resume (paused) | unchanged `takesSpace` list (input, textarea, select, button, link, summary, contenteditable, roles button link tab checkbox switch menuitem option combobox textbox treeitem row) **plus** `gridcell radio slider menuitemradio`, none while `[aria-modal="true"]` exists, never while composing (R10) |
| 1 to 8 | anywhere | go to menu entry n (`navigate`) | exactly the Space guard, no Ctrl, Alt, Meta or Shift, no auto-repeat, not while a `combobox` listbox is open |
| Up, Down | a menu link has focus | move to the previous or next link, wrapping | `preventDefault`; a roving `tabindex` (0 on the current, -1 on the rest) |
| Home, End | a menu link has focus | first or last link | |
| Enter | any link or button | native activation | |
| Esc | open `More masteries`, countdown length panel, picker list, a dialog, a tooltip | closes the topmost, returns focus to its trigger | a dialog stops propagation as today; never while composing |
| Cmd or Ctrl + N | mastery page only | add a sub-goal | unchanged |
| Tab, Shift+Tab | | order above | a dialog wraps inside |

Pointer: HUD windows show their full text as `title`; the Steam LED (a link, so it can take focus) uses the pixel `Tooltip` (new `placement`) on hover and focus and Esc hides it; the non-interactive Practice window and goal chips carry `title` and `aria-label` only. Every target is at least `--target` = max(12 art px, 24 CSS px) in both axes (WCAG 2.5.8; below `--ui-scale` 1 the CSS px operand wins, DESIGN-SYSTEM 2.1): menu rows are 98 x 28, the LED, the close buttons and the title bar buttons are 12 x 12 art px (grown to `--target` where needed), toast buttons are 12 high, the HUD links are 36 x 36 or larger.

Announcements are unchanged (`live-polite`, `live-assertive`; elapsed minutes at most once a minute; start, pause, stop). New: none. The shell never speaks the HUD numbers on every change; the groups carry `aria-label`s that are read when focus or a screen reader cursor reaches them.

## 5. Test ids

Kept, same element role: `app-header` (now also holds the HUD and the bar), `header-slots`, `dialog-hosts`, `nav-home`, `nav-plan`, `nav-masteries`, `nav-achievements`, `nav-stats`, `nav-benchmarks`, `nav-log`, `nav-settings`, `toast-region`, `toast`, `toast-undo`, `live-polite`, `live-assertive`, `error-boundary`, `page-loading`, `core-loading`, `bridge-missing`, `celebration-host`, `timer-bar`, `timer-node`, `timer-mode`, `timer-custom`, `timer-elapsed` (with `data-seconds`), `timer-start`, `timer-pause`, `timer-resume`, `timer-stop`, `timer-prompt`, `prompt-keep`, `prompt-stop-now`, `prompt-stop-at`, `prompt-time`, `timer-goal`, `goal-keep`, `goal-stop`, `timer-slept`, `slept-resume`, `slept-ok`, `timer-recovered`, `recovered-ok`, `timer-missing`, `missing-add`, `missing-dismiss`, `duration-input`, `duration-unit`, `duration-echo`, `duration-hint`, `progress-fill`, `chain-badge`, `chain-days`, `rest-pips`, `rest-pip` (with `data-full`), `steam-dot` (with `data-state`); `h1` with the app title; `main`; `nav` with `aria-label` `Main navigation` and eight `link`s in order; `data-ready` on `html`.

New (prefix `hud-` and `bar-` so they never collide with the page ids that Playwright locates strictly): `hud` (the HUD row), `hud-portrait`, `hud-hero`, `hud-xp`, `hud-practice`, `hud-mastery-<id>`, `hud-more`, `hud-more-panel`, `hud-today`, `menu-window`, `skip-main`, `bar-goals`, `goal-level`, `goal-rank`, `goal-item`, `bar-mode-face`, `bar-custom`, `bar-options` (Compact and Tight), `bar-strip`. Attributes: `data-tier` and `data-short` on `html`.

Constraints that bind: exactly one `<h1>`; `progressbar` count in the bar is one (`Countdown progress`) while a countdown runs, and the XP bar of the HUD is a second `progressbar` on every page, so tests that count all progressbars on a page must scope to their rows (the plan block and results path rows already do); `timer-node` stays an `input[role=combobox]` whose `.value` is the selected path; `timer-mode` stays a native `select` labelled `Mode`; `timer-elapsed` stays non-live with `clock()` text; `timer-start` reads `Start` idle and `Switch here` otherwise; `getByLabelText('Time you stopped')`; no `border-line` in the nine control files (A11Y-04); the CSP string is untouched (fonts, sprites and icon data are bundled; frames are data URIs).

## 6. Copy

The new namespace `hud` is added to `BAN_NAMESPACES` and `STRICT_NAMESPACES` in `tests/i18n/copyLint.ts` (the other screen files put their keys in their own namespaces `home`, `masteries`, `mastery`, `onboarding` and reuse `hud` and `common` entries). No banned word of BRIEF 6.1 appears (checked against: streak lost, don't break, hurry, last chance, falling behind, you failed, grind, missed, overdue; 断签, 最后机会, 限时, 落后, 失败了, 内卷, 错过, 逾期) and none of the forbidden zh glossary variants (自订 基准线 盆栽 诚实页 时间块 「 」). Plurals: English `_one` and `_other`, Simplified Chinese `_other` only. Quotes in zh are “ ”. `{{unit}}` is `common:unit.hours` (`h`, `小时`).

`common` (shared with `results.md`):

| Key | EN | ZH |
|---|---|---|
| `level.short` | Lv {{level}} | Lv {{level}} |
| `level.long` | Level {{level}} | 等级 {{level}} |
| `xp.unit` | XP | 点经验 |
| `xp.hint` | 1 XP is 1 minute of practice. | 1 点经验就是 1 分钟的练习。 |

`hud`:

| Key | EN | ZH |
|---|---|---|
| `skip` | Skip to the page | 跳到页面内容 |
| `menu.title` | Menu | 菜单 |
| `group` | Status | 状态 |
| `hero.open` | Open {{title}}: {{level}}, {{rank}} | 打开{{title}}：{{level}}，{{rank}} |
| `hero.none` | No mastery yet | 还没有目标 |
| `hero.noneHint` | Start one and your level shows up here. | 开始一个目标，你的等级就会显示在这里。 |
| `hero.line` | {{into}}/{{span}} {{unit}} to Lv {{next}}: {{left}} {{unit}} | {{into}}/{{span}} {{unit}}，距 Lv {{next}} 还差 {{left}} {{unit}} |
| `hero.xp` | ({{done}} / {{total}} {{xp}}) | （{{done}} / {{total}} {{xp}}） |
| `hero.xpBar` | Level {{level}}: {{done}} of {{total}} XP | 等级 {{level}}：{{done}} / {{total}} 点经验 |
| `hero.pip_one` | 1 pip = {{count}} {{unit}} | (zh has no `_one`) |
| `hero.pip_other` | 1 pip = {{count}} {{unit}} | 1 格 = {{count}} {{unit}} |
| `hero.label` | {{title}}, {{level}}, {{rank}}. {{line}} | {{title}}，{{level}}，{{rank}}。{{line}} |
| `practice.title` | Practice Lv {{level}} | 练习等级 {{level}} |
| `practice.allTime` | all time | 累计 |
| `practice.help` | All your practice added up, prior experience included. Level is the square root of the hours, rounded down. | 你全部的练习小时加在一起，含已有经验。等级是小时数的平方根，向下取整。 |
| `others.more` | More masteries | 更多目标 |
| `others.moreCount_one` | {{count}} more mastery | (zh has no `_one`) |
| `others.moreCount_other` | {{count}} more masteries | 另有 {{count}} 个目标 |
| `others.toRank` | {{time}} to {{rank}} | 距{{rank}}还差 {{time}} |
| `streak.best` | Best: {{count}} | 最长 {{count}} 天 |
| `today.title` | Today | 今天 |
| `today.of` | {{done}} of {{target}} | {{done}} / {{target}} |
| `today.met` | Daily target met | 今日目标达成 |
| `today.left` | {{left}} to go | 还差 {{left}} |
| `today.bonus` | +{{bonus}} extra | 多练 {{bonus}} |
| `goals.label` | Next goals | 接下来的目标 |
| `goals.level` | Next level | 下一等级 |
| `goals.rank` | Next rank | 下一段位 |
| `goals.item` | Next item | 下一件成就 |
| `goals.levelTip` | {{time}} of practice to Lv {{next}} | 再练 {{time}}，升到 Lv {{next}} |
| `goals.rankTip` | {{time}} of practice to {{rank}} | 再练 {{time}}，到达{{rank}} |
| `goals.itemTip` | {{name}}: {{time}} to go | {{name}}：还差 {{time}} |
| `goals.top` | Top rank | 已到最高段位 |
| `goals.none` | Nothing next | 暂时没有下一件 |
| `options.open` | Practice options | 练习选项 |

`timer` (additions; the old long strings stay and are used for `aria-label` and `title`):

| Key | EN | ZH |
|---|---|---|
| `bar.startSub` | practice | 练习 |
| `bar.elapsedShort` | Elapsed | 已用 |
| `bar.remainingShort` | Time left | 剩余 |
| `bar.overShort` | Past goal | 超出目标 |
| `bar.pausedShort` | Paused | 已暂停 |
| `bar.modeMinutesShort` | {{count}} min | {{count}} 分钟 |
| `bar.modeCustomShort` | Custom | 自定义 |
| `bar.customOpen` | Set the countdown length | 设置倒计时长度 |

Existing keys reused unchanged: `nav:nav.*`, `home:home.chain.days|none|flame`, `home:home.tokens.label|summary`, `home:home.ring.label`, `home:home.masteries.open|top`, `settings:settings.steam.dot.*`, `timer:bar.*`, `timer:prompt.*|goal.*|slept.*|recovered.*|missing.*`, `common:dialog.close`, `common:toast.*`, `common:app.loading`, `common:error.*`. `timer:bar.nodeNone` ("Add a goal to start the timer") is used for the first time.

## 7. Motion and Reduce Motion

| Moment | Normal | Reduce Motion |
|---|---|---|
| Shell chrome, menu, HUD, bar | **no animation**; pressed buttons shift 1 art px instantly | same |
| Campfire flame (Home only) | 3 frames, `steps(3)`, 1.5 s loop (2 fps), `.pq-anim`, paused while `html[data-hidden="1"]` | frame 1 is the base style and the animation does not use `fill-mode: forwards` or `both`; the blanket `0.01ms` rule then leaves frame 1 |
| Dialog open | two `steps()` frames, 120 ms | none |
| Toast appear | two `steps()` frames, 90 ms | none |
| Popovers (`More masteries`, countdown length) | none | none |
| Clock tick | the existing 1 s `setInterval`, only while running | same (a number changing once a second is not an animation) |
| Star backdrop (wide windows) | drawn once | same |

No `requestAnimationFrame` loop exists at idle. The only timers are the 1 Hz clock while a timer runs and the flame. Idle CPU target: at or below the 0.57 % of `docs/dev/PERF.md` plus the flame; to be measured (needs a run). At most one large luminance change per second: none occurs.

## 8. Skin components

Used here: `ShellFrame` (grid, menu window, HUD layout, Today window, bar placement, stage), `Panel` (HUD windows and chips, popovers, dialogs; `level="none"` for HUD windows), `Icon` (`nav.*`, `ui.pause|stop|play|close`, `mode.stopwatch|hourglass`, `dialog.*`), `MasteryPortrait` (`hud`), `StreakEmblem` (`hud`), `RestTokens` (`hud`). Primitives restyled by the skin layer, DOM kept: `Button`, `Select`, `ComboBox` (`placement`), `DurationField`, `Field`, `ProgressBar` (variants `pips`, `blocks`, `strip`), `Dialog`, `ConfirmDialog`, `Toast`, `Tooltip` (`placement`), `Tabs`. Without a pixel part the fallback parts render a text and table version (`SKINS.md` 4.3): the HUD becomes a `<dl>` of the same numbers, so the shell works with tokens and fonts only.

Rollout: phase 1 builds `ShellFrame`, the bar styling and the dialog frame (page edits: none beyond the `TimerBar` wrappers and the DOM order of 4); phase 2 adds `hudView` and the HUD windows; the icons (`nav.*` at 24 and 20, five hand-drawn 12 x 12 glyphs: stopwatch, hourglass, pause, stop, play) and the portrait outfits come from the sprite work of DESIGN-SYSTEM 6.

A later skin (Summit, Card Album, Guild Forge) replaces `ShellFrame`, `Panel` and the three HUD parts; it keeps the section 5 ids, the focus order of 4 and the bar's controls (it may move the bar, as long as the elapsed clock, Start, Pause or Resume, Stop, the node field and the mode select exist).

## 9. Open questions

1. **Level on rolled hours.** The HUD, the chips and every `Lv` use rolled seconds, which makes six strings false ("They raise your rank, nothing else": `log.json` en 40 and 66, zh 37 and 62, `onboarding.json` en 32, zh 30, `docs/dev/copy-deck.md` 28, and two tests: `onboarding.test.tsx` 218 and `log.test.tsx` 204). Recommended: change them to "rank and level". Confirm before the HUD is built.
2. **Hero mastery rule** (0, rule list) is a proposal: route, running timer, last node, first live root. Confirm, or ask for an explicit "pin this mastery" setting.
3. **Resolved (IMPLEMENTATION D8): `.pq-figs`.** The CSS-only class replaces the `Quantity` helper that an early `results.md` draft planned (it wrapped digits and broke own-text queries such as `getByText('1,000 h')`). No screen file plans `Quantity` any more; a figure is an element with the class `pq-figs`.
4. **Number format.** Fixed decimals (`0.0 h`) and spaced percent (`51.6 %`) change visible strings; `mastery.views.test.tsx` 15 uses `toHaveTextContent('0 h of 10,000 h')`, a substring match that `0.0 h of 10,000 h` still satisfies. No other pinned string was found for the new helpers; verify with a run.
5. **`TimerBar` DOM order** changes for both skins (Start first). Alternative: keep the old order and accept that focus zigzags in the pixel bar (not recommended, WCAG 2.4.3).
6. **Wide windows.** The 800 art px stage with a star backdrop is a proposal; the alternative is a fluid content column with scenes that repeat tiles. Needs a look at 1920 x 1080 and 2560 x 1440.
7. **Today window versus clock.** Dropped the clock of the sample; say if the product owner wants it (a 60 s timer paused while hidden).
8. **Menu icons at 20.** Medium needs the eight menu icons at 20 art px; the icon contact sheet covers 24 and 16 only.
9. **Mode face.** The overlay approach keeps the native select; if the lead prefers visible short option labels instead (`25 min` in the popup too) the `Select` change is smaller but loses the word "countdown" in the list.
10. **`HudView` shape** (A5): `streak`, `tokens`, `steam` of `SKINS.md` are not used by the pixel frame; remove them from `ShellFrameProps.hud` or keep them for skins that draw those windows themselves.
11. **Demo world.** Screenshots of this shell need a pinned `now`; the demo benchmark "Missed deadline" and the achievement text "can cover one missed day" contain a banned word and are not linted.
12. **Real run needed:** `size-adjust` baseline alignment of the digits-only family inside Electron at R = 1, 1.25 and 1.5; focus ring clipping inside the 3 + 3 art px of the bar; popover placement near the window edge; `opacity: 0` select with Playwright `selectOption` (actionability).
