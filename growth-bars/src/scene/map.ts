// Builds the dotted world map once: dot positions (design px) and a coastline Path2D.
// Planar lon/lat → box mapping (stretched like the reference) with a gentle arc
// (centre higher than the ends). Only the northern band (lat >= latMin) is shown.
import { geoPath, geoTransform } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import land50 from "world-atlas/land-50m.json";
import { map as M, DESIGN_W, DESIGN_H } from "../config";

export type MapData = { dots: Float32Array; coast: Path2D };

let cache: MapData | null = null;

const wrapLon = (lon: number) => (lon < M.lonMin ? lon + 360 : lon);
// perspective: the west (left) recedes — compressed horizontally and vertically — the east is nearer
export const mapX = (lon: number) => M.x0 + Math.pow((wrapLon(lon) - M.lonMin) / (M.lonMax - M.lonMin), M.xGamma) * (M.x1 - M.x0);
const persp = (x: number) => 1 + M.persp * ((x - (M.x0 + M.x1) / 2) / ((M.x1 - M.x0) / 2));
const YMID = (M.y0 + M.y1) / 2;
const arc = (x: number) => {
  const u = (x - (M.x0 + M.x1) / 2) / ((M.x1 - M.x0) / 2);
  return M.bend * u * u;
};
const baseY = (lon: number, lat: number) => {
  const x = mapX(lon);
  const yl = M.y0 + ((M.latMax - lat) / (M.latMax - M.latMin)) * (M.y1 - M.y0);
  return YMID + (yl - YMID) * persp(x) + arc(x);
};
const CX = (M.x0 + M.x1) / 2,
  CY = (M.y0 + M.y1) / 2;
const ca = Math.cos((M.tilt * Math.PI) / 180),
  sa = Math.sin((M.tilt * Math.PI) / 180);
const rot = (x: number, y: number): [number, number] => [CX + (x - CX) * ca - (y - CY) * sa, CY + (x - CX) * sa + (y - CY) * ca];
const unrot = (x: number, y: number): [number, number] => [CX + (x - CX) * ca + (y - CY) * sa, CY - (x - CX) * sa + (y - CY) * ca];
export const project = (lon: number, lat: number) => rot(mapX(lon), baseY(lon, lat));
const latAt = (x: number, y: number) => {
  const [bx, by] = unrot(x, y);
  const yl = YMID + (by - arc(bx) - YMID) / persp(bx);
  return M.latMax - ((yl - M.y0) / (M.y1 - M.y0)) * (M.latMax - M.latMin);
};

export const buildMap = (): MapData => {
  if (cache) return cache;
  const topo = land50 as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land) as GeoJSON.FeatureCollection | GeoJSON.Feature;
  // collect rings, split where the wrap seam would create a long jump
  const rings: GeoJSON.Position[][] = [];
  const collect = (g: GeoJSON.Geometry) => {
    if (g.type === "Polygon") rings.push(...g.coordinates);
    else if (g.type === "MultiPolygon") g.coordinates.forEach((p) => rings.push(...p));
    else if (g.type === "GeometryCollection") g.geometries.forEach(collect);
  };
  if (land.type === "FeatureCollection") land.features.forEach((f) => collect(f.geometry));
  else collect(land.geometry);

  const c = document.createElement("canvas");
  c.width = DESIGN_W;
  c.height = DESIGN_H;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#fff";
  const proj = geoTransform({
    point(lon: number, lat: number) {
      const q = project(lon, lat);
      this.stream.point(q[0], q[1]);
    },
  });
  // fill each ring separately (evenodd) — rings that straddle the seam are filled per side
  for (const ring of rings) {
    const sides = [ring.filter((p) => wrapLon(p[0]) >= 180), ring.filter((p) => wrapLon(p[0]) < 180)];
    const straddles = sides[0].length > 0 && sides[1].length > 0 && ring.some((p, i) => i > 0 && Math.abs(wrapLon(p[0]) - wrapLon(ring[i - 1][0])) > 180);
    const parts = straddles ? sides.filter((s) => s.length > 2) : [ring];
    for (const part of parts) {
      ctx.beginPath();
      geoPath(proj, ctx)({ type: "Polygon", coordinates: [part] } as GeoJSON.Polygon);
      ctx.fill("evenodd");
    }
  }
  const img = ctx.getImageData(0, 0, DESIGN_W, DESIGN_H).data;
  const pts: number[] = [];
  const sp = M.dotSpacing;
  for (let y = M.y0 - 60; y < M.y1 + 60; y += sp) {
    for (let x = M.x0 - 10; x < M.x1 + 10; x += sp) {
      const ix = Math.round(x),
        iy = Math.round(y);
      if (ix < 0 || iy < 0 || ix >= DESIGN_W || iy >= DESIGN_H) continue;
      if (img[(iy * DESIGN_W + ix) * 4 + 3] < 128) continue;
      if (latAt(x, y) < M.latMin) continue;
      pts.push(x, y);
    }
  }
  const coast = new Path2D();
  for (const ring of rings) {
    let pen = false;
    let last = 0;
    for (const p of ring) {
      if (p[1] < M.latMin) {
        pen = false;
        continue;
      }
      const [x, y] = project(p[0], p[1]);
      if (pen && Math.abs(x - last) > 200) pen = false;
      if (pen) coast.lineTo(x, y);
      else coast.moveTo(x, y);
      pen = true;
      last = x;
    }
  }
  cache = { dots: new Float32Array(pts), coast };
  return cache;
};
