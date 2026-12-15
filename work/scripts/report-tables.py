#!/usr/bin/env python3
import json
Q='/home/user/Toma/work/qc'
vids=[('01-V1-robot-holotable','A'),('02-V2-robot-holotable','A'),('03-V1-microbe-drift','B'),('04-V2-microbe-drift','B')]
out=[]
# look tables
keys=["lum_p1","lum_p5","lum_p50","lum_p95","lum_p99","pct_above_90","pct_below_5","mean_sat","hue_shadows","hue_mids","hue_highs","glow_r50","glow_r25","glow_r10","contrast_top","contrast_mid","contrast_bottom","haze_ratio_far_near","grain_std","detail_lapvar","vignette_corner_center"]
for ref in 'AB':
    vs=[v for v,r in vids if r==ref]
    looks={v:json.load(open(f'{Q}/look-{v[:2]}.json'))['avg'] for v in vs}
    hdr='| measure | reference | '+' | '.join(f'{v} (diff)' for v in vs)+' |'
    out.append(f'\n#### Look table, reference {ref} (average of 5 frames across the clip)\n\n'+hdr+'\n|'+'---|'*(2+len(vs)))
    for k in keys:
        r=looks[vs[0]][k]['ref']
        cells=[]
        for v in vs:
            d=looks[v][k]
            cells.append(f"{d['ours']:.3f} ({d['diff']:+.1f}{'°' if d['unit']=='deg' else '%'})")
        out.append(f'| {k} | {r:.3f} | '+' | '.join(cells)+' |')
# tech table
out.append('\n#### Technical checks (step 8A)\n\n| video | res | codec | pix_fmt | fps | frames (ref) | duration s (ref) | audio | decode errors | black frames | frozen pairs | max luma jump (0-255) | min inter-frame diff |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for v,r in vids:
    d=json.load(open(f'{Q}/tech-{v}.json')); a=d['video']; rf=d['ref']; s=d['scan']
    out.append(f"| {v} | {a['width']}×{a['height']} | {a['codec']} | {a['pix_fmt']} | {a['r_frame_rate']} | {a['frames']} ({rf['frames']}) | {a['duration']:.4f} ({rf['duration']:.4f}) | {a['audio_streams']} | {'none' if not d['decode_errors'] else d['decode_errors']} | {s['black_frames']} | {s['frozen_pairs(diff<0.05)']} | {s['max_brightness_jump']:.2f} | {s['min_interframe_diff']:.2f} |")
print('\n'.join(out))
