"""Shared helpers for the fixround Python scripts (imported, not run).

- probe(path)              -> dict(width, height, fps, duration, frames) via ffprobe
- grab(video, t)           -> PIL RGB image of the frame shown at time t seconds (accurate seek)
- Source(path, fps)        -> uniform access to "a rendered mp4" OR "a folder of per-second stills"
                              (f0000.png, f0030.png, ... as written by render_stills_1fps.sh; any
                              other names are taken in sorted order as seconds 0, 1, 2, ...)
- font(size), label(img, text, ...), fit(img, w, h)
"""
import json
import os
import re
import subprocess
import io

from PIL import Image, ImageDraw, ImageFont

FONT_PATHS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]
IMG_EXT = (".png", ".jpg", ".jpeg", ".webp")


def font(size):
    for p in FONT_PATHS:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-show_format",
                          "-of", "json", path], capture_output=True, text=True, check=True).stdout
    j = json.loads(out)
    s = j["streams"][0]
    num, den = s["r_frame_rate"].split("/")
    fps = float(num) / float(den)
    dur = float(j["format"].get("duration", s.get("duration", 0)))
    return {"width": s["width"], "height": s["height"], "fps": fps, "duration": dur,
            "frames": int(s.get("nb_frames", 0)) or int(round(dur * fps))}


def grab(video, t):
    """Frame displayed at time t (s). Clamped to the last frame."""
    info = probe(video)
    t = max(0.0, min(t, info["duration"] - 0.5 / info["fps"]))
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.4f}", "-i", video, "-frames:v", "1",
                        "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    if not p.stdout:
        raise RuntimeError(f"no frame at t={t} in {video}")
    return Image.open(io.BytesIO(p.stdout)).convert("RGB")


class Source:
    """A rendered video or a folder of stills, addressed by time in seconds."""

    def __init__(self, path, fps=30.0):
        self.path = path
        self.is_dir = os.path.isdir(path)
        self.fps = fps
        if self.is_dir:
            files = sorted(f for f in os.listdir(path) if f.lower().endswith(IMG_EXT) and ".tmp." not in f)
            if not files:
                raise SystemExit(f"no stills in {path}")
            self.stills = {}
            for i, f in enumerate(files):
                m = re.search(r"f(\d+)", f)
                tt = int(m.group(1)) / fps if m else float(i)
                self.stills[tt] = os.path.join(path, f)
            self.duration = max(self.stills) + 1.0
        else:
            info = probe(path)
            self.fps = info["fps"]
            self.duration = info["duration"]

    def at(self, t, tol=0.51):
        """Image at time t, or None (stills folder without a still within tol seconds)."""
        if not self.is_dir:
            return grab(self.path, t) if t < self.duration else None
        best = min(self.stills, key=lambda k: abs(k - t))
        if abs(best - t) > tol:
            return None
        return Image.open(self.stills[best]).convert("RGB")

    def time_of(self, t):
        if not self.is_dir:
            return t
        return min(self.stills, key=lambda k: abs(k - t))


def fit(img, w, h):
    """Resize to exactly w x h (Lanczos). Inputs are all ~16:9, so no visible distortion."""
    return img.resize((w, h), Image.LANCZOS)


def placeholder(w, h, text="missing"):
    im = Image.new("RGB", (w, h), (40, 0, 0))
    d = ImageDraw.Draw(im)
    f = font(max(12, h // 10))
    tw = d.textlength(text, font=f)
    d.text(((w - tw) / 2, h / 2 - h // 20), text, fill=(255, 120, 120), font=f)
    return im


def tag(img, text, size=None, pos="tl"):
    """Draw a small label box onto img (in place) and return it."""
    d = ImageDraw.Draw(img)
    size = size or max(12, img.height // 22)
    f = font(size)
    tw = d.textlength(text, font=f)
    pad = size // 3
    x = pad if pos.endswith("l") else img.width - tw - 3 * pad
    y = pad if pos.startswith("t") else img.height - size - 3 * pad
    d.rectangle([x, y, x + tw + 2 * pad, y + size + 2 * pad], fill=(0, 0, 0))
    d.text((x + pad, y + pad // 2), text, fill=(255, 255, 255), font=f)
    return img


def save(img, out):
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    img.save(out, optimize=False, compress_level=6)
    print(f"wrote {out} ({img.width}x{img.height})")
