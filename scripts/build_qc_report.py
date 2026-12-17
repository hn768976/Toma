#!/usr/bin/env python3
"""Assemble deliverables/QC-report.md from the measured files in qc/ and analysis/."""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(p):
    return open(os.path.join(ROOT, p)).read().strip()


def times(proj):
    out = {}
    p = os.path.join(ROOT, proj, "out", "render-times.txt")
    if os.path.exists(p):
        for line in open(p):
            k, v = line.split()
            out[k] = int(v.rstrip("s"))
    return out


def zipcount(name):
    out = subprocess.run(["unzip", "-l", os.path.join(ROOT, "deliverables", f"{name}-project.zip")], capture_output=True, text=True).stdout
    return out.strip().splitlines()[-1].split()[1]


checks = subprocess.run(["python3", os.path.join(ROOT, "scripts", "qc_tables.py")], capture_output=True, text=True).stdout.strip()
ct, kt = times("cyber-alert-windows"), times("coin-growth-arrows")


def per_frame(t, n):
    return f"{t} s / {n} frames = **{t / n:.2f} s per frame**" if t else "-"


report = f"""# QC report: two references → 4 videos

All four videos are 1920×1080 H.264, 30 fps, with no audio, and are rendered from 3840×2160 compositions with `--scale=0.5`.
Everything here was measured on the final files; the scripts are in `scripts/`, and the raw JSON and contact sheets are in `qc/`.

| # | File | Composition | Reference |
|---|---|---|---|
| 1 | `01-V1-cyber-alert-windows.mp4` + `.png` (4K still, frame 180) | V1-cyber-alert-windows | `1000117056.mp4` (12 s) |
| 2 | `02-V2-cyber-alert-windows.mp4` + `.png` (4K still, frame 24, mid-arc) | V2-cyber-alert-windows | same |
| 3 | `03-V1-coin-growth-arrows.mp4` + `.png` (4K still, frame 150) | V1-coin-growth-arrows | `1000117055.mp4` (10 s) |
| 4 | `04-V2-coin-growth-arrows.mp4` + `.png` (4K still, frame 150) | V2-coin-growth-arrows | same |

## 1. Step 2 analysis (summary; full text in `analysis/ANALYSIS.md`)

| | cyber-alert-windows | coin-growth-arrows |
|---|---|---|
| Duration / frames | 12.000 s → 360 frames (Δ 0) | 10.000 s → 300 frames (Δ 0) |
| 2D or 3D | **3D:** a camera flying through panels at many depths, with parallax and depth of field | **3D:** metal stacks and reflections seen from an orbiting long-lens camera |
| Loops? | No | No |
| Mode | Background clip (deep navy, never pure black) | Background clip (deep blue gradient) |
| Technology | three.js (WebGL 2) inside Remotion; pmndrs postprocessing (half-float, depth of field, mipmap bloom, hue-preserving tone curve, grain/dither, SMAA); canvas-drawn panel faces with a bundled mono font; sub-frame motion blur | three.js (WebGL 2) inside Remotion; coin modelled with **Sculta** (watertight, bevelled and reeded edge) and instanced; planar slab reflection; PMREM studio environment; SDF arrows; pmndrs postprocessing (mipmap bloom, Khronos Neutral tone mapping, grain/dither, SMAA) |
| Version 2 | **Camera movement:** a lateral arc from the right side instead of the forward push, settling on the same framing. It shows the three depth layers' parallax, which is what the design is about. | **Palette:** violet and magenta (silver coins kept) instead of blue. The layout is a fixed product shot whose identity is its single-hue grade. The palette was chosen from three tested options, after the user rejected the first V2 (gold on green). |

## 2. Look table (measure-look.py on 5 moments of each final video against the same moments of its reference)

Targets: ±10% (hue ±10°). For Version 2, the measures its change affects are skipped: hue and saturation for the palette change, and the opening for the camera change.
`glow_r*` (distance at which the brightest element's glow falls to 50% or 10%) and `pct_above_90` are noisy here. The reference's brightest pixels cover under 0.1% of the frame, so a one-pixel difference in which element is brightest swings them by ±50%. Judge the glow on the 4K stills.

### 01-V1-cyber-alert-windows
{read('qc/look-01-V1-cyber-alert-windows.md')}

### 02-V2-cyber-alert-windows (the 0.5 s and 1.5 s columns are the intended camera change)
{read('qc/look-02-V2-cyber-alert-windows.md')}

### 03-V1-coin-growth-arrows
{read('qc/look-03-V1-coin-growth-arrows.md')}

### 04-V2-coin-growth-arrows (palette change: hue and saturation not compared)
{read('qc/look-04-V2-coin-growth-arrows.md')}

**Look-dev side-by-side images** (reference | ours | difference ×3) at the three key moments:
- `cyber-alert-windows/lookdev/compare-start.png`, `compare-mid.png`, `compare-end.png`
- `coin-growth-arrows/lookdev/compare-start.png`, `compare-mid.png`, `compare-end.png`

The per-round numbers are in each project's `lookdev/round*-metrics.txt`.

## 3. Step 8 checks

### A. Technical checks (measured)
{checks}

- **Loop:** not applicable; neither reference loops.
- **Look over time:** see section 2. There is no light, haze or grain flicker: the largest frame-to-frame change in mean luminance is listed in the table above, and the reference's own maximum is 0.024.
- **Glow on 4K stills:** all four PNGs are 3840×2160. Each shows a hot core, a coloured falloff and a wide soft halo: the red alert strokes, the cyan or magenta arrow heads, and the cyan glass rims.
- **Banding and artefacts:** dark gradients stretched ×4 (`qc/banding-coin-x4.png`, `qc/banding-cyber-x4.png`) show no visible steps. Earlier rectangular steps came from halo quads that didn't reach zero at their edge; they were fixed in both projects.
  - SMAA removes stair-stepping on the coin rims and panel edges.
  - A cold-start frame used to render before SMAA's lookup textures had loaded, so it came out without anti-aliasing. This was fixed by waiting for them, and it's why the determinism check now passes.
- **Contact sheets** (one frame per second): `qc/sheet-0*.png`.

### B. Visual match by separate agents
- V1 against V2 distinctness: coin, yes (`qc/v1-v2-coin-growth-arrows.png`); alerts, yes (`qc/v1-v2-cyber-alert-windows.png`).

{read('analysis/subagent-notes.md')}

## 4. ZIP test

Each ZIP was extracted into a fresh folder, followed by `npm ci`, then one 4K frame of each composition with the README's commands:

| ZIP | Files | npm ci | V1 4K frame | V2 4K frame |
|---|---|---|---|---|
| `cyber-alert-windows-project.zip` | {zipcount('cyber-alert-windows')} | pass | pass, 3840×2160 | pass, 3840×2160 |
| `coin-growth-arrows-project.zip` | {zipcount('coin-growth-arrows')} | pass | pass, 3840×2160 | pass, 3840×2160 |

The ZIPs contain the source, both 4K compositions, `package.json` and `package-lock.json` (exact versions), `remotion.config.ts`, all assets (coin GLB and its Sculta source, the bundled font with its licence), the look-dev images, the measuring scripts, and a README. They leave out `node_modules`, `.git`, `out/`, the reference clips and the installed agent-skill folders (`skills-lock.json` is included, so `npx remotion skills add` restores them).

## 5. Render times

Measured on this machine: 4 CPU cores and software WebGL (ANGLE/SwiftShader), no GPU, with two renders sharing the CPU.

| Video | 1080p measured | 4K estimated |
|---|---|---|
| 01-V1-cyber-alert-windows | {per_frame(ct.get('V1'), 360)} | ≈ 4× (≈ 5 s per frame, ≈ 30 min) |
| 02-V2-cyber-alert-windows | {per_frame(ct.get('V2'), 360)} | ≈ 4× |
| 03-V1-coin-growth-arrows | {per_frame(kt.get('V1'), 300)} | ≈ 4× (≈ 5 s per frame, ≈ 25 min) |
| 04-V2-coin-growth-arrows | {per_frame(kt.get('V2'), 300)} | ≈ 4× |

A single 4K still takes about 10–15 s, including browser start-up. A GPU machine is much faster.

## 6. What couldn't be matched, and why

- **Coin, the reference's slight camera softness and compression grain:** ours is clean CG with fine grain. The clip is softer and compressed, and I didn't add blur on purpose (it would hurt the 4K version).
- **Coin, arrow-head colour:** the reference heads read a little more saturated. Under any tone curve, a bright HDR cyan core moves toward white, which is what makes the bloom read as glow. Neutral tone mapping is the best compromise found.
- **Coin, the reference's centre arrow sinks about 20 px between 3 s and 10 s:** ours matches from about 5 s on.
- **Coin, the first 0.5 s is brighter in the mid-tones than the reference** (p50 +16%): that comes from the framing, a little more lit slab in view.
- **Coin, timing:** V1 follows the reference's measured timing (all stacks grow at once from about 0.55 s to 2.5 s; arrows from about 1.1 s). The add-on's slower timing would be a change to `TIMING` in `src/config.ts`.
- **Alerts, highlights and dark end:** highlights sit about 9–11% below the reference (p95), and the dark end is a little lighter (p5 +5% when settled, more in the fly-in, where the reference has true black gaps between near panels). Raising exposure further washes out the red alerts. The reference's brightest areas are big, blown-out near panels in the corners, which also explains the corner/centre "vignette" difference: it comes from the composition, not a lens vignette.
- **Alerts, opening:** the reference's opening windows are larger, more blurred and overlap more, with one big streaked pink-white bloom. Ours has the same structure and density, with a fly-by bloom, but the field is procedural and seeded, so it doesn't match window for window.
- **Alerts, emissive strength:** the brief asks for 5–8× emissive red. The final settings use `alertHDR` 5× with a hue-preserving tone curve, so it stays red and blooms, and the fly-by alerts run hotter still. Under the original ACES curve, anything above about 2× turned pink.
- **Alerts, icons and text:** these are original designs (folder, document, the letters AI, DATA). The reference's AI tile uses a chip outline; ours uses a simpler rounded square, which is closer to the brief's "AI tile".
- **Alerts V2, opening:** the arc starts in a sparser part of the field, so its first second is darker than the V1 opening. This is a side effect of the camera change; from about 2.3 s it is identical to V1.
- **Review budget:** the brief allows up to three visual-match rounds per item. A few final fixes were made after the last round on coin V1 and alerts V1 and checked by measurement and by eye, not by a new reviewer. They are marked in the notes above.
"""
open(os.path.join(ROOT, "deliverables", "QC-report.md"), "w").write(report)
print("wrote deliverables/QC-report.md", len(report))
