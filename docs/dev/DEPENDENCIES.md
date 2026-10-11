# Dependencies

Exact pins from PLAN 3.1 (no ranges; `.npmrc` sets `save-exact`). `allowScripts` is false for `electron-winstaller`,
`esbuild` and `fsevents`. Electron downloads its binary lazily: run `node node_modules/electron/install.js` once.

| Group                                 | Packages                                                                                                                                                                                                                                                                                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime (only runtime dependency)     | steamworks.js 0.4.0 (fallback alias `npm:@pipelab/steamworks.js@0.12.2`; escape hatch `steamworks-ffi-node` 0.11.3, not installed)                                                                                                                                                                                                                  |
| Runtime and build                     | electron 44.5.1, electron-vite 5.0.0, vite 7.3.6, @vitejs/plugin-react 5.2.0, electron-builder 26.15.3, typescript 6.0.3, @types/node 24.19.1                                                                                                                                                                                                       |
| UI (devDependencies, bundled by Vite) | react, react-dom 19.3.0 (+ @types 19.3.0), tailwindcss and @tailwindcss/vite 4.3.3, zustand 5.0.15, zod 4.6.5, i18next 26.4.2, react-i18next 17.0.15, d3-hierarchy 3.1.2 (+ @types 3.1.7), lucide-react 1.52.0, @fontsource-variable/inter, jetbrains-mono, noto-sans-sc 5.3.0                                                                      |
| Test and quality                      | vitest and @vitest/coverage-v8 5.0.3, jsdom 30.1.1, @testing-library/react 16.3.3, dom 10.4.1, jest-dom 7.0.1, user-event 14.6.7, fast-check 4.10.2, axe-core 4.13.0, @playwright/test 1.63.0, eslint 10.12.0, @eslint/js 10.0.1, globals 17.13.0, typescript-eslint 8.71.0, eslint-plugin-react-hooks 7.1.1, prettier 3.9.9, @resvg/resvg-js 2.6.2 |

**Vendored, not in `package.json`:** the pixel skin's fonts (Jersey 10, 15, 20 and 25 and Fusion Pixel Font 12 px, SIL OFL 1.1, subsets under `src/renderer/src/skins/pixel/assets/fonts`) and its icon glyphs (game-icons.net, CC BY 3.0, authors in `assets/game-icons/AUTHORS.json`, rasterised by `scripts/gen-pixel-icons.mjs`). Their licence texts ship through `extraResources` (docs/dev/PACKAGING.md); the credit line is `about.artCredit` and must name every author of `AUTHORS.json` (test ABT-03b, asserted again by `npm run pack:verify`).

## Rules

- Do not add `type: "module"` to `package.json`: electron-vite would emit `preload/index.mjs`, which a sandboxed preload cannot load.
- Avoid TypeScript 7 (no compiler API), vite 8 with electron-vite 5, `--legacy-peer-deps`, react-router, recharts, date-fns,
  @xyflow/react, SQLite and electron-updater.
- React and all renderer libraries stay in `devDependencies`; only main-process externals (the Steam binding) are `dependencies`.
- `engines.node >= 22.12`; CI uses Node 24 (Electron 44 runs Node 24.21.0, so keep `@types/node` at 24).
