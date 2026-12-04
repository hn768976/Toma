import * as THREE from "three";
import { LABELS, Y_SCALE } from "../config";
import { labelMaterial } from "./materials";

export const FONT_FAMILY = "BarlowChart";

/** One canvas atlas with every axis number; one quad per label lying on the board. */
export const buildLabels = () => {
  const all = [
    ...LABELS.x.map((l) => ({ ...l, h: LABELS.xHeight })),
    ...LABELS.y.map((l) => ({ ...l, h: LABELS.yHeight })),
  ];
  // wide gutters so far-away (heavily mip-mapped) labels never pick up their neighbours
  const cellW = 384;
  const cellH = 288;
  const cols = 8;
  const rows = Math.ceil(all.length / cols);
  const canvas = document.createElement("canvas");
  canvas.width = cellW * cols;
  canvas.height = cellH * rows;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const fontPx = 120; // cap height ≈ 0.7 × font size
  ctx.font = `400 ${fontPx}px ${FONT_FAMILY}`;
  const capH = fontPx * 0.7;
  const tex = new THREE.CanvasTexture(canvas);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 8;
  const group = new THREE.Group();
  const mat = labelMaterial(tex);
  all.forEach((l, i) => {
    const cx = (i % cols) * cellW + cellW / 2;
    const cy = Math.floor(i / cols) * cellH + cellH / 2;
    ctx.fillText(l.text, cx, cy + capH / 2);
    // quad covering the cell, scaled so the cap height equals l.h in world units
    const worldPerPx = l.h / capH;
    const geo = new THREE.PlaneGeometry(cellW * worldPerPx, cellH * worldPerPx);
    const u0 = (cx - cellW / 2) / canvas.width;
    const u1 = (cx + cellW / 2) / canvas.width;
    const v1 = 1 - (cy - cellH / 2) / canvas.height;
    const v0 = 1 - (cy + cellH / 2) / canvas.height;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) {
      uv.setXY(k, uv.getX(k) < 0.5 ? u0 : u1, uv.getY(k) < 0.5 ? v0 : v1);
    }
    const m = new THREE.Mesh(geo, mat);
    m.position.set(l.x, l.y * Y_SCALE, 0.001);
    m.renderOrder = 1;
    group.add(m);
  });
  tex.needsUpdate = true;
  return { group, tex, mat };
};
