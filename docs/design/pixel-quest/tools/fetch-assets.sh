#!/bin/sh
# Restore every external asset the Pixel Quest HD design tests and the build need. Nothing here is committed to the app.
# usage: sh docs/design/pixel-quest/tools/fetch-assets.sh [target-dir]      (default /tmp/iwbam-assets)
# Fonts come from the google/fonts repository (OFL) and from TakWolf's Fusion Pixel Font release (OFL, bundles Ark Pixel,
# Cubic 11, Galmuri and Boutique Bitmap 9x9 notices in LICENSES/). Icons are the game-icons.net archive (CC BY 3.0).
set -eu
T="${1:-/tmp/iwbam-assets}"
F="$T/fonts"
BASE=https://raw.githubusercontent.com/google/fonts/main/ofl
mkdir -p "$F" "$T/dl"
get() { # family file out
  mkdir -p "$F/$1"
  curl -sSfL -o "$F/$1/$3" "$BASE/$1/$2"
}
get jersey10 Jersey10-Regular.ttf Jersey10-Regular.ttf;   get jersey10 OFL.txt OFL.txt
get jersey15 Jersey15-Regular.ttf Jersey15-Regular.ttf;   get jersey15 OFL.txt OFL.txt
get jersey20 Jersey20-Regular.ttf Jersey20-Regular.ttf;   get jersey20 OFL.txt OFL.txt
get jersey25 Jersey25-Regular.ttf Jersey25-Regular.ttf;   get jersey25 OFL.txt OFL.txt
# candidates that were tested and rejected (kept so the font-tests pages render): see font-tests/*.html
get pixelifysans 'PixelifySans%5Bwght%5D.ttf' PixelifySans-VF.ttf; get pixelifysans OFL.txt OFL.txt
get silkscreen Silkscreen-Regular.ttf Silkscreen-Regular.ttf;      get silkscreen Silkscreen-Bold.ttf Silkscreen-Bold.ttf
get tiny5 Tiny5-Regular.ttf Tiny5-Regular.ttf;   get micro5 Micro5-Regular.ttf Micro5-Regular.ttf
get vt323 VT323-Regular.ttf VT323-Regular.ttf;    get pressstart2p PressStart2P-Regular.ttf PressStart2P-Regular.ttf
get dotgothic16 DotGothic16-Regular.ttf DotGothic16-Regular.ttf
get handjet 'Handjet%5BELGR,ELSH,wght%5D.ttf' Handjet-VF.ttf
# Fusion Pixel Font 12 px and 10 px, Ark Pixel 12 px and 10 px (proportional, zh_hans files are the ones the tests load)
TAG=2026.09.25
for spec in "fusion-pixel-font:fusion-pixel-12:12" "fusion-pixel-font:fusion-pixel-10:10" "ark-pixel-font:ark-pixel-12:12" "ark-pixel-font:ark-pixel-10:10"; do
  repo=${spec%%:*}; rest=${spec#*:}; dir=${rest%%:*}; px=${rest##*:}
  name=${repo%-font}
  mkdir -p "$F/$dir"
  curl -sSfL -o "$T/dl/$dir.zip" "https://github.com/TakWolf/$repo/releases/download/$TAG/$name-font-${px}px-proportional-ttf.woff2-v$TAG.zip"
  unzip -q -o "$T/dl/$dir.zip" -d "$F/$dir"
done
# Departure Mono (tested, rejected)
mkdir -p "$F/departure-mono"
curl -sSfL -o "$T/dl/departure.zip" https://github.com/rektdeckard/departure-mono/releases/download/v1.500/DepartureMono-1.500.zip
unzip -q -o "$T/dl/departure.zip" -d "$F/departure-mono"
# game-icons.net, white on transparent (CC BY 3.0)
mkdir -p "$T/game-icons"
curl -sSfL -o "$T/dl/gi.zip" https://game-icons.net/archives/svg/zip/ffffff/transparent/game-icons.net.svg.zip
unzip -q -o "$T/dl/gi.zip" -d "$T/game-icons"
echo "assets restored under $T"
