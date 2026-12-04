import * as THREE from "three";
import { CHART } from "../config";
import { LOOK } from "../look";

const pool = LOOK.board.pool;
const plat = LOOK.board.plateau;
const f = (x: number) => x.toFixed(5);

/** GLSL: the light on the board, in world x/y. Shared by board and labels. */
export const SPOT_GLSL = /* glsl */ `
  float spotLight(vec2 p) {
    vec2 d = (p - vec2(${f(pool.center[0])}, ${f(pool.center[1])})) / vec2(${f(pool.radiusX)}, ${f(pool.radiusY)});
    float main = ${f(pool.intensity)} * exp(-dot(d, d));
    vec2 e = p - vec2(${f(plat.center[0])}, ${f(plat.center[1])});
    float ry = e.y > 0.0 ? ${f(plat.radiusUp)} : ${f(plat.radiusDown)};
    float r = length(vec2(e.x / ${f(plat.radiusX)}, e.y / ry));
    return main + ${f(plat.intensity)} * exp(-pow(r, ${f(plat.power)}));
  }
`;
const SPOT_PEAK = pool.intensity + plat.intensity * 0.3;

export const boardMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: {
      uPxScale: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xy;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPxScale;
      varying vec2 vW;
      ${SPOT_GLSL}
      // anti-aliased line coverage for a grid with given cell size, width in output pixels
      float gridLine(float coord, float cell, float widthPx) {
        float c = coord / cell;
        float d = abs(fract(c + 0.5) - 0.5);      // distance to nearest line, in cells
        float px = d / max(fwidth(c), 1e-5);      // … in pixels
        return 1.0 - smoothstep(widthPx * 0.5 - 0.5, widthPx * 0.5 + 0.5, px);
      }
      void main() {
        vec2 p = vW;
        float L = spotLight(p) + ${LOOK.board.ambient.toFixed(6)};
        vec3 light = vec3(${LOOK.board.lightColor.join(",")});
        float yTop = ${(CHART.yMax * 0.1).toFixed(3)};
        float inChart = step(0.0, p.x) * step(p.x, ${CHART.xMax.toFixed(1)}) * step(0.0, p.y) * step(p.y, yTop);
        float w = ${LOOK.board.gridWidthPx.toFixed(3)} * uPxScale;
        float g = max(gridLine(p.x, ${CHART.xCell.toFixed(3)}, w), gridLine(p.y, ${(CHART.yCell * 0.1).toFixed(3)}, w));
        vec3 col = light * L * (1.0 + inChart * g * ${(LOOK.board.gridGain - 1).toFixed(3)});
        // light-grey frame just outside the chart (left, bottom, right)
        float b = ${CHART.border.toFixed(4)};
        float onLeft   = step(-b, p.x) * step(p.x, 0.0) * step(-b, p.y);
        float onBottom = step(-b, p.y) * step(p.y, 0.0) * step(-b, p.x) * step(p.x, ${CHART.xMax.toFixed(1)} + b);
        float onRight  = step(${CHART.xMax.toFixed(1)}, p.x) * step(p.x, ${CHART.xMax.toFixed(1)} + b) * step(-b, p.y);
        float frameMask = max(max(onLeft, onBottom), onRight);
        // soft AA on the frame edges
        float fade = exp(-pow(max(p.x - 6.0, 0.0) / 11.0, 2.0));
        float frameLum = ${LOOK.board.borderColor.toFixed(4)} * (0.08 + 0.92 * fade) + spotLight(p) * ${LOOK.board.borderSpotGain.toFixed(3)};
        col = mix(col, light * frameLum, frameMask);
        // contact shadow under the bottom frame edge (the board has a little thickness)
        float under = smoothstep(-b - 0.25, -b - 0.02, p.y) * (1.0 - step(-b, p.y)) * step(-b, p.x) * step(p.x, ${CHART.xMax.toFixed(1)} + b);
        col *= 1.0 - 0.45 * under;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: true,
  });

