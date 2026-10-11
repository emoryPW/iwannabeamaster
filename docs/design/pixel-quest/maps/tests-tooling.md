# Pixel Quest map: tests, gates and tooling

Scope: everything a full reskin of the renderer (Pixel Quest as the main design, Card Album, Guild Forge and Summit later as skins) has to keep green or change in lockstep. Inputs read: `e2e/`, `tests/`, every colocated `*.test.ts(x)`, `scripts/`, the vitest, playwright, eslint, tsconfig and electron-vite configs, `src/shared/locales`, `docs/release`, `docs/dev`, PLAN 8-12 and the Pixel Quest spec. Nothing in the repo was changed; this file is the only thing written. Paths are repo-relative; `R/` below means `src/renderer/src/`.

Measured on 2026-10-07, branch `redesign/pixel-quest` at `2d95177`, working tree clean except the untracked `docs/design/`.

See also the sibling maps in this folder: `shell-ui.md` (frame, tokens, primitives), `pages-a.md`, `pages-b.md`, `data-visuals.md`. Where they overlap with this file they agree; this file adds the gates, the exact test pins, the pref plumbing, the asset mechanics and the screenshot process.

## 0. Summary

English:

- **Baseline today.** Typecheck clean (4 projects). `npm test`: 116 files, 1,444 tests, all green in 13 s. `check:i18n` ok. Coverage gate ok (98.1 % lines; renderer 97.3 %, about 2,060 untested statement-lines of headroom before the 60 % renderer gate trips). Isolated build 2.3 s. Selftest ok. **`npm run lint` is red**: 15 `no-undef` errors, all in two untracked mockup tools (`docs/design/v2-proposals/tools/icons.mjs`, `render.mjs`). Everything tracked lints clean. E2E and the axe pass were not run (they open windows).
- **What breaks on a reskin** (section 5): the Shell contract (one `h1`, `<nav aria-label>` with eight `nav-*` links, `app-header` containing `timer-bar`), the 293 test ids and their roles, about 140 assertion sites on about 115 distinct EN and ZH strings (Appendix B), the regex-parsed `tokens.css` (6-digit hex, exact selectors, three-surface contrast), pinned primitives (`progress-fill`, `ring-arc`, `bar-segment-*`), and the exact-type assertion on `DevicePrefs`.
- **Skin pref** (section 7): 13 existing files plus one new module change (types, schema, three default literals, two appearance files, `main.tsx` and `devTransport.ts` for demo mode, `usePalette.ts`, Settings `General.tsx` and both `settings.json`), 2 tests are pinned to the exact shape (typecheck only), no new IPC channel, no migration mechanism exists for `device.json`. Two zod traps, both verified here: a `.default()` inside the shared `prefsShape` makes every `prefs.update` patch reset the skin; a required field with no default makes every existing `device.json` fail to parse and silently reset all prefs. Put the default only on `DevicePrefsSchema`.
- **Assets** (section 8): vendor fonts and icons into `src/renderer/src/assets/` (no `public/`, `assets/` or `resources/` folder exists yet); Vite hashes CSS `url()` assets into `out/renderer/assets/` (verified: 110 woff2 today). `?raw` and `import.meta.glob(..., { query: '?raw' })` work in Vite SSR (verified through `scripts/lib/load-ts.mjs`), so `gen-assets.mjs` style scripts keep working. `/tmp/iwbam-assets` is ephemeral and holds only one of the pixel fonts. CC BY 3.0 needs attribution and a changes note; `about.creditsIntro` ("No third-party art ... ship") becomes false.
- **Screenshots** (section 9): `npm run shot` only sets route, lang, theme; it cannot reach the running-timer, results or tab states that the review pack shows, and it has no skin option. Real-bridge runs ignore hash lang, theme and skin (prefs win); only `?demo=1` honours them.

中文摘要：

- **现状基线**：类型检查全绿；`npm test` 共 116 个文件、1444 个用例，13 秒全过；`check:i18n`、覆盖率门禁、构建、selftest 都通过。**`npm run lint` 目前是红的**：只有 15 个 `no-undef`，全部来自两个未跟踪的设计工具脚本（`docs/design/v2-proposals/tools/icons.mjs` 与 `render.mjs`），其余已跟踪文件全部干净。E2E 与 axe 实机检查会弹窗，这次没有运行。
- **换皮必碰的契约**：唯一的 `h1`（文字必须是应用标题）、`<nav aria-label="Main navigation">` 里按固定顺序的 8 个 `nav-*` 链接、`app-header` 必须包含 `timer-bar`、293 个测试 id、约 140 处断言、涉及约 115 条不同的中英文文案（附录 B）、按正则解析的 `tokens.css`（只认 6 位十六进制、选择器写法固定、三种底色都要过对比度）、被写死的进度条/圆环 DOM（`progress-fill`、`ring-arc`、`bar-segment-*`），以及 `DevicePrefs` 的精确类型断言。
- **加 `skin` 设置**：要改 13 个现有文件并新增 1 个模块（类型、schema、3 处默认值、2 个 appearance 文件、演示模式用的 `main.tsx` 与 `devTransport.ts`、`usePalette.ts`、设置页 `General.tsx` 和两份 `settings.json`），2 个测试对形状有精确断言（只影响类型检查）；不需要新 IPC 通道；`device.json` 没有迁移机制。两个已用 zod 实测验证的坑：把 `.default()` 放进共享的 `prefsShape` 会让每次 `prefs.update` 都把皮肤重置；字段必填又没默认值，则所有老的 `device.json` 解析失败并静默重置全部设置。默认值只能放在 `DevicePrefsSchema` 上。
- **字体与图标**：package.json 已冻结，只能把字体和 SVG 直接放进仓库（建议 `src/renderer/src/assets/`）；Vite 会把 CSS 里 `url()` 引用的文件哈希后输出到 `out/renderer/assets/`（实测目前 110 个 woff2）。`/tmp/iwbam-assets` 是临时目录，只有 Silkscreen 一个像素字体。CC BY 3.0 要署名并注明已改动；`about.creditsIntro` 里“不含第三方美术”的说法将不再成立。
- **截图**：`npm run shot` 只能指定路由、语言、主题；拍不到“计时中 / 成果页 / 标签页”这些评审包里的状态，也没有皮肤参数；真实桥接模式下哈希里的语言/主题/皮肤会被设置覆盖，只有 `?demo=1` 有效。

## 1. Baseline measured today

| Check | How | Result |
|---|---|---|
| Typecheck | `tsc --noEmit --composite false --incremental false -p tsconfig.{core,node,web,test}.json` | all four exit 0 |
| Unit and component tests | `vitest run --project node --project renderer` (`IWBAM_TASK=map`) | 116 files (77 node, 39 renderer), 1,444 tests passed, 13.1 s |
| i18n parity | `node scripts/check-i18n.mjs` | ok, 19 namespaces |
| Coverage gates | `node scripts/test-dir.mjs --all` | pass; lines 98.1 %, branches 90.6 %; per layer (statement-lines from `coverage-final.json`): core 99.7 %, main 97.1 %, preload 100 %, renderer 97.3 % (3,224 of 3,313), shared 100 % (295) |
| Build | `electron-vite build --outDir .out/<probe>` | 2.3 s; renderer 5.7 MB, 110 `.woff2`, CSS 138 kB, main chunk 572 kB (Vite warns above 500 kB) |
| Selftest | `node scripts/selftest.mjs` | ok, 2.0 s electron run; every SELFTEST line ok, last line `done` ok |
| ESLint | `eslint . --no-cache --max-warnings 0` | **fails**: 15 `no-undef` errors in `docs/design/v2-proposals/tools/icons.mjs` (8) and `render.mjs` (7); `docs/design/` is untracked (`git ls-files docs/design` is empty) |
| Not run | `test:e2e`, `tests/a11y/run-axe.mjs` (open Electron windows), `test:tz`, `test:perf`, `check:bundle`, `pack:*` | unknown today |

I removed what I created (`.out`, `.coverage`, `.cache/vitest/map`); `git status` shows only the pre-existing `?? docs/design/`.

## 2. Gate and config map

### 2.1 npm scripts (`package.json:10-42`)

| Script | What it runs | In `ci.yml` | Notes |
|---|---|---|---|
| `typecheck` | `tsc -b` over `tsconfig.json` refs core, node, web, test | yes | writes gitignored `*.tsbuildinfo` |
| `lint` | `eslint .` (typed rules) | yes | red today because of untracked `docs/design` tools |
| `test` | `vitest run --project node --project renderer` | yes | 13 s |
| `test:dir -- <paths>` | `scripts/test-dir.mjs`: vitest per path, coverage restricted to the path, threshold by longest prefix in `scripts/lib/gates.mjs` | no | the per-task gate of the wave workflow |
| `test:coverage` | `test-dir.mjs --all` (`IWBAM_GATES=all` makes `vitest.config.mts:18` apply glob thresholds) | no | passes |
| `test:tz` | `scripts/run-tz.mjs`: 4 zones over `src/core/{time,plan,progress}` and `tests/tz` | yes | no UI coupling |
| `test:perf` | vitest project `perf` (`*.perf.test.ts`, 2 files) | no | 5x slack budgets |
| `test:e2e` | `scripts/test-e2e.mjs`: isolated build to `.out/<task>-<pid>`, then Playwright, then delete | no (needs a display) | 13 tests in 10 specs |
| `selftest` | `scripts/selftest.mjs`: isolated build, `electron <dir>` with `IWBAM_SELFTEST=1`, 5 s budget | mac and win jobs | main process only |
| `shot -- <route[?query]> <name>` | `scripts/shot.mjs` (section 9) | no | |
| `assets`, `store-art` | `scripts/gen-assets.mjs`, `scripts/gen-store-art.mjs` (section 9) | no | import `visuals/build.ts` through `loadTs` |
| `check:scope -- <paths>` | `scripts/check-scope.mjs`: `tsc` on the four projects plus `eslint --max-warnings 0` on the paths; foreign diagnostics are counted and ignored | no | |
| `check:i18n [-- --ns a,b]` | `scripts/check-i18n.mjs` (section 6) | yes | |
| `check:bundle` | `scripts/check-bundle.mjs`: scans `out/` (forbidden tokens, only `electron` and `steamworks.js` externals in main and preload, sentinel strings) | yes | does not look at fonts or images |
| `build:check` | `scripts/build-check.mjs`: isolated build, asserts `main/index.js`, `preload/index.js`, `renderer/index.html` | no | |
| `export:copy` | `scripts/export-copy.mjs` writes `docs/release/zh-CN-review.csv` | no | rerun after copy changes |
| `verify` | `typecheck && lint && test && build && selftest` | no | fails today on lint |
| `seed-save` | `scripts/seed-save.mjs`: SaveFile plus `device.json` into a user-data dir | no | used by `e2e/support/launch.ts:47-63` |

`.github/workflows/ci.yml` (ubuntu): `typecheck`, `lint`, `test`, `test:tz`, `check:i18n`, `build`, `check:bundle`, `steam:export`. macOS and Windows jobs: `build`, `selftest`, `pack:*`, `pack:verify`. **E2E and the axe pass are not in CI** (`docs/dev/CI.md`: "Playwright E2E needs a display ... and is not in CI yet"). `package.json` has no `format:check`.

### 2.2 vitest (`vitest.config.mts`)

- Alias map and build defines come from `scripts/lib/aliases.mjs` (`@shared`, `@core`, `@main`, `@renderer` = `src/renderer/src`); `cacheDir` is `.cache/vitest/<IWBAM_TASK|x>` (line 24).
- Three projects. `node` (line 35): `tests/**/*.test.ts` and `src/{shared,core,main,preload}/**/*.test.ts`, no setup file. `renderer` (lines 45, 47): `src/renderer/**/*.test.{ts,tsx}`, jsdom, `setupFiles: tests/setup-renderer.ts`. `perf` (line 56): `**/*.perf.test.ts`.
- Coverage (lines 6-19): provider v8, `include src/**/*.{ts,tsx}`, excludes tests, perf tests, `src/main/index.ts`, `src/preload/index.ts`, `src/renderer/src/main.tsx`, `*.d.ts`. Thresholds only when `IWBAM_GATES=all`.
- `tests/global-setup.ts`: `TZ ??= 'UTC'`.
- `tests/setup-renderer.ts`: cleanup after each test (globals are off), jest-dom matchers, a `matchMedia` stub (`matches: false`), no-op `ResizeObserver` and `IntersectionObserver`, `scrollIntoView` mock, a Proxy 2D canvas context that returns no-op functions (lines 41-56; `measureText` returns width 0), a `crypto.randomUUID` fallback. Canvas code therefore executes in tests but draws nothing observable.

### 2.3 Playwright (`playwright.config.ts`, `e2e/support/*`)

`testDir ./e2e`, `timeout 60_000`, `workers 1`, reporter `list`, output `PW_OUTPUT_DIR ?? .pw/default`. `scripts/test-e2e.mjs:10-17` sets `IWBAM_APP_DIR` (the isolated build) and `PW_OUTPUT_DIR`. `e2e/support/launch.ts:66-130` launches Electron with a temp user-data dir (refuses a path containing `IWannaBeAMaster`), `IWBAM_STEAM=mock`, `IWBAM_TIME_SCALE=60`, waits for `html[data-ready="1"]` (30 s, line 97), and on close stops a running timer through the bridge first (lines 104-118). `e2e/support/fixture.ts` adds `run.launch/userData`, failure screenshots, and helpers `nodeId`, `createAi`, `go` (sets `location.hash`), `practiceDay`, `resultsAlways`. `e2e/support/bridge.ts` calls `window.iwbam.invoke`. Bridge calls used by the specs: `core:snapshot`, `core:dispatch` with `mastery.create`, `prefs.update { resultsMode }`, `plan.create`, `timer.start`, `timer.stop`.

### 2.4 ESLint (`eslint.config.mjs`)

| Lines | Rule | Consequence for new code |
|---|---|---|
| 21-32 | ignores `out`, `.out`, `dist`, `dist-steam`, `.coverage`, `.shots`, `.pw`, `.cache`, `node_modules`, `*.tsbuildinfo`; **not** `docs/` | untracked `docs/design/**/*.mjs` is linted |
| 34-41 | `js.recommended`; `tseslint.recommendedTypeChecked` on `*.{ts,tsx,mts}` with `projectService` | typed lint, a full run takes about a minute |
| 43-47 | untyped config for `scripts/**/*.mjs`, `*.mjs`, `*.mts` with `globals.node` | a `.mjs` anywhere else (for example `tests/a11y/run-axe.mjs`) needs `/* global process, console, ... */` (it has one on line 1); `document`, `window`, `axe` used inside `page.evaluate` also need declaring |
| 49-57 | `no-unused-vars` with `^_` ignore pattern | |
| 59-87 | `src/core/**` and `src/shared/**` (non-test): no `node:*`, `electron`, `fs`, `path`, `os`, `child_process`; no `react`, `react-dom`; no `@main`, `@renderer` or `**/renderer/**`; no `Date.now()`, argument-less `new Date()`, `Math.random()` | a `skins.ts` list in shared must be pure |
| 89-95 | tests in core and shared keep the layer boundary | |
| 97-100 | main and preload never import the renderer | |
| 102-109 | renderer: no `node:*` or `electron`; no `@main`, `@main/*`, **`**/main/**`** | do not name a renderer directory `main` |
| 110-113 | `eslint-plugin-react-hooks` 7.1.1 `recommended` on the renderer: includes the compiler rules `refs`, `purity`, `set-state-in-effect`, `immutability`, `globals`, `static-components`, `use-memo`, `preserve-manual-memoization`, `incompatible-library`, `error-boundaries`, `set-state-in-render`, `unsupported-syntax` | canvas and sprite code: no ref reads or `Math.random()` during render; seed an rng (`R/feel/rng.ts`) |
| 115-122 | node globals for `src/main/**/*.ts`, `src/preload/**/*.ts`, `tests/**/*.ts`, `*.mts`, `playwright.config.ts` | |
| 124-128 | **`max-lines` 450, skipping blanks and comments**, on `src/**/*.{ts,tsx}` except tests, `tests/**` and `e2e/**` | README says "about 400" by convention. Closest files today (my count of effective lines): `src/main/persistence/repository.ts` **446**, `src/main/timer/service.ts` 405, `src/main/selftest.ts` 400, `src/shared/schema.ts` 393, `R/visuals/TreeGraph.tsx` 369, `R/features/timer/TimerBar.tsx` 338 (365 raw). A generated icon-path module is fine as long as it is one entry per line |

