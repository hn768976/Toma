# coin_v2 — generic silver coin blank (Sculta → Hullyeah → crease-normal fix-up)

A generic blank with no symbols, lettering or real-currency resemblance: 120 fine edge reeds, a raised flat
rim lip, and a recessed field with a beaded ring and a plain raised centre on **both** faces. All outer edges
are chamfered, and the reeds fade out across the chamfer.

## Files

| file | what |
|---|---|
| `models/coin_v2.scl` | Sculta source (commented), mm, Z-up |
| `models/coin_v2-raw.glb` | Sculta output (`--strict`), metres, unwelded per-material primitives |
| `models/coin_v2.hull` | Hullyeah pipeline: scale, weld, repair, decimate, UV atlas, ground, asserts |
| `public/coin_v2.glb` | **final asset**: Y-up, radius 1.0, thickness 0.2, bottom at y = 0, UV + TANGENT, 3 materials |
| `models/make_scratch_normal.py` | seeded, tileable micro-scratch normal map generator |
| `public/textures/coin_scratch_normal.png` | its output, 1024×1024 RGB (linear data) |
| `models/coin_v2-preview.png` | preview contact sheet (see "Preview" below) |

## Rebuild (run from `coin-growth-arrows/models/`)

```bash
npx -y sculta-3d@0.4.7 eval --strict coin_v2.scl --out coin_v2-raw.glb
npx -y hullyeah-3d@0.4.0 eval --strict --load coin_v2-raw.glb --out /tmp/coin_v2-hull.glb coin_v2.hull
python3 coin_v2_fix_normals.py /tmp/coin_v2-hull.glb ../public/coin_v2.glb 38   # script at the end of this file
python3 make_scratch_normal.py            # -> ../public/textures/coin_scratch_normal.png (seed 20261218)
```
The chain is deterministic: re-running it gave a byte-identical `public/coin_v2.glb`
(sha256 `8cfd218b…`) and PNG (sha256 `ab56c9ed…`).

Notes on the tools:
- Hullyeah's WASM CLI cannot `load()` inside a script, so the mesh goes in with `--load` and the `.hull`
  script is a bare op chain.
- Sculta's `load()` only works through its MCP server (not used here), so Sculta cannot post-process the
  Hullyeah output.

## Dimensions (final units; mm values from the .scl × 0.08)

| feature | value |
|---|---|
| radius (reed lands) / groove bottom | **1.000** / 0.9904 (groove depth 0.0096) |
| thickness | **0.200** (bottom face y = 0, top face y = 0.2; both snapped exactly) |
| diameter : thickness | 10 : 1 |
| reeds | 120 (4-point trapezoid profile: land 42 %, flank 8 %, groove 42 %, flank 8 % of the pitch) |
| outer chamfer | 0.022 radial × 0.016 high on each face; the reeds fade into a plain circle at the face |
| rim lip (flat top) | r 0.848 → 0.978 (≈ 0.13 wide), at y = 0 / 0.2 |
| rim inner wall | 47°, from the field at r 0.824 up to the rim top at r 0.848 |
| field depth below the rim | 0.0256 |
| raised centre | r ≤ 0.400, 0.0176 above the field (0.008 below the rim top), 48° chamfer |
| beaded ring | 64 domes per face at r = 0.672; base Ø ≈ 0.045, height 0.016 (below the rim top, so coins stack on the rims) |
| volume | 0.5284 (units³) |

## Triangle counts

| stage | tris | verts | edge / rim / face tris |
|---|---|---|---|
| Sculta raw (`coin_v2-raw.glb`) | 19,286 | 9,645 (Sculta topo) | 4,213 / 2,989 / 12,084 |
| after Hullyeah `decimate(tris=13000)` | **13,000** | 6,502 welded | 2,401 / 721 / 9,878 |
| shipped `public/coin_v2.glb` | **13,000** | 16,336 GPU verts (UV seams + hard-edge normal splits) | 2,401 / 721 / 9,878 |

Decimation mostly removed coplanar fan triangles: the rim annulus and the field around the beads.
A mid-height cross-section of the final mesh at y = 0.03, 0.10 and 0.17 still shows 240 land/groove
transitions (all 120 reeds), and all 64 + 64 bead domes are present.

