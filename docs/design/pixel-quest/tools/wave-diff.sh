#!/bin/sh
# Diff the current working tree (tracked and untracked files) against a snapshot tree from snapshot.sh.
# usage: sh docs/design/pixel-quest/tools/wave-diff.sh <tree> [--stat] [-- <paths>...]
set -e
cd "$(git rev-parse --show-toplevel)"
base="${1:?usage: wave-diff.sh <tree> [--stat] [-- <paths>...]}"
shift
idx="$(mktemp)"
cp .git/index "$idx"
GIT_INDEX_FILE="$idx" git add -A
GIT_INDEX_FILE="$idx" git diff --cached "$base" "$@"
rm -f "$idx"
