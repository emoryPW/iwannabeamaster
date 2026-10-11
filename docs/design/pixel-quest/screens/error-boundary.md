# Error boundary and the other "something is not right" screens (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Covers: the **route error boundary** (`error-boundary`, inside the Shell, one per route), the **app error boundary** (outside the Shell), the fatal **bridge missing** screen (`bridge-missing`), the two loading screens (`core-loading`, `page-loading`), error toasts and form errors. Sources (the shell level states are summarised in `shell.md` 2.7, which defers the error boundary to this file): `ui/ErrorBoundary.tsx`, `main.tsx`, `app/Shell.tsx`, `app/router.tsx`, `../maps/shell-ui.md` 8.12, `../DESIGN-SYSTEM.md` 4.3, 4.4, 5.4, 5.6, `../SKINS.md` 4.1 (`SkinProvider` sits **inside** `ErrorBoundary`). BRIEF 6.1: calm words, never blame, "Your time is safe".

## 中文摘要

- 出错页是一个居中的小窗口：左边一顶帐篷（“你的练习时间是安全的”），右边说明文字和两个按钮（“再试一次”“回到首页”）。窗口标题就是原来的那句“这个页面出了点问题。”，不新增吓人的措辞。
- 路由级错误边界出现时，外壳（顶部状态栏、菜单、底部计时栏）仍然可用，计时器不受影响；应用级错误边界和“找不到核心”页面没有外壳，所以只用默认皮肤自带的静态样式和一个静态精灵，不依赖皮肤上下文。
- 加载页：`core-loading` 是纯深蓝底加一个静止的沙漏；`page-loading` 是左上角一个沙漏加“加载中”，都没有动画（空闲 CPU 近零）。
- 错误提示统一用玫红色 + 三角感叹号 + 文字（不只靠颜色）；玫红从不放在选中行的蓝色底上（对比度只有 2.70）。
- 所有旧 id 和文字保留：`error-boundary`、`core-loading`、`bridge-missing`、`page-loading`、“Something went wrong on this page.”、“Try again”。

## 0. Decisions

| Question | Decision |
|---|---|
| Look | One window (300 x 112 art px) titled with the existing `h2` text, a tent sprite (`empty.tent`, 48 x 48: the camping tent with a rolled-out bedroll: a safe place), the body sentence and two actions. The `!` mark is a 12 x 12 rose triangle next to the title; the words carry the meaning. |
| Words | Unchanged: `Something went wrong on this page.` / `这个页面出了点问题。`, `Your time is safe. Try again, or head back home.`, `Try again`, `Back to Home` (`common.error.*`, `common.action.retry`, tests read them). |
| Route boundary | Renders inside `main`, so the HUD, menu and bottom bar stay on screen and the timer keeps running. It resets on navigation (re-keyed on `path`) and on `Try again`. |
| App boundary | Wraps everything outside the Shell, before `SkinProvider` exists. It gets a custom `fallback` from `App.tsx`: a centred window plus a visually hidden `h1` (the app title) in a `main`, built only from the default skin's static CSS classes and the statically imported tent sprite. It may not call any skin part. |
| Colours | Rose `--danger` `#FF8FA3` for the `!` and error text on Void or Navy (7.79, 5.24). Never on `--band` (2.70) and never orange or red. |
| Focus | On mount focus moves to `Try again` (`data-autofocus`): the element that had focus has disappeared with the failed page. |
| Details | A development build also shows `Technical details` (a `details` element with `error.message`, reading sans). A release build never shows it. |

## 1. Layout

**Units.** Art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Content boxes as in the other screen specs: **Full** 518 x 296 at viewport (112, 52), **Medium** 358 x 216 (derived from DESIGN-SYSTEM 7; if the shell spec changes the row heights only these numbers move). Window: 3 frame, 11 title bar, 4 padding (titled body = outer minus 14 wide, 25 high).

### 1.1 Route boundary

| Region | Full (x, y, w, h) | Medium | Content |
|---|---|---|---|
| Window `error-boundary` | 109, 16, 300 x 112 | 29, 16, 300 x 112 | title bar: rose `!` sprite 12 and the `h2` |
| Tent | 0, 8, 48 x 48 (in the body, body is 286 x 87) | same | `empty.tent`, `aria-hidden` |
| Text | 56, 8, 230 x 24 | same | `p`, PQ Text, up to 3 lines |
| Actions | 56, 40, 230 x 14 | same | `Try again` (primary, `error-retry`) and `Back to Home` (an `<a href="#/home">` styled as a secondary button, `error-home`; clicking it also resets) |

The root element keeps `role="alert"` and `data-testid="error-boundary"`; the window and the root are the same element. Compact and Tight: the tent hides; the actions stack.

### 1.2 App boundary

Same window centred in the viewport (Full: x 170, y 144; Medium: x 90, y 104) on the Void background of the default skin (`html { background: var(--paper) }` is already in the main CSS). A `main` wraps it and a `h1.sr-only` carries `common.app.title` so axe `page-has-heading-one` and `h1` tests stay satisfied.

### 1.3 Bridge missing (`main.tsx`)

