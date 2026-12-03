// Procedural graph paper in a single WebGL 2 fragment shader.
import { BOIL, GRID, HEIGHT, Palette, WIDTH } from '../config';
import { Look, WASH } from '../look';

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uSize;        // composition size (4K px)
uniform float uScale;      // target px per 4K px
uniform vec2 uOffset;      // per-drawing sheet shift (4K px)
uniform float uRot;        // per-drawing sheet rotation (rad)
uniform float uExpo;       // per-drawing exposure (levels)
uniform float uDrawing;    // drawing index (seeds grain + wobble)
uniform float uWash[108];  // 9 x 12 light wash, levels
uniform vec3 uPaper;
uniform vec3 uInk;
uniform float uInkV;
uniform float uInkH;
uniform float uPitch;
uniform vec2 uOrigin;
uniform float uWashScale, uWashWobble, uMottleL, uMottleM, uFibre, uGrain, uGrainSize;
uniform float uLineW, uLineVar, uLineBreaks, uDither, uFrame, uWarm, uTempGrad, uDust, uMottleS, uEdge, uWaver;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * (vnoise(p) - 0.5);
    p = p * 2.03 + 17.1;
    a *= 0.5;
  }
  return s * 2.0;
}
float washTap(int x, int y) {
  return uWash[clamp(y, 0, 8) * 12 + clamp(x, 0, 11)];
}
vec4 bspline(float t) {
  float t2 = t * t, t3 = t2 * t;
  return vec4((1.0 - t) * (1.0 - t) * (1.0 - t), 3.0 * t3 - 6.0 * t2 + 4.0, -3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0, t3) / 6.0;
}
float washAt(vec2 uv) {
  // cell centres at (j + 0.5) / 12, (i + 0.5) / 9; cubic B-spline (smooth, no plateaus or panel edges)
  vec2 g = uv * vec2(12.0, 9.0) - 0.5;
  vec2 i0 = floor(g);
  vec2 f = g - i0;
  vec4 wx = bspline(f.x), wy = bspline(f.y);
  float s = 0.0;
  for (int j = 0; j < 4; j++) {
    float row = 0.0;
    for (int i = 0; i < 4; i++) row += wx[i] * washTap(int(i0.x) + i - 1, int(i0.y) + j - 1);
    s += wy[j] * row;
  }
  return s;
}
// strength of one grid line family at coordinate t along the line, line index k
float lineStrength(float t, float k, float salt) {
  // variation runs ALONG each line (short wavelengths), so no whole line reads heavier than its neighbours
  float n = vnoise(vec2(t / 110.0, k * 7.31 + salt));
  float n2 = vnoise(vec2(t / 35.0, k * 3.17 + salt + 40.0));
  float s = 1.0 + uLineVar * ((n - 0.5) * 2.0 + (n2 - 0.5) * 0.8);
  // occasional near-breaks, like ink that did not take
  float br = smoothstep(uLineBreaks, uLineBreaks - 0.06, vnoise(vec2(t / 180.0, k * 11.7 + salt + 90.0)));
  return max(s, 0.0) * (1.0 - 0.85 * br);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uScale - gl_FragCoord.y) / uScale; // 4K px, y down
  vec2 uv = p / uSize;
  // sheet coordinates: the paper moves a little between drawings
  vec2 c = uSize * 0.5;
  float cs = cos(uRot), sn = sin(uRot);
  vec2 q = mat2(cs, -sn, sn, cs) * (p - c) + c + uOffset;

  // grid lines (gaussian profile)
  float sigma = uLineW / 2.3548;
  vec2 g = (q - uOrigin) / uPitch;
  vec2 k = floor(g + 0.5);
  vec2 dist = abs(g - k) * uPitch;
  dist.x = abs(dist.x + uWaver * (vnoise(vec2(q.y / 300.0, k.x * 5.1)) - 0.5) * 2.0);
  dist.y = abs(dist.y + uWaver * (vnoise(vec2(q.x / 300.0, k.y * 4.3 + 60.0)) - 0.5) * 2.0);
  float profV = exp(-dist.x * dist.x / (2.0 * sigma * sigma));
  float profH = exp(-dist.y * dist.y / (2.0 * sigma * sigma));
  float aV = uInkV * profV * lineStrength(q.y, k.x, 0.0);
  float aH = uInkH * profH * lineStrength(q.x, k.y, 300.0);
  float a = 1.0 - (1.0 - aV) * (1.0 - aH);

  // paper texture at several scales (moves with the sheet)
  float tex = uMottleL * fbm(q / 640.0 + uDrawing * 0.37) + uMottleM * mix(fbm(q / 170.0 + 50.0), fbm(q / 170.0 + uDrawing * 9.1), 0.45) + uMottleS * mix(fbm(q / 38.0 + 210.0), fbm(q / 38.0 + uDrawing * 5.3), 0.5);
  // a few dust specks that belong to the sheet
  vec2 cell = floor(q / 48.0);
  float hs = hash12(cell + 913.0);
  if (hs < 0.0025) {
    vec2 cpos = (cell + 0.2 + 0.6 * vec2(hash12(cell + 1.0), hash12(cell + 2.0))) * 48.0;
    float rr = 1.5 + 2.0 * hash12(cell + 3.0);
    tex -= uDust * smoothstep(rr + 1.0, rr - 1.0, length(q - cpos));
  }
  float fib = vnoise(vec2(q.x / 26.0, q.y / 5.0) + 300.0) - 0.5;
  fib += vnoise(vec2(q.x / 7.0, q.y / 38.0) + 700.0) - 0.5;
  tex += uFibre * fib;

  // light: measured wash + small per-drawing wobble + exposure (fixed to the frame, not the sheet)
  float light = uWashScale * washAt(uv) + uExpo;
  light += uWashWobble * fbm(uv * 2.2 + uDrawing * 3.7) * 2.0;

  // grain, re-rolled for every drawing (as if re-photographed)
  float gr = (vnoise(p / uGrainSize + uDrawing * 131.7) - 0.5) * 2.0;
  gr += (vnoise(p / (uGrainSize * 0.6) + uDrawing * 71.3 + 500.0) - 0.5);
  float levels = light + tex + uGrain * gr;

  // brighter paper reads slightly yellow, darker paper slightly red (measured hue shift)
  // thin dark strip along the bottom edge of the frame (present in the reference footage)
  vec3 col = mix(uPaper, uInk, a) + (levels + (levels - uExpo) * uWarm * vec3(0.0, 1.0, -1.0)) / 255.0;
  // colour temperature drifts across the sheet: cool lavender centre-left, warm cream toward the top right
  float temp = uv.x + 0.35 * (1.0 - uv.y) - 0.75;
  col += temp * uTempGrad * vec3(0.6, 0.35, -0.9) / 255.0;
  // thin neutral dark strip along the bottom edge of the frame (present in the reference footage)
  col -= uEdge * smoothstep(uSize.y - 8.0, uSize.y - 1.0, p.y) / 255.0;
  // +-1/255 triangular dither
  float d = hash12(gl_FragCoord.xy + uFrame * 13.7) + hash12(gl_FragCoord.xy * 1.31 + uFrame * 5.1) - 1.0;
  col += d * uDither / 255.0;
  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

