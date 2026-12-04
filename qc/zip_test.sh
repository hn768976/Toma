#!/usr/bin/env bash
# zip_test.sh <zip> <project-name> <frame> <workdir>
# Unzips a project ZIP into a fresh folder, runs `npm ci`, renders one 4K frame of
# every composition and checks the PNG is 3840x2160. Prints timings.
set -e
Z="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; N="$2"; F="$3"; W="$4"
rm -rf "$W"; mkdir -p "$W"; cd "$W"
unzip -q "$Z"
cd "$N"
echo "files: $(find . -type f | wc -l); node_modules present before install: $([ -d node_modules ] && echo yes || echo no)"
s=$(date +%s); npm ci --no-audit --no-fund --loglevel=error >/dev/null 2>&1; echo "npm ci: OK in $(( $(date +%s) - s )) s"
for C in $(npx remotion compositions --quiet 2>/dev/null | tail -1); do
  s=$(date +%s.%N)
  npx remotion still "$C" "out/$C-4k.png" --frame=$([ "${C%%-*}" = LookDev ] && echo 1 || echo "$F") --scale=1 --gl=angle >/dev/null 2>&1
  t=$(echo "$(date +%s.%N) - $s" | bc)
  echo "$C: $(python3 -c "from PIL import Image; print('x'.join(map(str, Image.open('out/$C-4k.png').size)))") in ${t%.*} s"
done
