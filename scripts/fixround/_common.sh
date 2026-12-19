#!/usr/bin/env bash
# Shared helpers for scripts/fixround/*.sh (sourced, not run).
#   resolve_project <comp-id> [project-dir]  -> absolute project dir (echo)
#   bundle_project  <project-dir> <out-dir>  -> bundles once into <out-dir> (fresh each call)
#   comp_info       <bundle-dir> <comp-id>   -> "fps width height frames" ("still" frames = 1)
# Run Remotion from inside the project dir so remotion.config.ts (ANGLE, local Chromium) applies.
FR_ROOT=$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)   # /home/user/Toma
FR_SCRIPTS=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)

die() { echo "ERROR: $*" >&2; exit 1; }

abspath() { python3 -c 'import os,sys; print(os.path.abspath(sys.argv[1]))' "$1"; }

resolve_project() {
  local comp=$1 proj=${2:-}
  if [[ -n $proj ]]; then
    [[ -d $proj ]] || proj="$FR_ROOT/$proj"
  else
    case "${comp,,}" in
      *coin*)  proj="$FR_ROOT/coin-growth-arrows" ;;
      *cyber*) proj="$FR_ROOT/cyber-alert-windows" ;;
      *) die "cannot infer project from '$comp'; pass --project <dir>" ;;
    esac
  fi
  [[ -f $proj/package.json ]] || die "not a Remotion project: $proj"
  (cd "$proj" && pwd)
}

bundle_project() {
  local proj=$1 out=$2
  rm -rf "$out"
  (cd "$proj" && npx remotion bundle --out-dir="$out" --log=error >/dev/null) || die "bundle failed for $proj"
}

comp_info() {
  local bundle=$1 comp=$2 proj=${3:-$PWD}
  local line
  line=$(cd "$proj" && npx remotion compositions "$bundle" 2>/dev/null | awk -v id="$comp" '$1==id')
  [[ -n $line ]] || die "composition '$comp' not found in bundle (does it exist yet?)"
  # Video:  ID  FPS  WxH  FRAMES (x sec)     Still:  ID  WxH  Still
  python3 - "$line" <<'PY'
import re, sys
f = sys.argv[1].split()
if f[-1] == "Still":
    w, h = f[1].split("x"); print("0", w, h, "1")
else:
    w, h = f[2].split("x"); print(f[1], w, h, f[3])
PY
}
