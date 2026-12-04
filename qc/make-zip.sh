#!/usr/bin/env bash
# Package a project: source, compositions, package.json + lockfile, Remotion config,
# assets (public/), scripts and README. Leaves out node_modules, .git, out/, the
# reference clips (refs/), look-dev images derived from them (lookdev/) and agent tooling.
# usage: qc/make-zip.sh <project-dir> <out.zip>
set -e
PROJ=$(cd "$1" && pwd); OUT=$(realpath -m "$2")
rm -f "$OUT"
cd "$(dirname "$PROJ")"
N=$(basename "$PROJ")
zip -qr "$OUT" "$N" \
  -x "$N/node_modules/*" "$N/.git/*" "$N/out/*" "$N/refs/*" "$N/lookdev/*" \
     "$N/.agents/*" "$N/.claude/*" "$N/skills-lock.json" "$N/scripts/__pycache__/*"
unzip -l "$OUT"
