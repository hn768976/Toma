#!/usr/bin/env python3
"""verify-video.py <video.mp4> <expected_frames> <ref_duration_s> <outdir>
Checks: specs (ffprobe), full decode, per-frame scan (blank frames, frozen runs, brightness jumps), contact sheet (1 frame/s)."""
import sys, json, subprocess, numpy as np, os
v, nframes, refdur, out = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
os.makedirs(out, exist_ok=True)
res = {'file': os.path.basename(v)}
pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', v], capture_output=True, text=True).stdout)
vs = [s for s in pr['streams'] if s['codec_type'] == 'video']; au = [s for s in pr['streams'] if s['codec_type'] == 'audio']
s = vs[0]
cnt = int(subprocess.run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', v], capture_output=True, text=True).stdout.strip())
res.update(width=s['width'], height=s['height'], codec=s['codec_name'], pix_fmt=s['pix_fmt'], fps=s['r_frame_rate'], frames=cnt,
           duration=float(pr['format']['duration']), audio_streams=len(au), ref_duration=refdur,
           duration_diff_s=float(pr['format']['duration']) - refdur)
res['spec_ok'] = (s['width'], s['height'], s['codec_name'], s['pix_fmt'], s['r_frame_rate'], cnt, len(au)) == (1920, 1080, 'h264', 'yuv420p', '30/1', nframes, 0) and abs(res['duration_diff_s']) <= 1 / 30 + 1e-6
dec = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-f', 'null', '-'], capture_output=True, text=True)
res['decode_errors'] = dec.stderr.strip()[:300]
# per-frame scan at 480x270 gray
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', v, '-vf', 'scale=480:270:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
F = np.frombuffer(raw, np.uint8).reshape(-1, 270, 480).astype(np.float32)
mean = F.reshape(len(F), -1).mean(1)
diff = np.abs(np.diff(F, axis=0)).reshape(len(F) - 1, -1).mean(1)
res['mean_min'], res['mean_max'] = float(mean.min()), float(mean.max())
res['blank_frames'] = int((mean < 0.05).sum())
res['frozen_frames'] = int((diff < 0.005).sum())
jump = np.abs(np.diff(mean)); rel = jump / np.maximum(mean[:-1], 0.5)
res['max_mean_jump'] = float(jump.max()); res['max_rel_jump'] = float(rel.max()); res['max_rel_jump_frame'] = int(rel.argmax())
res['diff_mean'], res['diff_max'] = float(diff.mean()), float(diff.max())
np.save(os.path.join(out, os.path.basename(v) + '.means.npy'), mean)
json.dump(res, open(os.path.join(out, os.path.basename(v) + '.json'), 'w'), indent=1)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-vf', 'fps=1,scale=320:-1,tile=6x5', '-frames:v', '1', os.path.join(out, os.path.basename(v) + '.sheet.png')])
print(json.dumps(res, indent=1))
