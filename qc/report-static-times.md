
## 7. Render times

Machine: 4-core Intel Xeon 2.1 GHz cloud container, 15 GB RAM, **no GPU** (software WebGL through
ANGLE/SwiftShader), `--concurrency=1`. 1080p times are the measured wall-clock times of the final
renders (run one after another, nothing else on the machine), including PNG frame capture and
H.264 encoding. 4K is estimated: one 4K frame and a run of four consecutive 4K frames were
rendered per project, and the difference gives the per-frame cost.

| video | 1080p, whole clip (measured) | 1080p per frame | 4K per frame (estimated) | 4K whole clip (estimated) |
|---|---|---|---|---|
| 01-V1-conveyor-parcels | 1907 s (31.8 min) | 6.1 s | 21 s render + encode ≈ 21-24 s | ≈ 2 h |
| 02-V2-conveyor-parcels | 1955 s (32.6 min) | 6.2 s | as 01 | ≈ 2 h |
| 03-V1-mars-dome | 1120 s (18.7 min) | 3.6 s | 5.2 s render + encode ≈ 6-8 s | ≈ 35-40 min |
| 04-V2-mars-dome | 1137 s (19.0 min) | 3.7 s | as 03 | ≈ 35-40 min |

The first frame of any render compiles every shader: 52-56 s at 1080p and 205-232 s at 4K on this
machine (included in the totals above). Measured 4K samples: conveyor 232.4 s for one frame and
295.3 s for four (21.0 s per further frame); Mars 205.1 s and 220.8 s (5.2 s per further frame).
The Mars scene is bound by geometry rather than pixels, which is why it scales so little with
resolution. A machine with a GPU would be faster by an order of magnitude or more.
