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

# Release check (both depots): only builds made with IWBAM_RELEASE=1 may go to Steam. A `pack:*` build (App ID 480,
# demo and sentinel strings, ad-hoc signature) must never be uploaded. Done two ways:
#  1. the mac app runs its own selftest; its versions line must say "release":true;
#  2. the app.asar of each depot is unpacked and `check-bundle --release` must pass (no sentinels, real App ID).
exe="$app/Contents/MacOS/I Wanna Be A Master"
selftest_out="$(cd / && IWBAM_SELFTEST=1 IWBAM_USER_DATA="$(mktemp -d)" "$exe" 2>/dev/null || true)"
printf '%s\n' "$selftest_out" | grep -E '^SELFTEST .*"versions"' | grep -Eq '"release" ?: ?true' \
  || { echo "refusing to upload: the mac app is not a release build (selftest has no \"release\":true); run build-mac-release.mjs" >&2; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for asar in "$app/Contents/Resources/app.asar" "$root/dist/win-unpacked/resources/app.asar"; do
  [ -f "$asar" ] || { echo "missing $asar" >&2; exit 1; }
  d="$tmp/$(echo "$asar" | cksum | cut -d' ' -f1)"
  node -e 'require(process.argv[1]).extractAll(process.argv[2], process.argv[3])' "$root/node_modules/@electron/asar" "$asar" "$d"
  node "$root/scripts/check-bundle.mjs" "$d/out" --release \
    || { echo "refusing to upload: $asar is not a release build" >&2; exit 1; }
done

vdf="$(node "$root/scripts/release/render-vdf.mjs" --branch "$branch")"
mkdir -p "$root/dist-steam/steamcmd-logs"
echo "uploading to branch '$branch' with $vdf"
"$steamcmd" +login "$STEAM_USER" +run_app_build "$vdf" +quit
echo "done: install the build from the '$branch' branch on a clean Mac and a Windows PC (docs/release/CHECKLIST.md)"