`<main role="alert" data-testid="bridge-missing">` keeps its English-only text (no i18n by design: the bridge that carries the language is the missing thing): `h1` `I Wanna Be A Master`, then `The app could not reach its core. Close it and start it again. Your time is safe.` Pixel dress: the same 300 x 96 window class and tent sprite from the default skin's static CSS (the file `./styles/index.css` is already imported before the transport is chosen); the inline styles stay as the fallback if the CSS ever fails. No buttons.

### 1.4 Loading screens

| Screen | Look |
|---|---|
| `core-loading` (`div`, `aria-busy="true"`, shown by `CoreProvider` before the mirror is ready) | the Void background and one centred hourglass sprite 16 x 16, frame 1 only (a CSS data-URI background image, no JS, no animation, no fonts), as `shell.md` 2.7 |
| `page-loading` (`p[role=status]`, Suspense fallback of each route; text `Loading` / `加载中`) | as `shell.md` 2.7: a 96 x 24 window centred in `main` with the hourglass 12 x 12 and the word in PQ Text; no animation; the element stays a `p` with `role=status` and the text `Loading` (`shortcuts.test.tsx`) |

### 1.5 Toasts and form errors

| Element | Look |
|---|---|
| Error toast (`useDispatch` failure, `errors:errors.<CODE>`, `data-tone="error"`) | the `Toast` window of DESIGN-SYSTEM 5.6: rose triangle `!` sprite 16, message in PQ Text (reading sans from 80 characters, which covers the longest codes), dismiss button; 5 s; no Undo |
| Field error (`role="alert"`, `aria-invalid`) | field frame in rose, a 7 x 7 `!` sprite at the right end of the field, message under it in rose; never inside a selected band row |
| Dialog errors (`entry-error`, `plan-repeat-error`, onboarding) | same message style inside the dialog body |
| Read-only and cloud banners | informational: cyan `i` sprite and white text, `role="status"`, never rose |

## 2. States

| State | What the player sees |
|---|---|
| A page throws | the route boundary window in `main`; the rest of the shell works; `Try again` re-renders the page; the menu links navigate away and reset |
| The same page throws again | the window stays; no loop (`reset` is only called by the player) |
| The shell itself throws | the app boundary window alone |
| The preload bridge is missing | `bridge-missing`, English text |
| First load | `core-loading` until the mirror is ready, then the route shows `page-loading` while its chunk loads |
| Chinese | the same layout with the zh strings; the window title is 17 characters of 12 px glyphs |
| Long error message in a dev build | inside `Technical details`, scrolling |
| Reduce Motion, Quiet | nothing animates; nothing makes a sound (no cue is played for errors except the existing `error` cue of the audio table, which stays as is) |

## 3. Interactions

Tab order: `Try again`, `Back to Home`. Enter and Space activate. Escape does nothing. The menu keys (arrows, Enter, 1 to 8) keep working in the route case because the menu is outside the boundary. The timer's Space shortcut is unchanged and still works in the route case (the bar is outside the boundary).

## 4. Test ids and pinned text

Kept: `error-boundary` (`role=alert`), `core-loading` (`aria-busy`), `bridge-missing` (`role=alert`), `page-loading` (`role=status`, text contains `Loading`), `toast`, `toast-undo`, `toast-region`, `live-polite`, `live-assertive`, the strings `Something went wrong on this page.` and `Try again` (`primitives.test.tsx` UI-ERR, `app.test.tsx` SHL-01: a failing page shows `error-boundary` and recovers on a route change). New: `error-retry`, `error-home`, `error-details` (development only). The `<a>` keeps its source free of a bare `border-line` (`A11Y-04` reads `ErrorBoundary.tsx`): its frame comes from the skin layer, not from a class in the file.

## 5. Copy

Existing keys are unchanged (`common.error.boundaryTitle`, `boundaryBody`, `boundaryHome`, `common.action.retry`, `common.app.loading`, `errors.*`). One new key (needed for parity even though it only shows in development builds). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `common.error.details` | Technical details | 技术细节 |

## 6. Motion and Reduce Motion

None. All sprites are frame 1; there are no timers. Opening the route boundary is a plain DOM swap.

## 7. Skin components

Route case: `Panel` (tone `raised`, heading `h2` in the title bar through the heading level prop), `Icon` (`empty.tent`, `ui.alert`), `Button`. App and bridge cases: no skin part; the default skin's static CSS classes (`.pq-window`, `.pq-title`) and the statically imported sprite module `skins/pixel/sprites/tent.ts`. A later skin gets its own tent and window through the same `Panel` and `Icon` names for the route case; the app and bridge cases always use the default skin's static look, because they run before any skin is loaded and must work when a lazy skin chunk fails.

## 8. Open questions

1. Whether the outer boundary should also offer `Open logs folder` (`system:openPath logs`). It would help support, but it is a new function and `useCore` may not exist if the core failed; this spec leaves it out.
2. Whether `core-loading` should show a static hourglass or stay empty (the shell map calls it "the same neutral screen"); the hourglass is one CSS background and removes the blank flash.
3. The `Technical details` disclosure is a development aid; remove it if the lead prefers one identical screen in every build.
