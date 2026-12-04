#!/usr/bin/env bash
# Render the LookDev composition's moments at 1080p and compare each with the
# reference frame at the same time. Usage: scripts/lookdev.sh <ref.mp4> <outdir> [composition] [moments...]
set -euo pipefail
REF="$1"; OUT="$2"; COMP="${3:-LookDev-motor-assembly}"
shift 3 || true
MOMENTS=("${@:-0 180 357}")
mkdir -p "$OUT"
i=0
for m in ${MOMENTS[@]}; do
  npx remotion still "$COMP" "$OUT/mine-$m.png" --frame=$i --scale=0.5 --gl=angle --log=error >/dev/null
  ffmpeg -v error -y -i "$REF" -vf "select=eq(n\,$m)" -frames:v 1 "$OUT/ref-$m.png"
  python3 scripts/measure-look.py --compare "$OUT/ref-$m.png" "$OUT/mine-$m.png" -o "$OUT/compare-$m.png" > "$OUT/look-$m.json"
  i=$((i+1))
done
python3 - "$OUT" ${MOMENTS[@]} <<'PY'
import json,sys
out=sys.argv[1]; ms=sys.argv[2:]
d={m:json.load(open(f"{out}/look-{m}.json")) for m in ms}
keys=[k for k in d[ms[0]] if 'delta_pct' in d[ms[0]][k] or 'delta_deg' in d[ms[0]][k]]
print(f"{'measure':18}"+"".join(f"{'ref':>8}{'mine':>8}{'Δ':>8} " for m in ms))
for k in keys:
    row=f"{k:18}"
    for m in ms:
        e=d[m][k]; dd=e.get('delta_pct',e.get('delta_deg'))
        row+=f"{e['ref']:>8}{e['mine']:>8}{dd:>7}{'' if e['ok'] else '*'} "
    print(row)
PY