/** Neon ribbon: white-hot core + tight coloured gaussian glow, revealed between tail and head. */
export const neonMaterial = (
  core: number[],
  glow: number[],
  reflection = false,
  reflGain = 0,
  reflWidth = 0.3,
  innerWidth = 0.036,
  haloGain = 1,
) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uHead: { value: 0 },
      uTail: { value: 0 },
      uCore: { value: new THREE.Vector3(...core) },
      uGlow: { value: new THREE.Vector3(...glow) },
    },
    vertexShader: /* glsl */ `
      attribute float aS;
      attribute float aSide;
      varying float vS;
      varying float vSide;
      void main() {
        vS = aS;
        vSide = aSide;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uHead;
      uniform float uTail;
      uniform vec3 uCore;
      uniform vec3 uGlow;
      varying float vS;
      varying float vSide;
      void main() {
        // soft ends so the reveal never pops
        float endSoft = ${reflection ? "0.25" : "0.02"};
        // the erasing tail fades out over a longer stretch (never a blunt cut)
        float tailSoft = ${reflection ? "0.25" : LOOK.neon.tailFade.toFixed(3)};
        float vis = smoothstep(uTail, uTail + 2.0 * tailSoft, vS) * (1.0 - smoothstep(uHead - endSoft, uHead + endSoft, vS));
        if (vis <= 0.0) discard;
        float d = abs(vSide);
        vec3 c;
        ${
          reflection
            ? `float g = exp(-0.5 * pow(d / ${reflWidth.toFixed(4)}, 2.0));
               c = (uGlow * 3.0 + uCore * 0.004) * g * ${reflGain.toFixed(4)};`
            : `float aa = fwidth(d) * 0.75;
               float core = 1.0 - smoothstep(${LOOK.neon.coreWidth.toFixed(4)} - aa, ${LOOK.neon.coreWidth.toFixed(4)} + aa, d);
               float glow = exp(-0.5 * pow(d / ${LOOK.neon.glowWidth.toFixed(4)}, 2.0));
               float inner = exp(-0.5 * pow(d / ${innerWidth.toFixed(4)}, 2.0)) * ${LOOK.neon.innerGain.toFixed(3)};
               float halo = exp(-d / ${LOOK.neon.haloWidth.toFixed(4)}) * 0.5 * ${haloGain.toFixed(3)};
               glow *= ${haloGain.toFixed(3)};
               float win = 1.0 - smoothstep(${(LOOK.neon.ribbonHalfWidth * 0.55).toFixed(4)}, ${LOOK.neon.ribbonHalfWidth.toFixed(4)}, d);
               // white-hot core · tight saturated band · dim wide halo
               c = uCore * core + uGlow * (inner + glow * 0.35 + halo * 0.6) * win;`
        }
        gl_FragColor = vec4(c * vis, 1.0);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });

/** Arrowhead: filled notched triangle drawn as a signed-distance field on a quad. */
export const arrowMaterial = (core: number[], glow: number[], reflection = false, reflGain = 0, puffWhite = 1) =>
  new THREE.ShaderMaterial({
    uniforms: {
      uCore: { value: new THREE.Vector3(...core) },
      uGlow: { value: new THREE.Vector3(...glow) },
      uScale: { value: 1 },
      uL: { value: 0.6 },
      uW: { value: 0.27 },
      uN: { value: 0.16 },
      uFlare: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() {
        vP = position.xy; // local: +x along the line direction, tip at origin
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCore;
      uniform vec3 uGlow;
      uniform float uScale;
      uniform float uL;
      uniform float uW;
      uniform float uN;
      uniform float uFlare;
      varying vec2 vP;
      float sdSeg(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h);
      }
      float cross2(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x; }
      bool inTri(vec2 p, vec2 a, vec2 b, vec2 c) {
        float d1 = cross2(b - a, p - a), d2 = cross2(c - b, p - b), d3 = cross2(a - c, p - c);
        bool neg = (d1 < 0.0) || (d2 < 0.0) || (d3 < 0.0);
        bool pos = (d1 > 0.0) || (d2 > 0.0) || (d3 > 0.0);
        return !(neg && pos);
      }
      void main() {
        if (uScale <= 0.0) discard;
        vec2 p = vP / uScale;
        vec2 tip = vec2(0.0);
        vec2 wl = vec2(-uL, uW);
        vec2 wr = vec2(-uL, -uW);
        vec2 nt = vec2(-uL + uN, 0.0);
        float d = min(min(sdSeg(p, tip, wl), sdSeg(p, wl, nt)), min(sdSeg(p, nt, wr), sdSeg(p, wr, tip)));
        bool inside = inTri(p, tip, wl, nt) || inTri(p, tip, nt, wr);
        float sd = inside ? -d : d;
        vec3 c;
        ${
          reflection
            ? `float g = 1.0 - smoothstep(-0.02, 0.06, sd);
               c = (vec3(0.25) + uGlow * 1.6) * g * ${reflGain.toFixed(4)};`
            : `float aa = fwidth(sd) * 0.75;
               float core = 1.0 - smoothstep(-aa, aa, sd);
               float glow = exp(-0.5 * pow(max(sd, 0.0) / ${LOOK.neon.glowWidth.toFixed(4)}, 2.0));
               float halo = exp(-max(sd, 0.0) / ${(LOOK.neon.glowWidth * 2.2).toFixed(4)}) * 0.35;
               c = uCore * core + uGlow * (glow + halo) + uCore * 0.04 * glow;
               // soft whitish smoke puff trailing the arrowhead (stronger while it moves)
               vec2 q = vP - vec2(-${(0.9).toFixed(2)} * uL * uScale, 0.0);
               float puff = exp(-dot(q, q) / (2.0 * ${LOOK.neon.arrowFlare.radius.toFixed(3)} * ${LOOK.neon.arrowFlare.radius.toFixed(3)}));
               // red: a whitish-grey smoke puff; green: a saturated green bloom
               vec3 puffCol = vec3(0.5) * ${puffWhite.toFixed(3)} + uGlow * (0.04 + 0.5 * ${(1 - puffWhite).toFixed(3)});
               c = max(c, puffCol * puff * uFlare);`
        }
        gl_FragColor = vec4(c, 1.0);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.MaxEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });

export const labelMaterial = (tex: THREE.Texture) =>
  new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec2 vW;
      void main() {
        vUv = uv;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xy;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTex;
      varying vec2 vUv;
      varying vec2 vW;
      ${SPOT_GLSL}
      void main() {
        float a = texture2D(uTex, vUv).a;
        float s = clamp(spotLight(vW) / ${f(SPOT_PEAK)}, 0.0, 1.0);
        float lum = ${LOOK.board.labelColor.toFixed(4)} * (${LOOK.board.labelFloor.toFixed(3)} + (1.0 - ${LOOK.board.labelFloor.toFixed(3)}) * pow(s, 0.45))
                  + spotLight(vW) * ${LOOK.board.labelSpotGain.toFixed(3)};
        gl_FragColor = vec4(vec3(${LOOK.board.lightColor.join(",")}) * lum, a);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });

export const dustMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uPxScale: { value: 1 } },
    vertexShader: /* glsl */ `
      uniform float uPxScale;
      attribute float aBright;
      varying float vB;
      void main() {
        vB = aBright;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = ${LOOK.atmosphere.dustSizePx.toFixed(3)} * uPxScale * (0.6 + 0.8 * aBright) + 1.0;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vB;
      void main() {
        vec2 c = gl_PointCoord * 2.0 - 1.0;
        float r = dot(c, c);
        float a = exp(-r * 3.5);
        gl_FragColor = vec4(vec3(${LOOK.atmosphere.dustIntensity.toFixed(3)} * vB * a), 1.0);
      }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** Full-screen quad that adds the blurred reflection buffer onto the board. */
export const reflCompositeMaterial = (tex: THREE.Texture) =>
  new THREE.ShaderMaterial({
    uniforms: { uTex: { value: tex } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTex;
      varying vec2 vUv;
      void main() { gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.0); }
    `,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

/** Separable gaussian blur step (direction in texels). */
export const blurMaterial = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTex: { value: null }, uDir: { value: new THREE.Vector2(1, 0) }, uSigma: { value: 8 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTex;
      uniform vec2 uDir;
      uniform float uSigma;
      varying vec2 vUv;
      void main() {
        vec3 acc = vec3(0.0);
        float wsum = 0.0;
        for (int i = -24; i <= 24; i++) {
          float x = float(i) * uSigma / 8.0;
          float w = exp(-0.5 * pow(x / uSigma, 2.0));
          acc += texture2D(uTex, vUv + uDir * x).rgb * w;
          wsum += w;
        }
        gl_FragColor = vec4(acc / wsum, 1.0);
      }
    `,
    depthTest: false,
    depthWrite: false,
  });
