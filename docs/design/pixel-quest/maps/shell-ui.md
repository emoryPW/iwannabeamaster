# Shell and shared UI map (Pixel Quest build)

Branch `redesign/pixel-quest`, HEAD `2d95177`, surveyed 2026-10-07. This is a read-only map for the design and implementation plan. No source file was changed and nothing was built or run (no Electron, no vitest, no `npm run shot`). Everything below comes from reading code, configs, tests and the Pixel Quest spec. Statements marked **[needs a run]** are inferences from code that a plan step must verify before the design relies on them.

Path shorthand: `R/` = `src/renderer/src/`, `T/` = `tests/`, `S/` = `docs/design/v2-proposals/`. Line numbers are at HEAD.

## 中文摘要

- 外框结构：`index.html` -> `main.tsx` -> `CoreProvider` -> `App` -> `Shell`。Shell 目前只有三块：左侧栏（13rem）、顶部 header（计时条 + 庆祝宿主 + 两个头部插槽）、可滚动的 `main`。没有 HUD，也没有底部栏。
- 样式：Tailwind v4（CSS 优先）加三个很小的 CSS 文件。全应用约 300 处用语义类（`bg-paper*`、`text-ink*`、`border-line*`），所以改令牌就能换色，但圆角、1px 边框、字重、字号要靠别的杠杆。
- 主题 = `<html data-theme>`；减少动效 = `<html data-reduce-motion>`；界面缩放 = `--ui-scale`（影响根字号）并且同时调用 Electron 的 `setZoomFactor`。按代码判断缩放被应用了两次（需要实机确认），这直接影响“整数像素缩放”。
- 字体：只装了 Inter、Noto Sans SC、JetBrains Mono（后者没有任何地方使用）。像素字体都没装；CSP 不允许 Google Fonts，必须走 `@fontsource` 打包（包都存在，版本 5.3.0，OFL）。
- CSP 是 `index.html` 里的 meta，字符串被 `T/smoke.test.ts` 原样断言；允许 `data:` 字体和图片、`blob:` 图片，禁止 eval 和任何远程资源。
- 单元测试不加载 CSS，只锁定 test id、角色、DOM 嵌套、少数 class 字符串和令牌十六进制值。9 处 `<Select>` 用的是原生 `<select>`（e2e 用 `selectOption`），自定义像素下拉必须保留原生控件。
- 规格与现有外框的差异见第 12 节；必须保留的东西见第 15 节；风险最高的耦合见第 16 节（按优先级排序）。

## 0. Confidence legend and scope

- No marker: read directly in the cited file.
- **[inferred]**: follows from code and config but was not observed running.
- **[needs a run]**: plausible from code, but the result depends on Chromium or Electron behaviour that this survey did not exercise.
- Covered: `R/App.tsx`, `R/main.tsx`, `src/renderer/index.html`, `R/app/*`, `R/ui/*`, `R/styles/*`, `R/feel/*`, `R/audio/*` (only where it touches visuals), the shell-mounted parts of `R/features/timer`, `R/features/celebrations` and the header and host modules, plus the main-process security and window code and every test or script that pins any of these.
- Not covered: the internals of feature pages (home, plan, masteries and so on), `src/core/views`, the data layer beyond the hooks the shell uses, Steam, persistence.

## 1. Facts the plan must start from

1. **Frame today.** `Shell` (`R/app/Shell.tsx:65-97`) is a flex row: `<aside>` sidebar (`w-52` = 13rem) and a column with `<header data-testid="app-header">` (timer bar, celebration host, header slots) above a scrolling `<main class="p-6">`. There is no HUD and no bottom bar. The timer lives in the top header.
2. **Styling stack.** Tailwind 4.3.3 through `@tailwindcss/vite`, CSS-first (`R/styles/index.css:1-31`), plus `tokens.css` (105 lines) and `base.css` (52 lines). No `tailwind.config`. The two plain CSS files are imported after Tailwind and are un-layered, so they beat Tailwind utilities on any shared property.
3. **Class surface of the app (excluding tests).** `text-ink-soft` 108, `text-sm` 117, `font-semibold` 46, `font-medium` 37, `border-line` 34, `border-line-strong` 13, `bg-paper-raised` 24, `bg-paper-sunken` 22, `rounded-lg` 21, `rounded-xl` 16, `rounded-full` 17, `rounded` 7, inline `style={{` 26. See Appendix A. These are the places where a reskin either works through tokens or has to touch call sites.
4. **Theme, motion, scale, language** are all written to `<html>` by one function, `applyAppearance` (`R/app/appearance.ts:22-29`), called from one effect (`R/App.tsx:26`). See section 4.
5. **UI scale is applied twice** by code reading: as `--ui-scale` on `<html>` (root font-size) and as Electron `setZoomFactor`. **[needs a run]** to confirm the visual effect, but it is the main obstacle to integer pixel scaling (risk R1).
6. **Fonts.** `R/main.tsx:1-3` imports three `@fontsource-variable` CSS files. No pixel font is installed. JetBrains Mono is loaded and never used by any class or style. The CSP forbids remote fonts, so the mockups' Google Fonts links cannot be reused (section 5).
7. **CSP** is a `<meta>` in `src/renderer/index.html:5-8`, asserted verbatim by `T/smoke.test.ts:20-21,57-61`. It allows `data:` fonts, `data:` and `blob:` images, no `blob:` fonts, no eval, no remote anything (section 3).
8. **Tests are CSS-blind.** No renderer test imports CSS, and jsdom does not lay anything out. The suites pin test ids, roles, DOM nesting, a handful of class strings, token hex values and CSP text (section 11). Visual regressions are caught only by `npm run shot` and a manual real-browser axe pass that is wired into neither `package.json` nor CI.
9. **Seams exist for** tokens, the `Appearance` object, the 17 components in `ui/`, the glob-discovered header slots and dialog hosts, the SVG `Palette`, `Confetti` colours and the audio cue table. There is **no seam** for the roughly 300 raw class strings in feature pages, six raw `<button>` sites that bypass `Button`, 26 inline pixel styles, the goal graph's text-width constants, or the fixed offsets of the toast and celebration regions.
10. **Prefs are a strict zod object** (`src/shared/schema.ts:196-212`). A new `skin` or `readableText` preference touches at least seven files and, if added as a required key, makes every existing `device.json` fail validation and reset to defaults (risk R12).

## 2. Boot sequence and component tree

```
src/renderer/index.html  (html lang="en", CSP meta, <div id="root">, <script type=module src=/src/main.tsx>)
R/main.tsx
  imports: @fontsource-variable/{inter,noto-sans-sc,jetbrains-mono}/wght.css, ./styles/index.css      (main.tsx:1-4)
  pickTransport()   non-release: ?demo=1 or no bridge -> dev memory transport; else electronTransport()  (main.tsx:23-39)
  createRoot(#root).render(
    <StrictMode>
      transport
        ? <CoreProvider transport fallback={<div data-testid="core-loading" aria-busy="true"/>}>   (providers.tsx:22-61)
            <Root>                      prefs + steam.language from mirror -> appearanceFromPrefs   (main.tsx:41-45)
              <App appearance={...}>    (App.tsx:18-52)
                <I18nextProvider i18n={createI18n(resolved.lang)}>
                  <ErrorBoundary>                          outer boundary, ui/ErrorBoundary.tsx
                    <ToastProvider>                        children, then <div data-testid="toast-region"> (fixed, bottom-right)
                      <LiveAnnouncer>                      children, then live-polite and live-assertive (sr-only)
                        <Shell router onRouteRendered>     app/Shell.tsx
                          <router.Provider>
                            <div class="flex h-full bg-paper text-ink">
                              <Sidebar/>                   <aside> <h1> + <nav aria-label="Main navigation"> <a data-testid="nav-<route>"> x8
                              <div class="flex min-w-0 flex-1 flex-col">
                                <header data-testid="app-header">
                                  <TimerBar/>  <CelebrationHost/>  <div class="ml-auto"><HeaderSlots/></div>
                                </header>
                                <main class="min-h-0 flex-1 overflow-auto p-6">
                                  <ErrorBoundaryByRoute key={path}> <Outlet/> </..>   -> lazy page in <Suspense fallback=PageLoading>
                                </main>
                              </div>
                            </div>
                            <DialogHosts/>                 <div data-testid="dialog-hosts"> glob-discovered host modules
                          </router.Provider>
                        </Shell>
        : <BridgeMissing/>   role="alert" data-testid="bridge-missing", inline style, English only  (main.tsx:47-59)
```

Facts that matter for a new frame:

- `Dialog` portals to `document.body` (`R/ui/Dialog.tsx:78-114`), so dialogs are **outside** `#root`. Any skin CSS must hang off `html` attributes or custom properties on `html`, never off `#root` descendants.
- The toast region (`R/ui/Toast.tsx:92-102`) and the live regions (`R/ui/LiveAnnouncer.tsx:27-32`) are rendered by providers, outside `Shell`. They are not affected by Shell layout.
- `html, body, #root { height: 100% }` (`R/styles/base.css:4-8`), `Shell`'s root is `flex h-full`, and only `<main>` scrolls. The document itself never scrolls.
- `data-ready="1"` is written on `<html>` once the first route has rendered and `document.fonts.ready` resolved (`R/App.tsx:28-39`). E2E (`e2e/support/launch.ts:97`), `scripts/shot.mjs:58` and `T/a11y/run-axe.mjs:55` wait on it. Keep it.
- Until the first snapshot arrives, only `core-loading` renders (an empty `div`), with `body` background from CSS. `applyAppearance` has not run yet, so the first paint follows the OS colour scheme even if the player forced a theme.

## 3. `index.html`, CSP and hardening

### 3.1 The page

`src/renderer/index.html` (16 lines): `<html lang="en">` (the real language is set later by `applyAppearance`), UTF-8, the CSP meta (lines 5-8), viewport meta (`width=device-width, initial-scale=1.0`, harmless in Electron), `<title>I Wanna Be A Master</title>`, `#root`, module script `/src/main.tsx`. No theme attribute, no class on `body`, no preload hints, no `color-scheme` meta (CSS `color-scheme` in `tokens.css` does that job).

The window title is not the page title: main blocks `page-title-updated` (`src/main/app/window.ts:82`) and sets elapsed-time titles itself.

### 3.2 The policy and what it means for Pixel Quest

Value (`index.html:7`): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'`

| Directive | Allows | Consequence for the redesign |
| --- | --- | --- |
| `script-src 'self'` | bundled scripts only | No inline script, no `eval` or `new Function` (a Playwright test proves eval is blocked: `e2e/boot.spec.ts:27-40`), no remote JS. The mockups' inline painter script must become bundled TS. The dev server adds `'unsafe-inline'` and its origin for Fast Refresh (`electron.vite.config.mts:7-22`); production does not. |
| `style-src 'self' 'unsafe-inline'` | local CSS, `<style>`, `style=""` | React `style={{}}`, `setProperty` and generated `<style>` all work. Remote stylesheets (Google Fonts CSS) do not. |
| `img-src 'self' data: blob:` | bundled images, data URIs, object URLs | `canvas.toBlob` -> `blob:` URL images and Vite-inlined small assets (under 4 KB by default) work. |
| `font-src 'self' data:` | bundled woff2, data URI fonts | `@fontsource` files work (Vite emits hashed files, or inlines small slices as `data:`). **No `blob:`**: a `FontFace` built from an object URL is blocked. No remote fonts. |
| `connect-src 'self'` | same origin | No remote fetch. Under the packaged `file://` origin, `fetch()` of local files is refused by Chromium regardless of CSP **[needs a run]**, so sprite data must be imported by the bundler, not fetched. |
| `media-src 'self' blob:` | audio URLs | Unused: sound is WebAudio buffers (`R/audio/engine.ts:105-114`). |
| `object-src 'none'`, `base-uri 'none'` | none | `<object>`, `<embed>`, `<base>` are unavailable. |
| absent: `worker-src`, `frame-src`, `form-action`, `manifest-src` | fall back to `default-src 'self'` | `blob:` workers are blocked. Not needed: the spec draws once, on the main thread. |

Unaffected by the policy (so the Pixel Quest approach is allowed): 2D canvas drawing and `Path2D`, `image-rendering: pixelated`, inline SVG in the DOM (`R/visuals/Svgs.tsx:16-24` already injects SVG strings with `dangerouslySetInnerHTML`), CSS `steps()` animations, `<img>` or CSS `background-image` with `data:` URIs, `@font-face` with bundled files.

Two Chromium behaviours to test early **[needs a run]** because the packaged app loads over `file://` (`src/main/app/window.ts:19-23`):

- CSS `mask-image: url(some.svg)` from a separate file is fetched in CORS mode and is usually refused for `file:` origins. Use `data:` URIs, inline SVG or canvas instead.
- `getImageData` on a canvas that drew an `<img>` loaded from a `file:` URL throws a SecurityError (tainted canvas). The spec's icon pixelator avoids this by building icons from `Path2D` strings drawn on its own canvas (`S/specs/D-pixel-quest.md:123-127`); keep it that way (path data as TS strings or `?raw` imports, not image files).

### 3.3 Where the policy is pinned

