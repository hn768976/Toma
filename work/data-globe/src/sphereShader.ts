export const SPHERE_VERT = /* glsl */ `
varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;
void main() {
  vObj = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`;

export const SPHERE_FRAG = /* glsl */ `
precision highp float;
precision highp int;

uniform sampler2D uAtlas;      // 16 x 12 glyph cells; rows 0-5 regular, 6-11 bold (top to bottom)
uniform sampler2D uCells;      // per-cell data: r glyph, g keyword, b brightness, a flicker
uniform vec2 uCellsDim;
uniform vec2 uCellSize;        // radians (baseline, row)
uniform float uTime;           // seconds
uniform float uBlankRate, uFlickerRate, uFlickerSpeed, uGridLine, uSeed;
uniform float uGlyphGain, uKeywordGain, uGlyphVar;
uniform vec3 uGlyphCol, uKeywordCol, uGridCol, uSurfaceCol, uHazeCol, uBgCol;
uniform vec3 uKeyPos;
uniform float uKeyRadius, uKeyPower, uKeyWide, uKeySpread, uFill, uHaze, uHazePower, uFogDensity;
uniform vec3 uNear; // near-field dimming: start dist, end dist, brightness at start
uniform vec2 uRipple; // gentle cloth-like ripple: row bend (cells), shading depth

varying vec3 vObj;
varying vec3 vWorld;
varying vec3 vNormalW;

uint pcg(uint v) {
  uint s = v * 747796405u + 2891336453u;
  uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
float h3(ivec2 c, uint k) {
  return float(pcg(uint(c.x + 4096) ^ pcg(uint(c.y + 4096) ^ pcg(k + uint(uSeed))))) / 4294967295.0;
}

const vec2 ATLAS = vec2(16.0, 12.0);
const float GLYPH_SOFTNESS = 2.0;

// Sample glyph g (0..94; 0 = space) with gradients from the continuous cell coordinate.
float glyph(float g, bool bold, vec2 f, vec2 gx, vec2 gy) {
  float gi = g + (bold ? 96.0 : 0.0);
  float col = mod(gi, 16.0), row = floor(gi / 16.0);
  vec2 uv = (vec2(col, ATLAS.y - 1.0 - row) + f) / ATLAS;
  // GLYPH_SOFTNESS > 1 picks a blurrier mip: the soft, slightly out-of-true look of the reference
  return textureGrad(uAtlas, uv, gx * GLYPH_SOFTNESS / ATLAS, gy * GLYPH_SOFTNESS / ATLAS).r;
}

void main() {
  vec3 p = normalize(vObj);
  float lat = asin(clamp(p.x, -1.0, 1.0));
  float lon = atan(p.z, p.y);
  vec2 c = vec2(lat / uCellSize.x, -lon / uCellSize.y);   // continuous cell coords (x along text, y up)
  // slow ripples fixed to the surface: rows bend into soft S-curves and the slopes catch less light
  float ph1 = lat * 41.0 + lon * 13.0 + 1.3, ph2 = lat * 23.0 - lon * 31.0 + 4.0;
  c.y += uRipple.x * (0.6 * sin(ph1) + 0.4 * sin(ph2));
  float rippleShade = 1.0 - uRipple.y * (0.5 + 0.5 * (0.6 * cos(ph1) + 0.4 * cos(ph2)));
  vec2 gx = dFdx(c), gy = dFdy(c);
  ivec2 ci = ivec2(floor(c));
  vec2 f = fract(c);

  ivec2 di = ci + ivec2(uCellsDim * 0.5);
  bool inData = di.x >= 0 && di.y >= 0 && di.x < int(uCellsDim.x) && di.y < int(uCellsDim.y);
  vec4 cd = inData ? texelFetch(uCells, di, 0) : vec4(h3(ci, 1u), 0.0, h3(ci, 2u), h3(ci, 3u));
  bool kw = cd.g > 0.5;

  float g; float bright;
  if (kw) {
    g = floor(cd.r * 255.0 + 0.5);
    bright = uKeywordGain;
  } else {
    // flickering cells pick a new character every so often; others keep theirs
    float epoch = cd.a < uFlickerRate ? floor(uTime * uFlickerSpeed + cd.a * 97.0) : 0.0;
    float r1 = h3(ci, 11u + uint(epoch) * 7u);
    float r2 = h3(ci, 12u + uint(epoch) * 7u);
    g = r1 < uBlankRate ? 0.0 : 1.0 + floor(r2 * 93.999);
    bright = uGlyphGain * mix(1.0, 0.35 + 0.65 * cd.b, uGlyphVar);
  }
  float m = g > 0.5 ? glyph(g, kw, f, gx, gy) : 0.0;

  // thin grid lines on cell borders, anti-aliased by screen-space width
  vec2 fw = max(fwidth(c), vec2(1e-5));
  vec2 dEdge = min(f, 1.0 - f) / fw;
  float line = max(1.0 - smoothstep(0.0, 1.0, dEdge.x), 1.0 - smoothstep(0.0, 1.0, dEdge.y));
  line *= clamp(0.5 / max(fw.x, fw.y), 0.0, 1.0);   // fade where cells get tiny (no moire)

  // light: soft coloured key from the upper right + fill, and a haze glow towards the limb
  vec3 N = normalize(vNormalW);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 dk = vWorld - uKeyPos;
  float d2 = dot(dk, dk) / (uKeyRadius * uKeyRadius);
  // tight pool + a wide, soft spill around it
  float pool = uKeyPower * exp(-d2);
  float key = pool + uKeyWide * exp(-d2 / (uKeySpread * uKeySpread));
  // the foreground (close to the camera) sits outside the light
  float camDist = length(cameraPosition - vWorld);
  float nearMul = mix(uNear.z, 1.0, smoothstep(uNear.x, uNear.y, camDist));
  float lightAmt = (uFill + key) * nearMul * rippleShade;
  float fres = pow(1.0 - max(dot(N, V), 0.0), uHazePower);

  vec3 col = uSurfaceCol * (uFill + pool);
  col += uGridCol * line * uGridLine * (uFill + pool);
  col += (kw ? uKeywordCol : uGlyphCol) * m * bright * (kw ? max(lightAmt, 0.75 * nearMul) : lightAmt);
  col += uHazeCol * fres * uHaze * key * nearMul;

  // distance fog into the background
  float dist = length(cameraPosition - vWorld);
  float fog = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
  // the fog is lit by the key: distant rows towards the upper right fade into a glowing blue mist
  vec3 fogCol = uBgCol + uHazeCol * uHaze * 0.06 * (uKeyWide * exp(-d2 / (uKeySpread * uKeySpread * 4.0)));
  col = mix(col, fogCol, fog);
  gl_FragColor = vec4(col, 1.0);
}
`;
