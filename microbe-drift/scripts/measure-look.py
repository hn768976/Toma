#!/usr/bin/env python3
"""measure-look.py — objective look measures for a video frame (numpy + Pillow only).

Usage:
  python3 measure-look.py frame1.png [frame2.png ...] [--json out.json] [--size 640x360]
  python3 measure-look.py --video clip.mp4 --times 0,2.5,5 [--json out.json]

Every frame is resized (Lanczos) to a common analysis size (default 640x360) so that
references and renders of different resolutions are compared on equal terms.
Luminance is Rec.709 luma of the sRGB-encoded values (0..1).
"""
import json, subprocess, sys, os, io
import numpy as np
from PIL import Image

def gauss1d(sigma):
    r = max(1, int(3 * sigma))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    return k / k.sum()

def blur(a, sigma):
    k = gauss1d(sigma)
    r = len(k) // 2
    p = np.pad(a, ((0, 0), (r, r)), mode="reflect")
    a = sum(k[i] * p[:, i:i + a.shape[1]] for i in range(len(k)))
    p = np.pad(a, ((r, r), (0, 0)), mode="reflect")
    return sum(k[i] * p[i:i + a.shape[0], :] for i in range(len(k)))

def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.where(d > 1e-6, d, 1)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    return h, s, mx

def circ_hue(h, w):
    if w.sum() < 1e-9:
        return None
    a = np.deg2rad(h)
    x = (np.cos(a) * w).sum(); y = (np.sin(a) * w).sum()
    return float(np.rad2deg(np.arctan2(y, x)) % 360)

def measure(img, size=(640, 360)):
    img = img.convert("RGB").resize(size, Image.LANCZOS)
    rgb = np.asarray(img, dtype=np.float64) / 255.0
    H, W = rgb.shape[:2]
    L = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(L, p))
    out["pct_above_90"] = float((L > 0.9).mean() * 100)
    out["pct_below_5"] = float((L < 0.05).mean() * 100)
    h, s, v = hsv(rgb)
    out["mean_sat"] = float(s.mean())
    q1, q2 = np.percentile(L, [33.3, 66.6])
    for name, m in (("shadows", L <= q1), ("mids", (L > q1) & (L <= q2)), ("highs", L > q2)):
        out[f"hue_{name}"] = circ_hue(h[m], s[m])
        out[f"sat_{name}"] = float(s[m].mean()) if m.any() else None
    # glow falloff from the brightest blurred element
    Lb = blur(L, 3)
    cy, cx = np.unravel_index(np.argmax(Lb), Lb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - cy, xx - cx)
    base = float(np.median(L))
    peak = float(Lb[cy, cx])
    prof = []
    for r0 in range(0, int(W * 0.5), 2):
        m = (rr >= r0) & (rr < r0 + 2)
        prof.append(float(L[m].mean()) if m.any() else base)
    prof = np.array(prof)
    norm = (prof - base) / max(peak - base, 1e-6)
    for f in (0.5, 0.25, 0.1):
        idx = np.argmax(norm < f) if (norm < f).any() else len(norm) - 1
        out[f"glow_r{int(f*100)}"] = float(idx * 2 / W)  # fraction of frame width
    out["glow_peak"] = peak
    out["glow_center"] = [float(cx / W), float(cy / H)]
    # haze: contrast per third
    for name, sl in (("top", slice(0, H // 3)), ("mid", slice(H // 3, 2 * H // 3)), ("bottom", slice(2 * H // 3, H))):
        t = L[sl]
        out[f"contrast_{name}"] = float(np.percentile(t, 95) - np.percentile(t, 5))
    # near/far: 8x8 blocks ranked by sharpness (laplacian var)
    lap = np.abs(4 * L[1:-1, 1:-1] - L[:-2, 1:-1] - L[2:, 1:-1] - L[1:-1, :-2] - L[1:-1, 2:])
    out["detail_lapvar"] = float((lap ** 2).mean() * 1e3)
    bh, bw = (H - 2) // 8, (W - 2) // 8
    blocks = []
    for by in range(8):
        for bx in range(8):
            lb = lap[by * bh:(by + 1) * bh, bx * bw:(bx + 1) * bw]
            tb = L[by * bh:(by + 1) * bh, bx * bw:(bx + 1) * bw]
            blocks.append(((lb ** 2).mean(), np.percentile(tb, 95) - np.percentile(tb, 5)))
    blocks.sort()
    far = np.mean([c for _, c in blocks[:16]]); near = np.mean([c for _, c in blocks[-16:]])
    out["contrast_far"] = float(far); out["contrast_near"] = float(near)
    out["haze_ratio_far_near"] = float(far / max(near, 1e-6))
    # grain: high-pass std in flattest 10% of 16px blocks
    hp = L - blur(L, 1.5)
    lo = blur(L, 4)
    gy, gx = np.gradient(lo)
    gm = np.hypot(gx, gy)
    cand = []
    for by in range(0, H - 16, 16):
        for bx in range(0, W - 16, 16):
            cand.append((gm[by:by + 16, bx:bx + 16].mean(), hp[by:by + 16, bx:bx + 16].std(), L[by:by+16, bx:bx+16].mean()))
    cand.sort()
    flat = cand[:max(4, len(cand) // 10)]
    out["grain_std"] = float(np.mean([c[1] for c in flat]) * 255)
    # vignette
    cw, ch = W // 10, H // 10
    corners = [L[:ch, :cw], L[:ch, -cw:], L[-ch:, :cw], L[-ch:, -cw:]]
    cen = L[int(H * 0.4):int(H * 0.6), int(W * 0.4):int(W * 0.6)]
    out["vignette_corner_center"] = float(np.mean([c.mean() for c in corners]) / max(cen.mean(), 1e-6))
    # mean hue of the subject (saturated, non-highlight pixels): e.g. the cells' colour
    cm = (s > 0.3) & (L < 0.75)
    out["cell_hue"] = circ_hue(h[cm], s[cm]) if cm.any() else None
    out["cell_pct"] = float(cm.mean() * 100)
    out["mean_rgb_hex"] = "#%02x%02x%02x" % tuple(int(round(c * 255)) for c in rgb.reshape(-1, 3).mean(0))
    return out

def frame_from_video(path, t):
    data = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", path, "-frames:v", "1",
                           "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True).stdout
    return Image.open(io.BytesIO(data))

def main(argv):
    size = (640, 360); jpath = None; video = None; times = None; files = []
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--size": size = tuple(int(x) for x in argv[i + 1].split("x")); i += 2; continue
        if a == "--json": jpath = argv[i + 1]; i += 2; continue
        if a == "--video": video = argv[i + 1]; i += 2; continue
        if a == "--times": times = [float(x) for x in argv[i + 1].split(",")]; i += 2; continue
        files.append(a); i += 1
    res = {}
    if video:
        for t in times:
            res[f"{os.path.basename(video)}@{t}"] = measure(frame_from_video(video, t), size)
    for f in files:
        res[f] = measure(Image.open(f), size)
    txt = json.dumps(res, indent=1)
    if jpath:
        open(jpath, "w").write(txt)
    print(txt)

if __name__ == "__main__":
    main(sys.argv[1:])
