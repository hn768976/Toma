import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CameraSetup, LATTICE } from "./config";

type Grid = CameraSetup["grid"];

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) {
  const m = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((x, i) => m.setMatrixAt(i, x));
  m.instanceMatrix.needsUpdate = true;
  m.frustumCulled = false;
  return m;
}
const tm = (x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));

/** Builds the lattice in two parts: the central window block (|column| <= LATTICE.windowHalf)
 *  and the side blocks, which CubeLattice moves in depth. Deterministic: no randomness. */
export function buildLattice(grid: Grid, frontMat: THREE.Material, backMat: THREE.Material, railMat: THREE.Material, rungMat: THREE.Material) {
  const W = LATTICE.windowHalf + 0.5; // the gap line at the window edge belongs to the centre
  const centre = buildPart(grid, frontMat, backMat, railMat, rungMat, (x) => Math.abs(x) <= W + 1e-6);
  const sides = buildPart(grid, frontMat, backMat, railMat, rungMat, (x) => Math.abs(x) > W + 1e-6);
  const group = new THREE.Group();
  group.add(centre, sides);
  return { group, sides };
}

/** One part of the lattice: everything whose x passes `keep` (cubes by centre, gaps by line). */
function buildPart(grid: Grid, frontMat: THREE.Material, backMat: THREE.Material, railMat: THREE.Material, rungMat: THREE.Material, keep: (x: number) => boolean) {
  const L = LATTICE;
  const W = L.windowHalf + 0.5;
  const group = new THREE.Group();
  const cube = new RoundedBoxGeometry(L.cubeSize, L.cubeSize, L.cubeDepth, 3, L.cubeRadius);
  const front: THREE.Matrix4[] = [];
  const back: THREE.Matrix4[] = [];
  for (let r = grid.rowMin; r <= grid.rowMax; r++) {
    for (let c = grid.colMin; c <= grid.colMax; c++) {
      if (!keep(c)) continue;
      front.push(tm(c, r, -L.cubeDepth / 2));
      back.push(tm(c, r, L.backLayerZ - L.cubeDepth / 2));
    }
  }
  group.add(instanced(cube, frontMat, front));
  group.add(instanced(cube, backMat, back));

  // Trusses in the gaps: two rails along each gap line + rungs between them.
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const parts: THREE.Matrix4[] = []; // rails + beams
  const rungs: THREE.Matrix4[] = [];
  const x0 = grid.colMin - 0.5, x1 = grid.colMax + 0.5;
  const y0 = grid.rowMin - 0.5, y1 = grid.rowMax + 0.5;
  const t = L.railThickness, o = L.railOffset, z = L.trussZ;
  for (let r = grid.rowMin - 1; r <= grid.rowMax; r++) {
    const gy = r + 0.5; // horizontal gap
    // centre part: one span across the window; side part: one span on each side
    const spans: [number, number][] = keep(0) ? [[-W, W]] : [[x0, -W], [W, x1]];
    for (const [a, b] of spans) {
      if (b - a < 1e-6) continue;
      for (const s of [-1, 1]) parts.push(tm((a + b) / 2, gy + s * o, z, b - a, t, t));
      for (let x = a; x <= b + 1e-6; x += L.rungSpacing) rungs.push(tm(x, gy, z, L.rungThickness * 0.6, 2 * o, L.rungThickness));
    }
  }
  for (let c = grid.colMin - 1; c <= grid.colMax; c++) {
    const gx = c + 0.5; // vertical gap
    if (!keep(gx)) continue;
    for (const s of [-1, 1]) parts.push(tm(gx + s * o, (y0 + y1) / 2, z, t, y1 - y0, t));
    for (let y = y0; y <= y1 + 1e-6; y += L.rungSpacing) rungs.push(tm(gx, y, z, 2 * o, L.rungThickness * 0.6, L.rungThickness));
  }
  // Depth beams at every gap crossing, from the front plane back into the lattice.
  for (let r = grid.rowMin - 1; r <= grid.rowMax; r++) {
    for (let c = grid.colMin - 1; c <= grid.colMax; c++) {
      if (!keep(c + 0.5)) continue;
      parts.push(tm(c + 0.5, r + 0.5, -L.beamDepth / 2, t * 1.4, t * 1.4, L.beamDepth));
    }
  }
  group.add(instanced(unit, railMat, parts));
  group.add(instanced(unit, rungMat, rungs));
  return group;
}
