import { FLARE_GLSL, FlareParams, setFlareUniforms } from "../flareModel";
import { LOOK } from "../look";
import { SHADER_SEED } from "../random";
import { GLSL_HASH, program, Program, quad } from "./glUtils";

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform vec2 uRes; uniform float uI; uniform float uFrame; uniform float uSeed;
uniform float uDither; uniform float uGrain; uniform float uGrainC; uniform float uKnee; uniform int uSS;
uniform vec2 uOffset; // flare-source offset in frame-height units (camera)
${GLSL_HASH}
${FLARE_GLSL}
// highlight shoulder: linear below the knee, exponential roll-off to 1.0 above it
vec3 shoulder(vec3 x) {
  if (uKnee >= 1.0) return clamp(x, 0.0, 1.0);
  vec3 r = uKnee + (1.0 - uKnee) * (1.0 - exp(-(x - uKnee) / (1.0 - uKnee)));
  return clamp(mix(x, r, step(uKnee, x)), 0.0, 1.0);
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;     // device px, y down
  vec3 acc = vec3(0.0);
  // 2x2 rotated-grid supersampling (anti-aliases the thin streaks)
  for (int i = 0; i < 4; i++) {
    if (i >= uSS) break;
    vec2 j = uSS == 1 ? vec2(0.0) : vec2(i == 0 ? -0.125 : i == 1 ? 0.375 : i == 2 ? -0.375 : 0.125,
                                           i == 0 ? -0.375 : i == 1 ? -0.125 : i == 2 ? 0.125 : 0.375);
    vec2 p = (px + j - 0.5 * uRes) / uRes.y - uOffset;
    acc += shoulder(uI * flare(p));
  }
  vec3 col = acc / float(uSS);
  // grain + ±1/255 dither; skipped where the frame is pure black
  uvec3 key = uvec3(uvec2(px), uint(uFrame) + uint(uSeed * 10.0));
  float keep = step(1.0 / 4096.0, max(col.r, max(col.g, col.b))) * (1.0 - step(0.9999, min(col.r, min(col.g, col.b))));
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float g = (hash01(key) - 0.5) * uGrain / 255.0 * smoothstep(0.0, 0.03, lum);
  float d = (hash01(key + uvec3(0u, 0u, 7919u)) + hash01(key + uvec3(0u, 0u, 104729u)) - 1.0) * uDither / 255.0;
  vec3 gc = vec3(hash01(key + uvec3(0u, 0u, 31u)), hash01(key + uvec3(0u, 0u, 57u)), hash01(key + uvec3(0u, 0u, 89u))) - 0.5;
  gc *= uGrainC / 255.0 * smoothstep(0.0, 0.03, lum);
  col = col + (vec3(g) + gc + vec3(d)) * keep;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export class FlareRenderer {
  gl: WebGL2RenderingContext;
  p: Program;
  vao: WebGLVertexArrayObject;
  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", {
      preserveDrawingBuffer: true,
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
    });
    if (!gl) throw new Error("WebGL2 not available");
    this.gl = gl;
    this.p = program(gl, FRAG);
    this.vao = quad(gl);
  }

  render(w: number, h: number, frame: number, intensity: number, params: FlareParams | null, offset: [number, number]) {
    const gl = this.gl;
    if (gl.canvas.width !== w || gl.canvas.height !== h) {
      gl.canvas.width = w;
      gl.canvas.height = h;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    if (!params || intensity <= 0) {
      // Between flares the frame is exactly #000000.
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.finish();
      return;
    }
    gl.useProgram(this.p.prog);
    const u = this.p.u;
    setFlareUniforms(gl, u, params);
    gl.uniform2f(u("uRes"), w, h);
    gl.uniform1f(u("uI"), intensity * LOOK.exposure);
    gl.uniform1f(u("uFrame"), frame);
    gl.uniform1f(u("uSeed"), SHADER_SEED);
    gl.uniform1f(u("uDither"), LOOK.dither);
    gl.uniform1f(u("uGrain"), LOOK.grain);
    gl.uniform1f(u("uGrainC"), LOOK.grainChroma);
    gl.uniform1f(u("uKnee"), LOOK.highlightKnee);
    gl.uniform1i(u("uSS"), LOOK.supersample);
    gl.uniform2f(u("uOffset"), offset[0], offset[1]);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.finish();
  }
}
