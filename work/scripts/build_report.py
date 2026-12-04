#!/usr/bin/env python3
"""Assemble deliverables/QC-report.md and copy its images to deliverables/images/."""
import io, json, os, shutil, sys, contextlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEL = os.path.join(ROOT, 'deliverables')
IMG = os.path.join(DEL, 'images')
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
import qc_tables  # noqa: E402

os.makedirs(IMG, exist_ok=True)
R = lambda *p: os.path.join(ROOT, *p)
read = lambda *p: open(R(*p)).read()


def img(src, name):
    shutil.copy(R(*src.split('/')), os.path.join(IMG, name))
    return f'images/{name}'


times = {}
for line in open(R('out', 'render-times.txt')):
    k, v, _ = line.split()
    times[k] = float(v)
det = json.load(open(R('qc', 'determinism.json')))
seam = {v: json.load(open(R('qc', f'{v}-loopseam.json'))) for v in ('01-V1-diagonal-light', '02-V2-diagonal-light')}
zipt = read('qc', 'ziptest.md') if os.path.exists(R('qc', 'ziptest.md')) else '_(not run)_\n'

out = io.StringIO()
w = lambda s='': out.write(s + '\n')

w('# QC report: two references → four videos')
w()
w('| # | File | Reference | Version | Change |')
w('|---|---|---|---|---|')
w('| 01 | `01-V1-diagonal-light.mp4` | A | V1 | none, matches the reference |')
w('| 02 | `02-V2-diagonal-light.mp4` | A | V2 | **palette** (ultramarine → violet/magenta) |')
w('| 03 | `03-V1-data-globe.mp4` | B | V1 | none, matches the reference |')
w('| 04 | `04-V2-data-globe.mp4` | B | V2 | **camera angle** (tilted up to show the horizon) |')
w()
w('Each final is 1920×1080 H.264 (yuv420p, CRF 16, 30 fps), with no audio. They were rendered from the')
w('3840×2160 compositions at `--scale=0.5 --gl=angle`. The project ZIPs, `diagonal-light-project.zip` and')
w('`data-globe-project.zip`, hold the 4K compositions plus the commands to render them (see each README).')
w()
w('**Stack:**')
w('- Remotion 4.0.548, with React 19.')
w('- A: one raw WebGL 2 fragment shader.')
w('- B: three.js 0.178.0, with postprocessing 6.39.6.')
w()
w('All dependency versions are pinned exactly, with `package-lock.json` included.')
w('Remotion skills and threejs-skills were installed in each project for development. They are not shipped in')
w('the ZIPs. Step 5\'s determinism rules took precedence over them: no `useFrame` and no render loop.')
w('No MCP servers were used, and no AI-generated or stock assets. The only external asset is the IBM Plex Mono')
w('font (SIL OFL) in B.')
w()
w(read('QC-report-analysis.md').strip())
w()

# ---------------- checks
w('## 2. Checks (step 8)')
w()
buf = io.StringIO()
with contextlib.redirect_stdout(buf):
    print(qc_tables.checks_table())
w(buf.getvalue().strip())
w()
w('Look checks: for 02 and 04, the measures their intentional change affects are marked `skip` in section 3.2.')
w('- **02 (palette):** these are skipped:')
w('  - hue and saturation;')
w('  - luminance percentiles;')
w('  - regional contrast, vignette and detail.')
w('  A hue change remaps luminance across the ramp, so all of these move with it. Glow falloff, % near')
w('  white or black, and grain are still checked.')
w('- **04 (camera angle):** these are skipped:')
w('  - glow, contrast, vignette and detail, which depend on where the light pool sits in the frame;')
w('  - luminance p50 and p95, % near-black, and grain, which the empty sky above the new horizon changes. The')
w('    sky is about a quarter of the frame, and it becomes the flattest area the grain measure samples.')
w('  Hues, saturation, p1, p5, p99 and % near white are still checked.')
w()
w('**5 Loop (A only; B does not loop):**')
w()
w('| check | result |')
w('|---|---|')
a = det['A_loop_after_last_vs_f0']
w(f"| Frame 302 (one after the last), rendered on its own, vs frame 0 of the full render | **{'PASS' if a['pixels_identical'] else 'FAIL'}**: max pixel difference {a['max_abs_diff']}, same PNG hash `{a['file_hash_a']}` |")
for v, s in seam.items():
    w(f"| {v[:2]} encoded seam: last → first frame, mean abs change | **{'PASS' if s['seamless'] else 'FAIL'}**: {s['seam_last_to_first']:.3f}, vs a median frame-to-frame step of {s['median_step']:.3f} (max {s['max_step']:.3f}), on a 0–255 scale |")
w()
w('The light field is a Fourier series over the loop, and the grain is seeded by `frame mod 302`. So frame 302')
w('*is* frame 0, and the seam is no bigger than any other step.')
w()
w('**6 Determinism:** each frame was rendered cold, as a separate `remotion still` process, and compared with')
w('the same frame from a full sequence render (decoded RGBA pixels and file hash):')
w()
w('| frame | result |')
w('|---|---|')
for k, label in (('A_cold_vs_full_f151', 'A V1 frame 151, cold vs full 302-frame sequence'),
                 ('B_cold_vs_full_f161', 'B V1 frame 161, cold vs full sequence 0–161')):
    d = det[k]
    w(f"| {label} | **{'PASS' if d['pixels_identical'] and d['file_identical'] else 'FAIL'}**: max pixel difference {d['max_abs_diff']}, PNG hashes `{d['file_hash_a']}` = `{d['file_hash_b']}` |")
