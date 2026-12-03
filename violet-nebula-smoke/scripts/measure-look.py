#!/usr/bin/env python3
"""measure-look.py — objective look measurements for a frame (numpy + Pillow only).

Usage
  python3 scripts/measure-look.py frame.png [frame2.png ...]          -> JSON per frame
  python3 scripts/measure-look.py --video clip.mp4 --times 0,3,6 ...   -> JSON per sampled time
  python3 scripts/measure-look.py --compare ref.json mine.json         -> table with % diffs

Every frame is resized (Lanczos) to --size (default 768x432, the reference size) so that
grain/detail numbers are comparable between a 768px reference and a 1080p/4K render.
--mask x0,y0,x1,y1 (normalised) excludes a box from every statistic (default: the stock
watermark box in the centre of the references; pass --mask none to disable).

Measures (luma = Rec.709 Y' of the sRGB-encoded values, 0..255):
  lum_p1/p5/p50/p95/p99        black level, exposure, highlight level
  pct_above_90 / pct_below_5   % of pixels > 90% and < 5% luma
  sat_mean                     mean HSV saturation (0..1)
  hue_shadows/mids/highlights  saturation-weighted circular mean hue (deg) of the
                               darkest third / middle third / brightest third of pixels
  glow_r50/r25/r10             radius (as % of frame height) where the radial profile around
                               the brightest (blurred) spot falls to 50/25/10% of (peak - p5)
  haze_top/mid/bottom          contrast p95-p5 of luma in each horizontal third
  haze_center / haze_edge      same contrast in the central 50% box vs the outer ring
  grain                        std of the high-pass (luma - gauss(1.5px)) in the flattest 10%
                               of 16px blocks
  detail                       Laplacian variance over the frame
  vignette                     mean luma of the 4 corner boxes / mean luma of the central 40% box
"""
import argparse, json, math, subprocess, sys
import numpy as np
from PIL import Image

DEFAULT_MASK = (0.37, 0.39, 0.63, 0.61)


def gauss_kernel(sigma):
    r = max(1, int(math.ceil(sigma * 3)))
    x = np.arange(-r, r + 1, dtype=np.float64)
    k = np.exp(-0.5 * (x / sigma) ** 2)
    return k / k.sum()


def blur(a, sigma):
    k = gauss_kernel(sigma)
    r = len(k) // 2
    p = np.pad(a, ((0, 0), (r, r)), mode="reflect")
    a = sum(k[i] * p[:, i : i + a.shape[1]] for i in range(len(k)))
    p = np.pad(a, ((r, r), (0, 0)), mode="reflect")
    return sum(k[i] * p[i : i + a.shape[0], :] for i in range(len(k)))


def load(path_or_img, size):
    im = path_or_img if isinstance(path_or_img, Image.Image) else Image.open(path_or_img)
    im = im.convert("RGB")
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    return np.asarray(im).astype(np.float64) / 255.0


def hsv(rgb):
    mx = rgb.max(-1); mn = rgb.min(-1); d = mx - mn
    s = np.where(mx > 1e-6, d / np.maximum(mx, 1e-6), 0)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, ((g - b) / dd) % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4))
    return h * 60.0, s, mx


def circ_mean(h, w):
    if w.sum() < 1e-9:
        return float("nan")
    a = np.radians(h)
    return float(np.degrees(np.arctan2((np.sin(a) * w).sum(), (np.cos(a) * w).sum())) % 360)