Prettier (`.prettierrc.json`): no semicolons, single quotes, width 100, no trailing commas. `npm run format` (line 17) rewrites `{src,tests,scripts,e2e,steam}/**/*.{ts,tsx,mjs,mts,json,css,html}` and root configs, so any generated file must already be Prettier-clean or `format` will keep producing diffs. `.editorconfig`: 2 spaces, LF, final newline.

### 2.5 TypeScript and aliases

`tsconfig.json` references four projects. `core` (`src/core`, `src/shared`, `types: []`, lib ES2023 only, no DOM), `node` (main, preload, shared, core, `electron.vite.config.mts`, `scripts/lib/aliases.mjs`, `allowJs`), `web` (`src/renderer/src`, shared, core, `types: ["vite/client"]`, `jsx: react-jsx`, DOM libs) and `test` (`tests`, `e2e`, configs, `scripts/*.mjs`, all of `src/**`, `types: ["node","vite/client"]`). All `strict`, `verbatimModuleSyntax`, `isolatedModules`. `resolveJsonModule` is not set: import data as `.ts`, or through `import.meta.glob`, never `import x from './x.json'` in TS. The `paths` blocks must equal `aliasPaths` in `scripts/lib/aliases.mjs:22-27` (`tests/smoke.test.ts:23-35` compares), so **no new alias** (`@skins` etc.) can be added.

`vite/client` types exist only in the web and test projects. `?raw`, `?url`, `*.svg`, `import.meta.glob` therefore type-check only inside `src/renderer/src` (and tests), never in `src/shared`, `src/core` or `src/main`.

### 2.6 Coverage thresholds (`scripts/lib/gates.mjs:2-8`)

`src/core` and `src/shared`: lines 90, branches 85. `src/main` and `src/preload`: lines 80. `src/renderer`: lines 60. `tests/` and `scripts/` have no gate. `test:dir -- <dir>` applies the longest matching prefix to the directory alone, so a new folder such as `R/skins/pixel` must reach 60 % lines by itself when somebody runs `test:dir` on it. `src/shared` is at 100 % over only 295 statement-lines, so roughly 30 untested lines would break its 90 % gate: every new shared function needs a test.

### 2.7 Frozen files and workflow rules (README conventions 1-8, PLAN 12.0)

Frozen after wave 1: `package.json`, the lockfile, `tsconfig*.json`, `eslint.config.mjs`, `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `scripts/lib/aliases.mjs`. Contract files in `src/shared` change only additively and are logged in `docs/dev/contract-log/<task>.md` (examples: `T22.md`, `T14a.md`). In a parallel wave, judge only your own paths with `check:scope` and `test:dir`; do not run `build`, `pack:*`, `dist:*`, `format`, `clean`, `verify`, `typecheck`, `lint`, `test:coverage`, `eslint --fix`, `--cache`, or repo-wide prettier. Set `IWBAM_TASK=<id>` to name `.out/<id>-<pid>`, `.coverage/<id>`, `.shots/<id>`, `.pw/<id>`, `.cache/vitest/<id>`. macOS has no `timeout` command. PLAN 12.0 rule 4 ("no edits to `ui/` or `styles/`") was a wave-time ownership rule for feature tasks; the reskin has to edit both.

### 2.8 Gotchas found while mapping

1. **`tests/a11y/switch.boundary.test.tsx` never runs.** The node project only collects `tests/**/*.test.ts`; the renderer project only collects `src/renderer/**`. `vitest list` shows no such file. The only live guard of `Switch`'s `border-line-strong` is the source regex in `tests/a11y/control-boundary.contrast.test.ts:59-74`. New tests under `tests/` must be `.ts` (use `createElement`, `// @vitest-environment jsdom`, `import '../setup-renderer'`, as `tests/integration/*.test.ts` do).
2. **Lint is red on untracked files.** If `docs/design/` is committed as is, CI's `lint` job fails. Fix without touching the frozen eslint config: add `/* global process, console, document, window */` headers to the two tools, or move them under `scripts/` (still needs `document` and `window` declared for the `page.evaluate` bodies).
3. **Two tests read the real `index.html`**: `tests/smoke.test.ts:56-62` (the CSP meta tag must equal the string at :20-21 exactly) and `src/main/app/security.test.ts:14,34` (`checkCsp` on the shipped file: `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `script-src` with `'self'` and no `'unsafe-eval'`). Any new `<script>`, font or image source needs the CSP and both tests considered.
4. **Idle CPU has no automated gate.** The budget (under 3 %) is measured by hand with `ps` (`docs/dev/PERF.md`); `*.perf.test.ts` cover layout and stats only.
5. **`electron-builder.yml` is not frozen but is packaging-critical**; changes need `pack:verify`.
6. **Vitest `renderer` project has a setup file, `node` has none**: tests that render React from `tests/` must import the setup themselves.

## 3. Test inventory

### 3.1 By layer

| Layer | Files | Notes |
|---|---|---|
| `src/core/**` | 37 collected | pure, unaffected by a reskin (`stats.perf.test.ts` is a 38th file in the `perf` project) |
| `src/shared/**` | 3: `contract.test.ts`, `tables.test.ts`, `i18n/i18n.test.ts` | `contract.test.ts` pins `DevicePrefs` (section 7) |
| `src/main/**`, `src/preload/**` | 24 + 1 | persistence tests seed `device.json` with `defaultPrefs()`, so they follow the default automatically |
| `src/renderer/**` | 39 collected (`visuals/layout.perf.test.ts` is in the `perf` project) | the reskin surface, section 3.4 |
| `tests/` | 12 collected + 1 orphan (`a11y/switch.boundary.test.tsx`) | section 3.3 |
| `e2e/` | 10 specs, 13 tests | section 3.2 |

Total collected by `npm test`: 37 + 3 + 24 + 1 + 39 + 12 = 116 files.

### 3.2 E2E: every selector used

| Spec | Selectors and assertions (file:line) |
|---|---|
| `boot.spec.ts` | `page.locator('h1')` `toHaveText('I Wanna Be A Master')` (:20): exactly one `h1` on the page, exact text. CSP test writes `renderer/eval-probe.js` into `IWBAM_APP_DIR` and loads it (:30-39). |
| `smoke.spec.ts` | `app-header` visible (:18); `html[data-ready]` equals `1` (:19). |
| `first-run.spec.ts` | `onboarding-name` visible and `fill('AI')` (:18-19); clicks `onboarding-template-ai`, `onboarding-plant`, `onboarding-skip`, `first-start` (:20-23); `timer-elapsed` visible (:25). Budget: at most 6 clicks and 90 s (:5-6, :29-30), currently 4 clicks. |
| `timer-results.spec.ts` | `timer-elapsed` (:20-21); `waitForTimeout(4000)`; click `timer-stop` (:23); `results-screen`, `results-line` visible (:25-26). |
| `plan.spec.ts` | `today-plan`, `plan-block-<id>`, `plan-start-<id>` (:25-27); `timer-elapsed` (:28); `waitForTimeout(16000)`; `timer-stop` (:32); `results-screen`, `results-plan` visible and **exact text** `Today's plan: 1 of 1 blocks done` (:33-35). |
| `hours100.spec.ts` | `manual-entry-open` `.first()`, `manual-entry-dialog`, `manual-entry-save` (:14-16); `rank-up-dialog` containing `[data-kind="rankUp"][data-beat^="rankUp:"]` (:20-22, 15 s). |
| `locale.spec.ts` | `nav-settings` `innerText` (:11), differs after switching and matches `/[一-鿿]/` (:15-16); `settings-language` `selectOption('zh-CN')` (:12; native `<select>`); `html[lang]` (:14, :22). |
| `data.spec.ts` | `export-json` click (:20); `toast` first visible (:21); `import-file` `setInputFiles` (:37); `toast` with `/Imported .* 10 sessions/` (:39, key `settings:settings.data.imported`). |
| `recovery.spec.ts` | `timer-elapsed` (:15), `timer-recovered` visible then count 0 (:24, :28), `recovered-ok` click (:27), `app-header` (:42). |
| `typing.spec.ts` | `node-row-<id>` click (:14), `node-title` `toHaveValue` (:16, :20), `keyboard.insertText` (:19), `node-row-<id>` `toContainText('线性代数')` (:29). |
| `support/launch.ts` | `recovered-ok`, `slept-ok`, `missing-dismiss` (dismiss loop, :23-39), `html[data-ready="1"]` (:97). |

Routes are driven by setting `location.hash` (`go`, `typing.spec.ts:11`), so route names `home`, `settings`, `log`, `mastery/<id>` are part of the contract. Playwright `click()` waits for actionability: decorative canvases or overlays above buttons must be `pointer-events: none` or the click times out.

### 3.3 `tests/` (non-colocated)

| File | Pins | Lines |
|---|---|---|
| `smoke.test.ts` | aliases mirror tsconfig (23-35); package.json has no `type`, no inline `VAR=`, only existing script files (37-54); `index.html` CSP meta tag verbatim (56-62, const at 20-21); build constants (64-77); gate lookup and selftest parser (79-100); **`App` renders one `heading level 1` whose `textContent` is exactly `I Wanna Be A Master`, then `html[data-ready]` is `1`** (107-120); selftest stream (121-127) | 128 |
| `copy-lint.test.ts` + `i18n/copyLint.ts` | ban lists and zh glossary over every locale file; `docs/dev/copy-deck.md` must not contain the forbidden zh variants | 24 + 109 |
| `i18n/i18n.test.ts` | real locale parity via `checkLocales`; `common.json` and `nav.json` exist in both; **`nav` has the eight sidebar routes** (34-50); checker unit tests; lint unit tests | 140 |
| `a11y/tokens.contrast.test.ts` | A11Y-01, section 4.6 | 83 |
| `a11y/control-boundary.contrast.test.ts` | A11Y-04, section 4.6 | 80 |
| `a11y/screens.axe.test.ts` | A11Y-02: real `Shell` and `defaultRoutes`, demo world, six routes x en and zh-CN; waits for `page-loading` to vanish, `main` to have children, `page-<name>`; no `error-boundary`; jsdom axe with colour contrast off | 53 |
| `a11y/run-axe.mjs` | **manual**, real Chromium axe with colour contrast on: 6 routes x 2 langs x 2 themes = 24 launches at 1280x800, hash `#/<route>?demo=1&lang=&theme=`, `reducedMotion: 'reduce'`; fails if `html.dataset.theme !== theme` or `html.lang !== lang` or zero contrast nodes were checked (lines 88-92); needs `main > *` and `[data-testid=page-*]` (56-57); PAGE_ID map at 20-27 | 112 |
| `a11y/switch.boundary.test.tsx` | orphan (2.8 item 1) | 13 |
| `integration/firstrun.test.ts` | INT-01: empty profile, hash must become `#/onboarding`, then `onboarding-plant`, `onboarding-skip`, `first-start`, timer running, `page-home`; 35 simulated minutes, `timer-stop`, hash `^#/results`, `results-screen`, no `error-boundary` | 44 |
| `integration/routes.test.ts` | INT-02: 13 routes (`home`, `mastery/demo-m1`, `plan`, `masteries`, `achievements`, `stats`, `log`, `benchmarks`, `settings`, `honest`, `about`, `onboarding`, `results`) x en and zh-CN inside the real Shell; `main` has children; no `page-loading`; no `error-boundary`; **rendered text must not match `/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/`** (line 53, raw i18n keys leaking) | 59 |
| `seed/seed-save.test.ts` | SEED-01..04; **line 39-40 parses the seeded `device.json` with `DevicePrefsSchema`** | 65 |
| `scripts/export-copy.test.ts`, `load-ts.test.ts` | CSV has every locale key, 111 achievement names and descriptions (60-75); `loadTs` resolves aliases in a plain node process | 85, 14 |
| `tz/tz.test.ts`, `global-setup.ts`, `setup-renderer.ts` | infra | |
| `fixtures/saves/save-v1.json`, `fixtures/timelines/*.json` | frozen fixtures | |

### 3.4 Renderer colocated tests: coupling matrix

Counts are literal occurrences of `getBy/queryBy/findBy` test-id queries, role queries, text and label queries, and text-content assertions.

| File | Lines | ids | roles | text/label | textContent |
|---|---:|---:|---:|---:|---:|
| `features/plan/plan.test.tsx` | 406 | 39 | 4 | 8 | 12 |
| `features/settings/settings.test.tsx` | 357 | 33 | 3 | 6 | 9 |
| `features/timer/tbar.test.tsx` | 381 | 20 | 12 | 3 | 13 |
| `ui/primitives.test.tsx` | 236 | 9 | 13 | 18 | 6 |
| `features/benchmarks/benchmarks.test.tsx` | 283 | 12 | 7 | 8 | 13 |
| `features/mastery/mastery.panel.test.tsx` | 304 | 25 | 4 | 5 | 5 |
| `ui/inputs.test.tsx` | 297 | 4 | 15 | 8 | 12 |
| `features/achievements/achievements.test.tsx` | 151 | 16 | 2 | 2 | 12 |
| `features/home/home.test.tsx` | 242 | 22 | 2 | 3 | 5 |
| `features/onboarding/onboarding.test.tsx` | 286 | 19 | 1 | 7 | 5 |
| `data/data.hooks.test.tsx` | 239 | 18 | 0 | 5 | 7 |
| `features/log/log.test.tsx` | 322 | 16 | 0 | 2 | 12 |
| `app/app.test.tsx` | 170 | 12 | 3 | 5 | 3 |
| `features/celebrations/celebrations.test.tsx` | 354 | 7 | 4 | 0 | 12 |
| `ui/overlays.test.tsx` | 188 | 6 | 3 | 13 | 1 |
| `features/honest/honest.test.tsx` | 115 | 9 | 0 | 0 | 11 |
| `features/results/results.test.tsx` | 102 | 7 | 2 | 1 | 10 |
| `features/mastery/mastery.outline.test.tsx` | 166 | 16 | 0 | 0 | 3 |
| `features/mastery/mastery.views.test.tsx` | 86 | 4 | 11 | 1 | 3 |
| `features/stats/stats.test.tsx` | 147 | 15 | 1 | 0 | 3 |
| `visuals/components.test.tsx`, `visuals/treeGraph.test.tsx` | 208, 149 | 1, 2 | 16, 12 | 0 | 1, 3 |
| `features/masteries/masteries.test.tsx` | 87 | 10 | 2 | 0 | 3 |
| `app/router.test.tsx`, `app/shortcuts.test.tsx` | 110, 129 | 0, 5 | 0, 3 | 11, 1 | 2, 1 |
| `features/about/about.test.tsx`, `feel/prt.test.tsx` | 36, 135 | 3, 3 | 1, 0 | 0 | 1, 2 |

