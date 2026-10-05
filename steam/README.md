# steam/

- `app-ids.json`: `dev` (480, Spacewar, the only ID used by dev, tests and unreleased builds), `full` and `demo` (0 until Steamworks gives real IDs). `IWBAM_RELEASE=1` builds read `full`/`demo`; `check:bundle` and `render-vdf` refuse 0 and 480 there.
- `*.vdf.tmpl`: SteamPipe templates (`app_build`, `depot_build_win`, `depot_build_mac`). Placeholders `{{APP_ID}}`, `{{DEPOT_WIN}}`, `{{DEPOT_MAC}}`, `{{DESC}}`, `{{BRANCH}}`, `{{BUILD_OUTPUT}}`, `{{VDF_DIR}}`, `{{CONTENT_WIN}}`, `{{CONTENT_MAC}}` are filled by `node scripts/release/render-vdf.mjs`, which writes `dist-steam/vdf/` (git-ignored). Depot IDs default to App ID + 1 (Windows) and + 2 (macOS); override with `STEAM_DEPOT_WIN` and `STEAM_DEPOT_MAC`.
- `art/achievements/`: generated medal icons (`npm run assets`), 111 pairs `<API>.png` and `<API>_locked.png`.

Upload: `scripts/release/upload-mac.sh` from a Mac (docs/dev/PACKAGING.md). Never add `steam_appid.txt` to the repo or the package.
