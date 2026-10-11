# Pixel Quest HD: design system for the real app

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, written 2026-10-07 and revised the same day after an independent review (what was accepted, changed or rejected is in `IMPLEMENTATION.md`, section "Review decisions").
Companion: `SKINS.md` (skin contract). Maps this builds on: `maps/shell-ui.md`, `maps/pages-a.md`, `maps/pages-b.md`, `maps/data-visuals.md`, `maps/tests-tooling.md` (cited as R1 to R20 for the shell risks in `shell-ui.md` section 16).

Inputs: the chosen sample `../v2-proposals/D-pixel-quest/` (three PNGs, `notes.md`), its spec `../v2-proposals/specs/D-pixel-quest.md`, `TOOLKIT.md`, `BRIEF.md` (section 6 constraints are binding and are restated in section 1).

Vocabulary used throughout: **art pixel** (one square of a sprite, window edge or meter pip), **font pixel** (one square of a pixel font's own grid), **CSS px**, **m** (the integer pixel tier, section 2). Sizes written "N art px" mean N x 2 CSS px at tier 1.

## 中文摘要

- **颗粒**：美术像素从示例的 4 个 CSS 像素缩小到 **2 个 CSS 像素**（100% 缩放、1x 屏），精灵按 2 倍分辨率重画，同样的屏幕尺寸里像素数是示例的 4 倍。西文和数字的字体像素是 **1 个 CSS 像素**（比美术像素再细一倍），所以字更清楚。
- **字体**：数字和英文用 Jersey 10/15/20/25（每个字体按自己的像素网格取整数倍），中文正文用 Fusion Pixel 12px（OFL，已验证覆盖本应用用到的全部 668 个汉字和 14 个标点，并有测试守住）。**中文的标题和大字（Head、Display）改用已打包的 Noto Sans SC 600**，数字和英文仍是 Jersey：没有 24px 以上的像素汉字，Fusion 放大 2 到 3 倍的颗粒和美术一样粗甚至更粗（对比图 `font-tests/08-chinese-display.png`；要不要改回像素版由老板在检查点 1 决定）。中文引号、破折号、省略号用 Fusion 的全角字形。长段落（诚实页、关于、设置说明、日志备注）用已打包的 Inter / Noto Sans SC；新增“易读文字”开关把所有像素字换成无衬线。示例里的 Pixelify Sans 会把 3、5、8 画糊（实测），已淘汰。
- **数字排版**：数字比单位大一号（Jersey 15 对 Jersey 10），靠 CSS 类 `.pq-figs` 和只含数字的字体族 `PQ Num` 实现，不往 DOM 里加 `<span>`；带数字的行一律 20 CSS 像素高（实测：16 的行放不下 Jersey 15 的数字，会冒出 2 像素，在固定高度的框里被切掉）；小时、百分比、经验值的写法见 3.3 的规则表，不再混用。
- **缩放**：像素皮肤自己管 UI 缩放（一个所有者），把 `S x 屏幕缩放` 取整成 1x/2x/3x/4x 档，保证每个字体像素和美术像素都是整数个设备像素；Electron 的 zoom 对像素皮肤固定为 1。引擎同时给出“保真度” `e = m / (S x R)`，低于 0.9（文字比系统要求的小 10% 以上）时设置页建议打开“易读文字”。Windows 150% 的 1280x800 窗口是中等布局（480 艺术像素），表见 2.2、2.3，老板在检查点 2 看全屏截图。
- **配色**：沿用示例的深海军蓝 JRPG 色板，只补三处：`paper-sunken` 用更深的 #12131F，`danger` 用玫红 #FF8FA3（原橙色/红色在海军蓝上过不了 4.5:1），按钮悬停/按下用 #4262CF/#2B469C。全部门槛令牌已实测通过。
- **组件**：窗口边框用 9 宫格 SVG（`border-image`，缺角、斜边、描边都画在 11x11 的小图里），分段条用 CSS 遮罩（保持 `progress-fill` 的 DOM 不变），原生 `<select>` 保留。
- **图标和精灵**：game-icons 的 SVG 在构建时用已有的 `@resvg/resvg-js` 栅格化成位图并生成 TS 模块（脚本原型和 24/32 像素对照图已做）；英雄、篝火、帐篷、12 个区域、物品边框用手工矩阵，其余自动。
- **皮肤**：设备偏好 `skin`（默认 `pixel`），`html[data-skin]` 令牌，`SkinProvider` 加 15 个皮肤部件，详见 `SKINS.md`。
- **点击目标**：每个可点击控件在两个方向上至少 `--target` = max(12 艺术像素, 24 CSS 像素)；缩放低于 1 时（Windows 125%、150% 配合 80% 预设）12 艺术像素不到 24 CSS 像素，所以取较大者（WCAG 2.5.8）。

## 0. Decisions at a glance

| Question | Decision | Evidence |
|---|---|---|
| Grain | **1 art pixel = 2 CSS px** at UI scale 100% on a 1x display (sample: 4). Text is drawn at **1 CSS px per font pixel**, so type is twice as fine as the art. Sprites are redrawn at 2x resolution (same on-screen size, 4x the pixels). | `grain-tests/kit-sheet.png`, `grain-tests/icons-contact.png` |
| Scale | The pixel skins own UI scale: tier `m = clamp(round(S x R), 1, 4)` (S = UI scale, R = display scale), `--ui-scale = m / R`, art pixel = `2m` device pixels, text pixel = `m` device pixels. Electron zoom is pinned to 1 for pixel skins (fixes the double application, R1). One factor, not two (section 2.2); `fidelity = m / (S x R)` tells Settings when to suggest Readable text. | `font-tests/05-scale-r*.png`, the table in 2.2 |
| Numbers | Digits, English and "units" in **Jersey** (10/15/20/25, tabular, each on its own pixel grid); figures one step larger than their unit through the CSS class `.pq-figs` (family `PQ Num`, digits only, 20 px line); mixed case, no all-caps labels; one number-rule table (section 3.3). | `font-tests/01-numbers.png`, `04-before-after.png`, `07-figs.png` |
| Chinese | Chrome text in **Fusion Pixel 12 px (zh_hans)**, composite with Jersey for Latin. **Head and Display Chinese in the bundled Noto Sans SC 600** (no pixel face above 12 px; Fusion at x2 and x3 is as coarse as the art or coarser), digits stay Jersey; quotes, dash and ellipsis from Fusion (`PQ Punct`). 668 of 668 used ideographs and 14 of 14 punctuation marks covered, guarded by a test (FNT-01). | `font-tests/02-chinese.png`, `03-pairing.png`, `08-chinese-display.png`, section 3.5 |
| Reading text | Paragraphs (three lines or 80+ characters) use the bundled **Inter / Noto Sans SC**; "Readable text" switches all pixel type to the sans. | `font-tests/06-reading.png` |
| Palette | Sample palette kept; `paper-sunken` #12131F and `danger` #FF8FA3 added so every gate token passes on all three surfaces. | section 4, `tools/contrast.mjs` |
| Chrome | 9-slice SVG frames through `border-image` (3 art px chrome, 2 art px notch, hard 2 art px shadow); CSS masks for pips and blocks; native `select`, `input`, `button` stay. | `grain-tests/kit-sheet.png` |
| Targets | Every interactive control and hit area is at least `--target` = max(12 art px, 24 CSS px) wide and high (WCAG 2.5.8): 12 art px is 24 CSS px only while `--ui-scale` is 1 or more. | section 2.1, test SKN-16 |
| Pictures | Pure pixel grids rendered as **SVG path runs** (sprites up to 64 art px, icons, frames) and **canvas** (scenes, fog, mosaic). Icons: game-icons vendored and rasterised at build time with resvg. | section 2.4, section 6 |
| Skins | Pref `skin` (default `pixel`), `html[data-skin]` tokens, `SkinProvider`, 15 parts. v1 paper-and-ink returns as `classic`. | `SKINS.md` |

## 1. Constraints this system answers (BRIEF section 6, WCAG 2.2 AA)

| Constraint | Answer |
|---|---|
| Tone: celebrate at the end, never guilt, banned words | All new copy goes through the existing lint (add the new namespaces to `BAN_NAMESPACES` and `STRICT_NAMESPACES` in `tests/i18n/copyLint.ts`). Known hazards that will appear in pixel screenshots and must be fixed with the copy: demo benchmark title "Missed deadline" (`src/core/demo/titles.ts:51`), "A Rest Token can cover one missed day" (`src/shared/achievements.ts:65`); neither is scanned by copy lint today. No HP, hearts, gold, energy or game over anywhere (spec section 2). |
| Honest numbers | Every pixel picture is a stated function of real hours (section 5.9 lists the display rules: levels use truncated hours, "to go" rounds up, XP is whole minutes). Fog, outfits and regions are functions of rank only. |
| Contrast 4.5:1 text, 3:1 parts | Section 4 tables, measured with the repo's formula. Text never sits directly on a canvas or sprite: it sits on a solid chip so contrast is decidable (axe cannot resolve it over canvas). |
| Never colour alone | Tier = frame shape + 1 to 4 pips + metal; state = icon + text + colour; lit pips = filled, unlit = outlined; disabled = dither pattern; selected = band + hand cursor + `aria-current`. |
| Keyboard, focus | Cyan 2 art px ring with 1 art px gap (section 5.12); menu arrows, Enter and digits 1 to 8 guarded exactly like Space today (R10); minimum hit target `--target` = max(12 art px, 24 CSS px) (WCAG 2.5.8, section 2.1). |
| Reduce motion, near-zero idle CPU | One ambient animation (flame, 3 frames at 2 fps, CSS `steps()`); everything else is drawn once; `html[data-hidden]` pauses it; frame 1 is the base style (section 5.15). |
| Two languages, +30% text | Windows size to content in art px steps; zh chrome uses Fusion 12 px, zh headings the sans (3.3), zh paragraphs the sans at 14 / 24; numbers never truncate; Head and Display text never wraps inside a row (`nowrap`, the container clips) and two-line titles use `text-wrap: balance`. |
| Table alternative for every chart or picture | Every skin part renders its data table (`Table` toggle or `sr-only`), see `SKINS.md` sections 3.1 and 4.3. |
| UI scale 80 to 200% | Section 2.2 and 2.3. |
| No artist | Code-made art plus game-icons.net (CC BY 3.0) and OFL fonts; hand-authored matrices for hero, campfire, tent, regions and frames (section 6.3). |
| Every function kept | The bottom bar keeps the node picker, mode select with presets and custom length, resume, start, pause, stop; the HUD hides nothing that exists today (section 7). |

## 2. Grain, scale and pixel rendering

### 2.1 Constants

| Name | Value at tier 1, 1x display | Note |
|---|---|---|
| `--px` (art pixel) | **2px** (sample 4px) | `calc(2px * var(--ui-scale))`. Every layout dimension, sprite size, gap, border and shadow is a whole number of `--px`. |
| `--tpx` (font pixel) | **1px** | `calc(1px * var(--ui-scale))`. Font sizes are written in each font's own pixel grid (12 px per em for Fusion Pixel 12), then multiplied by `--ui-scale`. |
| Line heights | Text 16, Num 20, Head 32, Display 40 CSS px | multiples of 4 CSS px so lines land on art-pixel rows; a line that carries figures is 20 (10 art px), never 16 (3.3) |
| Frame | 3 art px chrome (outline, line, bevel) | 6 CSS px; the sample spent 12 |
| Rem | `16px * --ui-scale` | the existing `html { font-size: calc(16px * var(--ui-scale)) }` rule is kept, so every Tailwind spacing utility (multiples of 4 px at tier 1) is already a whole number of art pixels. |
| `--target` | **max(12 art px, 24px)**: `max(calc(12 * var(--px)), 24px)` | minimum width and height of every interactive control and hit area. 12 art px is 24 CSS px only at `--ui-scale` 1 or more; at 0.8 (R = 1.25) it is 19.2 and at 0.667 (R = 1.5 with the 80% preset) 16 CSS px, which fails WCAG 2.5.8, so the second operand wins. Frames stretch (the middle slice is a plain line), so a control may be larger than its art. |

Sample coordinates convert 1:1: the 1280 x 800 mockup is 640 x 400 art pixels; every sample position (multiples of 4 px) is a multiple of 2 art px, so the sample layout survives unchanged and only the resolution of the pictures rises.

**Exceptions to "everything on the 2 px grain", with reasons**

1. Text pixels are 1 CSS px (finer than the art). Jersey 10 at 1 CSS px per font pixel has a 10 px cap height, equal to a 14 px sans; at 2 CSS px per font pixel it would be 20 px, far too large for body text. No CJK pixel font exists below 12 px that stays legible (Fusion 10 and Ark 10 were tested and rejected, section 3.2). The ratio text:art stays exactly 1:2 at every tier.
2. The true-scale strip (273 of 10,000 h) is 1 art px high; nothing is thinner than 1 art px.
3. No exception for pictures: icons, scenes, fog, confetti and the hero are all on the 2 px grain (the sample drew all of them at 4 px).
4. Chinese headings: the CJK glyphs of `PQ Head` and `PQ Display` are the bundled Noto Sans SC 600 (smooth), because no pixel Chinese face exists above 12 px and Fusion at x2 or x3 is as coarse as the art or coarser (3.3). Digits and Latin in those roles stay Jersey on its own grid.

### 2.2 The grain engine (one owner for UI scale)

Today UI scale is applied twice: `--ui-scale` changes the root font size and `General.tsx` also calls Electron `setZoomFactor` (R1). Pixel art cannot survive both. Rule for pixel skins:

```
R   = window.devicePixelRatio, read with Electron zoom pinned to 1 (the OS display scale: 1, 1.25, 1.5, 2 ...)
S   = the UI scale preference (0.8 ... 2.0, presets 80 90 100 110 125 150 175 200 %)
m   = clamp(round(S * R), 1, 4)          // device pixels per font pixel; Math.round rounds .5 up
--ui-scale = m / R                       // so rem, --px and --tpx all become whole device pixels
art pixel  = 2m device px = 2m / R CSS px
```

* `m` is an integer, so every font pixel is `m` device pixels and every art pixel is `2m`: nothing is ever blurry and the 1:2 relation never changes.
* The engine lives in one pure function (`grainFor({ dpr, uiScale })`) used by `applyAppearance`; it re-runs on `resize` and on a `matchMedia('(resolution: Xdppx)')` change (moving the window to another monitor). Tests and screenshots force a tier with the dev/demo hash `grain=1|2|3` like `lang` and `theme` today.
* The player-facing setting stays "UI scale"; under a pixel skin the select shows the preset but the engine snaps it (a hint line explains: "Pixel skins draw at 1x, 2x or 3x pixel size"). When the snap makes the text smaller than asked (`fidelity < 0.9`, below) a second hint offers **Readable text**.
* Under **Readable text** the text is sized smoothly: `--text-scale = clamp(S, 0.8, 2)` while art and layout keep the integer tier. This is also the answer for players who need 125% or 175%: pixel type has two sizes per display, the sans has all of them.
* Below 100% (presets 80 and 90) the tier cannot drop under 1 (a font pixel smaller than a device pixel is unreadable). Those presets select the **compact density**: tier 1 pixels, one art px less padding, secondary HUD slots folded (section 7). Documented as a known limit.
* `Appearance.uiScale` keeps its meaning (the preference). Only `applyAppearance` writes a different `--ui-scale` for pixel skins; non-pixel skins write `S` as today. The clamp of `--ui-scale` to 0.8 to 2 in `appearance.ts` must be widened (m / R spans 0.5 to 4).

Result table, `m` for display scale R and preset S:

| R \ S | 80% | 90% | 100% | 110% | 125% | 150% | 175% | 200% |
|---|---|---|---|---|---|---|---|---|
| 1 | 1 | 1 | 1 | 1 | 1 | 2 | 2 | 2 |
| 1.25 | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 3 |
| 1.5 | 1 | 1 | 2 | 2 | 2 | 2 | 3 | 3 |
| 1.75 | 1 | 2 | 2 | 2 | 2 | 3 | 3 | 4 |
| 2 (macOS Retina) | 2 | 2 | 2 | 2 | 3 | 3 | 4 | 4 |
| 3 | 2 | 3 | 3 | 3 | 4 | 4 | 4 | 4 |

(`tools/grain-table.mjs` prints it.) **Evidence** (`font-tests/05-scale-r125.png`, `05-scale-r15.png`): at R = 1.25 and 1.5 the naive scheme (`font-size: 12px`, art pixel 2 CSS px) draws font pixels of 1.25 and 1.5 device pixels, which Chromium antialiases unevenly; the engine draws 1 and 2 device pixels and every stem is whole. Test page `05-scale-tiers.html` prints its own R, m and `--ui-scale`; these PNGs are cropped specimens, the whole screens are a checkpoint 2 deliverable.

**Fidelity.** `e = m / (S x R)` says how big the pixel text is compared with what the system and the preset ask for (1.00 exact, 0.80 means 20% smaller, 1.33 a third larger). `grainFor` returns it next to `m` and `--ui-scale`; below **0.9** Settings shows one hint under the UI scale select ("Pixel text is drawn smaller than your system asks. Readable text sizes it smoothly.") with the switch next to it; above 1.1 the text is larger than asked and the layout folds sooner. What a player gets at the default 100% preset (`tools/grain-table.mjs`; the window sizes are the 1280 x 800 default and the 960 x 640 minimum, in CSS px):

| R | m | `--ui-scale` | art px in CSS px | text vs the OS ask (e) | 1280 x 800 window | 960 x 640 window |
|---|---|---|---|---|---|---|
| 1 | 1 | 1.000 | 2.00 | 1.00 | 640 x 400 Full | 480 x 320 Medium |
| 1.25 | 1 | 0.800 | 1.60 | **0.80** (Readable text suggested) | 800 x 500 Full | 600 x 400 Full |
| 1.5 | 2 | 1.333 | 2.67 | 1.33 | **480 x 300 Medium** | **360 x 240 Compact** |
| 1.75 | 2 | 1.143 | 2.29 | 1.14 | 560 x 350 Medium | 420 x 280 Compact |
| 2 (macOS Retina) | 2 | 1.000 | 2.00 | 1.00 | 640 x 400 Full | 480 x 320 Medium |
| 3 | 3 | 1.000 | 2.00 | 1.00 | 640 x 400 Full | 480 x 320 Medium |

What it costs, in plain words: at R = 1 the presets 80 to 125% look identical and 150 to 200% are exactly twice the pixel size; at R = 1.25 the default tier is 20% smaller than the OS intends (crisp beats exact, and Readable text is the smooth answer); at R = 1.5, a very common Windows laptop setting (the reviewer called it the most common one; not measured here), whole-pixel text is a third larger than asked, so the default window is the **Medium** layout (HUD slots folded into "More masteries", goal chips numbers only, Today window hidden) and the minimum window is the **Compact** icon rail. The full Home and Achievements screens at R = 1.25 and 1.5 are the first thing checkpoint 2 shows the owner (IMPLEMENTATION R5a), at physical size.

**Why one factor and not two.** A review proposed decoupling the text factor `mText = round(S x R)` from the art factor `mArt = round(2 S R)` so that 150% keeps the Full layout (art pixel 3 device px, text pixel 2). Rejected, for two measurable reasons. First, every screen is laid out in art px with text lines of whole art px (a Text line is 16 CSS px = 8 art px, a Head line 32 = 16, a Display line 40 = 20) and the Jersey faces need those line heights: Jersey 10 ink (cap 10 plus descenders) is 12 px tall and wants 4 px of air, hence the 16 px Text line (measured, `07-figs.png`); an 8-art-px box holds only 12 text pixels at a 2:3 ratio, so consecutive lines would touch. The 1:2 ratio of text pixel to art pixel is what lets 17 screens share one set of coordinates. Second, at R = 1.25 the proposal gives `mText = 1` (still 0.8 of the ask) and `mArt = 3`, so the art grows 20% while the text stays small: the ratio becomes 1:3 and the text is smaller relative to the art than designed. The honest costs above are shown to the owner instead, and Readable text is the escape for any size the integer tiers cannot give.

### 2.3 Behaviour at 960 x 640 and at 80 to 200%

The window is measured in **art pixels** (`innerWidth * R / (2m)`), not CSS px. The engine writes `data-tier` on `<html>` (a resize listener, no polling):

| Art px wide | Tier name | Reached at (R = 1) | Shell |
|---|---|---|---|
| 576 and up | **Full** | 1280 x 800 at m = 1 (640 x 400 art px) | HUD with all slots, 104 art px menu with labels, bottom bar with node chip, elapsed, mode, pause and stop, three goal chips |
| 440 to 575 | **Medium** | 960 x 640 at m = 1 (480 x 320) | HUD folds Guitar and Japanese into one "More masteries" chip (a popover, keyboard reachable); goal chips shrink to numbers only; menu keeps labels |
| 300 to 439 | **Compact** | 1280 x 800 at m = 2 (320 x 200) | menu becomes a 32 art px icon rail (label as tooltip and `sr-only` text); HUD = portrait, hero window, streak; bottom bar = Start, elapsed, pause, stop; node chip and goal chips open from a "Practice options" button |
| under 300 | **Tight** | 960 x 640 at m = 2 (240 x 160), anything at m = 3 | single column; HUD = hero window and streak flame (24 art px high); bottom bar 28 art px high (Start and elapsed; the rest in the options popover); windows stack |

**Which tier a player actually gets** is the table of 2.2: Full at R = 1, 1.25, 2 and 3 for the 1280 x 800 window, Medium at 1.5, 1.75 and 2.5, and for the 960 x 640 minimum Medium at R = 1, 2 and 3 but Compact at 1.5 and 1.75. Medium and Compact are therefore not rare corner cases but the normal look on most Windows laptops, and every screen spec carries them (the `scr/*` Medium tables and the Compact rail).

`data-short` is set when the window is under 280 art px high: HUD becomes one row and the bottom bar shrinks. In every tier `<main>` is the only page scroller, windows scroll inside themselves when taller than the viewport (a pixel scrollbar, section 5.13), `Dialog` gets `max-height: calc(100% - 16 art px)` with an inner scroll (today it has none), and nothing is clipped: content that does not fit scrolls, it never shrinks below one font pixel per device pixel. Fixed-pixel scenes (camp 328 x 168 art px, overworld strip 524 x 124) are centred and never scaled; below their width they scroll horizontally inside their window (`overflow-x: auto`) with the same pixel scrollbar. This follows R17: the mockup coordinates are a reference, not a layout to port.

Layout rules that make this work: all sizes in `calc(N * var(--px))` or Tailwind rem spacing; fluid containers snap to the grid with `width: round(down, 100%, calc(var(--px) * 2))`; sprites are left or top aligned inside their window so a fractional centre never lands between device pixels; `main` has `padding-bottom` equal to the bottom bar height (`--bar-h`), the toast region sits at `bottom: calc(var(--bar-h) + 4 * var(--px))`, and the celebration host at `top: calc(var(--hud-h) + 4 * var(--px))` (R11). The frame defines `--hud-h` and `--bar-h` per tier.

### 2.4 How pixel art is rendered

Every picture is first a **pure grid** (rows of palette indices or letters) built by a pure function, so it is testable in jsdom (whose canvas is a no-op) and reusable by resvg for Steam art. Three renderers, chosen by size and dynamics:

| Renderer | Use | Why | Rules |
|---|---|---|---|
| **SVG path runs** (`PixelSprite`): one `<svg viewBox="0 0 W H" shape-rendering="crispEdges">` with one `<path>` per palette colour, `d` made of `M x y h w v1 h-w z` runs, `fill: var(--token)` | icons, item art, tier frames, hero, portrait, region tiles, hand cursor, pips that need their own colours, 9-slice frames | DOM-light (about 150 to 600 runs per 32 px sprite), crisp at any integer size, **repaints with no JavaScript when the skin or theme changes** (colours are CSS variables), assertable in tests (`d` strings), accessible (`role="img"` + title when meaningful, `aria-hidden` when decorative), resvg-compatible | Width and height are `calc(W * var(--px))`; never `transform: scale()`; no filters. Memoise the path strings per sprite. |
| **Canvas** (`PixelCanvas`): `<canvas width=W height=H>` drawn at logical resolution, CSS size `calc(W * var(--px))`, `image-rendering: pixelated` | scenes above about 4,000 art px (camp 328 x 168, overworld road, fog), the 100 x 100 mosaic, dithered backdrops | a 55,000-cell scene as SVG would be thousands of nodes; canvas is one bitmap (about 220 KB) drawn once | Draw in an effect only (react-hooks 7 forbids ref reads in render); seeded `rng` from `visuals/svg.ts` (never `Math.random`); read colours from CSS variables once and again on `data-skin`/`data-theme` change; guard `getContext` (jsdom) and `Path2D` (absent); never `getImageData` of file images (tainted under `file://`). Use only `fillRect`, so the existing `Ctx2D` test seam keeps working. |
| **CSS** | window chrome, buttons, fields, pips, blocks, scrollbars, dither scrim | no images, no JS | Only `--px` multiples; masks and gradients use `calc()` stops; no `border-radius`, no blurred shadows, no `opacity` fades. |

Integer sizing: because `--px` is a whole number of device pixels (section 2.2) every sprite is scaled by an exact integer. At fractional R the engine may produce `--px` such as 2.4 CSS px (R = 1.25, m = 3 over 2); Chromium stores layout in 1/64 px, so a run of 100 art pixels can drift by about one device pixel. Keep each sprite in a single element (so drift never shows inside a picture) and align neighbouring windows with grid gaps rather than hand-added offsets. **Needs a run** on a 125% Windows display.

Dither is the only way to fake a gradient or a fade: Bayer 4 x 4 at 25, 50 and 75% (`<pattern>` or a `repeating-conic-gradient` checker for 50%). The dialog scrim is a checkerboard of `--void` at 1 art px, not a translucent black. Disabled controls use the same checker over the control fill.

### 2.5 What changes for each existing visual module

`visuals/*` (bonsai, sigil, medal, flame, mosaic) are not edited: they stay as the `classic` skin parts and keep generating the Steam art with resvg. Pixel parts are new files (`SKINS.md` section 3). `usePalette` must also observe `data-skin` (R9) because the classic parts still read their palette from CSS variables.

## 3. Type system

### 3.1 How the fonts were tested

All pages are in `font-tests/` and were rendered with `node docs/design/v2-proposals/tools/render.mjs <page> --size WxH`, then looked at (PNG next to each page). Fonts live in `/tmp/iwbam-assets/fonts/` (`tools/fetch-assets.sh` restores every font below, verified; `tools/subset-fonts.py` writes the production subsets and `fusion-charset.txt`; setup in IMPLEMENTATION rule 8). Pages 02, 03, 04, 05, 07 and 08 render with `font-tests/pixel-fonts.css`, the single source of the production families; the exploratory composites of the first pass were removed from `fonts.css` because their names collided with the production ones.

| Page | What it shows |
|---|---|
| `01-numbers.html/png` | 15 candidate faces at 1:1 and 2:1: digits, look-alikes (5S 0O 1Il 2Z 6G 8B 3E) and real numbers: `273.0 h`, `1,020 / 1,980 XP`, `17/33`, `492 h 17 min`, `10/5/2026`, `LV 16`, `00:00`, `45/30`, `51.5 %` |
| `02-chinese.html/png` | real zh-CN UI strings (`首页 计划 目标 成就 统计 里程碑 练习记录 设置`, `连续练习 7 天`, `休息券 1 / 3 张`, `输入“钢琴”以确认`, dates) in Fusion Pixel 12 and 10, Ark Pixel 12, DotGothic16 and the v1 Noto Sans SC |
| `03-pairing.html/png` | the production roles (Text 12, Head 20, Display 28; Jersey + Fusion or the sans) in menu rows, HUD lines and headings, both languages, plus the narrow-row stress case that used to wrap one character per line |
| `04-before-after.html/png` | the same HUD strings in the sample's type recipe and in the new system |
| `05-scale-tiers.html` + `05-scale-r1/r125/r15/r2.png` | the grain engine at display scale 1, 1.25, 1.5, 2 against the naive scheme |
| `06-reading.html/png` | paragraphs in pixel type and in the bundled sans, both languages |
| `07-figs.html/png` | the `.pq-figs` digits trick measured at tiers 1 and 2: wrapped two-line hours, the HUD clip box, an ellipsis chip, table cells, stacked lines, a Chinese sentence, the no-op inside Head and Display, and the look-alike line `Il1 O0 AI Al` |
| `08-chinese-display.html/png` | Chinese chrome digits (plain, `.pq-figs`, Fusion's own), punctuation (plain versus `PQ Punct`), the Head role (production sans, pixel alternative, two rejected options) and banners at their real width (192 art px) |

### 3.2 Candidate verdicts

Grid = the unit all outline coordinates are a multiple of (`tools/font-metrics.py`): a face is crisp only at whole multiples of its pixel (px per em).

| Face (OFL) | Own pixel grid | Finding in `01`/`02` | Verdict |
|---|---|---|---|
| **Jersey 10** | 75/1400 em, 18.67 px per em, cap 10, x-height 8 | clear digits, `tnum` works, 0 and O share a shape (harmless in numbers), **capital I and lowercase l are the same outline** (known limit, below) | **Latin text and small numbers** |
| **Jersey 15** | 27 px per em, cap 15 | same family, finer | **numbers (one step above text)** |
| **Jersey 20** | 34 px per em, cap 20 | | **headlines, big numbers** |
| **Jersey 25** | 41 px per em, cap 25 | | **display numerals (level, timer)** |
| **Fusion Pixel 12 zh_hans** | 12 px per em, tabular digits | crisp, 1 px stems, strong strokes at 12 px; covers every character the app uses; Latin glyphs are thin and not used | **Chinese, plus ▸ ▾ ⚑ ● ■ ▲ ★ ♥ · × … —** |
| Fusion Pixel 10 | 10 px per em | dense and hard to read; covers all used characters | rejected (12 px is the floor for CJK) |
| Ark Pixel 12 | 12 px per em | **misses 6 used characters: 券 即 徽 热 然 紧** (券 is "Rest Token"); 95.4% of GB2312 level 1 | rejected |
| Ark Pixel 10 | 10 px per em | only 4,342 glyphs, 211 of 533 used zh-CN characters | rejected |
| DotGothic16 | no integer grid | Japanese forms; misses 172 of 533 used characters | rejected |
| Pixelify Sans (the sample's face) | no integer grid (upm 1000, gcd 1) | **at 16 px it prints 3, 5 and 8 alike** (`0128486789` for `0123456789`, 5 reads S); soft and uneven | rejected, reproduces the user's complaint (`04` left column) |
| Press Start 2P (the sample's LV face) | 8 px per em, wide 8 x 8 cells | digits clear but very wide and heavy | rejected; Jersey 25 does its job |
| Silkscreen (the sample's label face) | caps only | blocky small caps | rejected (mixed case wanted) |
| Tiny5, Micro 5 | 5 px caps | microscopic at 1:1, coarse at 2:1; Latin only | rejected |
| Departure Mono | 11 px per em, cap 8, monospaced | thin 1 px stems, wide tracking, no CJK, lacks ▸ ▾ ⚑ ✓ | rejected |
| VT323 | no integer grid | uneven at 1:1 | rejected |
| Handjet (variable) | 8160 upm | downloaded and measured, not rendered (non-integer grid) | not evaluated further |

`04-before-after.png` is the headline evidence: in the sample's recipe `492 h 17 min` reads "482 h 17" and `227 h` reads "287 h" (Pixelify at 28 px), and Jersey 10 at the sample's off-grid 20 px (1.07 of its pixel) shows `17/33` as `1)/33` with uneven strokes. In the new recipe every digit is distinct at 1:1 and numbers sit one size above their unit.
**Known limit, decided in the review.** In every Jersey size capital `I` and lowercase `l` are one outline (checked on the font files: identical glyph outlines in Jersey 10 and 15; `07-figs.png` section H shows all four sizes), and `0` and `O` are alike. Numbers are unaffected, but the demo's own mastery `AI` reads `Al`, and user-entered titles can hit it (`Illustration` is fine in context, an acronym is not). Fusion Pixel's Latin separates the two (serifed I) but is thin and 9 px tall, so it is not used for titles. Accepted for 1.0: the line `Il1 O0 AI Al` is part of the R1a specimen and checkpoint 1, the owner judges it, and if it matters the fix is a different Latin face for user-entered titles only (an R9 item), not a change of the type system.

### 3.3 The type system

Families are **composites**: one `@font-face` family per role holds the Jersey face for Latin letters, digits and the typographic punctuation (`unicode-range` Basic Latin, Latin-1 and the punctuation the UI prints). The CJK glyphs come from Fusion Pixel 12 in `PQ Text` and from the bundled Noto Sans SC in `PQ Head` and `PQ Display`; anything neither has (the infinity sign) falls to Noto Sans SC per glyph. `font-size` is written in the grid of the anchoring face, and `size-adjust` on the Jersey face puts Jersey on its own grid, so **one font-size gives crisp pixels for both scripts** wherever the CJK face is a pixel face. The production block is `font-tests/pixel-fonts.css` (the single source: pages 02, 03, 04, 05, 07 and 08 render with it and R1a vendors it); its core:

| Family | Latin face (px per em, size-adjust) | CJK face | font-size / line-height at tier 1 | Latin cap | Use |
|---|---|---|---|---|---|
| `PQ Text` | Jersey 10 (18.667, 155.5556%) | Fusion 12 x 1 | 12 / 16 | 10 | body chrome, labels, menu, buttons, table cells, chips, units |
| `PQ Num` | Jersey 15 (27, 225%), **digits and `% + , . : /` only** | none: everything else falls through to `PQ Text` | 12 / 20 | 15 | the figures of a line, only through `.pq-figs`: hours, XP, counts, dates, levels |
| `PQ Head` | Jersey 20 (34, 170%) | Noto Sans SC 600 | 20 / 32 | 20 | mastery name in the HUD, the elapsed clock, goal chip values, page headline, banner titles |
| `PQ Display` | Jersey 25 (41, 146.4286%) | Noto Sans SC 600 | 28 / 40 | 25 | the Level numeral, the Results stamp and delta |
| `PQ Punct` | none | Fusion 12: U+2014, U+2018 to U+201D, U+2026 | | | listed before `PQ Text` in the zh-CN stacks only (Jersey's range contains these code points and draws narrow Latin quotes and a baseline ellipsis, `02-chinese.png`) |
| `--font-read` | Inter Variable | Noto Sans SC Variable 500 | 14 / 20 (zh 14 / 24) | | paragraphs (3.4) |

At tier m every size above is multiplied by m (`calc(12px * var(--ui-scale))`) and so stays on the grid. All pixel text uses `font-synthesis: none` and `font-variant-numeric: tabular-nums` (Jersey has `tnum`; Fusion digits are already tabular). The app keeps `-webkit-font-smoothing: antialiased`; crispness comes from the integer grid, not from disabling smoothing. The pixel faces have a single weight: `font-medium` and `font-semibold` map to weight 400 and emphasis is colour (yellow numerals, white names, silver secondary); the Head and Display roles set weight 600, which only their sans CJK glyphs can use (`font-synthesis: none` stops a faux bold on Jersey). The ban list: no italics, no letter-spacing, no all-caps labels, no text-transform (the sample's caps labels were the least readable text in it).

**Figures without markup (`.pq-figs`).** The class sets `font-family: var(--font-figs)` and `line-height: var(--lh-figs)`. Every role redeclares both variables: Text points them at `PQ Num` and a 20 px line, Head and Display at their own family and line, so the class is a **no-op inside Head and Display** (their digits are already Jersey 20 and 25) and acts on 12 px elements only (`07-figs.png` section G). Digits and `% + , . : /` come from Jersey 15 (cap 15); letters, units, spaces and CJK stay in `PQ Text`, all in one text node: never wrap digits in a `<span>` (`getByText('1,000 h')` style queries match an element's own text). Set the class on elements that are mostly figures (clock, hours, levels, counts, dates, table cells, meter captions), never on prose or user text (a goal called "Exercise 3" keeps its small 3).

**Why the figures line is 20 px (measured, `07-figs.png`, Chromium).** The digits family has no space in its range, so it is never the primary font and the line box takes the metrics of `PQ Text`. Jersey 15 digits are 15 px tall; on the 16 px Text line their ink starts 2 px above the line box at tier 1 and 4 px at tier 2. They then collide with the line above when wrapped (cases A and E) and are clipped in clipped boxes such as the HUD line and ellipsis chips (cases B and C). At 20 px the ink spans 0 to 18 and nothing overhangs. **Rule: a line that carries figures is 10 art px high, never 8.** Because the HUD windows are 36 art px high they have no vertical padding (inner 30 art px: 14 + 6 + 10, `screens/shell.md` 2.2).

**Chinese in the roles.** (1) *Headings.* There is no pixel Chinese face above 12 px. Fusion Pixel 12 at x2 (Head) and x3 (Display) draws 2 and 3 CSS px per font pixel: as coarse as the art or coarser, and chunkier than the Latin line beside it (1 CSS px per pixel); a 36 px line also wrapped one character per line in narrow rows (the first `03-pairing`). Head and Display therefore take their CJK glyphs from the bundled Noto Sans SC at weight 600 (20 and 28 px, the sizes Readable text already uses) in every locale; digits, `Lv` and Latin stay Jersey 20 and 25. They never wrap inside a flex row (`white-space: nowrap; flex: none`, the container clips) and two-line titles (banners, ceremony, `results-line`) sit in a block with `text-wrap: balance`. Evidence: `08-chinese-display.png`. The pixel alternative (`PQ Head Pixel` and `PQ Display Pixel` in `pixel-fonts.css`, Fusion x2 and x3) is not shipped; the owner may pick it at checkpoint 1 and the swap is two family names in `fonts.css`. (2) *Digits.* Chrome strings that contain digits (`7 天`, `最长 24 天`, `1 / 3`, `273.0 小时`) carry `.pq-figs`, exactly like English: the plain Jersey 10 digits are 10 px tall beside 11 to 12 px ideographs and read small. Upgrading every zh digit through the Text family was measured and rejected: Jersey 15 digits would overhang every 16 px zh line by 2 px, and Fusion's own digits (tried, `08` section 1) are thin and worse. Prose and user text keep the plain digits. (3) *Punctuation.* `PQ Punct` gives the full-width quotes, dash and ellipsis; the middle dot `·` stays Jersey.

**Number display rules** (one table; the screen specs, the kit sheet and `04-before-after.png` follow it):

| Kind | Printed by | Rule | Demo world |
|---|---|---|---|
| Running total of hours on one goal, rolled or credited (HUD, cards, sheet, stats) | `formatHoursFixed(..., 1)` | always one decimal, never `273 h` (`formatHours` today drops the `.0`) | `273.0 h`, `234.5 h` |
| A duration of a day, a week, a session or the whole practice | `formatDuration` (existing) | hours and minutes, no decimals | `45 min`, `2 h 50 min`, `492 h 17 min` |
| Progress against a ceiling (Master line, Outline rows, sheet) | `formatHoursFixed` over the ceiling | `273.0 / 10,000 h`: spaces around the slash, thousands separator | `273.0 / 10,000 h` |
| Level and rank span, `into/span` | integers | `into` is floored, `span` exact, no spaces around the slash | `17/33 h` (level 16), `23/250 h` (rank) |
| A label printed beside a level | `formatHoursFloor(..., 1)` | truncates, never rounds (8.98 h is level 2; printing 9.0 beside Lv 2 looks wrong) | `Math: Drills 8.9 h, Lv 2`, `206.7 h` |
| To go | `formatHoursCeil(..., 0)`, one decimal where the line already shows one (the mastery slots) | rounds up, never says "done" early | `16 h to Lv 17` (15.97 h), `227 h`, `66 h`; `43.3 h to Practitioner` |
| XP | `xpMinutes` | whole minutes into the level, thousands separator, spaces around the slash | `1,022 / 1,980 XP` (the sample printed 1,020) |
| Percent | `formatPercentSpaced(..., 1)` from exact seconds | one decimal, a space before `%` (pips use whole hours, percent uses seconds) | `51.6 %`, `9.2 %`, `2.7 %` (the sample printed 51.5) |
| Dates | `formatDateNumeric` | locale numeric, in `PQ Text` | `10/5/2026` |
| Level label | `common:level.short` | `Lv 16` in both languages; the `aria-label` spells it out (`Level 16`, `等级 16`) | |

### 3.4 Pixel text versus reading text, and "Readable text"

Rule: **pixel type for chrome and short text, the bundled sans for paragraphs.** Pixel type: menu, HUD, buttons, tabs, labels, table cells, numbers, window titles, toasts, tooltips, achievement names and one-line descriptions, node names. Sans (`.pq-read`): anything of three lines or 80 characters and more: Honest and About pages, Settings help and hints, dialog bodies, onboarding explanations, Log notes, Plan notes, error messages. Route default: `settings`, `honest`, `about`, `log` pages set `data-read` on `<main>` so unmigrated paragraphs there are sans. **Evidence** (`06-reading.png`): English paragraphs in Jersey 10 stay readable for a few lines, but Chinese in Fusion 12 px is dense at paragraph length and Noto Sans SC 14 px is clearly easier.

**Readable text** (accessibility option, device pref `readableText`, default off, DOM `html[data-readable]`): every pixel family becomes Inter / Noto Sans SC at these sizes (px at tier 1, scaled by the smooth `--text-scale`): Text 14/20 (zh 14/24), Num 16/20 weight 600, Head 20/28 weight 600, Display 28/32 weight 600; weights restore (500, 600), `font-synthesis` is allowed again; art and layout stay on the integer tier. The same switch is the escape hatch for any skin (`SKINS.md`).

Tailwind bridge (skin layer, so the 117 `text-sm` and 83 `font-medium`/`font-semibold` sites need no edit): `text-xs`, `text-sm`, `text-base` -> `PQ Text`; `text-lg` -> `PQ Text` in `--accent` (window-title style); `text-xl` -> `PQ Head` (20 / 32, weight 600); `text-2xl` -> `PQ Display` (28 / 40, weight 600); `font-medium`, `font-semibold` -> `font-weight: 400` (each role also redeclares `--font-figs` and `--lh-figs`, 3.3). The `--text-*` theme variables are redeclared in the skin layer. `:lang(zh-CN) { line-height: 1.65 }` (un-layered, beats every utility today) is replaced by role line-heights (R7).

### 3.5 Chinese coverage (checked, not assumed)

`tools/collect-chars.mjs` gathered every non-ASCII character from `src/shared/locales/zh-CN/*.json` (19 files, 760 strings, 8,727 characters), the bilingual data (`src/shared/ranks.ts`, `achievementData.ts`, `achievements.ts`, `templates/*`, `src/core/demo/*` including `titles.ts`) and the English locale and renderer sources. `tools/check-zh-coverage.py` compared them with the fonts.

| Set | Distinct | Fusion Pixel 12 (full font) | Production subset |
|---|---|---|---|
| zh-CN locale CJK ideographs | 533 | 533 | 533 |
| bilingual data CJK ideographs | 357 (135 not in the locales) | 357 | 357 |
| **union used by the app** | **668** (all inside GB2312) | **668** | **668** |
| punctuation used in zh text: `· “ ” 、 。 《 》 （ ） ， ： ； ？ …` | 14 | 14 | 14 |
| English locale non-ASCII | 1 (`·`) | covered (Jersey has it too) | covered |

All 668 ideographs are inside GB2312, which Fusion Pixel 12 covers at 100% for level 1 (3,755) and 95.2% for level 2 (2,865 of 3,008). **Missing characters: none.** Characters a player types into a title that the subset lacks (outside GB2312, about 143 level-2 rarities and everything else) fall back **per glyph to Noto Sans SC**, which is already bundled and covers them; the mixed word is accepted for rare input. Ark Pixel 12 would have needed that fallback for 券 即 徽 热 然 紧, which are core words (休息券, 即时, 徽章, 热), hence the rejection.

Symbols the code prints (`maps/shell-ui.md` 5.3): `·` `×` `—` `…` `›` come from Jersey; `▸` `▾` `⚑` from Fusion; **`∞`** (DurationField) exists in neither and falls to Noto Sans SC (or becomes a pixel icon); `✓` and `→` are not used as text (done ticks and arrows are sprites). The `›` path separator and the `>` of picker paths stay text.
**Guard (review fix).** The census is a test as well as a one-off: `tools/subset-fonts.py` writes `fusion-charset.txt` (6,832 non-ASCII code points, 20.6 KB: the subset's real cmap), R1a vendors it next to the woff2 and `tests/skins/fonts.test.ts` (FNT-01) fails when a non-ASCII character of `src/shared/locales/{en,zh-CN}/*.json` or of the bilingual data modules is neither in the charset, nor in Jersey's range, nor on the allow-list (the infinity sign, which falls to Noto Sans SC on purpose). It runs every wave, so a new zh key with a rare character cannot silently fall back to Noto Sans SC in the middle of a word. Characters a player types are not covered by it (they fall back per glyph, accepted).

### 3.6 Files, size, licence, loading

| File (subset woff2, `tools/subset-fonts.py`) | Source | Subset size |
|---|---|---|
| `jersey-10-latin.woff2`, `jersey-15-latin.woff2`, `jersey-20-latin.woff2`, `jersey-25-latin.woff2` | google/fonts `ofl/jersey*` (TTF 78, 104, 129, 142 KB) | 4.3, 4.8, 5.0, 5.4 KB |
| `fusion-pixel-12-zh_hans-gb2312.woff2` | TakWolf/fusion-pixel-font 2026.09.25, `12px-proportional zh_hans` (928 KB woff2) | **223.5 KB** (GB2312 level 1 and 2, used characters, CJK punctuation, symbols) |
| `fusion-charset.txt` (test input, not loaded by the app) | written by `tools/subset-fonts.py` | 20.6 KB |

Total pixel type payload: **about 243 KB** (Noto Sans SC alone is 4.5 MB). Licences: all SIL OFL 1.1. None of the Jersey or Fusion notices declares a Reserved Font Name (checked), so subsetting is allowed; ship `OFL.txt` of Jersey and Fusion plus Fusion's `LICENSES/` (it bundles Ark Pixel, Cubic 11, Galmuri and Boutique Bitmap 9x9 notices). Vendor into `src/renderer/src/skins/pixel/assets/fonts/` (IMPLEMENTATION D1; no `package.json` edit, R18 and README convention 6), `font-display: block`, and keep `document.fonts.ready` in the `data-ready` gate (it already waits for it). Credits: add Jersey, Fusion Pixel Font and game-icons.net to `credits.ts` and rewrite `about.creditsIntro` (it says no third-party art ships; the About test pins only the existing names, which stay because Inter and Noto Sans SC remain in use).

## 4. Palette and contrast

Colours are 6-digit hex in all three token blocks (the contrast tests regex-parse `tokens.css`). Pixel Quest is **dark-only**: `data-theme="light"` and the system scheme resolve to the same values (all three blocks identical, `color-scheme: dark`), and the Settings theme select is disabled with a hint while a dark-only skin is active (R13). All ratios below come from `tools/contrast.mjs` (the formula of `tokens.contrast.test.ts`).

### 4.1 Tokens

| Token (existing name) | Value | Role |
|---|---|---|
| `--paper` | `#1A1C2C` Void | page and screen backdrop, inset fields |
| `--paper-raised` | `#29366F` Navy | window fill |
| `--paper-sunken` | `#12131F` Deep | pits: scroll tracks, switch off-state, inputs |
| `--ink` | `#F4F4F4` | main text |
| `--ink-soft` | `#94B0C2` Silver | secondary text, window inner line, unlit-pip outline |
| `--line` | `#333C57` Ink-blue | decorative only (1.54 on paper, must stay under 3) |
| `--line-strong` | `#94B0C2` | control boundaries |
| `--accent` / `--accent-ink` | `#FFCD75` Yellow / `#1A1C2C` | primary button, numerals, lit pips, active tab |
| `--jade` / `--jade-ink` | `#38B764` Green / `#A7F070` Lime | done and ON graphics / done text |
| `--gold` | `#FFCD75` | banner borders |
| `--focus` | `#73EFF7` Cyan | focus ring, links, bonus dots |
| `--danger` | **`#FF8FA3` Rose** | errors, delete (replaces orange and red, which fail) |
| `--vermilion` | `#EF7D57` Orange | flame and shield sprites; text only on `--paper` |
| `--shadow` | `calc(var(--px) * 2) calc(var(--px) * 2) 0 #1A1C2C` | hard shadow |
| `--scrim` | the checker pattern of section 2.4 | dialog backdrop |
| `--goal-1..8` | unchanged (Okabe-Ito, stored on nodes as hex) | swatches, mosaic |
| New, not gated: `--band` `#3B5DC9`, `--band-hover` `#4262CF`, `--band-pressed` `#2B469C`, `--band-hi` `#6C8BE6`, `--track` `#333C57`, `--cyan`, `--lime`, `--rose` | | selected/hover rows, button states, unlit pip fill |

Sprite palette (not text, not gated): the sample's 16 colours (Void, Navy, Silver, Yellow, Cyan, Orange, Red `#B13E53`, Lime, Green, Blue, Plum `#5D275D`, Slate `#566C86`, Ink-blue, Sky `#41A6F6`, Teal `#257179`, White) as `--pq-*` custom properties, plus the four tier ramps below. Painters read them by name so a skin swaps them.

### 4.2 Gate tokens on the three surfaces (all pass)

| Token | Hex | Need | Void | Navy | Deep |
|---|---|---|---|---|---|
| ink | #F4F4F4 | 4.5 | 15.32 | 10.31 | 16.77 |
| ink-soft | #94B0C2 | 4.5 | 7.42 | 5.00 | 8.12 |
| accent | #FFCD75 | 4.5 | 11.43 | 7.69 | 12.51 |
| danger | #FF8FA3 | 4.5 | 7.79 | 5.24 | 8.53 |
| jade-ink | #A7F070 | 4.5 | 12.31 | 8.29 | 13.47 |
| focus | #73EFF7 | 3 | 12.37 | 8.33 | 13.54 |
| jade | #38B764 | 3 | 6.52 | 4.39 | 7.14 |
| line-strong | #94B0C2 | 3 | 7.42 | 5.00 | 8.12 |

`accent-ink` on `accent` 11.43; `line` on paper 1.54 (decorative, must be below 3). The sample's orange fails on Navy (4.18), its red `#B13E53` fails everywhere (1.99 on Navy) and `#38B764` white text is 2.35: so **orange is text on Void only, red is sprite-only, green carries ink text (6.52) and never white**; candidates for danger were checked in `tools/contrast.mjs` (salmon `#FFA38A` 5.86 and coral `#FF9E9E` 5.74 on Navy also pass; rose was chosen to stay apart from the orange flame).

### 4.3 Text on fills and UI parts

| Pair | Ratio | Rule |
|---|---|---|
| white on `--band` (selected or hovered row) | 5.31 | **only white text on bands**; silver on `--band` is 2.57 and is forbidden (R5) |
| white on `--band-hover` / `--band-pressed` | 4.92 / 7.77 | secondary button states |
| ink on yellow / on yellow-hi `#FFEBB5` | 11.43 / 14.28 | primary button |
| ink on lime, on green, on cyan | 12.31, 6.52, 12.37 | done chips, status chips |
| rose on `--band` | 2.70 | **errors never sit on a band** |
| lit pip yellow vs unlit pip fill | 7.40 | |
| unlit pip outline silver vs Navy | 5.00 | unlit pips must keep the outline (the fill, `#333C57` on Navy, is 1.04) |
| window inner line silver vs Navy | 5.00 | the void outline (1.49) is decorative |
| focus cyan vs Navy / Void / band | 8.33 / 12.37 / 4.29 | cyan is never adjacent to a yellow fill: the button's void outline (11.43 against yellow) separates them |
| switch ON lime vs Navy / OFF outline silver vs Navy | 8.29 / 5.00 | the OFF fill (`slate`, 2.10) is not the identifier; the outline and knob position are |
| Steam LED green vs Void / Navy | 6.52 / 4.39 | graphic, plus a tooltip and `aria-label` |

### 4.4 States

| State | Treatment | Not colour alone because |
|---|---|---|
| Focus | 2 art px cyan outline, 1 art px offset | thickness and offset are the cue; WCAG 2.4.13 needs 2 CSS px |
| Hover | secondary button `--band-hover`; rows add a 1 art px `--band-hi` top edge; primary lightens to `#FFEBB5` | edge change |
| Pressed | content and frame shift 1 art px down-right, bevel inverted | movement |
| Disabled | checker dither over the fill (`--track` / `--paper-sunken`), text `#566C86` | pattern; disabled text is exempt from contrast |
| Selected | `--band` row, white text, pointing-hand cursor sprite, `aria-current` / `aria-selected` | sprite + attribute |
| Invalid | Rose outline, pixel "!" sprite, message text in Rose on Navy or Void | icon + text |
| Success / done | Lime text or check sprite | sprite |
| Archived | Silver text, dither overlay on the sprite | pattern + the word "Archived" |

### 4.5 Tier ramps (item frames, icons, outfits)

Four tones per ramp (highlight, light, base, shade) plus the Void outline. Tier is carried by **frame shape** (round, hexagon, shield, star), **1 to 4 corner pips** and the metal; the frame stroke uses the *light* tone, which is at least 4.18:1 on Navy for every tier.

| Tier | Highlight | Light | Base | Shade | Light on Void | Light on Navy |
|---|---|---|---|---|---|---|
| T1 bronze | #FFB38A | #EF7D57 | #B13E53 | #5D275D | 6.21 | 4.18 |
| T2 silver | #FFFFFF | #D3E1EA | #94B0C2 | #566C86 | 12.62 | 8.49 |
| T3 gold | #FFEBB5 | #FFCD75 | #EF7D57 | #B13E53 | 11.43 | 7.69 |
| T4 red-gold | #FFF6D8 | #FFD98A | #FFB84D | #B13E53 + 1 art px #B13E53 rim | 12.47 | 8.40 |

Luminance falls strictly from highlight to shade in every ramp (checked). Other ramps: `ui` (white icons: #FFFFFF, #D3E1EA, #94B0C2), `green` (done: #D8FFB0, #A7F070, #38B764), `outfit tiers` use the tier ramps by rank group (cloth = T1 palette, leather and mail = T2, plate = T3, gold = T4).

## 5. Components

Reference rendering: `grain-tests/kit-sheet.png` (generator `tools/kit-sheet.mjs`; the CSS in it is the CSS this section specifies). It draws the window chrome and title bars, all button states, tabs, fields, the error field, switches, XP pips, horizon blocks, item slots, badges, table rows, toast, tooltip, menu, HUD, bottom bar and a zh menu. **Not rendered yet**: dialog and scrim, day ring, scrollbars, region tiles, hero, campfire (specified here, to be checked when built). All sizes in art px; at tier 1 multiply by 2 for CSS px. Every component keeps the DOM, roles, test ids and keyboard behaviour listed in `maps/shell-ui.md` section 8 and 15; the pixel look is CSS, the skin layer and new parts.

### 5.1 Window chrome (9-slice at the new grain)

A frame is a tiny SVG (`shape-rendering="crispEdges"`, data URI) generated at boot from the palette, used as `border-image`. Generator (pure, tested by string equality): for slice size `S = 2c + 1` with `c = rings + notch`, for each pixel `(x, y)` with `r = S-1-x`, `b = S-1-y`:

```
depth = min(x, y, r, b, x+y-n, r+y-n, x+b-n, r+b-n)        // n = corner notch in art px
depth < 0 or depth >= rings  ->  transparent                 // the notch and the interior stay empty
depth 0 -> outline; 3-ring frame: 1 -> line, 2 -> bevel; 2-ring frame: 1 -> bevel   // bevel: highlight on the top and left ring pixels, shade on bottom and right
```

| Frame | Rings (outer to inner) | Notch | Border width | Slice |
|---|---|---|---|---|
| **window** | void outline, silver line, bevel `--band` / `--track` | 2 | 3 | 5 |
| button primary | void, bevel `#FFEBB5` / `#EF7D57` | 1 | 2 | 3 |
| button secondary | void, bevel `#6C8BE6` / `#2B469C` | 1 | 2 | 3 |
| button ghost / danger | silver or rose, bevel same colour | 1 | 2 | 3 |
| input | silver, inner shade `--paper` / `--track` | 0 | 2 | 2 |
| item slot | void, silver line, bevel `--track` / `--paper-sunken` | 1 | 3 | 4 |

```css
.pq-window {
  background: var(--paper-raised); background-clip: padding-box;
  border-style: solid; border-width: calc(3 * var(--px));
  border-image: var(--pq-frame-window) 5 / calc(5 * var(--px)) stretch;   /* data-URI svg from frames.ts */
  box-shadow: var(--shadow);                                              /* hard 2 art px */
}
```

The image holds chrome only (interior transparent) so the element's own background shows. Title bar (`.pq-title`): 11 art px high, `--band` fill with a 1 art px `--band-hi` top edge, text `PQ Text` white, right slot for a count or a `Table` button. Window padding 4 art px, gap between windows 4 art px. Window titles use the existing `Panel` title so the heading level stays a real `h2` or `h3`. **Evidence**: `kit-sheet.png` (windows, notched corners, hard shadow at the new grain). **Needs a run**: border-image SVG crispness under `file://` in the packaged app at R = 1.25.

### 5.2 Button

| Variant | Frame | Fill | Text | Height (art px) |
|---|---|---|---|---|
| primary | yellow | `--accent` | `--accent-ink` | md 14, lg 32 (Start practice) |
| secondary | blue | `--band` | white | md 14, sm 12 |
| ghost | silver | transparent | white | 14 |
| danger | rose | `--paper-sunken` | rose | 14 |
| disabled | slate | checker dither | `#566C86` | same |

Padding 4 art px, label `PQ Text`. Pressed shifts 1 art px (`transform: translate(var(--px), var(--px))`) and inverts the bevel. `Button` keeps `variant` and `size` props, `type="button"`, pass-through test ids; the four `variants` map to classes in the skin layer. The control-boundary test greps `ui/Button.tsx` for `border-line`: the skin never reintroduces it (boundaries come from the frame). Start practice (lg): hourglass sprite 24 art px left, "Start" in `PQ Head`, "practice" in `PQ Text`, play triangle right (sample, kit sheet).

### 5.3 Tabs

`role=tablist/tab/tabpanel` and roving arrows are unchanged. Tab 12 art px high (active 14, raised 2 art px, no bottom line), padding 4. Active: `--accent` fill, `--accent-ink` text, void outline; inactive: `--paper-sunken`, silver text, silver 1 art px outline. The active tab is a different **shape** (taller, filled), not only a different colour.

### 5.4 Fields, selects, switches

* Field (`Field`, `ComboBox`, `DurationField`, `TitleInput`): 14 art px high, `--paper-sunken` fill, silver frame, padding 3, caret `--accent` 1 art px wide, placeholder silver. Invalid: Rose frame, a 7 x 7 art px "!" sprite at the right, message below in Rose (`role="alert"` kept).
* `Select`: the **native `<select>` stays** (9 sites, RTL `selectOptions`, Playwright `selectOption`: R3), styled with `appearance: none`, the field frame and a 5 x 3 art px triangle sprite as background; `color-scheme: dark` makes the OS popup dark (it cannot be pixel-styled; accepted). `ComboBox` keeps its ARIA 1.2 listbox and gets a `placement` prop (`down`, `up`, `auto`) so the timer's node picker opens upward from the bottom bar (R11).
* Native `type="time"` and `type="date"` keep the field frame and `color-scheme: dark`.
* `Switch` (`role="switch"`): 18 x 10 art px track with 1 art px silver outline, 6 x 6 knob; **ON** = lime track, knob right with a 3 x 3 check pixel; **OFF** = deep track, hollow knob left. Hit area `--target` via padding (WCAG 2.5.8).

### 5.5 Dialog and scrim

`Dialog` keeps its portal, direct-parent scrim, `aria-modal`, focus trap, Escape and `data-autofocus`. Panel = window frame with a title bar, close button `--target` (12 x 12 art px at least) with a pixel ×, `max-height: calc(100% - 16 art px)` and an inner scroll (fixes the missing max-height), footer right-aligned. Scrim = the checker of section 2.4. Selectors start at `html[data-skin]` because dialogs render outside `#root` (R15). Open animation: none (or two `steps()` frames, 120 ms, off under Reduce Motion).

### 5.6 Toast

Small window (outline and line, notch 1, no bevel), 1 to 2 lines, tone sprite 16 art px: info = circle "i", success = check, error = triangle "!" (three shapes, not three colours); `data-tone` finally gets styled. Stack bottom-right at `bottom: calc(var(--bar-h) + 4 * var(--px))`. Undo link is `--accent` underlined; dismiss is a pixel ×. Appear in two `steps()` frames; `role=region`, `aria-live=polite` and ids unchanged.

### 5.7 Tooltip

`--paper-sunken` fill, 1 art px silver outline, 1 art px arrow, `PQ Text`, padding 2 x 4. New `placement` prop (default `auto`: flips up inside the bottom bar). The spec wants tooltips on the Steam LED and the "one more hour adds +3.0 %" hints (kit sheet shows both).

### 5.8 Segmented meters

All keep the pinned DOM: `ProgressBar` stays `role=progressbar` with `progress-fill` whose `style.width` is the percentage (R4); it gains optional `segments` and `variant` props that only set CSS variables, and the skin CSS draws the pattern with masks. A partial pip or block is just the fill clipped by the mask, so partial progress is honest by construction (51.5% of a level shows 17 whole pips and half of the 18th).

| Meter | Geometry (art px) | Notes |
|---|---|---|
| **XP pips** | pip 4 x 6, pitch 5 (pip + 1 gap), `--pips` = 2L + 1 (33 at Lv 16, bar 165 art px = 330 CSS px) | lit = `--accent` with a `#FFEBB5` top row; unlit = `--track` fill with a silver 1 art px outline; the fill width is `pct` of the full 165 so the percent is exact. The pip count is capped by the container: `maxPips = floor(width in art px / 5)` (HUD bar 36, character sheet 40). Above it each pip is k hours, `k = ceil(span / maxPips)`, and the caption says "1 pip = 2 h" (Lv 18 already has 37 pips; Lv 100 has 201). |
| **Horizon blocks** | 10 blocks, width 9 / 13 / 15 art px by window size (S / M / L = 99 / 139 / 159 art px wide), height 8, gap 1 | Level 51.5% = 5 whole blocks + 15%; Rank 9.2% = one 92% block; Master 2.7% = a 4 art px sliver (sample, now exact) |
| Plan row meter | 10 blocks | 15 of 30 min = 5 blocks |
| Allocation | 40 blocks of 250 h, 24 solid and 16 checker | the checker is the colour-independent cue of `HatchedBar` (kept: `bar-segment-*` ids and `data-hatched`) |
| Day ring | 30 dots of 2 x 2 art px on a circle of radius 12 art px, +15 bonus dots on radius 18 in cyan | `dotsOnCircle(r, n)` rounds to the grid; the `Ring` primitive stays for the classic skin; the dotted ring is the `DayRing` part |

Mask recipe (verified in the kit sheet), pips:

```css
.pq-pips { position: relative; width: calc(var(--pips) * 5 * var(--px)); height: calc(6 * var(--px)); }
.pq-pips::before { /* silver outlines */ content: ""; position: absolute; inset: 0; background: var(--ink-soft);
  -webkit-mask: repeating-linear-gradient(90deg, #000 0 calc(4 * var(--px)), transparent 0 calc(5 * var(--px))); }
.pq-pips::after  { /* track fill, 1 art px inside the outline */ content: ""; position: absolute; left: 0; right: 0; top: var(--px); bottom: var(--px); background: var(--track);
  -webkit-mask: repeating-linear-gradient(90deg, transparent 0 var(--px), #000 var(--px) calc(3 * var(--px)), transparent calc(3 * var(--px)) calc(5 * var(--px))); }
.pq-pips > [data-testid="progress-fill"] { position: absolute; left: 0; top: 0; bottom: 0; background: var(--accent);
  -webkit-mask: repeating-linear-gradient(90deg, #000 0 calc(4 * var(--px)), transparent 0 calc(5 * var(--px))); }
```

(`progress-fill` keeps its inline percentage width; `Ring`, `HatchedBar` and the classic bar are untouched. jsdom does not run CSS, so no test changes.)

### 5.9 Item slots, badges

* **Item slot** 60 x 60 art px (the sample's 120 CSS px at 2x pixels): 40 x 40 tier frame sprite (round T1, hexagon T2, shield T3, star-burst T4 with the red rim) holding a 32 x 32 glyph in the tier ramp, 1 to 4 corner pips (3 x 3 art px, white), name (2 lines, `PQ Text`, centred, on a solid chip), date or progress line. States: earned (ramp), next (glyph in `--track` with the progress meter and "234 / 300 h" in `PQ Num`), locked silhouette (glyph in `--track` with silver outline, threshold shown), hidden (padlock, "???").
* **Badges** (`New`, `Sent to Steam`, `Tier 3`): 8 art px high chips, cyan or lime fill with ink text, always with words.

### 5.10 Lists and tables

Rows 14 art px, 1 art px dotted `--ink-soft` separators (`border-bottom: var(--px) dotted`), selected row = `--band` fill, white text and the 11 x 8 pointing-hand sprite in the left margin; numbers right-aligned in `PQ Num` with units in `PQ Text` (kit sheet, outline table). Table alternatives are real `<table>` elements with the same pixel styling; the header row is 12 art px on `--paper-sunken`.

### 5.11 Menu, HUD, bottom bar

* **Menu window**: 104 art px wide, title bar "Menu", eight links of 28 art px with a 24 x 24 icon, label in `PQ Text`, `aria-current="page"` on the active link, which gets the `--band` band and the hand sprite. The links stay `<a href="#/route" data-testid="nav-route">` inside `<nav aria-label>` in the existing order (SHL-01). Keys: arrow Up/Down roving focus, Enter opens, digits 1 to 8 jump, with the same guards as Space (not in inputs, selects, IME composition, or while a modal is open: R10).
* **HUD** (36 art px high, sample positions halved; the windows have no vertical padding, inner 30 art px, because a line of figures is 10 art px, 3.3): portrait 36 x 36, hero window 196 (name in `PQ Head`, `Lv 16` with `.pq-figs`, rank in cyan, XP pips, the line `17/33 h to Lv 17: 16 h (1,022 / 1,980 XP)`), Practice level 72, mastery slots 100 and 70 (archived = silver text and dither), streak 70 (flame 24 art px, `7 days`, `best 24`), tents 44, Steam LED 6 x 6 with tooltip and `aria-label`.
* **Bottom bar** (44 art px): Start practice (140), node chip, elapsed (`PQ Head`), mode switch **keeping all of today's choices** (stopwatch plus countdown presets 15, 25, 45, 60, 90 and custom length: the sample's two-button switch would drop them), resume/pause/stop, three goal chips (`Next level 16 h`, `Next rank 227 h`, `Next item 66 h`, numbers in `PQ Head`). It is rendered as `position: fixed` **inside** `<header data-testid="app-header">` so the existing DOM and tests stay valid (R2); its height is `--bar-h`.

### 5.12 Focus

```css
:focus-visible { outline: calc(2 * var(--px)) solid var(--focus); outline-offset: var(--px); }
```

Cyan against Navy, Void and the band is 8.33, 12.37 and 4.29. On a yellow button the 1 art px offset exposes the button's own void outline (11.43 against yellow), so the ring never touches yellow. Replaces the 2 px `--focus` rule in `base.css`.

### 5.13 Scrollbars

`::-webkit-scrollbar { width: calc(6 * var(--px)) }`, track `--paper-sunken` with a silver 1 art px outline, thumb `--ink-soft` with a `--band` bevel and a 2 art px grip, no arrows; `scrollbar-gutter: stable` on `main`. Keyboard scrolling and wheel are native.

### 5.14 Cursor, selection marker

The 11 x 8 art px pointing hand is a **sprite** that marks the selected row, not a mouse cursor (custom cursors under 32 px are an accessibility regression). Native cursors stay.

### 5.15 Motion, performance, idle CPU

| Rule | Spec |
|---|---|
| What animates | the campfire flame (3 frames, `steps(3)`, 1.5 s loop = 2 fps) on Home only; Results XP fill after practice, one pip per 90 ms, final state at once under Reduce Motion; level-up banner in three `steps()` frames; confetti: at most 120 square particles of 1 to 2 art px, 1.5 s, no rotation, no alpha fade, none under Reduce Motion or while hidden |
| What never animates | hero idle bob (off, optional later), menu hover, button hover, tab switches, toasts beyond two frames |
| Flashing | never more than one large-area luminance change per second (limit is 3) |
| Reduce Motion | the blanket rule in `tokens.css` already forces `0.01ms`; the **base style of the flame must itself be frame 1** and the animation must not use `animation-fill-mode: forwards` or `both`; JS-driven effects use the CelebrationHost rule (explicit `off` beats the OS), not the Wizard rule (R14) |
| Pause when hidden | `visibilitychange` sets `html[data-hidden="1"]`; CSS `html[data-hidden="1"] .pq-anim { animation-play-state: paused }`; no `requestAnimationFrame` loop exists at idle |
| Idle CPU | scenes drawn once (camp canvas about 220 KB, overworld strip about 260 KB); the only timers are the existing 1 Hz elapsed tick while a timer runs and the flame; budget stays under today's 0.57% idle CPU against the 3% limit (**needs a run**: PERF.md procedure) |
| Cost of data | the HUD must not call `computeMetrics` per screen: one non-live `useDerived('hud')` feeding all slots, derived from one `rollup` (data-visuals section 4) |

### 5.16 Page chrome conventions

Windows hold one idea; a window title is a noun phrase in `PQ Text` on the band; RPG names (Camp, Overworld, Character sheet, Quest log) are **window titles** while functional labels keep the glossary terms the tests pin (`Today's plan`, `Plan block`, `Rest Token`, `Mastery`); that choice is flagged for the lead because the spec renames Rest Tokens to Tents and plan blocks to quests (`maps/pages-b.md` risk on glossary).

## 6. Icons and sprites

### 6.1 Icon pipeline (recommended: build-time rasterisation)

```
1. Vendor      src/renderer/src/skins/pixel/assets/game-icons/<author>/<name>.svg  + LICENSE (CC BY 3.0 text, contributor list)  (only the icons used, about 45)
2. Generate    node scripts/gen-pixel-icons.mjs  (scripts/ is not frozen, no package.json entry, like gen-assets.mjs)
                 for each [ref, N, bold] in the icon plan:
                   resvg renders the SVG at (N-2)*8 px (supersample 8x, the margin holds the outline)
                   coverage per art pixel = mean alpha over the 8 x 8 block
                   threshold chosen so the lit-pixel count equals the ink mass (area-preserving, 0.15 to 0.85)
                   drop 1 px specks (no 4-neighbour), fill 1 px pinholes
                   shade: highlight where the top or left neighbour is empty, shade where the bottom or right is empty, else base
                   outline: 1 px void around the glyph, in the margin
                   -> grid of tone indices 0..4  ->  SVG path runs, one path per tone
3. Emit        src/renderer/src/skins/pixel/icons.generated.ts : Record<IconId, Record<size, { outline, hi, base, shade }>>  (one entry per line, under 450 lines)
4. Render      <Icon name size tier> -> PixelSprite with fill: var(--ramp-*) for the tier ramp
```

**Why build-time resvg instead of the sample's runtime canvas pixelator**: the sample's `Path2D` + `getImageData` cannot run in jsdom (the canvas stub returns `undefined`), is non-deterministic across GPUs, taints on `file://` if it ever loads an image, costs startup time for 45 icons, and cannot feed Steam art. Build-time output is a plain TS data module: testable, tree-shakeable, themeable by CSS variable, identical everywhere. `@resvg/resvg-js` is already a devDependency (`gen-assets.mjs`). Prototype: `tools/raster-icons.mjs` (this is the algorithm; `--bold` strokes the path before sampling to rescue thin-line icons).

**Evidence** (`grain-tests/icons-contact.png`): the sample method at 12 x 12 and 4 px turns village, island, mesh-network, brain and castle into blobs; at 24 x 24 and 2 px the same SVGs read as pictures; at 32 x 32 item glyphs (stopwatch, hourglass, flame, sun, droplets, key, padlock, spell-book, chest, campfire, backpack, compass) look hand-drawn.

### 6.2 Icon plan (size N in art px, bold b; verified in the contact sheet)

| Use | Size | Icons (game-icons.net author/name) |
|---|---|---|
| Menu (24, 48 CSS px) | 24 | delapouite/house, **hand-drawn calendar** (no game-icons calendar survives 24 px without noise), delapouite/island b14, lorc/trophy, delapouite/chart b14, delapouite/flag-objective b14, lorc/scroll-unfurled, lorc/cog |
| Skills (40 CSS px) | 20 | delapouite/abacus, delapouite/cpu, lorc/brain b14, **delapouite/stack** (replaces mesh-network, which never reads below 48 px), delapouite/database, lord-berandas/microscope |
| Region landmarks (64 CSS px) | 32 | delapouite/camping-tent, lorc/wooden-sign, delapouite/huts-village (weakest: a sparse cluster; alternative `delapouite/hut` b14 or the hand-drawn village the sample used), lorc/anvil, delapouite/village, delapouite/fuji, **delapouite/sailboat** (replaces wooden-pier), lorc/pine-tree, delapouite/castle, **delapouite/tower-bridge** (replaces stone-bridge), delapouite/observatory, delapouite/watchtower |
| Item glyphs (64 CSS px) | 32 | lorc/stopwatch (hours), lorc/hourglass and lorc/droplets (water), carl-olsen/flame and lorc/campfire (streak), lorc/sun-radiations (practice days), lorc/key (specials), lorc/padlock (hidden), delapouite/spell-book (plan), skoll/open-treasure-chest (set reward), delapouite/backpack, lorc/compass |
| Small inline (32 CSS px) | 16 | tents and hourglass are shown in the kit sheet and read; every other glyph needs a look at 16 before use |
| Detail window (96 CSS px) | 48 | the item glyphs regenerated at 48 b0 for the selected item (same algorithm, not rendered yet) |
| Class items (mastery identity) | 32 | lorc/brain (AI), lorc/guitar, others by `goals.indexOf(hex)` modulo (data-visuals 3.6); `lorc/circuitry` is too noisy at 32, use brain or cpu |

The CC BY 3.0 credit line (also in the store page): "Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0, rasterised to pixel art." Only list authors whose icons ship; the build step is an adaptation, so the credits entry says the icons were changed.

### 6.3 Hand-authored sprites (sizes, construction, palette)

All are matrices (`readonly string[]`, one letter per palette colour, `.` transparent) in `skins/pixel/sprites/*.ts` (one file per family, each under 450 lines), validated by a pure test (all rows equal width, letters in the palette) and rendered by `PixelSprite`. Sizes are 2x the sample's so the on-screen size is unchanged.

| Asset | Size (art px = CSS px / 2) | Count | Construction |
|---|---|---|---|
| Hero body | 48 x 72 (96 x 144) | 4 outfits x 2 idle frames | one **base body** (skin, legs, boots, belt) plus **outfit layers** (cap or helm, tunic or armour, cape, shield, plume, halo) as sparse matrices stacked in a fixed order; three-tone shading by the ramps; outline `--void`. Outfits by rank group: cloth (0 to 2), leather and mail with iron cap and shield (3 to 5), plate with plume and cape (6 to 8), gold with a cyan dithered halo (9 to 11); the **next outfit is the same layers as a silhouette** (`--track` + dither) |
| Hero portrait | 32 x 32 (64) | 4 | face and shoulders drawn separately (a JRPG portrait is not a crop) |
| Hero token | 24 x 24 (48) | 4 | bust for the overworld road |
| Gear silhouettes | 16 x 16 (32) | 3 slots x 4 tiers | derived from the outfit layers |
| Campfire | logs 12 x 4 (7 lit, 17 ghost outlines on an arc), flame 3 frames of 22 x 30 | | hand-authored frames; ghost logs are an outline matrix tiled on `dotsOnCircle` positions; flame frame 1 is the CSS base |
| Tent | 32 x 32 raster of camping-tent in the T3 ramp + bedroll pixels 3 x 2 | 1 + 3 | raster plus hand pixels |
| Region tile | 36 x 36 (72) | 12 | procedural **terrain** (5 biomes: meadow, village sand, stone, lake, sky; seeded `rng` from `visuals/svg.ts`, dither) under the 32 x 32 landmark raster; hour label is HTML under the tile |
| Fog | Bayer 4 x 4 at 25, 50, 75% | 3 | pattern, laid over region tiles by rank distance (data-visuals 3.4) |
| Item frames | 40 x 40 | 4 shapes x (earned, locked) | round, hexagon, shield, star-burst; pips are separate 3 x 3 sprites |
| Rank emblem | 16 x 16 shield with the rank number 1 to 12 printed in `PQ Num` | 4 shapes by outfit tier | the 12 landmarks do not read at 16 px, so compact places (HUD chip, toast, table) use the numbered shield, not a landmark |
| Pointing hand | 11 x 8 (22 x 16) | 1 | white with void outline (kit sheet) |
| Calendar | 24 x 24 | 1 | the matrix in `tools/raster-icons.mjs` |

Scene backdrops (camp 328 x 168 art px, 656 x 336 CSS) are **pure functions** of a seed and the rank (sky bands with dither, stars, mountains, pines, ground), drawn once on a canvas; the road strip and horizon bars are layout.

The hero is the one asset that needs an art-direction pass beyond code: a procedural portrait prototype (shapes + automatic shading and outline) reads as a knight but looks stiff, so it is **not** shipped as evidence; the layered hand-authored approach above is the plan, and it is the largest unknown in the estimate.

### 6.4 Credits and notices

Add to `credits.ts`: Jersey (OFL), Fusion Pixel Font and its bundled Ark Pixel / Cubic 11 / Galmuri / Boutique Bitmap 9x9 (OFL), game-icons.net with the author list (CC BY 3.0, changed: pixelated). Reword `about.creditsIntro` (en and zh), the comment at `credits.ts:1`, PLAN 8.3 and both store drafts (they claim no third-party art ships). Keep `OFL-*.txt` and the game-icons `LICENSE` next to the assets. An `ABT-03` test (each vendored font or icon folder has a `CREDITS` name) is recommended.

## 7. Shell geometry at the new grain (art px; sample coordinates / 2)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| HUD portrait | 4 | 4 | 36 | 36 | portrait sprite |
| HUD hero window | 46 | 4 | 196 | 36 | name, Lv, XP pips, the line |
| Practice window | 250 | 4 | 72 | 36 | Practice Lv, all-time hours |
| Mastery slot 2 | 326 | 4 | 100 | 36 | second mastery |
| Mastery slot 3 | 430 | 4 | 70 | 36 | third mastery (archived dimmed) |
| Streak window | 504 | 4 | 70 | 36 | flame, days, best |
| Tent window | 578 | 4 | 44 | 36 | Rest Tokens |
| Steam LED | 626 | 20 | 6 | 6 | status |
| Menu window | 4 | 52 | 104 | 238 | title bar and eight 28 px rows |
| Content | 112 | 52 | 524 | 296 | pages (the only scroller is `main`) |
| Bottom bar | 0 | 352 | 640 | 44 | Start, node, elapsed, mode, pause, stop, goal chips |

Home, Mastery and Achievements follow the sample's window layout at these sizes (`../v2-proposals/specs/D-pixel-quest.md` sections 9 to 11); Stats, Plan, Benchmarks, Log, Settings, Honest, About and the dialogs have no sample and use `Panel` + the components above (`maps/pages-b.md` section 12 lists what is still undesigned). Compact density (presets 80 and 90) and the tiers of section 2.3 reduce this table; the data layer rules are `maps/data-visuals.md` (Level uses rolled hours, which makes six "rank only" strings false: decide the copy or the definition before building the HUD).

## 8. How the shell risks are answered

| Risk (`maps/shell-ui.md` 16) | Answer here |
|---|---|
| R1 double UI scale | section 2.2: one owner, Electron zoom pinned to 1 for pixel skins |
| R2 header test | bottom bar is `position: fixed` inside `app-header`; HUD and bar both inside it |
| R3 native select | kept, restyled (5.4) |
| R4 progress shapes | masks over the unchanged DOM (5.8) |
| R5 contrast gates | rose danger, no silver on bands, orange on void only (4) |
| R6 CSP, `file://` | fonts and icons bundled; no fetch; data-URI frames; canvases never read images back |
| R7 type | composite families, `font-synthesis: none`, role line-heights, Tailwind bridge (3.3, 3.4) |
| R8 radius, border | frames and skin layer; `Panel` replaces the roughly 300 raw card class sites (`SKINS.md`) |
| R9 palette on skin switch | SVG sprites use CSS variables; `usePalette` also observes `data-skin` |
| R10 key handlers | digits guarded like Space; new roles added to the guard list |
| R11 fixed positions | `--hud-h` and `--bar-h`; `ComboBox` and `Tooltip` `placement` |
| R12 prefs | `skin` and `readableText` optional with the default only on `DevicePrefsSchema` (`SKINS.md` 2) |
| R13 light theme | dark-only skin, theme select disabled with a hint |
| R14 Reduce Motion | base style is frame 1 (5.15) |
| R15 dialogs outside root | selectors start at `html[data-skin]`; frame on the dialog element |
| R16 no visual gate | screenshots at m = 1, 2, 3 and 1280 x 800, 960 x 640 via the `grain` hash param; manual axe |
| R17 fixed mockup | fluid layout in art px with tiers (2.3) |
| R18 credits | 3.6 and 6.4 |
| R19 weight and idle | 243 KB fonts, scenes drawn once (5.15) |
| R20 cleanups | JetBrains Mono is imported and credited but never used (its credit is pinned by `about.test`, so drop import, credit and test line together or leave all three); `--font-sans` declared once |

**Needs a real run before the plan relies on it**: the whole Home and Achievements screens at R = 1.25 and 1.5 (checkpoint 2, 2.2); target sizes at `--ui-scale` 0.667 and 0.8 (SKN-16 and the R8b sweep); border-image SVG crispness and `size-adjust` baseline alignment inside Electron (Windows and macOS) at R = 1, 1.25, 1.5; fractional-R drift; `round()` support in the shipped Chromium; axe contrast over the pixel panels (text sits on solid chips so it should be decidable); IME composition with Fusion in inputs; idle CPU with the flame; first-run e2e click count with the bottom bar (limit 6, today 4).

## 9. Evidence and tools

| File | What |
|---|---|
| `font-tests/fonts.css` | `@font-face` for every candidate (sources in `/tmp/iwbam-assets/fonts`) |
| `font-tests/pixel-fonts.css` | THE production font block: families, role variables and `.pq-figs` (subset files in `/tmp/iwbam-assets/fonts/subset`) |
| `font-tests/01-numbers`, `02-chinese`, `03-pairing`, `04-before-after`, `05-scale-tiers`, `06-reading` (`.html` + `.png`; `05` has four PNGs `05-scale-r1`, `r125`, `r15`, `r2`) | section 3.1 |
| `font-tests/07-figs`, `08-chinese-display` (`.html` + `.png`) | the `.pq-figs` measurements and the Chinese digits, punctuation, headings and banners (3.3) |
| `grain-tests/icons-contact.html/png` | the icon plan rendered; sample method versus new |
| `grain-tests/kit-sheet.html/png` | the component kit at 2 CSS px per art pixel, HUD, menu, controls, meters, slots, table, toast, tooltip, bottom bar, a zh menu |
| `tools/fetch-assets.sh` | restores every font and the icon library (verified: 9 s) |
| `tools/collect-chars.mjs`, `check-zh-coverage.py`, `font-metrics.py` | character census and coverage, metrics and pixel grid |
| `tools/subset-fonts.py` | production subsets, their sizes and `fusion-charset.txt` |
| `tools/contrast.mjs`, `tools/grain-table.mjs` | every ratio (blue-hi is `#4262CF`, white on it 4.92) and the tier and fidelity tables of 2.2 |
| `tools/raster-icons.mjs`, `tools/kit-sheet.mjs` | the icon pipeline prototype and the kit generator (both lint clean) |

Run from the repo root: `node docs/design/v2-proposals/tools/render.mjs docs/design/pixel-quest/font-tests/04-before-after.html --size 1280x720 --full`. Python tools need `PQ_PYSITE=<site-packages with fonttools and brotli> python3 -I tool.py`.