No snapshot assertions exist anywhere (`toMatchSnapshot` and inline snapshots: zero). Structure-coupled assertions are listed in section 4.3.

Pure tests that a reskin does not touch unless the module itself changes: `visuals/{bonsai,medal,mosaic,layout,graphModel}.test.ts`, `layout.perf.test.ts`, `audio/aud.test.ts`, `data/data.{rollover,transport,mirror}.test.ts` (except the prefs literal), `ui/parseDuration.test.ts`, `features/log/reason.test.ts`, `dev/dev.memory.test.ts`.

## 4. Contracts a reskin must keep, or change in lockstep with the tests

### 4.1 Shell and landmarks

- **One `<h1>`.** `R/app/Shell.tsx:37` renders `t('common:app.title')`. Pinned by `tests/smoke.test.ts:117-118` (`textContent` exactly `I Wanna Be A Master`: no child text, no spaces), `R/app/app.test.tsx:122` (zh `我想成为大师`), `e2e/boot.spec.ts:20` (`locator('h1')` must resolve to a single element). A visually hidden (`sr-only`) `h1` satisfies all three and axe `page-has-heading-one`. Pages use `h2` for the page title and `h3` for sections; keep it that way so no second `h1` appears.
- **`<nav aria-label="Main navigation">`** (`nav:nav.label`) holding exactly eight `<a>` with `data-testid="nav-<route>"` in the order home, plan, masteries, achievements, stats, benchmarks, log, settings (`app.test.tsx:28-48`, `tests/i18n/i18n.test.ts:34-50`), `href="#/<route>"` (:45), `aria-current="page"` on the active link (:46) and on `nav-masteries` while on `mastery/:id` (:72). `NAV_ITEMS` stays exported with a `route` field (`Shell.tsx:19-28`, test :44); its `Icon` type is `ComponentType<{ size?: number }>`. The link's `textContent` must equal the label (`app.test.tsx:73` expects `计划`; `e2e/locale.spec.ts:11-16` compares and matches CJK): no hotkey digit, no decorative text in the `<a>`. No other link may sit in the nav.
- **`app-header`** must contain `timer-bar`, `celebration-host` and the header-slot content (`app.test.tsx:60-64`); `header-slots`, `dialog-hosts` (:97-98) and `toast-region` (:65) exist. `app-header` is also required on all 13 routes (`shortcuts.test.tsx:99`) and by e2e (`smoke.spec.ts:18`, `recovery.spec.ts:42`). If the timer moves to a bottom bar, one landmark can wrap HUD and bar (CSS grid keeps the visual layout) or `app.test.tsx:60-64` is edited in the same change. Slots are discovered by `import.meta.glob('../features/*/header.tsx')` and `host.tsx` (`R/app/hosts.tsx:6-11`), sorted by path, so a new HUD widget can arrive as `features/<x>/header.tsx` without editing the Shell.
- **`<main>`** holds the routed page and has children on every route (`tests/integration/routes.test.ts:46`, `tests/a11y/screens.axe.test.ts:40`, `shortcuts.test.tsx:101` wants non-empty text, `run-axe.mjs:56` waits for `main > *`). One error boundary per route (`Shell.tsx:100-103`, `error-boundary`).
- **`page-loading`**: `role="status"`, text contains `Loading` (`R/app/router.tsx:15-22`, `shortcuts.test.tsx:123`).
- **Page ids**: `page-about`, `-achievements`, `-benchmarks`, `-home`, `-honest`, `-log`, `-masteries`, `-mastery`, `-onboarding`, `-plan`, `-settings`, `-stats`, and `results-screen`. The axe tests use `page-home`, `-plan`, `-mastery`, `-log`, `-achievements`, `-settings` (`screens.axe.test.ts:13-20`, `run-axe.mjs:20-27`).
- **Routes**: `ROUTE_PATTERNS` (`router.tsx:24-38`, 13 entries) must equal the keys of `defaultRoutes` (`app.test.tsx:125-127`); `routes.test.ts:12-26` keeps its own list. A new route means editing all three.
- **Dialog markup**: portal on `document.body`, the scrim is the **direct parent** of `role="dialog"` (`overlays.test.tsx:66`; `R/ui/Dialog.tsx:78-114`), `aria-modal`, a close button named `Close dialog`, Escape ignored while composing (`overlays.test.tsx:61-62`).
- **Global keys**: Space toggles the timer unless a field, button, link or tab has focus or an `aria-modal` element exists (`shortcuts.test.tsx:22-52`; handler `TimerBar.tsx:180-190`); Cmd/Ctrl+N adds a node (`:54-69`; `Workspace.tsx:59-73`). The spec's menu keys (arrows, Enter, 1-8) must not steal these.
- **`<html>` attributes**: `lang`, `data-theme` (absent for system), `data-reduce-motion`, `--ui-scale`, `data-ready="1"` once the first route has rendered and `document.fonts.ready` resolved (`R/App.tsx:29-39`, `R/app/appearance.ts:22-29`). `run-axe.mjs:88-92` fails when `html.dataset.theme` differs from the requested theme, so keep `data-theme` meaningful even if the main skin is dark only.

### 4.2 Test-id contract

PLAN 10 lists the binding ids: `nav-<route>`, `timer-start|pause|stop|elapsed`, `mastery-card-<id>`, `node-row-<id>`, `node-add`, `manual-entry-open|save`, `achievement-toast`, `rank-up-dialog`, `results-screen`, `benchmark-add`, `settings-language`, `onboarding-template-<id>`, `today-plan`, `plan-add`, `plan-block-<id>`, `plan-start-<id>`, `plan-done-<id>`, `plan-editor-save`, `schedule-this`; README convention 7 repeats it. Tests query 293 distinct id strings or patterns (Appendix A). Components define about 300 (`data-testid` or `testId=` props).

1. Keep each id on the same semantic element, on the same page.
2. Highest risk (e2e): `nav-settings`, `settings-language`, `onboarding-name|template-ai|plant|skip`, `first-start`, `timer-elapsed|stop|recovered`, `recovered-ok`, `slept-ok`, `missing-dismiss`, `results-screen|line|plan`, `today-plan`, `plan-block-*`, `plan-start-*`, `manual-entry-open|dialog|save`, `rank-up-dialog`, `node-row-*`, `node-title`, `export-json`, `import-file`, `toast`, `app-header`.
3. **Reserved prefixes** (regex queries): `/^plan-block-/` (`home.test.tsx:153`), `/^achievement-/` (`achievements.test.tsx:25`), `/^sync-/` (:69). A new id that starts with one of them inside those scopes changes counts and order checks.
4. **Multiplicity**: `rest-pip` appears exactly `RULES.restTokens.cap` (3) times per rendered page or badge (`home.test.tsx:64,71`); `progress-fill` is a single-match query; some tests use `getAllByTestId('toast').at(-1)`.
5. **Data attributes**: `data-state` on `steam-dot` with values `mock`, `ok`, `down` (`settings.test.tsx:302-306`); `data-hatched` plus inline `width` on `bar-segment-*` (`primitives.test.tsx:53-54`, `mastery.panel.test.tsx:203`); `data-badge` on `log-badge-*` (`log.test.tsx:212`); `data-kind`, `data-beat`, `data-tier`, `data-gold`, `data-presentation` on celebration beats (`hours100.spec.ts:21`, `celebrations.test.tsx:178-214`); `aria-pressed` on `onboarding-template-*` (`onboarding.test.tsx:45,78,276`); `aria-expanded` on `ladder-*-toggle` (`achievements.test.tsx:43`).

### 4.3 Roles, names and structure that tests query

- Headings by name: `Settings` and `设置` (`settings.test.tsx:65-67,354`), `致谢` (`about.test.tsx:24`), `统计` (`stats.test.tsx:123`), `Archived` (`masteries.test.tsx:57-61`); the `???` heading of a hidden achievement (`achievements.test.tsx:77`); benchmark titles as headings inside an `li` (`benchmarks.test.tsx:53`, `closest('li')`).
- Links: `Back to Masteries` to `#/masteries` (`mastery.views.test.tsx:18`), a link matching `/honest page/` to `#/honest` (`achievements.test.tsx:130`).
- Tabs `Outline | Graph | Mosaic` and `大纲 | 导图 | 小时方格` (`mastery.views.test.tsx:27,43,65-67`); arrow, Home and End keys (`primitives.test.tsx:80-96`).
- Trees: `tree` named `Goal graph`, `treeitem` names (`mastery.views.test.tsx:28-29`, `treeGraph.test.tsx:31,69-90`); the Outline is an ARIA tree with Arrow, Home, End, Enter, Delete and Escape (`mastery.panel.test.tsx:80-122`).
- Progress: `progressbar` named `Today`, `Countdown progress` (`tbar.test.tsx:133,364`); `aria-valuenow` as a raw number (`home.test.tsx:170`; `results.test.tsx:43` equals `6420`, seconds); zh labels `^.+：已完成 .+$` with no `: ` or `, ` (`home.test.tsx:209-221`).
- Images: Ring `15 of 60 min` (`primitives.test.tsx:40`), `57 min of 30 min` (`results.test.tsx:44`), HatchedBar label containing `Unplanned 10` (:56), `Benchmark: First 100` (`mastery.panel.test.tsx:285`), `Rank sigil`, `Chain flame` and the medal name (`celebrations.test.tsx:112-130`), `Hour mosaic, N credited hours` (`mastery.views.test.tsx:57`); a reduced-motion text beat must contain no `img` (`celebrations.test.tsx:215`) and no `canvas` (:203).
- Tables: `Goals with practice and target`, `Credited hours by top-level goal`; `rowheader` with a next sibling (`components.test.tsx:44`); a `role="region"` with `aria-label` around the stats tables (`stats.test.tsx:136-138`); `tbody tr` counts 28 and 2 (:69-71); `what-ifs` has 5 `li` (:108).
- Other roles: `switch` named `Quiet` (`primitives.test.tsx:104`), `combobox`/`listbox`/`option` (`inputs.test.tsx:242-291`, `tbar.test.tsx:48,189-209`), `alert` (`inputs.test.tsx:130-184`, `benchmarks.test.tsx:63`, `onboarding.test.tsx:243`), `tooltip` with `aria-describedby` (`primitives.test.tsx:145-154`).
- Native controls: `Select` and the duration unit are native `<select>` (RTL `selectOptions`, Playwright `selectOption` in `locale.spec.ts:12`); date and time inputs are native (`plan.test.tsx:69,85`). `shell-ui.md` R3 makes the same point.
- Other attributes: `toHaveAccessibleDescription(/archived/i)` on a disabled `plan-start-*` (`home.test.tsx:204`); `timer-elapsed` has no `aria-live` (`tbar.test.tsx:82`); `live-polite` announces `N minutes of practice` once per minute (`tbar.test.tsx:81-110`); `steam-dot` accessible name `Steam: not connected` (`settings.test.tsx:307`).
- DOM relationships: `about-credits` has exactly `CREDITS.length` children (`about.test.tsx:16`); `dialog.parentElement` is the scrim.
- Inline styles and math: `progress-fill.style.width` `50%`/`100%`/`0%`, `bar-segment-*` `75%`, `ring-arc` `stroke-dasharray` and `stroke-dashoffset` equal to `c * 0.75` (`primitives.test.tsx:25-54`); the reduced-motion card's `style.animationDuration` is `150ms` (`celebrations.test.tsx:199`); `--ui-scale` clamps to 0.8 and 2 (`app.test.tsx:147,151`).
- **Single-match hazards** (`getByText` throws on duplicates): `getByText('今日计划')`, `getByText('已计划')` (`home.test.tsx:230-231`), `getByText('Discovery')` (`achievements.test.tsx:131`), `getByText('连续练习')` (:147), `getByText('我想成为')` and `getByText('大师')` (`onboarding.test.tsx:272-273`; rank 11 is also called 大师, so a rank teaser on the onboarding page would duplicate it), `findByText('Prior experience updated.')`. A HUD or window title that repeats a pinned string inside the same render root breaks them.

The sibling `shell-ui.md` section 15 and `pages-a.md` Appendix B list the same pins from the component side.

### 4.4 Copy contract

About 140 assertion sites (about 115 distinct EN and ZH strings) are bound to locale keys; Appendix B lists them with test lines. Rules: do not change the value of a pinned key without editing its test in the same commit; put new vocabulary (Level, Quest log, Tent, Campfire, Items) into new keys; `results:plan.today` is pinned exactly by `e2e/plan.spec.ts:35` (`Today's plan: 1 of 1 blocks done`), so "Quest log" can only be a decorative window title, not a replacement for that sentence or for `home:home.plan.heading` (zh `今日计划`, `home.test.tsx:230`).

### 4.5 Formats

`clock()` in `R/features/timer/format.ts:5-11` gives `MM:SS`, or `H:MM:SS` from one hour; tests pin `10:00`, `01:30`, `05:00`, `06:00` (`tbar.test.tsx:64,111,132,346,349`). Duration echo strings (`= 6,000 min = 100 h`, `= 90 分钟 = 1 小时 30 分钟`: `inputs.test.tsx:48-109`), `1 h to 1 h 47 min` (`results.test.tsx:42`), Log row times `00:30` and `00:00` (`log.test.tsx:262,292`), grouping `10,000 h`, `1,000 h`, `1,500 h`, zh `1,000 小时` (`onboarding.test.tsx:47-49,277`), date `Feb 3, 2001` (`celebrations.test.tsx:169`). "Clearer numbers" should be a font, size and spacing change, not a format change.

### 4.6 Tokens and CSS

