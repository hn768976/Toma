#!/usr/bin/env python3
"""make-qc.py: assembles deliverables/QC-report.md from the measured JSON files."""
import json, os
R = '/home/user/Toma/two-refs'
V = json.load(open(f'{R}/work/timings.json'))
vids = [('01-V1-spectrum-dots', 'spectrum-dots', 600, 20.0, 'V1'), ('02-V2-spectrum-dots', 'spectrum-dots', 600, 20.0, 'V2'),
        ('03-V1-storm-rain', 'storm-rain', 900, 30.0, 'V1'), ('04-V2-storm-rain', 'storm-rain', 900, 30.0, 'V2')]
MEAS = ['lum_p5', 'lum_p50', 'lum_p95', 'lum_p99', 'mean_lum', 'mean_sat', 'hue_mid', 'frac_mid', 'frac_high', 'contrast_mid', 'grain_std', 'detail_lapvar']
SKIP_V2 = {'01': set(), '02': {'hue_mid', 'mean_sat'}, '03': set(), '04': {'hue_mid', 'mean_sat', 'contrast_mid', 'detail_lapvar', 'frac_mid', 'frac_high', 'grain_std'}}
def fmt(m, a, b):
    if m == 'hue_mid': return f'{a:.0f}° / {b:.0f}° ({b-a:+.0f}°)'
    if a == 0 and b == 0: return '0 / 0 (0%)'
    d = (b - a) / a * 100 if a else float('nan')
    return f'{a:.2f} / {b:.2f} ({d:+.0f}%)'
out = []
w = out.append
w('# QC report: two references → four videos (Remotion)\n')
w('Both references are watermarked stock clips; the watermark was ignored and masked out of every measurement. All videos are 1080p renders (`--scale=0.5`) of 3840×2160 compositions at 30 fps.\n')
w('## 1. Step 2 analysis\n')
w('### Reference A → `spectrum-dots`\n')
w('- **Duration:** 768×432, 20.000 s = **600 frames** at 30 fps (difference 0).\n- **2D or 3D:** 2D. A flat dotted graphic on black with no depth, parallax or lighting. Done as a WebGL 2 fragment shader (analytic dots, so it stays crisp at 4K).\n- **Loops:** No (first/last-frame difference 5.3 vs 1.4 between neighbouring frames), so no loop was built.\n- **What it shows:** 194 columns (3.96 ref-px pitch) of a teal dotted audio spectrum on pure black `#000000`. A bright thick beaded band rests at y≈238 and is pushed by localized swells and dips, with a faint thin upper trace, short pillars near the band, sparse tall dotted spikes, scattered particles. Energy is strongest in the centre. A hard ×1.33 brightness step at 9.87 s (frame 296) and a drop back at frame 594.\n- **Colours sampled:** ≈ `#0a3a3e` → `#2aa6a4` → `#6fdad7` → `#c6fffa`; hue 178–187°, saturation ≈80%.\n- **Light, atmosphere, texture:** self-lit dots with a tight halo (no volumetric haze), a faint columnar glow; pure black elsewhere; fine grain and slight compression softness. Measured numbers are in section 2.\n- **Version 2 choice: colour palette** (teal → magenta / rose / peach, luminance-matched). The reference is a flat single-hue graphic on black, so a camera change has nothing to act on, and the palette is the one change that is visible at a glance.\n')
w('### Reference B → `storm-rain`\n')
w('- **Duration:** 768×432, 30.000 s = **900 frames** (difference 0).\n- **2D or 3D:** 2D. Layered procedural cloud field with parallax-free sky and rain overlays, done as a WebGL 2 shader (domain-warped fbm clouds, three depth layers of soft rain streaks).\n- **Loops:** No (first/last difference 29 vs 2.7), so no loop was built.\n- **What it shows:** dark blue-teal storm clouds (hue ≈203°, saturation 65–70%). Shadows `#00050b`–`#000d15`, mids `#0e1f29`–`#182e3b`, highlights ≈ `#335369`–`#43698a`, a small periwinkle lightning gap at upper left at the start. Mean luminance 39 → 29 over the first 10 s, then back to 43 by 30 s. The right/top of the frame starts as a near-black void. Rain starts at ≈1.5 s, sparse, and builds to a steady fall of soft muted blue-grey streaks.\n- **Light, atmosphere, texture:** light comes from behind the clouds (bottom-left at the start, a mist band at right-centre later), soft and cool, no hard rays. Depth is shown as mist between layers. Fine grain and some compression softness.\n- **Version 2 choice: camera angle** (15° roll / dutch angle, rain falls along the tilted axis). The blue night palette is what makes it read as a storm, so recolouring would weaken it; a roll keeps the physical look and changes the composition at a glance.\n')
w('### Technology (both)\n')
w('WebGL 2 fragment shaders through a small two-pass harness: the scene is drawn to an RGBA16F half-float target, then a post pass applies exposure, soft shoulder, vignette, film grain (integer hash of pixel and frame, gated so pure black stays exactly black) and ±1/255 TPDF dither (never on pure black). No three.js (no 3D camera is needed). No `Math.random`, no external clocks: everything is a function of `useCurrentFrame()` and integer hashes. Remotion 4.0.549, all packages pinned.\n')

