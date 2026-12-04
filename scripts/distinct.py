#!/usr/bin/env python3
"""distinct.py - V1 | V2 side by side at 0 / 5 / 9.9 s for each project -> qc/distinct-<project>.png"""
import subprocess, io
from PIL import Image, ImageDraw
OUT = "/home/user/Toma"
for proj, v1, v2 in (("hud-tunnel", "01-V1-hud-tunnel", "02-V2-hud-tunnel"), ("ticker-table", "03-V1-ticker-table", "04-V2-ticker-table")):
    rows = []
    for t in (0.0, 5.0, 9.9):
        pair = []
        for v in (v1, v2):
            png = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", f"{OUT}/{proj}/out/{v}.mp4", "-frames:v", "1",
                                  "-vf", "scale=640:-2", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
            pair.append(Image.open(io.BytesIO(png)).convert("RGB"))
        rows.append(pair)
    w, h = rows[0][0].size
    sheet = Image.new("RGB", (2 * w + 10, 3 * h + 20 + 28), (24, 24, 24))
    d = ImageDraw.Draw(sheet)
    d.text((8, 8), f"{v1}  (left)  vs  {v2}  (right)   at 0 / 5 / 9.9 s", fill=(230, 230, 230))
    for i, (a, b) in enumerate(rows):
        y = 28 + i * (h + 10)
        sheet.paste(a, (0, y)); sheet.paste(b, (w + 10, y))
    sheet.save(f"{OUT}/qc/distinct-{proj}.png")
    print("wrote", f"qc/distinct-{proj}.png")
