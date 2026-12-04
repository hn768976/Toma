#!/usr/bin/env python3
"""qc-video.py — technical checks on a rendered MP4 (spec, duration, integrity, frame scan, contact sheet).

  qc-video.py VIDEO --ref REF.mp4 --frames 301 --sheet OUT.png [--json OUT.json]
"""
import argparse, json, subprocess
import numpy as np
from PIL import Image

def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries',
                          'stream=index,codec_type,codec_name,width,height,pix_fmt,r_frame_rate,nb_frames,duration',
                          '-show_entries', 'format=duration', '-of', 'json', path], capture_output=True, check=True).stdout
    return json.loads(out)

def frames(path, w=320, h=180):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vf', f'scale={w}:{h}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, h, w, 3).astype(np.float32)

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('video'); ap.add_argument('--ref'); ap.add_argument('--frames', type=int, default=301)
    ap.add_argument('--sheet'); ap.add_argument('--json')
    a = ap.parse_args()
    res = {}
    p = probe(a.video)
    vs = [s for s in p['streams'] if s['codec_type'] == 'video'][0]
    res['codec'] = vs['codec_name']; res['size'] = f"{vs['width']}x{vs['height']}"; res['pix_fmt'] = vs['pix_fmt']
    res['fps'] = vs['r_frame_rate']; res['nb_frames'] = int(vs['nb_frames']); res['duration'] = float(vs['duration'])
    res['audio_streams'] = sum(1 for s in p['streams'] if s['codec_type'] == 'audio')
    if a.ref:
        rp = probe(a.ref); res['ref_duration'] = float(rp['format']['duration'])
        res['duration_diff_s'] = round(res['duration'] - res['ref_duration'], 4)
    dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-f', 'null', '-'], capture_output=True)
    res['decode_errors'] = dec.stderr.decode().strip() or 'none'
    F = frames(a.video)
    res['decoded_frames'] = len(F)
    means = F.mean(axis=(1, 2, 3))
    diffs = np.abs(np.diff(F, axis=0)).mean(axis=(1, 2, 3))
    res['mean_brightness_min_max'] = [round(float(means.min()), 2), round(float(means.max()), 2)]
    res['black_frames(mean<2)'] = [int(i) for i in np.where(means < 2)[0]]
    # frozen: consecutive identical frames
    frozen = np.where(diffs < 0.02)[0]
    runs, cur = [], []
    for i in frozen:
        if cur and i == cur[-1] + 1: cur.append(int(i))
        else:
            if len(cur) >= 3: runs.append([cur[0], cur[-1] + 1])
            cur = [int(i)]
    if len(cur) >= 3: runs.append([cur[0], cur[-1] + 1])
    res['frozen_runs(>=4 identical frames)'] = runs
    jumps = np.abs(np.diff(means))
    res['max_brightness_jump'] = round(float(jumps.max()), 2)
    res['brightness_jumps>3'] = [int(i) + 1 for i in np.where(jumps > 3)[0]]
    if a.ref:
        R = frames(a.ref)
        rm = R.mean(axis=(1, 2, 3)); rj = np.abs(np.diff(rm))
        res['ref_brightness_jumps>3'] = [int(i) + 1 for i in np.where(rj > 3)[0]]
        res['ref_max_brightness_jump'] = round(float(rj.max()), 2)
    res['first_last_mean_absdiff'] = round(float(np.abs(F[0] - F[-1]).mean()), 3)
    if a.sheet:
        n = res['decoded_frames']; idx = list(range(0, n, 30))
        tiles = [Image.fromarray(F[i].astype(np.uint8)) for i in idx]
        cols = 4; rows = (len(tiles) + cols - 1) // cols
        sheet = Image.new('RGB', (cols * 320, rows * 180))
        for k, t in enumerate(tiles): sheet.paste(t, ((k % cols) * 320, (k // cols) * 180))
        sheet.save(a.sheet)
    s = json.dumps(res, indent=1)
    if a.json: open(a.json, 'w').write(s)
    print(s)