| Check | File | What it asserts |
| --- | --- | --- |
| Exact string | `T/smoke.test.ts:20-21,57-61` | `index.html` contains `content="<the string above>"` verbatim. Any change to any directive fails this test. |
| Required directives | `src/main/app/security.ts:5-9,23-39`, tested in `src/main/app/security.test.ts:33-50` | `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `script-src` contains `'self'` and not `'unsafe-eval'`. Font, image, style and connect directives are free. |
| Runtime check | `src/main/index.ts:169-178` | Packaged builds read `index.html` and log `CSP check failed` on problems. It logs only. |
| Eval blocked | `e2e/boot.spec.ts:27-40` | Loads a probe script and expects `eval` to throw. |
| Dev origin | `electron.vite.config.mts:7-22` | Serve-only plugin rewrites `script-src` and `connect-src` for the Vite origin. It matches the literal substrings `script-src 'self'` and `connect-src 'self'`, so keep those substrings. |

### 3.4 Window and session hardening (`src/main/app/security.ts`, `window.ts`)

- `webPreferences` (`window.ts:72-78`): `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, `webSecurity: true`, preload at `out/preload/index.js`. The preload must stay CommonJS-compatible; do not add `"type": "module"` to `package.json` (`T/smoke.test.ts:39-41`).
- `hardenContents` (`security.ts:65-77`): blocks `will-navigate` and `will-redirect` to non-app URLs, blocks webviews, denies `window.open` and forwards only allow-listed https links to the system browser.
- `denyPermissions` (`security.ts:79-82`, called `src/main/index.ts:106`): every permission request and check is denied.
- Window: 1280x800, minimum 960x640, `show: false` until `ready-to-show` (`window.ts:65-70,86-89`). No `backgroundColor`, no `frame: false`, no `titleBarStyle`. A dark skin shows the default window background while resizing; an optional `backgroundColor` is a main-process change.
- Zoom: `setZoomFactor(prefs.uiScale)` at `ready-to-show` (`window.ts:84-89`, value from `src/main/index.ts:190`) and again on `system:setZoom` (`window.ts:96-99`, validated 0.8-2 in `src/main/ipc/system.ts:12,53-58`).

## 4. Appearance pipeline: theme, reduce motion, UI scale, language

All four live in `DevicePrefs` (`src/shared/types.ts:86-98`: `language`, `theme`, `uiScale`, `reduceMotion`, plus `sound`, `volume`, `quiet`, `resultsMode`). They reach the DOM through one path:

```
DevicePrefs (device.json, main) --snapshot/core:change--> zustand mirror (R/data/mirror.ts, EMPTY_PREFS at :12-24)
  -> Root:    appearanceFromPrefs(prefs, steam.language, navigator.language)     R/data/appearance.ts:6-17
  -> App:     resolved = { ...appearanceFromHash(hash, navigator.language), ...appearance }   App.tsx:20-22
  -> effect:  applyAppearance(document.documentElement, resolved)                App.tsx:26 -> appearance.ts:22-29
  -> CSS:     tokens.css / base.css read html[data-theme], html[data-reduce-motion], --ui-scale, html[lang]
  -> JS:      createI18n(resolved.lang), usePalette (theme), useReducedMotion, CelebrationHost, Confetti
```

Two things about precedence: `appearanceFromPrefs` always returns all four keys, so in a real Electron run the hash `?theme=` and `?lang=` are overridden by prefs (`App.tsx:21`). They only work because `main.tsx:25-35` feeds the hash into the dev or demo transport's prefs, which is the path `scripts/shot.mjs` and `T/a11y/run-axe.mjs` use (`?demo=1&lang=&theme=`). In a release build there is no memory transport (`__RELEASE__`, `main.tsx:24`), so the hash does nothing.

### 4.1 Theme

- **Values**: `'system' | 'light' | 'dark'`. Settings control: `R/features/settings/General.tsx:38-48` (`settings-theme`).
- **DOM**: `applyAppearance` sets `data-theme="light|dark"` on `<html>` or deletes the attribute for `system` (`appearance.ts:24-25`).
- **CSS** (`R/styles/tokens.css`): `:root` = light tokens (3-39). `:root[data-theme='dark']` = dark (41-61). `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { ...same dark values } }` (63-85). `color-scheme: light|dark` is set in each block, which also themes native scrollbars, `<select>` popups and date/time inputs.
- **Tailwind**: `R/styles/index.css:5-31` maps the colour tokens (paper, ink, line, accent, jade, gold, danger, vermilion, goal-1..8; not `--focus`, `--shadow` or `--scrim`) to `--color-*` variables (`--color-paper: var(--paper)` and so on), so `bg-paper`, `text-ink` and the rest follow the theme with no per-class dark variants. No `dark:` variant is used anywhere.
- **JS consumers**: `R/visuals/usePalette.ts:5-19` reads the palette with `getComputedStyle` and re-reads on a `MutationObserver` filtered to the `data-theme` attribute only, plus the system `prefers-color-scheme` change event. It feeds all SVG builders and `HourMosaic`'s canvas. A new attribute such as `data-skin` is **not observed** (risk R9).
- **Tests**: `R/app/app.test.tsx:109-123` (hash theme -> `data-theme`), `:130-152` (`applyAppearance` attributes), `T/a11y/tokens.contrast.test.ts` (both themes plus the media block mirror).
- Not covered by `[data-theme]`: component-level colours that are hard-coded hex (the `Confetti` default colours, `R/feel/particles.ts:45`; the SVG palette fallbacks in `R/visuals/palette.ts:15-39`).

### 4.2 Reduce Motion

- **Values**: `'system' | 'on' | 'off'` (`General.tsx:59-69`, `settings-motion`). DOM: `data-reduce-motion="on|off"` or absent for `system` (`appearance.ts:26-27`).
- **CSS** (`tokens.css:87-105`): `html[data-reduce-motion='on'] *` and, under `@media (prefers-reduced-motion: reduce)`, `html:not([data-reduce-motion='off']) *` force `animation-duration: 0.01ms !important`, `animation-iteration-count: 1 !important`, `transition-duration: 0.01ms !important`, `scroll-behavior: auto !important`. This is a blanket rule over every element and pseudo-element, so every transition in the app collapses (progress width, switch knob, colour transitions).
- **JS has three separate computations** that do not agree:
  1. `R/feel/useReducedMotion.ts:14-28` reads only the OS media query, OR-ed with a `pref` boolean.
  2. `R/features/celebrations/CelebrationHost.tsx:65-66`: `reduceMotion = pref === 'off' ? false : useReducedMotion(pref === 'on')`. Here `off` beats the OS.
  3. `R/features/onboarding/Wizard.tsx:55`: `useReducedMotion(pref === 'on')`. Here `off` does **not** beat the OS.
  Plus `Confetti` takes its own `reduceMotion` prop and the OS (`Confetti.tsx:26-28`).
- **Effect on the planned art**: a CSS `steps()` flame (spec section 14) is also hit by the blanket rule. With `animation-duration: 0.01ms` and 1 iteration, a `steps(3)` animation completes immediately. For the spec's "frame 1 under Reduce Motion" the **un-animated base style must itself show frame 1**, and the animation must not use `animation-fill-mode: forwards`.
- **Tests**: `R/app/app.test.tsx:142-152`, `R/feel/prt.test.tsx:118-134`, `R/features/celebrations/celebrations.test.tsx:190-216` (reduced card, `animationDuration` 150 ms inline, no `canvas` in the document).

### 4.3 UI scale (and the double application)

- **Values**: 0.8 to 2.0 (`src/shared/constants.ts:40-41`), presets 80, 90, 100, 110, 125, 150, 175, 200 (`R/features/settings/model.ts:12-19`). Control: `General.tsx:49-58` (`settings-scale`).
- **Path A, CSS**: prefs -> `Appearance.uiScale` -> `root.style.setProperty('--ui-scale', clamp(0.8..2))` (`appearance.ts:28`) -> `html { font-size: calc(16px * var(--ui-scale)) }` (`base.css:1-3`). Every Tailwind size in `rem` (text, spacing, `w-52`, radii) scales; anything in `px` does not (Ring `size` 96, progress and HatchedBar `height` 5 to 12, the `style={{ width: 150 }}` custom countdown field, `maxWidth: 360` in the node picker, the Confetti canvases).
- **Path B, Electron**: `General.tsx:12-16` `setScale` does both `update({ uiScale })` **and** `core.transport.invoke('system:setZoom', { factor })`, which calls `webContents.setZoomFactor` (`window.ts:96-99`). The saved value is also applied at startup (`window.ts:84-89`). The unit test pins both calls: `R/features/settings/settings.test.tsx:89-94`.
- **Result by code reading [inferred, needs a run]**: at 150% the zoom factor is 1.5 and the root font-size is 24 CSS px, so `rem`-sized layout renders at 2.25x of baseline while `px`-sized parts render at 1.5x; the layout viewport is 853 CSS px wide in a 1280 window, and breakpoint media queries (`md:`, `lg:` in `Home`, `MasteryWorkspace`) evaluate against that narrower viewport. At 200% the layout is 4x for rem and the viewport is 640 CSS px. Nothing in the repo tests a non-1 scale.
- **Why it matters**: the Pixel Quest spec wants integer scaling ("snap to 2x, 3x, 4x, 6x and re-rasterise", `S/specs/D-pixel-quest.md:249,258`). The effective number of device pixels per CSS pixel is `window.devicePixelRatio`, which in Chromium already includes both the OS display scale and the page zoom factor **[needs a run]**. The plan must choose one mechanism (zoom factor or root font-size or a CSS custom-property pixel unit) and keep `app.test.tsx:142-152` and `settings.test.tsx:89-94` in step.

### 4.4 Language

- **Values**: `prefs.language` `'auto' | 'en' | 'zh-CN'`; resolved by `resolveLanguage(pref, steamLanguage, navigator.language)` (`src/shared/i18n/resolveLanguage.ts:20-28`: setting, then Steam `schinese`, then OS locale where any `zh*` maps to `zh-CN`, then `en`).
- **i18n**: `createI18n(lang)` (`R/app/i18n.ts:7-22`) builds a synchronous i18next instance from all `src/shared/locales/<lng>/<ns>.json` files (globbed in `R/app/i18n-glob.ts:7-10`), `fallbackLng: 'en'`, `defaultNS: 'common'`, `escapeValue: false`. `App` memoises it on `resolved.lang` (`App.tsx:24`) and provides it via `I18nextProvider`.
- **DOM**: `root.lang = lang` (`appearance.ts:23`). CSS: `:lang(zh-CN) { line-height: 1.65 }` (`base.css:17-19`). This is an un-layered rule that matches every element, so it overrides the line-height of every Tailwind `text-*` and `leading-*` utility in Chinese.
- **Counts**: 785 leaf keys in `en`, 760 in `zh-CN` (plural forms differ; `npm run check:i18n` compares categories). Namespaces are one file each, 19 per language (`about, achievements, benchmarks, celebrations, common, errors, home, honest, log, main, masteries, mastery, nav, onboarding, plan, results, settings, stats, timer`, of which `main` is read by the main process).
- **Rules that apply to new copy** (`T/copy-lint.test.ts`, `T/i18n/copyLint.ts:7-31`): ban lists for guilt copy in `home, results, celebrations, achievements, onboarding, plan` (EN `streak lost`, `don't break`, `hurry`, `last chance`, `falling behind`, `you failed`, `grind`; ZH 断签, 最后机会, 限时, 落后, 失败了, 内卷), stricter `missed` and `overdue` (and 错过, 逾期) in `home, results, plan`, and a zh glossary ban in every namespace (`自订 基准线 盆栽 诚实页 时间块 「 」`). New RPG labels (LV, XP, Tent, Quest log) are new keys in **both** languages.
- **Spec vs current zh nav labels**: the spec lists `记录` for Log (`D-pixel-quest.md:175`); the current `nav.log` is `练习记录` (`src/shared/locales/zh-CN/nav.json`), which is the glossary term for Session. `T/i18n/i18n.test.ts:34-50` only checks that the eight keys exist.
- **Tests**: `R/app/app.test.tsx:68-74` (zh nav label `计划`), `:109-123` (`lang="zh-CN"`, h1 `我想成为大师`), `:153-169`, `e2e/locale.spec.ts` (language switch changes `nav-settings` text and `html[lang]`, survives relaunch).

## 5. Fonts

### 5.1 Loading today

`R/main.tsx:1-3`:

```ts
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/noto-sans-sc/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
```

