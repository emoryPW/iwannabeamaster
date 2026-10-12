# About and credits (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/about` (not in the menu; linked from Settings and from the honest page), root `data-testid="page-about"`. Sources: `../maps/pages-b.md` section 9, `../DESIGN-SYSTEM.md` 3.6 and 6.4 (fonts, icons, notices, credit line), `../maps/data-visuals.md` 5.4 (assets and licences), `../maps/tests-tooling.md` 8.4. Binding: `../DESIGN-SYSTEM.md`, `../SKINS.md`.

## 中文摘要

- 关于页：一个标题窗口（一张小营地图、标语、版本号、“打开日志文件夹”和“读读实话实说”两个按钮）加一个“致谢”窗口（说明段落、game-icons.net 的署名行、全部字体 / 图标 / 库的清单）。
- 因为游戏现在带了 Jersey 字体、Fusion Pixel 字体和 game-icons.net 图标（CC BY 3.0），“没有任何第三方美术”这句话不再成立：致谢说明要改写，清单新增三项，并保留原有的 Inter、Noto Sans SC、JetBrains Mono、Lucide（测试依赖这些名字）。
- 清单仍是一个 `ul`，子元素个数必须等于 `CREDITS.length`；分组靠每行的类别小标签，不在列表里插标题。
- 署名行逐字写明作者：Lorc、Delapouite、Carl Olsen、Skoll、Lord Berandas 及其他贡献者，game-icons.net，CC BY 3.0，已重绘成像素风。
- 没有网址可点（应用只允许打开 Steam 的两个域名），所以链接不显示。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | Two windows: the title window (`h2` "About") and the **Credits** window (`h3`, zh `致谢`, pinned by `ABT-01 b`). The list is one flat `ul[data-testid=about-credits]` whose direct children are exactly the entries of `CREDITS`; role groups are drawn by a chip on each row and a dotted rule between groups, never by headings inside the list. |
| New credits | `Jersey` (font, SIL OFL-1.1), `Fusion Pixel Font` (font, SIL OFL-1.1, note: includes Ark Pixel, Cubic 11, Galmuri and Boutique Bitmap 9x9 notices) and `game-icons.net` (icons, CC BY 3.0). Existing names stay (`Inter`, `Noto Sans SC`, `JetBrains Mono`, `Lucide`, `ABT-02`). Total 15 entries. Each vendored font and icon folder keeps its `OFL.txt` or `LICENSE` file (`ABT-03`). |
| Wording | `about.creditsIntro` no longer says that no third-party art ships; it says the pictures are drawn in code apart from the redrawn icons. A new paragraph prints the CC BY 3.0 credit line with the authors. |
| Links | `Credit.url` is still not rendered (the allow list of `system:openExternal` is `store.steampowered.com` and `steamcommunity.com`). `ABT-02` keeps checking that every url starts with `https://`. |
| Art | One static decorative picture (`Icon name="about.camp"`): hero (cloth outfit) beside a small campfire and tent, 96 x 48 art px, no data, `aria-hidden`. It is not the player's hero. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12). `main` carries `data-read`.

### 1.1 Full (content 518 wide, page scrolls, about 380 art px)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Title window | 0 | 0 | 518 | 82 | title bar `h2` "About"; body 504 x 57: picture 96 x 48 at x 0; right column (400 wide): tagline (PQ Head, 1 line, 258 art px), version chip (`about-version`, `Version 1.0.0`, PQ Num, 14 high), buttons `Open logs folder` (`about-logs`, secondary 14) and `Read the honest page` (a link `href=#/honest` styled as a ghost button, 14) |
| Credits window | 0 | 86 | 518 | about 290 | title bar `h3` "Credits"; body: intro (reading sans, 2 lines), art credit line (reading sans, 2 lines, `about-art-credit`), the list |

Credits list: 15 rows of 14 (a 1 art px dotted `--ink-soft` separator between rows): role chip 36 x 8 (silver fill, ink text; the word is the cue, one chip style for every role), name (PQ Text white, flex), `License: SIL OFL-1.1` (PQ Text silver, right, up to 130 wide); a second line (8, reading sans, silver) only for entries with a `note` (Fusion Pixel Font). Order in `CREDITS`: fonts (Inter, Noto Sans SC, JetBrains Mono, Jersey, Fusion Pixel Font), icons (Lucide, game-icons.net), runtime (Electron, steamworks.js), libraries (React, i18next, Zustand, Zod, d3-hierarchy, Tailwind CSS). A dotted rule is drawn by CSS where `data-role` changes.

### 1.2 Medium (content 358 x 216)

One column. The picture sits above the text (96 x 48 centred), the tagline wraps to two lines, buttons stack. Credit rows wrap: chip and name on line 1, licence on line 2.

