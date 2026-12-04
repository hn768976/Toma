// Equirectangular land mask (lon -180..180 → u 0..1, lat 90..-90 → v 0..1) rasterised
// once from Natural Earth (world-atlas, public domain). Terrain detail is added in the shader.
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import land50 from "world-atlas/land-50m.json";

let cache: HTMLCanvasElement | null = null;

export const buildLandCanvas = (w = 4096, h = 2048) => {
  if (cache) return cache;
  const topo = land50 as unknown as Topology<{ land: GeometryCollection }>;
  const land = feature(topo, topo.objects.land);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, w, h);
  const proj = geoEquirectangular()
    .scale(w / (2 * Math.PI))
    .translate([w / 2, h / 2]);
  // soft coastline: blurred fill under a sharp fill
  ctx.filter = "blur(3px)";
  ctx.fillStyle = "#808080";
  ctx.beginPath();
  geoPath(proj, ctx)(land);
  ctx.fill();
  ctx.filter = "none";
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  geoPath(proj, ctx)(land);
  ctx.fill();
  cache = c;
  return c;
};
