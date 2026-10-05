# I Wanna Be A Master

A Steam game (Electron 44, React 19, TypeScript 6) that tracks practice time toward 10,000-hour masteries.
The plan lives in `docs/planning/PLAN.en.md`; this README only records the working conventions (PLAN 12.0).

## Setup

```
nvm use          # Node 24 (any Node >= 22.12 works locally)
npm ci
node node_modules/electron/install.js
```

## Commands (PLAN 11.1)

`dev`, `build` (writes `out/`), `build:check`, `typecheck` (`tsc -b`), `lint`, `format`, `test`,
`test:dir -- <paths>`, `test:coverage`, `test:perf`, `test:tz`, `test:e2e`, `selftest`,
`shot -- <route[?query]> <name>`, `check:scope -- <paths>`, `check:i18n`, `check:bundle`, `steam:smoke`,
`steam:export`, `pack:mac`, `pack:mac:universal`, `pack:win`, `pack:verify -- <mac-arm64|mac-universal|win>`, `dist:mac`, `dist:win`, `clean`, `verify`.

No script uses inline `VAR=value`. Anything that needs environment variables is a
`node scripts/<name>.mjs` launcher that sets `env` for the child process and removes
`ELECTRON_RUN_AS_NODE` and `VSCODE_*` (`scripts/lib/electron-env.mjs`), so every script also works in the Windows shell.
Set `IWBAM_TASK=<id>` to name private output directories: `.out/<id>-<pid>`, `.coverage/<id>`, `.shots/<id>`, `.pw/<id>`.
Isolated builds (`selftest`, `shot`, `build:check`, `test:e2e`) delete their directory afterwards.

## Packaging and release

`docs/dev/PACKAGING.md` (pack scripts, `pack-verify`, `check-bundle`, builder config), `docs/dev/CI.md` (workflows),
`docs/release/CHECKLIST.md` (the human's checklist), `STEAMWORKS.md` (partner setup and lifting the 100 achievement cap),
`SIGNING.md`, `WINDOWS.md`; `steam/README.md` and `scripts/release/` hold the SteamPipe templates and upload scripts.

## Conventions

1. **Waves and ownership.** The tasks of a wave run at once in one working tree and own disjoint paths. Edit only
   your own paths; if you need a change in a frozen or foreign file, say so in your final message.
2. **Gates in a parallel wave.** Judge only your own paths: `npm run check:scope -- <paths>` (foreign diagnostics are
   reported, never fixed) and `npm run test:dir -- <paths>` (tests plus the coverage gate of PLAN 10).
   Builds also compile siblings' unfinished work: on a foreign error wait 30 s and retry up to 5 times.
3. **Forbidden in parallel waves:** `build`, `pack:*`, `dist:*`, `format`, `clean`, `verify`, `typecheck`, `lint`,
   `test:coverage`, `eslint --fix` or `--cache`, repo-wide prettier (use `npx prettier --write <owned paths>`).
4. **Code.** TypeScript strict, no `any`, files under about 400 lines (ESLint max 450), tests colocated as
   `*.test.ts(x)` named by spec ID, timing assertions only in `*.perf.test.ts`, no network, injected clocks and ids,
   no dependence on the host time zone (tests run with `TZ=UTC` unless `TZ` is set).
   `src/core` and `src/shared` are pure: no `electron`, `node:*`, `react`, `Date.now()`, argument-less `new Date()`
   or `Math.random()`. Core and shared import neither main nor renderer; the renderer never imports main or `electron`.
5. **Aliases.** `scripts/lib/aliases.mjs` is the only source (`@shared`, `@core`, `@main`, `@renderer`); the tsconfig `paths` mirror it.
6. **Frozen files** after wave 1: `package.json`, the lockfile, `tsconfig*.json`, `eslint.config.mjs`,
   `electron.vite.config.mts`, `vitest.config.mts`, `playwright.config.ts`, `scripts/lib/aliases.mjs`.
7. **UI.** Strings only through i18n keys (en and zh-CN identical), the PLAN 10 test ids, helpers from `@renderer/data/testing`.
8. **Disk.** Delete `dist/`, `out/` and `.out/*` after use; keep `~/Library/Caches/electron`. macOS has no `timeout` command.