- Each `wght.css` declares `@font-face` families `'Inter Variable'`, `'Noto Sans SC Variable'`, `'JetBrains Mono Variable'` with `font-display: swap`, a variable weight axis (100-900; 100-800 for JetBrains), `format('woff2-variations')` and `unicode-range` slices. Noto Sans SC is 101 `@font-face` slices (101 files, 4.5 MB on disk); Inter has 7 (latin, latin-ext, cyrillic, cyrillic-ext, greek, greek-ext, vietnamese); JetBrains Mono has 6.
- Vite resolves `url(./files/*.woff2)` relative to the package and emits hashed files into the renderer assets (or inlines slices under 4 KB as `data:`, Vite's default `assetsInlineLimit`). electron-vite forces `base: './'` for production renderer builds (`node_modules/electron-vite/dist/chunks/lib-q6ns0vZr.js:513`), so the packaged page reaches the files over `file://` (`'self'`). That is why `font-src` has `data:` and why nothing needs a network.
- Stack: `--font-sans: 'Inter Variable', 'Noto Sans SC Variable', system-ui, sans-serif` and `--font-mono: 'JetBrains Mono Variable', ui-monospace, monospace`, declared **twice**: `R/styles/tokens.css:32-33` (un-layered, so it should win the cascade **[inferred]**) and `R/styles/index.css:28-29` (`@theme`, layered). `body` uses `var(--font-sans)` (`base.css:13`). Chinese glyphs fall back per glyph from Inter to Noto Sans SC.
- `JetBrains Mono` is imported and credited (`R/features/about/credits.ts:19-24`) but no `font-mono` class, no `var(--font-mono)` and no `font-family` references it. About test `R/features/about/about.test.tsx:30-33` requires `Inter`, `Noto Sans SC`, `JetBrains Mono` and `Lucide` to stay in `CREDITS`.
- Only one other font reference exists: `BridgeMissing` (`main.tsx:53`, `fontFamily: 'sans-serif'`). SVG `<text>` in the goal graph (`R/visuals/TreeGraph.tsx:314-317,360-363`) inherits the page font. The store-art script uses its own font string in resvg (`scripts/gen-store-art.mjs:28`), unrelated to the renderer.
- `font-display: swap` means a flash of the fallback font before a pixel font arrives. The `data-ready` marker waits for `document.fonts.ready` (`App.tsx:32-34`), which is what makes shots deterministic.

### 5.2 What the spec needs and what exists

Spec fonts (`S/specs/D-pixel-quest.md:65-68`): Pixelify Sans 500-700 (UI and numerals), Press Start 2P (LV numbers and banners only), Silkscreen (12 px caps labels), Noto Sans SC 700 for zh in plain panels, and a **"Readable text" toggle that swaps Pixelify Sans for Inter**. The mockup deviated to Jersey 10 for body numerals because Pixelify at 16 px misread digits (`S/REVIEW-LOG.md:49`: 5 read as S, 2 as 8, C as O, f as A). The user's feedback ("text and numbers clearer", "grain too big") is the same problem seen from outside.

All of these exist as OFL-1.1 `@fontsource` packages, checked against the npm registry today, all at 5.3.0, the same pin as the installed fonts:

| Need | Package | Note |
| --- | --- | --- |
| Pixelify Sans | `@fontsource-variable/pixelify-sans` (44 KB unpacked) or `@fontsource/pixelify-sans` (static weights, 187 KB) | variable weight axis |
| Press Start 2P | `@fontsource/press-start-2p` | single weight 400 |
| Silkscreen | `@fontsource/silkscreen` | 400 and 700 |
| Jersey 10 | `@fontsource/jersey-10` | single weight 400 |
| Alternatives | `@fontsource/vt323`, `@fontsource/dotgothic16` (3.1 MB, Japanese-oriented) | no zh-CN coverage guarantee |

Adding any of them edits `package.json` and the lockfile, which are frozen files under the repo conventions (`README.md` convention 6). `.npmrc` has `save-exact=true`. Credits (`R/features/about/credits.ts`) and `docs/dev/DEPENDENCIES.md` would need entries, and `about-credits` renders `CREDITS.length` children (`about.test.tsx:21`), so adding entries is safe; removing existing ones fails ABT-02.

### 5.3 Font facts that bite a pixel reskin

- **Weights.** `font-semibold` (46 uses) and `font-medium` (37 uses) are everywhere. Press Start 2P and Jersey 10 have one weight. Without `font-synthesis: none` the browser fakes bold and smears the pixel grid. A base rule or a token remap is needed.
- **Type scale.** Sizes come from Tailwind's rem-based theme (`text-xs` 15 uses, `text-sm` 117, `text-base` 1, `text-lg` 23, `text-xl` 13, `text-2xl` 2). At scale 1 these are 12, 14, 16, 18, 20, 24 px. A pixel font is crisp only at integer multiples of its design size, so the type scale should be re-declared in `@theme` (`--text-*` and their line-heights), which changes all call sites at once.
- **Glyphs outside ASCII that UI strings and components use** (from a scan of `R/` and `src/shared/locales/en`): `·` U+00B7 (separators, `TimerBar.tsx:291`, `MasteryHeader`, `About`, `MasteryCard`), `×` U+00D7 (Dialog, Toast and LightBeat close buttons), `›` U+203A (path separator, `Sections.tsx:93`, `TodayPlan.tsx:16`, `BlockRow.tsx:24`), `…` U+2026, `∞` U+221E (`DurationField.tsx:95`), `⚑` U+2691 (benchmark flag, `Outline.tsx:193`, `PanelAllocation.tsx:126`), `▾ ▸` U+25BE and U+25B8 (tree disclosure, `Outline.tsx:166`), `—` U+2014 (`log/index.tsx:91`). Pixel fonts cover only part of these; the rest fall back to Noto Sans SC glyph by glyph, which mixes styles inside one word. Zh strings also use curly quotes (24 pairs).
- **Text measurement.** The goal graph estimates label widths with fixed constants (`R/visuals/TreeGraph.tsx:26-30,80-91,247-257` and `graphModel.ts:117` `truncateTitle`: Latin 1 unit, CJK 2 units). A wider font than Inter overflows those estimates. `tabular-nums` (7 uses) has no effect on fonts that lack the `tnum` feature.
- **Hybrid zh.** No pixel CJK font exists in the package list, so zh is Noto Sans SC beside pixel Latin and digits. The spec accepts this ("a hybrid look", `D-pixel-quest.md:258`).

## 6. Styles

### 6.1 Files

| File | Lines | Role |
| --- | --- | --- |
| `R/styles/index.css` | 31 | `@import 'tailwindcss'`, then `./tokens.css`, then `./base.css`; one `@theme` block mapping tokens to Tailwind (`--color-*`), fonts, `--radius-card: 10px` |
| `R/styles/tokens.css` | 105 | token values: light `:root` (3-39), dark `[data-theme='dark']` (41-61), dark by media query (63-85), reduce-motion rules (87-105) |
| `R/styles/base.css` | 52 | `html` font-size from `--ui-scale`, body, `:lang(zh-CN)`, focus ring, `.sr-only`, `.hatched`, `@keyframes iwbam-fade`, `.fade-in` |

Cascade facts:

- Tailwind 4 puts its output in `@layer theme, base, components, utilities`. `tokens.css` and `base.css` are imported after it with no `@layer`, so **un-layered rules win over utilities** regardless of specificity. Existing instances: `:focus-visible` (`base.css:20-23`), `:lang(zh-CN)` line-height, `.fade-in` animation, `.hatched` background, the reduce-motion `!important` rules. A skin stylesheet placed un-layered will override utilities (useful and dangerous); placed in `@layer components` it will lose to them.
- `--color-paper: var(--paper)` is declared on `:root` in `@theme`. Custom properties inherit their already-computed value, so overriding `--paper` on a subtree does **not** change `bg-paper` inside it unless `--color-paper` is redeclared there. Theme or skin overrides must live on `html` (as they do today), or a skin preview widget must redeclare the `--color-*` set.
- `--radius` (`tokens.css:34`), `--motion-fast` (`:36`), `--radius-card` (`index.css:30`, class `rounded-card`) and the `--color-goal-*` / `--color-vermilion` utilities have **no call sites**. `--motion-base` is used only by `.fade-in`. `--goal-N` is read at runtime by `usePalette` and by `R/features/mastery/MosaicTab.tsx:49`.
- `.sr-only` is defined in `base.css:24-34` and Tailwind also generates its own utility of the same name.
- Build wiring: Tailwind enters through the `tailwindcss()` Vite plugin in `electron.vite.config.mts:32`; the renderer build sets `minify: true` (`:33`) because electron-vite defaults to `false`; path aliases come from `scripts/lib/aliases.mjs`. Tailwind 4 detects sources automatically from the Vite root (no `content` list); with electron-vite's default renderer root `src/renderer`, any new file there is scanned and `docs/` and `src/shared` are not **[inferred]**.
- The Tailwind border utilities are 1 px (`border`), radius utilities come from `--radius-*` theme variables except `rounded-full`, which is a fixed `calc(infinity * 1px)` and cannot be changed from the theme.

### 6.2 Token inventory

All colours are 6-digit hex (required by the tests). Dark values are listed twice in `tokens.css` (data-theme block and media block) and a test requires them to be identical.

| Token | Light | Dark | Tailwind utility | Used by (non-test code) |
| --- | --- | --- | --- | --- |
| `--paper` | `#f6f1e7` | `#15171c` | `bg-paper`, `text-paper` | page, inputs and selects background (`bg-paper`, 9), Tooltip text colour |
| `--paper-raised` | `#fbf8f1` | `#1d2027` | `bg-paper-raised` | sidebar, Dialog, Toast, ComboBox list, cards, secondary buttons (24) |
| `--paper-sunken` | `#ece5d6` | `#101217` | `bg-paper-sunken` | hover and active nav, bar tracks, switch off-state, chips (22) |
| `--ink` | `#1f1b16` | `#ece6d8` | `text-ink`, `bg-ink` | body text (18), Tooltip background |
| `--ink-soft` | `#5a5247` | `#a8a291` | `text-ink-soft` | secondary text (108) |
| `--line` | `#d9d0bd` | `#333845` | `border-line` | decorative borders only (34); test requires under 3:1 against paper |
| `--line-strong` | `#857a66` | `#6b7182` | `border-line-strong` | control borders (13), Switch, selected-swatch outlines |
| `--vermilion` | `#c8402b` | `#e0674f` | none used | read by SVG palette (flame, sigil, bonsai petals) |
| `--accent` | `#b63a26` | `#e0674f` | `bg-accent`, `text-accent`, `border-accent` | primary Button, active Tab underline and text, Toast Undo link |
| `--accent-ink` | `#fffaf0` | `#15171c` | `text-accent-ink` | text on `bg-accent` and `bg-danger` |
| `--jade` | `#2f7d6b` | `#5fb59f` | `bg-jade`, `border-jade` | ProgressBar and Ring default colour, Switch on-state, Rest pips, plan bars (10 `var(--jade)` sites) |
| `--jade-ink` | `#276b5b` | `#5fb59f` | `text-jade-ink` | 2 text uses |
| `--gold` | `#c9a227` | `#e0be4a` | `text-gold`, `border-gold` | banner and ceremony borders, unmet plan bar colour, Bonsai at 10,000 h |
| `--focus` | `#0072b2` | `#6cb6f0` | none | `:focus-visible` outline (`base.css:20-23`), 3 `var(--focus)` sites in TS |
| `--danger` | `#a82f1e` | `#f08a78` | `bg-danger`, `text-danger`, `border-danger` | errors, danger Button, invalid fields |
| `--shadow` | `0 8px 30px rgb(31 27 22 / 0.14)` | `0 8px 30px rgb(0 0 0 / 0.5)` | inline `boxShadow` | Dialog, Toast, ComboBox list, LightBeat |
| `--scrim` | `rgb(31 27 22 / 0.45)` | `rgb(0 0 0 / 0.6)` | inline `background` | Dialog backdrop |
| `--goal-1..8` | Okabe-Ito, `--goal-8` `#4a4a4a` | `--goal-8` `#b8b8b8` | `bg-goal-*` unused | Mosaic legend, SVG palette |
| `--font-sans`, `--font-mono` | see 5.1 | | | `body` |
| `--ui-scale` | 1 (overwritten by JS) | | | `html` font-size |
| `--radius`, `--motion-fast` | 10px, 120ms | | | unused |
| `--motion-base` | 200ms | | | `.fade-in` |

Semantics of the three surfaces (any new palette must keep their roles): `paper` is the page and input fill; `paper-raised` is every elevated surface (sidebar, dialogs, cards); `paper-sunken` is hover, active-row, track and chip fill. Text tokens `ink`, `ink-soft`, `accent`, `danger`, `jade-ink` are all required to reach 4.5:1 on **all three** surfaces, `focus` and `jade` and `line-strong` 3:1 on all three (see section 11 and Appendix B).

Goal colours are **data**: `R/features/mastery/NodePanel.tsx:166-176` stores `PAPER_PALETTE.goals[i]` hex strings on nodes and marks the selected swatch with `aria-checked={row.color === c}`. A skin must not change that hex list without a mapping.

### 6.3 `base.css` rules

`html` font-size from `--ui-scale` (1-3); `html, body, #root` height 100% (4-8); `body` margin 0, `background: var(--paper)`, `color: var(--ink)`, `font-family: var(--font-sans)`, `line-height: 1.5`, `-webkit-font-smoothing: antialiased` (9-16); `:lang(zh-CN)` line-height 1.65 (17-19); `:focus-visible` 2 px solid `--focus`, offset 2 px (20-23); `.sr-only` (24-34); `.hatched` 135-degree stripes using `color-mix` (35-41), used by `HatchedBar`; `@keyframes iwbam-fade` and `.fade-in` (42-52), used by Dialog, Toast, LightBeat and Ceremony.

## 7. App frame components

### 7.1 `R/main.tsx` (80 lines, excluded from coverage in `vitest.config.mts:14`)

Purpose: fonts, CSS, transport choice, mount. Test ids: `core-loading` (`:70`), `bridge-missing` (`:52`, `role="alert"`). `pickTransport` (`:23-39`): non-release builds use the memory transport when `#/...?demo=1` is present or the preload bridge is missing, with `lang` and `theme` taken from the hash; a release build without the bridge shows `BridgeMissing` (inline styles, English only, no i18n by design). `Root` (`:41-45`) is the only place where mirror prefs become an `Appearance`. Tests: none directly; `T/smoke.test.ts:107-120` renders `App` without `main.tsx`.

### 7.2 `R/App.tsx` (52 lines)

Props: `router?: Router` (default `defaultRouter`), `appearance?: Partial<Appearance>`. Memoised `resolved` (`:20-22`), `createI18n` per language (`:24`), `applyAppearance` effect (`:26`), `data-ready` effect (`:29-39`, uses `document.fonts?.ready ?? Promise.resolve()` because jsdom has no fonts). Tree: I18nextProvider, ErrorBoundary, ToastProvider, LiveAnnouncer, Shell (`:41-51`). Tests: `R/app/app.test.tsx:102-128` (APP-01: hash `lang=zh-CN&theme=dark` -> `data-ready`, `lang`, `data-theme`, h1 text), `T/smoke.test.ts:107-120` (h1 `I Wanna Be A Master`, `data-ready`), `T/integration/firstrun.test.ts` (whole app from onboarding to Results).

### 7.3 `R/app/Shell.tsx` (103 lines)

- **Exports**: `NAV_ITEMS` (`:19-28`, `as const satisfies readonly { route: string; Icon: ComponentType<{ size?: number }> }[]`), `Shell`, `ShellProps` (`router`, `onRouteRendered?`, `headerModules?`, `hostModules?`; the last two are test seams).
- **NAV_ITEMS order**: home (House), plan (CalendarDays), masteries (Sprout), achievements (Trophy), stats (ChartColumn), benchmarks (Flag), log (ScrollText), settings (Settings). lucide-react icons, `size={18}` (`:47`). The same `lucide-react` package is also imported in `home/Sections.tsx`, `home/TodayPlan.tsx`, `plan/index.tsx`, `plan/BlockRow.tsx` (Play, Check, Plus, Pencil, Trash2, ChevronLeft, ChevronRight).
- **Sidebar** (`:30-54`): `<aside class="flex w-52 shrink-0 flex-col gap-4 border-r border-line bg-paper-raised p-3">`; `<h1 class="px-2 pt-1 text-base font-semibold">` with `common:app.title`; `<nav aria-label={nav:nav.label}>` of `<a href="#/<route>" data-testid="nav-<route>" aria-current="page" | undefined class="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-paper-sunken ...">`. Active style: `bg-paper-sunken font-semibold`; inactive `text-ink-soft`. A `mastery/:id` route highlights `masteries` (`:33-34`). Focus: native links, default Tab order, global `:focus-visible` ring; there are no keyboard shortcuts for navigation today.
- **Frame** (`:65-97`): root `div.flex.h-full.bg-paper.text-ink`; right column `flex min-w-0 flex-1 flex-col`; `<header class="flex items-center gap-4 border-b border-line px-4 py-2" data-testid="app-header">` containing `<TimerBar/>`, `<CelebrationHost/>` and `<div class="ml-auto"><HeaderSlots/></div>`; `<main class="min-h-0 flex-1 overflow-auto p-6">` containing `ErrorBoundaryByRoute` (`:100-103`, re-keys on `path` so one failing page resets on navigation) and the router `Outlet`; `<DialogHosts/>` after the layout, inside the router provider.
- **Landmarks**: `aside` (complementary), `nav`, `header` (banner, since it is not inside `main`), `main`, one `h1`. The axe tests pass with this set. `MasteryHeader` renders a second `<header>` inside `<main>`, which is not a banner landmark.
- **Tests that pin it**: `R/app/app.test.tsx:20-100` (SHL-01): nav link order equals the eight `nav-*` ids and `NAV_ITEMS.map(route)`; `nav-plan` href `#/plan`; `nav-home` `aria-current="page"`; accessible name `Main navigation`; `app-header` **contains** `timer-bar`, `celebration-host` and the header slot text; `toast-region` present; `dialog-hosts` and `header-slots` render with no modules; failing page shows `error-boundary` and recovers on route change; zh label `nav-plan` text `计划`. `R/app/shortcuts.test.tsx:88-129` (SHL-05, SHL-06): every route of the real table renders inside the Shell without the error boundary, `document.querySelector('main')` has text, `page-loading` shows `Loading`. `T/integration/routes.test.ts`, `T/a11y/screens.axe.test.ts` (six routes x two languages, axe with colour contrast off). E2E: `e2e/smoke.spec.ts:16-20` and `e2e/recovery.spec.ts:42` (`app-header` visible), `e2e/boot.spec.ts:20` (`h1` text), `e2e/locale.spec.ts:11-23` (`nav-settings` text changes to CJK).

### 7.4 `R/app/router.tsx` (170 lines) and `routes.ts` (21 lines)

Typed hash router, `#/<route>[?query]`. `ROUTE_PATTERNS` (`router.tsx:24-38`): `home plan masteries mastery/:id benchmarks achievements stats log settings honest about onboarding results`. `parseHash`, `buildHash`, `matchRoute`, `navigate` (`:56-102`), `useRoute` (`:121-125`, throws outside a Provider), `createRouter` returns `{ routes, Provider, Outlet }` (`:139-170`). `Provider` subscribes with `useSyncExternalStore` to `hashchange` and `popstate`. `Outlet` wraps the page in `<Suspense key={match.path} fallback={<PageLoading/>}>` (`:162`) and replaces unknown routes with `#/home` without a history entry. `PageLoading` is `<p role="status" data-testid="page-loading" class="text-ink-soft">` (`:15-22`). `routes.ts:5-19` lazy-imports `features/<name>` for all 13 patterns (the `results` route has no `page-results` id; its root is `results-screen`). The nav hides `honest`, `about`, `onboarding`, `results`; they are reachable by link or `navigate`.

Pages render a root `<section data-testid="page-<name>">` (`page-home`, `page-plan`, `page-masteries`, `page-mastery`, `page-benchmarks`, `page-achievements`, `page-stats`, `page-log`, `page-settings`, `page-honest`, `page-about`, `page-onboarding`). Widths vary: Home is `mx-auto flex max-w-5xl flex-col gap-5`, Settings is `space-y-10`; all sit inside `main`'s `p-6`. The axe tests and `run-axe.mjs` key on six of these ids.

Tests: `R/app/router.test.tsx` (RTR-01, RTR-02: parse and match, query exposure, back and forward, unknown route fallback, replace, `useRoute` outside provider throws), `app.test.tsx:125-127` (route table has a page for every pattern).

### 7.5 `R/app/hosts.tsx` (46 lines): header slots and dialog hosts

`import.meta.glob('../features/*/header.tsx', { eager: true })` and `'../features/*/host.tsx'` (`:6-11`). Modules render in **sorted path order** (`:13-24`). `HeaderSlots` wraps them in `<div class="flex items-center gap-3" data-testid="header-slots">`; `DialogHosts` in `<div data-testid="dialog-hosts">`. Each module is a default-exported prop-less component.

| Module | Renders | Ids and notes |
| --- | --- | --- |
| `features/home/header.tsx` | `ChainBadge`: `Flame` SVG (size 28), days count, Rest Token pips | `chain-badge`, `chain-days`, `rest-pips` (`role="img"`), `rest-pip` with `data-full`; pips are 10 px circles with `border-jade`. Data: `useDerived('header', headerView)` (`HeaderView`: chain, best, tokens, atRisk, practicedToday, todaySec). Tested standalone: `home.test.tsx:68-72`. |
| `features/settings/header.tsx` | `SteamDot`: `<a href="#/settings">` with a 10 px dot coloured by state (`bg-jade`, `bg-ink-soft`, `bg-danger`) | `steam-dot` with `data-state` ok/mock/down and an accessible name; tested standalone: `settings.test.tsx:299-308`. |
| `features/benchmarks/host.tsx` | `BenchmarkEditor` dialog on intent `benchmarkEditor` | |
| `features/log/host.tsx` | `ManualDialog`, `BaselineDialog` on intents `manualEntry`, `baselineEntry` | `manual-entry-dialog`, `manual-entry-save` |
| `features/onboarding/host.tsx` | `Dialog` with `Wizard` on intent `newMastery` | `new-mastery-dialog` |
| `features/plan/host.tsx` | `PlanEditor` on intent `planEditor` | |

Intents go through the module-level bus `R/data/intents.ts` (`emitIntent`, `useIntent`), so any shell chrome can open these dialogs without importing them. Slots have no way to ask for a position: the new HUD, which wants the streak window and the Steam LED in named places, needs either more glob conventions or direct imports.

### 7.6 Providers and helpers

- `R/app/providers.tsx:22-61` `CoreProvider`: creates the core for a transport (`createCore`), optionally hydrates an `initial` snapshot, loads with exponential back-off (250 ms doubling to 5 s) until the mirror is ready, renders `children` when ready or `fallback`, disposes on unmount.
- `R/app/appearance.ts` (29 lines): `Appearance { lang, theme, reduceMotion, uiScale }`, `appearanceFromHash`, `applyAppearance`. The only writer of `<html>` appearance attributes. Adding `skin` or `readableText` here is natural; keep new fields **optional** because `app.test.tsx:144,148` and `data.transport.test.ts:46-50` construct four-field objects and type-check them.
- `R/app/i18n.ts`, `i18n-glob.ts`: see 4.4. `i18n-glob.ts` is the only file allowed to glob locales (`src/shared` stays glob-free).
- **Shortcuts.** There is no `app/shortcuts.ts`: `R/app/shortcuts.test.tsx` (SHL-02 to SHL-06) tests behaviour implemented elsewhere. The keyboard map today is: Space toggles the timer (`R/features/timer/TimerBar.tsx:179-190`, window `keydown`, with the focus and modal guards of 7.7); Cmd/Ctrl+N adds a child node (`R/features/mastery/Workspace.tsx:59-73`, window `keydown`, only while a mastery workspace is mounted, skipped when a modal is open or an IME composes); Escape closes the topmost `Dialog` (`ui/Dialog.tsx:53-59`, `keydown` on the dialog element), a ComboBox list and a Tooltip, never while composing; arrow, Home and End keys inside `Tabs`, `ComboBox` and the mastery `Outline` tree (`features/mastery/Outline.tsx:63-70`, Alt+Up and Alt+Down reorder); Enter and Escape in title inputs. No navigation shortcuts exist.
- `R/app/test-utils.tsx` (`renderWithApp`: I18n, Toast, LiveAnnouncer) and `R/data/testing.ts` (`renderWithCore`, `createTestCore`, `expectNoAxeViolations`, `createFakeAudio`; axe with `color-contrast` disabled, `testing.ts:149-156`) are the harnesses every UI test uses. They provide the same providers as `App` minus `ErrorBoundary` and `applyAppearance`, so tests never see appearance attributes unless they call `applyAppearance` themselves.

### 7.7 Shell-mounted feature components

**`R/features/timer/TimerBar.tsx` (365 lines).** `<div role="group" aria-label="Timer" data-testid="timer-bar" class="flex min-w-0 flex-1 flex-wrap items-end gap-3">` (`:259-264`). Children, in order: `NodePicker` (a `ComboBox` with `testId="timer-node"`, wrapper `style={{ maxWidth: 360 }}`, `NodePicker.tsx:41-56`), `Select` mode (`timer-mode`: stopwatch, 15, 25, 45, 60, 90 min countdowns, custom), an optional `DurationField` (`timer-custom`, wrapper `width: 150`), the elapsed block (`<span class="text-sm text-ink-soft">` label plus `<span data-testid="timer-elapsed" data-seconds class="text-xl font-semibold tabular-nums">` showing `clock()`), buttons `timer-resume` (paused only), `timer-start` ("Start" idle, "Switch here" otherwise, disabled when same node), `timer-pause`, `timer-stop`, an optional `ProgressBar` ("Countdown progress") for running countdowns, then dialogs `StillPracticing` (`timer-prompt`), `GoalReached` (`timer-goal`) and `NoticeDialog` (`timer-slept`, `timer-recovered`, `timer-missing`) from `Prompts.tsx`. It also owns: the **Space** shortcut (`:170-190`, ignored when the focused element is an input, textarea, select, button, link, summary, contenteditable, or has one of the roles `button link tab checkbox switch menuitem option combobox textbox treeitem row`, and when any `[aria-modal="true"]` exists), the audio engine (`:73-76,219`), `aria-live` announcements (polite, at most once per minute of elapsed time), and the 1 Hz `setInterval` that only runs while the timer is running (`:51-55`). Tests: `tbar.test.tsx` (55 `expect` calls on the ids above, `getByLabelText('Mode')`, `getByRole('progressbar', { name: 'Countdown progress' })` with `aria-valuemax`, `timer-elapsed` text `10:00`, `not.toHaveAttribute('aria-live')` on the elapsed span, the listbox `getAllByRole('option')`, axe on the dialogs) and `shortcuts.test.tsx:22-52` (SHL-02). All of these render `TimerBar` standalone, not through `Shell`, except SHL-01's placement check.

**`R/features/celebrations/CelebrationHost.tsx` (234 lines) and `BeatViews.tsx` (192 lines).** Mounted once, inside the Shell header. Renders `<div role="region" aria-label="Celebrations" data-testid="celebration-host" class="pointer-events-none fixed top-16 right-4 z-[55] flex max-w-sm flex-col gap-2 [&>*]:pointer-events-auto">` (`CelebrationHost.tsx:221-230`) with `LightBeat` cards (T1 toast and T2 banner, test ids `achievement-toast` or `celebration-toast`, `data-beat`, `data-kind`, `data-tier`, `data-presentation`; banner adds `border-gold`; optional `Confetti` canvas 320x120 at `opacity-70`), and the T3/T4 `Ceremony` as a `Dialog` (`rank-up-dialog`, footer `celebration-skip`, `celebration-why`, `data-gold`, `data-dim`, Confetti 360x240, `RankSigil`, `Flame`, `Medal` or gold `Bonsai`). It navigates to Results (`navigate('results')`) per `prefs.resultsMode`, and holds the summaries of timer commits on the running node until the timer has stayed idle for 500 ms ("celebrate at the end, never during practice", `:184-216`); manual entries show at once. The fixed `top-16` offset assumes a header about 4 rem tall. Inline `style.animationDuration` carries the Reduce Motion fade (`BeatViews.tsx:23-24`, tested at `celebrations.test.tsx:199`). Tests: `celebrations.test.tsx` (53 `expect` calls on the ids and data attributes above).

## 8. Shared UI primitives (`R/ui/`)

`R/ui/index.ts` re-exports Button, ComboBox, ConfirmDialog, Dialog, DurationField, EmptyState, ErrorBoundary, Field, HatchedBar, ime, LiveAnnouncer, parseDuration, ProgressBar, Ring, Select, Switch, Tabs, Toast, Tooltip. Feature code also deep-imports (`@renderer/ui/Dialog`, `.../Button`, `.../EmptyState`, `.../ProgressBar`, `.../Ring`, `.../LiveAnnouncer`, `.../Toast`). **Frozen by convention**: PLAN 12.0 rule 4 tells feature tasks not to edit `ui/` or `styles/`; a redesign is the first task that has to.

Note on `control-boundary.contrast.test.ts` (A11Y-04): it source-greps these nine files for the regex `border-line(?![-\w])` and fails on any hit: `ui/Button.tsx`, `ComboBox.tsx`, `DurationField.tsx`, `ConfirmDialog.tsx`, `ErrorBoundary.tsx`, `Field.tsx`, `Select.tsx`, `Switch.tsx` and `features/mastery/DeleteNodeDialog.tsx`. Interactive controls must therefore use a strong boundary token, never the faint `border-line`. Dialog, Toast, Tabs and EmptyState are not in that list and do use `border-line`.

### 8.1 Button (`ui/Button.tsx`, 32 lines)

- Props: `ButtonHTMLAttributes<HTMLButtonElement>` plus `variant?: 'primary' | 'secondary' | 'ghost' | 'danger'` (default `secondary`) and `size?: 'sm' | 'md'`. `type` defaults to `button`; `className` is appended; every other attribute (including `data-testid`) passes through.
- Styling: base `inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50` (`:28`), padding `px-4 py-2` or `px-2.5 py-1 text-sm`, variant map `:10-15` (primary `bg-accent text-accent-ink border-transparent hover:opacity-90`; secondary `bg-paper-raised text-ink border-line-strong hover:bg-paper-sunken`; ghost; danger `bg-danger text-accent-ink`).
- A11y: native button, global focus ring. Disabled is `opacity-50` plus `cursor-not-allowed`; WCAG exempts disabled controls from the contrast rules, but alpha-blending also muddies pixel edges, so a pixel skin may want a non-opacity disabled look.
- Used at 85 JSX sites in 31 feature and app files. Six raw `<button>` sites bypass it: `home/Sections.tsx:127`, `achievements/index.tsx:23`, `mastery/NodePanel.tsx:167` (colour swatches), `celebrations/BeatViews.tsx:70` (the close x), `onboarding/Wizard.tsx:181,235`.
- Tests: indirect (every feature test clicks buttons by test id or text); source-grepped by A11Y-04.

### 8.2 Dialog (`ui/Dialog.tsx`, 116 lines)

- Props: `open`, `onClose`, `title`, `children?`, `footer?`, `testId?`. Renders nothing when closed.
- Structure (`:78-114`): `createPortal` to `document.body` of `<div class="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background: 'var(--scrim)'}} onMouseDown (target === currentTarget closes)>` containing `<div role="dialog" aria-modal="true" aria-labelledby tabIndex=-1 data-testid class="fade-in w-full max-w-md rounded-xl border border-line bg-paper-raised p-5 text-ink" style={{boxShadow: 'var(--shadow)'}}>`: a header row with `<h2 id class="text-lg font-semibold">` and a close `<button aria-label={common:dialog.close}>x</button>` (the glyph is `×`), the body `<div>`, and an optional footer `<div class="mt-4 flex justify-end gap-2">`.
- Behaviour: on open focuses `[data-autofocus]`, else the first focusable (which is the close button), else the dialog itself (`:40-49`); Tab and Shift+Tab wrap inside (`:53-76`, selector `FOCUSABLE` at `:16-17` includes `[tabindex]:not([tabindex="-1"])`); Escape closes and stops propagation but not while composing (`isComposing`); focus returns to the previously focused element on close.
- Tests (`overlays.test.tsx:31-69`, UI-DLG): focus order close -> field -> footer button -> wraps; Escape calls `onClose` once and returns focus to the opener; `getByRole('dialog', { name: 'Edit' })` has `aria-modal`; `getByLabelText('Close dialog')`; Escape with `isComposing` or `keyCode 229` is ignored; `mouseDown` on the dialog itself does not close, `mouseDown` on **`dialog.parentElement`** closes (the scrim must remain the direct parent). `shortcuts.test.tsx:71-86` (SHL-04). Axe on dialogs in `tbar.test.tsx:252,281` and `celebrations.test.tsx:310`.
- Contract used by other code: `[aria-modal="true"]` is how `TimerBar` (Space) and `MasteryWorkspace` (Cmd/Ctrl+N, `Workspace.tsx:59-73`) detect an open modal; `data-autofocus` is set at about nine sites (dialog footer buttons and inputs). `Dialog` is used at 13 JSX sites in nine feature files, plus `ConfirmDialog`.

### 8.3 ConfirmDialog (`ui/ConfirmDialog.tsx`, 95 lines)

Props: `open`, `title`, `message?`, `confirmWord?`, `confirmLabel?`, `cancelLabel?`, `danger?`, `onConfirm`, `onCancel`. Wraps `Dialog` (`testId="confirm-dialog"`); footer `Button` `confirm-cancel` and `confirm-ok` (disabled until the typed word matches after NFKC and case folding); optional input `confirm-input` with `data-autofocus`, Enter confirms unless composing. Uses `border-line-strong` on the input (A11Y-04). Used by `settings/Data.tsx`, `settings/ImportBox.tsx`, `masteries/index.tsx`. Tests `overlays.test.tsx:71-134` (UI-CNF, UI-IME-06; zh text `输入“钢琴”以确认` and `确认`).

### 8.4 Toast (`ui/Toast.tsx`, 105 lines)

`ToastProvider` + `useToast()` -> `{ show(options): id, dismiss(id) }`; `ToastOptions { message, tone?: 'info'|'success'|'error', undoLabel?, onUndo?, durationMs? }`. Default life 5000 ms, `UNDO_MS` (6000) with Undo; at most 4 toasts kept (`slice(-3)` then add). Region: `<div role="region" aria-label="Notifications" aria-live="polite" data-testid="toast-region" class="pointer-events-none fixed right-4 bottom-4 z-[60] flex max-w-sm flex-col gap-2 [&>*]:pointer-events-auto">`. Item: `<div data-testid="toast" data-tone class="fade-in flex items-center gap-3 rounded-lg border border-line bg-paper-raised px-4 py-3 text-ink" style boxShadow>`, optional `toast-undo` button (`text-accent underline`), dismiss button with `aria-label` `Dismiss` and glyph `×`. `useToast` is a harmless no-op without a provider (`NOOP`, `:24-25`). Tests `overlays.test.tsx:149-188` (UI-TST), `primitives.test.tsx:177-187`, `e2e/data.spec.ts:21,40` (`toast` visible, `hasText`), many feature tests. **Position conflict**: bottom-right fixed placement will sit over a bottom bar (risk R11). `data-tone` is not styled anywhere today.

### 8.5 Tabs (`ui/Tabs.tsx`, 77 lines)

Props: `tabs: { id, label, content }[]`, `value`, `onChange`, `label`. Renders `role="tablist"` (`flex gap-1 border-b border-line`), `role="tab"` buttons (`aria-selected`, `aria-controls`, roving `tabIndex`, active `border-b-2 border-accent font-semibold text-ink`, inactive `text-ink-soft hover:text-ink`) and **one** `role="tabpanel"` for the active tab only (inactive panels are not rendered). Keys: Left, Right (wrapping), Home, End, with automatic activation (`:22-39`). Used once: `mastery/Workspace.tsx:114` (Outline, Graph, Mosaic). Tests `primitives.test.tsx:60-98` (UI-TAB: arrow, Home and End behaviour, only one panel in the DOM, focus moves with selection, other keys ignored) and `mastery.views.test.tsx`.

### 8.6 Field (`ui/Field.tsx`, 86 lines)

Props: `label`, `value`, `onChange`, `onCommit?`, `hint?`, `error?`, `multiline?`, `type?: 'text'|'search'|'date'|'time'|'number'`, `placeholder?`, `maxLength?`, `disabled?`, `testId?`. `export const FIELD_CLASS = 'w-full rounded-lg border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-soft aria-[invalid=true]:border-danger'` (`:20-21`), reused by `ComboBox`, `DurationField` and `mastery/TitleInput.tsx`. Label via `htmlFor`, `aria-invalid`, `aria-describedby` to a hint `<p>` or an error `<p role="alert">`. Enter commits unless composing; multiline commits on Cmd/Ctrl+Enter. Tests `inputs.test.tsx:152-192` (UI-FLD, UI-IME-03). Native `type="time"` and `type="date"` inputs are used by the timer prompt, plan editor, benchmark editor and manual-entry dialog (and `type="number"` in the plan editor's repeat field); their popups are native and pick up `color-scheme`.

### 8.7 ComboBox (`ui/ComboBox.tsx`, 144 lines)

Props: `label`, `options: { value, label, hint? }[]`, `value`, `onChange`, `placeholder?`, `testId?`. ARIA 1.2 combobox: `<input role="combobox" aria-expanded aria-controls aria-autocomplete="list" aria-activedescendant>` plus `<ul role="listbox" id aria-label>` with `<li role="option" aria-selected data-active>` rows. The list is `absolute top-full z-40 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-line-strong bg-paper-raised py-1` with `boxShadow: var(--shadow)` (`:113-115`) and **always opens downward** (no placement prop). Search is NFKC and case-insensitive over `label + hint`. Keys: ArrowUp, ArrowDown (wrap), Enter picks (not while composing), Escape closes and resets the query (`stopPropagation`), blur closes. Option mouse handling uses `onMouseDown` + `preventDefault` so blur does not close first. Empty state text `combobox.noResults` ("No matches"). Used by the timer node picker (`timer-node`), plan editor, benchmark editor, log entry fields. Tests `inputs.test.tsx:237-297` (UI-CMB, UI-IME-05) and `tbar.test.tsx` (options order, recents, CJK search).

### 8.8 DurationField (`ui/DurationField.tsx`, 154 lines) and `parseDuration.ts`

Props: `label`, `value: number | null`, `onChange`, `onCommit?`, `parentTargetMin?`, `minMin?`, `maxMin?`, `testId?`. Renders a text input (`data-testid="duration-input"`, `inputMode="decimal"`) beside a **native** `<select data-testid="duration-unit" aria-label="Unit">` (hours or minutes, default hours when the parent target is 600 min or more), an `aria-live="polite"` echo paragraph `duration-echo` ("= 90 min = 1 h 30 min", zh "= 90 分钟 = 1 小时 30 分钟"), an optional `duration-hint` and a `role="alert"` error. `BIG_MINUTES_HINT` is 500. `parseDuration` accepts `90`, `1h30`, `1.5h`, `1,000h`, `1.5小时`, `90分钟`, `1:30` and full-width digits. Tests `inputs.test.tsx:41-150` (UI-DUR-02, exact echo strings), `parseDuration.test.ts` (UI-DUR-01). Used in the timer bar, settings Practice, plan editor, node panel, benchmark editor and both log dialogs.

### 8.9 Select (`ui/Select.tsx`, 47 lines)

Props: `label`, `value`, `options: { value, label }[]`, `onChange`, `disabled?`, `testId?`. A `<label htmlFor>` over a **native** `<select class="rounded-lg border border-line-strong bg-paper px-3 py-2 text-ink">`. Nine call sites: five in `settings/General.tsx` (language, theme, scale, motion, results mode: `settings-language`, `settings-theme`, `settings-scale`, `settings-motion`, `settings-results-mode`), `settings/ImportBox.tsx:58`, `mastery/MovePicker.tsx:41`, `timer/TimerBar.tsx:266` (`timer-mode`), `stats/index.tsx:58`. Tests use `selectOptions` (`primitives.test.tsx:107-122`, `tbar.test.tsx:129`) and Playwright uses `selectOption` (`e2e/locale.spec.ts:12`). Replacing it with a custom listbox breaks those unless a native select stays in the DOM.

### 8.10 Switch (`ui/Switch.tsx`, 34 lines)

Props: `checked`, `onChange`, `label`, `disabled?`, `testId?`. `<button type="button" role="switch" aria-checked aria-label class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-line-strong transition-colors disabled:opacity-50 bg-jade|bg-paper-sunken">` with a knob `h-4 w-4 rounded-full bg-paper-raised shadow` translated by inline `transform: translateX(1.4rem | 0.2rem)`. Used by settings (quiet, sound: `settings-quiet`, `settings-sound`) and the node panel (done toggle). Tests: `primitives.test.tsx:100-106`; the A11Y-04 source grep; and `T/a11y/switch.boundary.test.tsx`, which asserts that `border-line-strong` is in the class list and a bare `border-line` is not. That last file ends in `.test.tsx`, the vitest `node` project includes only `tests/**/*.test.ts` (`vitest.config.mts:35`) and the renderer project only `src/renderer/**` (`:45`), so it appears **not to be collected by `npm test`** [inferred from the config, not executed].

### 8.11 ProgressBar, Ring, HatchedBar

- **ProgressBar** (`ui/ProgressBar.tsx`, 35 lines). Props `value`, `max`, `label`, `color = 'var(--jade)'`, `height = 8` (px). `<div role="progressbar" aria-label aria-valuemin=0 aria-valuemax aria-valuenow (clamped) class="w-full overflow-hidden rounded-full bg-paper-sunken" style={{height}}>` containing `<div data-testid="progress-fill" class="h-full rounded-full transition-[width]" style={{width: '<pct>%', background: color}}>`. 14 call sites in 13 feature files use heights 5, 6, 8 (default) or 10, and colours `var(--jade)`, `var(--gold)` or a mastery colour string. Tests `primitives.test.tsx:19-30` assert `progress-fill` and its **inline `style.width`** as `50%`, `100%`, `0%` (clamping, `max=0`), plus `aria-valuenow`; `tbar.test.tsx:133,364-365` assert `aria-valuemax`. A segmented or pip-style bar must keep a `progress-fill` element whose `style.width` is the percentage, or those tests change.
- **Ring** (`ui/Ring.tsx`, 57 lines). Props `value`, `max`, `label`, `size = 96`, `stroke = 8`, `color`, `children?`. `<div role="img" aria-label class="relative inline-flex items-center justify-center" style={{width,height}}>` with an `<svg aria-hidden>` rotated -90 degrees: a track `<circle stroke="var(--line)">` and `<circle data-testid="ring-arc" strokeDasharray={c} strokeDashoffset={c*(1-fraction)} strokeLinecap="round">`; children in an absolutely positioned `text-sm` div. Two call sites: `home/Sections.tsx:56` (`size=96`, child is the percent) and `results/index.tsx:122`. Test `primitives.test.tsx:31-41` pins `stroke-dasharray` and `stroke-dashoffset = c * 0.75` for 15 of 60 and the `img` role with the label. A dotted pixel ring must keep `ring-arc` or the test changes.
- **HatchedBar** (`ui/HatchedBar.tsx`, 42 lines). Props `segments: { id, value, label, color?, hatched? }[]`, `label`, `height = 12`. `<div role="img" aria-label="<label>: <seg label> <value>, ...">` of segments with `data-testid="bar-segment-<id>"`, `data-hatched`, class `hatched` (stripes from `base.css:35-41`) and inline `width` percent; zero-value segments are skipped. One call site: `mastery/PanelAllocation.tsx:74`. Test `primitives.test.tsx:42-57` (ids, `data-hatched`, `width 75%`, aria-label contains `Unplanned 10`). The hatching is the colour-independent cue the brief requires, so a dithered fill must keep a pattern, not just a colour.

### 8.12 Small pieces

- **EmptyState** (`ui/EmptyState.tsx`, 19 lines): `title`, `body?`, `action?`, `testId?`; `div.flex.flex-col.items-center.gap-2.rounded-xl.border.border-dashed.border-line.px-6.py-10.text-center` with `<p class="text-lg font-medium">`. Used by masteries, benchmarks, results, log, mastery workspace and mosaic. Test `primitives.test.tsx:123-135`.
- **ErrorBoundary** (`ui/ErrorBoundary.tsx`, 61 lines): class component; `fallback?(reset)`, `onError?`. Default fallback `<div role="alert" data-testid="error-boundary" class="flex flex-col items-start gap-3 p-6">` with `h2`, body, a primary Button `Try again` and a link `#/home` (`border-line-strong`, A11Y-04). Used twice: outer (`App.tsx:43`) and per route (`Shell.tsx:102`). Tests UI-ERR (`primitives.test.tsx:190-236`), SHL-01.
- **LiveAnnouncer** (`ui/LiveAnnouncer.tsx`, 35 lines): `useAnnounce()` -> `announce(message, 'polite' | 'assertive')`. Two `sr-only` regions `live-polite` and `live-assertive`; a repeated message is made distinct by appending a no-break space. Tests assert exact text, including the trailing NBSP (`primitives.test.tsx:158-176`, `tbar.test.tsx:81,350`, `celebrations.test.tsx:51`). Any restyle must keep these two ids and the exact-text behaviour.
- **Tooltip** (`ui/Tooltip.tsx`, 36 lines): `text`, one focusable child; hover and focus open it, Escape closes it; `role="tooltip"` with `aria-describedby` linking, `absolute top-full left-1/2 z-40 mt-1 -translate-x-1/2 ... bg-ink px-2 py-1 text-xs text-paper`. **No feature uses it today**; the spec wants one on the Steam LED and on the "one more hour adds ..." hints. It opens downward only, which fails inside a bottom bar. Test `primitives.test.tsx:136-156`.
- **ime.ts** (43 lines): `isComposing(e)` (`isComposing` or keyCode 229, also on `nativeEvent`), `normalizeNumeric` (NFKC and trim), `useImeSafeKeys`. Pure logic; nine files besides `ime.ts` import `isComposing`. Tests UI-IME-01..06 across `parseDuration.test.ts`, `inputs.test.tsx`, `overlays.test.tsx`.

## 9. `feel/` and `audio/` (visual touchpoints only)

**`R/feel/`.** `ParticleSystem` (`particles.ts`, 145 lines): pooled seeded particles, hard cap 400 (`MAX_PARTICLES`), `emit`, `step(dt)` (dt clamped to 0.1), `draw(g, w, h)` which calls `clearRect` once and, per live particle, `save`, `translate`, `rotate`, `fillRect(-size/2, -size/4, size, size/2)`, `restore` with `globalAlpha` fading. `DEFAULT_COLORS = ['#C8402B', '#2F7D6B', '#C9A227', '#F6F1E7']` (hard-coded paper-theme hex, `:45`). `Confetti` (`Confetti.tsx`, 58 lines): `<canvas width height aria-hidden data-testid="confetti">`, props `count` (120), `seed`, `width` (640), `height` (360), `burst`, `colors?`, `reduceMotion?`; one `requestAnimationFrame` loop that stops when no particle is alive; renders nothing under Reduce Motion. Its two callers (`BeatViews.tsx:61,168`) do not pass `colors`, so the palette is always the paper one. Seeded RNG only, never `Math.random()` (`rng.ts`). Pixel-look consequences: rotated, alpha-faded sub-pixel rectangles are not pixel art, and the canvas has no CSS scaling or `image-rendering`. Tests PRT-01..03 (`prt.test.tsx`): 400 cap, determinism, `draw` calls `fillRect` once per live particle and `clearRect` once, colours with commas pass intact, Reduce Motion renders no canvas. A pixel-snapped variant can keep those call counts.

**`R/audio/`.** `AudioEngine` (`engine.ts`): injected WebAudio context, mute and volume and mute-when-hidden applied before the context is touched, one cached buffer per cue. `createSfx()` (`sfx.ts:44-75`): eight cues `start stop benchmark achievement rankUp dailyTarget prompt error`, each at most 4 s, typed as `Record<CueName, Cue>`. Voices (`voices.ts`): bowl, bell (FM), pluck (Karplus-Strong), wood, drum, chime (triangle), whoosh, all in the D major pentatonic. Visual coupling is nil except: `TimerBar.tsx:73-76` mirrors `prefs.sound`, `prefs.quiet`, `prefs.volume` into the engine; `celebrations/audio.ts` owns a second lazily created engine. The spec's "pip-by-pip chiptune tick" needs a new `CueName` (the `Record` type forces a recipe), possibly new square-wave voices, and a new name in the hard-coded list at `aud.test.ts:7-16` or it goes untested. No test or setting touches colour or layout.

## 10. Visuals that read the tokens (`R/visuals/`)

Out of scope for this map except for what the shell contract touches: `Palette` has nine named colours plus eight goal colours (`palette.ts:2-13`); `PAPER_PALETTE` and `INK_PALETTE` are the fallbacks; `readPalette` reads `--paper --paper-raised --paper-sunken --ink --ink-soft --line --vermilion --jade --gold --goal-1..8` from `html` (`:41-64`). `RankSigil`, `Medal`, `Flame`, `Bonsai` (`Svgs.tsx`) inject SVG strings with `dangerouslySetInnerHTML` inside `<span style="display:inline-flex">`; they use no `<text>`, no fonts, no `style` attribute (medal digits are stroke segments, `digits.ts`). `HourMosaic` draws a canvas with the palette and has a visually hidden table alternative. `TreeGraph` renders SVG `<text>` in the page font (`FONT = 20`). The assets pipeline (`scripts/gen-assets.mjs`, `gen-store-art.mjs`) imports `PAPER_PALETTE` and the builders, so the Steam icons and capsule art keep using the paper look unless those scripts are changed. `R/visuals/components.test.tsx:20-27` pins `readPalette` reading `--gold` from `html`.

## 11. Test and gate inventory (what pins what)

### 11.1 Unit and integration (run by `npm test` and CI)

| Test | Pins | How a reskin can break it |
| --- | --- | --- |
| `T/a11y/tokens.contrast.test.ts` (A11Y-01) | Parses `tokens.css` with a regex that only accepts `--name: #rrggbb;` and ends a block at the first `}`. Reads `:root`, `:root[data-theme='dark']`, `:root:not([data-theme='light'])`. Requires the media block to equal the dark block key by key. Per theme and per surface (`paper`, `paper-raised`, `paper-sunken`): `ink`, `ink-soft`, `accent`, `danger`, `jade-ink` >= 4.5; `focus`, `jade`, `line-strong` >= 3; `accent-ink` on `accent` >= 4.5. | Renaming or deleting any of these tokens, using `rgb()` or `hsl()` or 3-digit hex for them, adding a nested block before the first `}`, or a palette whose danger or accent text misses 4.5:1 on any surface. |
| `T/a11y/control-boundary.contrast.test.ts` (A11Y-04) | `line-strong`, `ink`, `accent`, `danger` >= 3:1 on all surfaces in both themes; `line` stays under 3:1 against `paper`; nine source files contain no bare `border-line`; `NodePanel.tsx` matches `/node-color-[\s\S]{0,200}border-line-strong/`. | Using `border-line` in the nine files; moving the swatch classes more than 200 characters from `node-color-`. |
| `T/a11y/switch.boundary.test.tsx` (A11Y-02) | Switch class contains `border-line-strong`. | Probably not collected (see 8.10). |
| `T/a11y/screens.axe.test.ts`, `T/integration/routes.test.ts` | Real Shell and real route table in demo mode, six or thirteen routes, en and zh-CN, no error boundary, `page-<name>` ids, axe with colour contrast off, no raw i18n keys in text (`/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/`). | Missing landmarks, duplicate ids, unnamed controls, missing labels on new chrome, untranslated keys. |
| `T/smoke.test.ts` | CSP string verbatim, h1 text, `data-ready`, aliases, package rules. | Any CSP edit; removing the h1 or changing its text. |
| `src/main/app/security.test.ts`, `window.test.ts` | `checkCsp(index.html)` empty; window options, zoom calls. | Loosening `script-src`; changing window creation. |
| `R/app/app.test.tsx`, `router.test.tsx`, `shortcuts.test.tsx` | Section 7. | Nav DOM, header containment, route table, Space and Esc behaviour. |
| `R/ui/*.test.tsx` | Section 8. | DOM roles and ids of each primitive. |
| `R/feel/prt.test.tsx`, `R/audio/aud.test.ts` | Particle and cue maths. | Only if the draw calls or cue table change. |
| `R/features/timer/tbar.test.tsx`, `celebrations/celebrations.test.tsx` | Timer bar and beat DOM ids, roles, text. | New timer or celebration markup. |
| `R/features/about/about.test.tsx` | Credits names, `about-credits` child count. | Removing a credit. |
| `T/copy-lint.test.ts`, `T/i18n/i18n.test.ts`, `npm run check:i18n` | en and zh-CN parity, placeholders, plural categories, ban lists, glossary. | New copy without both languages or with a banned word. |

### 11.2 Playwright (`npm run test:e2e`, builds an isolated app)

Selectors that touch the shell: `h1` text, `app-header` visible, `html[data-ready="1"]`, `html[lang]`, `nav-settings` text, `timer-elapsed`, `timer-stop`, `timer-recovered`, `recovered-ok`, `slept-ok`, `missing-dismiss`, `results-screen`, `results-line`, `results-plan`, `rank-up-dialog`, `toast`, `onboarding-name`, `onboarding-template-ai`, `onboarding-plant`, `onboarding-skip`, `first-start` (first run in at most 6 clicks and 90 s: `e2e/first-run.spec.ts:8-31`), `settings-language` (`selectOption`), `export-json`, `import-file`, `node-row-<id>`, `node-title`, `today-plan`, `plan-block-<id>`, `plan-start-<id>`. Specs run with a 60x clock (`IWBAM_TIME_SCALE=60`) and mock Steam.

### 11.3 Manual or script-only

- `node T/a11y/run-axe.mjs [--routes ...] [--langs ...] [--themes ...]`: real Electron plus axe-core with **colour contrast on**, six routes x two languages x two themes, 1280x800, `?demo=1&lang=&theme=`, `reducedMotion: 'reduce'`. It is not in `package.json` scripts and not in `.github/workflows/ci.yml`. Axe cannot resolve a background colour behind text that sits over a canvas or a background image, so the Pixel Quest panels (HTML text over canvases) will probably be reported as "incomplete" rather than checked or failed **[inferred]**; contrast for those panels must be verified by the palette arithmetic in Appendix B.
- `npm run shot -- "<route>?demo=1&lang=en" <name> [--size WxH] [--theme dark]`: isolated build, Electron, waits for `data-ready`, writes `.shots/<id>/<name>.png`. Store screenshots are 1920x1080 (`docs/release/screenshots.md`) and need retaking after any UI change.
- `npm run selftest`, `check:bundle` (bans certain strings, requires the renderer to be self-contained), `pack:verify`: no UI coupling beyond "the renderer bundles everything".

### 11.4 Gates and conventions the new code must satisfy

TypeScript strict with no `any`; ESLint `max-lines` 450 (about 400 by convention; `Shell.tsx` is 103 lines, `TimerBar.tsx` 365); `src/core` and `src/shared` are pure (no react, no `Date.now()`, no `Math.random()`); the renderer never imports `electron`, `node:*` or `main`; strings only through i18n keys with both languages; coverage gates `src/renderer` 60% lines; Prettier (no semicolons, single quotes, width 100, no trailing commas); frozen files after wave 1: `package.json`, lockfile, `tsconfig*.json`, `eslint.config.mjs`, `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `scripts/lib/aliases.mjs`.

## 12. Spec versus current frame (inputs for the plan)

What `S/specs/D-pixel-quest.md` sections 5 to 8 and 14 to 16 ask of the shell, against what exists:

| Spec item | Today | Gap |
| --- | --- | --- |
| Left JRPG menu window, 8 rows of 56 px, 12x12 pixel icons, yellow hand cursor on the active row, `MENU` title bar | `<aside>` 13rem, lucide 18 px icons, `bg-paper-sunken` active row | New menu markup inside the same `<nav>` and link contract; pixelated icon renderer; icon components must accept `size` (the `NAV_ITEMS` type) |
| Menu keys: arrows move, Enter opens, 1-8 jump | none (native Tab order) | New handlers, guarded like Space (R10) |
| HUD strip: hero face, name, `LV`, 33-pip XP bar, Practice level, two mastery slots, streak, tents, Steam LED | header slots: flame plus Rest pips, Steam dot | New HUD data (`useDerived` over `core/views`), new header slot placement, Level = floor(sqrt(hours)) derived values; slots cannot request a position (7.5) |
| Bottom bar: START PRACTICE, node chip, elapsed, mode switch, pause and stop, three goal chips | `TimerBar` in the top header with a searchable node combobox, a mode select with six presets and a custom countdown, resume, start, pause, stop | Relocation, drop-up combobox, a place for countdown presets and custom length (the spec shows two modes only; "every function kept"), the goal chips need data; `timer-*` ids and Space behaviour unchanged |
| 9-slice windows with notched corners, 4 px borders, hard shadow, pressed-button shift | rounded 1 px bordered cards, soft shadow | Window primitive plus skin CSS; `Dialog`, `Toast`, `EmptyState`, `Tabs` restyled |
| Logical 320x200 canvas at 4x; the user wants a smaller grain | fluid CSS layout in rem | The grain is a parameter (for example 2 or 3 device px per art pixel at 1280x800), not a constant; R1 |
| Fonts: Pixelify Sans, Press Start 2P, Silkscreen, Noto Sans SC; Readable text toggle to Inter | Inter, Noto Sans SC, JetBrains Mono | New packages (R18), toggle pref (R12), `@theme` type scale (R7) |
| Palette (Void, Navy, Silver, Yellow, Cyan, ...) | paper and ink tokens | Re-map to the existing token names (Appendix B); `danger` problem (R5) |
| Focus: 4 px yellow outline | 2 px `--focus` outline offset 2 | One global rule in `base.css:20-23` |
| Reduce Motion freezes the flame, UI scale snaps to integer scales | blanket CSS rule, rem scaling plus zoom | 4.2 and R1 |
| Pixelated result visuals (hero, regions, fog) | procedural paper-ink SVGs (bonsai, sigils, medals, flame) used by Home, Masteries, Achievements, Mastery header and celebrations | Not in this map; shell-level consequence: `Palette` and `usePalette` need skin awareness (R9) |
| Skins later (Card Album, Guild Forge, Summit; the v1 paper-and-ink look as "Classic") | single hard-wired look; v1 preserved under git tag `design-v1-paper-ink` and `docs/design/v1-paper-ink/` | A `skin` appearance field, tokens per `html[data-skin]`, and shell parts that can be swapped (Sidebar, header or HUD, bottom bar) without touching ids; the E and F specs put navigation at the right edge or on an iron rack, so the nav seam must not hard-code position |

Seams that exist and can carry a skin without a rewrite: `tokens.css` and `@theme` (colour, type, radius, shadow), `Appearance` and `applyAppearance` (one more attribute), the class strings of the `ui/` components (centralised in 16 of the 17 files: `VARIANTS`, `FIELD_CLASS`, Dialog, Toast, Tabs, Switch, Select, ProgressBar, Ring, HatchedBar, EmptyState and the rest), `NAV_ITEMS`, the header and host globs, the SVG `Palette`, `Confetti` `colors`, the audio cue table. Seams that do not exist: positions for header slots, placement for popups, a window or panel primitive for the roughly 300 raw card classes in feature pages, non-colour state hooks (`data-tone` on toasts is unstyled; `data-status` on plan, benchmark and today rows is only used by tests and logic).

## 13. Open questions the code cannot answer

1. Which mechanism owns UI scale after this change, and is the current double application intended (R1)?
2. Is `light` kept as a theme in the Pixel Quest skin (R13)?
3. Is the skin and Readable-text preference stored in `DevicePrefs` (contract change, R12) or renderer-only?
4. Do pixel icons replace lucide in the whole app (five files use lucide) or only in the shell menu?
5. Where do countdown presets and the custom countdown live in a two-mode bottom bar?
6. Does the mockup's zh label `记录` replace the glossary term `练习记录` for Log?
7. Should `run-axe.mjs` become an npm script or a CI step before the redesign lands?

## 14. Reference tables

Three lookup tables used by the sections above: usage counts (Appendix A), the palette pre-check (Appendix B) and the test id index (Appendix C).

### Appendix A. Usage counts in non-test renderer code (`R/**/*.ts(x)`)

Class sites: `bg-paper` 9, `bg-paper-raised` 24, `bg-paper-sunken` 22, `text-ink` 18, `text-ink-soft` 108, `border-line` 34, `border-line-strong` 13, `bg-accent` 1, `text-accent` 1, `text-accent-ink` 3, `bg-jade` 3, `text-jade-ink` 2, `border-jade` 1, `text-gold` 1, `border-gold` 2, `bg-danger` 2, `text-danger` 6, `border-danger` 1, `rounded-full` 17, `rounded-xl` 16, `rounded-lg` 21, `rounded` 7, `shadow` 5, `font-semibold` 46, `font-medium` 37, `text-xs` 15, `text-sm` 117, `text-base` 1, `text-lg` 23, `text-xl` 13, `text-2xl` 2, `tabular-nums` 7, `transition` or `animate` 4, `z-` 5, `fixed` or `absolute` 12, inline `style={{` 26. `var(--...)` in TS: `--jade` 10, `--shadow` 4, `--line` 4, `--focus` 3, `--paper-sunken` 2, `--paper-raised` 2, `--ink` 2, `--gold` 2, `--scrim` 1, `--line-strong` 1.

Files with the most class sites: `features/home/Sections.tsx` 39, `onboarding/Wizard.tsx` 26, `benchmarks/BenchmarkRow.tsx` 23, `celebrations/BeatViews.tsx` 21, `home/TodayPlan.tsx` 20, `mastery/Outline.tsx` 20, `plan/BlockRow.tsx` 19, `achievements/Medal.tsx` 17, `log/index.tsx` 16.

Primitive JSX usage outside `ui/` (files, sites): `Button` 31 files, 85 sites; `Dialog` 9 files, 13 sites (plus `ConfirmDialog` inside `ui/`); `Field` 8 files, 15 sites (`FIELD_CLASS` is also reused by `TitleInput`); `ProgressBar` 13 files, 14 sites; `DurationField` 7 files; `Select` 5 files, 9 sites; `EmptyState` 6 files, 7 sites; `ComboBox` 4 files; `ConfirmDialog` 3 files; `Ring` 2 files; `Switch` 2 files, 3 sites; `ErrorBoundary` 2 files (`App`, `Shell`); `Tabs` 1; `HatchedBar` 1; `Tooltip` 0. `useToast` is imported by 7 files and `useAnnounce` by 2.

### Appendix B. Pixel Quest palette against the existing gates

Computed with the same WCAG formula as `T/a11y/tokens.contrast.test.ts`. Mapping assumed: `paper` = Void `#1A1C2C`, `paper-raised` = Navy `#29366F`, `paper-sunken` = a darker void such as `#12131F` (placeholder, not in the spec).

| Candidate token and colour | on Void | on Navy | on sunken | Gate |
| --- | --- | --- | --- | --- |
| `ink` White `#F4F4F4` | 15.32 | 10.31 | 16.77 | 4.5, pass |
| `ink-soft` Silver `#94B0C2` | 7.42 | 5.00 | 8.12 | 4.5, pass (Navy is tight) |
| `accent` Yellow `#FFCD75` | 11.43 | 7.69 | 12.51 | 4.5, pass; `accent-ink` Void on Yellow 11.43 |
| `focus` Cyan `#73EFF7` | 12.37 | 8.33 | 13.54 | 3, pass |
| `jade` Green `#38B764` | 6.52 | 4.39 | 7.14 | 3, pass; Lime `#A7F070` 12.31 / 8.29 / 13.47 |
| `jade-ink` Lime `#A7F070` | 12.31 | 8.29 | 13.47 | 4.5, pass |
| `line-strong` Silver | 7.42 | 5.00 | 8.12 | 3, pass; Slate `#566C86` fails on Navy (2.10) |
| `line` Ink-blue `#333C57` (decorative) | 1.54 | 1.04 | 1.69 | must stay under 3 on `paper`, pass |
| `danger` Orange `#EF7D57` | 6.21 | 4.18 | 6.80 | 4.5, **fails on Navy** |
| `danger` Red `#B13E53` | 2.96 | 1.99 | 3.23 | **fails** everywhere |
| `danger` candidate Salmon `#FFA38A` | 8.71 | 5.86 | not computed | 4.5, passes on Void and Navy |
| White on Blue band `#3B5DC9` | | | | 5.31, pass |
| Silver on Blue band `#3B5DC9` | | | | 2.57, **fails** (hover and active bands must use `ink`) |

### Appendix C. Index of test ids the shell and primitives expose

- Shell and frame: `core-loading`, `bridge-missing`, `page-loading`, `app-header`, `header-slots`, `dialog-hosts`, `nav-home`, `nav-plan`, `nav-masteries`, `nav-achievements`, `nav-stats`, `nav-benchmarks`, `nav-log`, `nav-settings`, `toast-region`, `live-polite`, `live-assertive`, `error-boundary`.
- Pages: `page-home`, `page-plan`, `page-masteries`, `page-mastery`, `page-benchmarks`, `page-achievements`, `page-stats`, `page-log`, `page-settings`, `page-honest`, `page-about`, `page-onboarding`, `results-screen`.
- Timer bar: `timer-bar`, `timer-node`, `timer-mode`, `timer-custom`, `timer-elapsed` (with `data-seconds`), `timer-resume`, `timer-start`, `timer-pause`, `timer-stop`; dialogs `timer-prompt`, `prompt-keep`, `prompt-stop-now`, `prompt-stop-at`, `prompt-time`, `timer-goal`, `goal-keep`, `goal-stop`, `timer-slept`, `slept-resume`, `slept-ok`, `timer-recovered`, `recovered-ok`, `timer-missing`, `missing-add`, `missing-dismiss`.
- Header slots: `chain-badge`, `chain-days`, `rest-pips`, `rest-pip` (`data-full`), `steam-dot` (`data-state`).
- Celebrations: `celebration-host`, `achievement-toast`, `celebration-toast` (with `data-beat`, `data-kind`, `data-tier`, `data-presentation`), `rank-up-dialog`, `celebration-skip`, `celebration-why`, `confetti`.
- Primitives: `confirm-dialog`, `confirm-cancel`, `confirm-ok`, `confirm-input`, `duration-input`, `duration-unit`, `duration-echo`, `duration-hint`, `progress-fill`, `ring-arc`, `bar-segment-<id>` (with `data-hatched`), `toast` (`data-tone`), `toast-undo`.
- Dialog hosts: `new-mastery-dialog`, `manual-entry-dialog`, `manual-entry-save`, plus the benchmark and plan editors (`plan-editor-save`).

## 15. What a full reskin must preserve

**A. DOM and ids (tests and e2e depend on them)**

- One `<h1>` carrying `common:app.title` (visible or `sr-only`; `APP-01`, smoke, e2e `h1`, axe `page-has-heading-one`).
- `<nav aria-label="Main navigation">` of eight `<a href="#/<route>" data-testid="nav-<route>">` in the order home, plan, masteries, achievements, stats, benchmarks, log, settings, with `aria-current="page"` on the active one and `masteries` active on `mastery/:id`; `NAV_ITEMS` exported with a `route` field. The links must stay role `link` (SHL-01 uses `getAllByRole('link')`).
- An element `data-testid="app-header"` **containing** `timer-bar`, `celebration-host` and `header-slots`; `dialog-hosts`; `toast-region` (role region, `aria-live="polite"`); `live-polite` and `live-assertive`; a `<main>` element that holds the routed page (tests query `document.querySelector('main')`); `page-<name>` ids on pages; `error-boundary`; `page-loading` with text `Loading`; `core-loading`; `bridge-missing`.
- Every id in section 7.7 and 8 (timer buttons, prompt and notice dialogs, confirm dialog parts, duration field parts, progress and ring internals, bar segments, toasts, beat ids and data attributes).
- Dialog structure: portal on `document.body`, scrim as the **direct parent** of the `role="dialog"`, `aria-modal="true"`, `aria-labelledby` on the title, a close button labelled `Close dialog` as the first focusable, `data-autofocus` support, the `testId` prop.

**B. Behaviour**

- Space toggles the timer unless a text field, button, link or listed role has focus or a modal is open; Cmd/Ctrl+N adds a child in a mastery workspace; Escape closes dialogs and never acts while an IME composes; Enter handling is IME-safe (`isComposing` or keyCode 229) in Field, DurationField, ComboBox, ConfirmDialog and the onboarding wizard; focus trap and focus return in Dialog; Tabs arrow, Home, End; ComboBox arrow, Enter, Escape; first run in at most 6 clicks and 90 seconds.
- Native `<select>` for the nine `Select` sites and the duration unit; native `type=time` and `type=date` inputs.
- `html[data-ready="1"]` after the first route and fonts; `html[lang]`, `data-theme`, `data-reduce-motion`, `--ui-scale` written by `applyAppearance`.
- Timer reachable from every screen in one click (BRIEF 6.7); all eight sections reachable.

**C. Tokens and contrast**

- The token names in 6.2 in 6-digit hex in `:root`, the dark block and the media block, the media block identical to the dark block, thresholds as in 11.1 on all three surfaces, `line` under 3:1 on `paper`, no bare `border-line` in the nine control files, the swatch regex in `NodePanel`.
- Goal colour hex list unchanged (stored on nodes).
- If Pixel Quest is dark-only, both theme branches still need valid values or the tests and the Settings theme control must change together.

**D. CSP and packaging**

- The CSP string unless `smoke.test.ts` is edited in the same change; `script-src 'self'` without `unsafe-eval`; no remote resources; the `script-src 'self'` and `connect-src 'self'` substrings that the dev plugin rewrites; fonts, sprites and icon path data bundled by Vite (nothing fetched at run time); `check:bundle` clean.

**E. i18n and copy**

- en and zh-CN parity for every new key, the glossary, the ban lists, the voice of `docs/dev/copy-deck.md`; the exact strings that tests read (`Main navigation`, `Loading`, `Close dialog`, `Dismiss`, `Notifications`, `Something went wrong on this page.`, `Try again`, zh `计划`, `我想成为大师`, `输入“钢琴”以确认`, `确认`, duration echo formats).

**F. Accessibility and brief constraints**

- WCAG 2.2 AA: 4.5:1 text and 3:1 UI parts, never colour alone (shape, icon or text), full keyboard, visible focus, Reduce Motion giving a static version, table alternatives for pictures that carry data, at most 3 flashes per second, UI scale 80-200%.
- Near-zero idle CPU: today the only timers are the 1 Hz elapsed tick while the timer runs, the 1 s dev-only heartbeat, the Confetti `requestAnimationFrame` loop during bursts, and the 1.8 s planting interval.
- No guilt copy; honest numbers; every function kept.

## 16. Risky couplings (ranked)

Each item says what couples, where, why it is risky for this build and the lever.

**R1. UI scale is applied twice and integer pixel scaling needs one owner.** `General.tsx:12-16`, `window.ts:84-99`, `base.css:1-3`, `appearance.ts:28`, `src/main/index.ts:190`. By code reading, zoom factor and root font-size multiply. The Pixel Quest grid needs an integer number of device pixels per art pixel, and the user's complaint is exactly that the grain is too coarse, so the grain size has to be derived from the effective device pixel ratio (OS scale times page zoom) at run time. Decide the single scaling mechanism first. Both `settings.test.tsx:89-94` and `app.test.tsx:142-152` pin the present behaviour. **[needs a run]** at 125%, 150%, 200% to confirm before designing around it.

**R2. The header test pins the old frame.** `app.test.tsx:60-64` requires `timer-bar`, `celebration-host` and header slots **inside** `app-header`; e2e checks `app-header` visibility. The spec moves the timer to a bottom bar and adds a HUD at the top. Either one landmark element with `data-testid="app-header"` wraps both and is positioned by CSS grid (tests unchanged), or the tests change in the same commit. Plan this explicitly.

**R3. Native `<select>` is load-bearing.** Nine `Select` sites, `DurationField`'s unit select, RTL `selectOptions`, Playwright `selectOption` (`e2e/locale.spec.ts:12`). Custom pixel dropdowns must keep a native `<select>` (visually restyled or layered) or every one of those tests and the e2e step is rewritten.

**R4. Progress shapes are pinned by DOM details.** `progress-fill` with inline `style.width` percent, `ring-arc` with `stroke-dasharray` and `stroke-dashoffset`, `bar-segment-<id>` with `data-hatched`, the HatchedBar `aria-label` format, `aria-valuenow` and `aria-valuemax`. A pip bar (33 pips), horizon blocks and a dotted ring need the old elements kept (visually hidden or as the fill) or the tests rewritten.

**R5. The contrast gates are mechanical.** The Pixel Quest palette with Void as `paper` and Navy as `paper-raised` passes ink, ink-soft, accent, focus, jade and line-strong, but **fails `danger`**: orange `#EF7D57` is 4.18:1 on Navy and red `#B13E53` is 1.99:1; the spec itself forbids orange text on navy. A lighter danger tone is needed (a salmon such as `#FFA38A` is 5.86:1 on Navy). Also `text-ink-soft` (silver) sits on hover and active bands in 108 places; silver on the spec's blue band `#3B5DC9` is 2.57:1, so band states must switch text to `ink`. See Appendix B.

**R6. CSP and `file://` constraints on art delivery.** No remote fonts or images, no blob fonts, no eval, and (**[needs a run]**) no `fetch` of local files, no file-backed CSS masks, tainted canvases from file images. Ship sprites and icon paths as imported strings or inline data; draw with canvas or inline SVG; keep the policy string or update `smoke.test.ts` in the same change.

**R7. Type: weights, scale, glyphs, measurement.** 83 `font-medium` and `font-semibold` sites will fake-bold single-weight pixel fonts; the rem type scale lands on non-integer pixel sizes; eight non-ASCII glyphs (section 5.3) fall back mid-word; the goal graph's label-width constants assume Inter; `:lang(zh-CN)` forces line-height 1.65 over every utility. Levers: re-declare `--text-*` and `--font-weight-*` in `@theme`, add `font-synthesis: none`, route pixel fonts through Latin-only `unicode-range` so CJK stays Noto, and re-measure the graph constants.

**R8. Radius, border width, shadow.** `rounded-*` (61 sites, `rounded-full` not theme-driven), 1 px `border` plus `border-line` (34) and `border-line-strong` (13), five `shadow` sites and `var(--shadow)` in four components. Notched 4 px windows need a `Panel` or window primitive or a skin layer of un-layered overrides; a skin that only edits tokens will still look rounded and hairline-thin.

**R9. Palette refresh is keyed to `data-theme` only.** `usePalette.ts:10-14` observes `data-theme` and the system colour scheme. A `data-skin` or `data-readable` attribute will not retrigger it, so SVG medals, sigils, flames, bonsai and the Mosaic canvas keep the old colours until a theme change. Also `PAPER_PALETTE` fallbacks and `Confetti` default colours are hard-coded hex, and the palette key set is fixed at nine names plus eight goals.

**R10. Global key handlers and roles.** Space (`TimerBar.tsx:26-36,180-190`) is released only for the listed roles and tags; Cmd/Ctrl+N (`Workspace.tsx:59-73`) and Space both treat `[aria-modal="true"]` as "a dialog is open". The spec's menu keys (arrows, Enter, digits 1-8) and any new widget with roles such as `gridcell`, `radio`, `slider` or `listitem` can collide: a focused inventory cell with role `gridcell` would still start or pause the timer on Space unless the role list is extended. Keep the menu as links in a `<nav>` (SHL-01 needs role `link`) and add roving focus without changing roles; guard digit keys the same way as Space.

**R11. Fixed positions assume the old frame.** `CelebrationHost.tsx:225` `top-16 right-4`, `Toast.tsx:97` `bottom-4 right-4` (would cover a bottom bar's goal chips), `Dialog` `max-w-md` and z-indexes (dialog 50, celebration 55, toast 60, ComboBox and Tooltip 40), `main` `p-6`, sidebar `w-52`. `ComboBox` and `Tooltip` open downward only (`top-full`): inside a bottom bar the node picker list opens below the viewport. They need a placement prop or a drop-up variant.

**R12. Adding a skin or Readable-text preference crosses the contract.** `DevicePrefs` (`src/shared/types.ts:86-98`), `prefsShape` as `z.strictObject` (`schema.ts:196-211`), defaults in three places (`src/main/persistence/files.ts:67-80`, `R/data/mirror.ts:12-24`, `R/dev/memoryTransport.ts:28-41`), the exact-type assertion in `src/shared/contract.test.ts:309-321`, the `prefs.update` patch schema (`schema.ts:212`). A new **required** key makes every existing `device.json` fail `DevicePrefsSchema.safeParse` and `loadPrefs` rewrites defaults (`src/main/persistence/prefs.ts:74-78`), silently resetting language, theme, scale, volume. Add keys as optional with defaults (or write a migration), and note that `src/shared` contracts are frozen except additive, logged edits. A renderer-only `localStorage` value would avoid the contract but would not be part of device prefs. This is a decision for the plan.

**R13. Light theme.** The spec is dark-only. Settings offers system, light and dark; tests run both token sets; `run-axe.mjs` loops both. Decide what `light` means in the new skin (a light pixel palette, or the setting is kept but maps to the same palette) before touching `tokens.css`.

**R14. Reduce Motion semantics are inconsistent** (4.2). A pixel flame must show frame 1 at rest and be driven by CSS that the blanket rule can neutralise; JS-driven pixel animation needs the same `off` rule as `CelebrationHost`, not the `Wizard` one.

**R15. Dialogs live outside `#root`** (`Dialog.tsx:78-114`). Skin selectors must start at `html`, and any window-frame art (borders, notches) on dialogs must be on the dialog element itself.

**R16. No automated visual gate.** Grain, crispness, overflow, notched borders, fog dither, zh line breaks and 960x640 fit are invisible to jsdom. Plan screenshot checks at 1280x800 and 960x640, UI scales 80, 100, 150, 200, both languages, plus a manual `run-axe.mjs` pass, and decide whether to wire it into `package.json`.

**R17. The mockups are absolute-positioned at 1280x800.** `S/D-pixel-quest/home.html` places every element with fixed pixel coordinates. The app must be fluid between 960x640 and any larger window, scroll its pages (Log, Plan, Stats have unbounded length) and scale 80-200%. The mockup is a visual reference, not a layout to port.

**R18. Credits and licences.** Pixel fonts (OFL) and game-icons.net (CC BY 3.0, credit line required by the spec) must be added to `credits.ts`; the About test needs the old names to remain. `docs/dev/DEPENDENCIES.md` and PLAN 8.3 list fonts and icons.

**R19. Weight and idle cost.** Noto Sans SC is already 4.5 MB of slices. Pixel fonts add roughly 0.2 to 0.4 MB. Sprites drawn once to canvas keep idle CPU near zero; avoid per-frame loops (the spec's flame is CSS `steps()` at 2 fps and pauses on `visibilitychange`; today only `data/core.ts:173-176` listens to `visibilitychange`).

**R20. Existing quirks to decide on while the frame is open.** JetBrains Mono is loaded and unused; `--font-sans` is declared in two files; `--radius`, `--motion-fast`, `rounded-card` and `bg-goal-*` are dead; `Tooltip` is unused; three Reduce Motion computations; six raw `<button>` sites bypass `Button`; `T/a11y/switch.boundary.test.tsx` is probably not collected.
