# CI

GitHub Actions, Node 24 (the Electron 44 runtime is Node 24). npm scripts contain no POSIX-only syntax (no inline `VAR=value`), so Windows jobs run the same commands. Validate a workflow locally with `ruby -ryaml -e "YAML.load_file(ARGV[0])" .github/workflows/ci.yml`.

## `ci.yml` (push to main, pull requests)

- **Checks (ubuntu):** `typecheck`, `lint`, `test`, `test:tz`, `check:i18n`, `build`, `check:bundle`, `steam:export` (refuses more rows than `RULES.steamAchievementCap`).
- **Package (macOS):** pre-warm Electron, `build`, `selftest`, `pack:mac` + `pack:verify -- mac-arm64`, `pack:mac:universal` + `pack:verify -- mac-universal` (Rosetta selftest), upload `mac-universal.tar`. Artifacts are tar files because zip drops symlinks.
- **Package (Windows):** `build`, `selftest`, `pack:win`, `pack:verify -- win` (runs the packaged selftest on a real Windows host), upload `dist/win-unpacked`.

The retaken review pack (`node scripts/review-pack.mjs`), `tests/a11y/run-axe.mjs`, `tests/a11y/run-target-sweep.mjs` and `scripts/measure-idle.mjs` also drive a real Electron window and are run locally for the closing ladder (docs/design/pixel-quest/IMPLEMENTATION.md section 7), not in CI.

Playwright E2E needs a display (xvfb on Linux) and is not in CI yet; run `npm run test:e2e` locally.

## `release.yml` (manual)

`workflow_dispatch`, input `notarize`. macOS builds a universal app: with `notarize` it runs `scripts/release/build-mac-release.mjs` with the secrets below, otherwise an unsigned release-mode build. Windows runs `dist:win`, the release-mode `check:bundle` and `pack:verify -- win`. Both upload artifacts for 14 days. Release-mode jobs fail until `steam/app-ids.json` holds the real App ID, by design. First releases are built and uploaded from the developer's Mac (docs/release/CHECKLIST.md); nothing here uploads to Steam.

Secrets for notarization: `MAC_CERT_P12_BASE64`, `MAC_CERT_PASSWORD`, `MAC_CSC_NAME`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.

## Versioning

SemVer in `package.json`. Steam build description: `v<version>+<git sha>` (made by `render-vdf.mjs`).
