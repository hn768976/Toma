#!/usr/bin/env python3
"""Convert extract-lightfield.py JSON into src/lightfield.ts. usage: write-lightfield-ts.py in.json src/lightfield.ts"""
import json, sys
d = json.load(open(sys.argv[1]))
s = ("/** Low-frequency light field measured from reference A (scripts/extract-lightfield.py).\n"
     " * gw x gh grid over the frame (row-major, y down); per cell a temporal Fourier series over the loop:\n"
     " * [a0, cos1, sin1, cos2, sin2, ...]. Values are positions on the colour ramp (0 = unlit, 1 = hottest). */\n")
s += "export const LIGHTFIELD = " + json.dumps({k: d[k] for k in ('gw', 'gh', 'harmonics', 'coef')}, separators=(',', ':')) + " as const;\n"
open(sys.argv[2], 'w').write(s)
