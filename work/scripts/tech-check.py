#!/usr/bin/env python3
"""tech-check.py video.mp4 ref.mp4 -> JSON with specs, integrity, frame scan."""
import json, subprocess, sys
import numpy as np
v, ref = sys.argv[1], sys.argv[2]
def probe(p):
    o = json.loads(subprocess.run(["ffprobe","-v","error","-show_streams","-show_format","-count_frames","-of","json",p],capture_output=True,text=True).stdout)
    vs = [s for s in o["streams"] if s["codec_type"]=="video"][0]
    return {"width":vs["width"],"height":vs["height"],"codec":vs["codec_name"],"pix_fmt":vs["pix_fmt"],"r_frame_rate":vs["r_frame_rate"],
            "frames":int(vs["nb_read_frames"]),"duration":float(o["format"]["duration"]),"audio_streams":sum(1 for s in o["streams"] if s["codec_type"]=="audio")}
res = {"video": probe(v), "ref": probe(ref)}
err = subprocess.run(["ffmpeg","-v","error","-i",v,"-f","null","-"],capture_output=True,text=True).stderr.strip()
res["decode_errors"] = err[:500]
# frame scan at 160x90 gray
W,H=160,90
raw = subprocess.run(["ffmpeg","-v","error","-i",v,"-vf",f"scale={W}:{H}","-pix_fmt","gray","-f","rawvideo","-"],capture_output=True).stdout
f = np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(np.float32)
means = f.mean((1,2))
diffs = np.abs(np.diff(f,axis=0)).mean((1,2))
jumps = np.abs(np.diff(means))
res["scan"] = {"frames_scanned":int(len(f)),"min_mean":float(means.min()),"max_mean":float(means.max()),
  "black_frames":int((means<3).sum()),
  "frozen_pairs(diff<0.05)":int((diffs<0.05).sum()),
  "min_interframe_diff":float(diffs.min()),"median_interframe_diff":float(np.median(diffs)),
  "max_brightness_jump":float(jumps.max()),"median_brightness_jump":float(np.median(jumps))}
print(json.dumps(res,indent=1))
