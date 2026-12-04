import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { BOARD, CAMERA, DOF, FAR_EDGE, FPS, PALETTES, Variant } from "../config";
import { LOOK } from "../look";
import { drawTile, layoutBoard } from "./hud";
import { mulberry32 } from "../random";
import { PostFX } from "./PostFX";

const DEG = Math.PI / 180;
const LAYOUT = layoutBoard();

const makeTileTextures = (variant: Variant, tx: number, ty: number) => {
  const pal = PALETTES[variant];
  const S = BOARD.cellsPerTile * BOARD.pxPerCell;
  const mk = (glow: boolean, res: number) => {
    const cv = document.createElement("canvas");
    cv.width = res;
    cv.height = res;
    const ctx = cv.getContext("2d")!;
    ctx.scale(res / S, res / S);
    drawTile(ctx, tx, ty, LAYOUT, pal, glow);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    return t;
  };
  return { base: mk(false, S), glow: mk(true, S / 2) };
};

/** Seeded value-noise fbm drawn once into a canvas: the blotchy haze layer. */
const makeMistTexture = (colour: string) => {
  const N = 512;
  const cv = document.createElement("canvas");
  cv.width = N;
  cv.height = N;
  const ctx = cv.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  const rnd = mulberry32(BOARD.seed ^ 0x5a17);
  const octaves = [LOOK.mist.cells, LOOK.mist.cells * 2, LOOK.mist.cells * 4, LOOK.mist.cells * 8];
  const grids = octaves.map((g) => Array.from({ length: (g + 1) * (g + 1) }, () => rnd()));
  const sm = (t: number) => t * t * (3 - 2 * t);
  const c = new THREE.Color(colour);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      let v = 0;
      let amp = 0.55;
      octaves.forEach((g, k) => {
        const fx = (x / N) * g;
        const fy = (y / N) * g;
        const ix = Math.floor(fx);
        const iy = Math.floor(fy);
        const ux = sm(fx - ix);
        const uy = sm(fy - iy);
        const G = grids[k];
        const at = (i: number, j: number) => G[j * (g + 1) + i];
        const a = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * ux;
        const b = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * ux;
        v += (a + (b - a) * uy) * amp;
        amp *= 0.5;
      });
      const m = Math.max(0, Math.min(1, (v - 0.42) * 2.2)) ** 1.6;
      const o = (y * N + x) * 4;
      img.data[o] = c.r * 255 * m;
      img.data[o + 1] = c.g * 255 * m;
      img.data[o + 2] = c.b * 255 * m;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Camera pose for a given time: the target trucks at constant velocity. */
export const cameraPose = (t: number) => {
  const tx = CAMERA.target[0] + CAMERA.velocity[0] * t;
  const ty = CAMERA.target[1] + CAMERA.velocity[1] * t;
  const el = CAMERA.elevationDeg * DEG;
  const az = CAMERA.azimuthDeg * DEG;
  const d = CAMERA.distance;
  const pos = new THREE.Vector3(tx + d * Math.cos(el) * Math.sin(az), ty - d * Math.cos(el) * Math.cos(az), d * Math.sin(el));
  return { pos, target: new THREE.Vector3(tx, ty, 0) };
};

export const BoardScene: React.FC<{ frame: number; variant: Variant; aspect: number }> = ({ frame, variant, aspect }) => {
  const { scene, set } = useThree();
  const pal = PALETTES[variant];

  const camera = useMemo(() => new THREE.PerspectiveCamera(CAMERA.vfovDeg, aspect, 0.1, 200), [aspect]);
  useLayoutEffect(() => {
    set({ camera });
  }, [camera, set]);

  // pose from the frame
  const { pos, target } = cameraPose(frame / FPS);
  camera.position.copy(pos);
  camera.up.set(0, 0, 1);
  camera.lookAt(target);
  camera.rotateZ(CAMERA.rollDeg * DEG);
  camera.updateMatrixWorld();

  useLayoutEffect(() => {
    scene.background = new THREE.Color(pal.background);
    scene.fog = new THREE.Fog(new THREE.Color(pal.haze).getHex(), LOOK.fogNear, LOOK.fogFar);
  }, [scene, pal]);

  const tiles = useMemo(() => {
    const g = new THREE.Group();
    const tw = BOARD.cellsPerTile * BOARD.cell;
    const geo = new THREE.PlaneGeometry(tw, tw);
    for (let ty = 0; ty < BOARD.tilesY; ty++) {
      for (let tx = 0; tx < BOARD.tilesX; tx++) {
        const { base, glow } = makeTileTextures(variant, tx, ty);
        const cx = BOARD.origin[0] + (tx + 0.5) * tw;
        const cy = BOARD.origin[1] + (ty + 0.5) * tw;
        const mb = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: base, color: new THREE.Color().setScalar(LOOK.boardGain) }));
        mb.position.set(cx, cy, 0);
        g.add(mb);
        const mg = new THREE.Mesh(
          geo,
          new THREE.MeshBasicMaterial({ map: glow, color: new THREE.Color().setScalar(LOOK.glowGain), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
        );
        mg.position.set(cx, cy, 0.002);
        g.add(mg);
      }
    }
    // data mist: one additive plane covering the board, slightly above it
    const bw = BOARD.tilesX * tw;
    const bh = BOARD.tilesY * tw;
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(bw, bh),
      new THREE.MeshBasicMaterial({ map: makeMistTexture(pal.grid), opacity: LOOK.mist.opacity, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }),
    );
    mist.position.set(BOARD.origin[0] + bw / 2, BOARD.origin[1] + bh / 2, LOOK.mist.height);
    g.add(mist);
    // far-edge mask: background-coloured, unfogged, just above the mist, covering the
    // board beyond a line parallel to the camera path
    const ex = (x: number) => FAR_EDGE.y0 + FAR_EDGE.slope * (x - CAMERA.target[0]);
    const xa = BOARD.origin[0] - 50;
    const xb = BOARD.origin[0] + bw + 50;
    const far = BOARD.origin[1] + bh + 50;
    const shape = new THREE.Shape([new THREE.Vector2(xa, ex(xa)), new THREE.Vector2(xb, ex(xb)), new THREE.Vector2(xb, far), new THREE.Vector2(xa, far)]);
    const mask = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: pal.background, fog: false }));
    mask.position.z = LOOK.mist.height + 0.05;
    g.add(mask);
    return g;
  }, [variant, pal]);

  const focusDistance = CAMERA.distance + DOF.focusOffset;
  return (
    <>
      <primitive object={tiles} />
      <PostFX camera={camera} frame={frame} focusDistance={focusDistance} focusRange={DOF.focusRange} bokehScale={DOF.bokehScale} />
    </>
  );
};
