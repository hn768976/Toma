# Render times

| video | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `01-V1-hud-tunnel.mp4` | 4 min 47 s (0.95 s/frame) | about 18 min 52 s |
| `02-V2-hud-tunnel.mp4` | 4 min 46 s (0.95 s/frame) | about 18 min 48 s |

- **Machine.** A 4-core Linux cloud container with no GPU. WebGL ran in software, through
  Chromium's ANGLE/SwiftShader path (`--gl=angle`).
- **1080p.** Wall-clock times of the delivered finals, rendered with the exact command in the
  README, including bundling and encoding.
- **4K estimate.** Frames 0–29 of V1 were rendered on the same machine at both scales: 35 s at
  1080p and 138 s at 4K, a ratio of 3.94. Each 1080p time above is multiplied by that ratio.
- **With a GPU.** On a desktop machine with a GPU (`--gl=angle` on a real GPU, or `--gl=vulkan`)
  expect both to be several times faster.
