#!/usr/bin/env python3
"""Analysis tool: fits the edge-line look parameters (core/glow/haze widths,
strengths, glow colour, end fade) to reference frames. Inputs: pairs of
(reference frame, render of the same moment with lines switched off)."""
import sys, numpy as np
from PIL import Image
from scipy.optimize import least_squares

pairs = [(sys.argv[1 + 2 * i], sys.argv[2 + 2 * i]) for i in range((len(sys.argv) - 1) // 2)]
lin = lambda c: np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= 0.0031308, c * 12.92, 1.055 * np.clip(c, 0.0031308, None) ** (1 / 2.4) - 0.055)
core_col = lin(np.array([0x8B, 0xEE, 0xFD]) / 255)
H, W = 1080, 1920
ROWS = 60  # rows at 1080 near each edge
y = np.arange(H) + 0.5
d = np.minimum(y, H - y) / (H / 432)
x = (np.arange(W) + 0.5) / W
refs = [np.asarray(Image.open(a).convert("RGB").resize((768, 432), Image.LANCZOS)).astype(float) / 255 for a, _ in pairs]
bases = [lin(np.asarray(Image.open(b).convert("RGB")).astype(float)[np.r_[0:60, 1020:1080]] / 255) for _, b in pairs]
sel = np.r_[0:24, 408:432]
rows = np.r_[0:60, H - 60:H]


def render(p, base):
    cpx, cs, gpx, gs, hpx, hs, gr, gg, gb, fade, lvl = p
    along = lvl + (1 - lvl) * np.clip((np.minimum(x, 1 - x) / fade), 0, 1) ** 2 * (3 - 2 * np.clip(np.minimum(x, 1 - x) / fade, 0, 1))
    dd = d[rows]
    core = np.exp(-(dd / cpx) ** 2)[:, None] * cs * along[None]
    glow = (np.exp(-dd / gpx) * gs + np.exp(-dd / hpx) * hs)[:, None] * along[None]
    col = base * (1 - np.clip(core, 0, 1))[..., None] + core_col * np.clip(core, 0, 1)[..., None] + np.array([gr, gg, gb]) * glow[..., None]
    out = (srgb(np.clip(col, 0, 1)) * 255).round().astype(np.uint8)
    # only the edge strips matter: resample 60 rows -> 24 rows at each edge
    top = Image.fromarray(out[:60]).resize((768, 24), Image.LANCZOS)
    bot = Image.fromarray(out[-60:]).resize((768, 24), Image.LANCZOS)
    return np.concatenate([np.asarray(top), np.asarray(bot)]).astype(float) / 255


def res(p):
    return np.concatenate([(render(p, b) - r[sel]).ravel() for b, r in zip(bases, refs)])


p0 = [1.7, 1.0, 2.6, 0.42, 16, 0.1, *lin(np.array([0x1E, 0x8C, 0xEB]) / 255), 0.2, 0.55]
lo = [0.5, 0.2, 0.5, 0, 4, 0, 0, 0, 0, 0.05, 0.2]
hi = [5, 3, 10, 3, 60, 1, 1, 1, 1, 0.5, 1]
r = least_squares(res, p0, bounds=(lo, hi), diff_step=1e-3, max_nfev=200)
print("rms before %.4f after %.4f" % (np.sqrt(np.mean(res(p0) ** 2)), np.sqrt(np.mean(r.fun ** 2))))
names = ["lineCorePx", "lineCoreStrength", "lineGlowPx", "glowR", "glowG", "glowB"]
cpx, cs, gpx, gs, hpx, hs, gr, gg, gb, fade, lvl = r.x
m = max(gr, gg, gb)
gcol = srgb(np.array([gr, gg, gb]) / m)
print(f"lineCorePx {cpx:.3f} lineCoreStrength {cs:.3f} lineGlowPx {gpx:.3f} lineGlowStrength {gs*m:.4f} lineHazePx {hpx:.2f} lineHazeStrength {hs*m:.4f} lineEndFade {fade:.3f} lineEndLevel {lvl:.3f}")
print("lineGlow hex #%02X%02X%02X" % tuple((gcol * 255).round().astype(int)))