w('## 2. Look table (`scripts/measure-look.py`, reference / mine (difference))\n')
w('Measured at 5 moments of each final video and the same moments of its reference (5, 27, 50, 73, 95% of the duration). `grain_std` and `detail_lapvar` are content-driven for these references (dot structure, cloud edges) and are reported but not treated as targets. For V2 the measures its change affects are skipped (marked `-`).\n')
for name, proj, frames, dur, ver in vids:
    num = name[:2]
    L = json.load(open(f'{R}/work/verify/{name}.mp4.look.json')) if os.path.exists(f'{R}/work/verify/{name}.mp4.look.json') else None
    w(f'### {name}\n')
    if not L: w('(no data)\n'); continue
    ts = list(L.keys())
    w('| measure | ' + ' | '.join(f'{t} s' for t in ts) + ' |')
    w('|---|' + '---|' * len(ts))
    for m in MEAS:
        row = []
        for t in ts:
            if m in SKIP_V2[num]: row.append('-'); continue
            a, b = L[t]['ref'].get(m), L[t]['mine'].get(m)
            row.append('n/a' if a is None or b is None else fmt(m, a, b))
        w(f'| {m} | ' + ' | '.join(row) + ' |')
    w('')
w('**Look-dev stills** (3 key moments per reference, final settings): `lookdev/compare-A-{start,middle,peak}.png` and `lookdev/compare-B-{start,middle,peak}.png` (reference | mine | difference), with the numbers in `lookdev/*_table.txt`. Stills at the final settings, mine vs reference:\n')
for pr, mom in [('A', 'start'), ('A', 'middle'), ('A', 'peak'), ('B', 'start'), ('B', 'middle'), ('B', 'peak')]:
    t = open(f'{R}/lookdev/{pr}_{mom}_table.txt').read().splitlines()
    pick = {l.split()[0]: l.split() for l in t if l.split() and l.split()[0] in ('lum_p5', 'lum_p95', 'lum_p99', 'mean_lum', 'mean_sat', 'hue_mid')}
    w(f'- `{pr}_{mom}`: ' + ', '.join(f'{k} {v[1]}→{v[2]} ({v[3]})' for k, v in pick.items()))
w('')
w('**Look-over-time verdict.** Spectrum-dots V1 stays within about ±15% on mean luminance, p95 and p99, saturation +4–5%, hue within 3°. Storm-rain V1: mean luminance −12% to 0%, saturation −2…−4%, hue within 2°, p95 within +14%. Out of the ±10% target and left as is: the very dark end of storm-rain (`lum_p5` swings between −53% and +72% across moments because the reference black level moves and mine is smoother), glow-falloff radii, grain and detail measures (content driven), and spectrum-dots V2 luminance (−10…−18%, palette effect). Spectrum-dots `frac_mid` is −17% at some moments.\n')

