"""Assemble deliverables/QC-report.md from the QC result files.
usage: python3 build_report.py   (run from anywhere)"""
import json, os, re, shutil

D = os.path.dirname(os.path.abspath(__file__))  # deliverables/qc
ROOT = os.path.dirname(os.path.dirname(D))
OUT = os.path.join(os.path.dirname(D), "QC-report.md")
TIMES = os.environ.get("RENDER_TIMES", "")
VIDEOS = ["01-V1-rating-dashboard", "02-V2-rating-dashboard", "03-V1-hud-alert", "04-V2-hud-alert"]
PROJ = {"rating-dashboard": ("A", "0 195 387"), "hud-alert": ("B", "0 150 297")}


def read(p):
    with open(p) as f:
        return f.read()


def lookdev_table(project):
    """Reference vs LookDev metrics, one column per moment."""
    txt = read(os.path.join(ROOT, project, "lookdev", "lookdev-final.txt"))
    moments = re.split(r"^== ", txt, flags=re.M)[1:]
    cols, rows = [], {}
    for m in moments:
        head, *lines = m.strip().splitlines()
        cols.append(re.search(r"frame (\d+)", head).group(1))
        for ln in lines:
            parts = ln.split()
            if len(parts) == 5 and parts[0] not in ("metric",):
                rows.setdefault(parts[0], []).append(f"{parts[1]} / {parts[2]} ({parts[3]}{' ✗' if parts[4] == 'XX' else ''})")
    out = ["| metric | " + " | ".join(f"frame {c}: ref / mine (diff)" for c in cols) + " |", "|---|" + "---|" * len(cols)]
    for k, v in rows.items():
        out.append(f"| {k} | " + " | ".join(v) + " |")
    fails = [len(re.findall(r"XX", m)) for m in moments]
    return "\n".join(out), cols, fails