## Watertight checks

Sculta `--strict` (exit 0):
```
OK [512.21ms] parts=1 unit=mm
- coin: V=9645 F=19286 WT=ok NM=0 B=0 g=0 vol=1032.092 bbox=[-12.50,-12.50,0.00]..[12.50,12.50,2.50] size=[25.00,25.00,2.50]
```
Hullyeah `eval --strict` with `coin_v2.hull` (asserts `watertight`, `components == 1`,
`self_intersections == 0`, `tris <= 15000` all passed; a forced-failing assert was verified to ROLLBACK with exit 1):
```
OK [0.00ms] asset=coin_v2-raw V=6502 F=13000 (-6286) WT=ok B=0 NM=0 WC=0 C=1 g=0
topo: val_irr=0.124 sl_1k=0.00 small_loops=0 zf=0.00%
bounds: vol=0.5284m3 area=7.903m2 size=[2.00,2.00,0.20] grounded=true
uv: charts=44 coverage=47.2% overlap=0 texel_cv=0.08
materials: count=3 [edge, rim, face]
```
Hullyeah on the **shipped** file:
```
$ hullyeah-3d inspect public/coin_v2.glb            # raw buffer, vertices split at UV seams / hard edges
OK [0.00ms] asset=coin_v2 V=16336 F=13000 (+0) WT=open B=18596 NM=0 WC=0 C=3062
$ hullyeah-3d eval --strict --load public/coin_v2.glb  '| weld(eps=1e-6) | assert watertight | assert components == 1 | assert self_intersections == 0'
OK [0.00ms] asset=coin_v2 V=6502 F=13000 (+0) WT=ok B=0 NM=0 WC=0 C=1 g=0
```
`inspect` reports "open" only because glTF needs separate vertices at UV seams and hard normal edges.
A position-only weld at 1e-6 gives back the closed 2-manifold (6,502 verts, 1 component, no
self-intersections, volume unchanged).

three.js `GLTFLoader` (as installed in this repo) parses it into one Group with 3 Meshes. They share one
position/normal/tangent/uv buffer, `vertexColors` is false, and the bbox is exactly (-1,0,-1)…(1,0.2,1).

## Material zones (how roughness can vary)

Zones are encoded as **three glTF materials, one primitive each**. Each material is metallic 1.0 with the
same silver `baseColorFactor` (sRGB 0.86/0.88/0.92); only roughness differs:

| material | roughnessFactor | covers | `material.extras` (→ three.js `material.userData`) |
|---|---|---|---|
| `face` | 0.22 | field, raised centre and its chamfer, beads, rim inner wall | `{zone:"face", zone_id:2, roughness:0.22}` |
| `edge` | 0.30 | reeded side + both chamfers | `{zone:"edge", zone_id:0, roughness:0.30}` |
| `rim`  | 0.15 | flat rim top on both faces | `{zone:"rim", zone_id:1, roughness:0.15}` |

In Sculta, each zone's faces come from the solid that creates them in the booleans. The rim top is cut by two
`rim`-material slab cutters, the recess by `face`-material revolve pockets, and the remaining loft walls stay
`edge`. Hullyeah keeps per-material primitives through weld, decimate and uv_pack.

For instancing (~130 coins), either:
- make one `InstancedMesh` per primitive (3 draw calls), sharing the same `instanceMatrix` array; or
- `mergeGeometries([g_edge, g_rim, g_face], true)` and use one `InstancedMesh(geo, [mEdge, mRim, mFace], n)`.

I deliberately did **not** ship vertex colours (COLOR_0). GLTFLoader enables `vertexColors` automatically
when COLOR_0 exists, which would tint the coin.