w()
w('**8 Banding** (levels ×4 views of the darkest, softest gradients; dither ±1/255 in both projects):')
w()
w(f"![01 levels x4]({img('qc/01-V1-diagonal-light-levels4-0.png', 'banding-01.png')}) ![02 levels x4]({img('qc/02-V2-diagonal-light-levels4-0.png', 'banding-02.png')})")
w(f"![03 levels x4]({img('qc/03-V1-data-globe-levels4-2.png', 'banding-03.png')}) ![04 levels x4]({img('qc/04-V2-data-globe-levels4-2.png', 'banding-04.png')})")
w()
w('No stepped bands are visible. In 01 the ×4 stretch shows only the soft contours of the measured light field,')
w('which have no hard steps. 02, 03 and 04 are clean.')
w()
w('**4 Frame scan contact sheets** (every 30 frames):')
w()
for v in ('01-V1-diagonal-light', '02-V2-diagonal-light', '03-V1-data-globe', '04-V2-data-globe'):
    w(f"- {v}: ![{v}]({img(f'qc/{v}-contact.png', f'contact-{v[:2]}.png')})")
w()
w('**Step 11: V1 / V2 distinctness** (the same moments side by side):')
w()
w(f"![A V1 vs V2]({img('qc/diagonal-light-v1-v2.png', 'v1-v2-diagonal-light.png')})")
w()
w(f"![B V1 vs V2]({img('qc/data-globe-v1-v2.png', 'v1-v2-data-globe.png')})")
w()
w('- **A:** ultramarine vs violet/magenta. The light, panels and motion are frame-for-frame the same. They')
w('  read as two colourways of one design, and nobody would mistake one for the other.')
w('- **B:** an immersive, frame-filling wall of code vs a globe with its curved horizon against dark space.')
w('  Glyphs, keywords, orbit lines, timing and finish are the same. The two are distinct at a glance in every')
w('  frame.')
w()

# ---------------- look
w('## 3. Look')
w()
w('### 3.1 Look-dev (step 4A)')
w()
w('`scripts/measure-look.py` measures 22 values per frame:')
w('- luminance percentiles;')
w('- % of pixels near white and near black;')
w('- mean saturation;')
w('- hue of shadows, mids and highlights;')
w('- glow falloff radius;')
w('- local contrast in five regions;')
w('- grain (high-pass std in flat blocks at 600 px);')
w('- detail (Laplacian variance);')
w('- vignette (corner/centre luminance).')
w()
w('A measure passes within ±10%, or ±10° for hues. Near-zero values use an absolute floor instead: 0.01 for luminance')
w('values, 0.5 points for pixel percentages. The LookDev stills were rendered and round-tripped through the final')
w('H.264 settings, then measured against the same moments of the reference. Three moments were used per')
w('project. The stock watermark region is excluded in A.')
w()
w('**diagonal-light: 21 of 22 pass**')
w()
w(read('diagonal-light', 'lookdev', 'table.md').strip())
w()
for m in ('start', 'middle', 'peak'):
    w(f"![A {m}]({img(f'diagonal-light/lookdev/compare-{m}.png', f'lookdev-A-compare-{m}.png')})")
w()
w('**data-globe: 17 of 22 pass**')
w()
w(read('data-globe', 'lookdev', 'table.md').strip())
w()
for m in ('start', 'middle', 'peak'):
    w(f"![B {m}]({img(f'data-globe/lookdev/compare-{m}.png', f'lookdev-B-compare-{m}.png')})")
w()
w('Compare images show reference | ours | difference.')
w()
w('### 3.2 Look over time in the final videos (step 8 check 7)')
w()
w('This is the mean of 5 frames, at 0, 25, 50, 75 and 97% of each clip.')
w()
w('**diagonal-light**')
w()
w(qc_tables.look_table('A'))
w()
w('**data-globe**')
w()
w(qc_tables.look_table('B'))
w()

# ---------------- agents
w(read('QC-report-agents.md').strip())
w()

# ---------------- zip test
w('## 5. ZIP test (step 8 check 9)')
w()
w(zipt.strip())
w()

# ---------------- render times
w('## 6. Render times')
w()
w('The machine was a 4-vCPU cloud container with no GPU: WebGL ran in SwiftShader (software) through ANGLE.')
w('The 4K estimates are ×4 pixels and scale roughly linearly in software rendering.')
w()
w('| video | frames | 1080p measured | per frame | 4K estimate |')
w('|---|---|---|---|---|')
for v, n in (('01-V1-diagonal-light', 302), ('02-V2-diagonal-light', 302), ('03-V1-data-globe', 322), ('04-V2-data-globe', 322)):
    t = times[v]
    w(f'| {v} | {n} | {t:.0f} s ({t / 60:.1f} min) | {t / n:.2f} s | ~{4 * t / 60:.0f} min ({4 * t / n:.1f} s/frame) |')
w()
w('Some checks (verify runs and stills) ran alongside the 04 render, so its time may be slightly high.')
w()

# ---------------- unmatched
w(read('QC-report-unmatched.md').strip())
w()

open(os.path.join(DEL, 'QC-report.md'), 'w').write(out.getvalue())
print('wrote', os.path.join(DEL, 'QC-report.md'))
