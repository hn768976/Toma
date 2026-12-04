import { COLS, GRID, REF_W } from "./config";

export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));

/**
 * One full-screen pass. For every pixel it sums the LEDs within uWin reference
 * pixels: a white core disc (radius grows with level), an exponential halo and
 * two Gaussian fog terms in the glow colour. The sum is linear light; a
 * per-channel exponential tone curve then saturates the green first, so bright
 * halos whiten near the core exactly like an over-exposed camera.
 */
export const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uLev[${COLS * (GRID.rowMax - GRID.rowMin + 1)}];
uniform vec3 uGlow;
uniform float uR0, uR1, uEdge, uCI, uCP;
uniform float uAH, uSH, uHP;
uniform float uAF, uSF, uAF2, uSF2, uFP;
uniform float uWin, uExposure, uGamma, uCoreTint, uBleed, uBleedK, uCoreDim, uCell, uGate;
uniform float uSA, uSR, uST, uSP;
uniform float uFrame, uDither;
out vec4 outColor;

const float X0 = ${f(GRID.x0)}, PX = ${f(GRID.pitchX)}, Y0 = ${f(GRID.y0)}, PY = ${f(GRID.pitchY)};
const int CMIN = ${GRID.colMin}, CMAX = ${GRID.colMax}, RMIN = ${GRID.rowMin}, RMAX = ${GRID.rowMax}, NC = ${COLS};

// integer hash -> [0,1): stable per pixel and frame (no time source)
float hash(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return float(v.x & 0xffffffu) / 16777216.0;
}

void main() {
  float k = uRes.x / ${f(REF_W)};
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / k; // reference px, top-down
  int ci = int(floor((p.x - X0) / PX + 0.5));
  int ri = int(floor((p.y - Y0) / PY + 0.5));
  vec3 core = vec3(0.0); float glow = 0.0, halo = 0.0, slabV = 0.0, slabW = 0.0;
  for (int dy = -3; dy <= 3; dy++) {
    for (int dx = -3; dx <= 3; dx++) {
      int c = ci + dx, r = ri + dy;
      if (c < CMIN || c > CMAX || r < RMIN || r > RMAX) continue;
      float v = uLev[(r - RMIN) * NC + (c - CMIN)];
      float vc = v;
      float d = length(p - vec2(X0 + PX * float(c), Y0 + PY * float(r)));
      // slab: smooth local average of the level field (compact kernel, zero at uSR, so no seams)
      float sk = max(1.0 - d * d / (uSR * uSR), 0.0);
      sk *= sk;
      slabV += v * sk; slabW += sk;
      if (d >= uWin) continue;
      float rc = uR0 + uR1 * vc;
      float e = smoothstep(rc + uEdge, rc - uEdge, d);
      // dim LEDs read green-tinted: tint grows as the level drops
      core += e * uCI * pow(vc, uCP) * smoothstep(0.0, uGate, vc) * mix(vec3(1.0), uGlow, clamp(uCoreTint + uCoreDim * (1.0 - vc) * (1.0 - vc) * (1.0 - vc), 0.0, 1.0));
      if (v <= 1e-4) continue;
      float fade = clamp((uWin - d) / 40.0, 0.0, 1.0);
      halo += uAH * pow(v, uHP) * exp(-d / uSH) * fade;
      glow += (pow(v, uFP) * (uAF * exp(-d * d / (2.0 * uSF * uSF)) + uAF2 * exp(-d * d / (2.0 * uSF2 * uSF2)))) * fade;
    }
  }
  // faint diffuser cells: darker seams half-way between LEDs, only visible in the haze
  vec2 cellUV = abs(fract((p - vec2(X0, Y0)) / vec2(PX, PY) + 0.5) - 0.5) * 2.0; // 0 at LED, 1 at the seam
  float seam = smoothstep(0.86, 1.0, max(cellUV.x, cellUV.y));
  // broad wash of light behind lit regions: the averaged field above a threshold, so
  // dark bands stay black
  float S = slabW > 0.0 ? slabV / slabW : 0.0;
  float slab = uSA * pow(max(S - uST, 0.0) / (1.0 - uST), uSP);
  vec3 L = (core + uGlow * (halo + slab + glow * (1.0 - uCell * seam))) * uExposure;
  vec3 y = 1.0 - exp(-L);
  // camera-style highlight desaturation: brighter light bleeds into the other
  // channels (white ∝ peak^k), so dark haze stays deep green and bright haze turns pale
  float pk = max(y.r, max(y.g, y.b));
  y = min(y + uBleed * pow(pk, uBleedK), vec3(1.0));
  vec3 c = pow(y, vec3(1.0 / uGamma));
  // ±1/255 triangular dither against banding, faded out towards pure black so
  // the black background stays exactly #000000.
  // dither cells of 2×2 px at 1080p (4×4 at 4K): coarse enough to survive H.264 quantisation
  uvec3 q = uvec3(uvec2(gl_FragCoord.xy * (1920.0 / uRes.x) * 0.5), uint(uFrame) + 7u);
  float n = hash(q) - hash(q + uvec3(0u, 0u, 9973u));
  float m = max(c.r, max(c.g, c.b));
  c += n * uDither / 255.0 * smoothstep(1.0 / 255.0, 4.0 / 255.0, m);
  outColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