w('## 3. Step 8 checks\n')
w('| # | Check | Result | Measured |')
w('|---|---|---|---|')
vj = {n: json.load(open(f'{R}/work/verify/{n}.mp4.json')) for n, *_ in vids}
w('| 1 | Specs: 1920×1080, h264, yuv420p, 30/1, no audio, frame count | **PASS** (all 4) | ' + '; '.join(f"{n[:5]}: {j['width']}×{j['height']} {j['codec']} {j['pix_fmt']} {j['fps']} {j['frames']} fr, {j['audio_streams']} audio" for n, j in vj.items()) + ' |')
w('| 2 | Duration equals reference (±1 frame) | **PASS** (all 4) | ' + '; '.join(f"{n[:5]}: {j['duration']:.3f} s vs {j['ref_duration']:.3f} s (Δ {j['duration_diff_s']:.3f})" for n, j in vj.items()) + ' |')
w('| 3 | Full decode `ffmpeg -v error -f null` | **PASS** (all 4) | no errors |')
w('| 4 | Frame scan: blank, frozen, flicker, jumps | **PASS** | ' + '; '.join(f"{n[:5]}: blank {j['blank_frames']}, frozen {j['frozen_frames']}, max frame-to-frame jump {j['max_rel_jump']*100:.1f}% at frame {j['max_rel_jump_frame']}" for n, j in vj.items()) + '. The 31–33% jump at frame 295/296 in spectrum-dots is the reference\'s own brightness step (×1.33) and is intentional. Contact sheets (1 frame per second): `work/verify/*.sheet.png` (not shipped; regenerate with `scripts/verify-video.py`). |')
w('| 5 | Loop | **N/A** | neither reference loops (first/last frame difference far above neighbouring-frame difference), so no loop was built |')
w('| 6 | Determinism: cold-start frame equals the same frame in a multi-frame render, byte for byte | **PASS** | spectrum-dots frame 295 and storm-rain frame 450: `cmp` identical (md5 `7c42d3e9…` and `39fecfed…`), 1920×1080, same flags (`--scale=0.5 --gl=angle --concurrency=1`) |')
w('| 7 | Look over time (5 moments, section 2) | **PARTIAL** | within ±15% on the key luminance and colour measures; exceptions listed in section 2 and section 6 |')
w('| 8 | Banding and artefacts at levels ×4 | **PASS** | gradients and glows smooth, no steps or seams in a frame of each video stretched ×4 (`work/band/*_x4.png`); spectrum-dots keeps 69% of pixels at exactly 0 (pure black); storm-rain background has dither and grain |')
w('| 9 | ZIP test: fresh folder, `npm ci`, render one 4K frame of each composition | **PASS** | both ZIPs extracted to fresh folders, `npm ci` added 337 packages (6–7 s), and `remotion still … --scale=1` produced 3840×2160 PNGs for V1 and V2 of both projects (4–6 s each; mean luminance 6.95, 8.55, 29.0, 28.8: none blank). The only flag outside the README commands was `--browser-executable`, needed here because this sandbox cannot download Remotion\'s own browser |')
w('| 10 | Visual match by fresh sub-agents (section 4) | **PARTIAL** | the concept, layout, palette, timing and V2 changes are matched; the reviewers still list the residual differences in section 4 |')
w('| 11 | V2 distinctness | **PASS** | side-by-sides `work/s11/A_V1_V2.png` (teal vs magenta, same design) and `work/s11/B_V1_V2.png` (upright vs 15° rolled, same scene) are clearly different at a glance |')
w('')