def main():
    parts = ["# QC report: two references → four videos\n",
             "Deliverables in this folder:\n",
             "- **Videos:** `01-V1-rating-dashboard.mp4`, `02-V2-rating-dashboard.mp4`, `03-V1-hud-alert.mp4`, `04-V2-hud-alert.mp4`.\n"
             "- **Project ZIPs:** `rating-dashboard-project.zip`, `hud-alert-project.zip`.\n"
             "- **Checks:** this report, with check images and data in `qc/` and `lookdev/`.\n"]
    parts.append(read(os.path.join(D, "report_analysis.md")))

    # ---- look tables
    parts.append("\n## 2. Look development (step 4A)\n")
    parts.append("Each project has `scripts/measure-look.py` and a `LookDev-<short>` composition that renders three key moments. "
                 "`scripts/lookdev.sh` compares each moment with the matching reference frame, saving numbers and a side-by-side image (`lookdev/compare-<frame>.png`). "
                 "Tolerance is ±10% per metric and ±10° per hue. The `glow_*` metrics are skipped for A, which has no emissive glow. "
                 "A ✗ marks a metric outside tolerance.\n")
    os.makedirs(os.path.join(os.path.dirname(D), "lookdev"), exist_ok=True)
    for project, (letter, frames) in PROJ.items():
        table, cols, fails = lookdev_table(project)
        parts.append(f"\n### {letter}: `{project}` (final settings; out of tolerance per moment: {', '.join(map(str, fails))})\n\n{table}\n")
        for c in cols:
            src = os.path.join(ROOT, project, "lookdev", f"compare-{c}.png")
            dst = os.path.join(os.path.dirname(D), "lookdev", f"{project}-compare-{c}.png")
            shutil.copyfile(src, dst)
            parts.append(f"\n![{project} frame {c}: reference left, LookDev right](lookdev/{project}-compare-{c}.png)\n")

    # ---- look over time
    parts.append("\n## 3. Look over time (5 frames per video, measured on the final renders)\n\n| video | " + " | ".join(f"frame {i}" for i in range(1, 6)) + " |\n|---|---|---|---|---|---|\n")
    for v in VIDEOS:
        lines = read(os.path.join(D, f"look-time-{v[:2]}.txt")).strip().splitlines()
        cells = [re.sub(r".*frame (\d+): out-of-tolerance (\d+)", r"f\1: \2 ✗", ln) for ln in lines]
        parts.append(f"| {v} | " + " | ".join(cells) + " |\n")
    parts.append("\nEach cell gives the number of metrics outside tolerance against the reference frame at the same time. "
                 "For the V2s this count includes what V2 changes on purpose: video 02's framing moves, and video 04 changes every hue and saturation metric.\n")

    # ---- checks table
    parts.append("\n## 4. Step 8 checks\n\n| check | 01 | 02 | 03 | 04 |\n|---|---|---|---|---|\n")
    q = {v: json.load(open(os.path.join(D, f"qc-{v[:2]}.json"))) for v in VIDEOS}
    def row(name, f):
        parts.append(f"| {name} | " + " | ".join(f(q[v]) for v in VIDEOS) + " |\n")
    row("ffprobe codec / size / fps / pix_fmt", lambda d: f"{d['video']['codec']} {d['video']['size']} {d['video']['fps']} {d['video']['pix_fmt']}")
    row("frames / duration (ref)", lambda d: f"{d['video']['frames']} / {d['video']['duration']} s ({d['reference']['frames']} / {d['reference']['duration']} s)")
    row("full decode errors", lambda d: "none" if not d["decode_errors"].strip() else d["decode_errors"][:60])
    row("black frames", lambda d: str(d["black_frames"]))
    row("frozen frame pairs", lambda d: str(d["frozen_pairs"]))
    row("flicker: max frame-to-frame mean-luma jump (ref)", lambda d: f"{d['max_luma_jump']} ({d['ref_max_luma_jump']})")
    row("median frame difference (ref)", lambda d: f"{d['median_frame_diff']} ({d['ref_median_frame_diff']})")
    row("contact sheet", lambda d: f"[sheet](qc/contact-{d['label']}.png)")
    row("banding, levels ×4", lambda d: f"[x4](qc/banding-x4-{d['label']}.png): no contours")
    parts.append("\nFor video 03 the largest mean-luma jumps come from the ALERT flicker, which follows brightness envelopes measured on the reference frame by frame. "
                 "The jump is larger than the reference's because the ALERT and its glow cover more of the frame at 1080p than in the soft 596×336 reference. "
                 "Video 04 has the same flicker under the cyan grade.\n")
    parts.append("\n**Determinism.** Cold start: frame 90 rendered alone in a fresh browser, compared with frame 90 from a 0–90 sequence render.\n\n```\n"
                 + read(os.path.join(D, "determinism-A.txt")).strip() + "\n\n" + read(os.path.join(D, "determinism-B.txt")).strip() + "\n```\n")
    parts.append("\n**Banding.** Each image above is a full frame stretched ×4 around its per-channel median. All four renders use half-float buffers plus ±1/255 triangular dither, which is skipped on pure black and white. No contour steps are visible in the dark gradients.\n")
    parts.append("\n**V1 vs V2 distinctness.**\n\n![rating-dashboard V1 (top) vs V2 (bottom)](qc/v1-vs-v2-rating-dashboard.png)\n\n![hud-alert V1 (top) vs V2 (bottom)](qc/v1-vs-v2-hud-alert.png)\n")

    # ---- agents
    parts.append("\n" + read(os.path.join(D, "report_agents.md")))

    # ---- zip test
    parts.append("\n## 6. ZIP test\n\nEach ZIP was unzipped into an empty folder. `npm ci` ran there, then one 4K frame (`--scale=1`) of every composition was rendered.\n")
    for project in PROJ:
        parts.append(f"\n**{project}-project.zip**\n\n```\n" + read(os.path.join(D, f"ziptest-{project}.txt")).strip() + "\n```\n")

    # ---- render times
    parts.append("\n## 7. Render times\n\n" + TIMES + "\n")
    parts.append("\n" + read(os.path.join(D, "report_limits.md")))
    with open(OUT, "w") as f:
        f.write("".join(parts))
    print("wrote", OUT)


if __name__ == "__main__":
    main()