Shader fallback, if the zones must be recovered from geometry alone (object space, after this file's
transform: r = length(position.xz)):
```glsl
float r    = length(vObjPos.xz);
float isFlat = step(0.999, abs(vObjN.y));                 // use the shipped vertex normal (object space)
float zoneRim  = isFlat * step(0.846, r);                 // flat ring at y = 0 / 0.2, r 0.848..0.978
float zoneEdge = (1.0 - zoneRim) * step(0.97, r);       // reeds + chamfers (r 0.978..1.0, normals tilted >= 36 deg)
float zoneFace = 1.0 - zoneRim - zoneEdge;              // everything inside r 0.848
float rough = zoneFace * 0.22 + zoneEdge * 0.30 + zoneRim * 0.15;
```
I verified this rule on every vertex of the shipped file: it matches the material assignment 100 %
(edge 3,897 / rim 721 / face 11,718 verts). Classify by normal first. A radius-only cut misreads a
0.003-wide sliver at the rim's outer border: the flat rim runs right up to where the chamfer starts (r ≈ 0.978).

## UVs / tangents / scratch normal map

- `TEXCOORD_0` comes from Hullyeah `uv_pack(angle=45, margin=0.004)`: 44 charts, 47 % coverage, no overlap,
  texel CV 0.08 (uniform density). The two faces are the two large discs, the two rim annuli are rings, and
  the edge is long strips.
- `TANGENT` is present, MikkT-style from Hullyeah, then re-orthogonalised to the fixed normals. three.js
  uses it automatically for `normalMap`.
- `coin_scratch_normal.png`: 1024², tileable (built on a torus; FFT blur, modulo indexing), seed 20261218.
  It holds 1,400 random-direction hairline scratches (power-law length, exponential depth, tapered, slightly
  curved, ~0.4–0.7 px sigma) plus light grain. OpenGL/glTF convention (+Y green).
  It is authored full-range (tilt p50 1.7°, p99 20°) so that at `normalScale = (0.05, 0.05)` it only
  sparkles in the highlights.

  ```js
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.NoColorSpace;
  tex.repeat.set(2, 2);            // face disc ≈ 0.45 of the atlas → ~1 texel ≈ 1/900 of the coin face
  material.normalMap = tex; material.normalScale.set(0.05, 0.05);
  ```
  Scratch direction is discontinuous across UV chart seams. That is invisible at this strength.

## Why there is a crease-normal fix-up step

Hullyeah exports welded, fully smoothed vertex normals and has no crease/hard-edge export option. Its own
renderer creases internally, but the GLB does not. The result was the flat field and rim tilting by up to
43° near the walls, with wedge-shaped zebra artifacts.

`coin_v2_fix_normals.py` (below) changes only normals and attribute splits:
- re-splits normals: angle-weighted averaging only across faces of the same material within 38°, with
  material boundaries always hard;
- keeps positions (except snapping the cap planes to exactly y = 0 / 0.2, removing ~4e-5 QEM float noise),
  UVs and primitives;
- Gram-Schmidt re-orthogonalises the tangents;
- drops Hullyeah's unused `collision_hull` material, names the node/mesh `coin_v2`, and writes the zone extras.

Result: the rim and flat field have 0.0° normal deviation, and the reed flanks, chamfers, walls and bead
bases stay crisp (≥ 47°). The bead facets (30°) are smooth.

## Preview

`models/coin_v2-preview.png` (1600×1800):
1. Sculta `--render --view iso` of `coin_v2.scl`.
2. Hullyeah `--render` of `public/coin_v2.glb` (studio, edge-on and UV-atlas views).
3. Hullyeah `--zebra` of `public/coin_v2.glb` (clean, unbroken stripes on the field and rim).
4. Zone colouring: red = face, green = edge, blue = rim.
5. Close-up of the beads, field and reed chamfer.
6. Edge-on view of the reeds.

Panels 4–6 come from a small numpy rasteriser that uses the GLB's own shipped normals (Hullyeah's renderer
recomputes them). That helper was scratch-only and is not in the repo.

Regenerate the tool renders:
```bash
npx -y sculta-3d@0.4.7 eval --strict coin_v2.scl --render /tmp/coin_v2_sculta.png --view iso --size 1600
npx -y hullyeah-3d@0.4.0 eval --strict --load ../public/coin_v2.glb --render /tmp/coin_v2_hull.png --zebra /tmp/coin_v2_zebra.png noop.hull   # noop.hull: "| align_z0()"
```

## `coin_v2_fix_normals.py` (also saved as models/coin_v2_fix_normals.py)

