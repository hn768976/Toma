#!/usr/bin/env python3
"""Zip a project for delivery: package.py <project dir> <out.zip>

Leaves out node_modules, .git, out/, render logs, raw look-dev frames, the
local agent-skill folders, look-dev images (they contain reference frames)
and any video files (the reference clips are never
inside the project, and no other video belongs in it).
"""
import os, sys, zipfile

EXCLUDE_DIRS = {"node_modules", ".git", "out", ".agents", ".claude", "frames", "dist", "build"}
EXCLUDE_FILES = {"skills-lock.json", ".DS_Store"}
EXCLUDE_EXT = {".mp4", ".mov", ".webm", ".log", ".zip"}

src, out = sys.argv[1].rstrip("/"), sys.argv[2]
root = os.path.basename(src)
n = 0
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d, dirs, files in os.walk(src):
        dirs[:] = sorted(x for x in dirs if x not in EXCLUDE_DIRS)
        for f in sorted(files):
            if f in EXCLUDE_FILES or os.path.splitext(f)[1] in EXCLUDE_EXT:
                continue
            # Look-dev comparison images contain reference frames: they stay out of the ZIP.
            if os.path.basename(d) == "lookdev" and f.endswith(".png"):
                continue
            p = os.path.join(d, f)
            arc = os.path.join(root, os.path.relpath(p, src))
            zi = zipfile.ZipInfo(arc, date_time=(2026, 12, 3, 0, 0, 0))
            zi.compress_type = zipfile.ZIP_DEFLATED
            zi.external_attr = (0o755 if os.access(p, os.X_OK) else 0o644) << 16
            with open(p, "rb") as fh:
                z.writestr(zi, fh.read())
            n += 1
    # Keep the (empty) public/ folder Remotion expects.
    if os.path.isdir(os.path.join(src, "public")) and not os.listdir(os.path.join(src, "public")):
        z.writestr(zipfile.ZipInfo(os.path.join(root, "public") + "/", date_time=(2026, 12, 3, 0, 0, 0)), b"")
print(f"{out}: {n} files")