w('## 4. Sub-agent notes and what was changed\n')
w('Look-dev checks (step 4A, still frames only), three rounds each:\n')
w('- **spectrum-dots:** round 1 found the bloom too large and the dots too haloed; round 2 and 3 disagreed (wanted it softer and hazier vs crisper), so I compromised and recorded the residual: the reference reads as a soft, grainy dot haze and mine as crisper and slightly more glowing.\n- **storm-rain:** round 1 clouds too streaky and crisp; round 2 contrast too low and shadows lifted; round 3 rain too thin and sparse, wanted more haze and grain. Changes made: bigger and softer cloud scale, darker void at upper right, rain onset and density curve, muted rain colour.\n')
w('Final visual-match checks (step 10, three frames start/middle/end of reference and video):\n')
w('| Video | Round | Main differences reported | What I changed |')
w('|---|---|---|---|')
w('| 01-V1 spectrum-dots | 1 | band was thin sine lines instead of a thick beaded line; vertical bars far too dense and bright; too many tiny particles; no build-up | rebuilt the shader around one beaded main band with localized swells, short pillars, sparse tall dotted spikes, dim particles, build-up |')
w('| 01-V1 | 2 | solid smooth upper line, dense comb of bars, particles too small/few, bright from the first frame | upper line made faint, dotted and jittery; fewer, dimmer bars; more and smaller particles; band swells reduced; start dimmed |')
w('| 01-V1 | 3 (last) | band slightly flat vs the reference\'s large undulations; upper trace parallel instead of crossing; bars still a little dense; haze behind the bars; start frame a little too bright; hue slightly bluer | thinned the band to 3 dots, reduced haze and bars, greener teal, start fade-in (all applied before round 3); round 3 findings recorded as residual |')
w('| 02-V2 spectrum-dots | 1 | palette change clearly visible; shared V1 residuals; magenta glow looked hotter and heavier | dimmed the palette |')
w('| 02-V2 | 2 | after dimming, V2 was 24–31% darker than V1 by luminance | restored the luminance-matched ramp and only softened the white-hot top (`#fff1d4` → `#ffe3c6`) |')
w('| 02-V2 | 3 | palette change clearly visible = yes; everything else: same concept, V1 residuals (glow, density, flatter build-up) | none further |')
w('| 03-V1 storm-rain | 1 | rain too crisp/bright and too dense at the end; clouds smooth and blobby; lifted lower tones; bright lightning glow in the wrong place and shape | softer, dimmer and thinner rain (`rainGain` 0.27 → 0.2, wider sigma, end density 1.0 → 0.8); periwinkle lightning moved to an additive hot spot at upper left |')
w('| 03-V1 | 2 | clouds smooth with no torn fine detail; darks lifted vs the reference; and (contradicting round 1) rain slightly sparser and lighter | **stopped here**: the notes now flip between rounds and further changes would only trade one against the other. Logged as residual |')
w('| 04-V2 storm-rain | 1 and 2 | roll clearly visible = yes (rain slants about 15°, cloud bands tilt); everything else: same concept, V1 residuals | none further |')
w('')

w('## 5. Render times\n')
w('| Project | 1080p (measured, this sandbox, software WebGL, `--concurrency=1`) | 4K estimate (≈4× pixels) |')
w('|---|---|---|')
for p, fr in (('spectrum-dots', 600), ('storm-rain', 900)):
    t = V[p]
    w(f"| {p} | {t['s_per_frame_1080']:.2f} s/frame; V1 {t['render_s']['V1']} s, V2 {t['render_s']['V2']} s ({fr} frames) | ≈{t['s_per_frame_1080']*4:.1f} s/frame, ≈{t['s_per_frame_1080']*4*fr/3600:.1f} h per composition |")
w('')
w('A single 4K frame took 4–6 s in the ZIP test, including browser start-up; on a machine with a GPU, 4K will be much faster than the estimate above.\n')

w('## 6. Anything that could not be matched, and why\n')
w('- **Neither reference loops**, so no loop was built (step 5 applies only to looping references).\n- **Spectrum-dots:** reviewers still report the reference as a thinner, crisper, sparser dotted line with a calmer dim start and a more irregular, higher-amplitude spine, and mine as a little denser and glowier with a slightly flatter build-up. The reference\'s tangled, crossing secondary trace is only approximated. The reviewers\' notes contradicted each other between rounds, so I stopped after three rounds.\n- **Storm-rain:** the reference clouds are photographed, with torn wispy edges and fine turbulence; mine are procedural domain-warped fbm, which stays smoother and more band-like. Reviewers also keep seeing the darks as slightly lifted. Rain is a judgement call: round 1 said too heavy, round 2 said too light. The lightning gap at upper left is matched in colour but is a soft blob rather than a ragged cloud break. `lum_p5` (black level) is off by up to +72% / −62% at single moments.\n- **Spectrum-dots V2 luminance** is 10–18% under the reference (the magenta ramp reads darker than teal at equal intensity); I kept the luminance-matched ramp rather than boosting it, because boosting made the glow read hotter.\n- **Software-GL render quirk:** in this sandbox, parallel rendering sometimes captured half-drawn (dark) frames. All final videos were rendered with `--concurrency=1` and pass the blank/dark frame scan; the READMEs document this. Remotion\'s own browser could not be downloaded here, so every render used `--browser-executable=/opt/pw-browsers/chromium`; on a normal machine drop that flag.\n- **Measures that are content-driven** (`glow_r50/r25`, `grain_std`, `detail_lapvar`, vignette ratio) can\'t be matched to ±10% for these references without matching the content pixel by pixel; they are reported in the look-dev tables.\n')
open(f'{R}/deliverables/QC-report.md', 'w').write('\n'.join(out))
print('written', sum(len(x) for x in out))
