import os, re
R = "/home/user/Toma"; rd = lambda p: open(os.path.join(R, p)).read().strip()
rep = rd("deliverables/QC-report.md")

lookdev = rd("work/qc/lookdev-B.md") + "\n\nImages: `fluted-glass/lookdev/compare-frame000.png`, `compare-frame075.png`, `compare-frame120.png`.\n\n" + \
    rd("work/qc/lookdev-A.md") + "\n\nImages: `iridescent-bubble/lookdev/compare-frame000.png`, `compare-frame210.png`, `compare-frame360.png` " \
    "(the reference's watermark area is excluded from the bubble measures).\n\n" \
    "Three look-check rounds by a fresh sub-agent were run per project (notes in section 4). Fluted-glass ended at 19–22 of 23 " \
    "measures within tolerance per moment during look-dev, 19/20/20 on the final look (the small drop is the panel streaks and " \
    "shimmer added after the V1 visual match, which move `detail` and `grain`). The revised bubble (section 8) ends at 16/20/20 " \
    "(13/18/17 before the revision). Its misses are mostly `detail` and the glow radii, which the reference's H.264 noise, " \
    "motion smear and watermark drive (section 7)."

step8 = rd("work/qc/step8.md") + """

Brightness jump = largest / 99th-percentile change of mean frame luminance between consecutive frames (0–255), against the
same measure on the reference. Near-black = a whole frame below 2% mean (the bubble's black background is intended;
`--black-ok` checks the bubble is still present).

| further check | 01-V1-iridescent-bubble | 02-V2-iridescent-bubble | 03-V1-fluted-glass | 04-V2-fluted-glass |
|---|---|---|---|---|
| loop (frame after the last = frame 0) | not a loop (the reference does not loop) | not a loop | ✓ `LoopCheck-fluted-glass`: frame 300 byte-identical to frame 0 | ✓ same frame logic, only the palette differs |
| determinism: cold single frame vs. the same frame of a range render | ✓ frame 210 byte-identical | ✓ frame 210 byte-identical | ✓ frame 150 byte-identical | ✓ frame 150 byte-identical |
| black stays exactly black | ✓ 82.9% of pixels exactly (0,0,0) at frame 210 (clamp below 1.5/255) | ✓ 80.9% exactly 0 | n/a (no black in the design) | n/a |
| banding at ×4 levels (`work/qc/banding-*.png`) | ✓ smooth, no steps | ✓ smooth | ✓ smooth | ✓ smooth |
| contact sheet (`work/qc/sheet-*.png`) | ✓ | ✓ | ✓ | ✓ |
| look over time, 5 frames | 89/115 (77%) | 44/50 (88%; size/position measures skipped) | 101/115 (88%) | 78/95 (82%; hue/saturation skipped) |
| visual match by a fresh sub-agent | first delivery: 3 rounds, ≈60%; revision (section 8): 11 rounds, final **≈85%** | revision round 11 on the final render: **YES / YES** | round 2: "very close" | round 2: **YES / YES** |
| V1/V2 distinct (`work/qc/distinct-*.png`) | ✓ clearly different composition at every moment | | ✓ amber vs cobalt at a glance | |
| ZIP test (section 5) | ✓ | ✓ | ✓ | ✓ |

The bubble rows describe the revised version (section 8). Its V2 answers during the revision were YES / NO from round 3 to
round 10 and YES / YES in round 11 on the delivered render. The determinism, banding and scan checks above were all run on the
final renders.

V2's absolute brightness jump (12.99 max) is above the reference's (10.06) because the push-in makes the bubble up to about
twice as large in frame, so the same flicker moves the frame mean further. Relative to the frame mean (change / mean of the two
frames) the jumps are below the reference's: reference max 0.574 / p99 0.460, V1 0.337 / 0.288, V2 0.345 / 0.290."""

lot = "\n\n".join(rd(f"work/qc/look-{n}.md") for n in ["01-V1-iridescent-bubble", "02-V2-iridescent-bubble", "03-V1-fluted-glass", "04-V2-fluted-glass"])
lot += "\n\nBubble, per-second colour series over the whole clip (`work/bubble_series.py`; interior r < 0.75 R, rim 0.88–1.0 R, mean RGB):\n" \
       "reference interior 85/101/114, rim 101/128/139; V1 interior 90/109/122, rim 92/111/123."