// Measured wash, softened with a 3x3 binomial blur (edges clamped) so no column or row structure shows.
const SMOOTH_WASH = (() => {
  const rows = WASH.length;
  const cols = WASH[0].length;
  const k = [1, 2, 1];
  const out = new Float32Array(rows * cols);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let s = 0;
      let w = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const yy = Math.min(rows - 1, Math.max(0, y + dy));
          const xx = Math.min(cols - 1, Math.max(0, x + dx));
          const kw = k[dy + 1] * k[dx + 1];
          s += WASH[yy][xx] * kw;
          w += kw;
        }
      }
      out[y * cols + x] = s / w;
    }
  }
  return out;
})();

export type DrawingParams = { index: number; offset: [number, number]; rot: number; expo: number };

export class PaperRenderer {
  gl: WebGL2RenderingContext;
  prog: WebGLProgram;
  w: number;
  h: number;
  scale: number;
  loc: Record<string, WebGLUniformLocation | null> = {};

  constructor(canvas: HTMLCanvasElement, scale: number) {
    this.scale = scale;
    this.w = Math.round(WIDTH * scale);
    this.h = Math.round(HEIGHT * scale);
    canvas.width = this.w;
    canvas.height = this.h;
    const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL 2 not available');
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  private u(name: string) {
    if (!(name in this.loc)) this.loc[name] = this.gl.getUniformLocation(this.prog, name);
    return this.loc[name];
  }

  render(frame: number, d: DrawingParams, palette: Palette, look: Look) {
    const gl = this.gl;
    gl.viewport(0, 0, this.w, this.h);
    gl.useProgram(this.prog);
    gl.uniform2f(this.u('uSize'), WIDTH, HEIGHT);
    gl.uniform1f(this.u('uScale'), this.scale);
    gl.uniform2f(this.u('uOffset'), d.offset[0], d.offset[1]);
    gl.uniform1f(this.u('uRot'), d.rot);
    gl.uniform1f(this.u('uExpo'), d.expo);
    gl.uniform1f(this.u('uDrawing'), d.index);
    gl.uniform1fv(this.u('uWash'), SMOOTH_WASH);
    gl.uniform3fv(this.u('uPaper'), hexToRgb(palette.paper));
    gl.uniform3fv(this.u('uInk'), hexToRgb(palette.ink));
    gl.uniform1f(this.u('uInkV'), palette.inkV);
    gl.uniform1f(this.u('uInkH'), palette.inkH);
    gl.uniform1f(this.u('uPitch'), GRID.pitch);
    gl.uniform2f(this.u('uOrigin'), GRID.originX, GRID.originY);
    gl.uniform1f(this.u('uWashScale'), look.washScale);
    gl.uniform1f(this.u('uWashWobble'), look.washWobble);
    gl.uniform1f(this.u('uMottleL'), look.mottleLarge);
    gl.uniform1f(this.u('uMottleM'), look.mottleMid);
    gl.uniform1f(this.u('uFibre'), look.fibre);
    gl.uniform1f(this.u('uGrain'), look.grain);
    gl.uniform1f(this.u('uGrainSize'), look.grainSize);
    gl.uniform1f(this.u('uLineW'), look.lineWidth);
    gl.uniform1f(this.u('uLineVar'), look.lineVariation);
    gl.uniform1f(this.u('uLineBreaks'), look.lineBreaks);
    gl.uniform1f(this.u('uDither'), look.dither);
    gl.uniform1f(this.u('uFrame'), frame);
    gl.uniform1f(this.u('uWarm'), look.warmShift);
    gl.uniform1f(this.u('uTempGrad'), look.tempGradient);
    gl.uniform1f(this.u('uDust'), look.dust);
    gl.uniform1f(this.u('uMottleS'), look.mottleSmall);
    gl.uniform1f(this.u('uEdge'), look.bottomEdge);
    gl.uniform1f(this.u('uWaver'), look.lineWaver);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

export const BOIL_COUNT = BOIL.drawings;
