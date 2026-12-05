import * as THREE from "three";
import { CAMERA_V1, CAMERA_V2, COLORS, COUNTS, DOF, FPS, LAYOUT, TIMING, type CameraPath, type Vec3 } from "../config";
import { LOOK } from "../look";
import { mulberry32 } from "../engine/rng";
import { clamp01, lerp, smoothstep } from "../engine/easing";
import { ATLAS, atlasWindow, buildAtlas } from "./atlas";
import { SLICE, makeBackgroundMaterial, makeLines, makePanelMaterial, type LineSeg } from "./materials";

/**
 * A volume of floating code panels, loose code lines, construction lines and
 * distant dashes. Everything is additive light (see materials.ts / dofPass.ts).
 * All placement is seeded; all motion is a pure function of the frame number.
 */

const C = (hex: string) => new THREE.Color(hex);

interface PanelRec {
  mat: THREE.ShaderMaterial;
  page: number;
  base: number;
  lines: number;
  chars: number;
  every: number; // frames per scrolled line
  phase: number;
}

/** Camera pose for a path at progress u (0..1). */
export function cameraPose(path: CameraPath, u: number) {
  const e = path.ease === "inOut" ? smoothstep(0, 1, u) : u;
  const pos = path.from.map((v, i) => lerp(v, path.to[i], e)) as Vec3;
  const look = path.lookFrom.map((v, i) => lerp(v, path.lookTo[i], e)) as Vec3;
  const focus = lerp(path.focusFrom, path.focusTo, e);
  return { pos, look, focus };
}

