# Research 4: Hands-on feasibility spike (Electron 44 + electron-vite + React + TypeScript + Steam bindings + electron-builder)

**Run:** 2026-10-04 on the developer Mac (macOS 26.6, Apple Silicon arm64, Node v26.7.0, npm 11.19.0, Xcode Command Line Tools only, no wine, Rosetta present).
**Rules followed:** all work under `/tmp/iwbam-spike`; no global installs, no sudo, no Rust/Godot/Xcode; the Steam client was never started (`steam_osx` was not running before or after; only Valve's pre-existing `ipcserver` helper was alive). `node_modules` and all build outputs were deleted at the end; the Electron download caches were kept (`~/Library/Caches/electron` 403 MB = three zips: darwin-arm64, darwin-x64, win32-x64; `~/Library/Caches/electron-builder` 14 MB = icon bundle only).
**Evidence standard:** everything below was executed on this machine unless tagged **[not verified]** or **[from issues/docs]**. Exact commands, versions and error text are quoted. The spike sources and both lockfiles are kept in `/tmp/iwbam-spike/` (Appendix C). Steam-policy questions (achievement cap, categories, depots, onboarding) are covered by `research-1-steamworks.md` and are not repeated here.

---

## 0. Executive summary (what this spike lets the plan assume)

1. **"All latest" does not install.** `electron-vite@5.0.0` (npm `latest`) declares `peer vite ^5 || ^6 || ^7`; combined with `vite@8.3.2` npm stops with `ERESOLVE`. Two combinations were verified end to end: **STABLE** (electron-vite 5.0.0 + vite 7.3.6 + TypeScript 6.0.3) and **EDGE** (electron-vite 6.0.0-beta.5 + vite 8.3.2 + TypeScript 7.0.2). **Recommendation: pin STABLE.** EDGE depends on a beta that shipped four prereleases in three days (6.0.0-beta.2 to beta.5, 2026-09-27 to 09-29).
2. **TypeScript 7.0.2 works for `tsc --noEmit` / `tsc -b` (0.2-0.6 s) but ships no JavaScript compiler API**, so `typescript-eslint@8.71.0` aborts with `typescript-eslint does not support TS 7.0`. **Pin `typescript@6.0.3`** (works with everything). Microsoft's official TS6+TS7 side-by-side install was also verified and is documented below as an optional upgrade.
3. **Electron 44.5.1 bundles Node 24.21.0, Chromium 152.0.7977.130, V8 15.2.124.28-electron.0.** `node:sqlite` (`DatabaseSync`) works in the main process, including in the packaged app (SQLite 3.53.4, WAL, JSON1, FTS5; no ExperimentalWarning).
4. **Both requested Steam bindings, plus the Pipelab fork of steamworks.js, load under Electron 44.5.1 darwin-arm64 (dev run, packaged app, and the x86_64 slice under Rosetta) and fail gracefully with Steam not running** (a catchable exception or a `false` return, never an abort). **Recommended binding: `steamworks.js@0.4.0` behind our own `SteamAdapter` interface**, with `@pipelab/steamworks.js@0.12.2` verified as a one-line npm-alias drop-in and `steamworks-ffi-node@0.11.3` as the escape hatch (section 3).
5. **electron-builder 26.15.3 produced all targets from this Mac with signing disabled:** macOS arm64 `.app` (292-300 MB), Windows x64 unpacked folder (370-376 MB) **without wine**, and a macOS universal `.app` (519 MB). The packaged mac app loads the native Steam module (checked by running the packaged binary with `IWBAM_SELFTEST=1` from `cwd=/`).
6. **Playwright `_electron` works** against both the built app and the packaged mac app (about 1-2 s per smoke test; a real window opens, headless is not possible).
7. **npm 11.19.0 install-script policy is advisory, not blocking** (the man page says "blocked by default"; observed behavior: unreviewed scripts still run and `npm warn install-scripts` is printed). Codify the policy in `package.json` `allowScripts`; every script in our tree can be denied with no loss (verified).
8. **Not testable here:** a real Steam session (init success, achievements, stats, cloud), running the Windows build (no Windows/wine), Developer ID signing/notarization, SteamPipe upload. The plan needs a Windows CI runner or VM and a Steam-running smoke test later.

---

## 1. Recommended version matrix

### 1.1 STABLE (recommended pins; all columns verified)

| Package | Pin | Why / note |
|---|---|---|
| Node (dev/CI) | 24.x LTS (host here is 26.7.0, also works) | Electron 44.5.1 embeds Node 24.21.0; match it in CI. Engines: electron `>=22.12`, vite 7/8 + electron-vite `^20.19 \|\| >=22.12`, vitest 5 `^22.12 \|\| ^24 \|\| >=26`. |
| electron | **44.5.1** | Chromium 152, Node 24.21.0. Has **no install script**; the binary is downloaded lazily on first `electron` run (section 2.1). |
| electron-vite | **5.0.0** | npm `latest`, stable since 2025-12-07. Peer `vite ^5 \|\| ^6 \|\| ^7`. |
| vite | **7.3.6** | Newest 7.x on 2026-10-04. Do not use 8.x with electron-vite 5.0.0. |
| @vitejs/plugin-react | **5.2.0** | Peer covers vite 4 to 8. (6.1.1 needs vite 8 only.) |
| react / react-dom | **19.3.0** | with `@types/react` / `@types/react-dom` **19.3.0** |
| typescript | **6.0.3** | Works with typescript-eslint 8.71.0 (peer `>=4.8.4 <6.1.0`). See 2.2 for the optional TS7 side-by-side. |
| @types/node | **24.19.1** | Matches Electron 44's Node 24 (so no Node-26-only API type-checks but fails at runtime). Verified `tsc -b` passes. |
| tailwindcss + @tailwindcss/vite | **4.3.3** | Peer vite `^5.2 \|\| ^6 \|\| ^7 \|\| ^8`. |
| vitest | **5.0.3** | Peer vite `^6.4 \|\| ^7 \|\| ^8`. |
| jsdom | **30.1.1** | |
| @testing-library/react | **16.3.3** (+ `@testing-library/dom` **10.4.1**, `@testing-library/jest-dom` **7.0.1**) | RTL 16 needs `@testing-library/dom` as an explicit peer. |
| @playwright/test | **1.63.0** | `_electron` API; no browser download needed. |
| eslint / typescript-eslint | **10.12.0 / 8.71.0** | Typed linting with `projectService: true` verified on the multi-tsconfig layout. |
| electron-builder | **26.15.3** | `@electron/universal` 2.0.3 inside. |
| steamworks.js | **0.4.0** | Primary binding. Fallback alias: `npm:@pipelab/steamworks.js@0.12.2`. |
| steamworks-ffi-node (+ koffi 3.3.2) | **0.11.3** | Optional escape hatch only. |

Verified outcome for the STABLE matrix: `npm ci`, `tsc -b`, `vitest run` (4 tests), `electron-vite build`, `electron-vite dev` start-up, Playwright smoke (dev build and packaged mac app), `electron-builder` mac arm64 + win x64 + mac universal, packaged-app self-test. The recommended **steamworks.js-only** variant (no ffi-node, no koffi) was verified separately end to end (`/tmp/iwbam-spike/app-min`).

### 1.2 EDGE (verified, not recommended yet)

| Package | Pin | Result |
|---|---|---|
| electron-vite | **6.0.0-beta.5** (published 2026-09-29; peer `vite ^6 \|\| ^7 \|\| ^8`; bundles `rolldown ~1.2.10`) | build OK |
| vite | **8.3.2** (rolldown) | build OK |
| @vitejs/plugin-react | **6.1.1** (peer `vite ^8` only) | OK |
| typescript | **7.0.2** (native compiler) | `tsc -b` OK, no JS API |
| everything else | identical to STABLE | `tsc -b`, `vitest run`, build, selftest, `static-imports` all passed |

Why not recommended: it is a beta (dist-tag `beta`; 6.0.0-beta.2 to beta.5 landed 2026-09-27 to 2026-09-29), and TS 7 blocks typed linting without the dual install. Revisit when `electron-vite@6` is stable.

### 1.3 The forced "all latest" combination (what fails)

```
$ npm install --package-lock-only     # electron 44.5.1, electron-vite 5.0.0, vite 8.3.2, @vitejs/plugin-react 6.1.1, typescript 7.0.2
npm error code ERESOLVE
npm error ERESOLVE unable to resolve dependency tree
npm error Found: vite@8.3.2
npm error Could not resolve dependency:
npm error peer vite@"^5.0.0 || ^6.0.0 || ^7.0.0" from electron-vite@5.0.0
```

With `--legacy-peer-deps --ignore-scripts` it installs and `electron-vite build` completes, but this is an unsupported pairing and was not run or tested further. Do not use it.

---

## 2. Results by priority

### 2.1 Priority 1: Electron + electron-vite + React + TypeScript (Node 26 / npm 11)

- Scaffolded by hand: `src/main`, `src/preload`, `src/renderer`, `src/shared` (path alias `@shared` used by all three targets), React 19 UI, Tailwind, a `contextBridge` API and one IPC round trip. Window options used: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- `npm install` (warm cache) 2-15 s; `npm ci` 1.5 s; `electron-vite build` 1.1-2.0 s for main + preload + renderer.
- **Electron 44.5.1 `process.versions`** (printed from a headless main-process run): `node 24.21.0`, `chrome 152.0.7977.130`, `v8 15.2.124.28-electron.0`, `platform darwin`, `arch arm64`.
- **Electron binary download is lazy.** `electron@44.5.1/package.json` has no `scripts`. After `npm install`, `node_modules/electron/dist` does not exist; the first `electron ...` run prints `Downloading Electron binary...` and extracts to `node_modules/electron/dist` (307 MB) from the cache in `~/Library/Caches/electron`. In CI that never runs the binary, `electron-builder` downloads its own zip through the same cache. Pre-warm with `node node_modules/electron/install.js` if a job needs the binary offline.
- **Renderer is not minified by default.** electron-vite sets `build.minify: false` for main, preload and renderer (read in the 6.0.0-beta.5 sources; the forced 5.0.0 + vite 8 build with default options produced the same unminified output). The same code built to 565.99 kB JS (11,496 lines) by default and to **219.5-222.4 kB** with `renderer.build.minify: true` (CSS 6.87 kB to 5.25-5.35 kB). Set it for the shipping build.
- **Main bundle keeps dynamic `import()` of externals untouched** (both rollup and rolldown), e.g. `await import("steamworks.js")`, `await import("node:sqlite")`. Static imports of `node:sqlite`, `steamworks.js`, `steamworks-ffi-node` are externalized automatically (they are `dependencies`/builtins) and resolve at runtime.
- **Config loader warning on vite 8:** a `.ts` config in a CommonJS package prints "(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`". Fixed by naming configs `electron.vite.config.mts` and `vitest.config.mts` and using `import.meta.dirname` instead of `__dirname` (verified for both tools; tsconfig `include` must list the `.mts` files).
- **Dev mode:** `ELECTRON_ENABLE_LOGGING=1 npx electron-vite dev` for 9 s: dev server on `http://localhost:5173/`, Electron started, `[vite] connected.`, React rendered, **no CSP violation** with the CSP `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:`. (One CSP message about the Vite client's reconnect worker blob appeared only when I killed the dev server.)
- **Real-window check:** a Playwright screenshot of the running app showed the Tailwind-styled UI; `getComputedStyle` gave `main` background `oklch(0.208 0.042 265.755)` (slate-900) and `h1` color `rgb(245, 179, 1)` (the `@theme` brand token).
- **npm 11.19.0 install-scripts behavior (measured, not assumed).**

  | Setup | Result |
  |---|---|
  | `allowScripts` absent, `steamworks-ffi-node` postinstall with `--foreground-scripts` | Script **ran** (banner printed) and `npm warn install-scripts N packages have install scripts not yet covered by allowScripts` was printed. |
  | `allowScripts: { "steamworks-ffi-node": false, "koffi": false }` | Scripts **silently skipped**, no warning. |
  | `allowScripts: { ...: true }` | Scripts run, no warning. |
  | `--strict-allow-scripts` with an uncovered script | `npm error code ESTRICTALLOWSCRIPTS`. |
  | `allowScripts` key for a `file:` tarball dependency | Did not match (keys match the resolved identity, not the package name). |

  The man page (`npm help install-scripts`) says "blocked by default" while the docs shipped in the npm package say "advisory ... a future release will block unreviewed install scripts"; observed behavior is advisory. **Action:** run `npm deny-scripts --all` plus `npm deny-scripts fsevents esbuild` once; the resulting block (below) removed every warning and **nothing broke** (koffi uses prebuilt optional packages; esbuild and fsevents ship binaries; electron-winstaller is only for Squirrel; the steamworks-ffi-node postinstall only prints a banner). Consider `strict-allow-scripts=true` in CI `.npmrc`.

### 2.2 Priority 2: TypeScript 7 and typescript-eslint

**TypeScript 7.0.2 facts (inspected on disk and run):**

- Binary is still **`tsc`** (`node_modules/.bin/tsc -> typescript/bin/tsc`; `npx tsc -v` prints `Version 7.0.2`). It launches a native executable from the optional per-platform package `@typescript/typescript-darwin-arm64` (26 MB). There is no `tsserver` bin.
- `package.json` `main` is `./lib/version.cjs`: `require('typescript')` exposes **only** `{ version, versionMajorMinor }`. `createProgram` and `transpileModule` are `undefined`. An experimental API exists under `typescript/unstable/*`.
- Speed on this repo: `tsc --noEmit -p tsconfig.node.json` 0.18-1.3 s wall (the 1.3 s was a cold first run), `tsconfig.web.json` 0.18 s, `tsc -b` with 3 composite projects 0.35-0.6 s (TS 6.0.3: 0.8-0.9 s). Solution-style `tsconfig.json` with `references` and `composite: true` + `noEmit: true` works in both. `tsc -b` writes `tsconfig.*.tsbuildinfo` into the project root (git-ignore them).
- Defaults changed in TS 6/7 (per Microsoft's announcement page; only the `types` and side-effect-import changes were individually tested here): `strict` true, `module` esnext, `types` **`[]`** (nothing from `@types/*` is auto-included), `noUncheckedSideEffectImports` **true**, `rootDir` `./`; removed `baseUrl`, `esModuleInterop: false`, `downlevelIteration`, `es5` target, legacy `moduleResolution`. Errors actually hit:
  - `src/renderer/src/main.tsx(3,8): error TS2882: Cannot find module or type declarations for side-effect import of './index.css'.` Fix: renderer tsconfig `"types": ["vite/client"]` (or a `/// <reference types="vite/client" />` file).
  - `src/main/selftest.ts(37,29): error TS2307: Cannot find module 'steamworks.js' or its corresponding type declarations.` (expected before the package was installed.)
  - Use `paths` without `baseUrl`, and set `"types": ["node"]` explicitly for main/preload/tests.

**typescript-eslint:**

```
$ npm install     # eslint 10.12.0, typescript-eslint 8.71.0, typescript 7.0.2
npm error ERESOLVE ... peer typescript@">=4.8.4 <6.1.0" from typescript-eslint@8.71.0

$ npm install --legacy-peer-deps && npx eslint src
Error: typescript-eslint does not support TS 7.0.
Please see https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6.0 to run typescript-eslint using the TS 6 API.
See also https://github.com/typescript-eslint/typescript-eslint/issues/10940 for tracking typescript-eslint's support for TS >=7.1
```

Latest typescript-eslint is 8.71.0 (canary 8.71.1-alpha.8 has the same peer range). Newest working TypeScript for it: **6.0.3**.

**Verified remedy A (recommended): pin `typescript` 6.0.3 only.** `tsc -b` 0.8 s; typed ESLint (`recommendedTypeChecked`, `projectService: true`) ran over main, preload, renderer, shared, tests and the two `.mts` configs of the solution-style layout in 1.6 s and reported real findings (for example `@typescript-eslint/no-floating-promises` on `app.whenReady().then(...)`; write `void app.whenReady().then(...)`).

**Verified remedy B (optional, Microsoft's side-by-side install):**

```json
"devDependencies": {
  "typescript": "npm:@typescript/typescript6@6.0.2",
  "@typescript/native": "npm:typescript@7.0.2",
  "typescript-eslint": "8.71.0",
  "eslint": "10.12.0"
}
```

Result: `npx tsc -v` = 7.0.2 (`.bin/tsc -> @typescript/native`), `npx tsc6 -v` = 6.0.3, `require('typescript').version` = 6.0.3 with `createProgram` present, and typed linting works. **Pitfall:** `@typescript/typescript6` only has versions 6.0.0-6.0.2 (it is a thin wrapper around `@typescript/old` = `npm:typescript@^6`). Writing `npm:@typescript/typescript6@6.0.3` does not error: npm silently resolved plain `typescript@6.0.3` and `.bin/tsc6` was missing. Use exactly `6.0.2`.

### 2.3 Priority 3: Vitest 5 + jsdom + Testing Library

- `vitest@5.0.3`, `jsdom@30.1.1`, `@testing-library/react@16.3.3`: node-environment test (`tests/shared.test.ts`) and React component tests pass (2 files, 4 tests, 0.36-1.0 s) on both STABLE (vite 7) and EDGE (vite 8).
- Both styles work: per-file docblock `// @vitest-environment jsdom`, and the better `test.projects` config (a `node` project and a `renderer` jsdom project, `extends: true`, section 4.5).
- **With `globals: false`, RTL cannot auto-register cleanup**; without `afterEach(cleanup)` a second test sees duplicate DOM. A setup file calls it explicitly (`tests/setup-renderer.ts`). `@testing-library/jest-dom/vitest` matchers (`toHaveTextContent`) work.
- Unit tests run on the host Node (26.7.0 here), not Electron's Node 24.21.0. `node:sqlite` is the same SQLite 3.53.4 with the same exports on both today, but keep CI on Node 24 to avoid drift.

### 2.4 Priority 4: Tailwind CSS 4 in the electron-vite renderer

`tailwindcss@4.3.3` + `@tailwindcss/vite@4.3.3` as a plugin in `renderer.plugins`, plus `@import "tailwindcss";` and an `@theme { --color-brand: #f5b301; }` block in the renderer CSS. Works on vite 7 and vite 8: the generated CSS contained `.min-h-screen`, `.bg-slate-900`, `.text-brand`, `.bg-brand`, `.rounded`, `.font-bold`, `.text-3xl`, and `--color-brand: #f5b301`. Source scanning is automatic from the renderer root (`src/renderer`). Visual check in the real window passed (2.1).

### 2.5 Priority 5: `node:sqlite` in Electron 44's main process

**Yes.** Probed from a plain main-process script (`electron main.js`) and inside the packaged app:

```
exports: DatabaseSync, StatementSync, Session, constants, backup
sqlite_version(): 3.53.4        PRAGMA journal_mode=WAL -> wal (file-backed DB)
1000 INSERTs in one BEGIN/COMMIT -> SUM OK     json_extract OK     CREATE VIRTUAL TABLE ... USING fts5 OK
createTagStore: function        process 'warning' events: [] (no ExperimentalWarning)
```

Static `import { DatabaseSync } from 'node:sqlite'` bundles as an external `require("node:sqlite")` on both toolchains. Write the DB under `app.getPath('userData')` and keep all access in the main process (IPC to the renderer). Steam Cloud/Auto-Cloud considerations for a SQLite file are in research-1 and are not tested here.

### 2.6 Priority 6: Steamworks bindings (installed, loaded, init attempted with app id 480, Steam not running)

#### 2.6.1 Load and init outcome

| Context | steamworks.js 0.4.0 | @pipelab/steamworks.js 0.12.2 (as alias `steamworks.js`) | steamworks-ffi-node 0.11.3 |
|---|---|---|---|
| `electron .` dev run, darwin-arm64, Electron 44.5.1 | Loads. `init(480)` **throws** `Error: Could not determine Steam client install directory.`; stderr shows `[S_API FAIL] SteamAPI_Init() failed; ipcserver GetSteamPath failed.` | Same | Loads (JS + koffi). `init({ appId: 480 })` **returns `false`**; without the SDK folder it logs `Steamworks SDK library not found!` with the searched paths; with a dylib present it logs the same `[S_API FAIL]` lines and returns `false` |
| Packaged mac arm64 app, run from `cwd=/` | Same as dev | Same | Loads. Finds the SDK dylib only because `steamworks_sdk/**` was added to `asarUnpack` (without it: `Steamworks SDK library not found`, `init` returns `false`) |
| Packaged universal app, x86_64 slice under Rosetta (`arch -x86_64`) | Same | Same | Same (tested on the universal build) |
| Process abort / crash | None | None | None |
| Wall time of the whole self-test | 0.2-0.9 s | same | same |

`restartAppIfNecessary()` was deliberately **not** called (it can launch the Steam client; see gotcha G18).

#### 2.6.2 What each package contains on disk

| | steamworks.js 0.4.0 | @pipelab/steamworks.js 0.12.2 | steamworks-ffi-node 0.11.3 |
|---|---|---|---|
| npm publish | 2024-08-06 | 2026-06-02 | 2026-09-24 (0.11.1 on 08-15, 0.11.2 on 08-30) |
| Unpacked size | 8.9 MB (15 files) | 9.8 MB (15 files) | 2.4 MB (187 files) + koffi 1.8 MB + `@koromix/koffi-darwin-arm64` 1.2 MB |
| Mechanism | Rust N-API addon, prebuilt | same code base (fork) | JS + **koffi FFI** to `libsteam_api`; plus optional prebuilt overlay addon |
| win32-x64 | `dist/win64/steamworksjs.win32-x64-msvc.node` (1.75 MB) + `steam_api64.dll` (300,392 B) + `.lib` | same layout (`.node` 2.03 MB, dll 319,584 B) | `prebuilds/win32-x64/steam-overlay.node` only; **SDK DLL not shipped** |
| macOS | `dist/osx/steamworksjs.darwin-arm64.node` (1.73 MB), `...darwin-x64.node` (1.77 MB), `libsteam_api.dylib` (610 KB, **fat: i386 + x86_64 + arm64**) | same names; dylib 415 KB, fat **x86_64 + arm64** | `prebuilds/darwin-{arm64,x64}/steam-overlay.node`; **dylib not shipped** |
| Linux | `dist/linux64/` `.node` + `libsteam_api.so` | same | `prebuilds/linux-x64/steam-overlay.node` |
| Steamworks SDK vintage | Not stated. Exported interface set (`SteamUser023`, `SteamUtils010`, `SteamFriends017`, `STEAMUGC_INTERFACE_VERSION020`, `STEAMREMOTESTORAGE_INTERFACE_VERSION016`, `STEAMUSERSTATS_INTERFACE_VERSION012`, `SteamInput006`, `SteamNetworkingSockets012`) matches SDK 1.58a-1.60 (research-1 dates the dylib to SDK 1.60). Rust layer: `steamworks-rs` 0.11.0, git rev `fbb79635` | Interface set `SteamFriends018`, `UGC021`, `SteamUser023`, `SteamUtils010` (SDK 1.62 era, as research-1 states) | README: SDK **v1.64**; you supply the SDK (`steamworks_sdk/redistributable_bin/...` from partner.steamgames.com) and it probes the newest `SteamAPI_Steam*_vNNN` accessor at runtime |
| Windows runtime dependency | `.node` imports `VCRUNTIME140.dll` + UCRT `api-ms-win-crt-*` (needs the VC++ 2015-2022 redistributable) | same | n/a (koffi + Valve DLL) |
| Declared Node | `>= 14` | `>= 14` | `>= 22` |

#### 2.6.3 API surface (from the shipped `.d.ts` files)

| Capability | steamworks.js 0.4.0 (and the Pipelab fork, which is a strict superset) | steamworks-ffi-node 0.11.3 |
|---|---|---|
| Achievements | `achievement.activate(name)`, `isActivated(name)`, `clear(name)` | `unlockAchievement`, `clearAchievement`, `isAchievementUnlocked`, `getAllAchievements`, counts, icons, **`indicateAchievementProgress(name, cur, max)`**, progress limits (int/float), friend/global percentages |
| Stats | `stats.getInt(name)`, `setInt(name, v)`, **`store()`**, `resetAll(achievementsToo)`. **INT only; no float stats** | `getStatInt/Float`, `setStatInt/Float`, `updateAvgRateStat`, friend and global stats, current players |
| Steam Cloud | `cloud.isEnabledForAccount/App`, `readFile(name): string`, `writeFile(name, string)`, `deleteFile`, `fileExists`, `listFiles` | Buffer read/write, timestamps, quota, batch writes, enable toggles (17 functions) |
| Rich presence | `localplayer.setRichPresence(key, value?)` | set/clear, friend queries (6 functions) |
| Overlay helpers | `electronEnableSteamOverlay(disableEachFrameInvalidation?)` (adds Chromium switches `in-process-gpu` and `disable-direct-composition`, plus a 60 Hz `webContents.invalidate()` timer per window); `overlay.activateDialog / activateDialogToUser / activateToWebPage / activateToStore / activateInviteDialog`. The fork adds `electronEnableSteamOverlay2(fpsLimit)` and drops `disable-direct-composition` from the first helper | `activateGameOverlay*` (7 functions) and an **experimental** native-overlay addon (`steam.addElectronSteamOverlay(win)`, Metal/OpenGL) |
| Callbacks | pumped automatically: `init()` starts `setInterval(runCallbacks, 1000/30)`; `callback.register(...)` | **you must call `steam.runCallbacks()` yourself** |
| Other | apps/DLC, auth tickets, input, lobbies, P2P, workshop/UGC. Fork adds friends, leaderboards, screenshots, networking messages | 16 managers: leaderboards, friends, workshop, input, screenshots, matchmaking, networking, microtransactions |
| Types | `index.d.ts`, `client.d.ts`, `callbacks.d.ts` shipped; namespaces `achievement, apps, auth, callback, cloud, input, localplayer, matchmaking, networking, overlay, stats, utils, workshop` | `dist/index.d.ts` shipped |

For this product (unlock at hour/streak benchmarks, minutes and days as integer stats, a cloud save of JSON, rich presence) the `steamworks.js` surface is sufficient. Missing there: float stats and the Steam "progress toast" (`IndicateAchievementProgress`); store minutes as an int stat and show our own in-app progress UI.

#### 2.6.4 How the Valve redistributable (`steam_api64.dll` / `libsteam_api.dylib`) is found at runtime

- **steamworks.js (and the fork):** the `.node` file is linked to its sibling library. `otool -L steamworksjs.darwin-arm64.node` shows `@loader_path/libsteam_api.dylib`; the Windows `.node` imports `steam_api64.dll` (Windows resolves it from the directory of the loaded `.node`). **The library must sit next to the `.node` inside `dist/<os>/`.** `index.js` selects the `.node` by `process.platform/arch` with static relative `require('./dist/...')`. In a packaged app both files must be outside the asar: `asarUnpack: node_modules/steamworks.js/dist/**` (electron-builder also auto-unpacks the whole package because it contains a `.node`, but write the rule explicitly). Nothing needs `extraResources`. Do not swap in a newer Valve library: the `.node` imports versioned accessors (`_SteamAPI_SteamUserStats_v012`, ...) that newer SDKs no longer export (research-1 section 1.1, "matched-pair hazard").
- **steamworks-ffi-node:** `SteamLibraryLoader.getSteamLibraryPath()` searches `steamworks_sdk/redistributable_bin/<win64|osx|linux64>/` under `process.cwd()` and its first two parents, and under the 2nd, 3rd and 4th ancestors of the module's `__dirname`; it replaces `.asar` with `.asar.unpacked` in the path before testing. `steam.setSdkPath(dir)` overrides it but is resolved with `path.resolve(process.cwd(), dir)`, so pass an **absolute** path (for example `path.join(process.resourcesPath, 'app.asar.unpacked', 'steamworks_sdk')`). Required unpack rules: `node_modules/steamworks-ffi-node/prebuilds/**`, `node_modules/koffi/**`, `node_modules/@koromix/**`, `steamworks_sdk/redistributable_bin/**`.
- **False-positive trap found during the spike:** my first packaged ffi-node run succeeded only because the process `cwd` was the project folder that contained a dev copy of `steamworks_sdk/`. From `cwd=/` (how Finder/Steam start an app) it failed until `asarUnpack` was added. **Always run packaged self-tests from a neutral cwd.**

#### 2.6.5 Maintenance and known problems (GitHub API on 2026-10-04) [from issues]

- `ceifa/steamworks.js`: 631 stars, 66 open issues, last commit on `main` 2025-09-07 (merge of PR #172), last npm release 2024-08-06. Relevant open issues: #50 "Steam Overlay doesn't seem to work for Mac" (confirmed on Intel and M1 across 2022-2025), #120 "Mac version crashes when launched from Steam but runs from local .app" (cause reported as zip uploads flattening framework symlinks; also fixed for one user by a clean reinstall), #194 "How to get a MacOS packaged build to run?" (same symlink finding: upload with SteamCMD from a Mac, not a zip), #123 "Signing issues on M1" (an x86_64 dylib bundled into an arm64 app, per a commenter), #156 "Windows 11: 'Specific module could not be found'" (fix: enable the Visual C++ Redistributable in the Steamworks redistributables panel).
- `ArtyProf/steamworks-ffi-node`: 82 stars, 19 open issues, pushed 2026-09-24, releases 0.11.1/0.11.2/0.11.3 within six weeks, one author. Relevant: #64 "Halved framerate in-game after adding overlay" (open), #58 macOS arm64 struct byte-order bug in `joinLobby` (closed), #45 process not exiting after `shutdown()` on Electron 40.5+ (closed).
- `@pipelab/steamworks.js` fork: 10 releases between 2025-12 and 2026-06-02 per research-1; 3 stars, about 337 downloads per week, so little independent field evidence.

### 2.7 Priority 7: electron-builder 26.15.3

Commands (signing disabled via `identity: null` in config; `CSC_IDENTITY_AUTO_DISCOVERY=false` is also fine and was not required once `identity: null` is set):

```bash
npx electron-vite build
npx electron-builder --mac dir --arm64      -c electron-builder.yml   # dist/mac-arm64/<productName>.app
npx electron-builder --win dir --x64        -c electron-builder.yml   # dist/win-unpacked/
npx electron-builder --mac dir --universal  -c electron-builder.yml   # dist/mac-universal/<productName>.app
```

| Target | Size on disk | `app.asar` | `app.asar.unpacked` | tar.gz size | Time (warm cache) |
|---|---|---|---|---|---|
| mac arm64, steamworks.js only | 292 MB | 360 KB | 3.9 MB | n/m | 2-3 s |
| mac arm64, both bindings | 299-300 MB | 3.0 MB | 7.9 MB | 125 MiB | 2.5-3 s |
| win x64, steamworks.js only | 370 MB | n/m | 2.3 MB | n/m | 4-6 s |
| win x64, both bindings | 376 MB | 3.0 MB | 6.1 MB | 153 MiB (160,573,440 B) | 4-6 s |
| mac universal, both bindings | 519 MB | n/m | n/m | n/m | 11 s |

`win-unpacked/locales` is 49.6 MB (55 `.pak` files), a trimming candidate; mac `.lproj` folders are empty stubs.

**Where the native pieces ended up (steamworks.js only; same for the fork):**

```
mac:  <App>.app/Contents/Resources/app.asar.unpacked/node_modules/steamworks.js/dist/osx/{steamworksjs.darwin-arm64.node, steamworksjs.darwin-x64.node, libsteam_api.dylib}
win:  win-unpacked/resources/app.asar.unpacked/node_modules/steamworks.js/dist/win64/{steamworksjs.win32-x64-msvc.node, steam_api64.dll}
```

With ffi-node additionally: `.../node_modules/@koromix/koffi-<plat>/<plat>/koffi.node`, `.../node_modules/steamworks-ffi-node/prebuilds/<plat>/steam-overlay.node`, `.../steamworks_sdk/redistributable_bin/<osx|win64>/...`.

**Windows cross-build from macOS: works without wine.** Log shows `updating asar integrity executable resource ... I Wanna Be A Master.exe` and (with no certificate configured) `signing with signtool.exe path=...exe` without error. I extracted the exe's UTF-16 version strings: ProductName "I Wanna Be A Master", version `0.0.1`/`0.0.1.0`, `LegalCopyright` "Copyright (c) 2026 I Wanna Be A Master", plus an `iwbam` string (the `author` value, presumably the company name field). No wine, rcedit, winCodeSign or NSIS download was needed for the `dir` target (`~/Library/Caches/electron-builder` only holds the icon bundle). The Windows output **cannot be executed here**: smoke-test it on Windows CI or a VM. [not verified at runtime]

**Icons:** without `build/icon.png`, "default Electron icon is used". A single **1024x1024 PNG at `build/icon.png`** was enough: the mac build produced `Contents/Resources/icon.icns` (144,898 B) and the "default Electron icon is used" notice disappeared for both mac and win (I did not decode the icon resources inside the Windows exe). The first icon build downloads `icons-bundle.tar.gz` (cached under `~/Library/Caches/electron-builder/icons@1.1.0`), so it needs network once.

**npmRebuild:** the default (`true`) runs `@electron/rebuild` and finished in about 3 s without error here (nothing to compile). Keep `npmRebuild: false` anyway so a future dependency can never trigger an unexpected node-gyp build.

**macOS universal needs one extra rule.** Without it:

```
  ⨯ Detected file "Contents/Resources/app.asar.unpacked/node_modules/@koromix/koffi-darwin-arm64/darwin_arm64/koffi.node" that's the same in both x64 and arm64 builds and not covered by the x64ArchFiles rule: "undefined"
```

Fix: `mac.x64ArchFiles: '**/*.node'` (thin `.node` files identical in both arch builds are whitelisted; `libsteam_api.dylib` is already a fat binary and is skipped). With ffi-node the x64 build also needs `npm install --no-save --force @koromix/koffi-darwin-x64@3.3.2` first. Result: `Mach-O universal binary with 2 architectures: [x86_64] [arm64]`; the packaged self-test passed natively and under `arch -x86_64`.

**Cross-platform optional-dependency gotcha (ffi-node only).** koffi 3.x ships native binaries as per-platform optional packages (`@koromix/koffi-darwin-arm64`, `-win32-x64`, ...); npm installs only the host platform's. A Windows bundle cross-built from this Mac contained `@koromix/koffi-darwin-arm64/darwin_arm64/koffi.node` and no Windows koffi, which would break ffi-node on Windows. `npm install --os=win32 --cpu=x64 <pkg>` fails (`EBADPLATFORM ... wanted {"os":"win32","cpu":"x64"} (current: {"os":"darwin","cpu":"arm64"})`); what works is `npm install --no-save --force @koromix/koffi-win32-x64@3.3.2` followed by per-platform `files` negations (config below). `steamworks.js` has no such problem because every platform binary lives in one package.

**electron-builder `files` ordering gotcha.** Platform-level `files` (`mac.files`, `win.files`) are evaluated **before** the global `files` (visible in `dist/builder-debug.yml`); a later global positive pattern re-includes what a platform negation removed. My first attempt to prune `steamworks_sdk/redistributable_bin/win64` from the mac build via `mac.files` negation was undone by the global `steamworks_sdk/**` pattern. Put per-platform positive patterns in the platform blocks and do not list those paths globally. Negations of `node_modules/...` paths worked.

**macOS signing experiments** (arm64, each run from `cwd=/`; the ad hoc rows used `mac.identity: "-"`):

| Setup | Outcome |
|---|---|
| `identity: null` (unsigned output of electron-builder; Electron's own binaries stay ad-hoc/linker-signed) | **Runs** locally (not quarantined). `codesign --verify --deep --strict` reports `code has no resources but signature indicates they must be present`, i.e. the bundle seal is broken but execution is fine. |
| Ad hoc + `hardenedRuntime: true`, entitlements **without** `com.apple.security.cs.disable-library-validation` | **App does not launch** (no self-test output; the dyld error names `Electron Framework.framework/Electron Framework` and its code signature, consistent with library validation rejecting a differently-signed library). electron-builder warns: "ad-hoc signing with hardenedRuntime enabled requires the com.apple.security.cs.disable-library-validation entitlement". |
| Ad hoc + hardened runtime + `allow-jit`, `allow-unsigned-executable-memory`, **`disable-library-validation`** | `codesign --verify --deep --strict` OK; self-test passes with the native Steam modules loading. |

Real release builds need a Developer ID certificate, hardened runtime, notarization and the entitlements Valve lists (research-1 section 6); the third-party `.node` and `libsteam_api.dylib` must be re-signed with our identity. [Developer ID path not verified: no certificate]

### 2.8 Priority 8: Playwright `_electron`

- `@playwright/test@1.63.0`, `workers: 1`. `electron.launch({ args: ['.'] })` against the built app: 0.9-1.1 s per test, checked heading, a React state update, the preload `contextBridge` object and an `ipcMain.handle`/`ipcRenderer.invoke` round trip, and `app.evaluate(() => process.versions.electron)`.
- `electron.launch({ executablePath: '<App>.app/Contents/MacOS/<App>' })` against the **packaged** mac app: 1.8-2.1 s, `app.isPackaged === true`.
- **A real window appears on screen** (Electron has no headless mode); needs a logged-in GUI session on macOS/Windows runners and `xvfb-run` on Linux. Unpackaged launch needs a prior `electron-vite build`.
- A second check confirmed `electronEnableSteamOverlay()` called before `ready` only appends the two Chromium switches (`in-process-gpu`, `disable-direct-composition`) and the macOS app still renders. It is useful only on Windows (and the Mac overlay is reported broken), so guard it with `process.platform === 'win32'`.

---

## 3. Steam binding decision

**Primary: `steamworks.js@0.4.0`, consumed only through a `SteamAdapter` interface; fallback 1: alias to `@pipelab/steamworks.js@0.12.2`; fallback 2: `steamworks-ffi-node@0.11.3`.**

Reasons, all measured here unless marked:

1. **Zero setup and the smallest packaging surface.** One package carries the `.node` and the matching Valve library for win32-x64, darwin-arm64 and darwin-x64. No partner-portal SDK download, no koffi, no per-platform optional packages. One `asarUnpack` rule. The mac app built with it has a 360 KB `app.asar`.
2. **The Mac-to-Windows cross-build and the universal build both just work** with it (the ffi-node route needs a force-installed Windows koffi package and extra whitelists).
3. **Enough API for the product** (activate/isActivated/clear, INT stats + `store()`, cloud string files, rich presence, overlay dialogs), synchronous, with the callback pump built in.
4. **Graceful failure:** `init()` throws a catchable `Error`; no abort in any context tested (dev, packaged, Rosetta).
5. **Known field use and stable ABI** (Node-API; no rebuild per Electron version; research-1 confirms about 18.9k downloads per week).

Known weaknesses and mitigations:

| Weakness | Mitigation |
|---|---|
| Upstream unmaintained since 2024-08 (last `main` commit 2025-09) | The adapter isolates it. The Pipelab fork was verified as a drop-in: put `"steamworks.js": "npm:@pipelab/steamworks.js@0.12.2"` in `dependencies` and nothing else changes (typecheck, build, 4 tests, dev run, packaged mac, win bundle contents, universal under Rosetta all re-passed). It brings a newer SDK-era dylib and extra APIs, at the price of far less field evidence. |
| No float stats, no `IndicateAchievementProgress` | Use INT stats (minutes, days) and our own in-app progress/toast UI. If the Steam progress toast becomes a must-have, switch to ffi-node behind the same adapter. |
| No overlay on macOS with Electron (issue #50), fragile hacks on Windows | Achievements still unlock and appear on the Steam profile. Always render our own in-app unlock toast. Call `electronEnableSteamOverlay()` only on Windows, before `app.ready`. |
| Windows `.node` needs the VC++ 2015-2022 runtime | Tick "Visual C++ Redistributable" in the Steamworks redistributables settings (fix reported in issue #156) or ship the runtime DLLs. [from issues] |

Decision rule to switch bindings: only if (a) we need float stats or `IndicateAchievementProgress`, (b) a new Electron or macOS release breaks the N-API module, or (c) we want SDK 1.64+ features. All three would be isolated behind the adapter.

Adapter shape the spike supports (what the real code and the mock should share):

```ts
export interface SteamAdapter {
  init(): { ok: boolean; reason?: string }          // never throws; catches the steamworks.js Error
  shutdown(): void
  unlockAchievement(id: string): boolean
  isAchievementUnlocked(id: string): boolean
  setStatInt(name: string, value: number): boolean
  getStatInt(name: string): number | null
  storeStats(): boolean
  setRichPresence(key: string, value: string | null): void
  readCloudFile?(name: string): string | null        // optional
  writeCloudFile?(name: string, content: string): boolean
}
```

`MockSteamAdapter` (in memory or JSON file) is selected by an env var or automatically when `init()` fails. `RealSteamAdapter` loads the module lazily (`await import('steamworks.js')` inside try/catch) so a missing native file can never crash start-up. Do not call `restartAppIfNecessary()` in dev/test or from the mock path.

---

## 4. Config snippets that worked

All snippets below were executed. Paths are relative to the project root.

### 4.1 `package.json` (STABLE, steamworks.js only; `/tmp/iwbam-spike/variants/package.C-stable-steamworksjs-only.json`)

```json
{
  "name": "iwbam-spike",
  "version": "0.0.1",
  "private": true,
  "author": "iwbam",
  "homepage": "https://example.com",
  "main": "./out/main/index.js",
  "scripts": {
    "dev": "electron-vite dev",
    "build": "electron-vite build",
    "typecheck": "tsc -b",
    "test": "vitest run",
    "test:e2e": "npm run build && playwright test e2e/smoke.spec.ts",
    "selftest": "npm run build && IWBAM_SELFTEST=1 electron .",
    "pack:mac": "npm run build && electron-builder --mac dir --arm64 -c electron-builder.yml",
    "pack:win": "npm run build && electron-builder --win dir --x64 -c electron-builder.yml"
  },
  "dependencies": { "steamworks.js": "0.4.0" },
  "devDependencies": {
    "@playwright/test": "1.63.0",
    "@tailwindcss/vite": "4.3.3",
    "@testing-library/dom": "10.4.1",
    "@testing-library/jest-dom": "7.0.1",
    "@testing-library/react": "16.3.3",
    "@types/node": "24.19.1",
    "@types/react": "19.3.0",
    "@types/react-dom": "19.3.0",
    "@vitejs/plugin-react": "5.2.0",
    "electron": "44.5.1",
    "electron-builder": "26.15.3",
    "electron-vite": "5.0.0",
    "eslint": "10.12.0",
    "jsdom": "30.1.1",
    "react": "19.3.0",
    "react-dom": "19.3.0",
    "tailwindcss": "4.3.3",
    "typescript": "6.0.3",
    "typescript-eslint": "8.71.0",
    "vite": "7.3.6",
    "vitest": "5.0.3"
  },
  "allowScripts": { "fsevents": false, "esbuild": false, "electron-winstaller": false },
  "engines": { "node": ">=22.12.0" }
}
```

Notes: React, Tailwind and all renderer-only libraries stay in `devDependencies` (Vite bundles them; electron-builder then does not copy them). Only main-process runtime externals (the Steam binding) go in `dependencies`. With ffi-node add `"steamworks-ffi-node": "0.11.3"` (and `allowScripts` `false` for `koffi` and `steamworks-ffi-node`).

### 4.2 `electron.vite.config.mts`

```ts
import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const shared = resolve(import.meta.dirname, 'src/shared')

export default defineConfig({
  main: { resolve: { alias: { '@shared': shared } } },
  preload: { resolve: { alias: { '@shared': shared } } },
  renderer: {
    resolve: { alias: { '@shared': shared, '@renderer': resolve(import.meta.dirname, 'src/renderer/src') } },
    plugins: [react(), tailwindcss()],
    build: { minify: true } // electron-vite defaults to minify:false (565 kB -> 220 kB)
  }
})
```

Dependencies listed in `package.json` `dependencies` (and `node:` builtins) are externalized automatically for main/preload; no `externalizeDepsPlugin` was needed in electron-vite 5.0.0 or 6.0.0-beta.5. Output: `out/main/index.js`, `out/preload/index.js`, `out/renderer/index.html` + `assets/`.

### 4.3 TypeScript: solution-style `tsconfig.json` + three projects

```jsonc
// tsconfig.json
{ "files": [], "references": [ { "path": "./tsconfig.node.json" }, { "path": "./tsconfig.web.json" }, { "path": "./tsconfig.test.json" } ] }

// tsconfig.node.json  (main, preload, shared, electron.vite.config.mts)
{ "compilerOptions": { "composite": true, "target": "ES2023", "lib": ["ES2023"], "module": "ESNext", "moduleResolution": "bundler",
    "types": ["node"], "strict": true, "noEmit": true, "skipLibCheck": true, "isolatedModules": true, "verbatimModuleSyntax": true,
    "paths": { "@shared/*": ["./src/shared/*"] } },
  "include": ["electron.vite.config.mts", "src/main/**/*", "src/preload/**/*", "src/shared/**/*"] }

// tsconfig.web.json  (renderer)
{ "compilerOptions": { "composite": true, "target": "ES2023", "lib": ["ES2023", "DOM", "DOM.Iterable"], "module": "ESNext", "moduleResolution": "bundler",
    "jsx": "react-jsx", "types": ["vite/client"], "strict": true, "noEmit": true, "skipLibCheck": true, "isolatedModules": true, "verbatimModuleSyntax": true,
    "paths": { "@shared/*": ["./src/shared/*"], "@renderer/*": ["./src/renderer/src/*"] } },
  "include": ["src/renderer/src/**/*", "src/shared/**/*"], "exclude": ["src/**/*.test.ts", "src/**/*.test.tsx"] }

// tsconfig.test.json  (vitest files, setup, vitest.config.mts)
{ "compilerOptions": { /* same as web but "types": ["node"] */ },
  "include": ["tests/**/*", "src/**/*.test.ts", "src/**/*.test.tsx", "src/shared/**/*", "src/renderer/src/**/*", "vitest.config.mts"] }
```

`npm run typecheck` is `tsc -b`. Git-ignore `*.tsbuildinfo`. Identical files pass on TS 6.0.3 and TS 7.0.2.

### 4.4 `eslint.config.mjs` (typed linting; works with TS 6 or the TS6 API alias)

```js
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['out/**', 'dist/**', 'node_modules/**', 'steamworks_sdk/**', '*.tsbuildinfo'] },
  ...tseslint.configs.recommendedTypeChecked,
  { languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } } }
)
```

### 4.5 `vitest.config.mts` and the renderer setup file

```ts
import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

const alias = {
  '@shared': resolve(import.meta.dirname, 'src/shared'),
  '@renderer': resolve(import.meta.dirname, 'src/renderer/src')
}

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      { extends: true, test: { name: 'node', environment: 'node',
          include: ['tests/**/*.test.ts', 'src/main/**/*.test.ts', 'src/shared/**/*.test.ts'] } },
      { extends: true, test: { name: 'renderer', environment: 'jsdom',
          include: ['src/renderer/**/*.test.{ts,tsx}'], setupFiles: ['./tests/setup-renderer.ts'] } }
    ]
  }
})
```

```ts
// tests/setup-renderer.ts
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import '@testing-library/jest-dom/vitest'
afterEach(() => cleanup()) // required because vitest globals are off
```

### 4.6 `electron-builder.yml` (steamworks.js only; verified end to end for mac arm64 and win x64)

```yaml
appId: com.iwannabeamaster.app
productName: I Wanna Be A Master
copyright: Copyright (c) 2026 I Wanna Be A Master
directories:
  output: dist
  buildResources: build          # put icon.png (1024x1024) here; add icon.icns/icon.ico later if desired
files:
  - out/**/*
  - package.json
  - '!**/*.map'
asar: true
# The .node addon and the Valve redistributable must be on the real filesystem, side by side (dist/<os>/).
asarUnpack:
  - node_modules/steamworks.js/dist/**
npmRebuild: false                # prebuilt N-API only; never compile at package time
mac:
  identity: null                 # unsigned/ad-hoc experiments; real builds: Developer ID + notarization
  category: public.app-category.productivity
  x64ArchFiles: '**/*.node'      # only needed for --universal
  files:                         # NOTE: platform `files` are evaluated BEFORE the global `files`
    - '!node_modules/steamworks.js/dist/win64/**'
    - '!node_modules/steamworks.js/dist/linux64/**'
win:
  files:
    - '!node_modules/steamworks.js/dist/osx/**'
    - '!node_modules/steamworks.js/dist/linux64/**'
```

**Additional lines needed only if steamworks-ffi-node is used** (this superset was also verified, including universal):

```yaml
files:
  - '!node_modules/node-gyp/**'                 # optionalDependencies of ffi-node, ~5 MB of build tooling
  - '!node_modules/node-addon-api/**'
asarUnpack:
  - node_modules/steamworks-ffi-node/prebuilds/**
  - node_modules/koffi/**
  - node_modules/@koromix/**
  - steamworks_sdk/redistributable_bin/**       # the SDK files you must supply yourself
mac:
  files:
    - steamworks_sdk/redistributable_bin/osx/**/*
    - '!node_modules/steamworks-ffi-node/prebuilds/win32-x64/**'
    - '!node_modules/steamworks-ffi-node/prebuilds/linux-x64/**'
    - '!node_modules/@koromix/koffi-win32-*/**'
win:
  files:
    - steamworks_sdk/redistributable_bin/win64/**/*
    - '!node_modules/steamworks-ffi-node/prebuilds/darwin-*/**'
    - '!node_modules/steamworks-ffi-node/prebuilds/linux-x64/**'
    - '!node_modules/@koromix/koffi-darwin-*/**'
# before cross-packaging: npm install --no-save --force @koromix/koffi-win32-x64@3.3.2 @koromix/koffi-darwin-x64@3.3.2
```

### 4.7 macOS entitlements that made the hardened-runtime ad hoc build launch (`build/entitlements.mac.plist`)

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>com.apple.security.cs.allow-jit</key><true/>
  <key>com.apple.security.cs.allow-unsigned-executable-memory</key><true/>
  <key>com.apple.security.cs.disable-library-validation</key><true/>
</dict></plist>
```

Used as `mac: { identity: '-', hardenedRuntime: true, gatekeeperAssess: false, entitlements: build/entitlements.mac.plist, entitlementsInherit: build/entitlements.mac.plist }`. Valve's own required entitlement list for the Steam release is in research-1.

### 4.8 Headless self-test pattern (works in dev and packaged builds; no window, no Steam needed)

```ts
// src/main/index.ts (excerpt)
const SELFTEST = process.env.IWBAM_SELFTEST === '1'
app.whenReady().then(async () => {
  if (SELFTEST) { app.exit(await runSelfTest()); return }   // lint will want: void app.whenReady().then(...)
  /* normal start: ipcMain.handle(...), createWindow() */
})
// src/main/selftest.ts: process.stdout.write('SELFTEST ' + JSON.stringify({ name, ...data }) + '\n') per check:
//   versions, node:sqlite round trip, steamworks.js load + init(480) in try/catch, static-imports probe
```

Run: `cd / && IWBAM_SELFTEST=1 "dist/mac-arm64/I Wanna Be A Master.app/Contents/MacOS/I Wanna Be A Master" | grep SELFTEST`. Expected today (Steam not running): `steamworks.js:load ok:true`, `steamworks.js:init ok:false graceful:true`, `done hasAsarUnpacked:true`. Exit code 0 through `app.exit(0)`. Keep this gate env-var-only and read-only (no writes to real user data).

### 4.9 Playwright

```ts
// playwright.config.ts
import { defineConfig } from '@playwright/test'
export default defineConfig({ testDir: './e2e', timeout: 60_000, reporter: 'list', workers: 1 })

// e2e/smoke.spec.ts
import { test, expect, _electron as electron } from '@playwright/test'
test('app renders and IPC works', async () => {
  const app = await electron.launch({ args: ['.'] })        // or { executablePath: '<packaged binary>' }
  const win = await app.firstWindow()
  await win.waitForLoadState('domcontentloaded')
  await expect(win.locator('h1')).toHaveText('I Wanna Be A Master')
  expect(await win.evaluate(() => (window as any).iwbam.ping())).toBe('pong')   // preload + ipcMain round trip
  await app.close()
})
```

---

## 5. Gotchas implementers must know

**Tooling and versions**
- **G1.** electron-vite 5.0.0 does not support vite 8 (`ERESOLVE`). Pin vite 7.3.6 with it, or use electron-vite 6 beta with vite 8. `@vitejs/plugin-react` must match the vite major (5.2.0 for vite 7, 6.1.1 only for vite 8).
- **G2.** TypeScript 7 has no JS API: `typescript-eslint` is confirmed to abort; ts-node, ts-jest, ts-morph, vue-tsc style tools are expected to break for the same reason (inferred from the missing API, not run). Keep `typescript@6.0.3`, or the verified dual install (exact alias `npm:@typescript/typescript6@6.0.2`).
- **G3.** TS 6/7 defaults: `types` is `[]` (add `"node"` / `"vite/client"` explicitly), `noUncheckedSideEffectImports` is on (CSS side-effect imports need `vite/client` types, error TS2882), no `baseUrl`.
- **G4.** electron-vite does not minify any target by default. Set `renderer.build.minify: true` (and consider it for main/preload).
- **G5.** Name configs `*.mts` and use `import.meta.dirname` to avoid vite 8's native-config-loader warning; list the `.mts` files in tsconfig `include`.
- **G6.** npm 11.19 `allowScripts` is advisory today; encode the policy in `package.json` now (all current scripts can be `false`) and consider `strict-allow-scripts` in CI so a future npm that blocks scripts does not change behavior.
- **G7.** Electron 44 downloads its binary lazily; `npm install --ignore-scripts` is a non-event for it. Pre-warm with `node node_modules/electron/install.js` or by running `electron --version` in jobs that need the binary.
- **G8.** Dev/CI Node: Electron's runtime is Node 24.21.0. Use `@types/node@24` and Node 24 in CI. The host here is Node 26.7.0, and `timeout` is not installed on macOS (use `perl -e 'alarm shift; exec { $ARGV[0] } @ARGV'`; the indirect-object `exec` form is required or paths containing spaces such as `I Wanna Be A Master.app/...` are split and silently fail).
- **G9.** Lint will flag `app.whenReady().then(...)` (`no-floating-promises`); write `void app.whenReady().then(...)`.

**Testing**
- **G10.** With vitest `globals: false` you must call RTL `cleanup()` yourself; use `test.projects` for node vs jsdom environments.
- **G11.** Run packaged self-tests from `cwd=/` (not the project directory), otherwise cwd-relative lookups (ffi-node's `steamworks_sdk`) give false passes.
- **G12.** Playwright cannot run Electron headless; plan a display on CI (macOS/Windows runners have one; Linux needs xvfb).

**Steam bindings**
- **G13.** Import interop differs per bundler: `import SteamworksSDK from 'steamworks-ffi-node'` **failed** under rollup (vite 7: `TypeError: SteamworksSDK.getInstance is not a function`, the default import is the whole `module.exports`) but worked under rolldown (vite 8). Use the named import `import { SteamworksSDK } from 'steamworks-ffi-node'` (works on both). Dynamic `import()` of that package returns `{ default: module.exports }`, so the class can sit at `mod.default.default`. `import { init } from 'steamworks.js'` is fine everywhere.
- **G14.** steamworks.js needs the `.node` and the Valve library side by side, outside the asar (`asarUnpack: node_modules/steamworks.js/dist/**`). Never replace the bundled Valve library with a newer SDK's (accessor-version mismatch).
- **G15.** Never `import` the Steam package at the top of a module that must always load; use a lazy import in the adapter so a missing or unloadable native file degrades to the mock instead of crashing start-up.
- **G16.** koffi (ffi-node) ships per-platform optional packages: cross-packaging Windows from a Mac needs the force-installed Windows package, and a universal mac build needs `@koromix/koffi-darwin-x64` plus `x64ArchFiles`. Prefer native CI runners per OS if ffi-node is ever adopted.
- **G17.** The Windows `.node` imports `VCRUNTIME140.dll`: enable the VC++ redistributable in the Steamworks redistributables panel, or fresh Windows machines may show "specific module could not be found" [from issues].
- **G18.** `restartAppIfNecessary(appId)` relaunches the game through Steam (and therefore starts the Steam client) when the app was not started by Steam [per Valve docs and research-1; deliberately not executed in this spike]. Keep it out of dev/test; gate it behind a production-only flag. `init(480)` (Spacewar) is only for local experiments.
- **G19.** Steam overlay with Electron: not working on macOS, hack-based on Windows [from issues and research-1; the overlay itself cannot be exercised without a running Steam client]. Do not depend on Steam's achievement toast; render our own. Guard `electronEnableSteamOverlay()` to Windows and call it before `app.ready` (verified harmless on macOS).
- **G20.** steamworks.js needs no manual callback pump (it runs `runCallbacks` at 30 Hz after `init`); ffi-node does.

**Packaging**
- **G21.** Platform-level `files` globs are evaluated before the global ones; keep per-platform SDK folders in the platform blocks (section 2.7).
- **G22.** `--universal` fails with the `x64ArchFiles` error until `mac.x64ArchFiles: '**/*.node'` is set; the universal `.app` is 519 MB versus about 300 MB, so decide early between one universal depot and separate arm64/x64 builds.
- **G23.** Windows cross-build works from macOS without wine for the `dir` target, but the result was not executed; budget a Windows runner for packaged smoke tests and for the VC++ runtime check. Code signing (Windows Authenticode) was not exercised.
- **G24.** macOS: hardened-runtime ad hoc builds need `disable-library-validation` or the app dies at launch; unsigned (`identity: null`) bundles run locally but have a broken seal. For Steam, build the `.app` on a Mac and upload the folder with `steamcmd` from a Mac; zip/web uploads and Windows hosts flatten the framework symlinks (`Electron Framework.framework/Versions/Current`) and produce the `Library not loaded: @rpath/Electron Framework.framework...` crash reported in steamworks.js issues #120/#194. [from issues; not reproduced here]
- **G25.** Icons: provide `build/icon.png` (1024x1024). Both `.icns` and the Windows `.ico` frames are generated automatically; the first run needs network for `icons-bundle.tar.gz`.
- **G26.** `win-unpacked/locales` is 49.6 MB; consider an `afterPack` locale prune. Compressed sizes to expect on Steam: about 125 MiB (mac arm64) and 153 MiB (win x64) using plain gzip as a proxy; Steam's delta patching should do better after the first upload.

---

## 6. Not verified / open risks for the plan

1. **Real Steam behavior:** `init` success path, `achievement.activate`, `stats.setInt/store`, cloud calls, rich presence, callbacks. Needs a running Steam client and a real (or Spacewar 480 for init only) App ID. Research-1 notes that SDK 1.61+ removed `RequestCurrentStats` and that steamworks.js (SDK <= 1.60 era) still calls it inside `init`; whether the Pipelab fork's 1.62-era library changes that was not tested.
2. **Windows runtime:** nothing Windows was executed (no Windows host/wine). Packaged win bundle contents were inspected only. The VC++ runtime and DLL search behavior are from reading the PE imports and issue threads.
3. **macOS release signing:** Developer ID signing, notarization, and the exact Valve-listed entitlements were not run (no certificate). Only ad hoc and unsigned paths were tested.
4. **SteamPipe/steamcmd upload** and Steam's incremental-update behavior with the macOS symlinks (issue #120 workaround "uninstall and reinstall") were not exercised.
5. **steamworks-ffi-node with a genuine SDK 1.64 library:** I borrowed the steamworks.js dylib (SDK ~1.60 era) to test loading; because `SteamAPI_InitSafe` failed (no Steam), the dynamic accessor probing (`findNewestVersionedSymbol`) was not exercised.
6. **Electron fuses / extra hardening, auto-update disabling, single-instance lock, CSP in packaged production** beyond the basic CSP, and Linux/SteamOS: not covered.
7. **ESLint with React/hooks plugins and import rules:** only the typescript-eslint typed preset was tested.
8. **`@xyflow/react`, `d3-hierarchy`, `i18next`, `zustand`, `zod`, `motion`, `recharts`, `date-fns`:** not part of this spike (no jsdom ResizeObserver mocking etc. was tried).
9. **Dev-mode HMR** was only observed for start-up (9 s), not through an edit/reload cycle.

---

## Appendix A. Reproduce the core flow (STABLE, steamworks.js only)

```bash
cd /tmp/iwbam-spike/app-min          # sources + lockfile kept; node_modules were deleted
npm ci                                # ~1.5-10 s with warm npm cache
npm run typecheck                     # tsc -b (TS 6.0.3)
npm test                              # vitest run (node + jsdom projects)
npm run build                         # electron-vite build
npm run selftest                      # headless Electron self-test, prints SELFTEST lines
npm run test:e2e                      # Playwright _electron smoke (opens a window briefly)
npm run pack:mac && npm run pack:win  # dist/mac-arm64/*.app and dist/win-unpacked/
( cd / && IWBAM_SELFTEST=1 "/tmp/iwbam-spike/app-min/dist/mac-arm64/I Wanna Be A Master.app/Contents/MacOS/I Wanna Be A Master" )
```

## Appendix B. Measured timings and sizes (warm caches, Apple Silicon)

| Step | Time |
|---|---|
| `npm ci` / `npm install` | 1.5 s / 2-15 s |
| `electron-vite build` | 1.1-2.0 s |
| `tsc -b` (TS 7.0.2 / TS 6.0.3) | 0.35-0.6 s / 0.8-0.9 s |
| `vitest run` | 0.36-1.0 s |
| Headless Electron self-test | 0.2-0.9 s |
| Playwright smoke (built / packaged) | 0.9-1.1 s / 1.8-2.1 s |
| electron-builder mac dir / win dir / universal | 2-3 s / 4-6 s / 11 s |

| Artifact | Size |
|---|---|
| `node_modules` (with electron 307 MB + electron-builder) | 585-588 MB |
| Electron download cache (3 zips) / electron-builder cache | 403 MB / 14 MB |
| mac arm64 `.app` (steamworks.js only / both bindings) | 292 MB / 299-300 MB |
| win x64 folder (steamworks.js only / both bindings) | 370 MB / 376 MB |
| mac universal `.app` (both bindings) | 519 MB |
| Renderer JS minified / unminified | 219.5-222.4 kB / 565.99 kB |

## Appendix C. Files kept in `/tmp/iwbam-spike/` (no `node_modules`, no build output)

- `app-min/` recommended skeleton (steamworks.js only, STABLE) with lockfile; `app/` test bed with both bindings, ESLint config, Playwright specs.
- `variants/`: `package.C-stable.json`, `package.B-edge.json` (EDGE), their lockfiles, the steamworks.js-only variant and its `electron-builder.steamworksjs-only.yml`, and the TS-side-by-side ESLint check (`eslint-check.package.json`, `eslint.config.mjs`).
- `sqlite-main/main.js` (the `node:sqlite` probe), `tmo` (macOS timeout helper), `shot.png` (screenshot of the running Electron window).
