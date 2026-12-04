# Render times

| video | 1080p (`--scale=0.5`), measured | 4K (`--scale=1`), estimated |
|---|---|---|
| `03-V1-ticker-table.mp4` | 4 min 52 s (0.97 s/frame) | about 16 min 49 s |
| `04-V2-ticker-table.mp4` | 5 min 04 s (1.01 s/frame) | about 17 min 30 s |

- **Machine.** A 4-core Linux cloud container with no GPU. WebGL ran in software, through
  Chromium's ANGLE/SwiftShader path (`--gl=angle`).
- **1080p.** Wall-clock times of the delivered finals, rendered with the exact command in the
  README, including bundling and encoding.
- **4K estimate.** Frames 0–29 of V1 were rendered on the same machine at both scales: 33 s at
  1080p and 114 s at 4K, a ratio of 3.45. Each 1080p time above is multiplied by that ratio.
- **With a GPU.** On a desktop machine with a GPU (`--gl=angle` on a real GPU, or `--gl=vulkan`)
  expect both to be several times faster.
