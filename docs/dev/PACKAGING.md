# Packaging

PLAN 11. All targets are electron-builder `dir` targets driven by `scripts/pack.mjs`; output goes to `dist/` (git-ignored). Delete `dist/` and `out/` after each use: the universal app alone is about 520 MB.

| Script                                       | Result                                   | Notes                                                                                |
| -------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run pack:mac`                           | `dist/mac-arm64/`                        | arm64 app, ad-hoc signed                                                             |
| `npm run pack:mac:universal`                 | `dist/mac-universal/`                    | x86_64 + arm64; this is the Steam depot                                              |
| `npm run pack:win`                           | `dist/win-unpacked/`                     | x64, cross-built on a Mac without wine; never executed there                         |
| `npm run dist:mac`, `dist:win`               | same dirs, `IWBAM_RELEASE=1`             | real App ID, no sentinels; fails the bundle check while `steam/app-ids.json` holds 0 |
| `node scripts/release/build-mac-release.mjs` | signed, notarized, stapled universal app | docs/release/SIGNING.md                                                              |

Each pack script first runs `electron-vite build` into `out/`, so never run two at once.

## Verification

```
npm run pack:mac && npm run pack:verify -- mac-arm64 && rm -rf dist
npm run pack:mac:universal && npm run pack:verify -- mac-universal && rm -rf dist
npm run pack:win && npm run pack:verify -- win && rm -rf dist
npm run build && npm run check:bundle && rm -rf out
```

`scripts/pack-verify.mjs <mac-arm64|mac-universal|win>` asserts: the executable and `app.asar`; the Steam `.node` addon(s) and the Valve library (`libsteam_api.dylib`, `steam_api64.dll`) unpacked side by side under `app.asar.unpacked/node_modules/steamworks.js/dist/<osx|win64>` and no other platform's folder; `lipo -archs` of the executable, the addons and the library; `Resources/en.lproj` plus `zh_CN.lproj` only (macOS) or `locales/en-US.pak` plus `zh-CN.pak` only (Windows); no `steam_appid.txt` or `electron-updater`; the licence texts under `Resources/licenses/` (fonts of all five skins, `fonts/LICENSES/**` including Boutique Bitmap 9x9, `game-icons/LICENSE.txt`, `LICENSE-upstream.txt`, `AUTHORS.json`, `THIRD-PARTY-NOTICES.txt` naming every bundled library); the application icon (`Resources/icon.icns` and the `Info.plist` entry on macOS, an icon resource in the exe on Windows), that the CC BY credit names every author of `AUTHORS.json` (in the shipped `LICENSE.txt` and in the renderer bundle inside `app.asar`); the release fuses; and the packaged selftest started from cwd `/` (the universal app also under `arch -x86_64`, which needs Rosetta). On a non-Windows host the Windows selftest is skipped; run it on Windows (docs/release/WINDOWS.md).

`scripts/check-bundle.mjs [dir] [--release]` scans `out/` (or `dir`): no reset or clear achievement calls (tokens built from fragments), no `steam_appid.txt` or electron-updater, only `electron` and `steamworks.js` as non-builtin imports of main and preload, sentinel strings (`iwbam-sentinel:*`) present in a normal build and absent in a release build (`IWBAM_RELEASE=1` or `--release`), and in release mode an App ID that is neither 0 nor 480.

## Configuration (`electron-builder.yml`)

- `asarUnpack: node_modules/steamworks.js/dist/**` keeps the addon and the Valve library on the real filesystem. Never replace the bundled library with another SDK's.
- Platform `files` negations drop the other OS's Steam folders (platform patterns evaluate before the global list).
- `electronLanguages`: `[en, zh_CN]` on macOS (folder `zh_CN.lproj`), `[en-US, zh-CN]` on Windows (removing en-US blanks the window).
- `mac.x64ArchFiles: '**/*.node'` is required for `--universal`; `minimumSystemVersion: '13.0'`.
- Fuses: RunAsNode, NODE_OPTIONS and `--inspect` off; asar integrity and only-load-from-asar on. Flipping fuses breaks Electron's stock signature, and an unsealed arm64 app is killed at launch, so `mac.identity` is `'-'` (ad-hoc) by default; releases override it with the Developer ID. Playwright E2E runs the unpackaged app and is unaffected.
- `extraResources` copies the licence texts of every bundled font and icon set to `Resources/licenses/` (macOS) or `resources/licenses/` (Windows): the SIL OFL fonts and Fusion Pixel notices of the pixel skin, the vendored Noto Serif SC, LXGW WenKai and Noto Sans SC subsets of the other four skins, the fontsource `LICENSE` files (Inter, Noto Sans SC, JetBrains Mono, Shippori Mincho, Zen Old Mincho, Noto Serif, Cinzel, Alegreya, Alegreya Sans), the CC BY text and `AUTHORS.json` from `skins/pixel/assets/game-icons`, and `THIRD-PARTY-NOTICES.txt`; `pack-verify` asserts each file.
- `THIRD-PARTY-NOTICES.txt` (repository root) holds the MIT and ISC licence texts of the libraries Vite bundles (React, zustand, zod, i18next, d3-hierarchy, Lucide, Tailwind) and of `steamworks.js`, with their dependencies. It is generated by `node scripts/gen-third-party-notices.mjs` (`--check` exits 1 when stale; a test runs it) and must be regenerated when those dependencies change. Electron and Chromium licence files are added by electron-builder.
- The application icon is derived by electron-builder from `build/icon.png` (`icon.icns` in `Resources` on macOS, the icon resource of the `.exe` on Windows; `build/icon.ico` carries the small Windows sizes). `pack-verify` asserts both (the Windows check reads the exe's resource table, so it also works from a Mac).
- `npmRebuild: false`: only prebuilt N-API binaries.

## Release-mode limits (human steps)

Release builds (`dist:mac`, `dist:win`, `build-mac-release.mjs`, `render-vdf.mjs`, `upload-mac.sh`) refuse the App ID 0 and 480: `steam/app-ids.json` holds `full: 0` until the owner creates the Steamworks app (PK-6). Signing and notarization need the owner's Apple Developer ID (PK-7); Steam upload, real Windows hardware and the native zh review need the owner's accounts and machines (PK-8). The depot templates are rendered by `STEAM_APP_ID=<id> node scripts/release/render-vdf.mjs` into the git-ignored `dist-steam/vdf/`; the content roots are `dist/mac-universal` and `dist/win-unpacked`, the branch is never `default`. The ordered runbook with commands is `docs/release/HANDOFF.md`; the status table is `docs/release/CHECKLIST.md`.

## Gotchas

- `electron-builder` walks the whole project directory for node modules. In a parallel wave another task's `.out/<id>` build directory may vanish mid-walk and fail the pack with ENOENT; wait and retry.
- The first run downloads the Electron zip (cached in `~/Library/Caches/electron`; keep it).
- The packaged selftest prints Valve `[S_API]` lines on stderr when Steam is not running; that is expected.
