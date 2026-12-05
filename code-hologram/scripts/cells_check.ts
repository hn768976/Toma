/**
 * Checks that no two framed panels ("cells") of code-hologram overlap on screen
 * in any frame of V1 or V2. Builds the real scene (canvas stubbed), drives the
 * real camera with update(frame) for all 240 frames, projects every cell's four
 * corners and tests the screen rectangles pairwise (conservative: rectangles
 * that do not overlap guarantee the panels do not).
 *
 * Run from the project folder: node_modules/.bin/esbuild scripts/cells_check.ts --bundle --platform=node --outfile=/tmp/cells_check.js && node /tmp/cells_check.js
 */
import * as THREE from "three";
const stub: any = new Proxy({}, { get: (t, k) => (k in t ? (t as any)[k] : () => ({ width: 9 })), set: (t, k, v) => ((t as any)[k] = v, true) });
(globalThis as any).document = { createElement: () => ({ width: 0, height: 0, getContext: () => stub }) };
import { buildHologramScene } from "../src/scene/hologram";
import { CAMERA_V1, CAMERA_V2 } from "../src/config";

const W = 1920, H = 1080, FRAMES = 240;
let worstGap = Infinity, overlaps = 0, maxOnScreen = 0;
for (const [name, path] of [["V1", CAMERA_V1], ["V2", CAMERA_V2]] as const) {
  const s = buildHologramScene(W, H, { path, fontFamily: "x", duration: FRAMES });
  const cam = s.camera;
  for (let f = 0; f < FRAMES; f++) {
    s.update(f);
    cam.updateMatrixWorld();
    const boxes: number[][] = [];
    for (const c of s.cells) {
      const cy = Math.cos(c.rotY), sy = Math.sin(c.rotY);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, behind = false;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const v = new THREE.Vector3(c.pos.x + (a * c.size[0] * cy) / 2, c.pos.y + (b * c.size[1]) / 2, c.pos.z - (a * c.size[0] * sy) / 2);
        v.applyMatrix4(cam.matrixWorldInverse);
        if (v.z > -0.1) behind = true;
        v.applyMatrix4(cam.projectionMatrix);
        const px = ((v.x + 1) / 2) * W, py = ((1 - v.y) / 2) * H;
        x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
      }
      if (behind) { boxes.push([0, 0, W, H]); continue; }
      if (x1 < 0 || x0 > W || y1 < 0 || y0 > H) continue;
      boxes.push([Math.max(x0, 0), Math.max(y0, 0), Math.min(x1, W), Math.min(y1, H)]);
    }
    maxOnScreen = Math.max(maxOnScreen, boxes.length);
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        const gap = Math.max(b[0] - a[2], a[0] - b[2], b[1] - a[3], a[1] - b[3]);
        worstGap = Math.min(worstGap, gap);
        if (gap < 0) { overlaps++; if (overlaps < 5) console.log(`OVERLAP ${name} frame ${f}: cells ${i} and ${j} by ${(-gap).toFixed(1)} px`); }
      }
  }
}
console.log(JSON.stringify({ cells: buildHologramScene(W, H, { path: CAMERA_V1, fontFamily: "x", duration: FRAMES }).cells.length, maxOnScreen, framesChecked: 2 * FRAMES, overlaps, smallestGapPx1080: Math.round(worstGap * 10) / 10 }));
