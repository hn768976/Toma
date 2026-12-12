#!/usr/bin/env python3
"""package.py : writes README.md into each project and builds <name>-project.zip (no node_modules/.git/out/refs)."""
import os, sys, zipfile, json
ROOT = '/home/user/Toma/two-refs'
t = json.load(open(f'{ROOT}/work/timings.json'))  # per-frame seconds measured at 1080p
tpl = open(f'{ROOT}/scripts/readme-template.md').read()
PROJ = {
 'spectrum-dots': dict(frames=600, seconds=20, scene='SpectrumScene',
   v2='the colour palette (teal → violet / magenta / amber; same ramp structure, same intensities)',
   why='The reference is a flat, single-hue light graphic on pure black, so there is no depth or scene for a camera change to act on; the colour ramp is the one thing that visibly changes the whole piece at a glance while leaving the dot-matrix design, timing and brightness structure identical.',
   table='| Colours (the two palettes: `teal` = V1, `ember` = V2) | `src/config.ts` → `PALETTES` |\n| Column count / pitch, centre line, particle density | `src/config.ts` → `GEOMETRY` |\n| Timing (brightness step at 9.87 s, drop at 19.8 s, fade-in) | `src/config.ts` → `TIMING` |'),
 'storm-rain': dict(frames=900, seconds=30, scene='StormScene',
   v2='the camera angle (a 15° roll / dutch angle; rain falls along the tilted axis)',
   why='The reference is a full-frame cloud-and-rain scene whose blue night palette is part of what makes it read as a storm, so recolouring would weaken it; a rolled camera keeps the physical look and changes the composition and the rain direction clearly at a glance.',
   table='| Colours (cloud ramp, rain colour) | `src/config.ts` → `CLOUD_RAMP`, `RAIN_COLOR` |\n| Light behind the clouds and its timing (keyframes in seconds) | `src/config.ts` → `LIGHTS`, `HOT` |\n| Wind speed | `src/config.ts` → `WIND` |\n| Rain: layers, streak size/speed, density over time | `src/config.ts` → `RAIN` |\n| Camera roll for V1/V2 | `src/config.ts` → `CAMERA` |'),
}
for name, p in PROJ.items():
    tm = t[name]
    s = tpl
    for k, v in {'NAME': name, 'FRAMES': p['frames'], 'SECONDS': p['seconds'], 'V2_CHANGE': p['v2'], 'V2_WHY': p['why'], 'TABLE': p['table'], 'SCENE': p['scene'],
                 'T1080': f"{tm['s_per_frame_1080']:.2f} s", 'T4K': f"≈{tm['s_per_frame_1080']*4:.1f} s", 'T4KTOTAL': f"≈{tm['s_per_frame_1080']*4*p['frames']/3600:.1f} h"}.items():
        s = s.replace('{{' + k + '}}', str(v))
    open(f'{ROOT}/{name}/README.md', 'w').write(s)
    z = f'{ROOT}/deliverables/{name}-project.zip'
    if os.path.exists(z): os.remove(z)
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for dp, dn, fn in os.walk(f'{ROOT}/{name}'):
            dn[:] = [d for d in dn if d not in ('node_modules', '.git', 'out', 'dist', 'build')]
            for f in fn:
                if f.endswith('.mp4') or f == '.DS_Store': continue
                full = os.path.join(dp, f)
                zf.write(full, os.path.join(name, os.path.relpath(full, f'{ROOT}/{name}')))
    print(z, os.path.getsize(z) // 1024, 'KB')
