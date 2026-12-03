#!/usr/bin/env python3
"""Step 8 checks for one rendered video.

verify.py VIDEO --ref REF --frames N --out DIR [--other OTHER_VIDEO] [--hold-max K]

Writes DIR/<name>-verify.json, a contact sheet (1 fps), banding stretch image and
prints a pass/fail table. Needs ffmpeg/ffprobe, numpy, Pillow.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
import importlib.util
_spec = importlib.util.spec_from_file_location('ml', os.path.join(os.path.dirname(__file__), 'measure-look.py'))
ml = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(ml)


def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def frames_gray(path, w=192, h=108):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32)
    return a


def frame_full(path, idx):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'select=eq(n\\,{idx})', '-frames:v', '1',
                          '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(1080, 1920, 3)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video'); ap.add_argument('--ref', required=True); ap.add_argument('--frames', type=int, required=True)
    ap.add_argument('--out', required=True); ap.add_argument('--other'); ap.add_argument('--hold-max', type=int, default=1)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    name = os.path.splitext(os.path.basename(a.video))[0]
    res, checks = {}, []

    def check(label, ok, value):
        checks.append({'check': label, 'pass': bool(ok), 'value': value})

    # 1. specs
    p = probe(a.video)
    v = [s for s in p['streams'] if s['codec_type'] == 'video'][0]
    audio = [s for s in p['streams'] if s['codec_type'] == 'audio']
    check('resolution 1920x1080', (v['width'], v['height']) == (1920, 1080), f"{v['width']}x{v['height']}")
    check('codec h264', v['codec_name'] == 'h264', v['codec_name'])
    check('pixel format yuv420p', v['pix_fmt'] == 'yuv420p', v['pix_fmt'])
    check('frame rate 30/1', v['r_frame_rate'] == '30/1', v['r_frame_rate'])
    check(f'frame count {a.frames}', int(v['nb_read_frames']) == a.frames, v['nb_read_frames'])
    check('no audio stream', not audio, f'{len(audio)} audio streams')
    dur = float(p['format']['duration'])
    rdur = float(probe(a.ref)['format']['duration'])
    check('duration within 1 frame of reference', abs(dur - rdur) <= 1 / 30 + 1e-6, f'{dur:.3f}s vs ref {rdur:.3f}s (diff {dur - rdur:+.3f}s)')

    # 2. full decode
    dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-f', 'null', '-'], capture_output=True, text=True)
    check('full decode, no errors', dec.returncode == 0 and not dec.stderr.strip(), dec.stderr.strip()[:200] or 'clean')

    # 3. frame scan
    f = frames_gray(a.video)
    lum = f.mean(axis=3)
    means = lum.mean(axis=(1, 2)); stds = lum.std(axis=(1, 2))
    blank = int(np.sum(stds < 1.0))
    check('no blank frames', blank == 0, f'{blank} frames with std<1')
    diffs = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2, 3))
    run, longest = 1, 1
    for d in diffs:
        run = run + 1 if d < 0.05 else 1
        longest = max(longest, run)
    check(f'no frozen runs (longest identical run <= {a.hold_max})', longest <= a.hold_max, f'longest run {longest} frames')
    jumps = np.abs(np.diff(means))
    rf = frames_gray(a.ref); rjumps = np.abs(np.diff(rf.mean(axis=(1, 2, 3))))
    lim = max(2.0, 1.5 * float(np.percentile(rjumps, 99.5)))
    check('no flicker (mean-luma jump <= 1.5x reference p99.5)', jumps.max() <= lim,
          f'max jump {jumps.max():.2f} levels, limit {lim:.2f} (ref max {rjumps.max():.2f})')
    res['luma_mean_range'] = [float(means.min()), float(means.max())]

    # 4. loop seam: last -> first frame difference vs typical neighbour difference
    seam = float(np.abs(f[-1] - f[0]).mean())
    typ = float(np.median(diffs)); p95 = float(np.percentile(diffs, 95))
    mx = float(diffs.max())
    check('loop seam (last->first diff no larger than a normal frame step)', seam <= max(mx, 0.05) * 1.05,
          f'seam {seam:.3f}, neighbour median {typ:.3f}, p95 {p95:.3f}, max {mx:.3f}')

    # 5. contact sheet, 1 fps
    idx = list(range(0, a.frames, 30))
    thumbs = [Image.fromarray(f[i].astype(np.uint8)) for i in idx]
    cols = 7; rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 192, rows * 108), 'black')
    for k, t in enumerate(thumbs):
        sheet.paste(t, ((k % cols) * 192, (k // cols) * 108))
    sheet = sheet.resize((cols * 384, rows * 216), Image.NEAREST)
    sheet.save(os.path.join(a.out, f'{name}-contact.png'))

    # 6. look over time: 5 frames vs reference at the same times
    times = [round(a.frames / 30 * k / 5 + 0.3, 2) for k in range(5)]
    look = []
    for t in times:
        mo = ml.measure(ml.video_frame(a.video, t)); mr = ml.measure(ml.video_frame(a.ref, t))
        look.append({'t': t, 'ours': mo, 'ref': mr})
    res['look_over_time'] = look

    # 7. banding: stretch levels x4 around the median of a mid frame; count empty histogram bins
    mid = frame_full(a.video, a.frames // 2).astype(np.float32)
    L = mid.mean(axis=2)
    med = np.median(L)
    st = np.clip((mid - med) * 4 + 128, 0, 255).astype(np.uint8)
    Image.fromarray(st).save(os.path.join(a.out, f'{name}-banding-x4.png'))
    # banding metric: in smooth regions, fraction of 1-level steps that form long flat plateaus
    gy = np.abs(np.diff(L, axis=0))[:, :-1]; gx = np.abs(np.diff(L, axis=1))[:-1, :]
    smooth = (gy + gx) < 1.5
    plateau = float(smooth.mean())
    hist = np.bincount(mid[..., 1].astype(int).ravel(), minlength=256)
    G = mid[..., 1].ravel()
    lo, hi = int(np.percentile(G, 0.5)), int(np.percentile(G, 99.5))
    gaps = int(np.sum(hist[lo:hi + 1] == 0))
    check('banding: no empty levels inside p0.5-p99.5', gaps == 0, f'{gaps} empty levels in {lo}..{hi}; flat-pixel share {plateau:.2f}')

    # 8. distinct from the other version
    if a.other:
        g = frames_gray(a.other)
        n = min(len(g), len(f))
        dmean = float(np.abs(g[:n:30] - f[:n:30]).mean())
        check('V1 and V2 distinct at a glance (mean diff > 8 levels)', dmean > 8, f'mean abs diff {dmean:.1f} levels')

    res['checks'] = checks
    json.dump(res, open(os.path.join(a.out, f'{name}-verify.json'), 'w'), indent=1)
    for c in checks:
        print(f"{'PASS' if c['pass'] else 'FAIL'}  {c['check']:<58} {c['value']}")


if __name__ == '__main__':
    main()
