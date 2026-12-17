| Check | 01-V1-cyber-alert-windows | 02-V2-cyber-alert-windows | 03-V1-coin-growth-arrows | 04-V2-coin-growth-arrows |
|---|---|---|---|---|
| Resolution | pass 1920×1080 | pass 1920×1080 | pass 1920×1080 | pass 1920×1080 |
| Codec / pixel format | pass h264 yuv420p | pass h264 yuv420p | pass h264 yuv420p | pass h264 yuv420p |
| Frame rate | pass 30/1 | pass 30/1 | pass 30/1 | pass 30/1 |
| Frame count | pass 360 (expected 360) | pass 360 (expected 360) | pass 300 (expected 300) | pass 300 (expected 300) |
| Duration vs reference | pass 12.000 s vs 12.000 s (Δ +0.000 s) | pass 12.000 s vs 12.000 s (Δ +0.000 s) | pass 10.000 s vs 10.000 s (Δ +0.000 s) | pass 10.000 s vs 10.000 s (Δ +0.000 s) |
| Audio streams | pass 0 | pass 0 | pass 0 | pass 0 |
| Full decode (ffmpeg -v error) | pass no errors | pass no errors | pass no errors | pass no errors |
| Black / blank frames | pass 0 (min mean lum 0.3369) | pass 0 (min mean lum 0.2842) | pass 0 (min mean lum 0.1309) | pass 0 (min mean lum 0.0724) |
| Frozen runs (≥3 identical frames) | pass 0 | pass 0 | pass 0 | pass 0 |
| Flicker (frame-to-frame mean-lum jump > 0.03) | pass max 0.0164 at f32 | pass max 0.006 at f43 | pass max 0.0025 at f37 | pass max 0.0029 at f37 |
| Determinism (cold frame vs warm sequence) | pass frame 180: max diff 0 | pass frame 180: max diff 0 | pass frame 150: max diff 0 | pass frame 150: max diff 0 |
