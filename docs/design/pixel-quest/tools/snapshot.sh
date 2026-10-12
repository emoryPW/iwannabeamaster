#!/bin/sh
# Snapshot the working tree (tracked and untracked files, .gitignore respected) as a git tree object.
# No commit, no ref, the real index is untouched. Prints the tree hash and logs it.
# usage: sh docs/design/pixel-quest/tools/snapshot.sh <label>
set -e
cd "$(git rev-parse --show-toplevel)"
label="${1:?usage: snapshot.sh <label>}"
idx="$(mktemp)"
cp .git/index "$idx"
GIT_INDEX_FILE="$idx" git add -A
tree="$(GIT_INDEX_FILE="$idx" git write-tree)"
rm -f "$idx"
printf '%s\t%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$label" "$tree" >> docs/design/pixel-quest/waves.log
echo "$tree"
