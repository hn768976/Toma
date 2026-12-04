#!/usr/bin/env python3
"""Step 8 technical checks for one final video against its reference.

usage: verify.py <video.mp4> <reference.mp4> <expected_frames> <outdir> [--skip hue_shadow,hue_mid,hue_high]
                 [--exclude x0,y0,x1,y1]

Writes <outdir>/<name>-checks.json, a contact sheet (1 frame/s), a 5-frame look table and
levels-x4 banding views.
"""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))


def sh(cmd, **kw):
    return subprocess.run(cmd, check=True, capture_output=True, text=True, **kw).stdout


def probe(path):
    j = json.loads(sh(['ffprobe', '-v', 'error', '-count_frames', '-show_streams', '-show_format', '-of', 'json', path]))
    v = [s for s in j['streams'] if s['codec_type'] == 'video'][0]
    a = [s for s in j['streams'] if s['codec_type'] == 'audio']
    return dict(width=v['width'], height=v['height'], codec=v['codec_name'], pix_fmt=v['pix_fmt'],
                r_frame_rate=v['r_frame_rate'], avg_frame_rate=v['avg_frame_rate'],
                frames=int(v['nb_read_frames']), duration=float(j['format']['duration']), audio_streams=len(a))


def decode_small(path, w=160, h=90):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={w}:{h}:flags=area', '-f', 'rawvideo',
                          '-pix_fmt', 'rgb24', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32) / 255


def frame_png(path, t, out, fps=None, index=None):
    sel = ['-vf', f'select=eq(n\\,{index})', '-vsync', '0'] if index is not None else []
    pre = [] if index is not None else ['-ss', f'{t:.4f}']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *pre, '-i', path, *sel, '-frames:v', '1', out], check=True)


def main():
    args = sys.argv[1:]
    skip = ''
    exclude = ''
    if '--skip' in args:
        i = args.index('--skip'); skip = args[i + 1]; del args[i:i + 2]
    if '--exclude' in args:
        i = args.index('--exclude'); exclude = args[i + 1]; del args[i:i + 2]
    video, ref, expected, outdir = args[0], args[1], int(args[2]), args[3]
    os.makedirs(outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(video))[0]
    res = {'video': os.path.basename(video)}

    # 1-2 specs and duration
    p = probe(video); rp = probe(ref)
    res['specs'] = p
    res['ref'] = dict(duration=rp['duration'], frames=rp['frames'], fps=rp['r_frame_rate'])
    res['check1_specs'] = (p['width'] == 1920 and p['height'] == 1080 and p['codec'] == 'h264' and p['pix_fmt'] == 'yuv420p'
                           and p['r_frame_rate'] == '30/1' and p['frames'] == expected and p['audio_streams'] == 0)
    res['duration_diff_s'] = p['duration'] - rp['duration']
    res['check2_duration'] = abs(p['frames'] / 30 - rp['duration']) < 1 / 30

    # 3 integrity
    err = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-f', 'null', '-'], capture_output=True, text=True).stderr
    res['decode_errors'] = err.strip()
    res['check3_integrity'] = err.strip() == ''

    # 4 frame scan
    fr = decode_small(video)
    lum = (fr @ np.array([0.2126, 0.7152, 0.0722], np.float32))
    means = lum.mean(axis=(1, 2))
    diffs = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2, 3))
    jumps = np.abs(np.diff(means))
    black = np.where(means < 0.01)[0].tolist()
    frozen = np.where(diffs < 1e-5)[0].tolist()
    res['frame_scan'] = dict(mean_lum_min=float(means.min()), mean_lum_max=float(means.max()),
                             black_frames=black, identical_consecutive=frozen,
                             max_mean_jump=float(jumps.max()), median_mean_jump=float(np.median(jumps)),
                             max_motion=float(diffs.max()), min_motion=float(diffs.min()), median_motion=float(np.median(diffs)))
    res['check4_frames'] = (not black and len(frozen) == 0 and jumps.max() < 0.02)
    # contact sheet: one frame per second
    n = len(fr)
    idx = list(range(0, n, 30))
    big = decode_small(video, 384, 216)
    cols = 4
    rows = (len(idx) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * 388, rows * 220), (255, 255, 255))
    for k, i in enumerate(idx):
        im = Image.fromarray((big[i] * 255).astype(np.uint8))
        sheet.paste(im, ((k % cols) * 388, (k // cols) * 220))
    sheet.save(os.path.join(outdir, f'{name}-contact.png'))
    np.savetxt(os.path.join(outdir, f'{name}-meanlum.txt'), means, fmt='%.5f')

    # 7 look over time: 5 frames at the same times in video and reference
    times = [0.0, 0.25, 0.5, 0.75, 0.97]
    vf, rf = [], []
    rfps = eval(rp['r_frame_rate'])
    for k, t in enumerate(times):
        vi = min(int(round(t * (expected - 1))), expected - 1)
        ri = min(int(round(vi / 30 * rfps)), rp['frames'] - 1)
        a = os.path.join(outdir, f'{name}-look{k}.png'); b = os.path.join(outdir, f'{name}-ref{k}.png')
        frame_png(video, 0, a, index=vi); frame_png(ref, 0, b, index=ri)
        vf.append(a); rf.append(b)
    m = os.path.join(HERE, 'measure-look.py')
    ex = ['--exclude', exclude] if exclude else []
    sh(['python3', m, *rf, '--width', '600', *ex, '--json', os.path.join(outdir, f'{name}-ref-look.json')])
    sh(['python3', m, *vf, '--width', '600', *ex, '--json', os.path.join(outdir, f'{name}-look.json')])
    table = sh(['python3', m, '--compare', os.path.join(outdir, f'{name}-ref-look.json'), os.path.join(outdir, f'{name}-look.json'),
                '--skip', skip])
    open(os.path.join(outdir, f'{name}-look-table.md'), 'w').write(table)
    res['look_fails'] = [l.split('|')[1].strip() for l in table.splitlines() if 'FAIL' in l]
    # per-frame tables (look stays within target throughout)
    per = []
    for k in range(len(times)):
        sh(['python3', m, rf[k], '--width', '600', *ex, '--json', '/tmp/_r.json'])
        sh(['python3', m, vf[k], '--width', '600', *ex, '--json', '/tmp/_v.json'])
        t = sh(['python3', m, '--compare', '/tmp/_r.json', '/tmp/_v.json', '--skip', skip])
        per.append([l.split('|')[1].strip() for l in t.splitlines() if 'FAIL' in l])
    res['look_fails_per_frame'] = per

    # 8 banding: levels x4 on the darkest/softest frame regions
    for k in (0, 2):
        im = np.asarray(Image.open(vf[k]).convert('RGB')).astype(np.float32)
        lo = np.percentile(im, 1)
        st = np.clip((im - lo) * 4, 0, 255).astype(np.uint8)
        Image.fromarray(st).save(os.path.join(outdir, f'{name}-levels4-{k}.png'))

    res = json.loads(json.dumps(res, default=lambda o: o.item() if hasattr(o, 'item') else str(o)))
    json.dump(res, open(os.path.join(outdir, f'{name}-checks.json'), 'w'), indent=1)
    print(json.dumps({k: v for k, v in res.items() if k.startswith('check') or k in ('look_fails', 'duration_diff_s')}))


if __name__ == '__main__':
    main()
