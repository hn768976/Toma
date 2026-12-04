**How each check was run** (scripts are in `work/qc/` in the repository):

- **Specs, decode and frame scans:** `verify.py`. It runs ffprobe with `-count_frames` and a full
  `ffmpeg -v error … -f null -` decode, then scans every frame at 240×135 for blank frames, frozen runs and
  flicker. It also saves a 12-frame contact sheet and a mid-frame image with levels ×4 for banding.
  - Banding is counted as flat dark 16×16 blocks (one code value, luma 4–60) whose neighbouring flat block has a
    different level. There were none, and the levels ×4 images show smooth gradients with no seams and no
    aliasing on the grid or hoops.
  - Pure black: the oil-drums background and the gaps between drums are exact `#000000` (the dither and grain
    are masked out below luma 0.012). For data-hud, the reference void is a dark navy (`#090512`). Ours is a darker indigo-black
    (`#04020a`), which is why `lum_p1` and `lum_p5` read about 90% low.
- **Loop (oil-drums):** the `LoopCheck-oil-drums` composition has 511 frames. Its frame 510 was rendered with
  `remotion still` and compared byte for byte with frame 0.
  - The first check failed: max difference 4 code values, because the grain and dither hash used
    `frame % 997`.
  - **Fixed:** the grain now repeats with the loop (`frame % 510`). Frames 0–509 are bit-identical to before,
    so no re-render was needed for that fix, and frame 510 now equals frame 0 exactly.
- **Determinism:** `determinism.sh`.
  - A cold `remotion still` of the middle frame was rendered twice, each in a fresh browser.
  - The same frame was also rendered as the last of a 12-frame sequence render, so it carries any state from
    earlier frames.
  - All three PNGs are byte-identical. The cold frame matches the delivered MP4 frame at 42–44 dB PSNR; the
    remaining difference is H.264 CRF 16, which cannot be byte-identical.
- **ZIP test (step 8.9):** each ZIP was extracted into a fresh empty folder, then `npm ci` and `tsc --noEmit`
  were run, and one **3840×2160** frame of every composition was rendered with the README's `remotion still`
  command.

| ZIP | Files | `npm ci` | Compositions rendered at 4K | Result |
|---|---|---|---|---|
| oil-drums-project.zip | 34 (273 KB) | 363 packages, 7 s | V1, V2, LookDev, LoopCheck: 3840×2160 each, 11–13 s per still including bundling | **pass** |
| data-hud-project.zip | 34 (282 KB) | 363 packages, 5 s | V1, V2, LookDev: 3840×2160 each, 12–13 s per still including bundling | **pass** |

The only extra flag was `--browser-executable`. This container cannot reach Remotion's Chrome download host,
so renders used the pre-installed Chromium headless shell. The README documents that flag.

**Render times (1080p, measured, `--scale=0.5`)**

| Video | Final render | Per frame | Notes |
|---|---|---|---|
| 01-V1-oil-drums | 721 s | 1.41 s | ran alongside the HUD render; an earlier pass with lighter load took 637 s (1.25 s/frame) |
| 02-V2-oil-drums | 1000 s | 1.96 s | ran alongside the HUD render; an earlier pass with lighter load took 890 s (1.75 s/frame). The oblique view shows about 40% more drums. |
| 03-V1-data-hud | 605 s | 1.01 s | mostly alone (only light QC scripts ran alongside) |
| 04-V2-data-hud | 609 s | 1.02 s | mostly alone |

For 4K (`--scale=1`), multiply by about 4: four times the pixels, and all passes scale with pixel count. That
gives about 4–8 s per frame in this container: about 40 min for each HUD video and 50–65 min for each drum video. A machine with a GPU will be much
faster. In the ZIP test, single 4K stills took 11–15 s including about 6 s of bundling and browser start.