```python
"""Re-split vertex normals at hard edges after Hullyeah (which exports fully welded smooth normals).
Normals are averaged (angle-weighted) only across faces of the SAME material whose face normals differ by
< CREASE degrees; material boundaries are always hard. UVs / material primitives are kept; TANGENT is
Gram-Schmidt re-orthogonalised to the new normal (handedness w kept). Unused materials are dropped.
usage: python3 coin_v2_fix_normals.py /tmp/coin_v2-hull.glb ../public/coin_v2.glb 38"""
import sys
import json, struct
import numpy as np
from collections import defaultdict

CT = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}


def read(path):
    b = open(path, 'rb').read()
    l = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + l])
    off = 20 + l
    bl = struct.unpack('<I', b[off:off + 4])[0]
    binc = b[off + 8:off + 8 + bl]

    def acc(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        n = NC[a['type']]
        dt = np.dtype(CT[a['componentType']])
        o = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        st = v.get('byteStride') or n * dt.itemsize
        raw = np.frombuffer(binc, np.uint8, count=st * (a['count'] - 1) + n * dt.itemsize, offset=o)
        out = np.lib.stride_tricks.as_strided(raw, shape=(a['count'], n * dt.itemsize), strides=(st, 1)).copy()
        out = out.view(dt).reshape(a['count'], n)
        return out[:, 0] if n == 1 else out
    return j, acc


def write(path, j, attrs, prims):
    """attrs: dict name->array (shared by all prims); prims: list of (index_array, material)."""
    buf = bytearray()
    views, accs = [], []

    def add(arr, target, typ, ct, minmax=False):
        nonlocal buf
        while len(buf) % 4:
            buf += b'\0'
        data = np.ascontiguousarray(arr).tobytes()
        views.append({'buffer': 0, 'byteOffset': len(buf), 'byteLength': len(data), 'target': target})
        buf += data
        a = {'bufferView': len(views) - 1, 'componentType': ct, 'count': int(arr.shape[0]), 'type': typ}
        if minmax:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        accs.append(a)
        return len(accs) - 1
    amap = {}
    for k, v in attrs.items():
        v = v.astype(np.float32)
        amap[k] = add(v, 34962, {2: 'VEC2', 3: 'VEC3', 4: 'VEC4'}[v.shape[1]], 5126, minmax=(k == 'POSITION'))
    plist = []
    for idx, m in prims:
        ia = add(idx.astype(np.uint32).reshape(-1), 34963, 'SCALAR', 5125)
        plist.append({'attributes': dict(amap), 'indices': ia, 'material': m, 'mode': 4})
    while len(buf) % 4:
        buf += b'\0'
    j = dict(j)
    j['meshes'] = [{'name': j['meshes'][0].get('name', 'coin'), 'primitives': plist}]
    j['accessors'] = accs
    j['bufferViews'] = views
    j['buffers'] = [{'byteLength': len(buf)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4:
        js += b' '
    total = 12 + 8 + len(js) + 8 + len(buf)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(buf), 0x004E4942)); f.write(bytes(buf))


src, dst = sys.argv[1], sys.argv[2]
CREASE = float(sys.argv[3]) if len(sys.argv) > 3 else 36.0
j, acc = read(src)
prims = j['meshes'][0]['primitives']
a0 = prims[0]['attributes']
assert all(p['attributes'] == a0 for p in prims), 'expected shared vertex buffer'
P = acc(a0['POSITION']).astype(np.float64)
# snap the two cap planes (QEM leaves ~4e-5 float noise on the rim top)
ymax = 0.2
P[np.abs(P[:, 1]) < 1e-4, 1] = 0.0
P[np.abs(P[:, 1] - ymax) < 1e-4, 1] = ymax
T = acc(a0['TANGENT']).astype(np.float64)
UV = acc(a0['TEXCOORD_0']).astype(np.float64)
F, M = [], []
for p in prims:
    I = acc(p['indices']).reshape(-1, 3)
    F.append(I); M.append(np.full(len(I), p['material']))
F = np.concatenate(F).astype(np.int64); M = np.concatenate(M)

e1 = P[F[:, 1]] - P[F[:, 0]]; e2 = P[F[:, 2]] - P[F[:, 0]]
fn = np.cross(e1, e2); fa = np.linalg.norm(fn, axis=1); fn /= fa[:, None] + 1e-30
# corner angles for angle weighting
def ang(a, b, c):
    u = P[b] - P[a]; v = P[c] - P[a]
    cu = (u * v).sum(1) / (np.linalg.norm(u, axis=1) * np.linalg.norm(v, axis=1) + 1e-30)
    return np.arccos(np.clip(cu, -1, 1))
W = np.stack([ang(F[:, 0], F[:, 1], F[:, 2]), ang(F[:, 1], F[:, 2], F[:, 0]), ang(F[:, 2], F[:, 0], F[:, 1])], 1)

# weld key by position (UV seams split vertices but must not split normals)
key = np.round(P / 1e-6).astype(np.int64)
_, g = np.unique(key, axis=0, return_inverse=True); g = g.reshape(-1)
cos_c = np.cos(np.radians(CREASE))
buckets = defaultdict(list)
for f in range(len(F)):
    for k in range(3):
        buckets[(g[F[f, k]], M[f])].append((f, k))
CN = np.zeros((len(F), 3, 3))
for corners in buckets.values():
    fs = np.array([c[0] for c in corners]); ks = np.array([c[1] for c in corners])
    n = fn[fs]; w = W[fs, ks]
    d = n @ n.T
    s = ((d > cos_c) * w[None, :]) @ n
    s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-30
    CN[fs, ks] = s

# new vertices: (original vertex, quantised normal)
ov = F.reshape(-1); cn = CN.reshape(-1, 3)
q = np.round(cn * 1e4).astype(np.int64)
keys = np.concatenate([ov[:, None], q], 1)
uk, first, inv = np.unique(keys, axis=0, return_index=True, return_inverse=True)
inv = inv.reshape(-1)
nv = ov[first]
NP = P[nv]; NUV = UV[nv]; NN = cn[first]
NN /= np.linalg.norm(NN, axis=1, keepdims=True)
t = T[nv, :3]; t = t - NN * (t * NN).sum(1, keepdims=True)
bad = np.linalg.norm(t, axis=1) < 1e-6
if bad.any():
    alt = np.where(np.abs(NN[bad, 0:1]) < 0.9, [[1, 0, 0]], [[0, 1, 0]])
    t[bad] = alt - NN[bad] * (alt * NN[bad]).sum(1, keepdims=True)
t /= np.linalg.norm(t, axis=1, keepdims=True)
NT = np.concatenate([t, np.sign(T[nv, 3:4]) + (T[nv, 3:4] == 0)], 1)
NF = inv.reshape(-1, 3)

used = sorted(set(M.tolist()))
remap = {m: i for i, m in enumerate(used)}
j['materials'] = [j['materials'][m] for m in used]
zone_info = {'face': 'field, raised centre, beads, rim inner wall', 'edge': 'reeded side + face chamfers', 'rim': 'flat rim top (both faces)'}
for i, mt in enumerate(j['materials']):
    mt['extras'] = {'zone': mt['name'], 'zone_id': i, 'roughness': mt['pbrMetallicRoughness']['roughnessFactor'], 'covers': zone_info.get(mt['name'], '')}
j['nodes'] = [{'mesh': 0, 'name': 'coin_v2'}]
j['meshes'][0]['name'] = 'coin_v2'
j['asset'] = {'version': '2.0', 'generator': 'sculta-3d 0.4.7 -> hullyeah-3d 0.4.0 -> crease-normal fix-up',
              'extras': {'units': 'radius 1.0, thickness 0.2, bottom y=0, Y-up', 'zones': 'one primitive per material: edge/rim/face'}}
out_prims = [(NF[M == m], remap[m]) for m in used]
write(dst, j, {'POSITION': NP, 'NORMAL': NN, 'TANGENT': NT, 'TEXCOORD_0': NUV}, out_prims)
print(f'crease={CREASE}deg verts {len(P)} -> {len(NP)}, tris {len(NF)}, materials {[m["name"] for m in j["materials"]]}')
for m in used:
    print('  ', j['materials'][remap[m]]['name'], int((M == m).sum()), 'tris')
```