def measure(rgb, mask_box):
    H, W, _ = rgb.shape
    valid = np.ones((H, W), bool)
    if mask_box:
        x0, y0, x1, y1 = mask_box
        valid[int(y0 * H) : int(y1 * H), int(x0 * W) : int(x1 * W)] = False
    Y = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
    Yv = Y[valid]
    out = {}
    for p in (1, 5, 50, 95, 99):
        out[f"lum_p{p}"] = float(np.percentile(Yv, p) * 255)
    out["pct_above_90"] = float((Yv > 0.9).mean() * 100)
    out["pct_below_5"] = float((Yv < 0.05).mean() * 100)
    h, s, v = hsv(rgb)
    out["sat_mean"] = float(s[valid].mean())
    q1, q2 = np.percentile(Yv, [33.3, 66.7])
    for name, sel in (("shadows", Y <= q1), ("mids", (Y > q1) & (Y <= q2)), ("highlights", Y > q2)):
        m = sel & valid
        out[f"hue_{name}"] = circ_mean(h[m], s[m])
    # glow falloff around the brightest blurred spot
    Yb = blur(np.where(valid, Y, np.median(Yv)), 4.0)
    cy, cx = np.unravel_index(np.argmax(Yb), Yb.shape)
    yy, xx = np.mgrid[0:H, 0:W]
    rr = np.hypot(yy - cy, xx - cx)
    peak = Yb[cy, cx]; base = np.percentile(Yv, 5)
    maxr = int(H * 0.9)
    prof = np.array([Y[(rr >= r) & (rr < r + 1) & valid].mean() if ((rr >= r) & (rr < r + 1) & valid).any() else np.nan for r in range(maxr)])
    prof = (prof - base) / max(peak - base, 1e-6)
    for f in (0.5, 0.25, 0.1):
        idx = np.where(prof < f)[0]
        out[f"glow_r{int(f*100)}"] = float((idx[0] if len(idx) else maxr) / H * 100)
    out["glow_peak_xy"] = [round(cx / W, 3), round(cy / H, 3)]
    # haze / depth contrast
    def con(sel):
        v_ = Y[sel & valid]
        return float((np.percentile(v_, 95) - np.percentile(v_, 5)) * 255) if v_.size else float("nan")
    t = H // 3
    rows = np.arange(H)[:, None] * np.ones((1, W), int)
    cols = np.ones((H, 1), int) * np.arange(W)[None, :]
    out["haze_top"] = con(rows < t)
    out["haze_mid"] = con((rows >= t) & (rows < 2 * t))
    out["haze_bottom"] = con(rows >= 2 * t)
    centre = (rows > H * 0.25) & (rows < H * 0.75) & (cols > W * 0.25) & (cols < W * 0.75)
    out["haze_center"] = con(centre)
    out["haze_edge"] = con(~centre)
    # grain: high-pass std in the flattest blocks
    hp = Y - blur(Y, 1.5)
    lo = blur(Y, 6.0)
    B = 16; stats = []
    for by in range(0, H - B + 1, B):
        for bx in range(0, W - B + 1, B):
            if not valid[by : by + B, bx : bx + B].all():
                continue
            blk = lo[by : by + B, bx : bx + B]
            if blk.mean() < 0.02:  # ignore pure black (grain is faded out there)
                continue
            stats.append((np.ptp(blk), hp[by : by + B, bx : bx + B].std()))
    stats.sort()
    n = max(1, len(stats) // 10)
    out["grain"] = float(np.median([s_ for _, s_ in stats[:n]]) * 255) if stats else 0.0
    lap = (-4 * Y[1:-1, 1:-1] + Y[:-2, 1:-1] + Y[2:, 1:-1] + Y[1:-1, :-2] + Y[1:-1, 2:]) * 255
    out["detail"] = float(lap[valid[1:-1, 1:-1]].var())
    cb = int(H * 0.12)
    corners = np.concatenate([Y[:cb, :cb].ravel(), Y[:cb, -cb:].ravel(), Y[-cb:, :cb].ravel(), Y[-cb:, -cb:].ravel()])
    # centre = central 40% box (minus the masked watermark area)
    cmask = (rows > H * 0.3) & (rows < H * 0.7) & (cols > W * 0.3) & (cols < W * 0.7) & valid
    out["vignette"] = float(corners.mean() / max(Y[cmask].mean(), 1e-6))
    return {k: (round(v, 4) if isinstance(v, float) else v) for k, v in out.items()}


def video_frame(path, t, size):
    p = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(t), "-i", path, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "png", "-"], capture_output=True, check=True)
    import io
    return load(Image.open(io.BytesIO(p.stdout)), size)


HUE_KEYS = {"hue_shadows", "hue_mids", "hue_highlights"}


def compare(a, b, skip=()):
    rows = []
    for k in a:
        if k in skip or k == "glow_peak_xy" or k not in b:
            continue
        ra, rb = a[k], b[k]
        if k in HUE_KEYS:
            d = (rb - ra + 180) % 360 - 180
            ok = abs(d) <= 10
            rows.append((k, ra, rb, f"{d:+.1f}deg", ok))
        else:
            # % diff; for tiny absolute values use an absolute floor so 0.1 vs 0.2 is not "100%"
            floor = {"pct_above_90": 1.0, "pct_below_5": 1.0, "lum_p1": 2.0, "lum_p5": 2.0, "grain": 0.3}.get(k, 1e-6)
            d = (rb - ra) / max(abs(ra), floor)
            ok = abs(d) <= 0.10 or abs(rb - ra) <= {"pct_above_90": 0.5, "pct_below_5": 1.0, "lum_p1": 2.0, "lum_p5": 2.0, "grain": 0.15}.get(k, 0)
            rows.append((k, ra, rb, f"{d*100:+.1f}%", ok))
    return rows


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="*")
    ap.add_argument("--video"); ap.add_argument("--times")
    ap.add_argument("--size", default="768x432")
    ap.add_argument("--mask", default=",".join(map(str, DEFAULT_MASK)))
    ap.add_argument("--compare", nargs=2, metavar=("REF_JSON", "MINE_JSON"))
    ap.add_argument("--skip", default="", help="comma-separated keys to skip in --compare")
    ap.add_argument("-o", "--out")
    a = ap.parse_args()
    if a.compare:
        A = json.load(open(a.compare[0])); Bj = json.load(open(a.compare[1]))
        skip = set(filter(None, a.skip.split(",")))
        allok = True
        for key in A:
            if key not in Bj:
                continue
            print(f"== {key}")
            for k, ra, rb, d, ok in compare(A[key], Bj[key], skip):
                allok &= ok
                print(f"  {k:16s} ref {ra:9.3f}  mine {rb:9.3f}  {d:>9s}  {'OK' if ok else 'OFF'}")
        print("ALL WITHIN TARGET" if allok else "SOME OFF TARGET")
        return
    size = None if a.size == "none" else tuple(map(int, a.size.split("x")))
    mask = None if a.mask == "none" else tuple(map(float, a.mask.split(",")))
    res = {}
    if a.video:
        for t in a.times.split(","):
            res[f"t={t}"] = measure(video_frame(a.video, float(t), size), mask)
    for p in a.images:
        res[p.split("/")[-1]] = measure(load(p, size), mask)
    js = json.dumps(res, indent=1)
    if a.out:
        open(a.out, "w").write(js)
    print(js)


if __name__ == "__main__":
    main()
