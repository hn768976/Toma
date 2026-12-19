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
