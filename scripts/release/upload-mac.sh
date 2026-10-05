#!/usr/bin/env bash
# Upload the Windows and the universal macOS depot to a Steam branch with steamcmd, FROM A MAC (PLAN 11.4):
# zip, web or Windows-host uploads flatten the framework symlinks and the app dies with
# "Library not loaded: Electron Framework". Run `node scripts/release/build-mac-release.mjs` and `npm run dist:win` first
# (dist/ must hold mac-universal and win-unpacked; docs/dev/PACKAGING.md).
#
#   STEAM_USER=<builder account> scripts/release/upload-mac.sh [branch]   # branch defaults to beta
#
# steamcmd on macOS is x86_64-only (needs Rosetta). Steam Guard prompts appear in the terminal.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
branch="${1:-${STEAM_BRANCH:-beta}}"
: "${STEAM_USER:?set STEAM_USER to the Steamworks builder account}"
steamcmd="${STEAMCMD:-$(command -v steamcmd || true)}"
[ -x "$steamcmd" ] || { echo "steamcmd not found: install it (brew install steamcmd) or set STEAMCMD" >&2; exit 1; }

app="$root/dist/mac-universal/I Wanna Be A Master.app"
[ -d "$app" ] || { echo "missing $app (node scripts/release/build-mac-release.mjs builds the universal app)" >&2; exit 1; }
[ -d "$root/dist/win-unpacked" ] || { echo "missing dist/win-unpacked (npm run dist:win)" >&2; exit 1; }
# A symlink check proves the build was never zipped or copied through a flattening tool.
[ -L "$app/Contents/Frameworks/Electron Framework.framework/Versions/Current" ] \
  || { echo "framework symlinks are gone: rebuild, never zip or copy with a tool that flattens links" >&2; exit 1; }

vdf="$(node "$root/scripts/release/render-vdf.mjs" --branch "$branch")"
mkdir -p "$root/dist-steam/steamcmd-logs"
echo "uploading to branch '$branch' with $vdf"
"$steamcmd" +login "$STEAM_USER" +run_app_build "$vdf" +quit
echo "done: install the build from the '$branch' branch on a clean Mac and a Windows PC (docs/release/CHECKLIST.md)"
