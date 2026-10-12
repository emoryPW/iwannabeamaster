# CI

GitHub Actions, Node 24 (the Electron 44 runtime is Node 24). npm scripts contain no POSIX-only syntax (no inline `VAR=value`), so Windows jobs run the same commands. Validate a workflow locally with `ruby -ryaml -e "YAML.load_file(ARGV[0])" .github/workflows/ci.yml`.

## How CI is triggered

`ci.yml` runs on every pull request (opened, pushed to, reopened), on pushes to `main` and by hand (`workflow_dispatch`: `gh workflow run CI --ref <branch>`). A push to a feature branch alone triggers nothing. On PR #1 GitHub started no `pull_request` run at all (the trigger is present and Actions are enabled; see docs/release/HANDOFF.md, "CI on GitHub"), so the branch was checked with manual runs. A newer push to the same ref cancels the older run. Nothing in `ci.yml` needs secrets, the Steam App ID (`steam/app-ids.json` placeholders are fine because `IWBAM_RELEASE` is unset, so `check:bundle` runs in non-release mode) or any network beyond `npm ci` and the Electron download. Fonts are the committed woff2 subsets and the `@fontsource` npm packages; no job subsets or downloads fonts.

## `ci.yml` (push to main, pull requests, manual)

- **Checks (ubuntu):** `typecheck`, `lint`, `prettier --check` (same globs as `npm run format`), the Playwright Chromium headless shell (`npx playwright install --with-deps --only-shell chromium`, for the MaterialBadge bake that `gen-pixel-materials.mjs --check` re-runs), `test`, `test:tz`, `check:i18n`, `build`, `check:bundle`, `steam:export` (refuses more rows than `RULES.steamAchievementCap`).
- **Package (macOS):** pre-warm Electron, `build`, `selftest`, `pack:mac` + `pack:verify -- mac-arm64`, `pack:mac:universal`, a guarded Rosetta install (`softwareupdate --install-rosetta --agree-to-license`, only if `arch -x86_64` fails; the job then fails if x86_64 still cannot run), `pack:verify -- mac-universal` (Rosetta selftest), upload `mac-universal.tar`. Artifacts are tar files because zip drops symlinks.
- **Package (Windows):** `build`, `selftest`, `pack:win`, `pack:verify -- win` (runs the packaged selftest on a real Windows host), upload `dist/win-unpacked`.

The retaken review pack (`node scripts/review-pack.mjs`), `tests/a11y/run-axe.mjs`, `tests/a11y/run-target-sweep.mjs` and `scripts/measure-idle.mjs` also drive a real Electron window and are run locally for the closing ladder (docs/design/pixel-quest/IMPLEMENTATION.md section 7), not in CI.

### Selftest time budget

`scripts/selftest.mjs` fails if the headless Electron run exceeds a budget. Default 5000 ms; override with `IWBAM_SELFTEST_BUDGET_MS`. Both workflows set 20000 so cold runners do not fail on timing. The 30 s kill timeout is unchanged.

### What each job proves

- Checks (ubuntu): the code type-checks, lints and is Prettier-clean, unit/component tests pass (also under other time zones), i18n catalogues are complete, the bundle builds and contains no forbidden content, and the Steam achievement export is within the cap.
- Package (macOS): the app starts headless (selftest), builds as arm64 and universal, and the universal build also runs under Rosetta (x86_64).
- Package (Windows): the app starts headless and the unpacked win build passes `pack:verify` on a real Windows host.

### Playwright E2E is deliberately not in CI

Linux would need `xvfb-run` and a `--no-sandbox` switch (`e2e/support/launch.ts` passes none, and ubuntu runners restrict the Chromium sandbox), and the 65 tests were tuned on macOS (font metrics, layout sweeps), so a Linux job would likely be flaky. Run `npm run test:e2e` locally as a pre-release gate; a macOS E2E job is the better future option.

## `release.yml` (manual)

`workflow_dispatch`, input `notarize`. macOS builds a universal app: with `notarize` it runs `scripts/release/build-mac-release.mjs` with the secrets below, otherwise an unsigned release-mode build. Windows runs `dist:win`, the release-mode `check:bundle` and `pack:verify -- win`. Both upload artifacts for 14 days. Release-mode jobs fail until `steam/app-ids.json` holds the real App ID, by design. First releases are built and uploaded from the developer's Mac (docs/release/CHECKLIST.md); nothing here uploads to Steam.

Secrets for notarization: `MAC_CERT_P12_BASE64`, `MAC_CERT_PASSWORD`, `MAC_CSC_NAME`, `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`.

## Versioning

SemVer in `package.json`. Steam build description: `v<version>+<git sha>` (made by `render-vdf.mjs`).