export function buildHologramScene(width: number, height: number, opts: { path: CameraPath; fontFamily: string; duration: number }) {
  const S = LOOK.scene;
  const atlas = buildAtlas(opts.fontFamily);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(opts.path.fov, width / height, 0.1, 300);
  const panels: PanelRec[] = [];
  const rnd = mulberry32(4242);
  const R = (a: number, b: number) => a + (b - a) * rnd();

  // --- reference camera (V1 at frame 0) used to place the hero panels on screen
  const refCam = new THREE.PerspectiveCamera(LAYOUT.refCamera.fov, 16 / 9, 0.1, 300);
  refCam.position.set(...LAYOUT.refCamera.pos);
  refCam.lookAt(new THREE.Vector3(...LAYOUT.refCamera.look));
  refCam.rotateZ((LAYOUT.cameraRoll * Math.PI) / 180);
  refCam.updateMatrixWorld();
  /** World point seen at NDC (x, y) at `depth` units in front of the reference camera. */
  const onScreen = (x: number, y: number, depth: number) => {
    const p = new THREE.Vector3(x, y, 0.5).unproject(refCam).sub(refCam.position).normalize();
    const fwd = new THREE.Vector3();
    refCam.getWorldDirection(fwd);
    const t = depth / p.dot(fwd);
    return refCam.position.clone().addScaledVector(p, t);
  };

  /* ---------------------------------------------------------------------------
   * Cells (framed panels) never overlap on screen. Every candidate panel is
   * projected through both camera moves (V1 and V2, so the layout is shared)
   * at many points in time; a panel is placed only if its screen rectangle
   * keeps a gap to every panel already placed at every sample.
   * ------------------------------------------------------------------------- */
  const roll = (LAYOUT.cameraRoll * Math.PI) / 180;
  const probes: THREE.PerspectiveCamera[] = [];
  for (const path of [CAMERA_V1, CAMERA_V2]) {
    for (let k = 0; k <= LAYOUT.cellSamples; k++) {
      const pose = cameraPose(path, k / LAYOUT.cellSamples);
      const c = new THREE.PerspectiveCamera(path.fov, 16 / 9, 0.1, 300);
      c.position.set(...pose.pos);
      c.lookAt(new THREE.Vector3(...pose.look));
      c.rotateZ(roll);
      c.updateMatrixWorld();
      probes.push(c);
    }
  }
  type Box = [number, number, number, number] | null; // NDC min x, min y, max x, max y (null = off screen)
  const cellBoxes = (pos: THREE.Vector3, size: [number, number], rotY: number): Box[] => {
    const cy = Math.cos(rotY);
    const sy = Math.sin(rotY);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => new THREE.Vector3(pos.x + (a * size[0] * cy) / 2, pos.y + (b * size[1]) / 2, pos.z - (a * size[0] * sy) / 2));
    return probes.map((c) => {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const w of corners) {
        const v = w.clone().applyMatrix4(c.matrixWorldInverse);
        if (v.z > -0.3) return [-1, -1, 1, 1] as Box; // reaches past the camera: treat as covering the frame
        v.applyMatrix4(c.projectionMatrix);
        x0 = Math.min(x0, v.x); y0 = Math.min(y0, v.y); x1 = Math.max(x1, v.x); y1 = Math.max(y1, v.y);
      }
      if (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return null;
      return [Math.max(x0, -1), Math.max(y0, -1), Math.min(x1, 1), Math.min(y1, 1)] as Box;
    });
  };
  const cells: Box[][] = [];
  /** Placed cells (world position, size, yaw), returned for the overlap check in qc/. */
  const cellList: { pos: THREE.Vector3; size: [number, number]; rotY: number }[] = [];
  const GAP = LAYOUT.cellGap;
  const isFree = (bx: Box[]) =>
    cells.every((o) =>
      o.every((b, i) => {
        const a = bx[i];
        return !a || !b || a[2] + GAP <= b[0] || b[2] + GAP <= a[0] || a[3] + GAP * 1.78 <= b[1] || b[3] + GAP * 1.78 <= a[1];
      }),
    );
  /** Claims screen space for a cell; returns false (and claims nothing) if it would overlap. */
  const claimCell = (pos: THREE.Vector3, size: [number, number], rotY = 0) => {
    const bx = cellBoxes(pos, size, rotY);
    if (!isFree(bx)) return false;
    cells.push(bx);
    cellList.push({ pos: pos.clone(), size, rotY });
    return true;
  };

  const textCol = C(COLORS.text);
  const textBright = C(COLORS.textBright);
  const frameCol = C(COLORS.frame);
  const fillCol = C(COLORS.fill);

  function addPanel(o: {
    pos: THREE.Vector3 | Vec3;
    size: [number, number];
    rotY?: number;
    frame?: number;
    fill?: number;
    text?: number;
    lineWorld?: number;
    cut?: number;
    radius?: number;
  }) {
    const lineWorld = o.lineWorld ?? R(0.09, 0.14);
    const margin: [number, number] = o.frame === 0 ? [0, 0] : [lineWorld * 0.8, lineWorld * 0.7];
    const lines = Math.max(1, Math.round((o.size[1] - 2 * margin[1]) / lineWorld));
    const charW = (lineWorld * ATLAS.charAdvance) / ATLAS.lineHeight;
    const chars = Math.max(4, Math.round((o.size[0] - 2 * margin[0]) / charW));
    const mat = makePanelMaterial(atlas, {
      size: o.size,
      radius: o.radius ?? 0.13,
      border: 0.009,
      frameI: (o.frame ?? 1) * S.panelFrame,
      fillI: (o.fill ?? 1) * S.panelFill,
      textI: (o.text ?? 1) * S.panelText,
      frameColor: frameCol,
      fillColor: fillCol,
      textColor: textCol,
      textBright,
      margin,
      cut: o.cut ?? 1,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.size[0], o.size[1]), mat);
    if (o.pos instanceof THREE.Vector3) mesh.position.copy(o.pos);
    else mesh.position.set(...o.pos);
    mesh.rotation.y = o.rotY ?? 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
    panels.push({
      mat,
      page: Math.floor(rnd() * ATLAS.pages),
      base: Math.floor(rnd() * (ATLAS.lines - lines)),
      lines,
      chars,
      every: Math.round(TIMING.scrollEvery * FPS * R(0.6, 1.8)),
      phase: Math.floor(rnd() * 60),
    });
    return mesh;
  }

  /* hero panels: placed where the reference shows them at frame 0 */
  const centres = LAYOUT.heroes.map((h) => onScreen(h.ndc[0], h.ndc[1], h.depth));
  LAYOUT.heroes.forEach((h, i) => {
    claimCell(centres[i], h.size); // the two heroes are laid out not to overlap each other (checked by qc/cells_check)
    addPanel({ pos: centres[i], size: h.size, lineWorld: 0.115, frame: S.heroFrame, fill: h.fill, text: h.text, cut: 1 });
  });
  LAYOUT.heroes.forEach((h, i) => {
    const centre = centres[i];
    // bright code trails streaming out of the panel sides (text only, no frame)
    for (let k = 0; k < 3; k++) {
      const len = R(1.2, 2.6);
      const side = k === 1 ? -1 : 1;
      const p = centre.clone().add(new THREE.Vector3(side * (h.size[0] / 2 + len / 2 - 0.2), R(-1.4, 1.4), R(-0.6, 0.6)));
      addPanel({ pos: p, size: [len, 0.11], frame: 0, fill: 0, text: 2.0, lineWorld: 0.11 });
    }
    // sub-panels of the hero group: tried at their layout offset, then searched
    // outwards (and shrunk a little) until they find free screen space
    for (const sub of h.subs) {
      for (let t = 0; t < 160; t++) {
        const spread = 0.4 + t * 0.05;
        const k = t < 1 ? 1 : 1 - Math.min(0.4, t * 0.004);
        const off = t < 1 ? sub.off : ([sub.off[0] + R(-1, 1) * spread, sub.off[1] + R(-1, 1) * spread, sub.off[2] + R(-0.5, 0.5)] as Vec3);
        const size: [number, number] = [sub.size[0] * k, sub.size[1] * k];
        const p = centre.clone().add(new THREE.Vector3(...off));
        if (claimCell(p, size)) {
          addPanel({ pos: p, size, lineWorld: 0.11, frame: S.subFrame, fill: h.fill, text: h.text, cut: R(0.4, 1) });
          break;
        }
      }
    }
  });

  /* lattice of panels filling the volume */
  /** True if a point would sit sharp and on screen next to the hero panels. */
  const crowdsHeroes = (x: number, y: number, z: number) => {
    const v = new THREE.Vector3(x, y, z);
    const depth = v.clone().sub(refCam.position).dot(refCam.getWorldDirection(new THREE.Vector3()));
    const n = v.project(refCam);
    return depth > 7 && depth < 13 && Math.abs(n.x) < 1.05 && Math.abs(n.y) < 1.05;
  };
  for (let i = 0; i < COUNTS.panels; i++) {
    const framed = rnd() < 0.8;
    for (let tries = 0; tries < 200; tries++) {
      const side = rnd() < 0.22;
      const z = R(-18, 2.0);
      const x = Math.round(R(-12, 16) / 0.6) * 0.6;
      const y = Math.round(R(-6, 8.5) / 0.4) * 0.4;
      const size: [number, number] = [R(1.3, 3.4), R(1.0, 3.4)];
      const rotY = side && z < -2 ? Math.PI / 2 : 0; // side-on only far back (near ones read as diagonal streaks)
      if (crowdsHeroes(x, y, z)) continue;
      const pos = new THREE.Vector3(x, y, z);
      if (framed && !claimCell(pos, size, rotY)) continue;
      addPanel({ pos, size, rotY, frame: framed ? S.latticeFrame : 0, fill: R(0.15, 0.6), text: R(0.8, 1.5), cut: R(0.35, 1) });
      break;
    }
  }
  /* a few panels close to the lens (strongly out of focus), only where they overlap nothing */
  for (const n of LAYOUT.nearPanels) {
    const pos = new THREE.Vector3(...n.pos);
    if (claimCell(pos, n.size)) addPanel({ pos, size: n.size, fill: 1.2, cut: 1 });
  }

  /* loose code lines without frames, some running along the depth axis */
  for (let i = 0; i < COUNTS.floatingStrings; i++) {
    const depthwise = rnd() < 0.4;
    const len = R(1.2, 4.5);
    const sp: Vec3 = [R(-10, 14), R(-5, 8.5), R(-14, 4)];
    const nLines = 1 + Math.floor(rnd() * 3);
    const lw = R(0.09, 0.13);
    addPanel({
      pos: sp,
      size: [len, nLines * lw],
      rotY: depthwise && sp[2] < -1 ? Math.PI / 2 : 0,
      frame: 0,
      fill: 0,
      text: S.stringIntensity * R(0.7, 1.3),
      lineWorld: lw,
    });
  }

  /* construction lines, dotted lines, wire boxes, distant dashes, embers */
  const segs: LineSeg[] = [];
  const grid = C(COLORS.grid);
  const col = (c: THREE.Color, k: number) => c.clone().multiplyScalar(k);
  for (let i = 0; i < COUNTS.gridLines; i++) {
    const ax = rnd();
    const axis = ax < 0.4 ? 0 : ax < 0.85 ? 1 : 2; // horizontal rails, vertical pillars, few depth lines
    const p: Vec3 = [Math.round(R(-12, 14) / 0.6) * 0.6, Math.round(R(-6, 6.5) / 0.4) * 0.4, Math.round(R(-16, 4) / 0.8) * 0.8];
    const len = R(2, 8);
    p[2] = Math.min(p[2], -2);
    const b: Vec3 = [...p];
    b[axis] += len;
    if (axis === 2) b[2] = Math.min(b[2], -1.5);
    segs.push({ a: p, b, color: col(grid, S.gridIntensity * R(0.5, 1.4)), width: 1.0, dash: 0, duty: 1 });
  }
  for (let i = 0; i < COUNTS.dottedLines; i++) {
    const axis = rnd() < 0.3 ? 0 : 2; // mostly receding into depth
    const p: Vec3 = [Math.round(R(-10, 14) / 0.6) * 0.6, Math.round(R(-5, 8) / 0.4) * 0.4, R(-16, 2)];
    const b: Vec3 = [...p];
    b[axis] += R(3, 10);
    if (axis === 2) b[2] = Math.min(b[2], -1.5); // depth lines stay behind the hero plane (near ones streak diagonally)
    segs.push({ a: p, b, color: col(grid, S.dottedIntensity * R(0.7, 1.4)), width: 2.2, dash: R(0.07, 0.11), duty: 0.28 });
  }
  for (let i = 0; i < COUNTS.wireBoxes; i++) {
    const o: Vec3 = [R(-8, 10), R(-4, 4), R(-10, -2)];
    const d: Vec3 = [R(1.5, 4), R(1.5, 4), R(1.5, 4)];
    const k = S.gridIntensity * 1.2;
    for (let e = 0; e < 12; e++) {
      const axis = Math.floor(e / 4);
      const u = e % 2;
      const v = Math.floor(e / 2) % 2;
      const a: Vec3 = [...o];
      const others = [0, 1, 2].filter((q) => q !== axis);
      a[others[0]] += u * d[others[0]];
      a[others[1]] += v * d[others[1]];
      const b: Vec3 = [...a];
      b[axis] += d[axis];
      segs.push({ a, b, color: col(grid, k * 2.2), width: 1.6, dash: 0.07, duty: 0.28 });
    }
  }
  const dashCols = [C(COLORS.dashBlue), C(COLORS.dashViolet), C(COLORS.dashDeep)];
  let made = 0;
  while (made < COUNTS.dashes) {
    // rows of short dashes, like distant lines of text
    const y = R(-14, 16);
    const z = rnd() < 0.15 ? R(4, 8.5) : R(-45, -4); // some close to the lens: big soft bokeh
    let x = R(-34, 30);
    const n = 1 + Math.floor(rnd() * 2.5);
    const cIdx = rnd() < 0.5 ? 1 : rnd() < 0.4 ? 2 : 0;
    for (let k = 0; k < n && made < COUNTS.dashes; k++, made++) {
      const l = rnd() < 0.35 ? 0.02 : R(0.08, 0.3); // pinpoints and short dashes
      segs.push({ a: [x, y, z], b: [x + l, y, z], color: col(dashCols[cIdx], S.dashIntensity * R(0.5, 1.4)), width: 4.5, dash: 0, duty: 1 });
      x += l + R(0.3, 1.6);
    }
  }
  const ember = C(COLORS.ember);
  for (let i = 0; i < COUNTS.emberLines; i++) {
    // long thin warm lines near the focal plane, so they stay sharp
    const a: Vec3 = [R(-8, 10), R(-4, 4), R(-3, 1.5)];
    const b: Vec3 = [...a];
    if (rnd() < 0.7) b[0] += R(2.5, 6); // horizontal
    else b[2] -= R(2.5, 6); // receding (away from the lens)
    segs.push({ a, b, color: col(ember, S.emberIntensity * R(0.6, 1.2)), width: 1.0, dash: rnd() < 0.5 ? 0.1 : 0, duty: 0.4 });
  }
  scene.add(makeLines(segs));

  const background = makeBackgroundMaterial({ edge: C(COLORS.bgEdge), centre: C(COLORS.bgCentre), low: C(COLORS.bgLow), gain: S.bgGain });
  SLICE.uFade.value = S.depthFade;

  const update = (frame: number) => {
    const u = clamp01(frame / (opts.duration - 1));
    const pose = cameraPose(opts.path, u);
    camera.position.set(...pose.pos);
    camera.lookAt(new THREE.Vector3(...pose.look));
    camera.rotateZ((LAYOUT.cameraRoll * Math.PI) / 180);
    camera.updateMatrixWorld();
    for (const p of panels) {
      const step = Math.floor((frame + p.phase) / p.every);
      const span = ATLAS.lines - p.lines;
      const l0 = (p.base + step) % span;
      const w = atlasWindow(p.page, l0, p.lines, p.chars);
      p.mat.uniforms.uWin.value.set(...w);
    }
    SLICE.uFocus.value = pose.focus;
    return pose.focus;
  };

  return { scene, camera, background, update, atlas, dof: { ...DOF }, cells: cellList };
}
