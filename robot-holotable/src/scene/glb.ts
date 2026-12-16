import * as THREE from "three";

// Minimal synchronous GLB reader for the embedded Sculta parts: float POSITION/NORMAL,
// uint16/uint32 indices, one primitive per mesh. No textures, so nothing loads
// asynchronously and every render is deterministic.
export type Part = { geometry: THREE.BufferGeometry; material: string };

export const parseGlb = (b64: string): Record<string, Part> => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const dv = new DataView(bytes.buffer);
  const jsonLen = dv.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
  const binStart = 20 + jsonLen + 8;
  const accessor = (i: number) => {
    const a = json.accessors[i];
    const bv = json.bufferViews[a.bufferView];
    const off = binStart + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const n = a.count * (a.type === "VEC3" ? 3 : 1);
    if (a.componentType === 5126) return new Float32Array(bytes.buffer.slice(off, off + n * 4));
    if (a.componentType === 5123) return new Uint16Array(bytes.buffer.slice(off, off + n * 2));
    return new Uint32Array(bytes.buffer.slice(off, off + n * 4));
  };
  const out: Record<string, Part> = {};
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    const prim = json.meshes[node.mesh].primitives[0];
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(accessor(prim.attributes.POSITION), 3));
    if (prim.attributes.NORMAL !== undefined) g.setAttribute("normal", new THREE.BufferAttribute(accessor(prim.attributes.NORMAL), 3));
    if (prim.indices !== undefined) g.setIndex(new THREE.BufferAttribute(accessor(prim.indices), 1));
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    // Sculta's front is +Y (Z-up), which the Y-up export maps to -Z; robots face +Z here.
    g.rotateY(Math.PI);
    if (node.translation) g.translate(node.translation[0], node.translation[1], node.translation[2]);
    out[node.name] = { geometry: g, material: json.materials[prim.material]?.name ?? "shell" };
  }
  return out;
};
