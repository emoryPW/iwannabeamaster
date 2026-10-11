# Pixel Quest HD: implementation plan for the coding agents

Status: plan only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, written 2026-10-07 by the technical lead. Executors: Sonnet 5.5 agents at low effort (the owner's choice on 2026-10-08; R0 and the R1 code pass ran on Claude Opus 4.6 xhigh), one task per agent session; reviewers are Opus 5.5 (medium). The owner has not authorized commits, so the orchestrator snapshots the working tree per wave (a tree object from a temporary index, no commit and no ref) and an Opus reviewer reads each wave's diff against the cited spec sections before the next wave starts. Revised the same day after an independent review: what was accepted, changed or rejected is in the last section, "Review decisions".

Inputs (all read for this plan): `README.md`, `docs/planning/PLAN.en.md` sections 8 to 12, `DESIGN-SYSTEM.md` (DS), `SKINS.md` (SK), `maps/*.md`, `screens/*.md` (17 files, cited as `scr/<name>`), the sample `../v2-proposals/D-pixel-quest/`, `../v2-proposals/BRIEF.md` section 6 (binding). Owner's brief: Pixel Quest is the main design; text and numbers must be clearer; the art pixel was too coarse (4 CSS px in the sample) so it is now 2 CSS px and the font pixel 1 CSS px; Summit, Card Album and Guild Forge come later as skins.

## 中文摘要

- **规模**：11 个波次（R0 到 R10），共 68 个任务（R4 另有 1 个有条件任务 R4o，只有 R3e 来不及做成就地图时才启动）；之后是独立的皮肤阶段（Summit、Card Album、Guild Forge，只实现皮肤契约，第 8 节）。每个任务 3 到 8 个文件、一次会话能做完（R2e 已拆成 R2e1 和 R2e2），同一波次内的任务拥有互不相交的路径。
- **冻结文件**：只有 R0 这一个单任务波次会改冻结的共享契约（`DevicePrefs` 增加 `skin`、`readableText`，新增 `skins.ts`、`iconNames.ts`、`questViews.ts`），并让 `npm run lint` 变绿。`package.json`、锁文件、`tsconfig*.json`、`eslint.config.mjs`、`electron.vite.config.mts`、`vitest.config.mts`、`playwright.config.ts`、`aliases.mjs` **一个都不改**：字体和图标直接放进仓库，不加依赖，不加 npm 脚本，导入边界用测试而不是 ESLint 规则（第 3 节）。
- **顺序**：契约（R0）→ 基础（R1：字体、令牌、像素原语、9 宫格边框、网格引擎、图标管线、皮肤内核、等级与区域纯函数、数字格式、截图选项）→ 视图纯函数、回退部件、控件样式、提供者、文案一（R2）→ 美术和独立部件（R3，**检查点 1：老板看美术**）→ 依赖美术的部件、外壳零件、文案二到四（R4）→ 外壳组装（R5，**检查点 2：老板看外壳和字体清晰度**）→ R6 九个页面、R7 七个页面加一个状态任务（**检查点 3：全部 17 个画面**）→ 集成：文案、可访问性、性能、端到端（R8）→ 修复（R9）→ 评审截图包（R10，**检查点 4**）。
- **老板的两条意见怎么落地**：美术像素 2 个 CSS 像素（示例是 4 个）、字体像素 1 个 CSS 像素、整数档缩放（网格引擎，R1e）；数字用大一号的 Jersey 15、固定一位小数（R1a、R1i），中文正文用 Fusion Pixel 12px，**中文标题和大字用已打包的 Noto Sans SC 600**（老板在检查点 1 可改回像素版，D28），长段落用无衬线字体，另有“易读文字”开关；SKN-14（字体网格）、SKN-15（CSS 单位）、SKN-16（点击目标不小于 24 CSS 像素）三个测试防止以后退回粗颗粒或小目标。
- **旧测试怎么办**：所有 PLAN 10 的 test id 和所有测试编号保留；只有成就页的折叠测试（ACH-UI-01 到 06）要重写，设置页两处（SET-01 b、c）、MST-08 的正则、ONB-05 与 LOG-04 a 的句子要改，第 6 节逐条写了怎么改、谁来改。
- **主要风险**：手绘像素美术（英雄、营地、区域）的质量；真机上 border-image、`size-adjust`、非整数 DPR 的表现还没验证（Windows 也没跑过）；Windows 150% 屏幕上 1280x800 窗口是中等布局、最小窗口是紧凑布局（老板在检查点 2 看全屏截图，D29）；“等级按累计小时算”要改六处文案（需老板在检查点 2 确认）；idle CPU；68 个任务的并行冲突。详见第 9 节。

## 0. How to read this plan

An agent reads its task card, the spec sections the card cites, sections 1 (rules), 2 (decisions) and, if the card says so, an appendix. Cards are the contract: Owns is exclusive for the wave; Accept lists what must be true when you stop.

Path macros used in cards: `R/` = `src/renderer/src/`; `S/` = `R/skins/`; `K/` = `S/_kit/`; `P/` = `S/pixel/`; `F/` = `R/features/`; `L/` = `src/shared/locales/{en,zh-CN}/`; `scr/x` = `docs/design/pixel-quest/screens/x.md`; `map/x` = `docs/design/pixel-quest/maps/x.md`; `SAMPLE/` = `docs/design/v2-proposals/D-pixel-quest/`.

Gate legend (the numbers are used in every card):

- **G1** `IWBAM_TASK=<id> npm run check:scope -- <owned paths>`.
- **G2** `IWBAM_TASK=<id> npm run test:dir -- <each owned directory or test file>`; the PLAN 10 coverage gate applies to each directory alone (core and shared 90 % lines and 85 % branches, renderer 60 % lines). A directory of pure data files passes with an import smoke test.
- **G3** copy tasks only: `npm run check:i18n -- --ns <ns,...>` and `COPY_LINT_NS=<ns,...> node node_modules/vitest/vitest.mjs run --project node tests/copy-lint.test.ts`.
- **G4** visual tasks: `IWBAM_TASK=<id> npm run shot -- "<route>?demo=1&now=2026-10-05T14:20:00Z&tz=0&grain=1" <name> --size 1280x800`, Read `.shots/<id>/<name>.png`, compare with the sample PNG and the numbers of the screen spec; not a gate but mandatory; list the files you looked at in the final message and delete `.shots/<id>`. Parts before pages exist: `node scripts/shot-kit.mjs` (R1c).
- **G5** single-task waves only: repo-wide `npm run typecheck`, `lint`, `test`, `build`, `selftest` (and the extra commands named in the card).

## 1. Standing rules

1. **Waves and ownership.** The tasks of a wave run at once in one working tree and own disjoint paths (brace groups expand). Edit only your Owns; read anything; need a change in a foreign or frozen file, say so under "requests" in your final message. A path may belong to different tasks in different waves. Agents never `git commit`.
2. **No sibling imports.** A task imports only modules that exist when its wave starts (earlier waves and the R0 contracts), never a file of a sibling task. Registration is by glob so nobody edits a sibling's registry: pixel parts (`P/parts/*.tsx`, each exports `part = { name, component }`), skin CSS (`P/*.css`, `P/css/*.css`), hand icon matrices (`P/sprites/icons.*.ts`), generated icon modules (`P/icons.generated/*.ts`), fallback parts (`S/_fallback/*.tsx`), header slots and dialog hosts (existing). New view modules (`core/views/quest*.ts`) are not added to the `core/views/index.ts` barrel; consumers import them by path.
3. **Shared test files.** When two tasks of a wave could touch one test file, each adds a new file (`<name>.pixel.test.tsx`) and leaves the shared one alone. Section 6.2 names the task that owns each pre-existing test file in each wave.
4. **Forbidden in parallel waves** (README 3): `build`, `pack:*`, `dist:*`, `format`, `clean`, `verify`, `typecheck`, `lint`, `test:coverage`, `eslint --fix` or `--cache`, repo-wide prettier (use `npx prettier --write <owned paths>`). Builds that tools start themselves (`shot`, `selftest`, `build:check`, `test:e2e`) may fail on a sibling's unfinished file: wait 30 s, retry up to 5 times, then continue and report.
5. **Code** (README 4): strict TypeScript, no `any`, files at most 400 lines (ESLint 450; generated files too), tests colocated and named by spec ID, timing only in `*.perf.test.ts`, no network, injected clocks and ids, no host time zone. `src/core` and `src/shared` are pure (no `Date.now()`, `new Date()` without arguments, `Math.random()`). Renderer: the react-hooks compiler rules apply (no ref reads, `Math.random()` or `Date.now()` during render; canvases are drawn in effects only, with the seeded `rng` and `hash32` of `visuals/svg.ts`, only `fillRect` so the `Ctx2D` seam and the jsdom canvas stub keep working; guard `getContext` and `Path2D`).
6. **Pixel discipline** (enforced by `tests/skins/pixel-units.test.ts`, SKN-15, from R1b): in `P/*.css` and `P/css/*.css` every length is a multiple of `--px` (art pixel = 2 CSS px at tier 1) or `--tpx` (font pixel), or `0`, `%`, `auto`, `var(--target)`, `1px` hairlines marked `/* px-ok */`; no `border-radius`, blur, translucent shadow or `opacity` fade; no hex colour outside `tokens.css`, `frames.css` and sprite palettes; text only in the role families of DS 3.3; decorative pictures are `aria-hidden` with `pointer-events: none` (Playwright clicks must reach buttons); text never sits directly on a canvas or sprite (a solid chip carries it); every picture that carries data has a table alternative; focus ring cyan 2 art px; targets at least `var(--target)` (`max(calc(12 * var(--px)), 24px)`, defined in `P/tokens.css`: 12 art px, and never under 24 CSS px; a minimum size is never written as a bare `24px` or `12 * --px`); Reduce Motion: frame 1 is the base style; no `requestAnimationFrame` loop at idle; `html[data-hidden]` pauses `.pq-anim`. CSS partials load by glob in file-name order, so they must be order independent: a selector and property pair is styled by exactly one file (Appendix D says which).
7. **Copy.** Strings only through i18n keys, en and zh-CN identical key sets. The four copy tasks (R2j, R4l, R4m, R4n) own the locale files of their namespaces in their wave and transcribe the key tables of the screen specs verbatim; nobody else touches those files in that wave; the one task that owns the feature behind a namespace (the page task, or R4j for `timer`) may add keys to that file in both languages, listed in its final message, but never changes or deletes a seeded key; a namespace used by several tasks of a wave has exactly one such owner (the Mastery namespace belongs to R6c); a part uses only namespaces seeded before it runs, otherwise it receives pre-translated labels. Do not add `mastery`, `masteries`, `timer` or `common` to the ban lists (existing zh `不限时间` contains 限时).
8. **Generated and vendored files.** Generators are deterministic `node scripts/<name>.mjs` commands (no npm script, no dependency), format their own output with the repo's Prettier, split output by family so each file is at most 400 lines, and have a `--check` mode plus a freshness test. Vendored fonts and SVGs keep their licence files; every vendored folder has a name in `credits.ts` (ABT-03). Sources under `/tmp/iwbam-assets` are ephemeral: if missing, restore with `sh docs/design/pixel-quest/tools/fetch-assets.sh` (needs network; the font subsets also need Python with fonttools and brotli: once `python3 -m pip install --user fonttools brotli`, then `export PQ_PYSITE="$(python3 -c 'import site; print(site.getusersitepackages())')"`, `node docs/design/pixel-quest/tools/collect-chars.mjs . > /tmp/iwbam-chars.json` and `python3 -I docs/design/pixel-quest/tools/subset-fonts.py /tmp/iwbam-assets/fonts /tmp/iwbam-chars.json /tmp/iwbam-assets/fonts/subset`, which also writes `fusion-charset.txt`; a re-run reproduces the committed subset to within a few bytes).
9. **Contract changes.** Shared types change only in R0 (log: `docs/dev/contract-log/R0a.md`); later tasks request. Every other task that adds exports others rely on writes `docs/dev/contract-log/<id>.md` (one paragraph).
10. **Hygiene.** Delete `.out/*`, `.coverage/<id>`, `.shots/<id>`, `.pw/<id>` after use. macOS has no `timeout`.
11. **Between waves** the orchestrator runs `tsc -b`, `lint`, `test`, `build`, `selftest`, snapshots the tree (no commit unless the owner asks), and an Opus reviewer checks the diff against the cited specs. Findings become fix items of the next wave or of R9.

## 2. Decisions taken by the lead

These close the open questions of the screen specs. Each is cheap to reverse unless marked.

| # | Question (source) | Decision |
|---|---|---|
| D1 | Where assets live (DS 3.6 versus SK 5.1) | Per skin: `P/assets/fonts`, `P/assets/game-icons`. SK 5.1 wins; DS 3.6 and the comment of `pixel-fonts.css` were corrected in the review pass. |
| D2 | Name of the base parts folder (SK 4.3) | `S/_fallback/`, not `fallback/`: the registry glob `./[!_]*/index.ts` must never see it as a skin. |
| D3 | How 9-slice frames reach CSS (DS 5.1) | Generated at build time into `P/frames.css` (the palette is static, the skin is dark only). No `activate` hook, no first-paint flash, dialogs outside `#root` work. |
| D4 | What renders without a `SkinProvider` | The fallback parts. Existing page tests keep their old DOM; pixel parts run in jsdom only inside `<SkinProvider skin="pixel">`. `App` always provides it. |
| D5 | Tokens (DS 4) | The pixel palette sits in the three pinned blocks of `styles/tokens.css` (identical, `color-scheme: dark`), so A11Y-01 and A11Y-04 stay valid. The v1 tokens are kept by git tag `design-v1-paper-ink`; a `classic` skin is optional (section 8). `index.html` carries a static `data-skin="pixel"`. The three blocks are **unlayered**, so later skins must write their tokens with the selectors of SK 5.2 item 3 (`html:root[data-skin='<id>']` and its two dark variants, specificity 0,2,1 and 0,3,1) to out-rank them: SKN-12b, and `tools/cascade-check.mjs` proves it in Chromium. |
| D6 | Level counts rolled hours (shell 0, mastery 0) | Adopted. Six strings that say prior experience "raises your rank, nothing else" become "rank and level": `en/log.json:40,66`, `zh-CN/log.json:37,62`, `en/onboarding.json:32`, `zh-CN/onboarding.json:30`, `docs/dev/copy-deck.md:28`, plus tests `onboarding.test.tsx:218` and `log.test.tsx:204`. **Owner confirms at checkpoint 2** (strings only, easy to revert). |
| D7 | Hero mastery rule (shell 0) | route mastery, else the running or paused timer's mastery, else `prefs.lastNodeId`'s, else the first live non-archived root. |
| D8 | Larger digits (shell 0.2) | CSS only: the digits-only family `PQ Num` and the class `.pq-figs` (a no-op inside Head and Display; its line is 20 px, measured in `font-tests/07-figs.png`); never wrap digits in `<span>` and no `Quantity` component (the first draft's family name `PQ Figs` is gone). One table of number rules: DS 3.3. |
| D9 | `TimerBar` order (shell 9) | Start or Switch, node picker, elapsed, mode (and custom length), Resume, Pause, Stop, strip, dialogs. Resume takes the Pause slot while paused; `timer-pause` stays in the DOM, `hidden`. |
| D10 | Mosaic data (mastery 9.1) | Rolled hours (`mosaicView(..., { rolled: true })`). Label `Hour mosaic, {{hours}} hours`, table caption `Hours by top-level goal`; MST-08 edits listed in 6.1. |
| D11 | Graph (mastery 9.4) | Integer zoom 1x, 2x, 3x. Node drawing and metrics move behind the `GraphNode` part and a `GraphMetrics` object; classic metrics keep the `treeGraph.test.tsx` pins. |
| D12 | Achievements structure | The `ladder-*` fold is retired; all test IDs are kept and rewritten (6.1). |
| D13 | Deterministic screenshots | Hash params `now` (ISO), `tz` (minutes), `skin`, `grain` (1 to 3), `readable` (1), `results` (always, events, never), honoured only in demo and dev (dropped from release by the `__RELEASE__` branch). |
| D14 | Copy hazards | Demo benchmark `Missed deadline` becomes `Earlier target` (zh 更早的目标); the streak description "can cover one missed day" becomes "one day off" (zh below in R1i). Achievement texts are irreversible once published, so this lands before the Steamworks entries go live (CHECKLIST note in R10). |
| D15 | Read-only | Benchmarks disable add, edit and delete and show `benchmarks:readonly`. Settings keeps today's toast-only behaviour (SET tests). |
| D16 | Skin picker | Native `settings-skin` select plus four cards with static swatches (no live miniature). `classic` is not listed until built. |
| D17 | New audio cue | `tick` (Results) with a recipe in `sfx.ts` and a name in the hard-coded list of `aud.test.ts`. |
| D18 | Level-up celebration | A planner argument (`levelUps`), not a stored event. T2 for every level, T3 at multiples of 10 except 10, 50, 100 (absorbed by rank-ups). Light region hidden while a modal is open below the Full tier. |
| D19 | `HudView` | No `steam` field (the status slot supplies the LED); `streak` and `tokens` stay for other skins. |
| D20 | Import boundaries | Enforced by `tests/skins/boundary.test.ts` (SKN-11b), not by an ESLint rule (config stays frozen). |
| D21 | Icons | About 115 semantic names (Appendix B). game-icons are rasterised at build time; 24 ui glyphs, the state shapes and big sprites are hand matrices. An icon that fails the legibility look in R1f is replaced by its alternate or by a hand matrix; travel icons are the likeliest. |
| D22 | Wide windows and Medium | Stage cap 800 art px with a star backdrop; the Today window has no clock; Medium tiles of 26 art px only if the R4c contact sheet shows at least 10 of 12 landmarks readable, else the road scrolls. |
| D23 | Out of scope | `classic` and the three new skins (section 8). |
| D24 | Hero art | Layered hand matrices; until the owner approves R3a at checkpoint 1 the camp and sheet may show the portrait-size fallback. |
| D25 | Dependencies | None added; no new npm script. Generators run as `node scripts/gen-pixel-icons.mjs`, `gen-pixel-frames.mjs`; the capture tools as `node scripts/shot-kit.mjs`, `shot-flow.mjs`, `measure-idle.mjs`. |
| D26 | Reduce Motion `off` in the wizard | Aligned to the CelebrationHost rule (explicit `off` beats the OS) when onboarding is touched (R7e). |
| D27 | Skin ids that are known but not built (review, medium) | `BUILT_SKINS` and `resolveSkin` in `@shared/skins`: main (zoom, background), `appearanceFromPrefs`, `SkinProvider` and Settings all resolve the stored value, so an unbuilt `summit` behaves exactly like `pixel` while `device.json` keeps it (SKN-02b, SKN-04b). |
| D28 | Chinese headings (review, high) | `PQ Head` and `PQ Display` draw CJK in the bundled Noto Sans SC 600 at 20 and 28 px in every locale; digits and Latin stay Jersey. Fusion Pixel at x2 and x3 is kept as an unshipped alternative (`PQ Head Pixel`, `PQ Display Pixel`). **The owner decides at CP1** from `font-tests/08-chinese-display.png` and the R1a specimen; the swap is two family names in `fonts.css`. |
| D29 | Grain engine at Windows 125% and 150% (review, high) | One factor `m` stays (a second factor breaks the 1:2 text:art ratio all 17 layouts use). `grainFor` also returns `fidelity = m / (S x R)`; Settings suggests Readable text below 0.9; CP2 shows whole Home and Achievements screens at R = 1.25 and 1.5 at physical size. Medium and Compact are the normal layouts at Windows 150%: the owner confirms at CP2. |
| D30 | Hit targets (review, high) | `--target = max(calc(12 * var(--px)), 24px)` in `P/tokens.css`; every minimum width and height of an interactive control uses it (SKN-16, the R8b sweep at R = 1, 1.25 and 1.5). |
| D31 | Task sizes (review, medium) | R2e is split into R2e1 and R2e2. If R3e cannot finish the 111-slot map it leaves an empty `wall-map` slot and says so; the orchestrator then dispatches the conditional R4o. |

## 3. Frozen files: exactly what changes

| File | Change | Where |
|---|---|---|
| `package.json`, `package-lock.json` | **none** | fonts and SVGs are vendored; `@resvg/resvg-js` and `prettier` are existing devDependencies; no npm script (D25) |
| `tsconfig*.json`, `scripts/lib/aliases.mjs` | **none** | `import.meta.glob` and CSS imports are typed by `vite/client` in the web and test projects; no JSON imports; no alias (`@skins` is not needed) |
| `eslint.config.mjs` | **none** | import boundaries by test (D20); generated files kept under `max-lines` |
| `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts` | **none** | assets resolve through CSS `url()`; new tests fall under the existing include globs; CSS imports are empty in vitest |
| `src/shared/types.ts`, `schema.ts`, `contract.test.ts` | additive: `DevicePrefs` gains `skin` and `readableText`; defaults only on `DevicePrefsSchema` (SK 2.3) | **R0a only** |
| new `src/shared/{skins,iconNames,questViews}.ts` | new contract files (in the skin phase each skin's S-x1 task adds its one `BUILT_SKINS` line and refines its `SKIN_META` row in `skins.ts`, section 8) | R0a only |
| `src/renderer/index.html` | static `data-skin="pixel"` on `<html>`; the CSP meta stays byte-identical (pinned by `tests/smoke.test.ts` and `src/main/app/security.test.ts`) | R1b |
| `electron-builder.yml` | not frozen; R10 adds `extraResources` for the licence texts and `pack:verify` proves it | R10 |
| `npm run lint` is red today | 15 `no-undef` errors in two untracked tools, `docs/design/v2-proposals/tools/icons.mjs` and `render.mjs` (the rest of `docs/design` is clean, checked); a `/* global ... */` header fixes it | R0a |

If a task finds it needs any other frozen file, it files a request; the orchestrator decides in R9.

## 4. Wave overview

| Wave | Purpose | Tasks | n | Checkpoint |
|---|---|---|--:|---|
| R0 | the only wave that edits frozen contracts | R0a | 1 | G5 repo-wide; the orchestrator snapshots the tree (including `docs/design`) after it |
| R1 | foundations | R1a fonts and credits, R1b tokens and first paint, R1c kit core and kit screenshots, R1d frames, R1e grain and appearance, R1f icon pipeline, R1g skin core, R1h levels and regions, R1i formats and copy hazards, R1j capture options | 10 | |
| R2 | views, base parts, control styles, provider, copy 1 | R2a hero, HUD and scene views, R2b skills, lists, collection counts, R2c results and level-up math, R2d base parts A, R2e1 base parts B1 (scenes, tracks, painters), R2e2 base parts B2 (achievements and the wall contract suite), R2f controls, R2g overlays, R2h meters and empty states, R2i provider and key guards, R2j copy 1 | 11 | |
| R3 | art and independent parts | R3a hero art, R3b bust art, R3c world art, R3d item frames and hand glyphs, R3e achievement wall, R3f graph, R3g chart painters, R3h QuestRow and page models | 8 | **CP1 art review** (owner) |
| R4 | dependent parts, shell pieces, copy 2 to 4 | R4a portrait, R4b camp, R4c road and day ring, R4d achievement item, R4e fog map and marks, R4f celebration art, R4g panel and icon, R4h Shell refactor, R4i HUD windows, R4j bottom bar, R4k header slots, R4l copy 2, R4m copy 3, R4n copy 4; R4o achievement map (conditional: only if R3e cut it) | 14 (+1) | |
| R5 | shell assembly and vertical slice (single task) | R5a | 1 | **CP2 shell and legibility** (owner; also confirms D6) |
| R6 | pages A | R6a Home, R6b Masteries, R6c Mastery sheet and skills, R6d Mastery goal tree, R6e Mastery edit window, R6f Achievements, R6g Stats, R6h Plan, R6i Benchmarks | 9 | |
| R7 | pages B and states | R7a Log, R7b Settings, R7c Honest, R7d About, R7e Onboarding, R7f Results, R7g Celebrations, R7h States | 8 | **CP3 all screens** (owner) |
| R8 | integration: tests, tools, docs only | R8a copy and i18n, R8b accessibility and contract suites, R8c performance and capture tools, R8d end-to-end | 4 | findings files |
| R9 | fix and polish (owns what the findings name) | R9 | 1 | full ladder green |
| R10 | review pack and release documents (single task) | R10 | 1 | **CP4 review pack** (owner) |

Total 68 tasks in 11 waves (69 if the conditional R4o runs).

Owner checkpoints (images go to `docs/design/pixel-quest/checkpoints/CP<n>/`): CP1 contact sheets of the hero, camp, overworld tiles, item frames, icons and type specimens at tiers 1 and 2 (the specimen includes the Chinese heading and banner of D28 and the `Il1 O0 AI Al` line); CP2 the new shell around the old pages at 1280 x 800 and 960 x 640, grain 1 to 3, en and zh-CN, plus whole Home and Achievements screens at R = 1.25 and 1.5 at physical size (D29) and the D6 wording; CP3 all 17 screens; CP4 the retaken `docs/release/review` set.

Where the owner's requested pure functions live: levels, practice level, band progress, seven ledges in R1h (`core/progress/levels.ts`); next item in R2a; branch levels and collection counts in R2b; results deltas and level-up beats in R2c; page models (garden, week pins, start level) in R3h.

## 5. Tasks

Every card ends with the gates it needs; G1 and G2 apply to every task unless it says "no tests". "Needs" lists the earlier tasks whose output the card imports.

### Wave R0 (single task, the only wave that edits frozen contracts)

**R0a - Shared contracts, pref plumbing, main-process zoom** | needs: none
Owns: `src/shared/{skins.ts,skins.test.ts,iconNames.ts,questViews.ts,types.ts,schema.ts,contract.test.ts}`; `src/main/persistence/{files.ts,prefs.ts}` and a new `src/main/persistence/prefs.skin.test.ts`; `src/main/index.ts`; `src/main/app/{window.ts,window.test.ts}`; `R/data/{mirror.ts,data.mirror.test.ts}`; `R/dev/memoryTransport.ts`; `R/app/appearance.ts` (the `Appearance` interface only); `F/settings/General.tsx` (the `setScale` handler only) and `F/settings/settings.test.tsx` (SET-01 c only); `scripts/seed-save.mjs`, `tests/seed/seed-save.test.ts`; `docs/design/v2-proposals/tools/{icons,render}.mjs` (header comment only); `docs/dev/contract-log/R0a.md`.
Reads: SK 2 (all), Appendix A of this file, `map/tests-tooling` 7 and Appendix D, `map/shell-ui` R1 and R12.
Do, in this order: (1) `skins.ts` and `iconNames.ts` and `questViews.ts` from Appendix A and B, character for character in meaning; (2) `DevicePrefs` gets `skin: Skin` and `readableText: boolean`; `prefsShape` gets both keys with **no default**, `DevicePrefsSchema` re-declares both **with** `.default(DEFAULT_SKIN)` and `.default(false)` (the later key wins; SK 2.3 explains both traps); the three default literals (`files.ts`, `mirror.ts`, `memoryTransport.ts`) and the typed literal in `data.mirror.test.ts` and `seed-save.mjs` get the new keys; `prefs.ts` drops an unknown stored `skin` before `safeParse` so the other prefs survive a downgrade; `Appearance` gets optional `skin?` and `readableText?` (behaviour comes in R1e); (3) `zoomFor(prefs.skin, prefs.uiScale)` is used for `createMainWindow({ zoom })` in `main/index.ts`, `window.ts` gets a `background` option (from `SKIN_META[resolveSkin(prefs.skin)].background`), and `General.tsx` sends `system:setZoom { factor: zoomFor(prefs.skin, factor) }`. That Settings line moved here from R7b: until it lands, changing the UI scale applies Electron zoom on top of the grain engine (the double scaling DS 2.2 removes) and corrupts the `devicePixelRatio` the engine reads, and CP2 is where the owner judges the pixel size; R7b only adds the re-send when the skin changes. The `system:setZoom` channel itself is unchanged; (3b) `skins.ts` also exports `BUILT_SKINS: readonly Skin[] = ['pixel']`, `resolveSkin(v: unknown, built = BUILT_SKINS): Skin` (`isSkin(v) && built.includes(v) ? v : DEFAULT_SKIN`), `zoomFor(skin, uiScale, built = BUILT_SKINS): number` (pixel grain after resolving gives 1, else `uiScale`) and `themeSelectable(skin, built = BUILT_SKINS): boolean` (the resolved skin has two themes); these signatures bind even if Appendix A.1 is ever rewritten: every consumer resolves, so a stored `summit` with no folder behaves exactly like `pixel` while `device.json` keeps the stored value; (4) add `/* global process, console, document, window */` to the two untracked design tools so `npm run lint` is green.
Accept: SKN-01 (an old `device.json` without the keys loads with defaults and keeps language, theme, uiScale, volume; `updatePrefs({ theme })` leaves `skin`; an unknown skin in a patch is rejected; the stored schema stays strict); SKN-02 (`updatePrefs({ skin })` survives reopen; a stored `skin: 'zzz'` falls back to `pixel` and the other prefs survive); `skins.test.ts` (`isSkin`, `SKIN_META` has a row for every id, `BUILT_SKINS` is `['pixel']`, `resolveSkin('summit')` and `resolveSkin('zzz')` are `'pixel'`, `zoomFor('pixel', 1.5) === 1`, `zoomFor('classic', 1.5) === 1` because classic is not built, `zoomFor('classic', 1.5, ['pixel', 'classic']) === 1.5`, `themeSelectable('pixel') === false` and `themeSelectable('classic', ['pixel', 'classic']) === true`); `window.test.ts` (zoom 1 for pixel, background colour passed); SKN-02b (a stored `summit` gives zoom 1 and the pixel background in `window.test.ts` and keeps `summit` in `device.json`, `prefs.skin.test.ts`); SET-01 c (the only assertion R0a edits in `settings.test.tsx`: under the default pixel prefs `system:setZoom` receives factor 1 while `uiScale` 1.5 is stored); `contract.test.ts` lists the exact `DevicePrefs` type including both keys. G5: `typecheck`, `lint` (green for the first time since the design tools landed), `test`.

### Wave R1 (foundations, 10 tasks, all need R0a)

**R1a - Fonts, type CSS, credits** | needs: R0a
Owns: `P/assets/fonts/**` (five woff2 subsets, `fusion-charset.txt`, `OFL-Jersey.txt`, `OFL-Fusion-Pixel.txt`, Fusion's `LICENSES/`, `README.md` with sources and the coverage report `COVERAGE.txt`), `P/fonts.css`, `P/css/{type,readable}.css`, `F/about/credits.ts`, `tests/skins/{fonts,assets}.test.ts`, `tests/skins/collectChars.ts`.
Reads: DS 3 (all), 3.6, 6.4; `docs/design/pixel-quest/font-tests/pixel-fonts.css` (THE production block: the only source of the families, the role variables and `.pq-figs`); **Read `font-tests/07-figs.png`, `08-chinese-display.png` and `02-chinese.png` before you start**; `scr/shell` 0.2; `scr/about` 2 (credits).
Do: copy the subsets from `/tmp/iwbam-assets/fonts/subset` (or rebuild, rule 8): `jersey-{10,15,20,25}-latin.woff2`, `fusion-pixel-12-zh_hans-gb2312.woff2` and `fusion-charset.txt`, about 243 KB of fonts; `fonts.css` is `font-tests/pixel-fonts.css` with the `url()`s pointed at the vendored files, every selector under `html[data-skin='pixel']`, and the two unshipped `... Pixel` alternative families left out unless the owner chose them at CP1: the families `PQ Text` (Fusion catch-all plus Jersey 10 through `unicode-range` and `size-adjust 155.5556%`), `PQ Num` (Jersey 15, digits and `% + , . : /` only, `size-adjust 225%`, **no space and no letter in its range**), `PQ Head` (Jersey 20, `size-adjust 170%`, Latin range only) and `PQ Display` (Jersey 25, `size-adjust 146.4286%`, Latin range only), `PQ Punct` (Fusion, U+2014, U+2018 to U+201D, U+2026), `font-display: block`, and the role variables `--font-text/num/head/display/read` (the Head and Display stacks end in `'Noto Sans SC Variable'`, which supplies their CJK; the zh-CN stacks put `PQ Punct` first); `type.css` is the Tailwind bridge of DS 3.4 (`text-xs..text-base` to the Text role 12/16, `text-xl` to Head 20/32 weight 600, `text-2xl` to Display 28/40 weight 600, `font-medium` and `font-semibold` to weight 400 outside those two roles, `font-synthesis: none`, tabular figures, role line-heights replacing the global `:lang(zh-CN)` line-height for pixel, `.pq-read`) plus the `.pq-figs` rule exactly as in `pixel-fonts.css` (each role redeclares `--font-figs` and `--lh-figs`, so the class is a no-op in Head and Display and its line is 20 px elsewhere); `readable.css` implements `html[data-readable]` (Inter and Noto Sans SC at the sizes of DS 3.4, art and layout unchanged); `credits.ts` adds Jersey, Fusion Pixel Font (with the new optional `note` field: "Includes Ark Pixel, Cubic 11, Galmuri and Boutique Bitmap 9x9 (SIL OFL-1.1)") and game-icons.net (CC BY 3.0, url `https://game-icons.net`) and updates the comment on line 1; `tests/skins/collectChars.ts` is a pure port of `docs/design/pixel-quest/tools/collect-chars.mjs` (the non-ASCII characters of `src/shared/locales/{en,zh-CN}/*.json` and of the bilingual data modules).
Accept: ABT-03 (every folder under `S/*/assets/*` holds an `OFL*` or `LICENSE*` file and its name appears in `CREDITS`); SKN-14 type grid (parse `fonts.css` and `type.css`: every pixel-family `font-size` is `calc(12|20|28px * var(--ui-scale))`, every line-height a multiple of 4px, the `size-adjust` values are 155.5556, 225, 170 and 146.4286 (DS 3.3), the `PQ Num` range is exactly digits and `% + , . : /`, and `.pq-figs` reads only `--font-figs` and `--lh-figs`); **FNT-01 charset guard** (`tests/skins/fonts.test.ts`: every non-ASCII character of the en and zh-CN locale JSON and of the bilingual data modules is in `fusion-charset.txt`, or in Jersey's declared range, or on the allow-list `['∞']`; a planted fixture character outside all three fails; it runs in every wave, so a wave that adds a rare zh character turns red instead of falling back to Noto Sans SC in the middle of a word); the woff2 files total at most 260 KB; `COVERAGE.txt` records 668 of 668 ideographs and 14 of 14 punctuation marks found (run `tools/check-zh-coverage.py`). **G4 substitute: render a specimen page** (digits, `273.0 h`, `1,022 / 1,980 XP`, `492 h 17 min`, `技能合计`; the line `Il1 O0 AI Al`; the cases A to G of `font-tests/07-figs.html` with the vendored files; and a Chinese heading and a Chinese banner (`你达到了 17 级。`) at tier 1 and tier 2, DS 3.3) with `node docs/design/v2-proposals/tools/render.mjs --scale 1` and `--scale 2` and Read it: no glyph may fall back, no digit may overhang its line, and the specimen goes into the CP1 folder for the owner (D28).

**R1b - Tokens, cascade layers, first paint, token tests** | needs: R0a
Owns: `R/styles/{tokens,index,base}.css`, `src/renderer/index.html`, `P/tokens.css`, `tests/a11y/{skinTokens.ts,skins.contrast.test.ts,cascade.test.ts}`, `tests/a11y/fixtures/skin-tokens.css`, `tests/skins/{pixel-units,target}.test.ts`.
Reads: DS 4 (all), 2.1, 5.12; `map/tests-tooling` 4.6; `map/shell-ui` 6.
Do: `tokens.css` carries the pixel palette in the three blocks the tests parse (`:root`, `:root[data-theme='dark']`, `:root:not([data-theme='light'])`), all identical, 6-digit hex, `color-scheme: dark`: `paper #1A1C2C`, `paper-raised #29366F`, `paper-sunken #12131F`, `ink #F4F4F4`, `ink-soft #94B0C2`, `line #333C57`, `line-strong #94B0C2`, `accent #FFCD75`, `accent-ink #1A1C2C`, `jade #38B764`, `jade-ink #A7F070`, `gold #FFCD75`, `focus #73EFF7`, `danger #FF8FA3`, `vermilion #EF7D57`, `goal-1..8` unchanged, the reduce-motion rules unchanged; `P/tokens.css` holds the rest under `html[data-skin='pixel']`: `--band #3B5DC9`, `--band-hover #4262CF`, `--band-pressed #2B469C`, `--band-hi #6C8BE6`, `--track #333C57`, `--pq-*` sprite palette and the four tier ramps (DS 4.5), `--px: calc(2px * var(--ui-scale))`, `--tpx: calc(1px * var(--ui-scale))`, `--target: max(calc(12 * var(--px)), 24px)`, the hard `--shadow`, the checker `--scrim`, default `--frame-top/right/bottom/left`, `--hud-h`, `--bar-h`. `index.css` starts with `@layer theme, base, components, utilities, skin;`, keeps the `@theme` colour map, imports tokens and base. The three palette blocks stay **unlayered** (the contrast test regex-parses them); `skinTokens.ts` also exports `skinTokenSelectors(id)` (the three selectors of SK 5.2 item 3) and a small specificity calculator. `base.css`: focus ring `outline: calc(2 * var(--px)) solid var(--focus); outline-offset: var(--px)` for pixel, the old 2px rule for other skins; the global `:lang(zh-CN)` line-height only under `html:not([data-skin='pixel'])`. `index.html`: `<html lang="en" data-skin="pixel">`, nothing else.
Accept: A11Y-01 and A11Y-04 untouched and green; SKN-12 `readSkinTokens(skin, theme)` helper (not a `*.test.ts` file) and `skins.contrast.test.ts` loop over `SKIN_META` (the DS 4.2 ratios asserted for pixel; a skin without a block yet is skipped with a visible `it.skip` reason); SKN-15 pixel-units (rule 6) passes on the empty `P/css` and fails on a planted `border-radius` and a planted `13px` fixture string, and skips `P/tokens.css` (it defines the units) and the generated `P/frames.css`; `tests/smoke.test.ts` and `security.test.ts` still pass (CSP byte-identical); SKN-12b (`cascade.test.ts`): the calculator gives 0,1,0 / 0,2,0 / 0,2,0 for the three `tokens.css` blocks and 0,2,1 / 0,3,1 / 0,3,1 for `skinTokenSelectors('x')`, every skin selector is strictly above every pixel one, and the fixtures (a dark-only and a light-only skin block in `fixtures/skin-tokens.css`) parse to exactly those selectors; SKN-16 (`target.test.ts`): `--target` evaluates to at least 24 CSS px at `--ui-scale` 0.5, 0.667, 0.8, 1, 1.5 and 2 (a three-line evaluator of `max(calc(N * var(--px)), Mpx)` with `--px = 2px * scale`) and to exactly `12 * --px` from `--ui-scale` 1 upward; R8b adds the per-file greps and the real-browser sweep. G4: old pages in the navy palette (colours only).

**R1c - Kit core: sprites, canvas, dither, geometry, palette, kit screenshots** | needs: R0a
Owns: `K/{sprite.ts,PixelSprite.tsx,PixelCanvas.tsx,palette.ts,dither.ts,geometry.ts}` with colocated tests, `scripts/shot-kit.mjs`.
Reads: DS 2.4, 5.8, 5.14, 6.3 (matrix rules); SK 3.1.
Do: `sprite.ts` is pure: `type Grid = readonly string[]`, `validateGrid(rows, palette)`, `runsOf(grid)` (one SVG path `d` per letter made of `M x y h w v1 h-w z` runs), `overlay(layers)`, `silhouette(grid)` (every lit cell becomes one letter), `flipX`, a memo cache; `PixelSprite` renders `<svg viewBox shape-rendering="crispEdges">` with one `<path>` per letter, `fill: var(--token)`, width and height `calc(W * var(--px))`, `role="img"` plus `<title>` when labelled, otherwise `aria-hidden`; `PixelCanvas` takes `draw(ctx, { w, h, css })`, runs it in `useEffect` only, reads CSS variables once through `getComputedStyle`, repaints when the optional `version` prop changes, guards `getContext`, sets `image-rendering: pixelated`, is `aria-hidden` unless labelled; `palette.ts` holds the 16 sprite colours and tier ramps with their `--pq-*` names; `dither.ts` has the Bayer 4 x 4 matrix, `ditherAt(level, x, y)` and the 1 art px checker as a data URI; `geometry.ts` has `dotsOnCircle(r, n)`, `blocks(fraction, n)` (whole blocks plus one partial) and `snap`. `shot-kit.mjs <module> <export> [propsJson] [--m 1|2|3] [--scale 1|1.25|1.5|2] [--size WxH] [--lang en|zh-CN]` loads the module with `scripts/lib/load-ts.mjs`, renders it with `react-dom/server`, wraps the markup in a page that links the repo's token, font and skin CSS (read from disk), and screenshots it with Playwright's Chromium exactly as `docs/design/v2-proposals/tools/render.mjs` does (including `--allow-file-access-from-files`); output `.shots/<id>/<name>.png`. `PixelCanvas.tsx` also exports `recordPaint(draw, w, h)`, which runs a `draw(ctx)` against a recording `Ctx2D` and returns an SVG string of the recorded rects, so a gallery can show canvas art (jsdom and `renderToStaticMarkup` never run effects).
Accept: SPR-01 path-run strings by string equality for three fixtures; `validateGrid` rejects ragged rows and unknown letters; property (fast-check): painting `runsOf(grid)` back reproduces the grid; SPR-02 `PixelSprite` markup (viewBox, `crispEdges`, labelled versus decorative); SPR-03 `PixelCanvas` calls `draw` once per `version`, never during render, never when `getContext` returns null; DTH-01 25 %, 50 % and 75 % give exactly 4, 8 and 12 lit cells in the 4 x 4 matrix; GEO-01 `dotsOnCircle(12, 30)` fixture and `blocks(0.516, 10)` is 5 whole plus 0.16. Manual: one `shot-kit` run of `PixelSprite` with a 4 x 4 grid at `--m 1` and `--m 2`; Read both.

**R1d - 9-slice frames** | needs: R0a
Owns: `K/frames.ts`, `K/frames.test.ts`, `scripts/gen-pixel-frames.mjs`, `P/frames.css` (generated), `tests/scripts/pixel-frames.test.ts`.
Reads: DS 5.1 (formula and table), 4.1 (colours), kit sheet `docs/design/pixel-quest/grain-tests/kit-sheet.html`.
Do: the generator of DS 5.1 (slice `S = 2c + 1`, `depth = min(x, y, r, b, x+y-n, r+y-n, x+b-n, r+b-n)`, outline, line, bevel highlight on the top and left ring pixels, shade on bottom and right) as pure functions; `FRAME_SPECS` for window (3 rings, notch 2, slice 5), button primary, secondary, ghost and danger (2 rings, notch 1, slice 3), input (notch 0, slice 2), item slot (slice 4), toast (no bevel, notch 1), tooltip, portrait (2 art px, no notch); colours are literal hex inside `frames.ts` (do not import `K/palette.ts`, a sibling); `frameSvg(spec)`, `frameDataUri(spec)`; the script writes `P/frames.css` as one `html[data-skin='pixel'] { --pq-frame-<name>: url("data:image/svg+xml,...") }` line per frame plus the `slice` and `width` helper variables; output Prettier-clean, one declaration per line; `--check` compares with the committed file.
Accept: FRM-01 string-equality fixtures for the window frame (11 x 11 matrix, expected run counts per tone); FRM-02 symmetry property (the frame matrix equals its mirror image in x and y except the bevel tones); FRM-03 freshness (`gen-pixel-frames.mjs --check` passes); the file is at most 400 lines. G4: a page with `border-image` boxes of every spec at `--scale 1`, `1.25`, `2`; Read: edges whole, notch visible, no seam at slice joins.

**R1e - Grain engine and appearance plumbing** | needs: R0a
Owns: `K/grain.ts`, `K/grain.test.ts`, `R/app/appearance.ts`, `R/data/appearance.ts`, `R/main.tsx`, `R/dev/{devTransport.ts,clockCtx.ts}`, `R/visuals/usePalette.ts`, new tests `R/app/appearance.skin.test.tsx` and `R/visuals/usePalette.test.tsx`, DAT-08 additions in `R/data/data.transport.test.ts`.
Reads: DS 2.2, 2.3; SK 2.2 rows 5, 6, 8; `map/tests-tooling` 7.2, 9.
Do: `grainFor({ dpr, uiScale })` returns `{ m, uiScaleCss, fidelity }` with `m = clamp(round(S * R), 1, 4)`, `--ui-scale = m / R` and `fidelity = m / (S * R)` (DS 2.2), plus the pure `needsReadableHint(fidelity) = fidelity < 0.9` that Settings uses (R7b); `tierFor(...)` returns `full | medium | compact | tight` from art-pixel width (576, 440, 300) and the `short` flag under 280 high; `applyAppearance(root, a)` now **returns a cleanup** (the existing `useEffect(() => applyAppearance(...))` picks it up, so `App.tsx` needs no edit): sets or removes `data-skin` and `data-readable`, writes `--ui-scale` through the engine when `SKIN_META[skin].grain === 'pixel'` (else the clamped preference as today), writes `data-tier` and `data-short` (ResizeObserver on `<html>`; re-armed by `matchMedia('(resolution: Xdppx)')`), `data-hidden` on `visibilitychange`; `appearanceFromHash(hash, locale, { dev })` honours `skin`, `readable` and `grain=1..3` (forces `m`) only when `dev` is true (`main.tsx` passes `!__RELEASE__`); `appearanceFromPrefs` passes `resolveSkin(prefs.skin)` and `readableText` (an unbuilt id in the hash resolves the same way); `main.tsx` passes the hash look to `createDevTransport`, which now accepts `skin`, `readableText`, `now` (ISO) and `tz` (minutes): a `shiftedClock(base, startAt)` starts the demo clock at `now` and lets it run; `usePalette` observes `['data-theme', 'data-skin', 'data-readable']`.
Accept: GRN-01 the DS 2.2 table for R in {1, 1.25, 1.5, 1.75, 2, 3} and the eight presets, with its fidelity column (0.80 at R = 1.25, 1.33 at 1.5, 1.14 at 1.75, 1.20 at 2.5, 1.00 at 1, 2 and 3); GRN-04 `needsReadableHint` is true for 0.80 and 0.89 and false for 1.00, 1.07 and 1.14; SKN-02b (appearance half) a stored `summit` gives `data-skin='pixel'` and the pixel grain; GRN-02 tier thresholds and `data-short`; GRN-03 `grain=2` override; SKN-03 `applyAppearance` sets and removes the attributes and its cleanup removes every listener; SKN-05 the palette re-reads on `data-skin`; APP-02 unchanged (an appearance without `skin` still clamps `--ui-scale` to 0.8 and 2); DAT-08 prefs to appearance includes the skin; dev transport: with `now=2026-10-05T14:20:00Z&tz=0` the AI mastery has 982,920 rolled seconds and the chain is 7 with best 24.

**R1f - Icon pipeline** | needs: R0a (art task, high effort allowed)
Owns: `scripts/{gen-pixel-icons.mjs,lib/pixel-raster.mjs,lib/pixel-icon-plan.mjs}`, `P/assets/game-icons/**` (about 60 vendored SVGs, `LICENSE.txt`, `NOTES.md`, `AUTHORS.json` = the sorted authors whose icons actually ship), `P/icons.generated/*.ts`, `P/icons.ts`, `K/icons.ts`, `tests/scripts/pixel-icons.test.ts`, `P/icons.test.ts`.
Reads: DS 6.1, 6.2, Appendix B of this file; the prototype `docs/design/pixel-quest/tools/raster-icons.mjs`; evidence `grain-tests/icons-contact.png`.
Do: port the prototype (supersample 8x with resvg, area-preserving threshold between 0.15 and 0.85, drop 1 px specks, fill 1 px pinholes, 3-tone bevel by neighbours, 1 px outline in the margin, optional `bold` stroke) into `pixel-raster.mjs`; `pixel-icon-plan.mjs` is the table of Appendix B (name, ref, sizes, bold, alternates); vendor the SVGs from `/tmp/iwbam-assets/game-icons/icons/ffffff/transparent/1x1/<author>/<name>.svg` (rule 8) with the CC BY 3.0 text and the contributor list; `gen-pixel-icons.mjs` writes `P/icons.generated/{nav,regions,glyphs,items,misc}.ts` as `Record<'name@size', { outline, hi, base, shade }>` (path-run strings), Prettier-formatted (the script calls the repo's Prettier; a long value stays on its own line, so count lines), each file at most 400 lines, `--check` mode; `K/icons.ts` is the shared name to source map (`ICON_REFS`: `Record<IconName, { kind: 'gi' | 'hand'; ref?: string; sizes: readonly IconSize[] }>`); `P/icons.ts` is the pixel lookup `iconRuns(name, size)` (globs `./icons.generated/*.ts` and `./sprites/icons.*.ts`, `nearestSize`).
Accept: ICO-01 the rasteriser on a synthetic square SVG (lit count equals ink mass within 1, specks removed, outline ring present); ICO-02 the plan covers exactly `ICON_NAMES` minus the hand set; ICO-03 freshness (`--check`); ICO-04 every generated grid has all four tones and no isolated pixel; `P/icons.test.ts` resolves every generated name at every declared size. G4: a contact sheet of all generated icons at `--m 1` and `--m 2` (`render.mjs`); Read it and write into `NOTES.md` which icons fail the legibility look and which alternate or hand matrix replaces them (travel icons, `delapouite/huts-village`, the 16 px glyphs); the list goes in the final message and into CP1.

**R1g - Skin core: types, context, registry, facade, base-part registry, boundary test** | needs: R0a
Owns: `S/{index.ts,types.ts,context.ts,registry.ts,define.ts,parts.tsx}`, `S/_fallback/{index.ts,DataTable.tsx}`, `P/index.ts`, tests `S/{registry,parts}.test.ts(x)` and `S/_fallback/DataTable.test.tsx`, `tests/skins/boundary.test.ts`.
Reads: SK 3.1, 3.3, 4.1, 4.2, 5; Appendix A.3 of this file.
Do: `types.ts` has `SkinDefinition` (`id`, `paletteVars`, `styles?`, `parts: Partial<SkinParts>`, `feel?`), the 17 `SkinParts` (the 15 of SK plus `HeatmapPainter` and `BarsPainter`) with the props of Appendix A.3; `context.ts` has `SkinContext` whose default value is `{ id: DEFAULT_SKIN, def: <empty definition>, parts: baseParts, version: 0 }` and `useSkin()`; `registry.ts` has `availableSkins()` from `import.meta.glob('./[!_]*/index.ts')`, `loadSkin(id)` (pixel static, unknown id or a failed chunk returns pixel, never a blank screen); `define.ts` has `defineSkin` and `collectParts(modules)` (checks every module's `part.name`); `parts.tsx` is the facade with 17 dispatchers (`Panel`, `Icon`, `ShellFrame`, ...) that read `useSkin().parts`; `_fallback/index.ts` builds `baseParts` with `import.meta.glob('./*.tsx', { eager: true })`; `DataTable` is the shared table alternative (caption, header row, rows, optional "Table" toggle with `aria-expanded`), re-exported by `S/index.ts` together with `useSkin`, `availableSkins` and the facade parts; `P/index.ts` is the pixel definition (`paletteVars`, `parts: collectParts(import.meta.glob('./parts/*.tsx', { eager: true }))`, `feel.confetti` colours) plus side-effect globs for `./*.css` and `./css/*.css`.
Accept: SKN-04 registry (`availableSkins()` equals `['pixel']`, never lists `_kit` or `_fallback`, unknown id gives pixel, a rejecting loader gives pixel); SKN-04b `availableSkins()` equals `BUILT_SKINS` (the renderer glob and the shared list cannot drift); SKN-06 facade (renders the context's part, the default context renders the fallback part, props pass through, `displayName` set); SKN-11b boundary test: (a) files outside `R/skins/` import skins only through `@renderer/skins` (index, parts, types, context), (b) files under `S/**/parts/**` and `S/_fallback/**` import nothing from `@renderer/data/**` or `@renderer/features/**`, (c) nothing imports `skins/<id>/**` from outside that skin; `DataTable` renders caption, headers and rows and passes axe.

**R1h - Levels, practice level, band progress, ledges, regions** | needs: R0a (pure, core and shared gates 90 and 85)
Owns: `src/core/progress/{levels.ts,levels.test.ts,index.ts}`, `src/shared/{regions.ts,regions.test.ts}`.
Reads: `map/data-visuals` 3.1 to 3.6, 3.10; `scr/shell` 2; `scr/mastery` 2; spec D region table (`../v2-proposals/specs/D-pixel-quest.md` section 3).
Do: `levelOfSec`, `levelStartSec`, `levelProgress(sec): LevelProgress` (Appendix A.2), `pipLayout(level, maxPips)` (`pips` and `hoursPerPip`: while `2L + 1 <= maxPips` one pip per hour, else `k = ceil(span / maxPips)` and `pips = ceil(span / k)`), `practiceLevel` and `practiceRings(level) = floor(level / 10)`, `rankBand(sec)` (index, `startHours`, `nextHours | null`, `intoSec`, `spanSec`, `fraction`, `remainingSec`), `ledgesToNextRank(sec)` (the seven ledges: every level square strictly above the position and below the next rank mark, then the rank itself, merged into one entry when a level square equals the mark; none at Master), `squareCell(i)` and `levelSquare(level)` (growing-square order); `regions.ts`: `REGIONS` (12 entries: EN and ZH region names from the spec D table, icon name `region.<i>`, biome 0 to 4), `OUTFITS` (four tiers with EN and ZH outfit names and three gear names each: Head, Body, Hand; names are cosmetic, glossary-safe, no banned word; list the ZH ones for native review), `outfitTier(rank) = floor(rank / 3)`, `nextOutfit(rank)`, `fogPercent(i, rank)` (0 for `i <= rank + 1`, else `min(75, 25 * ceil((i - rank - 1) / 2))`), `heroPosition(rank, fraction)`. Export `levels.ts` from `core/progress/index.ts`.
Accept: LVL-01 boundaries `L*L*3600 - 1` and `L*L*3600` for L = 1 to 200 agree with an integer guard; LVL-02 goldens: 982,920 s gives Lv 16, span 33 h, start 921,600 s, next 1,040,400 s, into 61,320 s, 17 lit pips, partial 0.033, XP 1,022 of 1,980, 57,480 s left (15.97 h); 744,300 s gives Lv 14; 45,000 s gives Lv 3; 1,772,220 s gives Lv 22 (span 45, 8.283 h in, 36.72 h to Lv 23); LVL-03 property: monotone, `start <= sec < next`, practice level at least the highest mastery level; LVL-04 ledges for 982,920 s: +15.97, +35, +37, +39, +41, +43 and +16 (sum 226.97), and the count per rank band 4, 5, 3, 6, 8, 10, 19, 21, 17, 9, 6; LVL-05 `squareCell` is injective on 0 to 9,999 and inside 100 x 100, 273 cells are a 16 x 16 block plus 17; LVL-06 `pipLayout`: Lv 16 at 36 gives 33 pips, Lv 19 at 40 gives 39, Lv 20 at 40 gives 21 pips of 2 h, Lv 100 at 40 gives 34 pips of 6 h; RGN-01 the fog table for every rank (hero in region 4: 0 up to region 5, 25 for 6 and 7, 50 for 8 and 9, 75 for 10 and 11) and a monotone property; RGN-02 outfit tiers and next-outfit hours 100, 1,000, 7,500; every bilingual name non-empty and free of the ban lists.

**R1i - Number formats and copy hazards** | needs: R0a
Owns: `src/shared/i18n/{format.ts,format.test.ts}`, `src/core/demo/{titles.ts,demo.test.ts}` (and `sessions.ts` only for the optional date spread), `src/shared/achievements.ts` (one description only), `docs/dev/contract-log/R1i.md`.
Reads: `scr/shell` 0.3; `scr/achievements` 2 (date format) and 6 (hazard); `scr/benchmarks` 6 (hazard).
Do: `formatHoursFixed(lang, sec, units, digits = 1)`, `formatHoursFloor` (truncates), `formatHoursCeil(..., digits = 0)`, `formatPercentSpaced(lang, fraction, digits = 1)` (`51.6 %`), `xpMinutes(intoSec)`, `formatDateNumeric(lang, at, tzOffsetMin)` (`10/5/2026`, zh `2026/10/5`, zone injected); rename the demo benchmark `Missed deadline` / `错过的期限` to `Earlier target` / `更早的目标` (`titles.ts:51`); change the streak description at `achievements.ts:65` to "A Rest Token can cover one day off, but covered days do not count." and zh "休息券能补上休息的那一天，但被补上的那天不计入天数。"; optional and cut first: give the demo's unlocks distinct deterministic `unlockedAt` dates.
Accept: FMT-01 982,920 s gives `273.0 h`; 8.9833 h floors to `8.9 h` (zh `8.9 小时`); 15.97 h ceils to `16 h`, 226.97 h to `227 h`, 65.52 h to `66 h`, 43.25 h at one decimal to `43.3 h`; 0.5162 gives `51.6 %`; 61,320 s gives 1,022 XP; FMT-02 numeric dates in both languages with an injected zone; demo.test: no title or note of the demo world matches the ban lists of `tests/i18n/copyLint.ts`; `tests/scripts/export-copy.test.ts` and the achievements table tests still pass.

**R1j - Capture options for `npm run shot`** | needs: R0a
Owns: `scripts/shot.mjs`, `scripts/lib/shot-args.mjs`, `tests/scripts/shot-args.test.ts`.
Reads: Appendix E; `map/tests-tooling` 9.
Do: extend `shot.mjs` (usage line included) with `--skin <id>`, `--grain 1|2|3`, `--readable`, `--now <ISO>`, `--tz <minutes>`, `--results always|events|never` (they become hash params of Appendix E, validated against `SKINS` from `@shared/skins`), `--dpr 1|1.25|1.5|2` (the capture's Playwright `deviceScaleFactor`, not a hash param: the app's grain engine then picks its own `m`, which is what CP2 needs; `--grain` still forces `m`), and the scripted steps `--click <selector>` (repeatable), `--fill <selector>=<text>`, `--press <key>`, `--wait <ms>` executed in the given order after `html[data-ready]` and before the screenshot; argument parsing lives in `shot-args.mjs` as a pure function. The existing `--size`, `--lang`, `--theme` behaviour is unchanged; without the new flags the old command line produces the same hash.
Accept: SHT-01 `parseShotArgs` for every flag (hash string, order of steps, validation errors for an unknown skin or a non-numeric `--tz`, `--dpr` accepts 1, 1.25, 1.5 and 2 only); one real run `npm run shot -- "home?demo=1" r1j --skin pixel --now 2026-10-05T14:20:00Z --tz 0 --grain 2` writes a PNG (the page may still look old; the hash is what is checked).

### Wave R1x (follow-ups from the R1 review, 6 tasks; added by the lead on 2026-10-08)

Each card fixes findings of the R1 reviews that later waves depend on. The finding texts are in the R1 review results; the cards restate what must change. Owns are disjoint; the R1 card that first owned each path is named so the fixer reads it.

**R1x1 - Pixel body text and Readable weights** | needs: R1a, R1b
Owns: `src/renderer/src/styles/base.css`, `P/css/type.css`, `P/css/readable.css`, `tests/skins/fonts.test.ts`.
Reads: the R1a and R1b cards; DS 3.3, 3.4; `tests/a11y/skinTokens.ts` (its `specificity()` helper).
Do: (1) base.css: the unlayered `body` rule keeps `margin`, `background` and `color` for every skin, but its `font-family` and `line-height` move to `html:not([data-skin='pixel']) body`, because an unlayered rule beats every `@layer skin` rule and pixel text without a `text-*` class otherwise stays Inter 16/24; (2) type.css adds `html[data-skin='pixel'] body { font-family: var(--font-text); font-size: calc(12px * var(--ui-scale)); line-height: calc(16px * var(--ui-scale)) }` in the skin layer; (3) Readable mode must restore weights 500 and 600 regardless of file order: give the readable.css weight rules a higher specificity than the type.css weight reset (or wrap the reset in `:where()`); the order of `P/css/*.css` must not matter (rule 6); (4) tests: use `specificity()` to prove each readable weight rule out-ranks the type.css reset, and pin the new body rule and the scoped base.css rule.
Accept: tests above green; SKN-14 and SKN-15 still green; render the R1a specimen (`docs/design/pixel-quest/checkpoints/CP1/R1a-specimen.html`) with `data-readable` set and Read it: semibold text renders at 600. Gates G1, G2 (`tests/skins`, `tests/a11y`).

**R1x2 - Kit ramps: the shade tone for ui and done** | needs: R1c, R1b
Owns: `K/palette.ts`, `K/palette.test.ts`, `K/PixelSprite.tsx`, `K/PixelCanvas.tsx`, `K/PixelCanvas.test.tsx`, `docs/dev/contract-log/R1c.md`.
Reads: the R1c card; Appendix C (the ui ramp `#FFFFFF #D3E1EA #94B0C2 #566C86`, the done ramp ending in `#257179`); `P/tokens.css` (it now declares `--pq-ui-shade` and `--pq-green-shade`).
Do: (1) `UI_RAMP_VARS` and `DONE_RAMP_VARS` get the fourth tone `s` from those two variables, and `PixelSprite` stops throwing for it; test every ramp letter of Appendix C resolves; (2) `PixelCanvas` `recordPaint` escapes attribute values it interpolates (a quote in a fill must not break the markup), with a test; (3) the 'never draws before the canvas is attached' test proves `draw` is not called (not only `getContext`), without `as never`; (4) the contract log lists the real signatures (`validateGrid(rows, palette = SPRITE_LETTERS)`, `silhouette(grid, letter = 'W')`) and every export later tasks use (DrawArgs, gridWidth, PALETTE_LETTERS, SPRITE_LETTERS, RAMP_LETTERS, RAMP_TONE_VAR, UI_RAMP, DONE_RAMP, TierRamp, BAYER_4X4, litCount, Point, BlockResult).
Accept: tests above; `tests/skins/palette-parity.test.ts` still green. Gates G1, G2 (`K/`).

**R1x3 - Levels and regions** | needs: R1h
Owns: `src/core/progress/levels.ts`, `src/core/progress/levels.test.ts`, `src/shared/regions.ts`, `src/shared/regions.test.ts`.
Reads: the R1h card; DS 6.3 (Region tile: biomes 0 meadow, 1 village sand, 2 stone, 3 lake, 4 sky) and the gear rows; `scr/mastery` (gear names and outfit tiers); the R3a and R3c cards (what the art draws); `src/shared/ranks.ts`; `src/shared/iconNames.ts`.
Do: (1) `levelOfSec` never loops on non-finite or huge input: NaN and negative give 0, Infinity gives the level of the largest safe value, and the level is computed from `Math.floor(Math.sqrt(...))` with a one-step integer correction instead of counting up from 0; test Infinity, NaN, -1, 0, 3599, 3600, 10,000 h and 1e12 s; (2) regions.ts biome codes follow DS 6.3 exactly (fix the comment and every region: Village is village sand, Forest Keep is meadow or as DS 6.3 maps it, Sky Bridge is sky, Star Temple is sky or stone as DS 6.3 maps it; if DS 6.3 and the screen specs disagree, follow DS 6.3 and say so in the contract log); (3) `rankName` and `minHours` are derived from `RANKS` instead of copied, and `icon` is typed `IconName`; (4) gear names agree with the art cards and the screen spec (cloth cap at tier 0; mail in the tier-1 body; the cape is not a hand item; the tier-3 hand item is a shield), English and Chinese; (5) tighten the weak tests named in the R1h review (exact ledge hours, LVL-05 cells 256 to 272, the AI `rankBand` spanSec 900,000 and remainingSec 817,080); (6) `npx prettier --write` the four files.
Accept: tests above; core and shared coverage 90 % lines and 85 % branches. Gates G1, G2 (`src/core/progress`, `src/shared`).

**R1x4 - Screenshot capture: physical pixels and the skin list** | needs: R1j
Owns: `scripts/shot.mjs`, `scripts/lib/shot-args.mjs`, `tests/scripts/shot-args.test.ts`.
Reads: the R1j card; DS 2.2; D29.
Do: (1) with `--dpr` the PNG is captured at device scale (`scale: 'device'`), so a 1.5 capture of a 1280x800 window is 1920x1200 physical pixels; without `--dpr` nothing changes; (2) validate `--skin` against `SKINS` from `src/shared/skins.ts` (load it with the repo's existing TypeScript loader for scripts, as other scripts do) instead of a vendored list; fix the contradictory comment; (3) validate `--now` as an ISO instant and `--tz` as an integer at the command line; tests for a missing value (a flag as the last argument), a malformed `--fill`, a negative or non-numeric `--wait`, and the new `--lang`/`--theme` rejection; (4) `npx prettier --write` the owned files (no new trailing commas).
Accept: tests above; one real capture `npm run shot -- "home?demo=1" r1x4 --dpr 1.5` gives a 1920x1200 PNG (check with `sips -g pixelWidth -g pixelHeight` or a PNG header read), then delete `.shots/r1x4`. Gates G1, G2 (`tests/scripts/shot-args.test.ts`).

**R1x5 - Frames: fixtures and the missing control frames** | needs: R1d
Owns: `K/frames.ts`, `K/frames.test.ts`, `scripts/gen-pixel-frames.mjs`, `P/frames.css`.
Reads: the R1d card; DS 5.1, 5.2, 5.4; `docs/design/pixel-quest/grain-tests/kit-sheet.html` (btnYP pressed primary with the bevel inverted, inpBad invalid input in rose, the disabled frame in slate).
Do: (1) FRM-01 becomes string equality: a fixture of the full 11x11 window matrix and of the `frameSvg` output for one frame; (2) add the pressed primary, invalid input and disabled frames to `FRAME_SPECS` and to the generated `frames.css` so R2f never needs a hex colour; (3) type the frame names (`FrameName` union; `FRAME_SPECS: Record<FrameName, FrameSpec>`); (4) the generated `frames.css` starts with a "generated by scripts/gen-pixel-frames.mjs, do not edit" header and the freshness test still passes; (5) `npx prettier --write` the owned sources.
Accept: tests above; `node scripts/gen-pixel-frames.mjs --check` passes. Gates G1, G2 (`K/`).

**R1x6 - Icons: per-size hand overrides and an owner for every failing icon** | needs: R1f
Owns: `scripts/gen-pixel-icons.mjs`, `scripts/lib/pixel-icon-plan.mjs`, `scripts/lib/pixel-raster.mjs`, `P/icons.generated/**`, `P/assets/game-icons/**`, `tests/scripts/pixel-icons.test.ts`.
Reads: the R1f card; Appendix B; DS 6.2; `P/assets/game-icons/NOTES.md`.
Do: (1) the icon plan supports a hand override per size (`name@size`), so an icon can be generated at 32 and 48 and hand-drawn at 12, 16 or 20; the generator skips those sizes and the icon resolver takes the hand grid from `P/sprites/icons.*.ts` (R3d draws them); (2) NOTES.md gives every failing icon of the R1f review a settled answer: an alternate source icon that passes the look, or a `name@size` hand entry for R3d (the decision of the lead: small sizes that fail become hand entries; no blob ships), and lists the `name@size` entries R3d must draw; (3) remove the vendored SVGs that nothing references (delapouite/walk, delapouite/steam-locomotive, lorc/galleon, lorc/horse-head, skoll/zeppelin, skoll/footsteps, lorc/campfire) unless the plan uses them, and keep the credits consistent (ABT-03); (4) the 400-line limit is checked before files are written, `--check` reports every stale file, and the tests named in the R1f review really exercise the isolated-pixel rule and the speck removal.
Accept: tests above; `node scripts/gen-pixel-icons.mjs --check` passes; the contact sheet of the generated icons (render it as R1f did) shows no blob at the sizes still generated. Gates G1, G2 (`tests/scripts/pixel-icons.test.ts`, `P/icons.generated`).

### Wave R1y (second follow-up from the R1x reviews, 3 tasks; added by the lead on 2026-10-08)

**R1y1 - Readable text really switches family and size** | needs: R1a, R1x1
Owns: `P/fonts.css`, `P/css/readable.css`, `tests/skins/fonts.test.ts`.
Reads: the R1a and R1x1 cards; DS 3.3, 3.4 (line 240: under Readable every pixel family becomes Inter / Noto Sans SC: Text 14/20 (zh 14/24), Num 16/20 weight 600, Head 20/28 weight 600, Display 28/32 weight 600, all scaled by `--text-scale`; weights restore; `font-synthesis` allowed; art and layout keep the integer tier).
Do: (1) today `fonts.css` declares the role variables (`--font-text`, `--font-num`, `--font-head`, `--font-display`, `--font-figs` and the line-height variables) unlayered on `html[data-skin='pixel']`, so the layered overrides in `readable.css` never win and Readable text keeps the pixel faces with faux bold. Make the Readable values win without depending on file order: either declare the role variables inside `@layer skin` in `fonts.css`, or declare the Readable overrides at the same cascade level with a higher specificity (`html[data-skin='pixel'][data-readable]`, plus the `:lang(zh-CN)` variants); keep the `@font-face` rules unlayered; (2) the plain body rule of R1x1 gets its Readable counterpart (14/20, zh 14/24, scaled by `--text-scale`); (3) tests: CSS-parse tests that pin the Readable role values and sizes, plus a real Chromium probe (a temporary page under `/tmp` that links `fonts.css`, `type.css` and `readable.css` in both orders, rendered with `node docs/design/v2-proposals/tools/render.mjs` and an inline script writing `getComputedStyle` results into the page): with `data-readable` the Text role computes to Inter Variable (zh: Noto Sans SC Variable) at 14px, Head at weight 600; without it, PQ Text at 12px; Read the PNG and record the computed values in the final message.
Accept: tests above; SKN-14, SKN-14b and SKN-15 green. Gates G1 (TS paths only), G2 (`tests/skins`, `tests/a11y`).

**R1y2 - Icon resolver: hand-drawn sizes** | needs: R1f, R1x6
Owns: `P/icons.ts`, `P/icons.test.ts`, `K/icons.ts`.
Reads: the R1f and R1x6 cards; `P/assets/game-icons/NOTES.md`; `scripts/lib/pixel-icon-plan.mjs` (`HAND_OVERRIDES`); Appendix B; the R3d card.
Do: (1) `K/icons.ts` exports the hand-drawn `name@size` keys as the renderer's single list (`HAND_OVERRIDES`), and a parity test proves it equals the generator plan's list (vitest can import the `.mjs`); names that are hand-drawn at every declared size (`set.*`, `log.*`, `nav.benchmarks`, `empty.fire` if so) become whole-name hand entries; (2) `P/icons.ts` loads hand grids exported by `P/sprites/icons.*.ts` as `Record<'name@size', number matrix>` and converts them to runs with the kit's `toPaths` (today `loadModules` ignores anything without an `outline` key, so R3d's grids would be dropped); (3) the test "resolves every generated name at every declared size" skips the hand keys, and a new test resolves a hand grid from a fixture module; export a helper R3d's ART-01 test can use to assert that every hand key has a grid.
Accept: `npm test` has no red icon test; the new tests pass. Gates G1, G2 (`P/icons.test.ts`, `K/`).

**R1y3 - Contract notes and the level correction test** | needs: R1x2, R1x3
Owns: `docs/dev/contract-log/R1c.md`, `docs/dev/contract-log/R1x3.md`, `src/core/progress/levels.test.ts`.
Reads: the R1x2 and R1x3 cards; `src/core/progress/levels.ts`; `src/shared/regions.ts`.
Do: (1) the first paragraph of `R1c.md` agrees with the R1x2 section (real `validateGrid` and `silhouette` signatures, tone `s` now available for `ui` and `done`); (2) write `R1x3.md`: the region-to-biome mapping is a lead decision (DS 6.3 names the biomes but does not assign them; list the mapping in `regions.ts`), the gear renames in English and Chinese, the tier-0 hand item "Walking stick" is kept (R3a draws it), and the Mastery spec's example aria-label "Head: Iron cap" still holds for tier 1; (3) a deterministic test for the downward step of the integer correction in `levelOfSec` (search for an `L` where `Math.floor(Math.sqrt((L * L * 3600 - 1) / 3600))` returns `L`, then assert `levelOfSec(L * L * 3600 - 1) === L - 1`), so `levels.ts` reaches 100 % line coverage.
Accept: the new test passes; `src/core/progress` coverage meets the gate. Gates G1 (TS path only), G2 (`src/core/progress`).

### Wave R2 (views, base parts, control styles, provider, copy 1; 11 tasks)

**R2a - Hero, HUD and home-scene views** | needs: R0a, R1h
Owns: `src/core/views/{quest.ts,questHud.ts,quest.test.ts,questHud.test.ts}`.
Reads: `map/data-visuals` 3.1 to 3.4, 3.8, 3.11, 4; `scr/shell` 0 and 2.2; `scr/home` 2.
Do: `pickHeroMastery(state, { routeMasteryId, timerNodeId, lastNodeId })` (D7; archived roots only when nothing else exists), `heroView(state, ctx, masteryId)`, `hudView(state, ctx, { heroId })` (one `rollup`; practice level over every live root, archived and prior experience included; `others`; `today`; `goals`; `streak` and `tokens` from `headerView`), `nextItem(entries)` (the smaller remaining seconds of the next HOURS or TOTAL_HOURS rung, ties to HOURS, else the next STREAK rung in days, else null; never hidden or in-game-only), `homeSceneView(state, ctx, { lastNodeId, timerNodeId })`. Types are the ones of `questViews.ts`.
Accept: QST-01 hero order incl. archived handling; QST-02 goldens on `createDemoWorld({ now: 2026-10-05T14:20Z, tzOffsetMin: 0 })`: AI Lv 16, band 23.03 h of 250 h, 226.97 h to Journeyman, position 4.092, outfit tier 1 with next at 1,000 h, practice Lv 22 with 2 rings, Guitar Lv 14 and 43.25 h to Practitioner, Japanese archived Lv 3, today 2,700 of 1,800 s with 900 s bonus; QST-03 `nextItem` is Three Hundred Strong at 65.5 h (printed 66 by the caller) and null with nothing left; QST-04 an empty profile gives `hero: null` and practice Lv 0; QST-05 `rollup` is called once per `hudView` (spy).

**R2b - Skills, cards, lists, collection counts** | needs: R0a, R1h
Owns: `src/core/views/{questLists.ts,questLists.test.ts,mastery.ts,masteryRolled.test.ts}`, `F/achievements/{sets.ts,sets.test.ts}`.
Reads: `map/data-visuals` 3.6, 3.7, 3.9, 3.10; `scr/mastery` 2; `scr/achievements` 2; `scr/home` 2; `scr/stats` 2.
Do: `skillsView(tree)` (depth-1 rows with `levelProgress`, `toNextSec`, `total` = sum of levels, `unsortedSec` = hours logged on the root, archived rows kept), `cardQuest(card)`, `timeEquivalent(sec)` (`days`, `workWeeks`, one decimal), `campfireLogs(chain, best, max = 30)`, `dayRingDots(sec, targetSec)`, `allocationBlocks(allocatedMin, unplannedMin, targetMin)` (40 blocks), `roomSide(rolledSec) = clamp(8 + 2 * round(sqrt(hours)), 10, 28)`, `biomeOf(branchIndex, color)`; add the option `{ rolled: true }` to `mosaicView` in `core/views/mastery.ts` (every hour becomes a cell: credited, progress-only and baseline; the default signature and result stay as they are); `achievementSets(model)` (four sets: hours = HOURS ladder, water = TOTAL_HOURS, flame = STREAK, days = DAYS + PLAN + OTHER in model order; counts read from data, never hard-coded), `mapLayout(sets, 20)` (every set starts a new row), `recentItems(sets, now, 2)`, `pageOf(set, key)`; item `state` is earned, hidden (masked), next (the ladder's `next`) or locked; `isNew` = earned within 7 days.
Accept: QST-10 `skillsView` on the pinned demo gives 7, 6, 6, 6, 6, 7 = 38 and on `aiWorld` two skills; root-only hours appear as `unsortedSec` and not in the total; QST-11 `campfireLogs(7, 24)` is 7 lit, 0 half, 17 ghost and `(120, 120)` is `perLog` 4 with 30 lit; QST-12 `dayRingDots` 45 of 30 min gives 30 and 15 and works for any target 1 to 1,440 min; QST-13 `allocationBlocks` for the AI root gives 24 solid and 16 open at 250 h per block; QST-14 `roomSide` AI 28, Math 22, Basics 16, Drills 14, empty 10; QST-15 rolled mosaic of the MST-08 world (3 h manual plus 2 h prior experience) has 5 cells and `views.test.ts` is untouched and green; ACH-SET-01 the four sets add up to `model.total` (111, or 110 with Rest Tokens off), hours has one page of 12, flame 65 over 6 pages, `mapLayout` has rows 1 + 1 + 4 + 2 = 8, the demo's recent tie-break shows Rain or Shine first.

**R2c - Results and celebration math** | needs: R0a, R1h
Owns: `src/core/views/{questResults.ts,questResults.test.ts}`, `src/core/celebration/{director.ts,types.ts,index.ts,dir.test.ts}`.
Reads: `scr/results` 2 and 7; `scr/celebrations` 0, 1, 5; `src/core/celebration/director.ts`.
Do: `resultsZoom(view)` (rows level, rank, master; no rank row at Master), `deltaPoints(beforePct, afterPct, decimals)` (the delta is the difference of the **displayed** values; `tiny` when the displayed difference is 0 but the true change is above 0), `levelUpsOf(summary)` (compares `levelOfSec` of `path.at(-1)` before and after); `planCelebration(events, ctx, opts?: { levelUps })` gets the optional third argument, `BeatKind` gains `'levelUp'`: T2 for every level, T3 at multiples of 10 except 10, 50, 100 (absorbed by the rank-ups at 100 h, 2,500 h, 10,000 h), a RankUp in the same change absorbs the level beat of that mastery (`levelAlso` on the beat); the heavy cap of 3, the Digest rule and the flash budgets stay.
Accept: QST-20 deltas for the 45-minute demo session (level 49.3 to 51.6 `+2.3`, rank 8.9 to 9.2 `+0.3`, master 2.72 to 2.73 `+0.01`; `+less than 0.1` when the shown difference is 0); QST-21 `levelUpsOf` (one level, several levels, none); DIR-10 level beats as above; DIR-01..09 untouched and green.

**R2d - Base parts A (shell, panel, icon, portrait, mark)** | needs: R1g
Owns: `S/_fallback/{ShellFrame,Panel,Icon,MasteryPortrait,BranchMark}.tsx`, `S/_fallback/baseA.test.tsx`.
Reads: SK 4.3, 6; `scr/shell` 8; `map/shell-ui` 7.3.
Do: each file default-exports `part = { name, component }` (rule 2). `ShellFrame` reproduces today's DOM exactly from its props (`<div class="flex h-full bg-paper text-ink"><aside ...><h1/>{nav}</aside><div ...><header data-testid="app-header">{timer}{celebrations}<div class="ml-auto">{status}</div></header><main ...>{children}</main></div></div>{overlays}`); it ignores `hud`. `Panel` is a `section | aside | div` with a heading at `level` (default 3; `none` gives a labelled landmark), the old card classes `rounded-xl border border-line bg-paper-raised p-4`, `testId`, `win` as `data-win`. `Icon` maps the eight `nav.*` names to the lucide icons of `NAV_ITEMS`, other names render nothing visible; `label` gives `role="img"`, no label gives `aria-hidden`. `MasteryPortrait` is an initials chip. `BranchMark` is a colour dot.
Accept: SKN-07a each part renders its fixture and passes axe; `Panel` heading levels 2, 3, 4 and `none`; `Icon` label semantics; `ShellFrame` fed with the pieces yields the SHL-01 landmarks (verified end to end in R4a).

**R2e1 - Base parts B1 (scenes, tracks, painters)** | needs: R1g (files are tiny; the count exceeds 8 by design)
Owns: `S/_fallback/{HomeScene,RankTrack,StreakEmblem,RestTokens,DayRing,CelebrationArt,MosaicPainter,GraphNode,HeatmapPainter,BarsPainter}.tsx`, `S/_fallback/baseB1.test.tsx`.
Reads: SK 3.3, 4.3; `map/pages-a` 9.
Do: text-and-table versions. `HomeScene` a `<dl>` of the camp numbers; `RankTrack` an `<ol aria-label>` of the 12 regions with `region-<i>` ids and `aria-current="location"`, plus the table when `showTable`; `StreakEmblem` the sentence "7 days, best 24"; `RestTokens` pips with `rest-pips` (`role="img"`, label) and `rest-pip` x cap with `data-full`; `DayRing` the existing `Ring` with the label; `CelebrationArt` the existing `Bonsai`, `RankSigil`, `Flame`, `Medal` by kind (copy the selection logic of `BeatViews.Visual`; no `canvas` or `img` in Reduce Motion or Quiet text mode); `MosaicPainter` the existing `drawMosaic` canvas with its sr-only table; `GraphNode` a copy of the classic node drawing (R3f later moves the original out of `TreeGraph.tsx`); `HeatmapPainter` and `BarsPainter` copies of the current SVG code of `stats/Heatmap.tsx` and `Bars.tsx` (371 `heat-cell`, 28 `bar`). Boundary rule: import only `@renderer/ui`, `@renderer/visuals`, `@shared`, `@core`.
Accept: SKN-07b every part renders its fixture with a table or text alternative, no `<img>` without `alt`, axe clean; `CelebrationArt` text mode has no `img` and Reduce Motion has no `canvas`.

**R2e2 - Base parts B2 (achievements) and the wall contract suite** | needs: R1g
Owns: `S/_fallback/{AchievementItem,AchievementWall}.tsx`, `S/_fallback/wallContract.tsx` (test-support: `runWallContract(Component)` registers the WALL-F1 `describe` block so R3e can run the same suite against the pixel wall), `S/_fallback/{baseB2.test.tsx,complete.test.tsx}`.
Reads: SK 3.3, 4.3; `scr/achievements` 8 (the wall contract).
Do: `AchievementItem` a card (name `h4`, `???` for hidden, date or threshold line, badges as text); `AchievementWall` implements the whole wall contract (ids `achievement-<KEY>` for every slot of the active set, `inv-tabs` with four tabs and counts, `inv-detail` with the badges, `inv-next`, `inv-table` behind a Grid/List toggle, all 111 items reachable by keyboard) with `Tabs` and `DataTable`; same boundary rule as R2e1. `complete.test.tsx` asserts that `baseParts` has all 17 keys, so it passes only once R2e1's files exist too: run R2e1 first or retry (rule 4); the orchestrator runs it at the end of the wave regardless.
Accept: SKN-07b for the two parts; SKN-08 (`complete.test.tsx`) `baseParts` has all 17 keys; WALL-F1 the wall contract on the fallback (counts per tab, page-independent ids, List toggle, keyboard reach).

**R2f - Control primitives and their pixel styles** | needs: R1a, R1b, R1d, R1g
Owns: `R/ui/{Button,Field,Select,Switch,Tabs}.tsx`, `P/css/controls.css`, new test `R/ui/controls.pixel.test.tsx`.
Reads: DS 5.2 to 5.4, 5.12; `map/shell-ui` 8.1, 8.5, 8.6, 8.9, 8.10, R3, R10.
Do: additive hooks only: `data-ui` (`button`, `field`, `select`, `switch`, `tab`, `tablist`), `data-variant`, `data-size`, `data-active`; existing classes, props, ids and roles stay (Button keeps its Tailwind classes; no bare `border-line` in `Button.tsx`, `Field.tsx`, `Select.tsx`, `Switch.tsx`); `Select` stays a native `<select>`; `controls.css` (inside `@layer skin`, selectors from `html[data-skin='pixel']`): frames through `border-image: var(--pq-frame-button-*) ...`, primary yellow, secondary band, ghost, danger rose, pressed shift of 1 art px, disabled checker over the fill with `#566C86` text, 14 art px field height with the pixel caret, invalid state rose frame, select arrow by mask, switch ON lime with a check pixel and OFF hollow, active tab taller and filled, `min-width` and `min-height` of every interactive control `var(--target)`.
Accept: UI-CTL-01 hooks present and values correct, and every interactive selector of `controls.css` sets `min-width` and `min-height` to `var(--target)` (SKN-16 greps it in R8b); the existing `primitives.test.tsx` and `inputs.test.tsx` pass untouched; A11Y-04 grep still green; SKN-15 on `controls.css`; G4 substitute: a controls sheet through `shot-kit` (default and disabled states of every control) at `--m 1` and `--m 2`; Read.

**R2g - Overlay primitives and their pixel styles** | needs: R1a, R1b, R1d, R1g
Owns: `R/ui/{Dialog,ConfirmDialog,Toast,Tooltip,ComboBox}.tsx`, `P/css/{overlays,scroll}.css`, new test `R/ui/overlays.pixel.test.tsx`.
Reads: DS 5.4 to 5.7, 5.13; `scr/shell` 2.4, 2.5, A8; `map/shell-ui` 8.2, 8.4, 8.7, R11, R15.
Do: `Dialog` gets `data-ui="dialog"`, `data-size="sm|md|lg"` (prop `size`, default `md`) and `max-height: calc(100% - 16 art px)` with an inner scroll through classes/CSS; the scrim stays the **direct parent** of `role="dialog"`; `ComboBox` and `Tooltip` get `placement: 'down' | 'up' | 'auto'` (default `down`; `auto` flips when the list would leave the viewport, measured in an effect, `down` in jsdom); `Toast` keeps its DOM and `data-tone` (now styled: info circle, success check, error triangle, three shapes); CSS: dialog frame with a 14 art px title bar and a 12 x 12 close button, checker scrim, toast window above the bar (`bottom: calc(var(--frame-bottom) + 4 * var(--px))`, `right: calc(var(--frame-right) + 4 * var(--px))`), celebration region offsets from `--frame-top`, listbox rows with the band selection, tooltip, pixel scrollbars (`scroll.css`, `scrollbar-gutter: stable` on `main`).
Accept: UI-OVL-01 `placement` default, `up` opens above, `auto` flips with mocked rects; Dialog `max-height` hook present; scrim-parent contract kept; `overlays.test.tsx` (UI-DLG, UI-CNF, UI-TST) and `inputs.test.tsx` (UI-CMB) pass untouched; SKN-15 on both CSS files.

**R2h - Meter and empty-state primitives and their pixel styles** | needs: R1b, R1d, R1g
Owns: `R/ui/{ProgressBar,HatchedBar,Ring,EmptyState,Chip}.tsx`, `R/ui/index.ts`, `P/css/{meters,empty,chips}.css`, new test `R/ui/meters.pixel.test.tsx`.
Reads: DS 5.8 (mask recipe), 4.4; `scr/shell` A7; `map/shell-ui` 8.11, R4.
Do: `ProgressBar` gains optional `variant: 'bar' | 'pips' | 'blocks' | 'strip' | 'alloc'`, `segments` and `size: 'S' | 'M' | 'L'` that only set `data-variant`, `--segments`, `--pips` and `data-size`; the DOM stays: `role="progressbar"`, `aria-valuenow/max`, child `progress-fill` with inline `style.width` equal to the exact percentage (so a partial pip or block is honest by construction); `height` and `color` keep their old meaning for `bar`; `HatchedBar` keeps `bar-segment-*`, `data-hatched`, the `aria-label` format; `EmptyState` keeps its props and DOM (`div[data-testid]`, title `p`, body `p`, action) and gains an optional `icon?: IconName` drawn above the title through the `Icon` facade plus `data-ui="empty"`; `empty.css` draws the sunken window with a dotted inner line (`scr/empty-states` 1); the new `Chip` primitive (`tone: 'lime' | 'cyan' | 'silver' | 'yellow' | 'rose'`, optional `shape: 'check' | 'dash' | 'dot'` drawn in front of the words so a chip never relies on colour, `data-ui="chip"`) is exported from `ui/index.ts` and styled in `chips.css` (8 art px high, ink text on lime, cyan, silver and yellow; rose text on the sunken fill only); `meters.css` draws pips (4 x 6, pitch 5), blocks (10; S, M, L = 9, 13, 15 art px wide, 8 high, gap 1), strip, 40-block allocation with the checker for open blocks, hatched as checker, all with masks over the unchanged DOM.
Accept: UI-MTR-01 variants set attributes and variables; `aria-valuenow`, `aria-valuemax` and the inline width are exact (51.6 % of a 33-pip bar yields `51.6%`-style width, 17 whole pips and a partial one by mask); the existing `primitives.test.tsx` (UI-PRG, UI-RNG, UI-HAT) passes untouched; SKN-15 on `meters.css`; G4 substitute: a meters sheet through `shot-kit` (33 pips at 51.6 %, ten blocks at 51.5 %, 9.2 % and 2.7 %, the allocation bar) at `--m 1`; Read: a 2.7 % block bar shows a 4 art px sliver.

**R2i - Provider wiring and key guards** | needs: R1e, R1g
Owns: `S/SkinProvider.tsx`, `S/SkinProvider.test.tsx`, `S/index.ts` (adds the `SkinProvider` export; R1g wrote the rest), `R/App.tsx`, `R/app/{keyGuards.ts,keyGuards.test.ts}`.
Reads: SK 4.1; `map/shell-ui` 4, 7.2, R10.
Do: `SkinProvider({ skin, children })`: the default skin is synchronous; another skin loads lazily and the previous skin's parts keep rendering until the new one is ready; a failed load falls back to pixel; `version` increments on every skin or theme change (a MutationObserver on `data-skin` and `data-theme`) and is the `version` prop of `PixelCanvas`; while loading it shows the neutral `core-loading` div; `App.tsx` wraps `Shell` in `<SkinProvider skin={resolved.skin ?? DEFAULT_SKIN}>` inside `ErrorBoundary`. `keyGuards.ts` exports `takesSpace(target)` (today's tags and roles plus `gridcell radio slider menuitemradio`), `isTyping`, `modalOpen()` (`[aria-modal="true"]`), `composing(e)` and `shortcutAllowed(e)` (no modifier, no repeat, not typing, not composing, no modal, no open combobox listbox). `data/testing.ts` is **not** edited (importing the provider there would load the pixel skin into every test): tests that need pixel wrap `<SkinProvider skin="pixel">` themselves.
Accept: SKN-03b provider (pixel synchronous, unknown id gives pixel, a slow loader keeps the previous parts, `version` bumps when `data-skin` changes); KEY-01 every role and tag of the old `takesSpace` list returns true plus the four new roles, the modifier, IME, repeat and modal guards; `tests/smoke.test.ts` passes (one `h1` with the exact title, `data-ready`).

**R2j - Copy 1: common, hud, timer, home, achievements, ban lists** | needs: R0a
Owns: `L/{common,hud,timer,home,achievements}.json` (new `hud`), `tests/i18n/copyLint.ts`, `docs/dev/copy-deck.md`.
Reads: `scr/shell` 6; `scr/home` 6; `scr/achievements` 6; `scr/error-boundary` 5; `scr/results` 6 (shared `common` keys).
Do: transcribe the key tables verbatim in both languages: `common.level.short|long`, `common.xp.unit|hint`, `common.error.details`; the whole `hud` namespace; `timer.bar.startSub|elapsedShort|remainingShort|overShort|pausedShort|modeMinutesShort|modeCustomShort|customOpen`; `home.camp.*`, `home.road.*`, `home.plan.listLabel`, `home.ring.legend`, changed `home.first.title`; the whole `achievements.inv.*` table (the wall and item parts of R3e and R4d need it before the page exists); in `copyLint.ts` add `hud, stats, benchmarks, log, settings, honest, about` to `BAN_NAMESPACES` and `hud` to `STRICT_NAMESPACES` (do not add `honest` or the others to the strict list); `copy-deck.md`: glossary words Level 等级, XP 点经验, Region 区域, Outfit 装备, Camp 营地, Overworld 大地图, Skills 技能, Items 物品, and the "rank and level" prior-experience row (D6). Plurals: en `_one` and `_other`, zh `_other` only; zh quotes “ ”.
Accept: G3 for `common,hud,timer,home,achievements`; `COPY_LINT_NS=home,hud,achievements` clean; `tests/copy-lint.test.ts` clean (it scans the copy deck for the forbidden zh variants); `npm run check:i18n` clean. List every new zh string in the final message for native review.

### Wave R2x (follow-ups from the R2 reviews, 5 tasks; added by the lead on 2026-10-08)

**R2x1 - Skin wiring through the barrel and the registry; interim level-up text** | needs: R1g, R2i
Owns: `S/index.ts`, `S/registry.ts`, `S/registry.test.ts`, `S/SkinProvider.tsx`, `S/SkinProvider.test.tsx`, `R/App.tsx`, `F/celebrations/beatText.ts`.
Reads: the R1g and R2i cards; SK 4.1, 5.1; `tests/skins/boundary.test.ts` (SKN-11b rules a and c).
Do: (1) the barrel exports `SkinProvider` and `App.tsx` imports it from `@renderer/skins` (SKN-11b rule a); (2) `SkinProvider` never imports `./pixel`: the registry exposes the default skin's definition synchronously (an eager glob entry for `DEFAULT_SKIN`, so the first paint has no flash, D3) and loads other skins lazily (SKN-11b rule c); (3) `version` increments whenever a new skin definition is set, not only when the MutationObserver sees `data-skin` or `data-theme` change (SK 4.1), so a canvas keyed on it repaints after the new palette arrives; (4) the "slow loader keeps the previous parts" test mocks the registry module so a real switch to a second definition happens, and asserts the previous parts stay until the load resolves; (5) `beatText.ts` gets an interim `case 'levelUp'` (title from `t('celebrations:level.title', { level })` with an English `defaultValue`; R7g replaces it) so `tsc -b` is green.
Accept: `tests/skins/boundary.test.ts` green; `npx tsc -p tsconfig.web.json --noEmit` green; the new provider tests pass. Gates G1, G2 (`S/`, `F/celebrations`).

**R2x2 - Overlays: reduced motion wins, no inline shadows** | needs: R2g
Owns: `P/css/overlays.css`, `src/renderer/src/styles/base.css`, `R/ui/{Dialog.tsx,Toast.tsx,ComboBox.tsx}`, a new `R/ui/overlays.pixel.test.tsx`.
Reads: the R2g card; DS 7 (motion) and the overlay rows of DS 5; `src/renderer/src/styles/tokens.css` (the unlayered reduce-motion guard).
Do: (1) today `overlays.css` uses `animation: ... !important` inside `@layer skin` to beat the unlayered `.fade-in` class and the inline `boxShadow` of Dialog, Toast and ComboBox; a layered `!important` also beats the reduce-motion guard, so dialogs and toasts animate with Reduce Motion on. Fix the cause: in `base.css` scope `.fade-in` to non-pixel skins (`html:not([data-skin='pixel']) .fade-in`); move the inline `boxShadow` of the three components into a class (the classic look keeps the same shadow through CSS); then drop every `!important` from `overlays.css`; (2) the pixel dialog and toast keep their stepped entrance normally and have none under `html[data-reduce-motion='on']` and under `prefers-reduced-motion: reduce` (unless `data-reduce-motion='off'`); (3) tests: a jsdom test that the three components no longer set an inline `box-shadow`; a CSS-parse test that `overlays.css` has no `!important`; a Chromium probe (temporary page under `/tmp` with tokens.css, base.css and overlays.css, rendered with `node docs/design/v2-proposals/tools/render.mjs`, `getComputedStyle` written into the page) showing `animation-name: none` for the dialog with reduce motion on and the stepped animation with it off; Read the PNG.
Accept: tests above; the existing `R/ui/overlays.test.tsx` and `primitives.test.tsx` still green. Gates G1, G2 (`R/ui`, `tests/skins`).

**R2x3 - Achievement parts use the seeded keys** | needs: R2e2, R2j
Owns: `S/_fallback/{AchievementWall.tsx,AchievementItem.tsx,index.ts}`, a new `S/_fallback/achievements.i18n.test.tsx`.
Reads: the R2e2 and R2j cards; `src/shared/locales/{en,zh-CN}/achievements.json` (the `inv` block now lives under `achievements`); `scr/achievements` (key table).
Do: (1) every `t('inv.…')` call resolves to a real key of the seeded files (for example `t('achievements.inv.cell')` with `useTranslation('achievements')`, or a `keyPrefix`), and no `defaultValue` hides a missing key; (2) `index.ts` excludes `./wallContract.tsx` from the eager parts glob; (3) a zh-CN render test asserts Chinese strings from the locale files appear (threshold, tier, new, set count) and no English fallback text does.
Accept: the new test passes in zh-CN and en; the R2e2 tests still pass. Gates G1, G2 (`S/_fallback`).

**R2x4 - Contract logs for R2a, R2b, R2h** | needs: R2a, R2b, R2h (no tests)
Owns: `docs/dev/contract-log/{R2a.md,R2b.md,R2h.md}`.
Reads: rule 9; the exported names in `src/core/views/{quest.ts,questHud.ts,questLists.ts,mastery.ts}`, `src/renderer/src/features/achievements/sets.ts`, and the meter primitives R2h changed (`R/ui/ProgressBar.tsx` and the new `Chip`).
Do: one paragraph each listing every export later tasks rely on, with signatures and the null cases: R2a (`pickHeroMastery`, `heroView`, `homeSceneView`, `nextItem`, `nextGoals`, `hudView`, `HeroPick`; the route pick ignores `archivedAt`, the timer and last-node picks skip archived roots); R2b (`skillsView`, `cardQuest`, `timeEquivalent`, `campfireLogs`, `dayRingDots`, `allocationBlocks`, `roomSide`, `biomeOf`, `mosaicView`'s `{ rolled }` option and that its `creditedSec` then includes progress-only seconds, `achievementSets`, `mapLayout`, `recentItems`, `pageOf`, `PAGE` and the `InvSet`, `InvItem`, `MapCell`, `RecentItem` types); R2h (`Chip` with tone, shape, testId and `data-ui='chip'`; `ProgressBar` props `variant`, `segments`, `size`, and `color` meaning `--meter-color` for non-bar variants).
Accept: the three files exist and match the code (spot-check each signature against the source). Gate: none (docs only).

**R2x5 - Controls: opacity reset, whole-pixel knob, tab and table hooks** | needs: R2f
Owns: `P/css/controls.css`, `tests/skins/pixel-units.test.ts`, `R/ui/Tabs.tsx`, `S/_fallback/DataTable.tsx`, a new `R/ui/controls.pixel.test.tsx`.
Reads: the R2f card; DS 5.4 (switch: 6 x 6 knob); rule 6; `scr/achievements` (the `inv-tab-<id>` test ids and the List view).
Do: (1) SKN-15 allows exactly `opacity: 1` (a reset of Tailwind's disabled fade, not a fade) and a planted case proves `opacity: 0.5` still fails; (2) the switch knob is 6 x 6 art px as DS 5.4 says and sits on whole art pixels inside the track (no half-pixel centring); (3) `Tabs` accepts an optional `testId` per item so pages can render `inv-tab-<id>`; `DataTable` accepts a row-attributes callback so the achievements List view can use it; tests for both; (4) G4: render the controls with `node scripts/shot-kit.mjs` (or the kit gallery R1c built) at `--m 1` and `--m 2`, Read the PNGs, and list what you checked (knob centred on whole pixels, the "!" sprite of invalid fields, focus ring).
Accept: SKN-15 green on every pixel CSS file; the new tests pass; existing `R/ui` tests green. Gates G1, G2 (`R/ui`, `tests/skins`), G4 as above.

### Wave R3 (art, independent parts, page widget; 8 tasks) - ends with checkpoint CP1

Art-task rules (R3a to R3d): sprites are `Grid`s (rows of letters, `.` transparent) or pure functions returning grids or rect lists, seeded with `rng` and `hash32` from `visuals/svg.ts`, no clock; fixed sprite alphabet: `K` void outline, `h l b s` ramp tones of the tier, `Y` skin with shade `O`, `P` hair, `I` leather with shade `T`, `C` cyan, `W` white, `R` red, `G` green, `L` lime, `N` navy, `S` silver, `Z` slate (the 16 colours of `K/palette.ts`); light from the top left; at most three isolated pixels per sprite; each file at most 400 lines; each task ships a `*.gallery.tsx` (an exported component for `shot-kit`) and reviews its own sheet at `--m 1` and `--m 2` by Reading the PNG, then names in the final message three things it would still change. The sheets are the CP1 material. Art tasks run with high effort; one rework round after CP1 is budgeted (the sprite files are isolated, parts do not depend on pixel positions).

**R3a - Hero figure and gear art** | needs: R1b, R1c
Owns: `P/sprites/hero/{base.ts,outfit0.ts,outfit1.ts,outfit2.ts,outfit3.ts,gear.ts,compose.ts,index.ts,hero.test.ts,hero.gallery.tsx}`.
Reads: DS 6.3 (hero and gear rows), 4.5; `scr/mastery` 1.1 (character sheet); `scr/celebrations` 4; `SAMPLE/home.png` and `SAMPLE/mastery.png` (proportions, outfits, shading) and `grain-tests/kit-sheet.png`.
Do: body 48 x 72 art px facing front (head clearly a head, two 1 px eyes, separated legs, readable at 1:1 on Navy); the tier-0 hand item is a walking stick (gear names come from `src/shared/regions.ts`, see `docs/dev/contract-log/R1x3.md`); `base.ts` is the body layer; `outfitN.ts` export `layers: { name: string; grid: Grid }[]` in stack order cloak, tunic or armour, belt detail, shield, cap or helm, plume, halo (tier 0 cloth cap and tunic in the T1 ramp; tier 1 iron cap, mail and small shield in T2; tier 2 plume, cape and plate in T3; tier 3 gold armour in T4 plus a cyan dithered halo of radius 14); `compose(tier, frame = 1)` overlays them (frame 2, optional and the first thing to cut, raises the right arm); `gear.ts` has Head, Body and Hand for each tier at 16 x 16 cut from the layers; `silhouette(compose(t))` is the "next outfit" look; the gallery shows four outfits at 1:1 and 4:1, frame 2, the gear sheet and the silhouettes.
Accept: HERO-01 all grids have equal rows and only alphabet letters; `compose(t)` is 48 x 72 and nothing lies outside; the four outfits differ in at least 25 % of lit cells; every ramp tone appears in its outfit; the halo exists only at tier 3; silhouettes keep the lit count; HERO-02 gear grids are 16 x 16 and non-empty.

**R3b - Bust and token art** | needs: R1b, R1c
Owns: `P/sprites/bust/{portrait.ts,token.ts,index.ts,bust.test.ts,bust.gallery.tsx}`.
Reads: DS 6.3 (portrait and token rows); the art rules of R3a (match its face and hair if `P/sprites/hero/` exists when you start).
Do: portrait 32 x 32 (face and shoulders drawn on their own, not a crop of the figure) and token 24 x 24 (bust for the overworld road, with a 1 px shadow row) for the four outfits; the outfit shows in cap, collar and shoulders; no plume at tier 0; a small halo arc at tier 3.
Accept: BUST-01 sizes, alphabet, equal rows; the four tiers differ; lit cells between 30 % and 80 % of the box; the 32 x 32 sprite plus the 2 art px frame equals the 36 x 36 HUD window.

**R3c - World art: campfire, tent, terrain, biomes, backdrops** | needs: R1b, R1c
Owns: `P/sprites/world/{campfire.ts,tent.ts,terrain.ts,biomes.ts,backdrop.ts,index.ts,world.test.ts,world.gallery.tsx}`.
Reads: DS 6.3 (campfire, tent, region tile, fog, backdrops), 2.4; `scr/home` 1.1 (camp anchors); `scr/onboarding` 2; `scr/mastery` 1.1 (fog map).
Do: `campfire.ts`: lit log 12 x 4 (three tones), ghost log outline 12 x 4 (slate), flame 3 frames of 22 x 30 (frame 1 is also the static base), embers, `tipiLogs(n)` (up to 7), `logsOnArc(radius, n)` (24 slots on radius 54, 6 more on 66); `tent.ts`: the 3 x 2 bedroll matrices rolled and rolled out; `terrain.ts`: `terrainGrid(biome 0..4, seed, w = 36, h = 36)` for meadow, village sand, stone, lake, sky, with dithered patches; `biomes.ts`: `biomePattern(0..7 | 'baseline')`, eight pairwise-distinct 2 x 2 patterns in two colours; `fogRects(w, h, percent)` through `K/dither`; `backdrop.ts`: `skyBands(w, h)` (four dithered bands), `starPixels(seed, w, h, n)`, `hills(seed, w, y)`, `pine` 12 x 16, `groundDither`.
Accept: WLD-01 determinism per seed, bounds, alphabet; five terrains pairwise different; eight patterns pairwise distinct; `fogRects` lights exactly 25, 50 and 75 % of a 16 x 16 area; flame frame 1 equals the base; `logsOnArc(54, 24)` gives 24 non-overlapping positions. Gallery: backdrop at 322 x 162, five terrains at 3x, eight patterns at 4x, flame frames, the log arc.

**R3d - Item frames, swatch marks and hand-drawn glyphs** | needs: R1b, R1c, R1f
Owns: `P/sprites/{frames.ts,pips.ts,emblems.ts,icons.ui.ts,icons.marks.ts,ui.test.ts,ui.gallery.tsx}`.
Reads: DS 4.4, 4.5, 5.9, 6.2 (hand glyphs), 6.3; Appendix B (every entry marked `hand`) and the `name@size` hand entries listed in `P/assets/game-icons/NOTES.md` by R1x6 (draw each at exactly that size). Format for hand icons in `icons.ui.ts` and `icons.marks.ts`: `Record<'name@size', ToneMatrix>` from `K/icons.ts`, rows of numbers with the four tones of the generated icons (0 empty, 1 outline, 2 highlight, 3 base, 4 shade), because `P/icons.ts` converts only number matrices with `toPaths`; prove completeness with `handKeys()` from `K/icons.ts` in ART-01. Frames, pips and emblems stay letter-row `Grid`s of `K/sprite.ts`; `scr/mastery` 1.1 (swatch shapes); `scr/plan` 0 (state shapes).
Do: tier frames 40 x 40 for the four shapes (round T1, hexagon T2, shield T3, star-burst T4 with the red rim), each earned (ramp letters) and locked (silhouette plus dither); corner pips 3 x 3; rank emblem shields 16 x 16 in four shapes (the number is text drawn by the part); every `hand` entry of Appendix B as a grid at every declared size, exported as `Record<'name@size', Grid>` from `icons.ui.ts` (pointing hand 11 x 8, calendar 24 and 20, mode and transport glyphs, the four state shapes, tick, `!`, `i`, close, plus, pencil, trash, chevrons, repeat, padlock, flag, the three LED shapes, dotted square, party marker); `icons.marks.ts`: the nine swatch shapes at 8 x 8 (none as a hollow square with a slash, circle, square, triangle, diamond, plus, star, cross, bars).
Accept: ART-01 every `hand` name of `ICON_REFS` has a validated grid at every declared size; the four frame shapes are pairwise distinct and tier is also carried by the pip count; the four state shapes are pairwise distinct; the nine swatch shapes pairwise differ; a locked frame has the same lit count as its earned frame.

**R3e - AchievementWall part** | needs: R2b, R2e2, R2f, R2h, R2i, R1g, R2j
Owns: `P/parts/AchievementWall.tsx`, `P/wall/{ItemsWindow.tsx,Grid.tsx,Map.tsx,Detail.tsx,Next.tsx,keys.ts}`, `P/css/wall.css`, tests.
Reads: `scr/achievements` (all); the contract suite `runWallContract` of `S/_fallback/wallContract.tsx` (WALL-F1); Appendix A.3.
Do (the 111-slot map and its keyboard model are the last thing you build; finish tabs, grid, pager, Detail, Next and List mode first. If one session is not enough, stop before the map, leave an empty `<div data-slot="wall-map" />` where it goes and say so in the final message: the orchestrator then dispatches the conditional R4o): Items window as a `Panel` with the summary, a 10-block meter with `30.6 %`, `Grid` and `List` toggles (`aria-pressed`; the choice is kept in `localStorage` key `iwbam.inv.view`, every access in try/catch); four tabs with counts (the `Tabs` primitive); `role="grid"` of 12 slots per page (`gridcell`, `aria-selected`; arrows move and selection follows focus, Home and End, PageUp and PageDown turn pages, Ctrl+Home and Ctrl+End, a move past the last slot of a page turns the page); pager; set line with the family names and the Steam split; the 20-column collection map (`role="grid"`, 12 x 12 art px hit areas around 10 x 10 tiles, arrows skip missing cells, Enter selects, switches tab and page, focus stays on the tile); legend; a selected strip below the Full tier; Detail window (sprite 48, badges `edited`, `in-game-only`, `sync-*`, the `detailFooter` slot); Next item window with the `New` rows; List mode through `DataTable` in `inv-table`; every id of `scr/achievements` 5 (`achievement-<KEY>` only for the active set); items are drawn through the `AchievementItem` facade, so this task needs no sibling file.
Accept: WALL-01 the R2e2 contract suite passes against this part; WALL-02 keyboard model as above (the map half moves to R4o when it was cut); WALL-03 hidden slots show `???`; WALL-04 pages for the demo model: hours 1, flame 6, days 2, the first page holds the `next` slot; WALL-05 a throwing `localStorage` falls back to Grid; SKN-07c (renders inside `<SkinProvider skin="pixel">`, axe clean, no import of `data` or `features`).

**R3f - GraphNode part and TreeGraph metrics split** | needs: R2e1, R2b, R1h, R1c
Owns: `P/parts/GraphNode.tsx`, `P/graph/{metrics.ts,Room.tsx}`, `P/css/graph.css`, `S/_fallback/GraphNode.tsx`, `R/visuals/{TreeGraph.tsx,graphModel.ts,treeGraph.test.tsx,graphModel.test.ts}`.
Reads: `scr/mastery` 1.1, 2, 4, 5 (hazard 7), D11; `map/pages-a` 9.2; `map/data-visuals` 5.2.
Do: `TreeGraph` takes `metrics: GraphMetrics` (default `CLASSIC_GRAPH_METRICS`: today's constants `COL 230`, `ROW 32`, `RADIUS 12`, `LABEL_UNITS 21`, `UNIT_PX 11.5`, smooth zoom 0.3 to 4) and draws every node through the `GraphNode` facade (the classic drawing moves into `S/_fallback/GraphNode.tsx`, which R2e1 copied); pixel metrics in `P/graph/metrics.ts`: `ROW 30`, `COL 104`, room side from `roomSide`, label width 64 art px = 21 units with Latin 1 unit = 3 art px and CJK 2 units, `zoom: 'steps'` (1, 2, 3), fit = scroll the selected room into view; keys `+`, `-`, `0` (reset to 1x and bring the focused room into view), Shift plus arrows pan by 8 art px; buttons `Zoom out`, `Zoom in`, `Reset view` (`graph-reset`); the ARIA tree, `+N` badges, `tree-ring`, `tree-focus` and the sr-only table stay; `TreeGraph.tsx` ends at most 400 lines.
Accept: GRF-01 `treeGraph.test.tsx` and `graphModel.test.ts` pass with the **classic metrics unchanged**; GRF-02 with pixel metrics labels stay inside a 270 art px viewport (the same inequality with the new constants), zoom steps are integers, `+` and `-` clamp at 1 and 3; GRF-03 `Room` side equals `roomSide`; SKN-07c.

**R3g - HeatmapPainter and BarsPainter parts** | needs: R1c, R2e1, R2h
Owns: `P/parts/{HeatmapPainter,BarsPainter}.tsx`, `P/charts/{crops.ts,Garden.tsx,Bars.tsx}`, `P/css/charts.css`, tests.
Reads: `scr/stats` 1.1, 2 (crop sprites), 5; `F/stats/{Heatmap,Bars}.tsx` (today's attributes).
Do: crop sprites 5 x 5 for levels 0 to 4 (soil dash `--ink-soft`; stems of 1 to 4 px in `--jade`; leaves `--jade-ink`; flower `--accent`) as `<symbol>`s, one `<use>` per plot (371 elements `heat-cell` with `data-day`, `data-level` and a `<title>`), grid 54 x 7 at pitch 6 with weekday and month labels, legend and the `stats-garden-readout` line (hover); bars: 28 at pitch 14 (bar 10 wide), height `max(2, round(sec / max * 56))` for `sec > 0`, a cyan cap on today, a dotted target line when it lies inside the scale; both keep `role="img"` and the label from props.
Accept: CHT-01 371 `heat-cell` and 28 `bar` carry the attributes the STA-UI-01 assertions read; crop height, shape and colour all rise with the level; CHT-02 bar heights for the demo series; CHT-03 the target line only inside the scale; SKN-07c.

**R3h - QuestRow and page models** | needs: R2b, R2h, R2f, R1h
Owns: `F/plan/{QuestRow.tsx,QuestRow.test.tsx,week.ts,week.test.ts}`, `F/stats/{garden.ts,garden.test.ts}`, `F/onboarding/{startLevel.ts,startLevel.test.ts}`.
Reads: `scr/plan` 0, 1.1, 2, 5; `scr/home` 1.1 (compact row), 2; `scr/stats` 2 (garden); `scr/onboarding` 2.
Do: `QuestRow` is presentational (no data hooks): props `row: PlanRowView`, `variant: 'compact' | 'page'`, `labels` (every visible string), `readonly`, callbacks `onStart`, `onToggleDone`, `onMove`, `onEdit`, `onDelete`; it renders `plan-block-<id>` (`data-status`), `plan-time-<id>`, `plan-status-<id>` (a shape `Icon state.*` plus the word), `plan-overlap-<id>`, `plan-logged-<id>`, `plan-start-<id>`, `plan-done-<id>` (`aria-pressed`), and in the page variant `plan-move-<id>`, `plan-edit-<id>`, `plan-delete-<id>`; exactly one `progressbar` (`variant="blocks"`) per row; links the archived reason with `aria-describedby`; `weekPins(plan, anchorDay)`; `gardenLayout(heatmap, lang)` (column `floor((i + offset) / 7)`, month labels at least 4 columns apart, best day); `startLevel(priorHours)` (`level`, `rank`).
Accept: QRW-01 the HOM-03, HOM-04 and PLN-UI-03..06 assertions replayed against `QuestRow` in both variants (status words `Planned`, `In progress`, `Done`, `Not done`; start disabled for an archived goal with an accessible description matching /archived/i; done is `aria-pressed`; one progressbar); QRW-02 `weekPins` for a fixed week; QRW-03 `gardenLayout` gives 371 cells, the first-column offset and the month labels; QRW-04 `startLevel(200)` is Lv 14 `Apprentice`.

**Checkpoint CP1 (owner)**: contact sheets of the hero figure, busts, world art, frames, hand glyphs and icons (R1f) at tiers 1 and 2, the type specimen of R1a, the controls, overlays and meters sheets of R2, saved under `docs/design/pixel-quest/checkpoints/CP1/`. The owner approves or lists changes; rework is a fix item of R4 (art tasks keep their ownership of the sprite files one more wave).

### Wave R3x (follow-ups from the R3 reviews and checkpoint 1, 7 tasks; added by the lead on 2026-10-08)

Lead decisions taken here: GRF-02 accepts horizontal scroll of the graph at tier 1 for trees deeper than two levels (scr/mastery open question 4; COL stays 104); the heatmap and bars parts get their words through new optional `labels` props.

**R3x1 - Busts: tier ramps and a real halo** | needs: R3b
Owns: `P/sprites/bust/**`, `docs/dev/contract-log/R3b.md`.
Reads: the R3b card; DS 4.5, 6.3 (portrait 32 x 32, token 24 x 24; outfits by rank group shaded with the tier ramps: cloth = T1 bronze, mail = T2 silver, plate = T3 gold, gold = T4 red-gold, as `P/sprites/hero/outfit*.ts` already do with the ramp letters h l b s).
Do: (1) the outfit colours of portraits and tokens come from the tier ramps, matching the hero's outfit at the same tier; (2) the tier-3 halo is one continuous small cyan arc above the cap (draw it after the cap, not only into empty cells; dithered as DS 6.3 says), never two separate pieces; (3) tests: the halo cells form one 8-connected component at tier 3 and do not exist at tiers 0 to 2; the plume exists only at tier 2; adjacent tiers differ in more than a handful of cells; portrait and token use the same face proportions; (4) `index.ts` re-exports `tokenFor`; the gallery gets a `data-testid`, uses `var(--px)` multiples and shows a 1:1 view next to the enlarged one; (5) write `docs/dev/contract-log/R3b.md` (PORTRAITS, TOKENS, portraitFor, tokenFor, PORTRAIT_SIZE, PORTRAIT_FRAME, TOKEN_SIZE). G4: render `BustGallery` with `node scripts/shot-kit.mjs src/renderer/src/skins/pixel/sprites/bust/bust.gallery.tsx BustGallery --m 2` and Read it.
Accept: tests above; G1, G2 (`P/sprites/bust`), G4.

**R3x2 - Hero gear: closed outlines, the frame parameter** | needs: R3a
Owns: `P/sprites/hero/{gear.ts,compose.ts,outfit3.ts,hero.test.ts,hero.gallery.tsx}`.
Reads: the R3a card; DS 6.3 (gear silhouettes 16 x 16 derived from the outfit layers).
Do: (1) the 16 x 16 gear glyphs have closed outlines: the downsampler keeps outline pixels at region borders (for example a block with any outline pixel next to a lit region keeps the outline) and the named gaps of the R3a review are gone (GEAR[2].body rows 8 to 12, GEAR[3].body rows 2 and 8, GEAR[3].head row 1); (2) a stronger test: every lit cell that touches transparency orthogonally is an outline cell, for every gear glyph; (3) `compose(tier, frame = 1)` as the card names it (frame 2 is the second idle frame or, if cut, the parameter exists and the gallery says so); (4) the tier-3 right hand has its outline next to the belt as in tiers 0 to 2. G4: render `HeroGallery` at `--m 2` and Read the gear sheet.
Accept: tests above; G1, G2 (`P/sprites/hero`), G4.

**R3x3 - World: backdrop hills and calmer terrain** | needs: R3c
Owns: `P/sprites/world/**`.
Reads: the R3c card; DS 6.3 (region tile terrain, scene backdrops).
Do: (1) fix the backdrop regression: the hills reach the bottom of the backdrop with no transparent band between the sky and the ground (rows 70 to 100 of the R3c review); (2) the five terrain biomes read as meadow, village sand, stone, lake and sky at 1:1 and at 4:1, not as noise: fewer isolated single pixels (cap them, for example at most 3 % of a tile) and larger coherent patches, still seeded and deterministic; (3) tests for both (a backdrop column check and an isolated-pixel cap per biome). G4: render `WorldGallery` at `--m 1` and `--m 2` and Read both.
Accept: tests above; G1, G2 (`P/sprites/world`), G4.

**R3x4 - Hand icons that can be seen** | needs: R3d
Owns: `P/sprites/{icons.ui.ts,icons.marks.ts,ui.test.ts,ui.gallery.tsx}`.
Reads: the R3d card; DS 6.2; `K/icons.ts` (tones: 0 empty, 1 outline, 2 highlight, 3 base, 4 shade).
Do: (1) `state.progress@12` and `ui.dots@12` (and any other hand icon) draw their visible shape in tones 2 to 4, with tone 1 only as the outline (tone 1 is the Void colour and cannot be seen on the dark paper); (2) a test: every hand icon has at least 30 % of its lit cells in tones 2 to 4; (3) re-check the whole hand set in the gallery. G4: render `UiGallery` at `--m 2` and Read it.
Accept: tests above; G1, G2 (`P/sprites`), G4.

**R3x5 - Achievement wall files under 400 lines** | needs: R3e
Owns: `P/wall/**`.
Reads: the R3e card; rule 5.
Do: split `P/wall/ItemsWindow.tsx` (409 lines) into smaller modules without changing behaviour or test ids; keep every wall test green.
Accept: no file under `P/wall` is over 400 lines; G1, G2 (`P/wall`).

**R3x6 - Goal graph: pixel buttons and the art-pixel grid** | needs: R3f
Owns: `R/visuals/TreeGraph.tsx`, `R/visuals/treeGraph.test.tsx`, `P/graph/**`.
Reads: the R3f card; DS 5 (buttons use `data-ui='button'` so `P/css/controls.css` styles them); `scr/mastery` (Graph).
Do: (1) the graph control buttons are pixel buttons (the shared `Button` primitive or `data-ui='button'`, no classic rounded classes under the pixel skin; the classic look stays for other skins); (2) rooms and corridors sit on whole art pixels: round the d3 positions to integer art-pixel units before drawing, so a parent of two children never lands on a half unit; a test asserts every room and corridor coordinate is an integer number of art pixels; (3) GRF-02 follows the lead decision above (scroll at tier 1 for deep trees); keep the existing `treeGraph.test.tsx` pins of the classic metrics.
Accept: tests above; G1, G2 (`R/visuals`, `P/graph`), G4 on the kit gallery or a shot of the graph if available.

**R3x7 - Charts: words through props, demo-series test** | needs: R3g
Owns: `S/types.ts` (the `HeatmapPainterProps` and `BarsPainterProps` types only), `P/charts/**`, `S/_fallback/{HeatmapPainter.tsx,BarsPainter.tsx}`.
Reads: the R3g card; SK 4.2; `src/renderer/src/data/testing.ts` (`createTestCore`, `renderWithCore` build the pinned demo world).
Do: (1) add optional `labels?: { less?: string; more?: string; rule?: string; units?: { h: string; min: string } }` to `HeatmapPainterProps` and `BarsPainterProps`; the pixel and fallback parts use them and fall back to today's words only when absent (R6g passes the translated words); (2) CHT-02 runs against the demo series from `createTestCore` (not a hand-made series) and pins its numbers; (3) contract log line in `docs/dev/contract-log/R3g.md` is not yours; list the new props under requests.
Accept: tests above; `tsc -p tsconfig.web.json --noEmit` green; G1, G2 (`P/charts`, `S/_fallback`).

### Wave R4 (dependent parts, shell pieces, copy 2 to 4; 14 tasks, plus the conditional R4o)

No task of this wave imports a file of another (pictures go through the facade, so a missing sibling part only means the fallback part renders in tests). The orchestrator may therefore dispatch the 14 tasks in two batches (parts R4a to R4g first, then R4h to R4n) without changing any card.

Part-task rules (every task that creates a `P/parts/*.tsx`: R3e, R3f, R3g and R4a to R4g): file `P/parts/<Name>.tsx` exports `part = { name: '<Name>', component }` (rule 2); props are view models, labels and callbacks only; a part never imports `@renderer/data` or `@renderer/features`; visible strings arrive as pre-translated `labels` (parts may call `useTranslation` only for the namespaces seeded by R2j: `common`, `hud`); every part that draws data keeps a table or text alternative; canvases use `PixelCanvas`; no hex in TSX; CSS only in the task's own `P/css/*.css`; the part test `<Part>.test.tsx` renders inside `<SkinProvider skin="pixel">` with an i18n provider (SKN-07c: fixture renders, axe clean in jsdom, boundary respected). G4 uses `shot-kit` with a `*.gallery.tsx` next to the part, fixtures from `scr/shell` 0.4.

**R4a - MasteryPortrait part** | needs: R3a, R3b, R2e1, R2h
Owns: `P/parts/MasteryPortrait.tsx`, `P/portrait/{Sheet.tsx,GearSlot.tsx,portrait.gallery.tsx}`, `P/css/portrait.css`, tests.
Reads: `scr/mastery` 1.1, 2; `scr/shell` 2.2; Appendix A.3.
Do: sizes `hud` (32 x 32 bust in its 2 art px frame, 36 x 36 outer), `token` (24 x 24), `hero` (48 x 72 figure), `sheet` (figure on a 56 x 8 pedestal plus three gear slots of 28 x 28: gear 16 x 16, the slot word, the next tier's gear as a 10 x 10 dither silhouette in the corner, none at the last tier; `showNextOutfit` toggles them); `hero.outfit.tier` picks the art; `hero: null` draws the cloth silhouette (dither); an archived hero gets a dither over the sprite only (never over text); pre-translated `labels` become the `aria-label`s of the three gear slots; `hud`, `token` and `hero` are decorative.
Accept: POR-01 all sizes x tiers render; archived adds the overlay class; the silhouette slot is absent at tier 3; sheet slots carry the passed labels; decorative sizes are `aria-hidden`; SKN-07c.

**R4b - HomeScene, StreakEmblem, RestTokens parts** | needs: R3c, R2e1, R2b, R2h
Owns: `P/parts/{HomeScene,StreakEmblem,RestTokens}.tsx`, `P/camp/{drawCamp.ts,Fire.tsx,Chips.tsx,camp.gallery.tsx}`, `P/css/camp.css`, tests.
Reads: `scr/home` 1.1 (camp), 2, 3, 7; `scr/shell` 2.2 (streak, tents); `scr/celebrations` 4 (campfire).
Do: `drawCamp(ctx, { w, h, seed, rank, flameLevel })` is a pure painter (sky, hills, pines, grass) drawn once into a `PixelCanvas` of the window's inner width (256 to 520); the objects are SVG sprites over the canvas at the anchors of `scr/home` 1.1 (fire at 0.17 w, the hero at 0.46 w through the `MasteryPortrait size="hero"` facade inside the `home-camp-hero` button, the tent at 0.68 w with three bedrolls as `rest-pip` spans, the signpost at 0.83 w); lit logs from `campfireLogs` (the first 7 as a tipi, the rest on the arc), ghost logs, the `1 log = N days` caption; the flame is three frames by CSS `steps(3)` at 1.5 s (`.pq-anim`), frame 1 is the base style, no `fill-mode`; chips carry all text from `labels` on solid fills; `StreakEmblem` sizes `hud`, `scene`, `celebration`; `RestTokens` sizes `hud` and `scene` with `rest-pips` (`role="img"`, label), `rest-pip` x cap and `data-full`. Ids: `home-camp`, `camp-fire`, `camp-sign`, `home-camp-hero`.
Accept: CMP-01 `drawCamp` on a recorder is deterministic per seed, stays inside the box and draws no text; CMP-02 `(7, 24)` renders 7 lit and 17 ghost, `(120, 120)` 30 lit with the `1 log = 4 days` caption; CMP-03 `rest-pip` count equals the cap and `data-full` marks 1 of 3; CMP-04 under `data-reduce-motion="on"` the flame has no animation class; SKN-07c; G4 sheet at inner widths 322, 256 and 520.

**R4c - RankTrack and DayRing parts** | needs: R3c, R3b, R3a, R1f, R1h, R2e1, R2h
Owns: `P/parts/{RankTrack,DayRing}.tsx`, `P/road/{tiles.ts,Road.tsx,RoadTable.tsx,road.gallery.tsx}`, `P/css/road.css`, tests.
Reads: `scr/home` 1.1 (overworld), 1.2, 2; `scr/stats` 1.1 (compact track); `map/data-visuals` 3.4.
Do: `RankTrack`: 12 tiles of 36 x 36 at pitch 42 (Medium: 26 at pitch 28 only if the contact sheet shows at least 10 of 12 landmarks readable at 24 art px, else the road scrolls: D22; the result goes into `P/assets/game-icons/NOTES.md`), terrain from `P/sprites/world` under the landmark `Icon name="region.<i>"` (facade), road band, the hero token (`MasteryPortrait size="token"`) at `21 + 42 * position`, fog dither over the art only (names and hours are HTML), sign rows A and B (current region cyan, next yellow), hour labels with `.pq-figs`, 2 art px true-scale strip (`trueScalePct`), the `compact` variant, the table (controlled `showTable`, headers from `labels`), an `<ol aria-label>` of 12 `li[data-testid="region-<i>"]` with `aria-current="location"` and the sign text as real text; `DayRing`: `dayRingDots` 30 inner dots on radius 12 and up to 15 cyan bonus dots on radius 18 (`dotsOnCircle`), `role="img"` with the passed label.
Accept: ROD-01 token x for position 4.092 is 193 at pitch 42; fog 0, 25, 50, 75 for a hero in region 4; ROD-02 12 list items with names and hours as text, the table shows 12 rows, en and zh; ROD-03 dots: 45 of 30 min gives 30 and 15, 0 gives none, any target 1 to 1,440 min; SKN-07c; G4 sheet at Full and Medium widths, en and zh.

**R4d - AchievementItem part** | needs: R3d, R1f, R2e2, R2h
Owns: `P/parts/AchievementItem.tsx`, `P/items/{Slot.tsx,Detail.tsx,Mini.tsx,items.gallery.tsx}`, `P/css/items.css`, tests.
Reads: `scr/achievements` 0, 1.1, 3, 5; DS 4.5, 5.9.
Do: sizes `slot` (60 x 64: tier frame 40, glyph 32 as `Icon name="glyph.<glyph>"` in the tier ramp, a 16 high two-line name chip, a 10 high line for date or progress), `detail` (sprite 48 plus a text column), `mini` (28 x 28 locked silhouette); states earned (ramp), next (glyph in `--track`, `234 / 300 h`, 6 art px meter), locked (silhouette with silver outline and threshold), hidden (padlock in a neutral round frame, name `???`, no tier leak, heading text stays `???`); 1 to 4 pips; in-game-only shows a dithered lower frame edge; attributes `data-state`, `data-tier`, `data-sync`, `data-edited`, `data-in-game-only`; a `testId` prop (the wall passes `achievement-<KEY>`); figures with `.pq-figs`; the date arrives pre-formatted.
Accept: ITM-01 every state x tier renders, frames differ by shape, a hidden item leaks neither tier nor name; ITM-02 the progress meter is exact (234 of 300 h gives 78 %); SKN-07c; G4 sheet of 12 slots (5 earned, 1 next, 6 locked) and the three sizes against `SAMPLE/achievements.png`.

**R4e - MosaicPainter and BranchMark parts** | needs: R3c, R3d, R2b, R1h, R1c
Owns: `P/parts/{MosaicPainter,BranchMark}.tsx`, `P/fog/{paintFog.ts,FogLegend.tsx,fog.gallery.tsx}`, `P/css/fog.css`, `R/visuals/HourMosaic.tsx`, tests.
Reads: `scr/mastery` 1.1 (fog map), 2, 4, 6 (fog keys); `map/data-visuals` 3.10.
Do: `paintFog(ctx, { cells, branches, level, order: 'square' })` places cell `i` at `squareCell(i)` in a 200 x 200 art px canvas (2 x 2 art px per cell, `image-rendering: pixelated`), paints each revealed cell with its branch's biome pattern, fogs the rest with the dither, outlines the level square (`levelSquare`) and marks the next tile yellow; colour runs are batched; `MosaicPainter` renders the canvas plus the legend `<ul>` (one `li` per branch, text `{{label}}: {{hours}} h` as **one** text node, the 8 x 8 biome swatch as a sprite); `HourMosaic.tsx` keeps its `role="img"` label and sr-only table and delegates painting to the `MosaicPainter` facade (the classic `drawMosaic` lives in the fallback part); `BranchMark` sizes `chip` (8 x 8 shape and colour, `none` is a hollow square with a slash) and `row` (20 x 20 skill icon on the biome pattern; the icon is `skill.math`, `skill.code`, `skill.ml`, `skill.stack`, `skill.data`, `skill.research` by `index % 6`, or the `icon` prop).
Accept: FOG-01 a 273-cell world on a recorder draws a 16 x 16 block plus 17 cells at the right coordinates and outlines the 16 x 16 square; a 10,000-cell world draws at most 10,000 `fillRect`s with colour batching; FOG-02 eight colours give eight distinct shapes and `none` differs; FOG-03 `components.test.tsx` and `mosaic.test.ts` untouched and green; SKN-07c; G4 sheet of the map at 0, 273 and 10,000 hours.

**R4f - CelebrationArt part and PixelConfetti** | needs: R3a, R3b, R3c, R3d, R2e1, R2e2
Owns: `P/parts/CelebrationArt.tsx`, `P/celebration/{Stage.tsx,campSetup.ts,celebration.gallery.tsx}`, `P/feel/PixelConfetti.tsx`, `P/css/celebration.css`, tests.
Reads: `scr/celebrations` 1, 4, 5, 6; `scr/onboarding` 2 (camp setup frames).
Do: the 210 x 100 art px stage (CSS sky bands with checker seams, ground, 12 seeded stars as one sprite) for kinds `rankUp` (figure through `MasteryPortrait size="hero"`, numbered rank emblem, region landmark through `Icon`, chips), `level`, `achievement` (the item through `AchievementItem size="detail"`), `streak` (`StreakEmblem size="celebration"`, `min(days, 24)` lit logs), `master` (gold figure with halo), `planted` (`campSetupFrame(step, seed)`: 18 steps, prop `progress` 0 to 1: sky dither in at 25, 50, 75, 100 %, tent rises in quarters, two logs per step, flame frames 1 to 3 as static pictures, the figure walks in); props include `label` (the single `role="img"`), `level`, `outfitChanged`, `regionIndex`; **SVG sprites and CSS only, no `canvas`** (CEL-04); `reduceMotion` renders frame 1; a quiet beat renders nothing pictorial. `PixelConfetti` keeps the `Confetti` data contract (`<canvas aria-hidden data-testid="confetti">`, props `count seed width height burst colors reduceMotion`), logical size in art px, 1 or 2 art px square particles moved by whole art px, no rotation, no alpha, 15 frames per second from one `requestAnimationFrame` loop that skips frames and stops when the last particle dies or `document.hidden`, only `fillRect`, seeded `createRng`, caps 48, 90, 120.
Accept: CEL-A1 each kind renders; Reduce Motion and Quiet variants contain no `canvas` and Quiet no `img`; exactly one labelled `img`; CEL-A2 `campSetupFrame(18, seed)` is the full camp, step 0 is empty sky, every step is deterministic; CEL-A3 `PixelConfetti`: determinism, one `fillRect` per live particle, one clear per frame, nothing under Reduce Motion, caps; `prt.test.tsx` untouched and green; SKN-07c.

**R4g - Panel and Icon parts** | needs: R3d, R1f, R1d, R2f, R1g
Owns: `P/parts/{Panel,Icon}.tsx`, `P/css/panel.css`, tests.
Reads: DS 5.1, 5.16, 6; `scr/shell` A6; Appendix A.3, B.
Do: `Panel`: window = `border-image: var(--pq-frame-window) 5 / calc(5 * var(--px))`, fill `--paper-raised`, hard shadow, 11 art px title bar (`--band` fill, 1 art px `--band-hi` top edge, PQ Text white), `title` as a real heading at `level` (2, 3 or 4; `none` renders a `role="group"` landmark with `aria-label` and no heading), `actions` inside the title bar, `tone` raised | sunken (deep fill with a dotted inner line) | plain, `testId`, `win` (as `data-win`), `labelledBy`, `as`, `className`; `Icon`: `iconRuns(name, size)` from `P/icons.ts`, tier tint (`ui`, `done`, 1 to 4: letters `o h l b` to void and the ramp's highlight, light, base), nearest declared size, `label` gives `role="img"` else `aria-hidden`, an unknown name renders nothing and warns once in development.
Accept: PNL-01 heading levels, the `none` landmark, actions in the title bar, tones; ICN-01 every `IconName` resolves at every declared size (generated and hand), an undeclared size picks the nearest; labelled versus decorative; tier tint sets the ramp variables; SKN-07c; G4: window sheet (three tones, with and without actions) at `--m 1` and `--m 2`; Read: corners notched, shadow hard.

**R4h - Shell refactor, menu keys, HUD data** | needs: R2d, R2i, R2a, R2j
Owns: `R/app/{Shell.tsx,menuKeys.ts,menuKeys.test.ts,useHud.ts,app.test.tsx,shortcuts.test.tsx}`, `tests/skins/{shellContract.ts,shell.fallback.test.ts}`.
Reads: SK 6 (frame contract); `scr/shell` 0, 2.1, 4, 5; `map/shell-ui` 7.3, 15.
Do: `Shell` keeps building `nav` (`<nav aria-label>` with eight `<a data-testid="nav-<route>">` in order, each an `Icon name="nav.<route>"` (aria-hidden) plus the label `<span>`, `aria-current`, `masteries` current on `mastery/:id`; `NAV_ITEMS` stays exported with `route` and gets `icon: IconName`, the lucide component stays for the fallback), `timer` (`TimerBar`), `celebrations` (`CelebrationHost`), `status` (`HeaderSlots`), `overlays` (`DialogHosts`), `title` (`t('common:app.title')`), and `hud` from `useHud()` (`useDerived('hud', ...)`, **not** live; `heroId` from `pickHeroMastery` with the route, the timer's node and `prefs.lastNodeId`); it renders the facade `ShellFrame` around the routed `Outlet` in `ErrorBoundaryByRoute` and passes `skipLabel` (`hud:skip`): the pixel frame renders the `skip-main` button (visible on focus, focuses `main`), the fallback frame ignores it so today's DOM stays identical; `menuKeys.ts`: roving focus (Up, Down, Home, End, one Tab stop) and digits 1 to 8 through `shortcutAllowed`.
Accept: SHL-01..06 green (edit only what the `NAV_ITEMS` change forces; landmarks, order, hrefs, `aria-current`, header containment and zh `计划` stay); SHL-07 digits 1 to 8 navigate and are ignored in inputs, selects, while composing and with a modal open; SHL-08 arrows rove and the menu is one Tab stop; the HUD derived value is not recomputed on timer ticks (spy count); `ShellContract` (helper) passes on the fallback frame; `tests/integration/routes.test.ts`, `tests/a11y/screens.axe.test.ts` and `tests/smoke.test.ts` pass; exactly one `h1`.

**R4i - HUD windows** | needs: R2a, R2h, R2j, R1g, R2e1
Owns: `P/shell/{HudRow.tsx,HeroWindow.tsx,PracticeWindow.tsx,MasterySlots.tsx,MorePopover.tsx,TodayWindow.tsx,hud.ts}`, `P/css/hud.css`, tests.
Reads: `scr/shell` 2.2, 6 (`hud` keys); Appendix A.2.
Do: portrait link (`hud-portrait`, `hud-hero`), hero window (name in PQ Head on a 14 art px line, `Lv`, rank in cyan, XP pips by `pipLayout` with the `1 pip = k h` caption when grouped, the progress line that drops its parenthesis first), practice window with rings (`hud-practice`), mastery slots (`hud-mastery-<id>` links; archived text silver with `Archived`), `More masteries` chip and popover (`hud-more`, `hud-more-panel`: Esc closes and returns focus, no trap, six rows then a scrollbar), Today window (`hud-today`: date, 10-block meter, status; Full tier only); every window is a `role="group"` whose `aria-label` spells its content once; numbers through the R1i formats, figures with `.pq-figs`; no data hooks (props are the `HudView` and callbacks). HUD windows have a 3 art px frame, 4 art px horizontal padding and **no vertical padding** (inner 30 art px, `scr/shell` A12): the hero window is three lines of 14, 6 and 10 art px, a line that carries figures is 10 art px high (DS 3.3), `Lv 16` is its own 12 px element beside the Head name, and the Rest Token window shows the two-line label `Rest Tokens` and three tents without a drawn count (`scr/shell` A13).
Accept: HUD-01 the demo goldens render as `Lv 16`, `17/33 h to Lv 17: 16 h (1,022 / 1,980 XP)`, `Practice Lv 22`, `492 h 17 min`, the Guitar slot with `Lv 14` and `43.3 h to Practitioner`, the archived Japanese slot, Today `45 of 30 min`, `Daily target met`, `+15 min extra`; HUD-02 aria labels; HUD-03 popover open, close, focus return; HUD-04 an empty profile shows `No mastery yet`; HUD-05 pips: Lv 16 at 36 gives 33 pips, Lv 20 shows the `1 pip = 2 h` caption; en and zh; axe clean.

**R4j - Bottom bar (TimerBar) and prompts** | needs: R2g, R2i, R2j, R2f, R2h
Owns: `R/features/timer/{TimerBar.tsx,BarControls.tsx,NodePicker.tsx,Prompts.tsx,tbar.test.tsx}`, `P/css/bar.css`, new test `R/features/timer/tbar.pixel.test.tsx`.
Reads: `scr/shell` 2.3, 2.4, 4, 5; `map/pages-a` 6 (all of it).
Do: DOM order D9; wrappers and class hooks only: `pq-mode` around the mode `Select`; the inline `maxWidth: 360` and `width: 150` become classes; short visible labels with the long sentences in `aria-label` and `title` (R2j keys); the `custom` mode opens a small panel above the mode control that holds the existing `DurationField` (`timer-custom` with `duration-input`, `duration-unit`, `duration-echo`, `duration-hint`, `role="alert"`), Esc or an outside click closes it and the value stays, Start stays disabled while the length is empty; the picker passes `placement="up"`; Resume takes the Pause slot while paused (`timer-pause` stays in the DOM, `hidden`); the countdown strip is `ProgressBar variant="strip"` named `Countdown progress`; Space and every guard through `keyGuards`; split the file so `TimerBar.tsx` stays at most 400 lines; behaviour, dispatches and ids unchanged. Bar CSS: a fixed bottom window inside `app-header`, height `--bar-h`, controls as in `scr/shell` 1.1 and 1.2 (the grid itself is assembled in R5a).
Accept: TBAR-01..08 stay green (edit only what the new order or the custom-length panel changes: a test that selects `custom` now finds `duration-input` in the opened panel); TBAR-09 DOM order; TBAR-10 Resume slot and `timer-pause` hidden; TBAR-11 custom panel Esc and outside click; TBAR-12 the picker list opens upward (attribute); SHL-02 untouched and green; `timer-elapsed` still has no `aria-live`; en and zh.

**R4k - Header slots: chain, tents, Steam LED** | needs: R2g, R2j, R2e1
Owns: `F/home/{ChainBadge.tsx,header.tsx}`, `F/settings/header.tsx`, new test `F/home/chain.pixel.test.tsx`.
Do: `ChainBadge` becomes a `display: contents` wrapper (`chain-badge`, `chain-days`) around `StreakEmblem size="hud"` and `RestTokens size="hud"` with the existing `home:chain.*` and `home:tokens.*` texts as `labels`; no hand-drawn pips; `SteamDot` keeps `steam-dot`, `data-state`, the accessible name and the link to `#/settings`, draws the LED as `Icon name="ui.led.<state>"` (solid, hollow, cut) wrapped in the `Tooltip` primitive (`placement="auto"`); the old Home `ChainPanel` keeps working until R6a replaces it (`ChainBadge` keeps accepting `size` and `showPips`).
Accept: HOM-01 (header slot with three `rest-pip` and `data-full`) and SET-06 (`steam-dot` states, the name `Steam: not connected`) pass untouched; HDR-01 the LED shape differs per state; SKN-07c for the wrappers.

**R4l - Copy 2: masteries, mastery, stats** | needs: R2j
Owns: `L/{masteries,mastery,stats}.json`, `F/mastery/mastery.views.test.tsx` (the MST-08 label regex and table caption only).
Reads: `scr/masteries` 6, `scr/mastery` 6 (new keys and the changed `mosaic.label`, `mosaic.empty`, `mosaic.table`), `scr/stats` 6.
Do: transcribe verbatim in both languages; keep every existing key that a test pins (6.3); edit MST-08 to `/Hour mosaic, 5 hours/` and the table name `Hours by top-level goal`; plurals as in R2j.
Accept: G3 for `masteries,mastery,stats`; `check:i18n` repo-wide green; `mastery.views.test.tsx` green. Do **not** register `mastery` or `masteries` in the ban lists.

**R4m - Copy 3: plan, benchmarks, log, settings** | needs: R2j
Owns: `L/{plan,benchmarks,log,settings}.json`, `F/log/log.test.tsx` (the LOG-04 a sentence only).
Reads: `scr/plan` 6, `scr/benchmarks` 6, `scr/log` 6 (changed `baseline.caption` and `reason.baseline`, D6), `scr/settings` 6.
Do: transcribe the key tables verbatim in both languages (plurals as in R2j); keep every existing key a test pins; change only the keys named in 6.3; the `benchmarks` and `plan` copy must not contain `missed`, `overdue`, `hurry`, `behind`.
Accept: G3 for the four namespaces and `COPY_LINT_NS=plan,benchmarks,log,settings`; LOG-04 a expects "They raise your rank and level, nothing else."; the Settings skin names and hints exist in both languages.

**R4n - Copy 4: honest, about, onboarding, results, celebrations** | needs: R2j, R1f
Owns: `L/{honest,about,onboarding,results,celebrations}.json`, `F/onboarding/onboarding.test.tsx` (the ONB-05 sentence only), `F/honest/honest.test.tsx` (only if a pinned sentence changes).
Reads: `scr/honest` 6 (new `level.*`, `glance.*`, `nav.label`; changed `credit.restTokens` and `credit.progressOnly`), `scr/about` 6 (changed `creditsIntro`, new `artCredit`; the author list equals `P/assets/game-icons/AUTHORS.json` written by R1f), `scr/onboarding` 6 (changed `plant`, `planting`, `more.priorHelp`; new keys), `scr/results` 6, `scr/celebrations` 8.
Do: transcribe the key tables verbatim in both languages (plurals as in R2j); change only the keys named in 6.3; `about.artCredit` is built from `AUTHORS.json` (names exactly as vendored, sorted) and the test asserts it.
Accept: G3 for the five namespaces and `COPY_LINT_NS=onboarding,results,celebrations`; ONB-05 expects "Hours you already have. They raise your rank and level, nothing else."; HON-02 and HON-03 patterns still hold (list them in the final message); a test asserts every author in `AUTHORS.json` appears in `about.artCredit`.

**R4o - Achievement map (conditional: only if R3e left the `wall-map` slot empty)** | needs: R3e
Owns: `P/wall/{Map.tsx,mapKeys.ts,map.test.tsx}`, `P/parts/AchievementWall.tsx` (only the import and the `wall-map` slot), `P/css/wall-map.css`.
Reads: `scr/achievements` 1.1 (collection map), 5, 8; the fallback wall of R2e2 for the contract.
Do: the 20-column collection map (`role="grid"`, `mapLayout(sets, 20)`, one tile per slot of the four sets, tiles 10 x 10 art px inside a `--target` hit area), arrows that move across set rows and skip missing cells, Enter or click selects, switches tab and page and leaves focus on the tile, the legend, the selected strip below the Full tier; wire it into the wall where R3e left the slot (the file is R3e's in wave R3 and this task's in wave R4).
Accept: WALL-02 map half (arrows, skipping, Enter selects and switches tab and page, focus stays on the tile); MAP-01 111 tiles for the demo model (110 with Rest Tokens off) and the legend counts; SKN-07c; axe.

### Wave R4x (art polish and R4 follow-ups before checkpoint 2, 8 tasks; added by the lead on 2026-10-09)

Each card restates the R3x and R4 review findings it fixes (full texts in `R9-findings.md` and the wave results). Every visual card ends with G4 through `node scripts/shot-kit.mjs <gallery> <Export> --m 2` (and `--m 1` where named): Read the PNG and list what you checked.

**R4x1 - Bust and gear art polish** | needs: R3x1, R3x2
Owns: `P/sprites/bust/**`, `P/sprites/hero/{gear.ts,hero.test.ts}`.
Reads: DS 4.5, 6.3; `R9-findings.md` (From R3x); `P/sprites/hero/outfit*.ts` (shading direction).
Do: (1) the tier-3 halo floats above the cap with a one-row gap (the cap keeps its Void top outline), as a symmetric dithered arc; (2) busts shade like the hero outfits (light on the left edge, shade on the right; `h` only as a small highlight, so the tier-3 trim reads gold, not cream); the tier-2 plume contrasts with its base; (3) a ramp test that would fail if cap, collar or shoulders went back to fixed letters (Z, S, W, Y, O) and that compares each tier's outfit letters with the hero outfit of the same tier; (4) gear glyphs: replace the blanket `closeOutline` repaint by an outline-preserving downsample, so outlines are one cell thick and colour detail (dither, brims, highlights) survives; fix the GEAR[3].head crown so the spikes read (no notch at x 10, no solid K block at x 11 to 13); a test that would fail without the downsampler change (for example compare against hand-checked rows of GEAR[2].body and GEAR[3].head). G4: `BustGallery` and `HeroGallery` at `--m 1` and `--m 2`.
Accept: tests above; G1, G2 (`P/sprites/bust`, `P/sprites/hero`), G4.

**R4x2 - Terrain tips, campfire logs and the flame title** | needs: R3x3, R4b
Owns: `P/sprites/world/{terrain.ts,world.test.ts}`, `P/camp/**`, `P/css/camp.css`.
Reads: DS 6.3; `scr/home` 3 and 4; the R4b review in the R4 results.
Do: (1) terrain patches have no one-pixel nubs at the N, S, E and W tips (use a disc test that rounds, for example `<= r*r + r`), with a test; (2) the campfire log arc never overlaps the hero box or leaves the ground band: place logs only in an allowed region (fire site minus the hero box, below the hill line), cap the rings and, if the chain needs more slots than fit, show the overflow as the number on the emblem instead of more logs; test with w 256, 322 and full width and chains 7, 24, 40 and 60; (3) `pointer-events: none` stays on the decorative site but the StreakEmblem span gets `pointer-events: auto`, so the flame's `title` hover works (scr/home 4); (4) the "flame sheet shifts by whole frames" test reads `camp.css` instead of re-doing the arithmetic; (5) `npx prettier --write` the owned files. G4: `CampGallery` and `CampAt` at w 256.
Accept: tests above; G1, G2 (`P/camp`, `P/sprites/world`), G4.

**R4x3 - Road: chips inside the road, the landmark rule** | needs: R4c
Owns: `P/road/**`, `P/css/road.css`.
Reads: `scr/shell` 2.5, `scr/mastery` (road), D22; the R4c review.
Do: (1) the end sign chips stay inside the road at every tier (clamp the first and last chip to the road's edges); (2) D22: if fewer than 12 landmarks read at the current width, the road scrolls horizontally (keyboard reachable, current region scrolled into view) instead of squeezing; fix the gallery evidence so it shows the real behaviour at Full, Medium and Compact; (3) tests for both. G4: the road gallery at `--m 1` and `--m 2`.
Accept: tests above; G1, G2 (`P/road`), G4.

**R4x4 - Skin contract: pre-translated scene words, celebration seed, globs** | needs: R4b, R4f, R4g, R4k
Owns: `S/types.ts` (the `HomeSceneLabels`, `CelebrationArtProps` and `StreakEmblemProps` types only), `P/parts/{HomeScene.tsx,StreakEmblem.tsx,CelebrationArt.tsx}` and their tests, `S/_fallback/{HomeScene.tsx,StreakEmblem.tsx,CelebrationArt.tsx}`, `P/index.ts`, `P/icons.ts`, `docs/dev/contract-log/R4x4.md`.
Reads: SK 4.2; `scr/home` 3 and 4 (`home.chain.flame`, `home.tokens.summary`); `scr/onboarding` 2 (planted seed); the R4b, R4f, R4g and R4k requests in the R4 results.
Do: (1) `HomeSceneLabels` gains pre-translated `flame` and `tokens` strings; the pixel and fallback HomeScene use them for the accessible names and titles (no `count/cap` text); (2) `CelebrationArtProps` gains optional `seed?: number` (the planted kind seeds with it); (3) `StreakEmblem` puts `data-testid` hooks on the days text alone (for example `streak-days`) so the header can wrap just that text; (4) the parts glob in `P/index.ts` excludes `*.gallery.tsx`; the icon globs in `P/icons.ts` exclude `*.test.ts`, so `scripts/shot-kit.mjs` can render parts that use the pixel `Icon`; (5) the contract log names the new fields.
Accept: tests above; `npx tsc -p tsconfig.web.json --noEmit` green; a shot-kit render of a part that uses `Icon` works (name it in the final message). G1, G2 (`S/`).

**R4x5 - Mosaic repaint key and fog cost** | needs: R4e
Owns: `P/parts/MosaicPainter.tsx`, `P/fog/**`.
Reads: the R4e review; DS 7 (idle CPU).
Do: (1) the `PixelCanvas` version of the mosaic changes whenever the drawn data changes (a stable hash of cell branches, colours and order, not `cells.length * 1000 + level`); test that a colour change repaints; (2) the fog of a fully fogged map draws in a bounded number of operations (for example one pattern tile drawn by rows of whole tiles, or an offscreen tile reused), not one rect per dot; test the call count for an empty 200 x 200 map.
Accept: tests above; G1, G2 (`P/fog`, `P/parts`).

**R4x6 - Achievement item detail** | needs: R4d
Owns: `P/items/**`, `P/css/items.css`.
Reads: `scr/achievements` 1.1 and 3; the R4d review.
Do: (1) the Next state shows the 10-block meter and `234 of 300 credited hours` as `scr/achievements` 3 says, at the spec size; (2) the detail description uses PQ Text under 80 characters and the reading sans otherwise; tests for both. G4: the items gallery.
Accept: tests above; G1, G2 (`P/items`), G4.

**R4x7 - Select aria, menu icon sizes, status LED shapes** | needs: R4h, R4j, R4k
Owns: `R/ui/Select.tsx`, a new `R/ui/select.pixel.test.tsx`, `R/app/Shell.tsx`, `R/app/shell.icons.test.tsx`, `P/sprites/icons.ui.ts` (the `ui.led.*` entries only), `P/sprites/ui.test.ts`.
Reads: `scr/shell` 2.1 and line 213 (LED shapes), Appendix B (menu icon 24 at Full, 20 at Medium and Compact); the R4h, R4j and R4k requests.
Do: (1) `Select` passes `aria-*` props through to the native select (the ModeControl effect workaround can then be dropped by its owner later); (2) the menu icon size follows the tier (24 at Full, 20 otherwise; read the tier the shell frame publishes, or a CSS variable); (3) redraw `ui.led.ok`, `ui.led.mock` and `ui.led.down` as a solid square, a hollow square and a cut square so status never relies on colour alone; tests for all three.
Accept: tests above; existing `R/ui` and `R/app` tests green. G1, G2 (`R/ui`, `R/app`, `P/sprites`).

**R4x8 - check:scope skips files ESLint does not lint** | needs: none
Owns: `scripts/check-scope.mjs`, `tests/scripts/check-scope.test.ts` (new if none exists).
Reads: `scripts/check-scope.mjs`; README gate 2.
Do: `check:scope` passes only lintable paths (`.ts`, `.tsx`, `.mts`, `.mjs`, `.js`) to ESLint and reports the skipped ones as "not linted", so a card that owns CSS or Markdown files can run G1 on its whole Owns list; a test for the filter.
Accept: `IWBAM_TASK=r4x8 npm run check:scope -- src/renderer/src/skins/pixel/css/camp.css src/renderer/src/skins/pixel/parts/HomeScene.tsx` exits 0; the new test passes. G2 (`tests/scripts`).

### Wave R5 (single task: shell assembly and vertical slice) - ends with checkpoint CP2

**R5a - Pixel ShellFrame and the vertical slice** | needs: R4a..R4k
Owns: `P/parts/ShellFrame.tsx`, `P/shell/{ShellGrid.tsx,Menu.tsx,Stage.tsx,GoalChips.tsx,useFrameVars.ts}`, `P/css/shell.css`, `P/css/shell-tiers.css` (added after R5a split the file), tests `P/shell/shell.test.tsx` and `tests/skins/shell.pixel.test.ts`, `docs/design/pixel-quest/checkpoints/CP2/**`.
Reads: `scr/shell` 1, 2.1, 2.5, 2.6, 4, 7; DS 2.3, 7; SK 6; the R4j note: the bar is 44 high plus a 4 art px bottom margin, so `--bar-h` and the grid must leave room for both.
Do: the grid of `scr/shell` 1.1 (HUD row, menu window 104 x 241, Today window, `main`, fixed bottom bar window 44 high) inside the stage (cap 800 art px, seeded star backdrop drawn once on a canvas and redrawn after a 200 ms resize debounce); the tiers `full`, `medium`, `compact` (32 art px icon rail with `sr-only` labels), `tight`, `data-short`; publish `--frame-top/right/bottom/left` and `--hud-h`, `--bar-h` per tier; the menu window (`menu-window`, rows 98 x 28, hand sprite on the current row, band fill, white text, cyan inset focus ring; the `<nav>` itself comes from `Shell`); goal chips (`bar-goals`, `goal-level`, `goal-rank`, `goal-item`; `formatHoursCeil`; `Top rank` at Master; an em dash without a hero); `app-header` contains the HUD, the status slots, the celebration host and the fixed bar; `main` is the only scroller (`padding-bottom` = `--bar-h`, pixel scrollbar) and the `skip-main` button (`skipLabel` prop; focuses `main`, which gets `tabIndex=-1`); wire the HUD windows of R4i to `HudView`; `header-slots` is `display: contents`.
Accept: SHELL-01 the SK 6 landmarks and ids against the pixel frame in jsdom (one `h1`, `nav` with eight links, `app-header` containing `timer-bar`, `celebration-host` and `header-slots`, one `main`, `dialog-hosts`), both languages; SHELL-02 each tier writes the expected layout class; SHELL-03 toast and celebration offsets read `--frame-*`. **Vertical-slice gate** (single-task wave, repo-wide): `typecheck`, `lint`, `test`, `build`, `selftest`, `npm run test:e2e` (`smoke`, `first-run`, `locale`, `timer-results` must pass; other specs may fail only where an old page's markup is the cause, listed). **CP2 material** in `docs/design/pixel-quest/checkpoints/CP2/`: shots of `home`, `mastery/demo-m1`, `achievements`, `settings` (old page bodies inside the new shell) at 1280 x 800 and 960 x 640, `grain=1` and `2`, en and zh-CN, with `now=2026-10-05T14:20:00Z&tz=0`, plus a HUD and bar specimen at `--scale 1`, `1.25`, `1.5`, `2`, **and whole-screen shots of `home` and `achievements` (not cropped specimens) in en and zh-CN at a 1280 x 800 window with `--dpr 1.25` and `--dpr 1.5` (the engine picks m = 1 and m = 2), shown at physical size, plus the UI scale 150% case at R = 1** (D29: Medium and Compact are the normal layouts at Windows 150%, the owner has to see them before CP3). CP2 asks the owner: are numbers and text clear now, is the pixel size right, **is the Medium layout at Windows 150% acceptable**, and does the wording of D6 (rank and level) stand?
### Wave R5x (finish the vertical slice, 2 tasks; added by the lead on 2026-10-09)

The orchestrator already fixed three blockers after R5a: the missing `}` that broke `shell.css` and the build, `.pq-shell` without `height: 100%` (the whole frame collapsed and only the stars showed), and the renderer clock (`main.tsx` now passes the demo hash's pinned `now` to `CoreProvider`, so the HUD, Today window and streak show Monday 5 October 2026). Lead shots: `.shots/lead-cp2/home-en-1280.png`. `P/css/shell-tiers.css` (new in R5a) is added to R5a's Owns and Appendix D.

**R5x1 - Bottom bar: nothing clipped at any tier; the Compact options panel** | needs: R5a, R4j
Owns: `P/css/bar.css`, `P/css/shell.css`, `P/shell/{GoalChips.tsx,ShellGrid.tsx,useFrameVars.ts,shell.test.tsx}`, `F/timer/**`, `L/timer.json` (additive keys only). The prerequisite R5x bridge task owns `S/{FrameLayout.tsx,FrameLayout.test.tsx,index.ts}` and finishes before the two R5x tasks start; its neutral context carries the tier, goal content and the rail status target without changing persistence or IPC.
Reads: `scr/shell` 1.1, 1.2, 1.3 (bar at Full, Medium, Compact and Tight; `bar-options` and the Practice options panel), 2.6; DS 3.3, 3.4 (Head role 20/32, Readable text); the R5a review (goal chips 48 x 32 at Full, 32 at Medium; zh unit `小时` at Full).
Do: (1) at 1280 x 800 the goal chip values (`16 h`, `227 h`, `66 h`) and the Pause and Stop labels are fully visible (today they are cut at the bottom); fix the frame offset and the chip sizes to the spec (48 x 32 at Full, 32 at Medium) and set the chip value in the Head role variables so Readable text applies; the zh unit is `小时` at Full and the short form only where the spec allows; (2) Compact and Tight (for example 1280 x 800 at grain 2, the Windows 150 % case, and 960 x 640): the bar shows only Start, the clock, Pause or Resume, Stop and `bar-options`; `bar-options` opens the Practice options panel with the node chip, the mode, the custom length and the goal chips (keyboard reachable, Escape closes, focus returns); nothing is off screen; (3) keep every timer test id (`timer-start`, `timer-pause`, `timer-stop`, `timer-elapsed`, `timer-node`, `timer-mode`) and the native mode select; (4) tests for the tier rules and the panel. G4 (mandatory): `npm run shot -- "home?demo=1&now=2026-10-05T14:20:00Z&tz=0" <name> --size 1280x800`, again with `--dpr 1.5`, and at `--size 960x640`, Read each PNG and list what you checked.
Accept: tests above; existing timer tests (`tbar.test.tsx` and the rest) green; G1, G2 (`F/timer`, `P/shell`), G4.

**R5x2 - Compact rail tooltips and LED; the Today window fits** | needs: R5a, R4i, R4x7
Owns: `R/app/{Shell.tsx,shell.icons.test.tsx}`, `P/shell/{Menu.tsx,TodayWindow.tsx,HudRow.tsx,HeroWindow.tsx,hud.pixel.test.tsx}`, `P/css/{shell-tiers.css,hud.css}`, `F/settings/header.tsx`. The actual HUD modules are in `P/shell/`, not `P/hud/`; the existing Steam status component may use the preceding bridge's rail target while remaining a single instance. Include the confirmed Tight hero/streak clipping in this layout repair.
Reads: `scr/shell` 1.3 (Compact rail: 32 art px icons with `sr-only` labels, a hover and focus tooltip, the Steam LED as the rail's last 12 x 12 cell), 2.2 (Today window); the R5a review.
Do: (1) every nav link carries its label for the Compact tooltip (for example `data-label`), and the tooltip renders without being clipped by the rail's scroll container (a non-clipping wrapper or `position: fixed`); (2) the Steam LED (`steam-dot`) sits in the Compact rail as its last cell and stays reachable; (3) the Today window holds all its lines at every tier (today the `+15 min extra` chip is cut at the bottom at 1280 x 800); (4) tests for the tooltip attribute, the LED placement and the Today window rows. G4 (mandatory): the same three shots as R5x1 (Full, `--dpr 1.5`, 960 x 640), plus one with a menu link focused at Compact; Read each PNG.
Accept: tests above; existing `R/app` tests green; G1, G2 (`R/app`, `P/hud`), G4.

### Wave R6 (pages A; 9 tasks; every R6 and R7 task needs R5a and therefore all of R4)

Page-task rules: a page imports pictures only from `@renderer/skins/parts` and `@renderer/ui`; layout regions carry `data-slot="<page>-<region>"` and the placement per tier is written in the page's own `P/css/page-<name>.css` (`html[data-skin='pixel'][data-tier='full'] [data-slot=...]`), keyed on the tier attributes of R1e, so TSX stays skin neutral; figure-heavy elements get `className="pq-figs"`, never wrapper spans; numbers through the R1i formats and the `levelProgress` family; every id of the screen spec's section 5 is kept or added exactly as written; locale keys come from the copy tasks (a page task may **add** keys to its own namespace files but never change or delete a seeded key; a missing key is added with both languages and listed in the final message); `useDerived` and `usePrefs` stay the data path; pages never import `@renderer/skins/pixel/**`. Every page task ends with G1, G2, G3 for its namespaces, axe in en and zh-CN through the existing `expectNoAxeViolations`, and G4 at: 1280 x 800 en, 1280 x 800 zh-CN, 960 x 640 en, 1280 x 800 `--grain 2`, plus every special state the card names, always with `--now 2026-10-05T14:20:00Z --tz 0`; compare with the sample PNG where one exists and with the numbers of the spec; list the shots in the final message; screenshots are CP3 material only when the task says so.

**R6a - Home** | needs: R5a, R4a, R4b, R4c, R4d, R4g, R3h, R2a, R2b
Owns: `F/home/{index.tsx,Camp.tsx,PlanWindow.tsx,Overworld.tsx,Lower.tsx,continueNode.ts,useUnits.ts,home.test.tsx}`, deletes `Sections.tsx` and `TodayPlan.tsx`, `P/css/page-home.css`, `L/home.json` (additive keys only).
Reads: `scr/home` (all); `map/pages-a` 2; `SAMPLE/home.png`.
Do: the first-run strip (`first-run`, `first-start`: a 900 s countdown on the leaf, then `navigate('home', { replace: true })`), the three upper windows as `Panel`s: Camp (`HomeScene` fed by `homeSceneView`, `home-chain` on the window, `at-risk-hint` with `home:atRisk` and `RULES.practiceDaySec`), Today's plan (`today-plan`, heading `home:plan.heading`, rows `QuestRow variant="compact"` from `useDerived('todayPlan', todayPlanView, { live: true })`, `plan-add` emits `planEditor`, `plan-totals`, `plan-empty`, `plan-all-done`, `DayRing` with `home-ring` and `home:ring.*`), Overworld (`RankTrack` with the controlled table toggle `overworld-table-toggle`, `overworld-status`, `overworld-pace` composed with `stats:road.nextRank` and `etaText`, the three horizon bars `horizon-level`, `horizon-rank`, `horizon-master`), then Continue (`continue-path`, `continue-start`, unchanged `continueTarget`), Your masteries (cards `mastery-card-<id>` as buttons with `MasteryPortrait size="hud"`, `Lv`, the 10-block bar, hours with `formatHoursFixed`, the ETA branches of today's code) and Next up (`AchievementItem size="mini"` plus the bar named `home:achievements.barLabel`); empty profile with `firstRunDone` (`home-empty-new` emits `newMastery`, `home-masteries` absent) and without the mark (redirect to `#/onboarding`, unchanged); the sr-only `h2`.
Accept: HOM-01..04 kept (edits: `getByRole('progressbar')` queries scope to their row; `getByText('今日计划')` finds exactly the window heading; `rest-pip` x 3 for `HomePage` alone); HOM-05 first-run strip and hash cleanup; HOM-06 overworld table toggle shows 12 rows; HOM-07 empty profile; HOM-08 pace sentence for ETA known, unknown and Master (no sentence); en and zh axe clean; `tests/integration` and `screens.axe` pass. G4 extras: first run (`?first=<leaf>`), empty profile, table open (`--click`).

**R6b - Masteries** | needs: R5a, R4a, R4g, R2b, R4l
Owns: `F/masteries/{index.tsx,MasteryCard.tsx,masteries.test.tsx}`, `P/css/page-masteries.css`.
Reads: `scr/masteries` (all).
Do: `Masteries` window (`h2` in the title bar, toolbar with `masteries-summary` and the primary `mastery-new`), the card grid and the `Archived` window (exactly one heading named `Archived` while something is archived); card = `article[aria-label]` `mastery-card-<id>` with `MasteryPortrait size="hud"`, `BranchMark chip`, the title link `mastery-open-<id>`, `Lv`, rank and region (`cardQuest`), the 10-block bar and `273.0 h of 10,000 h`, `227 h to Journeyman`, `Archive` and `Delete` buttons; archive moves the card, focus follows its toggle, `useAnnounce` speaks `announce.archived|unarchived`; delete keeps the typed-title `ConfirmDialog` (`confirm-*`) with the undo toast; empty state `masteries-empty` with `icon`.
Accept: MST-09 kept; MST-09b archive announcement and focus; MST-09c summary text; delete flow and undo unchanged; axe in both dialogs states.

**R6c - Mastery: character sheet, skills, workspace layout** | needs: R5a, R4a, R4e, R2b, R4l
Owns: `F/mastery/{index.tsx,Workspace.tsx,CharacterSheet.tsx,SkillsWindow.tsx,format.ts,mastery.sheet.test.tsx}`, deletes `MasteryHeader.tsx`, `P/css/page-mastery.css`, `L/mastery.json` (additive keys; **R6d and R6e must not edit it**, they list missing keys under requests).
Reads: `scr/mastery` 0, 1.1 (sheet, skills), 2, 3, 4, 5.
Do: `Workspace` keeps the state, `created`/`addChild`/`reorder`, Cmd or Ctrl plus N and the not-found state, and lays out the four windows (row 1 sheet and skills, row 2 goal tree and edit window) with `data-slot` regions; the other components keep their props. `CharacterSheet`: `MasteryPortrait size="sheet"` with pre-translated slot labels, name `h2` `mastery-title`, `mastery-rank`, `Lv` in PQ Display, `mastery-hours` as one element `273.0 h of 10,000 h`, the rolled and credited sentences, three `ProgressBar variant="blocks"` (`sheet-bar-level|rank|master`, rank bar hidden at Master), outfit lines, time equivalent, why; archived sentence. `SkillsWindow`: `skillsView`, rows are buttons `skill-row-<id>` (roving, Enter selects the node, switches to Outline and focuses its row) with `BranchMark size="row"`, `Lv`, hours (`formatHoursFloor`), a `blocks` bar, percent, to-go; titles in `<b>` (never a `span`: MST-03); `skills-total`, `skills-unsorted`, empty state.
Accept: MST-07a (`mastery-title` "AI", `mastery-hours` substring `0 h of 10,000 h`) and the not-found link stay green; MSH-01 sheet numbers for the demo AI (`Lv 16`, `273.0 h of 10,000 h`, `234.5 h count for Steam`, bars 51.6 %, 9.2 %, 2.7 %, `= 11.4 days of nonstop practice`); MSH-02 skills for the demo (38 total, Drills Lv 2); MSH-03 skill row keyboard and selection; MSH-04 archived and new-mastery states; MSH-05 `Workspace` still passes MST-01 and MST-03 (`mastery.outline.test.tsx`, owned by R6d, must pass unedited against this layout).

**R6d - Mastery: goal tree window (Outline, Graph, Mosaic)** | needs: R5a, R4e, R3f, R2b, R4l
Owns: `F/mastery/{Outline.tsx,GraphTab.tsx,MosaicTab.tsx,mastery.outline.test.tsx,mastery.views.test.tsx,mastery.tree.test.tsx}`, `P/css/page-mastery-tree.css`.
Reads: `scr/mastery` 1.1 (goal tree), 2, 4, 5, 6 (fog and graph keys).
Do: the three tabs through the unchanged `Tabs` DOM (CSS puts the tablist in the window's title band; labels `Outline`, `Graph`, `Mosaic`, zh `大纲`, `导图`, `小时方格`); `Outline` rows add `Lv`, hours `273.0 / 10,000 h`, the mini meter and chips (`Cleared`, `Archived`, `Over-allocated` with `node-over-<id>`), the keyboard map unchanged; `GraphTab` passes `useSkin().def.graph` metrics to `TreeGraph`, adds the zoom buttons (`graph-zoom-in`, `graph-zoom-out`, `graph-reset`) and the label `Zoom 2x`; `MosaicTab` uses `mosaicView(state, id, { rolled: true })`, `HourMosaic`, the legend and `fog-caption` (`Explored 273 of 10,000 tiles`), `mosaic-empty`.
Accept: MST-01 and MST-03 kept; MST-07b tabs (en and zh), `tree` named `Goal graph`, `treeitem /^Computer Science/`, table `Goals with practice and target`; MST-08 `img` `/Hour mosaic, 5 hours/`, table `Hours by top-level goal`, `Prior experience: 2 h` as one text node; MTR-01 Outline row text carries `Lv` and hours; MTR-02 Graph `+`/`-`/`0`; MTR-03 fog caption and empty state.

**R6e - Mastery: edit window** | needs: R5a, R4e, R4g, R2f, R2h, R4l
Owns: `F/mastery/{NodePanel.tsx,PanelAllocation.tsx,PanelPlan.tsx,MovePicker.tsx,TitleInput.tsx,DeleteNodeDialog.tsx,mastery.panel.test.tsx}`, `P/css/page-mastery-edit.css`.
Reads: `scr/mastery` 1.1 (edit window), 2, 5 (hazards 2, 6), 6.
Do: one `Panel` (`h3` `Edit goal`) with dotted rules between sections: title and target in two columns (`DurationField`, `node-target`, `node-target-fixed` on the root), note or why, colour radiogroup of nine swatches whose shapes come from `BranchMark` (`node-color-<i>`, `role="radio"`, `aria-checked`; keep `border-line-strong` within 200 characters after `node-color-`), `node-done` switch, allocation (`HatchedBar` with `allocationBlocks`, caption `1 block = 25 h`, `alloc-summary`, `alloc-over` as a `Chip`, `alloc-fill`, `alloc-distribute`, the `flag-<id>` list), the node's plan rows (`node-plan`, `node-plan-<id>`, `schedule-this`), actions (`node-start-timer`, `manual-entry-open`, `benchmark-add`), move (native select `node-move`, `node-move-go`), `node-archive`, `node-delete`; `DeleteNodeDialog` as a `md` pixel dialog (two native radios drawn as pixel radios, typed title, `delete-*` ids).
Accept: MST-02..06 kept (the hazard strings of `map/pages-a` 4.6 unchanged); A11Y-04 greps (`NodePanel.tsx` swatch regex, `DeleteNodeDialog.tsx` no bare `border-line`); MED-01 the allocation caption and block counts for the AI root (24 solid, 16 open); MED-02 shape per swatch with `title` `Colour 2, square`.

**R6f - Achievements** | needs: R5a, R3e, R4d, R2b, R2j
Owns: `F/achievements/{index.tsx,model.ts,achievements.test.tsx}`, deletes `Medal.tsx`, `P/css/page-achievements.css`.
Reads: `scr/achievements` 2, 5 (test migration), 6, 8; `map/pages-b` 2.
Do: `AchievementsBody({ model })` (renderable with only an i18n provider) builds the `AchievementItemView`s (localised names, descriptions, dates through `formatDateNumeric`), the four sets (`achievementSets` of R2b), `recentItems`, the next-item data, keeps the active set, selection and view in local state (opening tab `hours`, default selection the most recent earned item of the set), and renders the `AchievementWall` facade with `detailFooter` (the honest link); `buildAchievementsModel` stays free of React.
Accept (the deliberate rewrite): ACH-UI-01 replaces the fold test: each set renders `ceil(size / 12)` pages, hours page 1 has 12 `achievement-*`, flame has 65 over 6 pages; ACH-UI-02 and 04 select `achievement-<KEY>` (or the List toggle) and read the badges in `inv-detail`; ACH-UI-03 keeps `getByRole('heading')` inside the `???` slot; ACH-UI-05 selects the `days` tab before `getByText('Discovery')`; ACH-UI-06 selects `flame` before `getByText('连续练习')`; ACH-UI-07 the page renders with the fallback wall (no provider) and with `<SkinProvider skin="pixel">`; `page-achievements`, `earned-date`, `edited`, `in-game-only`, `sync-*` and the zh no-raw-key check stay; `screens.axe` and INT-02 pass. G4 against `SAMPLE/achievements.png`, plus tabs `flame` and `days` and List mode (`--click`).

**R6g - Stats** | needs: R5a, R3g, R4c, R3h, R2b, R4l
Owns: `F/stats/{index.tsx,Road.tsx,Tiles.tsx,WhatIfs.tsx,TableToggle.tsx,stats.test.tsx}`, `P/css/page-stats.css`; `Heatmap.tsx` and `Bars.tsx` are deleted (the fallback parts hold their code) after any import is redirected.
Reads: `scr/stats` (all); `map/pages-b` 3.
Do: header window with the scope select (native, `stats-scope`, only with two or more unarchived masteries), six number windows (`total-today|week|month|all`, `avg-7`, `avg-30` on the window root, `dl` `dt` `dd`), the Road window (hours sentence with `formatHoursFixed` and `formatPercentSpaced`, `ProgressBar blocks`, `stats-here`, `RankTrack compact` with its table toggle in the title bar, the travel log with the unchanged `etaText` logic and ids `eta-next`, `eta-master`, `eta-master-hidden`, `projection`, `projection-hidden`, `stats-equiv` through `timeEquivalent`, the five what-if cards `what-ifs` with travel icons), the Garden window (`HeatmapPainter` fed by `gardenLayout`, the unchanged `TableToggle` for `heatmap-table`), the Bars window, the Breakdown window (`BranchMark`, `Lv`, bars); honest rules unchanged (7 practised days, 50-year cap, no `behind`/`overdue`).
Accept: STA-UI-01..03 kept (371 `heat-cell`, 28 `bar`, `what-ifs` has 5 `li`, tables inside a labelled `role="region"`); STA-UI-04 equivalents `273.0 h is 11.4 days nonstop`; STA-UI-05 projection hidden, ready, Master far, Master reached; STA-UI-06 garden readout on hover; axe; G3 `stats`.

**R6h - Plan** | needs: R5a, R3h, R4g, R2f, R2h, R4m
Owns: `F/plan/{index.tsx,BlockRow.tsx,Board.tsx,editor.tsx,model.ts,plan.test.tsx}`, `P/css/page-plan.css`.
Reads: `scr/plan` (all); `map/pages-b` 4.
Do: header window (`plan-add`), `Quest board` window (`plan-board`, `plan-week-summary`, `plan-prev|today|next` in a `nav`, seven pins `plan-pin-<day>` in a `role="toolbar"` with roving keys; a pin scrolls its day window to the top and focuses its `h4`), the two groups in the old DOM order (`plan-group-plan-ahead` first, `plan-group-plan-earlier` after), 22 day windows with `plan-day-<day>`, `plan-day-totals-<day>`, `plan-add-<day>`, rows through `QuestRow variant="page"` (`BlockRow.tsx` shrinks to the dispatch adapter), the series-delete dialog and the editor as pixel dialogs (ids unchanged, repeat chips as pressed toggles), read-only line; focus moves after Delete and Move to today as in the spec.
Accept: PLN-UI-01..08 kept; PLN-UI-09 week pins (toolbar keys, click scrolls and focuses the day heading, counts per pin); PLN-UI-10 focus after delete and move; no new id starts with `plan-block-` or `plan-overlap-`; axe; G3 `plan`.

**R6i - Benchmarks** | needs: R5a, R4g, R2h, R2f, R4m
Owns: `F/benchmarks/{index.tsx,BenchmarkRow.tsx,editor.tsx,benchmarks.test.tsx}`, `P/css/page-benchmarks.css`.
Reads: `scr/benchmarks` (all).
Do: header window (`benchmark-add`), a two-column grid of signpost windows (`li[data-testid=benchmark-row-<id>]` with `data-status` inside `ul` `benchmark-list`; the sprite `Icon benchmark.<state>` beside a `Chip` whose text is exactly `Reached`, `Upcoming` or `Past target date`), meter, hours line, dates and pace, the Steam chip plus the reason sentence (`benchmark-steam`, `data-counts`), the rung line, `Edit` and `Delete` with the undo toast, empty window (`benchmarks-empty`), read-only: add, edit and delete disabled and `benchmarks:readonly` shown (D15); the editor dialog (`benchmark-node`, `benchmark-label`, `benchmark-threshold`, quick-pick chips as pressed toggles, `benchmark-date`).
Accept: BEN-UI-01..03 kept (zone test `Reached on`, `role="alert"` on an invalid threshold, no `overdue` text); BEN-UI-04 read-only; BEN-UI-05 status chip texts and sprites per status; axe; G3 `benchmarks`.

### Wave R7 (pages B; 8 tasks) - ends with checkpoint CP3

The page-task rules of wave R6 apply.

**R7a - Log** | needs: R5a, R4g, R2f, R2g, R4m
Owns: `F/log/{index.tsx,DayWindow.tsx,Row.tsx,ManualDialog.tsx,BaselineDialog.tsx,EntryFields.tsx,log.test.tsx}`, `P/css/page-log.css`.
Reads: `scr/log` (all); `map/pages-b` 6.
Do: header window (`manual-entry-open`, `baseline-open`), one window per day (`log-day-<date>`, `h3` date, day total in `.pq-figs`) with `content-visibility: auto` and `contain-intrinsic-size`, rows with a source icon, time, path and note, duration, the reason sentence, the badge as a real link chip (`log-badge-<id>`, `href="#/honest"`, `data-badge`), icon buttons `log-edit-<id>`, `log-delete-<id>` with `aria-label`s that carry the path; paging line `log-paging` and `log-more` (focus stays, count announced politely); empty window `log-empty`; read-only disables the buttons and shows `log:readonly`; both dialogs as `md` pixel dialogs, behaviour of `host.tsx`, `reason.ts` and `wall.ts` untouched.
Accept: LOG-01..05 kept (the LOG-04 a sentence was edited by R4m); LOG-06 paging text and announcement; LOG-07 the decorative trail is `aria-hidden`; badge `aria-label` has no `..`; `hours100.spec` ids stay; axe; G3 `log`.

**R7b - Settings** | needs: R5a, R4g, R2f, R2g, R4m, R0a
Owns: `F/settings/{index.tsx,General.tsx,Skins.tsx,Nav.tsx,Practice.tsx,Data.tsx,ImportBox.tsx,Steam.tsx,model.ts,settings.test.tsx}`, `P/css/page-settings.css`.
Reads: `scr/settings` (all); SK 2.2 row 9; `map/pages-b` 7.
Do: all five sections stay on the page in the old order with the section navigator (buttons, `IntersectionObserver` guarded, scroll and focus the `h3`); General gets the native `settings-skin` select (options from `availableSkins()`), the four skin cards from `SKINS` and `SKIN_PREVIEW` (`settings-skin-<id>`, `data-state`; unavailable cards inert: `aria-disabled`, not focusable), the `settings-readable` switch, the theme select disabled with the `themeLocked` hint whenever `!themeSelectable(skin)`, the scale select (its `system:setZoom { factor: zoomFor(skin, factor) }` line already landed in R0a; this task sends it again when the skin changes) with the two hints and, when `needsReadableHint(fidelity)` (R1e), a third hint with the Readable text switch next to it (key `settings.general.scaleSmall`, added in both languages: "Pixel text is drawn smaller than your system asks. Readable text sizes it smoothly." / 像素字比系统要求的小。“易读文字”可以平滑调整大小。); the select value and the options use `resolveSkin(prefs.skin)` and `availableSkins()`; every other control keeps its id and behaviour; destructive flows keep the typed-word dialog.
Accept: SET-01..07 kept with exactly one edit of their own: SET-01 b asserts the disabled theme select and the hint under pixel (the enabled case is the pure `themeSelectable(skin, built)` of `@shared/skins`, unit-tested in `skins.test.ts`, because `classic` is not built yet); SET-01 c was edited by R0a and must still pass; a pure test covers the Readable text hint; SKN-04 the select changes `prefs.skin` and the app writes `data-skin`; SET-08 readable switch toggles `html[data-readable]`; SET-09 unavailable cards are inert; en and zh; axe; G3 `settings`.

**R7c - Honest page** | needs: R4g, R4n, R2f
Owns: `F/honest/**`, `P/css/page-honest.css`.
Reads: `scr/honest` (all); `map/pages-b` 8.
Do: reading column of section windows (`Panel`, measure 256 art px, paragraphs in the reading sans), the new `level` section (rank marks from `RANKS.slice(1)` through `Intl.ListFormat`), the sticky "At a glance" window (legend with the same chips as the Log badges, six jump buttons `honest-nav-*` that scroll and focus the section heading), credit list with icons (`honest-credit-<id>`, text exactly the `creditLines` sentences), one-time `meta.mark seen:honest` unchanged; `HonestBody({ rules })` stays pure and renderable with only an i18n provider.
Accept: HON-01..04 kept (the mark is dispatched once, not in a read-only save; credit sentences from `RULES`; in-game section texts; zh citations; axe); HON-05 new section and the jump buttons; DOM order header, glance, sections.

**R7d - About page** | needs: R4g, R4n, R1a
Owns: `F/about/{index.tsx,about.test.tsx}` (`credits.ts` was R1a's), `P/css/page-about.css`.
Reads: `scr/about` (all).
Do: title window with a small static camp picture (`about-camp`, 96 x 48 art px, composed from the facades: `MasteryPortrait size="hero"` in the cloth outfit, `Icon item.tent`, `StreakEmblem size="scene"` with one log; `aria-hidden`), tagline, `about-version`, `about-logs`, the honest link; Credits window: intro, the CC BY line (`about-art-credit`), one flat `ul[data-testid="about-credits"]` whose children equal `CREDITS` (role chip, name, licence, optional `note` on a second line); no URL is rendered.
Accept: ABT-01..02 kept (children count equals `CREDITS.length`, zh heading `致谢`, names Inter, Noto Sans SC, JetBrains Mono, Lucide present, every url `https://`); ABT-04 the `note` of Fusion Pixel Font is shown; axe.

**R7e - Onboarding (wizard and camp setup)** | needs: R5a, R4a, R4f, R4g, R3h, R4n
Owns: `F/onboarding/{Wizard.tsx,WizardOptions.tsx,Planting.tsx,TreePreview.tsx,templates.ts,host.tsx,index.tsx,onboarding.test.tsx}`, `P/css/page-onboarding.css`.
Reads: `scr/onboarding` (all); `map/pages-a` 5.
Do: windows A (sentence, hint, hero preview `MasteryPortrait size="hud"` with the cloth outfit or the outfit of the prior-experience rank, name, `Lv`, `startLevel`), B (six template buttons with class icons, `aria-pressed`, tree preview with every figure one text node) and D (More options: nine swatches with shapes, prior hours with the `onboarding-start-level` line, why, pace buttons in route mode), the primary `onboarding-plant`; the planting phase draws `CelebrationArt kind="planted"` with `progress = step / 18` (`PLANTING_MS` at most 2000, 18 steps, `Skip` gets focus when the phase starts); Reduce Motion follows the CelebrationHost rule (D26); dialog mode is one column in a `lg` dialog without pace and planting; focus the name field on mount in route mode; the state machine, `submit`, `parsePrior`, `firstLeafOf` and IME handling are unchanged; split the file so every file stays at most 400 lines.
Accept: ONB-01..07 kept (ONB-05's sentence was edited by R4n; ONB-07 requires exactly one element whose own text is `我想成为` and one `大师`, so the hero preview shows the rank name `初出茅庐` and never `大师`); ONB-08 the hero preview follows name and prior hours (200 h gives `Lv 14`, `Apprentice`); ONB-09 planting: 18 steps, `onDone` at 1,850 ms of fake time, Skip, Reduce Motion skip; INT-01 first run stays at 4 clicks; `first-run.spec` budget (6 clicks, 90 s) holds; axe with options open; G3 `onboarding`; G4 first run, planting at step 9 and 18 (`--click`, `--wait`).

**R7f - Results** | needs: R5a, R4a, R4g, R4f, R2c, R2h, R4n
Owns: `F/results/{index.tsx,LevelWindow.tsx,ZoomWindow.tsx,results.test.tsx}`, `R/audio/{sfx.ts,aud.test.ts}`, `P/css/page-results.css`.
Reads: `scr/results` (all); `map/pages-a` 7.
Do: seven windows (header with `results-line` and the decorative `+45 min` stamp, Level window with `MasteryPortrait size="token"`, `Lv`, the pips bar (`results-level-bar`, `pipLayout(level, 40)`), the caption `1,022 of 1,980 XP`, level-up banner row and `data-levelup`; `results-zoom` with the three rows and delta chips from `resultsZoom` and `deltaPoints`; path rows with one `progressbar` each; Today with `DayRing`; Chain with `StreakEmblem`, `RestTokens` and `results-rank`; plan line; moments; Back button); the `h2` takes focus on mount; the XP fill animates through CSS only (`steps(N)` from `--from`, 90 ms per pip, at most 1.5 s; the inline width is the final percent) and the new cue `tick` plays at most 12 times through `playCue`; `sfx.ts` gets the `tick` recipe and `aud.test.ts` the name.
Accept: RES-01..04 kept (progressbar queries scoped); RES-05 level window numbers for the demo session and the level-up banner; RES-06 zoom rows (`+2.3`, `+0.3`, `+0.01`, tiny case); RES-07 Reduce Motion shows the final state with no timers; AUD-04 lists `tick`; axe; G3 `results`; G4 after a scripted session (`--click '[data-testid=continue-start]' --wait 6000 --click '[data-testid=timer-stop]'` with `results=always`).

**R7g - Celebrations** | needs: R5a, R4f, R4g, R2c, R2g, R4n
Owns: `F/celebrations/{CelebrationHost.tsx,BeatViews.tsx,beatText.ts,session.ts,audio.ts,testkit.ts,celebrations.test.tsx}`, `P/css/page-celebrations.css`.
Reads: `scr/celebrations` (all); `map/pages-a` 8.
Do: the light region positions from `--frame-top` and `--frame-right` (a class, not `top-16`), toasts, banners and the digest as pixel windows, the ceremony as the existing `Dialog` (`rank-up-dialog` for every heavy beat, attributes on the inner div) with the `CelebrationArt` stage and `label`s as today's `Visual` chooses them, confetti through `useSkin().def.feel.Confetti ?? Confetti`, `levelUpsOf(summary)` passed to `planCelebration`, `decideResults` and `hasBeat` treat level beats as beats, the `beatText` keys for `levelUp` and `rankUp.alsoLevel`, the hidden-region rule below the Full tier (CSS), pause on hover or focus for light beats, an `ErrorBoundary` with a null fallback around host and ceremony; Reduce Motion keeps the CelebrationHost rule; planner and `session.ts` logic otherwise unchanged.
Accept: CEL-01..06 and CEL-09 kept; CEL-04 matrix (Reduce Motion: `data-presentation="card"`, `150ms`, no `canvas`; Quiet: `text`, no `img`); CEL-05 a level-up alone opens Results in `events` mode; CEL-07 `You reached level 17.` banner text and the `alsoLevel` line in a rank-up; CEL-08 the pixel skin uses `PixelConfetti`, the fallback uses `Confetti`; axe with a toast and a ceremony; G3 `celebrations`; G4 a rank-up ceremony and a banner (`--click`).

**R7h - States: error boundary, loading, bridge missing** | needs: R5a, R4g, R4f, R2h
Owns: `R/ui/ErrorBoundary.tsx`, `R/app/router.tsx` (`PageLoading` only), `R/App.tsx` (the app-level fallback only), `R/main.tsx` (`core-loading` and `BridgeMissing` only), `R/ui/states.pixel.test.tsx`, `P/css/states.css`.
Reads: `scr/error-boundary` (all); `scr/empty-states` 2, 4; `map/shell-ui` 2, 8.12.
Do: the route boundary is one window (`error-boundary`, `role="alert"`, the tent with a rolled-out bedroll through `Icon empty.tent`, the title bar `!` mark, the existing `h2` text, `Your time is safe. Try again, or head back home.`, `Try again` with `data-autofocus` and id `error-retry`, the `Back to Home` link `error-home` that also resets; no bare `border-line` in the file, A11Y-04; a development build adds the `error-details` disclosure); the app-level boundary gets a `fallback` from `App.tsx` built only from the default skin's static classes and the statically imported tent sprite, with an sr-only `h1` inside a `main`; `PageLoading` stays a `p[role=status][data-testid=page-loading]` with the text `Loading`, now a small window with the hourglass; `core-loading` stays an empty `aria-busy` div and gets the static hourglass by a data-URI background in CSS; `BridgeMissing` keeps its English text and inline styles as a fallback and adds the same window classes. The `EmptyState` icons were added by R2h; this task checks that every empty state of `scr/empty-states` 2 has its icon and words.
Accept: UI-ERR kept (title, `Try again`, recovery), SHL-01 recovery on a route change, SHL-06 `page-loading` contains `Loading`; STA-01 the app-level fallback renders without any skin part (provider-less); axe on both boundaries; the `error-boundary` window exposes both actions in tab order; G4 route boundary (a planted failing route in a test page via `shot-kit`).

### Wave R8 (integration, tests, tools and docs only; 4 tasks)

R8 tasks edit only their own paths (tests, scripts, docs, locale files for R8a); a defect in a source file is written to `docs/design/pixel-quest/findings/<id>.md` (file, line, what, how to reproduce, suggested fix) for R9.

**R8a - Copy, i18n and zh review** | needs: all R6 and R7 tasks
Owns: `L/**`, `tests/i18n/**`, `tests/scripts/export-copy.test.ts`, `tests/copy-lint.test.ts`, `docs/dev/copy-deck.md`, `docs/release/zh-CN-review.csv`, `scripts/export-copy.mjs`, `docs/design/pixel-quest/findings/R8a.md`.
Do: run `check:i18n`, the full copy lint with the final registry, and the raw-key sweep (INT-02 in both languages); check that no pixel-visible string says bonsai or 盆景 except the classic-only keys (`celebrations.grand.bonsai`, `home.chain.flame` stays); run `docs/design/pixel-quest/tools/collect-chars.mjs` and `check-zh-coverage.py` against the final strings: every ideograph and punctuation mark must be in the Fusion subset (else regenerate it with `subset-fonts.py` and replace the woff2); complete `copy-deck.md` with every new vocabulary item the page tasks listed (Level, XP, Region, Outfit, Camp, Overworld, Skills, Items, Quest board, Signpost; the "rank and level" prior-experience row); `npm run export:copy` regenerates the CSV; list all new and changed zh strings in `docs/release/zh-CN-review.csv` ordering for the native review.
Accept: `check:i18n`, `copy-lint`, `export-copy` tests green; zh coverage 100 % of used characters; findings file lists every banned-word hit, every raw key, every string wider than its window in zh at 960 x 640 (from screenshots, Read).

**R8b - Accessibility and skin contract suites** | needs: all R6 and R7 tasks
Owns: `tests/a11y/**`, `tests/skins/**`, `docs/dev/A11Y.md`, `docs/design/pixel-quest/findings/R8b.md`.
Do: `screens.axe.test.ts` over all 13 routes x en and zh-CN inside `<SkinProvider skin="pixel">` plus the 6 old routes in the fallback; `run-axe.mjs --skins pixel --routes <13> --langs en,zh-CN --themes dark` with colour contrast ON in real Chromium (the `incomplete` results over canvases are listed with their palette arithmetic); keyboard walkthrough tests for the menu, the HUD popover, the bar, the wall grid and map, the skills list, Plan pins and the dialogs; the contract suites SKN-10 (shell contract for every `availableSkins()` entry), SKN-11 (every part contract and the import boundaries), SKN-12 (token gates), SKN-13 (`palette.ts` equals the `--pq-*` tokens; `frames.css` freshness; icons freshness), SKN-15 (pixel units); A11Y-05 tier ramps (`light` on Navy at least 4.18) and the contrast pairs of DS 4.3 from `tokens.css`; fix the orphan `switch.boundary.test.tsx` (`.ts`, `createElement`); SKN-16 second half: `--target` is the `min-width` and `min-height` of the interactive selectors in `controls.css`, `bar.css`, `hud.css`, `wall.css`, `overlays.css` and `chips.css` (grep list in the test), and a **real-Chromium target sweep** at `deviceScaleFactor` 1, 1.25 and 1.5 with the engine's `m` and the presets 80 and 100 %: every `a`, `button`, `input`, `select` and `[role=tab|switch|gridcell|radio|menuitem]` that is not an inline link inside a sentence measures at least 24 x 24 CSS px or has no other target within 24 CSS px (the WCAG 2.5.8 spacing exception), with axe `target-size` on; FNT-01 and SKN-12b run as part of the suites; manual keyboard and focus-ring checklist in `A11Y.md` with results at `--grain 1` and `2`.
Accept: all suites green; findings file lists every axe violation or incomplete with route, language, selector.

**R8c - Performance, capture tools** | needs: all R6 and R7 tasks
Owns: `scripts/{measure-idle.mjs,shot-flow.mjs}`, `src/**/*.perf.test.ts` (new files only), `docs/dev/PERF.md`, `tests/scripts/{measure-idle,shot-flow}.test.ts`, `docs/design/pixel-quest/findings/R8c.md`.
Do: `measure-idle.mjs` (isolated build, demo user data dir, `ps` over 30 s, CPU and RSS of the four processes) at Home with the flame running, Mastery on the Graph tab, Results and with the window hidden (`document.hidden`); `shot-flow.mjs` runs a JSON step list (route, click, fill, press, wait, shot) and is what R10 uses; perf tests (`*.perf.test.ts`, 5x slack): `drawCamp`, `paintFog` for 10,000 cells, `hudView` over the 20k-session fixture below 100 ms, `achievementEntries` unchanged; record the numbers in `PERF.md` next to today's (0.57 % idle CPU, about 455 MB) with the budgets (under 3 %, under 600 MB); confirm no `requestAnimationFrame` loop runs at idle and that `html[data-hidden]` pauses `.pq-anim`.
Accept: `npm run test:perf` green; PERF.md has pixel numbers measured on the recorded hardware; findings file for anything above budget.

**R8d - End-to-end and selftest** | needs: all R6 and R7 tasks
Owns: `e2e/**`, `tests/seed/**`, `scripts/seed-save.mjs`, `src/main/selftest.ts`, `docs/design/pixel-quest/findings/R8d.md`.
Do: walk the ten specs against the new DOM and fix the specs, never the ids: `first-run` (4 clicks, limit 6 and 90 s), `locale` (the native select is visible; `nav-settings` text), `timer-results` (the fixed bar keeps `timer-stop` visible), `plan`, `hours100`, `recovery`, `typing` (Outline row and `node-title` inside the new windows: Playwright actionability, canvases never cover buttons), `data`, `boot`, `smoke`; add `skin.spec.ts` (Settings skin select and card states, theme select disabled, readable switch sets `html[data-readable]`, the choice survives a relaunch) and `hud.spec.ts` (HUD portrait opens the mastery page, digits navigate, Space starts the timer, the bar Start works at 960 x 640); extend the selftest scenarios if prefs defaults appear in them; run `npm run test:e2e` fully.
Accept: all e2e specs green; findings file for flakiness and for any selector that needed a new id.

### Wave R9 (single task: fix and polish)

**R9 - Findings, art rework, repo-wide verification** | needs: R8a..R8d and the owner's CP1 to CP3 notes
Owns: every path named by a finding in `docs/design/pixel-quest/findings/*.md` and by the checkpoint notes (art files under `P/sprites/**`, parts, pages, CSS, tests); if the list is longer than about 25 items the orchestrator splits this task by area (R9a shell and HUD, R9b pages A, R9c pages B, R9d art) and each split owns only its files.
Do: work the findings in severity order (axe violations, broken ids or tests, banned words, overflow in zh, idle CPU over budget, crispness, then polish); rework the hero and any art the owner rejected; run the repo-wide ladder after each batch.
Accept: `npm run verify`, `npm run test:coverage`, `npm run test:tz`, `npm run test:perf`, `npm run test:e2e`, `npm run check:i18n`, `npm run check:bundle`, `node tests/a11y/run-axe.mjs` (pixel, 13 routes, both languages, dark) all green; a closing section in `docs/design/pixel-quest/findings/R9.md` lists what was not fixed and why.

### Wave R10 (single task: review pack and release documents) - ends with checkpoint CP4

**R10 - Review screenshots, release docs, packaging check** | needs: R9
Owns: `docs/release/{review/**,REVIEW.md,screenshots.md,CHECKLIST.md,store-page.en.md,store-page.zh-CN.md}`, `scripts/review-pack.mjs`, `README.md`, `docs/dev/{PACKAGING,CI,DEPENDENCIES}.md`, `docs/planning/PLAN.en.md` (8.1 screens, 8.3 art, audio and fonts, nothing else), `electron-builder.yml`, `scripts/pack-verify.mjs`.
Do: `review-pack.mjs` retakes `docs/release/review` through `shot-flow.mjs`: the 13 screens x en and zh-CN at 1280 x 800 with the pinned `now` and `tz` (screens 03 to 07 by scripted steps: Outline, Graph, Mosaic, timer running, Results with `results=always`), and four extra pairs at 960 x 640 (home, mastery, achievements, plan); update the table and the "Try this" script of `REVIEW.md` (new look at, new skin picker step, readable text step); retake the 16 store screenshots at 1920 x 1080 (`screenshots.md`, state the grain used); store drafts: credit line "Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0, redrawn as pixel art" (the list equals `AUTHORS.json`), no bonsai claim, "no third-party art" sentence replaced; ship the licence texts: `electron-builder.yml` `extraResources` copies `P/assets/fonts/OFL-*.txt`, `Fusion` licences and `P/assets/game-icons/LICENSE.txt` into `resources/licenses/`, and `pack-verify.mjs` asserts they exist; `PLAN.en.md` 8.3 updated (fonts, pixel art, icons credit); `README.md` lists the new generators (`gen-pixel-icons.mjs`, `gen-pixel-frames.mjs`), capture tools and the skin contract pointer; CHECKLIST gets the human items (native zh review of the new strings, Windows 125 % and 150 % crispness run, IME composition with Fusion in inputs, 1440p and 4K stage look, the achievement text freeze (D14), Steam capsule art still in the old style and optional to refresh).
Accept: `npm run pack:mac` (arm64 dir) then `npm run pack:verify -- mac-arm64` passes and lists the licence files; `node scripts/review-pack.mjs` writes 26 + 8 PNGs; every table row links to an existing file; `npm run clean` afterwards; **CP4**: the owner looks at `docs/release/review/` and decides about the skin phase.


## 6. Tests and copy: what stays, what changes, who changes it

### 6.1 The binding ids of PLAN 10 and where each is kept

Every id below keeps its element and page (the screen specs list them again in their section 5). No task may rename one; adding ids is free except under the reserved prefixes `plan-block-`, `plan-overlap-`, `achievement-` and `sync-` (counted by regexp in tests).

| Id (PLAN 10) | Kept by |
|---|---|
| `nav-<route>` (8 links, order, `aria-current`) | R4h (links), R5a (frame) |
| `timer-start`, `timer-pause`, `timer-stop`, `timer-elapsed` | R4j |
| `mastery-card-<id>` | R6a (button on Home), R6b (article on Masteries); never both on one route |
| `node-row-<id>`, `node-add` | R6d |
| `manual-entry-open`, `manual-entry-save` | R7a, R6e (the node panel button) |
| `achievement-toast`, `rank-up-dialog` | R7g |
| `results-screen` | R7f |
| `benchmark-add` | R6i, R6e |
| `settings-language` | R7b |
| `onboarding-template-<id>` | R7e |
| `today-plan`, `plan-add` | R6a, R6h |
| `plan-block-<id>`, `plan-start-<id>`, `plan-done-<id>` | R3h (`QuestRow`), used by R6a and R6h |
| `plan-editor-save` | R6h |
| `schedule-this` | R6e |

### 6.2 Pre-existing test files that change

Spec IDs are never renamed. "Edit" means the named assertions only; a task that needs more files a request.

| File | Spec IDs | Change | Task |
|---|---|---|---|
| `src/shared/contract.test.ts` | contract | the exact `DevicePrefs` type lists `skin`, `readableText`; accepted and rejected `prefs.update` samples | R0a |
| `R/data/data.mirror.test.ts` | DAT | typed prefs literal gets the two keys | R0a |
| `src/main/app/window.test.ts` | WIN | zoom `1` for pixel, window background | R0a |
| `tests/a11y/tokens.contrast.test.ts` | A11Y-01 | the palette literals; same assertions, now read through `skinTokens.ts` | R1b |
| `tests/a11y/control-boundary.contrast.test.ts` | A11Y-04 | no edit; the nine files stay free of a bare `border-line` (every UI task obeys), `NodePanel.tsx` keeps `border-line-strong` within 200 characters after `node-color-` | verify R1b, R6e |
| `tests/a11y/switch.boundary.test.tsx` | A11Y orphan | becomes `.ts` with `createElement` so vitest collects it | R8b |
| `R/app/app.test.tsx`, `shortcuts.test.tsx` | SHL-01..06 | only what the `NAV_ITEMS` icon change forces; new SHL-07, SHL-08 (digits, roving) | R4h |
| `R/ui/{primitives,inputs,overlays}.test.tsx` | UI-* | **untouched**; every new behaviour gets a `*.pixel.test.tsx` | R2f, R2g, R2h |
| `R/features/timer/tbar.test.tsx` | TBAR-01..08 | DOM order, the custom-length panel (a test that selects `custom` finds `duration-input` in the opened panel) | R4j |
| `R/features/home/home.test.tsx` | HOM-01..04 | `getByRole('progressbar')` scoped to its row; one `getByText('今日计划')` (the window heading) | R6a |
| `R/features/mastery/mastery.views.test.tsx` | MST-07, MST-08 | MST-08: `/Hour mosaic, 5 hours/` (the word `credited` goes), table `Hours by top-level goal`; the rest in R6d | R4l, R6d |
| `R/features/mastery/mastery.{outline,panel}.test.tsx` | MST-01..06 | none expected | verify R6d, R6e |
| `R/features/achievements/achievements.test.tsx` | ACH-UI-01..06 | rewritten (fold gives way to tabs, pager and `inv-detail`), 6.4 | R6f |
| `R/features/settings/settings.test.tsx` | SET-01 b, c | c: `system:setZoom` factor 1 under pixel, `uiScale` still stored; b: pixel disables the theme select (assert disabled and hint) | R0a (c), R7b (b) |
| `R/features/onboarding/onboarding.test.tsx` | ONB-05, ONB-07 | sentence `They raise your rank and level, nothing else.`; the hero preview must not print `大师` | R4n, R7e |
| `R/features/log/log.test.tsx` | LOG-04 a | sentence `They raise your rank and level, nothing else.` | R4m |
| `R/features/celebrations/celebrations.test.tsx` | CEL-03..05 | additive: level beat, `alsoLevel`, results for a level-up alone | R7g |
| `R/features/results/results.test.tsx` | RES-01..04 | progressbar queries scoped to rows | R7f |
| `R/features/{plan,stats,benchmarks,honest,about}/*.test.tsx` | PLN, STA, BEN, HON, ABT | new cases only (6.4) | R6h, R6g, R6i, R7c, R7d |
| `R/visuals/{treeGraph,graphModel}.test.*` | GRF | classic metrics unchanged | R3f |
| `R/visuals/{components,mosaic}.test.*`, `feel/prt.test.tsx` | | untouched | verify R4e, R4f |
| `R/audio/aud.test.ts` | AUD | the hard-coded cue list gains `tick` | R7f |
| `tests/{smoke,integration/*,a11y/screens.axe}.test.ts` | INT, A11Y-02 | run every wave; R8b extends them to the pixel provider and all 13 routes | R8b |
| `tests/copy-lint.test.ts`, `tests/i18n/copyLint.ts` | copy lint | registry only (R2j) | R2j |
| `e2e/*.spec.ts` | | selectors never change; specs adapt (6.5) | R8d |

### 6.3 Strings that change (pinned or user-visible)

| Key or place | Old | New | Task |
|---|---|---|---|
| `onboarding.more.priorHelp`, `log.baseline.caption` (en, zh) | "Hours you already have. They raise your rank, nothing else." / 只会提高段位，不影响别的。 | "... They raise your rank and level, nothing else." / 只会提高段位和等级，不影响别的。 | R4m, R4n |
| `log.reason.baseline` (en, zh) | "Prior experience raises your rank only." / 已有经验只会提高段位。 | "... rank and level only." / 已有经验只会提高段位和等级。 | R4m |
| `docs/dev/copy-deck.md` row "Prior experience" | rank, nothing else | rank and level | R2j |
| `home.first.title` | Your bonsai is planted | Your camp is ready | R2j |
| `onboarding.plant`, `onboarding.planting` | Plant my bonsai, Planting your bonsai | Start my mastery, Setting up camp | R4n |
| `mastery.mosaic.label`, `.empty`, `.table` | credited hours wording | rolled hours wording (D10) | R4l |
| `about.creditsIntro` | "No third-party art, music or samples ship..." | pictures drawn in code except redrawn game-icons | R4n |
| `honest.credit.restTokens`, `.progressOnly` | "one missed day", "They still move your hours and rank" | "one day off", "... hours, level and rank" | R4n |
| `achievements.ts` streak text | "A Rest Token can cover one missed day..." | "... one day off ..." (zh below it) | R1i |
| demo benchmark title | Missed deadline / 错过的期限 | Earlier target / 更早的目标 | R1i |
| printed hours | `273 h` | `273.0 h` where a task uses `formatHoursFixed`; `toHaveTextContent('0 h of 10,000 h')` still matches `0.0 h of 10,000 h` (substring) | R6a, R6c |

### 6.4 New and rewritten test IDs by area

New IDs (details in the cards): SKN-00..04, SKN-02b, SKN-04b, SKN-06, SKN-07a..c, SKN-08, SKN-10..16 (with SKN-12b), FNT-01, ABT-03, ABT-04, GRN-01..04, MAP-01 (R4o, conditional), SPR-01..03, DTH-01, GEO-01, FRM-01..03, ICO-01..04, SHT-01, LVL-01..06, RGN-01..02, FMT-01..02, QST-01..21, ACH-SET-01, DIR-10, UI-CTL-01, UI-OVL-01, UI-MTR-01, KEY-01, HERO-01..02, BUST-01, WLD-01, ART-01, WALL-F1, WALL-01..05, GRF-01..03, CHT-01..03, QRW-01..04, POR-01, CMP-01..04, ROD-01..03, ITM-01..02, FOG-01..03, CEL-A1..A3, PNL-01, ICN-01, SHL-07..08, TBAR-09..12, HDR-01, HUD-01..05, SHELL-01..03, HOM-05..08, MSH-01..05, MTR-01..03, MED-01..02, PLN-UI-09..10, STA-UI-04..06, BEN-UI-04..05, LOG-06..07, SET-08..09, HON-05, ONB-08..09, RES-05..07, CEL-07..08, STA-01.
Rewritten: ACH-UI-01 (tabs and pager), ACH-UI-02 and 04 (read badges in `inv-detail`), ACH-UI-05 and 06 (select the `days` and `flame` tabs first), plus the one-line edits of 6.2. ACH-UI-03 keeps its heading query and `AchievementsBody({ model })` stays renderable with only an i18n provider.

### 6.5 End-to-end specs against the new DOM (R8d checks each)

`boot` (one `h1`, exact title: sr-only `h1`); `smoke` (`app-header` visible, `data-ready`); `first-run` (`onboarding-name`, `onboarding-template-ai`, `onboarding-plant`, `onboarding-skip`, `first-start`: 4 clicks, limit 6 and 90 s; the bar's Start is not used); `timer-results` (`timer-elapsed`, `timer-stop` in the fixed bar, `results-screen`, `results-line`); `plan` (`today-plan`, `plan-block-<id>`, `plan-start-<id>`, `results-plan` text `Today's plan: 1 of 1 blocks done`); `hours100` (`manual-entry-open` `.first()` on Log, `rank-up-dialog` with `[data-kind="rankUp"][data-beat^="rankUp:"]`); `locale` (`nav-settings` text changes and contains CJK, `settings-language` native select, `html[lang]`); `data` (`export-json`, `toast`, `import-file`); `recovery` (`timer-recovered`, `recovered-ok`, `app-header`); `typing` (`node-row-<id>`, `node-title`, `toContainText('线性代数')`). A decorative canvas must never sit above a button (`pointer-events: none`), and `timer-stop` must be visible without scrolling at 960 x 640.

## 7. Verification ladder, screenshots, checkpoints

**Per task** G1 to G4 of section 0. **Per wave** the orchestrator runs `tsc -b`, `npm run lint`, `npm test` (13 s today), `npm run build`, `npm run selftest`, snapshots the tree (no commit unless the owner asks), and an Opus reviewer reads the diff against the cited spec sections. Wave-specific extras:

| After | Extra check |
|---|---|
| R0 | repo-wide gates incl. `test:coverage`; review the type diff against Appendix A; `git status` shows only intended files; snapshot the tree including `docs/design` |
| R1 | `node scripts/gen-pixel-frames.mjs --check`, `node scripts/gen-pixel-icons.mjs --check`; tokens test; Read the icon contact sheets and the frame sheet; fonts load in a shot of the Settings page (no fallback glyph) |
| R2 | all `P/css` files pass SKN-15; fallback parts complete (SKN-08); the old UI still works end to end (INT-01, INT-02) with the new palette |
| R3 | **CP1**: every gallery sheet Read by the orchestrator, then shown to the owner |
| R4 | parts render in jsdom under the pixel provider; `check:i18n`; `copy-lint` |
| R5 | **CP2** and the vertical-slice gate inside R5a |
| R7 | **CP3**: all 17 screens at the standard shot set |
| R8 | findings triage into R9 |
| R9 | the full ladder of R9's card |
| R10 | `pack:mac` + `pack:verify`; review pack complete; **CP4** |

**Standard shot set** (`npm run shot`, always with `--now 2026-10-05T14:20:00Z --tz 0`): `--size 1280x800` en and zh-CN at `--grain 1`; `--size 960x640` en; `--size 1280x800 --grain 2`; for pages with states, the states of the card. Names `<task>-<route>-<variant>`. The sample comparisons: Home with `SAMPLE/home.png`, Mastery with `SAMPLE/mastery.png`, Achievements with `SAMPLE/achievements.png`; the numbers differ where `scr/shell` 0.4 says so (38 skill levels against 37, XP 1,022 against 1,020, 235 mosaic cells against 273, equal earned dates).

**Cannot be verified on this Mac (human checklist, R10 adds them):** Windows at 125 % and 150 % display scale (border-image crispness, `size-adjust` baseline of the digits family, fractional-pixel drift); IME composition with Fusion Pixel in inputs; 1440p and 4K stage look; the zh strings by a native reviewer; the real Steam client; idle CPU on Windows.

## 8. Skin phase (later, separate): Summit, Card Album, Guild Forge, optional classic

Starts only after CP4 and only if the owner asks. It implements **nothing but the skin contract** of `SKINS.md`: no page, no hook, no data module, no frozen file, no shared type changes (the one allowed edit of a shared file is the `BUILT_SKINS` line and the `SKIN_META` row of `src/shared/skins.ts`, in the skin's S-x1 task). If a skin needs more, the contract is amended once, in its own single-task wave, before any skin work continues.

Per skin the same seven tasks (wave S1 runs the three skins' tokens tasks in parallel, S2 to S4 likewise):

| Task | Owns | Content | Accept |
|---|---|---|---|
| S-x1 tokens and fonts | `S/<id>/{index.ts,tokens.css,fonts.css,assets/**}`, `L/skin-<id>.json`, `tests/i18n/copyLint.ts` (one line), `F/about/credits.ts` (entries), `tests/skins/<id>.tokens.test.ts`, `src/shared/skins.ts` (the `BUILT_SKINS` line and the `SKIN_META` row) | token blocks written as in SK 5.2 item 3 (`html:root[data-skin='<id>']` and its two dark variants, unlayered, so they out-rank the pixel blocks) with the same token names (6-digit hex, per theme in `SKIN_META[id].themes`), `@layer skin` CSS, OFL fonts vendored per skin (B: Barlow Condensed, Barlow; E: Cinzel, Alegreya Sans, Teko with Noto Serif SC and Noto Sans SC; F: Zilla Slab, Big Shoulders Display, Source Sans 3), the `BUILT_SKINS` line and a `SKIN_META` row if the grain or themes differ from the guess in `skins.ts` | SKN-12 and SKN-12b pass for the skin; the skin appears in `availableSkins()`; the Settings card becomes selectable with **no page edit** |
| S-x2 frame, panel, icon | `S/<id>/parts/{ShellFrame,Panel,Icon}.tsx`, `S/<id>/css/shell.css` | the placement of the frame (B rail and pill; E binder tabs; F tool rack), `--frame-*` published, the eight nav links, `h1`, `app-header`, `main`, game-icons as plain SVG | SHELL contract suite (SKN-10) passes; toast and celebration offsets follow `--frame-*` |
| S-x3 scene parts | `HomeScene`, `RankTrack`, `StreakEmblem`, `RestTokens`, `DayRing`, `MasteryPortrait` | the pictures of SK 3.4 for the skin, from the same view models, with table alternatives | SKN-11 per part |
| S-x4 achievements | `AchievementItem`, `AchievementWall` | metal frames or pennants or medals; wall layout of the skin; the contract ids of `scr/achievements` 8 | WALL contract suite |
| S-x5 data pictures | `MosaicPainter`, `GraphNode` (+ `graph` metrics), `BranchMark`, `HeatmapPainter`, `BarsPainter` | topographic sheet, stickers or brick wall; routes, red string or pipes | SKN-11; `treeGraph` metrics inequality for the skin's metrics |
| S-x6 celebration art | `CelebrationArt`, `feel.Confetti` | summit flag, card flip, struck medal | CEL-04 matrix (no canvas under Reduce Motion; no `img` when quiet) |
| S-x7 polish and shots | `docs/design/<id>/**`, screenshots | the standard shot set per screen, `run-axe.mjs --skins <id>`, idle CPU | CP per skin |

Skin specs: `../v2-proposals/specs/B-summit.md`, `E-card-album.md`, `F-guild-forge.md`. Rules every skin obeys (SK 3.1, 7, 8): parts take view models and callbacks only; colours from CSS variables; every picture has its table; text on solid plates; real rank names stay visible; a skin may add a **stated function** of existing numbers (altitude, place-value stock, card fan geometry) in its own `model.ts`, never a currency, a rarity or a stored value; copy in its own namespace `skin-<id>` under the ban lists; credits entries for new fonts. `classic` (the v1 paper look) is the cheapest skin because its parts wrap code that must stay anyway (SK 8 table): three tasks (tokens from tag `design-v1-paper-ink`, parts wrappers around `Bonsai`, `RankSigil`, `Medal`, `Flame`, `drawMosaic`, `TreeGraph` metrics, tests).

## 9. Risks, assumptions, open items

1. **Hand-drawn art quality (highest).** Hero, busts, camp, terrain and frames are matrices written by a model. Mitigation: art tasks are isolated (R3a to R3d), reviewed through galleries at CP1 before parts depend on pixel positions (they do not), one rework round is budgeted, the part tasks fall back to the portrait-size art, and the hero is the only asset DS 6.3 calls an anchor. A bad hero does not block any other wave.
2. **Unverified rendering.** `border-image` data URIs under `file://`, `size-adjust` baseline alignment of the digits family `PQ Num`, fractional device pixel ratios, `round()` support, IME in Fusion inputs, idle CPU with the flame. Mitigation: `shot-kit` and the CP2 specimen at scale 1, 1.25, 2; R8c measures; the Windows items sit in the human checklist and nothing in the plan depends on them except the grain table of DS 2.2.
3. **Copy decisions that need the owner:** D6 (rank and level wording, six strings), the region and gear names, every new zh string (the CSV is the review sheet), the achievement text freeze (D14), whether "Today's plan" stays instead of "Quest log".
4. **Test migration load.** ACH-UI rewritten; SET-01 b and c, MST-08, ONB-05, LOG-04 a edited; progressbar queries scoped; about 300 ids kept. Mitigation: every edit is listed in 6.2 with its owner; new behaviour goes into new test files.
5. **Parallel conflicts.** 68 tasks, up to 14 in a wave (15 with R4o). Mitigation: glob registration (rule 2), one CSS file per owner, locale files seeded by four copy tasks, `ui/index.ts` owned by R2h only, shared test files untouched in favour of new files, no barrel edits.
6. **Frozen files and the 450-line cap.** No config file changes; `repository.ts` is at 446 of 450 lines and nobody touches it; `TimerBar.tsx` (365 lines), `TreeGraph.tsx` (388) and `Wizard.tsx` (304) are split by their tasks; generated modules are split by family.
7. **The demo world drifts with the clock** and all demo unlocks share one date. Mitigation: `now` and `tz` hash params (R1e, R1j); equal earned dates are a known limit of the screenshots (an optional spread is in R1i).
8. **Assets and licences.** Fonts and icons are vendored; the CC BY credit line must list only shipped authors (`AUTHORS.json`, tested); OFL texts ship through `extraResources` (R10); the `/tmp` sources are ephemeral (rule 8).
9. **Idle CPU and memory.** One CSS flame, scenes drawn once, no `requestAnimationFrame` at idle, `data-hidden` pauses animation; measured in R8c against 3 % and 600 MB.
10. **Bundle weight.** About 243 KB of fonts load eagerly with `font-display: block` (the first paint waits for them: the alternative is a flash of the wrong face); icons are path strings (a few hundred KB at most across all sizes).
11. **Scale snapping.** At display scale 1 the presets 80 to 125 % look identical and 150 to 200 % are exactly 2x; at 80 and 90 % the compact density applies. At Windows 125 % the pixel text is 0.8 of what the OS asks (Settings suggests Readable text) and at 150 % the default window is the Medium layout and the minimum window the Compact rail (DS 2.2 table, D29): the owner confirms at CP2. Documented in the Settings hints (`scaleHint`); not a defect.
12. **Not covered:** Steam capsule art and achievement icons stay in the old procedural style (they never needed to match the in-game skin); `classic` and the three new skins; zh-Hant; light theme (the pixel skin is dark only).
13. **Chinese headings (D28).** The sans for CJK in Head and Display is a deliberate departure from the pixel look, chosen for clarity (the owner's brief); the owner decides at CP1 and the swap is two family names in `fonts.css`.
14. **Look-alike letters.** Capital `I` and lowercase `l` are one outline in Jersey (the demo's `AI` reads `Al`); known limit of DS 3.2, judged at CP1.

Open items the owner may decide at a checkpoint without blocking work: the Chinese heading face (D28, CP1), the `AI` / `Al` look-alike (CP1), Medium at Windows 150% (D29, CP2), "Quest log" instead of "Today's plan" (keep a `sr-only` heading), a visible clock in the Today window, a pinned-hero setting, a different level-up rule (T2 only), `classic` in the picker.

## Appendix A. Contract types (R0a writes A.1 and A.2; R1g writes A.3)

These shapes are the reconciled version of `SKINS.md` 3.2 and 3.3 with the amendments of the screen specs (`scr/shell` A5 to A11, `scr/achievements` 8, `scr/celebrations` 8, `scr/stats` 8). Where they differ from `SKINS.md`, this appendix wins. Names of ranks, regions and outfits are `Bi` (as `RankView.name`), localised in the renderer; achievement names and descriptions are plain strings localised by the page that builds the item.

### A.1 `src/shared/skins.ts` (pure)

```ts
export const SKINS = ['pixel', 'summit', 'card-album', 'guild-forge', 'classic'] as const
export type Skin = (typeof SKINS)[number]
export const DEFAULT_SKIN: Skin = 'pixel'
export const isSkin = (v: unknown): v is Skin =>
  typeof v === 'string' && (SKINS as readonly string[]).includes(v)
/** The skins whose folder exists. Each skin's S-x1 task appends its id here (one line); the renderer's `availableSkins()` must equal it (SKN-04b). */
export const BUILT_SKINS: readonly Skin[] = ['pixel']
/** The skin to USE for a stored, hashed or typed value: unknown and not-yet-built ids resolve to the default. The stored value itself is never rewritten. */
export const resolveSkin = (v: unknown, built: readonly Skin[] = BUILT_SKINS): Skin =>
  isSkin(v) && built.includes(v) ? v : DEFAULT_SKIN

export interface SkinMeta {
  grain: 'pixel' | 'smooth'                   // pixel: integer tiers and Electron zoom pinned to 1
  themes: readonly ('light' | 'dark')[]       // one entry: the theme select is disabled
  background: string                          // BrowserWindow background until the first paint
}
export const SKIN_META: Record<Skin, SkinMeta> = {
  pixel: { grain: 'pixel', themes: ['dark'], background: '#1A1C2C' },
  summit: { grain: 'smooth', themes: ['light'], background: '#DCE9F5' },        // refined by its skin task
  'card-album': { grain: 'smooth', themes: ['dark'], background: '#0D3B36' },
  'guild-forge': { grain: 'smooth', themes: ['dark'], background: '#15100D' },
  classic: { grain: 'smooth', themes: ['light', 'dark'], background: '#F6F1E7' }
}
/** Three decorative swatches per skin for the Settings card (never used as text or UI colours). */
export const SKIN_PREVIEW: Record<Exclude<Skin, 'classic'>, readonly [string, string, string]> = {
  pixel: ['#1A1C2C', '#29366F', '#FFCD75'],
  summit: ['#14213D', '#FFC83D', '#7FB4E2'],
  'card-album': ['#0D3B36', '#F4ECDA', '#F2C14E'],
  'guild-forge': ['#15100D', '#FF7A1A', '#C9A24A']
}
/** The factor for Electron's zoom: pixel skins pin it to 1 so the grain engine is the only scaler. */
export const zoomFor = (skin: Skin, uiScale: number, built: readonly Skin[] = BUILT_SKINS): number =>
  SKIN_META[resolveSkin(skin, built)].grain === 'pixel' ? 1 : uiScale
/** The theme select is enabled only for a skin that implements two themes (a single-theme skin disables it with a hint). */
export const themeSelectable = (skin: Skin, built: readonly Skin[] = BUILT_SKINS): boolean =>
  SKIN_META[resolveSkin(skin, built)].themes.length > 1
```

### A.2 `src/shared/questViews.ts` (types only)

```ts
import type { Bi, Glyph, Tier } from './achievementData'
import type { AchievementFamily } from './achievements'

export interface LevelProgress {
  level: number                 // floor(sqrt(rolled hours)); level L spans 2L + 1 hours
  spanHours: number
  startSec: number; nextSec: number
  intoSec: number; spanSec: number; remainingSec: number
  fraction: number              // intoSec / spanSec, exact
  litPips: number               // whole hours into the level
  partial: number               // 0..1, the share of the next pip
  xpInto: number; xpSpan: number  // whole minutes: 1 XP = 1 minute
}
export interface OutfitView { tier: 0 | 1 | 2 | 3; nextTier: 1 | 2 | 3 | null; nextAtHours: number | null }
export interface RegionView {
  index: number; rankName: Bi; regionName: Bi; minHours: number
  reached: boolean; current: boolean; fogPercent: 0 | 25 | 50 | 75
}
export interface HeroView {
  masteryId: string; title: string; color: string | null; archived: boolean
  rankIndex: number; rankName: Bi; nextRankName: Bi | null
  rankFraction: number; rankIntoSec: number; rankSpanSec: number; remainingToRankSec: number
  level: LevelProgress; outfit: OutfitView
  position: number              // rankIndex + rankFraction
  rolledSec: number; creditedSec: number; masteryPct: number
}
export interface NextItemView {
  key: string; family: AchievementFamily; name: Bi
  remainingSec: number | null; remainingDays: number | null
}
export interface HudView {
  hero: HeroView | null
  practice: { level: LevelProgress; allSec: number; rings: number }
  others: ReadonlyArray<{
    id: string; title: string; color: string | null; level: number; rolledSec: number
    rankName: Bi; nextRankName: Bi | null; archived: boolean; toNextRankSec: number | null
  }>
  today: { sec: number; targetSec: number; met: boolean; bonusSec: number }
  goals: { nextLevelSec: number | null; nextRankSec: number | null; nextItem: NextItemView | null }
  streak: { days: number; best: number }
  tokens: { count: number; cap: number } | null
}
export interface HomeSceneView {
  hero: HeroView
  day: { sec: number; targetSec: number; bonusSec: number; met: boolean }
  streak: { days: number; best: number; flameLevel: 1 | 2 | 3 | 4 }
  tokens: { count: number; cap: number } | null
  regions: readonly RegionView[]
  pace: { nextRank: Bi | null; etaDays: number | null }
  goals: HudView['goals']
  atRisk: boolean; practicedToday: boolean
}
export interface SkillView {
  id: string; title: string; index: number; color: string | null; archived: boolean
  level: LevelProgress; rolledSec: number; targetMin: number; toNextSec: number
}
export interface SkillsView { rows: readonly SkillView[]; total: number; unsortedSec: number }

export type ItemState = 'earned' | 'next' | 'locked' | 'hidden'
export interface AchievementItemView {
  key: string; name: string; description: string
  family: AchievementFamily; n: number | null; tier: Tier; glyph: Glyph
  state: ItemState
  progress: { value: number; threshold: number; ratio: number } | null
  earnedOn: string | null       // pre-formatted numeric date
  isNew: boolean                // earned within 7 days
  sync: 'waiting' | 'sent' | 'found' | null
  inGameOnly: boolean; edited: boolean
}
export interface AchievementSetView {
  id: 'hours' | 'water' | 'flame' | 'days'
  earned: number; total: number; inGameOnly: number
  items: readonly AchievementItemView[]
}
```

### A.3 `src/renderer/src/skins/types.ts` (R1g)

```ts
export const PART_NAMES = [
  'ShellFrame', 'Panel', 'Icon', 'MasteryPortrait', 'HomeScene', 'RankTrack', 'StreakEmblem', 'RestTokens',
  'DayRing', 'AchievementItem', 'AchievementWall', 'BranchMark', 'CelebrationArt', 'MosaicPainter',
  'GraphNode', 'HeatmapPainter', 'BarsPainter'
] as const                                           // 17: the 15 of SK 3.3 plus the two chart painters
export interface SkinDefinition {
  id: Skin; paletteVars: readonly string[]
  styles?: () => Promise<unknown>                    // lazy CSS of a non-default skin
  parts: Partial<SkinParts>
  feel?: { confetti?: readonly string[]; Confetti?: ComponentType<ConfettiProps> }
  graph?: GraphMetrics                               // TreeGraph metrics (R3f may extend the type additively)
}
export interface ShellFrameProps {
  title: ReactNode; hud: HudView | null; nav: ReactNode; timer: ReactNode; celebrations: ReactNode
  status: ReactNode; overlays: ReactNode; skipLabel: string; children: ReactNode
}
export interface PanelProps {
  title?: ReactNode; actions?: ReactNode; tone?: 'raised' | 'sunken' | 'plain'; level?: 2 | 3 | 4 | 'none'
  as?: 'section' | 'aside' | 'div'; labelledBy?: string; ariaLabel?: string; testId?: string; win?: string
  className?: string; children: ReactNode
}
export interface IconProps { name: IconName; size?: number; tier?: Tier | 'ui' | 'done'; label?: string }
export interface MasteryPortraitProps {
  hero: HeroView | null; size: 'hud' | 'token' | 'hero' | 'sheet'; showNextOutfit?: boolean
  label?: string; labels?: { slots: readonly [string, string, string] }
}
export interface HomeSceneLabels {
  title: string; day: string; fire: string; perLog: string | null; signNext: string; signLeft: string
  invitation: string | null; hero: string
}
export interface HomeSceneProps { view: HomeSceneView; labels: HomeSceneLabels; onOpenMastery?: (id: string) => void }
export interface RankTrackProps {
  regions: readonly RegionView[]; position: number; trueScalePct: number
  compact?: boolean; showTable: boolean
}
export interface StreakEmblemProps {
  days: number; best: number; flameLevel: 1 | 2 | 3 | 4; size: 'hud' | 'scene' | 'celebration'
  labels: { days: string; best: string | null; flame: string }
}
export interface RestTokensProps { count: number; cap: number; size: 'hud' | 'scene'; label: string }
export interface DayRingProps { sec: number; targetSec: number; label: string }
export interface AchievementItemProps { item: AchievementItemView; size: 'slot' | 'detail' | 'mini'; selected?: boolean; testId?: string }
export interface AchievementWallProps {
  sets: readonly AchievementSetView[]; activeSet: AchievementSetView['id']; selectedKey: string | null
  onSelect(key: string): void; onSetChange(id: AchievementSetView['id']): void
  summary: { earned: number; total: number }
  next: { item: AchievementItemView; remainingSec: number | null; remainingDays: number | null } | null
  recent: readonly AchievementItemView[]; detailFooter?: ReactNode
}
export interface BranchMarkProps { branch: { index: number; title: string; color: string | null }; size?: 'chip' | 'row'; icon?: IconName }
export interface CelebrationArtProps {
  kind: 'rankUp' | 'levelUp' | 'achievement' | 'streak' | 'master' | 'planted'; tier: Tier; label: string
  rankIndex?: number; level?: number; days?: number; glyph?: Glyph; outfitTier?: 0 | 1 | 2 | 3
  outfitChanged?: boolean; regionIndex?: number; progress?: number; reduceMotion: boolean; quiet: boolean
}
export interface MosaicPainterProps {
  cells: readonly MosaicCellView[]; branches: readonly MosaicBranchView[]; level: number
  order: 'square' | 'rows'; label: string
}
export interface GraphNodeDraw { id: string; title: string; x: number; y: number; r: number; progress: number; depth: number; archived: boolean }
export interface GraphNodeProps { node: GraphNodeDraw; selected: boolean; focused: boolean; hiddenChildren: number | undefined; badge: string | null; metrics: GraphMetrics }
export interface HeatmapPainterProps {
  cells: readonly { i: number; day: string; sec: number; level: 0 | 1 | 2 | 3 | 4; col: number; row: number }[]
  cols: number; months: readonly { col: number; label: string }[]; weekdays: readonly string[]
  label: string; onHover?: (day: string | null) => void
}
export interface BarsPainterProps { bars: readonly { day: string; sec: number }[]; targetSec: number | null; label: string; weekdayInitials: readonly string[] }
```

Every part module exports `part = { name: '<Name>', component }`. Primitives gain only additive optional props: `ProgressBar { variant?: 'bar' | 'pips' | 'blocks' | 'strip' | 'alloc'; segments?: number; size?: 'S' | 'M' | 'L' }`, `Dialog { size?: 'sm' | 'md' | 'lg' }`, `ComboBox` and `Tooltip { placement?: 'down' | 'up' | 'auto' }`, `EmptyState { icon?: IconName }`, `Chip { tone: 'lime' | 'cyan' | 'silver' | 'yellow' | 'rose'; shape?: 'check' | 'dash' | 'dot' }` (new, exported from `ui/index.ts` by R2h).

## Appendix B. Icon names (`ICON_NAMES` in `src/shared/iconNames.ts`; R1f owns the plan, R3d the hand matrices)

`{a,b}` and `{0..11}` expand mechanically; `gi` = rasterised from game-icons (`author/name`, bold stroke in brackets), `hand` = matrix drawn by R3d. A `gi` entry whose look fails at its size is replaced by the alternate or becomes `hand` (D21).

| Names | Sizes | Source |
|---|---|---|
| `nav.{home,plan,masteries,achievements,stats,benchmarks,log,settings}` | 24, 20 | gi: delapouite/house, **hand** (calendar), delapouite/island [14], lorc/trophy, delapouite/chart [14], delapouite/flag-objective [14], lorc/scroll-unfurled, lorc/cog |
| `skill.{math,code,ml,stack,data,research}` | 20 | gi: delapouite/abacus, delapouite/cpu, lorc/brain [14], delapouite/stack, delapouite/database, lord-berandas/microscope |
| `class.{blank,ai,software,language,music,drawing}` | 20 | gi: lorc/sprout, lorc/brain, delapouite/cpu, lorc/conversation, lorc/guitar, delapouite/paint-brush |
| `region.{0..11}` | 32, 24 | gi: delapouite/camping-tent, lorc/wooden-sign, delapouite/huts-village (alt delapouite/hut [14]), lorc/anvil, delapouite/village, delapouite/fuji, delapouite/sailboat, lorc/pine-tree, delapouite/castle, delapouite/tower-bridge, delapouite/observatory, delapouite/watchtower |
| `glyph.{clock,hourglass,flame,sun,calendar,tree,flag,star,key}` | 16, 32, 48 | gi: lorc/stopwatch, lorc/hourglass, carl-olsen/flame, lorc/sun-radiations, delapouite/calendar, delapouite/bonsai-tree, delapouite/flag-objective, delapouite/star-medal, lorc/key |
| `set.{hours,water,flame,days}` | 12 | gi: lorc/stopwatch, lorc/droplets, carl-olsen/flame, lorc/sun-radiations |
| `item.{padlock,chest,backpack,compass,tent,book}` | 16, 32 | gi: lorc/padlock, skoll/open-treasure-chest, delapouite/backpack, lorc/compass, delapouite/camping-tent, delapouite/spell-book |
| `empty.{map,journal,signpost,fire,tent,chest,hourglass,backpack}` | 32 | gi: lorc/treasure-map, lorc/book-cover, lorc/wooden-sign, lorc/campfire (no flame), delapouite/camping-tent, skoll/open-treasure-chest, lorc/empty-hourglass, delapouite/backpack |
| `travel.{walk,horse,ship,train,airship}`, `travel.footsteps` | 20, 12 | gi: delapouite/walk, lorc/horse-head, lorc/galleon, delapouite/steam-locomotive, skoll/zeppelin, skoll/footsteps |
| `log.{timer,manual,baseline,import}` | 12 | gi: lorc/stopwatch, delapouite/scroll-quill, delapouite/backpack, lorc/scroll-unfurled |
| `benchmark.{reached,upcoming,past}` | 32 | hand (the wooden-sign look with a flag, an arrow plank, a dashed plank) |
| `dialog.{prompt,goal,slept,saved,missing}` | 12 | hand (hourglass, flag, moon, floppy, hourglass with a question mark) |
| `mode.{stopwatch,hourglass}` | 12 | hand |
| `state.{done,progress,planned,notDone}` | 12 | hand (filled square with tick, half-dithered square, hollow square, dashed square) |
| `swatch.{none,circle,square,triangle,diamond,plus,star,cross,bars}` | 8 | hand |
| `ui.{hand,close,plus,play,pause,stop,check,pencil,trash,repeat,padlock,alert,info,archive,zoomIn,zoomOut,party,dots,chevronL,chevronR,chevronU,chevronD,led.ok,led.mock,led.down}` | 12 (hand 11 x 8, LED 6 x 6) | hand |

## Appendix C. Palette (single source: `K/palette.ts`; `P/tokens.css` declares the same values as `--pq-*`)

Sprite colours (letters in matrices): `K` void `#1A1C2C`, `N` navy `#29366F`, `S` silver `#94B0C2`, `Y` yellow `#FFCD75`, `C` cyan `#73EFF7`, `O` orange `#EF7D57`, `R` red `#B13E53`, `L` lime `#A7F070`, `G` green `#38B764`, `B` blue `#3B5DC9`, `P` plum `#5D275D`, `Z` slate `#566C86`, `I` ink-blue `#333C57`, `U` sky `#41A6F6`, `E` teal `#257179`, `W` white `#F4F4F4`; ramp letters `h l b s` take the tier's tones: T1 bronze `#FFB38A #EF7D57 #B13E53 #5D275D`, T2 silver `#FFFFFF #D3E1EA #94B0C2 #566C86`, T3 gold `#FFEBB5 #FFCD75 #EF7D57 #B13E53`, T4 red-gold `#FFF6D8 #FFD98A #FFB84D #B13E53` (the `ui` ramp is `#FFFFFF #D3E1EA #94B0C2 #566C86`, the `done` ramp `#D8FFB0 #A7F070 #38B764 #257179`). UI tokens (gated, three blocks of `tokens.css`): paper `#1A1C2C`, paper-raised `#29366F`, paper-sunken `#12131F`, ink `#F4F4F4`, ink-soft `#94B0C2`, line `#333C57`, line-strong `#94B0C2`, accent `#FFCD75`, accent-ink `#1A1C2C`, jade `#38B764`, jade-ink `#A7F070`, gold `#FFCD75`, focus `#73EFF7`, danger `#FF8FA3`, vermilion `#EF7D57`; ungated: band `#3B5DC9`, band-hover `#4262CF`, band-pressed `#2B469C`, band-hi `#6C8BE6`, track `#333C57`, yellow-hi `#FFEBB5`, deep `#12131F`. Rules (DS 4.2, 4.3): orange is text only on Void; red is sprite-only; ink text only on bands; rose never on a band; unlit pips keep the silver outline.

## Appendix D. Ownership maps

CSS partials (rules inside `@layer skin`, selectors from `html[data-skin='pixel']`; the token blocks of `styles/tokens.css` and `P/tokens.css` are unlayered, SK 5.2 item 3): `P/tokens.css` R1b; `P/fonts.css`, `P/css/{type,readable}.css` R1a; `P/frames.css` R1d (generated); `P/css/controls.css` R2f; `P/css/{overlays,scroll}.css` R2g; `P/css/{meters,empty,chips}.css` R2h; `P/css/{portrait,camp,road,items,fog,celebration,panel}.css` R4a to R4g (portrait R4a, camp R4b, road R4c, items R4d, fog R4e, celebration R4f, panel R4g); `P/css/{wall,graph,charts}.css` R3e, R3f, R3g, `P/css/wall-map.css` R4o (conditional); `P/css/hud.css` R4i; `P/css/bar.css` R4j; `P/css/shell.css` R5a (may edit `hud.css` and `bar.css`); `P/css/page-<name>.css` the page tasks of R6 and R7; `P/css/states.css` R7h.

Locale namespaces (seeded by): `common`, `hud`, `timer`, `home`, `achievements` R2j; `masteries`, `mastery`, `stats` R4l; `plan`, `benchmarks`, `log`, `settings` R4m; `honest`, `about`, `onboarding`, `results`, `celebrations` R4n; everything later by R8a. Page tasks add only to their own page namespace.

Barrels: `R/ui/index.ts` R2h; `R/core/views/index.ts` nobody (quest views are imported by path `@core/views/quest*`); `S/index.ts` R1g; `R/visuals/index.ts` nobody.

## Appendix E. Demo and capture parameters (R1e implements the hash, R1j the flags)

| Hash param | `npm run shot` flag | Meaning (demo and dev builds only) |
|---|---|---|
| `demo=1` | in the route | the in-memory transport and the demo world, ignoring the real save |
| `lang=en\|zh-CN`, `theme=light\|dark` | `--lang`, `--theme` | as today |
| `skin=<id>` | `--skin` | the skin to apply (known ids only) |
| `grain=1\|2\|3` | `--grain` | force the integer tier `m` |
| `readable=1` | `--readable` | Readable text on |
| `now=<ISO instant>` | `--now` | the demo clock starts at this instant and keeps running |
| `tz=<minutes>` | `--tz` | `tzOffsetMin(at)` returns this value (east of UTC positive) |
| `results=always\|events\|never` | `--results` | `prefs.resultsMode` |
| | `--dpr 1\|1.25\|1.5\|2` | the capture's Playwright `deviceScaleFactor` (no hash param); the grain engine reads `devicePixelRatio` as usual and picks its own `m` |
| | `--click <css>`, `--fill <css>=<text>`, `--press <key>`, `--wait <ms>` | scripted steps before the screenshot, in order |

The pinned instant of the design numbers is `now=2026-10-05T14:20:00Z&tz=0` (Monday 5 October 2026, 14:20 UTC): AI 273.0 h rolled and 234.5 h credited, chain 7 with best 24, one Rest Token, 45 minutes practised today.

## Review decisions

An independent reviewer checked `DESIGN-SYSTEM.md`, `SKINS.md`, `screens/*.md` and this file (verdict: strong and buildable, with the defects below). Every high and medium finding and the cheap low ones were fixed in the documents. Where a finding or its proposed fix was not taken as written, the reason is here. The claims about fonts, line boxes and the token cascade were re-measured in Chromium rather than argued (`font-tests/07-figs`, `08-chinese-display`, `tools/cascade-check.mjs`), and the evidence pages (`01` to `05`, the kit sheet) were regenerated with the production font block `font-tests/pixel-fonts.css`.

| # | Finding (severity) | Decision | What changed, or why not |
|---|---|---|---|
| 1 | Grain engine: `m = round(S x R)` pushes Windows 125% and 150% away from the OS intent, and no checkpoint shows it (high) | **Concern accepted, the proposed formula rejected** | Rejected: `mText = round(S x R)` with `mArt = round(2 S R)`. (a) It breaks the 1:2 ratio of text pixel to art pixel that every layout depends on: all 17 screens are measured in art px with text lines of whole art px (a 16 px Text line is 8 art px; Jersey 10 needs 12 px of ink plus 4 px of air). At R = 1.5 the ratio becomes 2:3, a text line no longer fits its box and every screen would have to be re-measured. (b) At R = 1.25 it does not fix what the review measured: `mText` is still 1 (text stays 0.8 of the ask) while the art grows 20% (ratio 1:3). Taken instead (D29): `grainFor` returns `fidelity = m / (S x R)` and Settings suggests Readable text below 0.9 (R1e, R7b, GRN-04); DS 2.2 has the table of what the 1280 x 800 and 960 x 640 windows give at R = 1 to 3 (Medium at 150%, Compact for the minimum window; `tools/grain-table.mjs`); the R5a CP2 deliverable now includes whole Home and Achievements screens at R = 1.25 and 1.5 at physical size and asks the owner whether Medium at 150% is acceptable; `shot.mjs` gets `--dpr` (R1j). |
| 2 | Targets: 12 art px is 24 CSS px only at `--ui-scale` 1 or more, so WCAG 2.5.8 fails at 125% and 150% (high) | **Accepted** | `--target = max(calc(12 * var(--px)), 24px)` in `P/tokens.css` (DS 2.1, D30); every minimum size of an interactive control uses it (rule 6, R2f, DS 1, 5.4, 5.5 and five screen specs). SKN-16 evaluates it at `--ui-scale` 0.5 to 2 (R1b); R8b adds the file greps, axe `target-size` and a real-Chromium size sweep at R = 1, 1.25 and 1.5 with the 80 and 100% presets. |
| 3 | Chinese Head and Display are Fusion at x2 and x3, as coarse as the grain the owner rejected (high) | **Accepted, done as a family change; the face is the owner's call** | Head and Display take their CJK from the bundled Noto Sans SC 600 at 20 and 28 px in every locale (the review's second option); digits, `Lv` and Latin stay Jersey 20 and 25 (D28, DS 3.3). A `:lang(zh-CN)` override was not needed and would have left Chinese user titles in an English UI at x2 and x3. The Fusion x2 and x3 version stays in `pixel-fonts.css` as an unshipped alternative because it is a taste call: the owner decides at CP1. The old `03-pairing` wrap (one character per line) is fixed by `nowrap` in rows and `text-wrap: balance` for two-line titles (DS 1, 3.3); `03-pairing` was rewritten and `08-chinese-display.png` is the evidence. Not taken: Fusion x1 with underline or offset emphasis (rendered, too small, `08` section 3). One correction of the wording: x2 has the grain of the art (2 CSS px, half the sample's 4); what was too coarse is the contrast with the 1 CSS px Latin beside it and the x3 Display. |
| 4 | Skin token cascade: a later dark skin can never override the unlayered pixel blocks (medium) | **Accepted, with a corrected selector** | SK 5.2 item 3 and 7, D5, R1b and S-x1: skins write unlayered tokens as `html:root[data-skin='<id>']` (0,2,1) and the two dark variants (0,3,1). The review's `:root[data-skin='x']` is (0,2,0), not (0,3,0): it ties with the pixel dark blocks and wins only when the skin CSS loads later (9 of 12 combinations in `tools/cascade-check.mjs`), so the `html` type selector was added; the first draft's form wins 6, the layered form none, the prescribed form all 12. Test SKN-12b (R1b) computes the specificities. Wrapping the pixel blocks in `:where()` was not needed. |
| 5 | `.pq-figs`: `size-adjust` only right at 12 px, the 16 px line claim untested, two sources in conflict (medium) | **Accepted, mechanism changed** | Measured in `07-figs.png`: "digit cap 15 fits the 16 px line" was false (2 px overhang at tier 1, 4 px at tier 2; clipped in the HUD line and chips, colliding when wrapped). Fixed: `.pq-figs` carries a 20 px line (a line with figures is 10 art px, never 8), the HUD windows lose their vertical padding (inner 30 = 14 + 6 + 10, `scr/shell` A12), and the class is a no-op in Head and Display through the inherited `--font-figs` and `--lh-figs` variables instead of the proposed `:where([data-role=text])` selector (no new attribute that every element would have to carry). One source: `PQ Figs` was renamed `PQ Num` (digits only) and lives in `pixel-fonts.css`; DS 3.3 and `scr/shell` 0.2 describe that block. `07-figs.html` exists and R1a must Read it. |
| 6 | Chinese digits are smaller than the ideographs; Jersey's range turns `“”`, `……`, `——` into narrow Latin glyphs (medium) | **Punctuation accepted; digits accepted in part** | `PQ Punct` (Fusion's full-width quotes, dash and ellipsis, listed before `PQ Text` in the zh stacks only) fixes the punctuation (`02-chinese.png`, `08` section 2). Digits: not every zh digit becomes Jersey 15, because that forces a 20 px line on every zh line with a digit (measured: 2 px top overhang on the 16 px line) and re-flows the screens; Fusion's own digits were rendered and are thinner (`08` section 1). Instead every zh chrome string with digits carries `.pq-figs` exactly like English (`scr/shell` 0.2, DS 3.3); prose and user text keep Jersey 10 digits (10 px beside 11 to 12 px ideographs; the sans paragraphs have equal-height digits). |
| 7 | A known but unbuilt skin id (`summit`) breaks the screen: no CSS, and Electron zoom on top (medium) | **Accepted** | `BUILT_SKINS`, `resolveSkin`, `zoomFor(skin, uiScale, built)` and `themeSelectable` in `@shared/skins` (Appendix A.1, SK 2.1, D27); main, `appearanceFromPrefs`, `SkinProvider` and Settings all resolve the stored value, `device.json` keeps it. Tests SKN-02b and SKN-04b. |
| 8 | `General.tsx` still calls `system:setZoom(factor)` until R7b, so CP2 shows double scaling (medium) | **Accepted** | The `setScale` line of `General.tsx` and the SET-01 c assertion move into R0a; R7b only adds the re-send when the skin changes; CP2 includes a UI scale 150% case. |
| 9 | Chinese glyph coverage is proven once and by hand (medium) | **Accepted** | `subset-fonts.py` writes `fusion-charset.txt`; FNT-01 (R1a, `tests/skins/fonts.test.ts` with a pure port of `collect-chars.mjs`) runs every wave; rule 8 has the exact Python setup (`pip install --user fonttools brotli`, `PQ_PYSITE` from `site.getusersitepackages()`), which was run end to end and reproduces 668 ideographs (533 in the locales, 135 only in the data modules) and 14 punctuation marks with none missing. |
| 10 | The honest-number rules contradict the specs and the evidence (medium) | **Accepted** | One table in DS 3.3 (`273.0 h`, `273.0 / 10,000 h`, `17/33 h` with the floored `into`, ceil for to-go, `1,022 / 1,980 XP`, `51.6 %`); `scr/shell` 0.4 and `scr/home` fixed; the kit sheet generator and the pages `01`, `04` and `05` regenerated with the demo numbers and the `Rest Tokens` label. The regenerated kit sheet showed that `Rest Tokens` cannot fit one line in 44 art px, so shell A13 says it wraps to two lines and the tents carry the count (also fixed there: the locked slot's name collided with its progress line). |
| 11 | R2e (15 files) and R3e are too big for one session (medium) | **Accepted** | R2e is split into R2e1 (scenes, tracks and painters) and R2e2 (achievement parts, the wall contract suite, `complete.test.tsx`), `needs:` re-pointed; R3e gets a pre-written stop point and the conditional card R4o for the 111-slot map; 68 tasks, 69 with R4o. |
| 12 | Doc contradictions: font folder, R3g versus R3f, `chips.css`, `contrast.mjs`, `Quantity` (low) | **Accepted, all five** | DS 3.6 and the font CSS comment say `P/assets/fonts`; R2e1 says R3f; `chips.css` is in Appendix D under R2h (and `wall-map.css` under R4o); `contrast.mjs` uses `#4262CF` (white on blue-hi 4.92, re-run); shell open question 3 is marked resolved by D8 (`Quantity` appears nowhere else). Also fixed on the way: D5 and D23 pointed at section 7 instead of 8, DS 1 still said zh paragraphs use Fusion with line-height 20, and `fonts.css` held composites whose names collided with the production families. |
| 13 | Jersey draws capital `I` and lowercase `l` alike, so `AI` reads `Al` (low) | **Accepted as the minimum** | Known limit in DS 3.2 with the evidence (`07-figs.png` section H: identical outlines in Jersey 10 and 15; Fusion's Latin separates them but is thin and 9 px tall); the line `Il1 O0 AI Al` is in the R1a specimen and at CP1. Not taken: another Latin face for user titles in 1.0 (mixed weights beside the Jersey UI); if the owner objects it is an R9 item. |

Open for the owner (all in `PLAN.zh-CN.md`): the Chinese heading face (D28, CP1), the `AI` / `Al` look-alike (CP1), Medium at Windows 150% (D29, CP2), the "rank and level" wording (D6, CP2), and the open items at the end of section 9.