- `tests/a11y/tokens.contrast.test.ts:6-19` and `control-boundary.contrast.test.ts:8-19` read `R/styles/tokens.css` with `css.indexOf(selector + ' {')`, cut at the **first** `}`, and accept only `--name: #rrggbb;` (`/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g`). Selectors must read exactly `:root`, `:root[data-theme='dark']` (single quotes, one space before the brace) and, for the media mirror, `:root:not([data-theme='light'])`. No nested braces. A colour written as `rgb()`, `oklch()` or 3-digit hex is invisible to the tests, and a missing required name throws `missing token`.
- Required names: `paper`, `paper-raised`, `paper-sunken`, `ink`, `ink-soft`, `line`, `line-strong`, `accent`, `accent-ink`, `jade`, `jade-ink`, `danger`, `focus`.
- Assertions per theme (light is `:root`; dark is `:root` overlaid with the dark block), each on all three surfaces: `ink`, `ink-soft`, `accent`, `danger`, `jade-ink` >= 4.5; `focus`, `jade`, `line-strong` >= 3; `accent-ink` on `accent` >= 4.5; boundary tokens `line-strong`, `ink`, `accent`, `danger` >= 3; `line` on `paper` must stay **below** 3; the media dark block equals the data-theme dark block key by key (`tokens.contrast.test.ts:44-46`).
- **Pixel Quest palette against these tests** (my computation, repo formula). Surfaces Void `#1A1C2C` / Navy `#29366F`: silver `#94B0C2` 7.42 / 5.00, yellow `#FFCD75` 11.43 / 7.69, cyan `#73EFF7` 12.37 / 8.33, lime `#A7F070` 12.31 / 8.29, white 15.32 / 10.31 pass 4.5 on both. Orange `#EF7D57` 6.21 / **4.18**, green `#38B764` 6.52 / **4.39**, red `#B13E53` **2.96 / 1.99**, blue `#3B5DC9` **2.88 / 1.94**, slate `#566C86` **3.12 / 2.10** fail. If Navy is `paper-raised`, then `accent`, `danger` and `jade-ink` must come from the light family (yellow, cyan, lime, a salmon for danger); red and orange stay sprite-only, as the spec says. `shell-ui.md` R5 reaches the same result and proposes `#FFA38A` for danger.
- `control-boundary.contrast.test.ts:58-74`: nine files must contain no `border-line` that is not followed by `-` or a word character: `R/ui/{Button,ComboBox,DurationField,ConfirmDialog,ErrorBoundary,Field,Select,Switch}.tsx` and `R/features/mastery/DeleteNodeDialog.tsx`; a missing file throws. `:76-79`: `R/features/mastery/NodePanel.tsx` must match `/node-color-[\s\S]{0,200}border-line-strong/`.
- Per-skin blocks are invisible to these tests unless they are generalised: a helper in `tests/a11y/` that is **not** named `*.test.ts` (so vitest does not collect it) can loop over every `:root[data-skin='x']` block, merge it over `:root`, and run the same ratios. Use exactly the formatting the parser expects.
- Put the main design in `:root` so the first paint is right: `body { background: var(--paper) }` (`base.css:9-12`) paints before React applies attributes, because `applyAppearance` runs in `useEffect` (`R/App.tsx:26`), not before paint.
- Cascade: `R/styles/index.css:1-3` imports Tailwind first; Tailwind v4 puts its output in cascade layers (the built CSS has `@layer theme`, `base`, `components`, `properties`, `utilities`, while `tokens.css` and `base.css` come out un-layered, e.g. `:root{--paper:#f6f1e7;...}`), so un-layered skin CSS beats utilities whatever the order or specificity. Colour utilities read variables (`@theme` maps `--color-paper` to `var(--paper)` and so on, `index.css:5-31`), so a skin that only redefines variables is predictable; structural overrides (radius, borders, shadows) should sit in a layer or be written knowing they win. `tokens.css:32-33` and `index.css:28-29` both declare the font stacks.

### 4.7 Modules that tests import directly

Do not rename, move or delete without updating the tests (full list in Appendix C): `R/App`, `R/app/{Shell (NAV_ITEMS, Shell), router, routes, appearance, hosts, i18n, i18n-glob, providers, test-utils}`, `R/data/{testing, index, core, mirror, appearance, rollover, transport}`, every `features/*/index`, `home/header`, `settings/header`, `*/host`, `mastery/{Workspace, TitleInput, testkit}`, `onboarding/{Planting (Planting, PLANTING_MS), templates}`, `achievements/model`, `timer/{TimerBar, Prompts}`, `celebrations/{CelebrationHost, session, audio, testkit}`, `about/credits`, each `R/ui/*` primitive, `R/visuals/{index (Bonsai, Flame, HourMosaic, Medal, RankSigil, TreeGraph), palette, bonsai, medal, sigil, flame, mosaic, treeLayout, graphModel, digits}`, `R/feel/{Confetti, particles, rng, useReducedMotion}`. `gen-assets.mjs` and `gen-store-art.mjs` also import `visuals/build.ts` exports `PAPER_PALETTE`, `buildMedal`, `buildSigil`, `buildBonsai`, `layoutBonsai`, `buildFlame`, `GLYPHS` (`R/visuals/build.ts:1-8`), and `gen-assets.mjs` imports `getDefinitions` from `src/shared/achievements.ts`.

## 5. Tests likely to break, ranked, with the way to keep them green

"Certain" means any version of the described change trips it; "likely" means only some designs do.

| # | Test (file:lines) | Breaks when | Keep it green by |
|---|---|---|---|
| 1 | `R/app/app.test.tsx` SHL-01, APP-01, APP-02 (28-66, 109-127, 142-152) | nav links, order, hrefs, `aria-current`, label text; header no longer containing `timer-bar`/`celebration-host`; h1 text; `applyAppearance` called with a literal that lacks a new required field | section 4.1; make `Appearance.skin` optional or update the literal at :144 and :148; wrap HUD and bottom bar in the `app-header` landmark or edit :60-64 |
| 2 | `tests/smoke.test.ts` (20-21, 56-62, 107-120) | CSP string edited in `index.html`; h1 text or count | do not touch the CSP; one h1 |
| 3 | `R/app/shortcuts.test.tsx` SHL-02..06 | `app-header` missing on a route; `timer-node` or `timer-pause` moved out of reach; menu keys intercepting Space; `main` empty; loading text | section 4.1 |
| 4 | `tests/integration/routes.test.ts` INT-02, `tests/a11y/screens.axe.test.ts` A11Y-02 | any page throws in the real Shell, either language; raw i18n key in the text (the regex `/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/` also hits copy like `a.b.c`); axe violations from new chrome (unnamed controls, duplicate ids, landmark problems) | add both languages for every key; give every pixel widget an accessible name or `aria-hidden`; run these two first after each page change |
| 5 | `tests/integration/firstrun.test.ts` INT-01 | onboarding flow gains a step before `onboarding-plant`; hash expectations (`#/onboarding`, `#/home`, `#/results`) | keep the redirect and the four-click path; e2e budget is 6 clicks (`first-run.spec.ts:5`), so a "choose your hero or skin" step can add at most two |
| 6 | `tests/a11y/tokens.contrast.test.ts`, `control-boundary.contrast.test.ts` | token format, names or contrast (section 4.6) | keep format and names; give danger, accent and jade-ink light values; keep `border-line` out of the nine files |
| 7 | `R/ui/primitives.test.tsx` | `ProgressBar`, `Ring`, `HatchedBar` rebuilt as pips or dots (`progress-fill`, `ring-arc`, `bar-segment-*`, inline widths, `data-hatched`); `Tabs`, `Tooltip`, `Toast`, `EmptyState`, `ErrorBoundary` text | add the 33-pip XP bar, horizon blocks and dotted day ring as **new** components that wrap or hide the old elements; restyle the old ones with CSS only (`shell-ui.md` R4) |
| 8 | `R/ui/inputs.test.tsx`, `R/ui/overlays.test.tsx` | Field, DurationField, ComboBox, ConfirmDialog, Dialog, Toast markup; strings (`= 90 min = 1 h 30 min`, `No matches`, `Close dialog`, `Dismiss`, zh `确认`) | keep DOM and strings; style by classes |
| 9 | `R/features/home/home.test.tsx` HOM-01..04 | Home rebuilt around camp vignette, quest log, overworld: ids `home-chain`, `home-ring`, `home-continue`, `home-masteries`, `home-achievements`, `today-plan`, `plan-*`, `continue-start`, `at-risk-hint`, `chain-badge`, `rest-pip` x3; strings `Planned`, `In progress`, `Done`, `今日计划`, `已计划`, the `at-risk` and empty-plan sentences; zh aria-label formats; first-run redirect (`#/onboarding`) | keep the ids on the same meaning (the Overworld, camp and quest log can wrap them); new vocabulary in new keys; keep `rest-pip` single per render root |
| 10 | `R/features/plan/plan.test.tsx` (39 ids) | Plan page restyle that renames ids, status strings, `Date`/`Start time (optional)`/`Note (optional)` labels, `12 blocks` counter, `Earlier` group, archived reason | CSS only; keep labels; native date and time inputs |
| 11 | `R/features/settings/settings.test.tsx` (33 ids) | selects replaced by custom widgets; heading names; toasts and error strings; `steam-dot` data-state and name | native `<select>`; add `settings-skin` additively |
| 12 | `R/features/timer/tbar.test.tsx` (20 ids, 12 roles) | TimerBar relocation or redesign: `timer-start\|pause\|resume\|stop\|elapsed\|node\|mode\|custom\|goal\|prompt\|slept\|recovered\|missing`, labels `Mode`, `Time you stopped`, `Countdown progress`, announcements, `MM:SS`, node listbox; Space handling; `aria-live` must not be on `timer-elapsed` | keep the component and ids, restyle or reposition with CSS grid; `ComboBox` and `Tooltip` open downward only (`shell-ui.md` R11), a bottom bar needs a drop-up variant that keeps `listbox`/`option` |
| 13 | `R/features/celebrations/celebrations.test.tsx`, `results.test.tsx` | beat views and Results restyle: `rank-up-dialog`, `data-*` on beats, text, `img` roles, reduced-motion card (`150 ms`, no canvas, no img), `results-*` ids, ring label | keep ids and attributes; hero and campfire sprites are additive; Quiet mode stays text only |
| 14 | `R/features/achievements/achievements.test.tsx` (16 ids) | inventory grid, 111-slot map and tabs replace the ladders: `ladder-<FAMILY>`, `ladder-*-toggle` (`Show all N rungs`, `aria-expanded`), `achievement-<KEY>`, `sync-waiting\|sent\|found`, `in-game-only`, `edited`, hidden `???` heading, `Discovery`, `连续练习`, 100-achievement sentence | `AchievementsBody` and `buildAchievementsModel` stay the data layer; render the inventory from the same model and keep the ids on the cards, or rewrite this test deliberately |
| 15 | `R/features/onboarding/onboarding.test.tsx` (19 ids) | wizard restyle: `onboarding-*`, `preview-*`, `Planting` and `PLANTING_MS` (at most 2 s), `aria-pressed`, IME Enter handling, `我想成为` and `大师` as separate text nodes, `1,000 小时` | keep component names and exports; if the bonsai planting becomes a hero spawn, keep `Planting` as the module and `onboarding-planting` as the id |
| 16 | `R/features/mastery/*.test.tsx` (3 files) | Outline as JRPG list, node panel as "edit window", header as character sheet: `node-row-*`, `node-title`, `node-*` panel ids, `alloc-*`, `delete-*`, tabs, graph and mosaic roles, keyboard map | Outline stays the ARIA tree; the character sheet and skills window are additive around `mastery-title` and `mastery-hours`; `MasteryWorkspace` and `testkit.tsx` stay |
| 17 | `R/features/{stats,log,benchmarks,masteries,honest,about}/*.test.tsx` | copy and structure pins listed in Appendices A and B | CSS only; keep copy |
| 18 | `R/visuals/components.test.tsx`, `treeGraph.test.tsx` | Bonsai, Medal, Flame, RankSigil, HourMosaic, TreeGraph replaced or renamed; `tree-ring`, `tree-focus`, `tree-more-*`, keyboard; `readPalette` fallback to `PAPER_PALETTE` | keep the old visuals and add pixel versions beside them; `gen-assets` and `gen-store-art` keep working |
| 19 | prefs plumbing: `src/shared/contract.test.ts:309-321`, `R/data/data.mirror.test.ts:49-61`, `tests/seed/seed-save.test.ts:39-40`, `R/app/app.test.tsx:142-152` | adding `skin` to `DevicePrefs` | section 7 |
| 20 | `tests/scripts/export-copy.test.ts`, `tests/i18n/i18n.test.ts`, `tests/copy-lint.test.ts`, `npm run check:i18n` | a key in one language only; placeholder or plural mismatch; banned word; forbidden zh variant, including `「` and `」`, in any locale file or in `docs/dev/copy-deck.md` | section 6 |
| 21 | e2e, all ten specs | everything in 3.2 plus window-level behaviour: decorative canvases covering buttons, first paint waiting for fonts (`data-ready` 30 s), `timer-stop` hidden below the fold | section 4; e2e is not in CI: run `npm run test:e2e` locally before merging |
| 22 | manual: `run-axe.mjs`, idle CPU, Windows IME | contrast of real rendered pixels over canvases, ambient animation cost | section 10 |

Tests that should survive a restyle untouched, if the markup contract above holds: all of `src/core`, `src/main`, `src/preload`, `src/shared` (except the type assertion), `R/data/*` (except the prefs literal), `R/audio`, `R/feel`, `R/dev`, pure `R/visuals/*.test.ts`, `ui/parseDuration.test.ts`.

### 5.1 Working rules that keep the suite green

1. **Additive first.** New components, ids and locale keys go beside the old ones; a page switches over in the same commit that edits its test. The two tests that must change for the pref (`contract.test.ts`, `data.mirror.test.ts`) are type-level or literal edits, not behaviour changes.
2. **Frame by CSS grid, not by new landmarks.** Build the HUD, left menu and bottom bar inside the existing `app-header`, `nav`, `main` structure (4.1) so rows 1 to 4 and 21 stay untouched; if a test must move, edit it in the same commit and say so in the contract log.
3. **Never edit a pinned value** (Appendix B) without its test; new vocabulary gets new keys; both languages in one commit; `check:i18n` and the copy lint after every locale edit.
4. **Tokens first and tested.** Keep `tokens.css` parseable (4.6), add the per-skin contrast helper before adding the second skin, and check the palette against the three surfaces before writing components.
5. **Restyle primitives with CSS; build new shapes as new components** (pip bar, horizon blocks, dotted ring). Keep native `<select>`, date and time inputs.
6. **Decorative art is out of the accessibility tree and out of the pointer path**: `aria-hidden`, `pointer-events: none`, text alternatives or table toggles for anything that carries data, no `img` role in reduced-motion text beats (`celebrations.test.tsx:203,215`).
7. **Order of checks after each change**: step 1 to 3 of section 10 on the owned paths, then `npm test` (13 s), then build and selftest; run `npm run test:e2e` and `run-axe.mjs` before a wave is declared done because CI does not.
8. **Record contract changes** in `docs/dev/contract-log/<task>.md` (the `DevicePrefs` field, new ids, new keys, changed test expectations).


## 6. i18n, copy-lint and the locale layout

**Layout.** `src/shared/locales/<lng>/<ns>.json`, languages `en` and `zh-CN`, 19 namespaces: about (12 strings), achievements (24), benchmarks (36), celebrations (29), common (34), errors (27), home (54), honest (27), log (58), main (32, main process), masteries (15), mastery (102), nav (14), onboarding (34), plan (77), results (26), settings (88), stats (42), timer (54): about 785 strings per language (plural forms counted separately). Achievement, rank and template text is bilingual inline data in `src/shared/achievementData.ts`, `ranks.ts`, `templates/*.ts` (111 achievements; names and texts are irreversible once published, `docs/release/CHECKLIST.md`), outside the JSON files.

**Loading.** `R/app/i18n-glob.ts:7-10` globs `../../../shared/locales/*/*.json` eagerly; `R/app/i18n.ts:7-21` builds a synchronous i18next instance with every namespace, `fallbackLng: 'en'`, `escapeValue: false`. A new namespace is just a new file pair; nothing registers it.

**`check:i18n` (`scripts/check-i18n.mjs`).** For every namespace present in any language (`listNamespaces`, 91-100): both files must exist and be valid JSON; every leaf must be a string; plural groups (`_zero|one|two|few|many|other`) must equal `Intl.PluralRules(lng).resolvedOptions().pluralCategories` (en: one, other; zh-CN: other only) (44-65); key parity compares plural keys by base name (66-75); `{{placeholder}}` sets must be identical per key, comparing `_other` for plurals (76-87). CLI: `npm run check:i18n [-- --ns a,b]`, exit 1 with a list (125-141). It is in CI.