order = ["B-lookdev-round1", "B-lookdev-round2", "B-lookdev-round3", "A-lookdev-round1", "A-lookdev-round2", "A-lookdev-round3",
         "B-V1-visualmatch-round1", "B-V1-visualmatch-round2", "B-V2-visualmatch-round1", "B-V2-visualmatch-round2",
         "A-V1-visualmatch-round1", "A-V1-visualmatch-round2", "A-V1-visualmatch-round3",
         "A-V2-visualmatch-round1", "A-V2-visualmatch-round2", "A-V2-visualmatch-round3", "A-V2-visualmatch-round4"] + \
        [f"A-revision-round{i}" for i in range(1, 12)]
notes = "Every round used a new sub-agent that had not seen earlier rounds. It was given only the reference and candidate frames. " \
        "The full notes are in `work/agent-notes/`.\n\n" + \
        "\n\n".join(f"#### {n}\n\n" + rd(f"work/agent-notes/{n}.md") for n in order)

zt = """Both ZIPs were unpacked into a fresh, empty folder (`/tmp/.../ziptest`). Then `npm ci` ran in each project, and one 4K
still per composition was rendered with `npx remotion still <Id> out/frame0.png --frame=0 --scale=1 --gl=angle`.

| project | contents | `npm ci` | composition | 4K still | exit | wall time |
|---|---|---|---|---|---|---|
| `fluted-glass-project.zip` | 25 entries: source, `package.json`, lockfile, configs, README, look-dev images | ✓ 339 packages, 9 s | `V1-fluted-glass` | 3840×2160 | 0 | 8.5 s |
| | | | `V2-fluted-glass` | 3840×2160 | 0 | 6.9 s |
| `iridescent-bubble-project.zip` (revised) | 25 entries: same, plus `scripts/measure-lightgrid.py` and the light map | ✓ 10 s | `V1-iridescent-bubble` | 3840×2160 | 0 | 6.4 s |
| | | | `V2-iridescent-bubble` | 3840×2160 | 0 | 5.9 s |

Neither ZIP contains `node_modules`, `.git`, `out/` or the reference clips (checked with `unzip -l`). The four stills were
also inspected: amber flutes, cobalt flutes, centred bubble and left-framed bubble (`work/qc/ziptest-4k-stills.png`).
After the bubble revision (section 8) its ZIP was rebuilt and the test repeated in a new empty folder; the bubble rows above
and the two bubble stills in the image are from that repeat. The fluted-glass project did not change."""

rt = """Measured on the build machine (software GL through ANGLE/SwiftShader, no GPU, 4 cores shared with other jobs):

| video | 1080p render (`--scale=0.5`), measured | per frame | 4K (`--scale=1`), estimated | per frame |
|---|---|---|---|---|
| 01-V1-iridescent-bubble (420 frames) | 7 min 35 s | ≈ 1.08 s | ≈ 26–28 min | ≈ 3.7 s (10-frame vs 1-frame 4K run: 39.9 s − 6.9 s over 9 frames) |
| 02-V2-iridescent-bubble (420 frames) | 7 min 45 s | ≈ 1.11 s | ≈ 26–28 min | ≈ 3.7 s |
| 03-V1-fluted-glass (300 frames) | 6 min 39 s | ≈ 1.3 s | ≈ 23–28 min | ≈ 5.4 s (same method) |
| 04-V2-fluted-glass (300 frames) | 5 min 07 s | ≈ 1.0 s | ≈ 23–28 min | ≈ 5.4 s |

On a machine with a GPU both are much faster. The same numbers are in each project's README."""

for k, v in {"__LOOKDEV_TABLES__": lookdev, "__STEP8_TABLE__": step8, "__LOOK_OVER_TIME__": lot, "__AGENT_NOTES__": notes,
             "__ZIP_TEST__": zt, "__RENDER_TIMES__": rt, "__UNMATCHED__": rd("work/qc/unmatched.md"), "__REVISION__": rd("work/qc/revision.md")}.items():
    assert k in rep, k; rep = rep.replace(k, v)
open(os.path.join(R, "deliverables/QC-report.md"), "w").write(rep + "\n")
print(len(rep), re.findall(r"__[A-Z0-9_]+__", rep))
