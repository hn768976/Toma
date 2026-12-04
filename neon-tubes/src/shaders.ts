/** GLSL for the room surfaces (analytic line lights + glossy floor) and the neon tubes. */
export const NUM_TUBES = 6;

export const SURFACE_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const SURFACE_FRAG = /* glsl */ `
#define NT ${NUM_TUBES}
uniform vec4 uTube[NT];      // x, z, litBottomY, litTopY
uniform vec3 uTubeCol[NT];   // linear glow colour x intensity (0 when off)
uniform float uTubeWash[NT]; // per-tube wall-wash strength
uniform float uTubeShift[NT]; // per-tube wash offset, metres outward (+) / inward (-)
uniform float uIsFloor;
uniform vec3 uAmbient;
uniform float uAmbWall, uAmbFloor, uAmbCentreY, uCorner, uCornerW;
uniform vec2 uAmbSpread;
uniform float uSlab, uSlabWidth, uReflFade;
uniform float uSpill, uReflSharp, uReflSharpRough, uReflWide, uReflWideRough, uF0;
varying vec3 vWorld;

void main() {
  vec3 P = vWorld;
  vec3 N = uIsFloor > 0.5 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
  vec3 V = normalize(P - cameraPosition);

  // --- studio ambient: one big soft-box centred on the back wall
  vec3 col;
  if (uIsFloor > 0.5) {
    float sx = P.x / (uAmbSpread.x * 0.85);
    float sz = P.z / 9.0;
    col = uAmbient * uAmbFloor * exp(-sx * sx) * (0.62 + 0.5 * smoothstep(0.0, 5.5, P.z));
  } else {
    float sx = P.x / uAmbSpread.x;
    float sy = (P.y - uAmbCentreY) / uAmbSpread.y;
    col = uAmbient * uAmbWall * exp(-sx * sx - sy * sy * 0.7);
  }
  // contact shadow where floor meets wall
  float cornerD = uIsFloor > 0.5 ? P.z : P.y;
  col *= 1.0 - uCorner * exp(-cornerD / uCornerW);

  // --- tubes as line lights
  for (int i = 0; i < NT; i++) {
    vec4 t = uTube[i];
    vec3 c = uTubeCol[i];
    float len = t.w - t.z;
    if (len <= 1e-4 || dot(c, c) <= 0.0) continue;
    // diffuse spill: integrate the segment with 10 point samples
    float E = 0.0;
    for (int s = 0; s < 10; s++) {
      float y = t.z + len * (float(s) + 0.5) / 10.0;
      vec3 L = vec3(t.x, y, t.y) - P;
      float d2 = dot(L, L);
      E += max(dot(N, L * inversesqrt(d2)), 0.0) / (d2 + 0.04);
    }
    col += c * uSpill * E * len / 10.0;

    if (uIsFloor < 0.5) {
      // wall wash: a flat-topped, soft-sided column of coloured light behind each tube,
      // running the full lit length (reads as light flooding the wall, not a round bloom)
      float u = abs(P.x - (t.x + sign(t.x) * uTubeShift[i]));
      // edge-free falloff: a bright exponential core plus a wide faint haze (light bleeding onto the wall, not a lit box)
      float slab = 0.8 * exp(-u / (uSlabWidth * 0.2)) + 0.22 * exp(-u / (uSlabWidth * 0.75));
      // fades out over the last part of the tube at both ends, without a cap
      float vy = smoothstep(t.z - 0.15, t.z + 0.35, P.y) * (1.0 - smoothstep(t.w - 0.35, t.w + 0.1, P.y));
      col += c * uSlab * uTubeWash[i] * slab * vy;
    }

    if (uIsFloor > 0.5) {
      // glossy reflection: closest approach of the mirrored view ray to the tube axis
      vec3 R = reflect(V, N);              // goes up; the tube's mirror image is below the floor
      vec2 rxz = R.xz;
      float tt = dot(vec2(t.x, t.y) - P.xz, rxz) / max(dot(rxz, rxz), 1e-6);
      if (tt > 0.0) {
        vec2 cxz = P.xz + rxz * tt;
        float dh = length(cxz - vec2(t.x, t.y));
        float yHit = R.y * tt;             // height on the real tube seen in the mirror
        float dist = tt * length(R);
        float cosT = clamp(-V.y, 0.0, 1.0);
        float F = uF0 + (1.0 - uF0) * pow(1.0 - cosT, 5.0);
        // sharp lobe
        float s1 = 0.012 + uReflSharpRough * dist;
        float w1 = smoothstep(t.z - s1, t.z + s1, yHit) * (1.0 - smoothstep(t.w - s1, t.w + s1, yHit));
        float r1 = exp(-0.5 * dh * dh / (s1 * s1)) * sqrt(0.02 / s1);
        // wide, blurry lobe
        float s2 = 0.11 + uReflWideRough * dist;
        float w2 = smoothstep(t.z - 2.0 * s2, t.z + 2.0 * s2, yHit) * (1.0 - smoothstep(t.w - 2.0 * s2, t.w + 2.0 * s2, yHit));
        float r2 = exp(-0.5 * dh * dh / (s2 * s2)) * sqrt(0.05 / s2);
        col += c * F * (uReflSharp * r1 * w1 + uReflWide * r2 * w2) * exp(-dist / uReflFade);
      }
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

export const TUBE_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const TUBE_FRAG = /* glsl */ `
uniform vec3 uGlow;   // linear, x intensity
uniform vec3 uCore;   // linear, x intensity
uniform vec2 uLit;    // lit range in y (bottom, top)
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  if (vWorld.y < uLit.x || vWorld.y > uLit.y || dot(uGlow, uGlow) <= 0.0) discard;
  vec3 V = normalize(cameraPosition - vWorld);
  float f = abs(dot(normalize(vNormal), V)); // 1 at the tube's centre line, 0 at its silhouette
  vec3 col = mix(uGlow, uCore, smoothstep(0.93, 1.0, f));
  // soft taper at the lit ends
  float e = min(vWorld.y - uLit.x, uLit.y - vWorld.y);
  col *= smoothstep(0.0, 0.03, e);
  gl_FragColor = vec4(col, 1.0);
}`;