Medium regions (heights about):

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Title window | 0 | 0 | 358 | 128 |
| Credits window | 0 | 132 | 358 | 360 (15 rows of 22 plus the two paragraphs) |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | the picture hides; rows are two lines. |
| Tight | single column; the chip moves into the licence line. |

## 2. Elements and data

| Element | Source | Notes |
|---|---|---|
| Tagline | `about:tagline` | PQ Head |
| Version | `getAppVersion()` from `@shared/buildInfo`, `about:version` | the text is exactly `Version 1.0.0` (the number from the build) |
| Logs button | `useCore().transport.invoke('system:openPath', { target: 'logs' })` | unchanged (`ABT-01 a`) |
| Honest link | `buildHash('honest')` | |
| Intro, art credit | `about:creditsIntro`, `about:artCredit` | reading sans |
| List | `CREDITS` (`name`, `role`, `license`, `url`, new optional `note`) | `role` labels from `about:role.*`; `license` through `about:license` |

New `CREDITS` entries (data, `features/about/credits.ts`, additive): `{ name: 'Jersey', role: 'font', license: 'SIL OFL-1.1', url: 'https://fonts.google.com/specimen/Jersey+10' }`, `{ name: 'Fusion Pixel Font', role: 'font', license: 'SIL OFL-1.1', url: 'https://github.com/TakWolf/fusion-pixel-font', note: 'Includes Ark Pixel, Cubic 11, Galmuri and Boutique Bitmap 9x9 (SIL OFL-1.1).' }`, `{ name: 'game-icons.net', role: 'icons', license: 'CC BY 3.0', url: 'https://game-icons.net' }`. Rewrite the comment on line 1 of `credits.ts`, PLAN 8.3 and both store drafts that say no third-party art ships.

## 3. States

| State | Look |
|---|---|
| Normal | as above |
| Chinese | heading `关于`; the Credits title is `致谢`; roles `字体`, `图标`, `库`, `运行环境`; the art credit line in zh |
| Logs folder fails to open | the existing `useChannel` error toast (`errors.<CODE>`) |
| Long licence text | wraps under the name; never truncated |
| Loading, error | route boundary only |

## 4. Interactions

Focus order: `Open logs folder`, `Read the honest page`. The credits list is plain text (not focusable). No shortcuts; Space toggles the timer from the body (unchanged guard). Text is selectable so the licence names can be copied.

## 5. Test ids

Kept: `page-about`, `about-version`, `about-logs`, `about-credits` (children count equals `CREDITS.length`; with the three new entries that is 15, which `ABT-01 a` computes from the data). New: `about-art-credit`, `about-camp` (the picture). `ABT-01 b` (zh heading `致谢`) and `ABT-02` (names `Inter`, `Noto Sans SC`, `JetBrains Mono`, `Lucide` present, every url `https://`) stand. New test `ABT-03`: every vendored font and icon folder has a `CREDITS` name.

## 6. Copy

Existing keys stay except `creditsIntro`. New keys in `about` (not linted today; add `about` to `BAN_NAMESPACES`). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `creditsIntro` (changed) | The pictures are drawn in code, apart from the icons from game-icons.net, which were redrawn as pixel art. No third-party music or samples ship with the game. These fonts, icons and libraries do. | 图片都是用代码画的，只有来自 game-icons.net 的图标例外，它们被重绘成了像素风。游戏里没有任何第三方的音乐或采样。下面这些字体、图标和库是用到了的。 |
| `artCredit` | Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0, redrawn as pixel art. | 图标作者：Lorc、Delapouite、Carl Olsen、Skoll、Lord Berandas 及其他贡献者，来自 game-icons.net，CC BY 3.0，已重绘成像素风。 |

The camp picture is decorative (`aria-hidden`, no copy key). Only authors whose icons ship are listed (`DESIGN-SYSTEM.md` 6.2); trim or extend the author list to match the final icon set. The `Credit.note` text is English only data like the other credit names (library and font names are not translated).

## 7. Motion and Reduce Motion

None. The campfire in the picture is frame 1 only (the animated flame belongs to Home).

## 8. Skin components

`Panel` (two windows, heading levels `h2` and `h3`), `Icon` (role chips use none; `about.camp` is a static hand-authored sprite), `Button`. A later skin supplies its own `about.camp` picture and windows; the credits data, the CC BY credit line and the ids stay.

## 9. Open questions

1. `JetBrains Mono` is imported, credited and tested but never used (shell risk R20): keep import, credit and `ABT-02` line together as is, or drop all three in one change.
2. The `Credit.note` field is an additive type change; the alternative is to fold the note into the `license` string.
3. The exact author list of the credit line must match the icons that really ship after the icon plan is final.