**Copy lint (`tests/copy-lint.test.ts` + `tests/i18n/copyLint.ts`).** Runs over every locale JSON (`COPY_LINT_NS=home,plan` narrows it). EN terms match case-insensitively at a word start, so `grind` also hits `grinding`.

| List | Terms | Namespaces |
|---|---|---|
| `BAN_EN` | streak lost, don't break, don’t break, hurry, last chance, falling behind, you failed, grind | home, results, celebrations, achievements, onboarding, plan |
| `BAN_ZH` | 断签, 最后机会, 限时, 落后, 失败了, 内卷 | same six |
| `STRICT_EN` / `STRICT_ZH` | missed, overdue / 错过, 逾期 | home, results, plan |
| `GLOSSARY_ZH_FORBIDDEN` | 自订, 基准线, 盆栽, 诚实页, 时间块, 「, 」 | every zh namespace, and `docs/dev/copy-deck.md` (`copy-lint.test.ts:14-18`) |

Gaps: a new namespace (for example `skins` or `quest`) is **not** in `BAN_NAMESPACES` until `tests/i18n/copyLint.ts:7-14` is edited (the file is test support, not frozen); settings, log, mastery, stats, benchmarks, honest, timer and the TS-defined achievement, rank and template text are never linted. The BRIEF section 6 list is broader than the lint (no HP, game over, energy timers, comparison); `shell-ui.md` and `data-visuals.md` carry the vocabulary rules. JRPG hazards to avoid in new keys (the lint hits the first set only in the six ban namespaces): `grind` (hits `grinding`), `you failed`, `last chance`, `hurry`; zh `失败了`, `落后`, `限时`, `最后机会`; `missed` and `overdue` (zh `错过`, `逾期`) in home, results and plan; anywhere: `盆栽` (write `盆景`); zh quotes are `“ ”`, never `「 」`. The PLAN 9 glossary (Rank 段位, Chain 连续练习, Flame 火焰, Rest Token 休息券, Benchmark 里程碑, Today's plan 今日计划, ...) stays; "Level" (等级) and "Tent" are new words that need a copy-deck entry, and the real rank name must stay visible.

**Other copy plumbing.** `tests/integration/routes.test.ts:53` and the page tests (`home.test.tsx:229`, `onboarding.test.tsx:269`, `achievements.test.tsx:148`) fail on raw keys in rendered text. `npm run export:copy` regenerates `docs/release/zh-CN-review.csv` (every locale key plus 111 achievements, ranks and templates); `tests/scripts/export-copy.test.ts:60-75` asserts completeness against a temp copy, so rerun the real export after copy changes and commit the CSV. Bonsai wording lives in only five EN and five ZH strings (`celebrations.json:50`, `home.json:49`, `mastery.json:14`, `onboarding.json:40-41`, matching zh lines) and no test pins them.

## 7. Adding the `skin` device pref

### 7.1 How a pref travels today

```
General.tsx Select -> usePrefs().update(patch)              R/data/hooks.ts:172-178  (dispatch prefs.update, noUndo)
  -> bridge -> CommandSchema                               src/shared/schema.ts:406  (patch: PrefsPatchSchema, :212)
  -> dispatch 'prefs.update'                               src/main/ipc/dispatch.ts:86-96
  -> Repository.updatePrefs(patch)                         src/main/persistence/repository.ts:319-338
       DevicePrefsSchema.safeParse({ ...prefs, ...patch, deviceId })   (:324-329)  -> INVALID_INPUT on failure
       writeFileAtomic(device.json, encodePrefs(next))     (:332; prefs.ts:128)
  -> window.send('core:change', { version, patch: {}, events: [], prefs })   dispatch.ts:88-93
  -> renderer mirror (R/data/mirror.ts) -> main.tsx Root   (:41-45)
  -> appearanceFromPrefs (R/data/appearance.ts:6-17) -> App appearance prop (R/App.tsx:18-26)
  -> applyAppearance(document.documentElement, ...)        R/app/appearance.ts:22-29
```

There is **no migration mechanism for `device.json`**: it has no version field. `src/core/sync/migrations.ts` (`CURRENT_SCHEMA_VERSION = 1`, `MIGRATIONS = {}`) is for the SaveFile only. `loadPrefs` (`src/main/persistence/prefs.ts:42-96`) parses with `DevicePrefsSchema` (:74); on failure it logs `device.json invalid; using defaults` (:76), keeps the stored `deviceId` if it is a valid id (:77-78) and **writes defaults over the file** (`stored`, :98-106). `DevicePrefsSchema` is a `z.strictObject` (`schema.ts:208-211`). PLAN 6.4 states the rule for additive fields: "additive optional fields use zod defaults". No IPC channel changes: `prefs.update` already carries `Partial<DevicePrefs>`.

### 7.2 Edit list (file and line, in dependency order)

| # | File:line | Change | Pinned by |
|---|---|---|---|
| 1 | `src/shared/types.ts:86-98` | add `skin: Skin` to `DevicePrefs` (frozen contract: additive, log it in `docs/dev/contract-log/<task>.md`, format as `T22.md`) | `src/shared/contract.test.ts:309-321` exact-type assertion: **typecheck fails until it lists `skin`** (vitest still passes because `expectTypeOf` is type-level) |
| 2 | new `src/shared/skins.ts` (pure) | `SKINS` tuple, `Skin`, `DEFAULT_SKIN`, `isSkin`; no node, react, `Date.now`, `Math.random` (eslint.config.mjs:59-87) | a test for `isSkin` (shared gate 90/85) |
| 3 | `src/shared/schema.ts:196-212` | `prefsShape` gets `skin: z.enum(SKINS)` **with no default**; `DevicePrefsSchema` becomes `z.strictObject({ deviceId: id, ...prefsShape, skin: z.enum(SKINS).default(DEFAULT_SKIN) })` (the later key wins). The file has 393 of 450 effective lines | `contract.test.ts:722,778-790` add an accepted and a rejected `prefs.update` sample |
| 4 | `src/main/persistence/files.ts:67-81` | `defaultPrefs` adds `skin: DEFAULT_SKIN` | every persistence test seeds with `defaultPrefs()`, so they follow |
| 5 | `src/main/persistence/prefs.ts:71-81` | nothing is required; optional hardening: if `raw.skin` is not a known skin (written by a newer build), drop it before `safeParse` (:73-74) so the rest of the prefs survive | `fold.test.ts:283-297` and `:299-312` are the natural homes for the new cases |
| 6 | `src/main/persistence/repository.ts:319-338` | no change. The file is at **446 of 450** effective lines (verified with ESLint `max-lines`), so avoid touching it | |
| 7 | `R/data/mirror.ts:12-24`, `R/dev/memoryTransport.ts:28-41` | add `skin: DEFAULT_SKIN` to `EMPTY_PREFS` and `defaultMemoryPrefs` (three copies of the default list exist: files.ts, mirror.ts, memoryTransport.ts; keep them equal) | `R/data/data.mirror.test.ts:49-61` builds a typed `Snapshot` with a full prefs literal: typecheck fails until it has `skin` |
| 8 | `R/app/appearance.ts:5-29` | `Appearance.skin` (make it optional so the literal in `app.test.tsx:144,148` still compiles, or update the test); `appearanceFromHash` accepts `query.skin` only if `isSkin` (for shots and axe); `applyAppearance` sets or removes `root.dataset.skin` | `app.test.tsx:131-152` extend |
| 9 | `R/data/appearance.ts:6-17` | pass `prefs.skin` | `R/data/data.transport.test.ts` (DAT-08) |
| 10 | `R/main.tsx:23-39`, `R/dev/devTransport.ts:13-20,45-49` | demo mode builds the prefs from the hash (`createDevTransport({ demo, lang, theme, language })`): add `skin` so `?demo=1&skin=card-album` works. Without it the hash is overridden by `prefs.skin`, because `App.tsx:20-23` spreads `appearance` (from prefs) over the hash-derived one | |
| 11 | `R/visuals/usePalette.ts:11` | `attributeFilter: ['data-theme']` becomes `['data-theme', 'data-skin']`; otherwise medals, sigils, flame, bonsai and the Mosaic keep the old colours after a skin switch (`shell-ui.md` R9) | add a case to `R/visuals/components.test.tsx` (it already tests `readPalette` against `--gold`) |
| 12 | `R/features/settings/General.tsx:38-48` | a `Select` with `testId="settings-skin"`, options from `SKINS` with labels from locale keys (`settings.general.skin`, `skinPixel`, ...) in both `settings.json` files (`check:i18n` enforces parity). A second pref for "Readable text" (spec section 5: swaps the pixel face for Inter) is another run through rows 1-12 plus a `Switch` (`settings-readable`) | `settings.test.tsx:71-87` extend |
| 13 | `scripts/seed-save.mjs:59-72` | add `skin` to the literal for fidelity (not required with the default) | `tests/seed/seed-save.test.ts:39-40` parses it with `DevicePrefsSchema` |
| 14 | `scripts/shot.mjs:11-33`, `tests/a11y/run-axe.mjs:17-19,44` | `--skin` option appended to the hash (`skin=`), and `--skins` loop; both only work with `?demo=1` | |
| 15 | `docs/dev/contract-log/<task>.md`, `docs/dev/copy-deck.md` | log the additive field; list skin names and new vocabulary | `copy-lint.test.ts:14-18` scans the copy deck |

### 7.3 Two zod traps (verified with the repo's zod 4.6.5)

| Experiment | Result |
|---|---|
| `z.strictObject({ ...shape, skin: SK.default('pixel') }).partial().parse({ theme: 'b' })` (the patch schema built from a shape that carries the default) | `{ theme: 'b', skin: 'pixel' }`: **the default is injected into every patch**, so `updatePrefs({ theme: 'dark' })` would reset the stored skin |
| strict stored schema with `skin: SK` and no default, old file without `skin` | `success: false`: every existing `device.json` is rejected, defaults are written over it, and language, theme, scale, volume are lost (only `deviceId` survives) |
| stored schema with `skin: SK.default('pixel')`, old file | success, `skin: 'pixel'` |
| stored schema with `skin: SK.catch('pixel')`, file with `skin: 'zzz'` | success, `skin: 'pixel'` (forgiving, but would also silently accept a bad patch inside `updatePrefs`, so prefer `.default` plus the sanitising step in row 5) |
| a scratch `tsc` of `z.ZodType<P> = z.strictObject({ ..., skin: SK.default('pixel') })` and `Patch = z.strictObject({ ..., skin: SK }).partial()` | compiles; the existing `DevicePrefsSchema: z.ZodType<DevicePrefs>` annotation stays valid |

A downgrade (a new `device.json` read by an older build) resets prefs the same way; accept it or ignore it, `device.json` is never synced.

### 7.4 Interactions to settle first

- **Theme versus skin.** `Settings` offers system, light and dark; the tests and `run-axe.mjs` loop both themes. The Pixel Quest spec is dark only (`shell-ui.md` R13). Decide whether each skin ships a light variant, or `light` maps to the same palette; either way keep `data-theme` set because `run-axe.mjs:88-92` asserts it.
- **UI scale.** `General.tsx:12-16` sets both `uiScale` (root font size through `--ui-scale`, `base.css:1-3`, `appearance.ts:28`) and Electron zoom (`system:setZoom`, `src/main/app/window.ts:84-99`, `src/main/index.ts:190`); presets are 80, 90, 100, 110, 125, 150, 175, 200 % (`R/features/settings/model.ts:12`). Non-integer zoom blurs `image-rendering: pixelated` art, which is the user's "grain" complaint in another guise; screenshots at `uiScale` other than 1 differ (`shell-ui.md` R1).
- **First paint** uses `:root`; put the main skin there and the others under `[data-skin]`.
- **Which skins and names.** Planned: `pixel` (default), `card-album`, `guild-forge`, `summit`; the v1 paper-and-ink look is preserved under git tag `design-v1-paper-ink` and branch `design/v1-paper-ink` (both exist) and can return as a `classic` skin.

### 7.5 Suggested new tests (named by spec id, per README convention 4)

`SKN-01` schema: old file without `skin` loads with the default and keeps every other pref; unknown skin rejected in a patch; a patch without `skin` leaves it unchanged. `SKN-02` persistence: `updatePrefs({ skin })` survives reopen; unknown stored value falls back. `SKN-03` appearance: `appearanceFromHash` accepts known skins only; `applyAppearance` sets and removes `data-skin`. `SKN-04` Settings: `settings-skin` changes `prefs.skin`. `SKN-05` palette re-read on `data-skin`. `A11Y-05` per-skin token contrast (generalised helper, section 4.6). `ABT-03` every vendored font and icon pack has a `CREDITS` entry.

## 8. Fonts, icons, notices: vendoring without touching `package.json`

### 8.1 What exists

- Fonts today: `@fontsource-variable/{inter,noto-sans-sc,jetbrains-mono}` 5.3.0 (devDependencies), imported in `R/main.tsx:1-3`; stacks in `R/styles/tokens.css:32-33` and `index.css:28-29`. The build emits **110 hashed `.woff2`** (Noto Sans SC alone is about 4.5 MB of slices) into `out/renderer/assets/`; renderer total 5.7 MB.
- There is no `assets/`, `public/` or `resources/` folder under `src/`. `build/` holds only `icon.png` and `entitlements.mac.plist` (electron-builder inputs, not bundled into the renderer). `steam/art/` (6.4 MB, tracked) is store art.
- Icons today: `lucide-react` (ISC) in the Shell, Home, Plan; procedural SVG visuals in `R/visuals/`.
- Not installed: any pixel font. `/tmp/iwbam-assets/fonts/` holds only `Silkscreen.ttf` (32,220 bytes); the mockups loaded Pixelify Sans, Jersey 10, Press Start 2P and Silkscreen from Google Fonts at render time. `/tmp/iwbam-assets/game-icons/` (17 MB, 36 author folders, `license.txt`) and `dl/gi.zip` (4 MB) are **temporary**: `docs/design/v2-proposals/tools/icons.mjs:6-9` documents how to restore them (`curl` the archive `https://game-icons.net/archives/svg/zip/ffffff/transparent/game-icons.net.svg.zip`, `unzip`).

### 8.2 Vite mechanics (observed in this repo)

- Renderer root is `src/renderer` (electron-vite `config.root = './src/renderer'`); `index.html` and `src/main.tsx` entry; production `base` is `./`, so assets resolve relative to the file (works under `file://`). `electron.vite.config.mts` sets only `build.minify: true`.
- CSS `url(...)` references are bundled and hashed: the fontsource CSS (`url(./files/inter-latin-wght-normal.woff2)`) ends up as `./assets/inter-latin-wght-normal-Dx4kXJAl.woff2`. The same works for repo-local files referenced from a repo-local CSS file; import that CSS from `main.tsx` or `@import` it in `styles/index.css` (imports must stay before other rules).
- JS-side: `import x from './a.svg?raw'` (string), `?url`, `new URL('./a.svg', import.meta.url)`, and `import.meta.glob('./icons/**/*.svg', { query: '?raw', import: 'default', eager: true })`. I verified `?raw` and the glob through `scripts/lib/load-ts.mjs` (a Vite SSR server), so `gen-assets.mjs` and `gen-store-art.mjs`, which load `visuals/build.ts` that way, keep working if visuals import assets. Typing comes from `vite/client`, available in the web and test tsconfigs only; the same imports in `src/shared`, `src/core` or `src/main` do not compile. Vitest uses the same Vite transform and does not process CSS imports by default.
- CSP (`src/renderer/index.html:5-8`, pinned verbatim by `tests/smoke.test.ts`): `font-src 'self' data:`, `img-src 'self' data: blob:`, `style-src 'self' 'unsafe-inline'`, no `worker-src` (falls back to `default-src 'self'`, so **no blob workers**), `script-src 'self'` without eval. Vendored files and small inlined `data:` URIs pass; remote fonts and images do not. Vite's default inline limit is 4 KiB (not exercised here).
- `electron-builder.yml:8-11` ships `out/**/*`; nothing else needs configuring. `check:bundle` only reads `.js`.
- Tailwind v4 (`@tailwindcss/vite`) auto-detects class sources; asset files are not expected to matter (not exercised here).

### 8.3 Recommended layout

```
src/renderer/src/assets/
  fonts/        PixelifySans*.ttf  Jersey10-Regular.ttf  PressStart2P-Regular.ttf  Silkscreen-Regular.ttf (+Bold)
                OFL-<family>.txt    fonts.css (@font-face with relative url(), font-display: swap)
  icons/game-icons/
                LICENSE.txt (CC BY 3.0 text or pointer, plus the contributor list from the archive's license.txt)
                <author>/<name>.svg      (only the icons actually used)
src/renderer/src/skins/<skin>/...        tokens, sprite code, skin-specific components (any directory name except "main")
```

TTF works in Chromium `@font-face` (`format('truetype')`); WOFF2 is smaller but nothing in `node_modules` converts fonts (no fonttools or woff2 package), so convert offline once or ship TTF. Subsetting is possible offline too; read each `OFL.txt` for a Reserved Font Name before subsetting or renaming. A CJK pixel font is not in the spec (it keeps zh in Noto Sans SC 700 at 16 px or more); if the team wants crisper zh, candidates exist (for example Fusion Pixel, Ark Pixel, Zpix, Cubic 11) but their licences, glyph coverage and sizes were **not verified here**.

Icon data options: (A) a generator script `scripts/gen-pixel-icons.mjs` (scripts are not frozen; run it with `node`, no `package.json` entry needed) that reads the library and writes `R/skins/pixel/iconPaths.ts` with one `path d` string per line and the author in a comment; or (B) commit the SVG files and `import.meta.glob(..., { query: '?raw' })`. Each source SVG in the `ffffff/transparent/1x1` set is a single `<path fill="#fff" d="..."/>` in `viewBox="0 0 512 512"` (checked: none of the 4,180 files has a background rectangle; `icons.mjs:41-42` strips one defensively and turns `#fff` into `currentColor`). The 40 icons named in the mockup notes are all present in `/tmp` and total 59,332 bytes (smallest about 0.3 KB, largest `lorc/brain` 3.8 KB). Whichever you pick, format the output with Prettier (`npm run format` rewrites `src/**/*.ts`) and keep the file under the 450-line cap (one entry per line).

Testing pixel code: jsdom's canvas returns no-op functions (`tests/setup-renderer.ts:41-56`), so draw code runs for coverage but output is unobservable. Factor the pure part (threshold alpha, shade by neighbours, tier ramps, layout) into functions on plain arrays and test those; keep `Path2D` and `getContext` in a thin wrapper. `Path2D` does not exist in jsdom: guard or inject it.

### 8.4 Credits and notices (`R/features/about/credits.ts`)

- Shape (`credits.ts:2-9`): `{ name, role: 'font' | 'icons' | 'library' | 'runtime', license, url }`, array `CREDITS` (:11-39, 12 entries today). The About page renders one `<li>` per entry as `name · role · License: <license>` (`about/index.tsx:35-45`; `about.json` `role.*`, `license`).
- Tests: `about.test.tsx:16` `children.length === CREDITS.length`; `:28-35` the names `Inter`, `Noto Sans SC`, `JetBrains Mono`, `Lucide` stay and every `url` starts with `https://`. Adding entries is safe; do not remove those four unless the dependency really goes (Inter and JetBrains Mono remain used by "Readable text" and numerals if the spec toggle is built).
- New entries fit the shape without a type change: one per OFL family (`license: 'SIL OFL-1.1'`, role `font`), and one for the icons, for example `name: 'game-icons.net (Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors; pixelated)'`, `role: 'icons'`, `license: 'CC BY 3.0'`, `url: 'https://game-icons.net'`. CC BY needs creator attribution, a licence link and an indication that the icons were changed (the runtime pixelator is an adaptation); the mockup notes propose the credit line "Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors, game-icons.net, CC BY 3.0." Only list contributors whose icons ship (the mockup replaced some game-icons with hand-drawn sprites).
- **Copy that becomes false**: `src/shared/locales/en/about.json:9` and the zh-CN twin (`creditsIntro`: "No third-party art, music or samples ship with the game. These fonts, icons and libraries do."), the comment at `credits.ts:1`, PLAN 8.3 ("No third-party art ... ship"), and the store drafts `docs/release/store-page.{en,zh-CN}.md` (they also describe "a bonsai that grows" and need the new credit line). `creditsIntro` is not pinned by any test (only the `致谢` heading is), so it can be reworded freely.
- OFL asks that the copyright notice and licence accompany redistributed copies. Keep the `OFL-*.txt` files in the repo next to the fonts; to show them to players import them with `?raw` into the About page, or add a notices file through `electron-builder.yml` `extraResources` (not frozen, but then rerun `pack:verify`). `docs/dev/DEPENDENCIES.md` lists only npm packages; add a "Vendored assets" table there.
- A small test (`ABT-03`) can read the font and icon folders and assert that each has a `CREDITS` name.

## 9. Screenshots and release documents

**`npm run shot -- <route[?query]> <name> [--size WxH] [--lang en|zh-CN] [--theme light|dark]`** (`scripts/shot.mjs`): isolated build (`build-iso.mjs`), Electron through Playwright with `IWBAM_STEAM=mock` and `IWBAM_START_HASH`, content size set through `BrowserWindow.setContentSize` and `setViewportSize` (:49-56), `emulateMedia({ colorScheme })` when `--theme` is given (:57), waits for `html[data-ready]` up to 10 s (:58), writes `.shots/<IWBAM_TASK|x>/<name>.png` with `scale: 'css'` (:59-61), deletes the build and the temp profile. Default size 1280x800. `lang` and `theme` are appended to the hash query (:29-33) and honoured only with `?demo=1` (memory transport built from the hash, `main.tsx:23-39`); without it the real bridge is used and `prefs` win (`App.tsx:20-23`). There is no `--skin` and no way to start a timer, finish a session, open a tab or a dialog.

**Documented sets** (all retaken after any UI change):

| Set | Where | How it was made | Gap for the reskin |
|---|---|---|---|
| Store screenshots, 16 files: 8 routes x en and zh-CN at **1920x1080** | `docs/release/screenshots.md` (table); copies in `steam/art/store/screenshots/<lng>-<route>.png` (`en-home`, `-plan`, `-masteries`, `-mastery-demo-m1`, `-achievements`, `-stats`, `-benchmarks`, `-log`) | `npm run shot -- "<route>?demo=1&lang=<lng>" <name> --size 1920x1080` | works for pages; art must be crisp at 1920x1080, where logical pixel size interacts with UI scale |
| Review pack, 26 files: 13 screens x en and zh-CN at 1280x800 | `docs/release/REVIEW.md` (table, "Try this" script), `docs/release/review/{en,zh-CN}-NN-<name>.png`; v1 copy in `docs/design/v1-paper-ink/screenshots/` | `shot` for most; screens 03 to 07 (outline, graph, mosaic, **timer running**, **results**) need interaction that the repo has no script for (the latest commit retook only `04-graph`) | write a multi-step capture script (Playwright can click through the demo: `continue-start`, tabs, `timer-stop` with `resultsMode` always) and add `--skin` |
| Capsule candidates | `npm run store-art` -> `steam/art/store/{header 920x430, small 462x174, main 1232x706, vertical 748x896, library-capsule 600x900, library-hero 3840x1240, logo 1280x400}.png` | `scripts/gen-store-art.mjs`: resvg over SVG built from `visuals/build.ts` (`buildBonsai`, `layoutBonsai`, `PAPER_PALETTE`), title text with system fonts (`'Songti SC','Noto Serif CJK SC',Georgia`), so output depends on the machine | a new generator for the hero and overworld; SVG rects with `shape-rendering="crispEdges"` rasterise in resvg, canvas art does not |
| App icon and 222 achievement PNGs (111 x normal and locked, 256x256) | `npm run assets` -> `build/icon.png`, `steam/art/achievements/<KEY>.png` and `<KEY>_locked.png`; `--gallery` -> `.shots/<task>/visuals/gallery.png` | `gen-assets.mjs` with `buildMedal`, `buildSigil`, `buildBonsai`, `buildFlame` | Steam-side art need not change with the in-game skin; keep these exports intact |
| zh review sheet | `npm run export:copy` -> `docs/release/zh-CN-review.csv` | `scripts/export-copy.mjs` | regenerate after copy changes |

Also update: `docs/release/screenshots.md` ("masteries with their bonsai"), `REVIEW.md`, `store-page.en.md` and `.zh-CN.md` (bonsai wording, credit line), `docs/release/CHECKLIST.md` only if steps change, `docs/dev/DEPENDENCIES.md`, `README.md` commands list if scripts are added, `docs/design/v1-paper-ink/` (untracked today). Steam wants at least five 1920x1080 gameplay screenshots without marketing text.

## 10. Verification ladder

| Step | Command | Cost (measured unless marked) | Catches |
|---|---|---|---|
| 1 | `IWBAM_TASK=<id> npm run check:scope -- <paths>` | tsc x4 in parallel plus eslint on the paths, well under a minute | types and lint of owned paths |
| 2 | `IWBAM_TASK=<id> npm run test:dir -- <dir>` | seconds | tests plus the directory's coverage gate |
| 3 | `npm run check:i18n -- --ns <ns>`; `COPY_LINT_NS=<ns> node node_modules/vitest/vitest.mjs run --project node tests/copy-lint.test.ts` | seconds | parity, plurals, ban lists, glossary |
| 4 | `npm test` | 13 s, 116 files | everything colocated and `tests/` |
| 5 | `npm run typecheck && npm run lint` | tsc about a minute; eslint about a minute (not timed exactly) | repo-wide types and lint (lint is red today, section 2.8) |
| 6 | `npm run build && npm run check:bundle`; `npm run selftest` | build 2.3 s; selftest 2.0 s run | bundling, CSP-safe assets, main process |
| 7 | `npm run test:e2e` | estimate 2 to 3 minutes; opens Electron windows | the 13 e2e tests |
| 8 | `node tests/a11y/run-axe.mjs [--routes ... --langs en --themes dark]` | 24 launches by default; several minutes (estimate); multiply by skins once `--skins` exists | real contrast and landmarks in Chromium |
| 9 | `npm run shot -- "home?demo=1&lang=en" <name> --size 1280x800`, and at 960x640 and 1920x1080 | about 10 s each (estimate) | grain, crispness, overflow, zh line breaks (no automated visual test exists) |
| 10 | idle CPU: `ps -o time= -p <pids>` over 30 s per `docs/dev/PERF.md` | manual | the near-zero idle budget (under 3 %); today only the 1 Hz timer tick, the Confetti `requestAnimationFrame` during bursts and the 2 s planting interval run |
| 11 | `npm run test:coverage` | about 30 s | 60 % renderer gate; headroom about 2,060 untested statement-lines |
| 12 | `npm run verify` | all of 5, 4, build, selftest | the CI-equivalent local run |

In a parallel wave only steps 1 to 3 are allowed (README conventions 2 and 3); the orchestrator runs 4 to 6 and 11 at wave boundaries.

## 11. Risk register (most important first)

1. **Shell contract drift.** The JRPG frame (HUD, left menu, bottom bar) wants to move the timer out of the header, hide the title and add menu hotkeys. Pinned by `app.test.tsx`, `shortcuts.test.tsx`, `tests/smoke.test.ts`, `boot.spec.ts`, `locale.spec.ts` (4.1). Lever: one `app-header` landmark that wraps HUD and bar, an `sr-only` h1, nav links with label text only.
2. **`skin` pref plumbing.** Silent prefs reset (required field), silent skin reset (default in the patch shape), `contract.test.ts` and `data.mirror.test.ts` type failures, three default literals, `repository.ts` at 446/450 (section 7).
3. **Token tests are mechanical and the palette is not drop-in.** Format, selectors, three-surface contrast; orange, red, green and blue fail on Navy; skins are invisible to the tests until they are generalised; `usePalette` ignores `data-skin` (4.6, 7.2 row 11).
4. **Pinned primitives.** `ProgressBar`, `Ring`, `HatchedBar` DOM and the native `Select` are asserted by structure, not behaviour; a pip bar or custom dropdown breaks them unless added beside the originals (4.3, section 5 row 7).
5. **Copy pins and single-match queries.** About 140 assertion sites on about 115 strings; Chinese strings and `getByText` duplicates are the easy ones to break (Appendix B). `results:plan.today` is exact in e2e.
6. **Lint baseline red on untracked tooling**; becomes a CI failure the day `docs/design/` is committed (2.8 item 2).
7. **Orphan and uncollected tests.** `switch.boundary.test.tsx` never runs; React tests under `tests/` must be `.ts` (2.8 item 1).
8. **Manual-only gates.** E2E, `run-axe.mjs` (real contrast over pixel art; axe cannot resolve a background colour behind canvas or image backgrounds, `shell-ui.md` 11.3), idle CPU, Windows IME. None is in CI. The first-run e2e allows 6 clicks (4 today).
9. **Assets and licences.** `/tmp` sources vanish on reboot and hold one of four pixel fonts; fonts must be downloaded and committed; CC BY attribution with a changes note; `about.creditsIntro`, `credits.ts:1`, PLAN 8.3 and the store drafts claim "no third-party art"; no test checks that vendored assets are credited.
10. **Grain, zoom and scale.** Electron zoom and root font size both scale (`General.tsx:12-16`); presets 90, 110, 125, 175 % are non-integer; `image-rendering: pixelated` needs integer device pixels for the user's "finer grain" goal; screenshots must be taken at the scales that ship.
11. **React Hooks 7 compiler rules** reject ref reads and `Math.random()` during render and `setState` in effects: canvas and sprite components need effect-only drawing and a seeded rng.
12. **Screenshot pipeline gaps.** No `--skin`, no interaction scripting, real-bridge runs ignore hash lang, theme and skin; the review pack's timer and results shots have no recorded procedure.
13. **ESLint `**/main/**` in the renderer** forbids an import path with a `main` directory; **frozen aliases** forbid `@skins`; **450-line cap** applies to generated modules.
14. **Cascade layers.** Un-layered skin CSS beats Tailwind utilities; restyling by overrides is easy but order-insensitive and can mask utilities the tests assume (for example `border-line-strong` classes remain in markup but may not render).

## 12. Not verified here

- `npm run test:e2e` and `node tests/a11y/run-axe.mjs` were not run (they open windows); their baseline status and durations are unknown, the times in section 10 are estimates. They arrived with wave 8 (`593e08c`, "end-to-end scenarios, selftest scenarios and accessibility"); no later pass or fail is recorded in the repo.
- Licences, glyph coverage and file sizes of any CJK pixel font; the OFL status of Pixelify Sans, Jersey 10, Press Start 2P and Silkscreen is taken from the mockup notes (`docs/design/v2-proposals/D-pixel-quest/notes.md`: "Fonts (Google Fonts, OFL)") and the spec, not from licence files on disk (only `Silkscreen.ttf` exists locally, without its OFL text).
- Vite's default asset inline limit (4 KiB) and Tailwind's source detection with new asset folders; `?raw` and `import.meta.glob` were verified through Vite SSR (`loadTs`), not inside a vitest run or an electron-vite build.
- `pack:*`, `pack:verify`, `check:bundle` and `test:tz` after a reskin; they do not read renderer assets beyond bundling them, so they should be unaffected.
- Idle CPU and memory of any pixel scene (section 10 step 10 is a manual procedure).
- Cross-references to `shell-ui.md` (R1, R3, R4, R5, R9, R11, R13) were read, not re-derived; the ones I checked against code (`base.css:1-3`, `General.tsx:12-16`, `window.ts:84-99`, `usePalette.ts:11`) hold.

## Appendix A. Test ids queried by tests

Generated by scanning `getBy/queryBy/findBy(All)ByTestId('...')` calls and `[data-testid=...]` selectors in `e2e/`, `tests/` and `src/renderer/**` tests and test kits (293 distinct strings or patterns; template literals are shown as written). Ids that the axe tests use through the `PAGE_ID` map (`page-home`, `page-plan`, `page-mastery`, `page-log`, `page-achievements`, `page-settings`) are not in this scan; see 4.1.

| Test file | ids it queries |
|---|---|
| `e2e/data.spec.ts` | `export-json`, `import-file`, `toast` |
| `e2e/first-run.spec.ts` | `onboarding-name`, `timer-elapsed` |
| `e2e/hours100.spec.ts` | `manual-entry-dialog`, `manual-entry-open`, `manual-entry-save`, `rank-up-dialog` |
| `e2e/locale.spec.ts` | `nav-settings`, `settings-language` |
| `e2e/plan.spec.ts` | `plan-block-${block?.id}`, `plan-start-${block?.id}`, `results-plan`, `results-screen`, `timer-elapsed`, `timer-stop`, `today-plan` |
| `e2e/recovery.spec.ts` | `app-header`, `recovered-ok`, `timer-elapsed`, `timer-recovered` |
| `e2e/smoke.spec.ts` | `app-header` |
| `e2e/support/launch.ts` | `missing-dismiss`, `recovered-ok`, `slept-ok` |
| `e2e/timer-results.spec.ts` | `results-line`, `results-screen`, `timer-elapsed`, `timer-stop` |
| `e2e/typing.spec.ts` | `node-row-${math}`, `node-title` |
| `tests/a11y/screens.axe.test.ts` | `error-boundary`, `page-loading` |
| `tests/a11y/switch.boundary.test.tsx` | `sw` |
| `tests/integration/firstrun.test.ts` | `error-boundary`, `first-start`, `onboarding-name`, `onboarding-plant`, `onboarding-skip`, `page-home`, `results-screen`, `timer-stop` |
| `tests/integration/routes.test.ts` | `error-boundary`, `page-loading` |
| `app/app.test.tsx` | `app-header`, `celebration-host`, `dialog-hosts`, `error-boundary`, `header-slots`, `nav-home`, `nav-masteries`, `nav-plan`, `page-home`, `timer-bar`, `toast-region` |
| `app/shortcuts.test.tsx` | `app-header`, `error-boundary`, `page-loading`, `timer-node`, `timer-pause` |
| `data/data.hooks.test.tsx` | `nodes`, `row-a`, `row-b`, `row-x`, `row-y`, `steam`, `theme`, `timer`, `toast`, `toast-undo` |
| `features/about/about.test.tsx` | `about-credits`, `about-logs`, `about-version` |
| `features/achievements/achievements.test.tsx` | `achievement-${k}`, `achievement-HOURS_1`, `achievement-HOURS_1000`, `achievement-SECRET_FINE_PRINT`, `achievement-STREAK_1500`, `achievement-STREAK_50`, `edited`, `in-game-only`, `ladder-${family}-toggle`, `ladder-${f}-toggle`, `ladder-HOURS-toggle`, `ladder-STREAK-toggle`, `page-achievements`, `sync-found`, `sync-sent`, `sync-waiting` |
| `features/benchmarks/benchmarks.test.tsx` | `benchmark-add`, `benchmark-chip-100`, `benchmark-chip-200`, `benchmark-chip-300`, `benchmark-editor`, `benchmark-editor-save`, `benchmark-rung`, `benchmark-status`, `benchmark-steam`, `benchmark-target`, `benchmarks-empty`, `duration-input` |
| `features/celebrations/celebrations.test.tsx` | `achievement-toast`, `celebration-host`, `celebration-skip`, `celebration-why`, `live-polite`, `rank-up-dialog`, `toast` |
| `features/home/home.test.tsx` | `at-risk-hint`, `chain-badge`, `continue-start`, `home-achievements`, `home-chain`, `home-continue`, `home-masteries`, `home-ring`, `mastery-card-demo-m1`, `page-home`, `plan-add`, `plan-all-done`, `plan-block-${late}`, `plan-done-${early}`, `plan-done-${id}`, `plan-empty`, `plan-start-${id}`, `plan-start-${late}`, `plan-status-${early}`, `plan-status-${late}`, `rest-pip`, `today-plan` |
| `features/honest/honest.test.tsx` | `honest-credit-cap`, `honest-credit-manual`, `honest-credit-plan`, `honest-credit-practice-day`, `honest-credit-rest`, `honest-in-game`, `honest-myth`, `honest-privacy`, `honest-steam-hours` |
| `features/log/log.test.tsx` | `baseline-caption`, `baseline-open`, `baseline-save`, `entry-error`, `log-badge-${s.id}`, `log-delete-${id}`, `log-edit-${id}`, `log-edit-${s.id}`, `log-row-${id}`, `log-row-${s.id}`, `manual-entry-dialog`, `manual-entry-open`, `manual-entry-save`, `manual-entry-warning`, `manual-entry-zone-note`, `toast-undo` |
| `features/masteries/masteries.test.tsx` | `confirm-input`, `confirm-ok`, `masteries-empty`, `mastery-archive-${s.piano}`, `mastery-card-${s.ai}`, `mastery-card-${s.piano}`, `mastery-delete-${s.piano}`, `mastery-new`, `mastery-open-${s.piano}`, `toast-undo` |
| `features/mastery/mastery.outline.test.tsx` | `duration-input`, `duration-unit`, `mastery-title`, `node-add`, `node-archive`, `node-color-2`, `node-done`, `node-note`, `node-row-${h.node('数学基础').id}`, `node-start-timer`, `node-target`, `node-target-fixed`, `node-target-save`, `node-title`, `schedule-this`, `toast` |
| `features/mastery/mastery.panel.test.tsx` | `alloc-distribute`, `alloc-fill`, `alloc-over`, `bar-segment-unplanned`, `benchmark-add`, `delete-cancel`, `delete-confirm`, `delete-confirm-input`, `delete-dialog`, `delete-mode-cascade`, `delete-mode-reassign`, `duration-input`, `manual-entry-open`, `node-delete`, `node-move`, `node-move-go`, `node-over-${h.node('Math').id}`, `node-plan`, `node-row-${h.node('Math').id}`, `node-start-timer`, `node-target`, `node-title`, `schedule-this`, `toast`, `toast-undo` |
| `features/mastery/mastery.views.test.tsx` | `mastery-hours`, `mastery-title`, `mosaic-empty`, `node-title` |
| `features/mastery/testkit.tsx` | `node-row-${node(title).id}` |
| `features/onboarding/onboarding.test.tsx` | `first-start`, `new-mastery-dialog`, `onboarding-more`, `onboarding-name`, `onboarding-pace-60`, `onboarding-plant`, `onboarding-planting`, `onboarding-preview`, `onboarding-prior`, `onboarding-short`, `onboarding-skip`, `onboarding-stripped`, `onboarding-template-ai`, `onboarding-template-blank`, `onboarding-template-drawing`, `onboarding-why`, `preview-cs`, `preview-math`, `preview-root` |
| `features/plan/plan.test.tsx` | `plan-add-${TODAY}`, `plan-add-${YESTERDAY}`, `plan-add-2026-03-03`, `plan-block-${blockId}`, `plan-block-${first}`, `plan-day-2026-03-03`, `plan-day-2026-03-10`, `plan-day-2026-03-11`, `plan-day-2026-03-24`, `plan-day-2026-03-31`, `plan-day-totals-${TODAY}`, `plan-delete-${id}`, `plan-delete-${wed?.id}`, `plan-delete-following`, `plan-delete-only`, `plan-done-${other}`, `plan-done-${second}`, `plan-editor-save`, `plan-group-plan-ahead`, `plan-group-plan-earlier`, `plan-logged-${other}`, `plan-move-${past}`, `plan-next`, `plan-overlap-warning`, `plan-prev`, `plan-repeat`, `plan-repeat-count`, `plan-repeat-error`, `plan-start-${id}`, `plan-start-${now}`, `plan-start-${past}`, `plan-status-${first}`, `plan-status-${id}`, `plan-status-${now}`, `plan-status-${other}`, `plan-status-${past}`, `plan-today`, `plan-weekday-${n}`, `plan-weeks` |
| `features/results/results.test.tsx` | `results-chain`, `results-line`, `results-moment`, `results-path-n1`, `results-plan`, `results-rank`, `results-screen` |
| `features/settings/settings.test.tsx` | `backups-empty`, `banner-cloud`, `banner-readonly`, `confirm-dialog`, `confirm-input`, `confirm-ok`, `data-verify`, `duration-input`, `export-json`, `import-file`, `import-mode`, `link-about`, `link-honest`, `open-logs`, `restore-auto-2026-03-09`, `settings-daily-target`, `settings-day-start`, `settings-language`, `settings-motion`, `settings-prompt-hours`, `settings-quiet`, `settings-results-mode`, `settings-scale`, `settings-sound`, `settings-theme`, `steam-app-id`, `steam-dev`, `steam-dot`, `steam-last-sync`, `steam-pending`, `steam-reason`, `steam-retry`, `steam-status` |
| `features/stats/stats.test.tsx` | `avg-30`, `avg-7`, `bar`, `bars-table`, `bars-table-toggle`, `eta-master`, `eta-master-hidden`, `eta-next`, `heat-cell`, `heatmap-table`, `heatmap-table-toggle`, `projection`, `projection-hidden`, `stats-road-card`, `what-ifs` |
| `features/timer/tbar.test.tsx` | `goal-keep`, `live-polite`, `missing-add`, `prompt-keep`, `prompt-stop-at`, `prompt-stop-now`, `recovered-ok`, `slept-ok`, `timer-elapsed`, `timer-goal`, `timer-missing`, `timer-node`, `timer-pause`, `timer-prompt`, `timer-recovered`, `timer-resume`, `timer-slept`, `timer-start`, `timer-stop`, `toast` |
| `feel/prt.test.tsx` | `confetti`, `p` |
| `ui/inputs.test.tsx` | `duration-echo`, `duration-hint`, `duration-input`, `duration-unit` |
| `ui/overlays.test.tsx` | `confirm-cancel`, `confirm-input`, `confirm-ok`, `toast`, `toast-region`, `toast-undo` |
| `ui/primitives.test.tsx` | `bar-segment-a`, `bar-segment-u`, `bar-segment-z`, `e`, `error-boundary`, `live-assertive`, `live-polite`, `progress-fill`, `ring-arc` |
| `visuals/components.test.tsx` | `tree-ring` |
| `visuals/treeGraph.test.tsx` | `tree-focus`, `tree-more-b` |

Ids queried by two or more test files (highest blast radius):

| id | files |
|---|---|
| `app-header` | recovery(e2e), smoke(e2e), app, shortcuts |
| `benchmark-add` | benchmarks, mastery.panel |
| `celebration-host` | app, celebrations |
| `confirm-input` | masteries, settings, overlays |
| `confirm-ok` | masteries, settings, overlays |
| `duration-input` | benchmarks, mastery.outline, mastery.panel, settings, inputs |
| `duration-unit` | mastery.outline, inputs |
| `error-boundary` | app, shortcuts, primitives, screens.axe, firstrun, routes |
| `export-json` | data(e2e), settings |
| `first-start` | onboarding, firstrun |
| `import-file` | data(e2e), settings |
| `live-polite` | celebrations, tbar, primitives |
| `manual-entry-dialog` | hours100(e2e), log |
| `manual-entry-open` | hours100(e2e), log, mastery.panel |
| `manual-entry-save` | hours100(e2e), log |
| `mastery-title` | mastery.outline, mastery.views |
| `node-start-timer` | mastery.outline, mastery.panel |
| `node-target` | mastery.outline, mastery.panel |
| `node-title` | typing(e2e), mastery.outline, mastery.panel, mastery.views |
| `onboarding-name` | first-run(e2e), onboarding, firstrun |
| `onboarding-plant` | onboarding, firstrun |
| `onboarding-skip` | onboarding, firstrun |
| `page-home` | app, home, firstrun |
| `page-loading` | shortcuts, screens.axe, routes |
| `plan-start-${id}` | home, plan |
| `rank-up-dialog` | hours100(e2e), celebrations |
| `recovered-ok` | recovery(e2e), launch.ts(e2e), tbar |
| `results-line` | timer-results(e2e), results |
| `results-plan` | plan(e2e), results |
| `results-screen` | plan(e2e), timer-results(e2e), results, firstrun |
| `schedule-this` | mastery.outline, mastery.panel |
| `settings-language` | locale(e2e), settings |
| `slept-ok` | launch.ts(e2e), tbar |
| `timer-elapsed` | first-run(e2e), plan(e2e), recovery(e2e), timer-results(e2e), tbar |
| `timer-node` | shortcuts, tbar |
| `timer-pause` | shortcuts, tbar |
| `timer-recovered` | recovery(e2e), tbar |
| `timer-stop` | plan(e2e), timer-results(e2e), tbar, firstrun |
| `toast` | data(e2e), data.hooks, celebrations, mastery.outline, mastery.panel, tbar, overlays |
| `toast-region` | app, overlays |
| `toast-undo` | data.hooks, log, masteries, mastery.panel, overlays |
| `today-plan` | plan(e2e), home |

Total distinct id strings or patterns queried by tests: 293

## Appendix B. Copy contract: strings that tests assert

Key names were resolved by searching the locale files for each asserted fragment; "e2e" marks Playwright. "Exact" means `toBe` or `toHaveText` on the whole text; otherwise a substring or regex. Interpolated values come from the fixtures of the tests.

| Key (ns:path) | EN asserted | ZH asserted | Where |
|---|---|---|---|
| `common:app.title` | `I Wanna Be A Master` (exact `textContent` of the only h1) | `我想成为大师` | `tests/smoke.test.ts:118`; `app.test.tsx:122`; e2e `boot.spec.ts:20` |
| `common:app.loading` | `Loading` | | `shortcuts.test.tsx:123` |
| `nav:nav.label` | `Main navigation` | | `app.test.tsx:30` |
| `nav:nav.plan` | `Plan` (via `i18n.t`) | `计划` (exact `textContent` of `nav-plan`) | `app.test.tsx:73,164-165` |
| `nav:nav.settings` | any text | must differ from EN and contain CJK | e2e `locale.spec.ts:11-16` |
| `common:duration.minutes_one/_other` | `1 minute`, `2 minutes`, `30 minutes`, `15 minutes` | `1 分钟` | `app.test.tsx:166-168`; `tbar.test.tsx:280`; `honest.test.tsx:66` |
| `common:duration.echo` with unit words | `= 6,000 min = 100 h`; `= 1,000 min = 16 h 40 min`; `= 90 min = 1 h 30 min`; `= 120 min = 2 h`; `= 30 min`; `= 2 min` | `= 90 分钟 = 1 小时 30 分钟` | `inputs.test.tsx:48,68-109` |
| `common:duration.invalid`, `.range` | `90, 1h30`; `between 1 and 720` | | `inputs.test.tsx:130,133` |
| `common:dialog.close` | `Close dialog` (aria-label) | | `overlays.test.tsx:41` |
| `common:dialog.typeToConfirm` | | `输入“钢琴”以确认` | `overlays.test.tsx:131` |
| `common:action.confirm` | | `确认` (exact, `confirm-ok`) | `overlays.test.tsx:132` |
| `common:action.undo` | `Undo` (button name) | | `plan.test.tsx:128,273`; `benchmarks.test.tsx:217` |
| `common:action.retry`, `common:error.boundaryTitle` | `Try again`; `Something went wrong on this page.` | | `primitives.test.tsx:204,222` |
| `common:toast.dismiss` | `Dismiss` | | `overlays.test.tsx:185` |
| `common:combobox.noResults` | `No matches` | | `inputs.test.tsx:263` |
| `timer:bar.mode`, `timer:prompt.stopAtLabel`, `timer:bar.countdownProgress` | labels `Mode`, `Time you stopped`; progressbar name `Countdown progress` | | `tbar.test.tsx:129,241,333,133,364` |
| `timer:announce.elapsed_*`, `timer:announce.stopped` | `1 minute of practice`, `3 minutes of practice`, `6 minutes of practice`; `Timer stopped` | | `tbar.test.tsx:81,350`; `primitives.test.tsx:171` |
| `timer:toast.switched` | `Saved 12 min on` | | `tbar.test.tsx:161` |
| `R/features/timer/format.ts` `clock()` | `10:00`, `01:30`, `05:00`, `06:00` | | `tbar.test.tsx:64,111,132,346,349` |
| `home:home.plan.heading`, `.status.planned\|inProgress\|done` | `Planned`, `In progress`, `Done` | `今日计划`, `已计划` | `home.test.tsx:158,163,183,230-231` |
| `home:home.plan.empty` | `Nothing planned today. Add a block if it helps.` | | `home.test.tsx:139` |
| `home:home.atRisk` | `Practise 15 minutes today and the flame stays lit` | | `home.test.tsx:101` |
| `home:home.plan.archived`, `plan:block.archived` | `This goal is archived. Restore it to start a timer.` | | `plan.test.tsx:259` |
| mastery card aria-label, achievements bar label (zh) | | `^打开.+：.+，.+$` and `^.+：已完成 .+$`, never `: `, `, ` or `{{` | `home.test.tsx:209-221` |
| `plan:group.earlier`, `plan:editor.date\|start\|note` | `Earlier`, `Date`, `Start time (optional)`, `Note (optional)` | | `plan.test.tsx:226,69,85,102,324,392` |
| `plan:repeat.count_*`, `plan:status.*`, `plan:block.planned` | `12 blocks`, `11 blocks`; `In progress`, `Done`, `Planned`, `Not done`; `of 1 ?h planned` | `已计划`, `未完成`, `移到今天`, `\d+ 个计划块` | `plan.test.tsx:122,135,186-232,375,343-348` |
| `results:line` | `Nice. 47 min closer to ten thousand hours.` | `不错。离一万小时又近了 47 分钟。` | `results.test.tsx:38,79` |
| `results:plan.today` | `Today's plan: 2 of 3 blocks done`; e2e exact `Today's plan: 1 of 1 blocks done` | `今日计划：已完成 2 / 3 个计划块` | `results.test.tsx:60,78`; e2e `plan.spec.ts:35` |
| `results:chain.gained`, `.progressOnly`, `.day.crossed`, `.empty.title` | `Chain: day 3 to day 4`; `Progress only`; `Daily target reached`; `Nothing to show yet`; `1 h to 1 h 47 min`; ring label `57 min of 30 min`; rank text `Learner` | | `results.test.tsx:42-92` |
| `celebrations:achievement.title`, `.digest.title_*`, `.rankUp.title`, compact toasts | `Unlocked: <name>`; `things worth noting`; `You reached Apprentice`; `+12 min. Plan: 2 of 3 blocks`; `+1 h 15 min`; date `Feb 3, 2001`; absent `Today counts` | | `celebrations.test.tsx:50,79,110,169-170,254,263,300` |
| `achievements:*` | `Show all {n} rungs`; `Waiting for Steam`; `Sent to Steam`; `Found on Steam`; `In-game only` plus the 100-achievements sentence; `history edited`; `120 of 1,000 credited hours`; `best chain 41 of 50 days`; `Discovery`; `???`; link /honest page/ | `连续练习`, `仅限游戏内` | `achievements.test.tsx:40-149` |
| `benchmarks:*` | `Reached`, `Upcoming`, `Past target date`, `Reached on`, `Counts for Steam: no\|yes`, `less than 1 h above`, `at least 1 h above`, `counts once you reach it`, `Only time that counts for Steam`, `/a day/`, `as many benchmarks as it can hold`, label `Label` | | `benchmarks.test.tsx:61-268` |
| `settings:*` | headings `Settings`; `Pick a whole hour from 0 to 6.`; `Only .json and .csv files can be imported.`; `Exported to /tmp/x.json`; `/CSV files can only be merged/`; `Not connected`; `Never`; `Steam: not connected` (accessible name); `Steam account`; `for this game`; e2e `/Imported .* 10 sessions/` | heading `设置` | `settings.test.tsx:65-321`; e2e `data.spec.ts:39` |
| `errors:*`, `log:*` | `That time hasn't happened yet.`; `That's too short to save.`; `more than 1 hour ago`; `progress only`; `Prior experience updated.`; row times `00:30`, `00:00` | `还没到呢` | `log.test.tsx:69-132,262,292,320` |
| `honest:*` | `no Rest Tokens`; `15 minutes`; `Ericsson` | `格拉德威尔`, `《异类》`, `艾利克森`, `《刻意练习》` | `honest.test.tsx:63-106` |
| `mastery:*` | `0 h of 10,000 h`; `Back to Masteries`; tabs `Outline`, `Graph`, `Mosaic`; `Goal graph`; `Goals with practice and target`; `Credited hours by top-level goal`; `/Hour mosaic, 5 credited hours/`; `Prior experience: 2 h`; `New goal`; `Unarchive`; `That's as deep as goals go.`; `and 1 more block`; `Benchmark: First 100` | tabs `大纲`, `导图`, `小时方格` | `mastery.views.test.tsx:14-67`; `mastery.panel.test.tsx:123-287`; `mastery.outline.test.tsx:21,124,159` |
| `masteries:*` | `Nothing here yet.`; `Unarchive`; heading `Archived` | | `masteries.test.tsx:41-85` |
| `onboarding:*` | `A name needs at least 2 characters.`; `Typed "piano master"? We'll keep "piano".`; `Hours you already have. They raise your rank, nothing else.`; `0 to 10,000`; `Just the goal`; `10,000 h`, `1,000 h`, `1,500 h`; `Computer Science` | `我想成为` and `大师` as separate text nodes; `1,000 小时` | `onboarding.test.tsx:47-82,173,218,243,272-277` |
| `stats:*` | `Road to 10,000: Piano`; `10 min`; `5 min` | heading `统计` | `stats.test.tsx:77-78,123,145` |
| `about:about.version` | `Version <x>` | heading `致谢` | `about.test.tsx:15,24` |

## Appendix C. Renderer modules imported directly by tests

Test-only helpers (`testing`, `testkit`, `test-utils`) are omitted. A rename, move or deletion of any module below needs the listed tests updated in the same change.

| Area | Module (path under `src/renderer/src/`) | Imported by test(s) |
|---|---|---|
| (root) | `App` | app, firstrun, smoke |
| (root) | `data` | benchmarks, home, masteries, mastery.panel, onboarding, plan, settings, tbar |
| app | `app/Shell` | app, routes, screens.axe, shortcuts |
| app | `app/appearance` | app |
| app | `app/hosts` | app |
| app | `app/i18n` | achievements, app, settings |
| app | `app/i18n-glob` | app |
| app | `app/providers` | app, firstrun, smoke |
| app | `app/router` | app, mastery.views, onboarding, router, routes, screens.axe, shortcuts |
| app | `app/routes` | app, routes, screens.axe, shortcuts |
| data | `data/appearance` | data.transport |
| data | `data/core` | data.mirror |
| data | `data/index` | data.hooks |
| data | `data/mirror` | data.transport |
| data | `data/rollover` | data.rollover |
| data | `data/transport` | data.transport |
| ui | `ui/Button` | overlays |
| ui | `ui/ComboBox` | inputs |
| ui | `ui/ConfirmDialog` | overlays |
| ui | `ui/Dialog` | overlays, shortcuts |
| ui | `ui/DurationField` | inputs |
| ui | `ui/EmptyState` | primitives |
| ui | `ui/ErrorBoundary` | primitives |
| ui | `ui/Field` | inputs |
| ui | `ui/HatchedBar` | primitives |
| ui | `ui/LiveAnnouncer` | primitives |
| ui | `ui/ProgressBar` | primitives |
| ui | `ui/Ring` | primitives |
| ui | `ui/Select` | primitives |
| ui | `ui/Switch` | primitives, switch.boundary |
| ui | `ui/Tabs` | primitives |
| ui | `ui/Toast` | overlays, primitives |
| ui | `ui/Tooltip` | primitives |
| ui | `ui/ime` | inputs, parseDuration |
| ui | `ui/parseDuration` | parseDuration |
| visuals | `visuals/bonsai` | bonsai, layout.perf |
| visuals | `visuals/digits` | medal |
| visuals | `visuals/flame` | medal |
| visuals | `visuals/graphModel` | graphModel |
| visuals | `visuals/index` | components, treeGraph |
| visuals | `visuals/medal` | medal |
| visuals | `visuals/mosaic` | mosaic |
| visuals | `visuals/palette` | bonsai, components, medal, mosaic |
| visuals | `visuals/sigil` | medal |
| visuals | `visuals/treeLayout` | graphModel, layout, layout.perf, treeGraph |
| feel | `feel/Confetti` | prt |
| feel | `feel/particles` | prt |
| feel | `feel/rng` | prt |
| feel | `feel/useReducedMotion` | prt |
| audio | `audio/engine` | aud |
| audio | `audio/sfx` | aud |
| audio | `audio/voices` | aud |
| features | `features/about/credits` | about |
| features | `features/about/index` | about |
| features | `features/achievements/index` | achievements |
| features | `features/achievements/model` | achievements |
| features | `features/benchmarks/host` | benchmarks |
| features | `features/benchmarks/index` | benchmarks |
| features | `features/celebrations/CelebrationHost` | celebrations |
| features | `features/celebrations/audio` | celebrations |
| features | `features/celebrations/session` | celebrations, results |
| features | `features/home` | onboarding |
| features | `features/home/header` | home |
| features | `features/home/index` | home |
| features | `features/honest/credit` | honest |
| features | `features/honest/index` | honest |
| features | `features/log/BaselineDialog` | log |
| features | `features/log/ManualDialog` | log |
| features | `features/log/host` | log |
| features | `features/log/index` | log |
| features | `features/log/reason` | reason |
| features | `features/masteries/index` | masteries |
| features | `features/mastery/TitleInput` | mastery.panel |
| features | `features/mastery/Workspace` | mastery.panel, mastery.views, shortcuts |
| features | `features/mastery/index` | mastery.views |
| features | `features/onboarding/Planting` | onboarding |
| features | `features/onboarding/host` | onboarding |
| features | `features/onboarding/index` | onboarding |
| features | `features/onboarding/templates` | onboarding |
| features | `features/plan/host` | plan |
| features | `features/plan/index` | plan |
| features | `features/results/index` | results |
| features | `features/settings/header` | settings |
| features | `features/settings/index` | settings |
| features | `features/settings/model` | settings |
| features | `features/stats/index` | stats |
| features | `features/timer/Prompts` | tbar |
| features | `features/timer/TimerBar` | shortcuts, tbar |

## Appendix D. Every place that spells out a full `DevicePrefs`

| File:line | Kind |
|---|---|
| `src/shared/types.ts:86-98` | the interface (frozen contract) |
| `src/shared/schema.ts:196-212` | `prefsShape`, `DevicePrefsSchema`, `PrefsPatchSchema` |
| `src/main/persistence/files.ts:67-81` | `defaultPrefs` (used by load, by every persistence test) |
| `R/data/mirror.ts:12-24` | `EMPTY_PREFS` |
| `R/dev/memoryTransport.ts:28-41` | `defaultMemoryPrefs`; merge on `prefs.update` at :130-134 (no validation) |
| `scripts/seed-save.mjs:59-72` | literal written to `device.json` for e2e and `seed-save` |
| `R/data/data.mirror.test.ts:49-61` | typed `Snapshot` literal (typecheck) |
| `src/shared/contract.test.ts:309-321` | exact-type assertion (typecheck) |
| `tests/seed/seed-save.test.ts:39-40` | parses the seeded file with `DevicePrefsSchema` |

Partial prefs overrides that need no change: `createTestCore({ prefs: { sound: true } })` and similar (`tbar.test.tsx:118`, `celebrations.test.tsx:194,209,222,228,267,275,332,348`, `settings.test.tsx:353`).

## Appendix E. How the numbers in this file were produced

- Test run: `IWBAM_TASK=map node node_modules/vitest/vitest.mjs run --project node --project renderer --reporter=dot` (116 files, 1,444 tests); file list from `vitest list --filesOnly`.
- Coverage: `IWBAM_TASK=map node scripts/test-dir.mjs --all`; per layer from `.coverage/map/coverage-final.json` (statement-lines; headroom = covered / 0.6 - total).
- Typecheck: `tsc --noEmit --composite false --incremental false --pretty false -p tsconfig.<core|node|web|test>.json`.
- Lint: `node node_modules/eslint/bin/eslint.js --no-cache --max-warnings 0 .`; line counts with the real rule via `--rule '{"max-lines":["error",{"max":445,"skipBlankLines":true,"skipComments":true}]}'` on `repository.ts` (446 lines).
- Build: `node node_modules/electron-vite/bin/electron-vite.js build --outDir .out/<probe>` then inspected and deleted. Selftest: `node scripts/selftest.mjs`.
- Zod probes: a script run with the repo's `zod` 4.6.5 and a scratch `tsc` project in `/tmp/tscheck` (paths mapped to the repo's `node_modules/zod`).
- `?raw` and glob: `loadTs('/tmp/rawprobe/probe.ts')` through `scripts/lib/load-ts.mjs`.
- Contrast: the repo's own formula (`tests/a11y/tokens.contrast.test.ts:27-38`) applied to the Pixel Quest palette in `specs/D-pixel-quest.md` section 4.
- Test-id, role, text and import inventories: small scanners over the test files (regexes for `ByTestId`, `ByRole`, `ByText`, `ByLabelText`, `toHaveTextContent`, imports); Appendix B keys were resolved by searching the locale JSON for each asserted fragment.
- Scratch files lived in `/tmp` only. Cleaned: `.out`, `.coverage`, `.cache/vitest/map`.
