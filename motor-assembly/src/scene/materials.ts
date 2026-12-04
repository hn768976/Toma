import * as THREE from "three";

/** Shared GLSL hash (deterministic per input). */
const HASH = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;

/**
 * Holographic shell: thin glowing streaks running along the axis (u = around,
 * v = along), optional cross-hatch rings, fresnel edge glow, bright end rings.
 * Additive and depth-tested but not depth-writing.
 */
export function makeHoloMaterial(opts: {
  color: THREE.Color;
  bright: THREE.Color;
  cols: number;
  segs: number;
  length: number;
  seed: number;
  grid: number;
  intensity: number;
  fresnel: number;
  fogColorDensity: { density: number };
  fill?: number;
  width?: number;
  grad?: number; // brightness ramp along the axis (0 = flat)
}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: opts.color },
      uBright: { value: opts.bright },
      uCols: { value: opts.cols },
      uSegs: { value: opts.segs },
      uLen: { value: opts.length },
      uSeed: { value: opts.seed },
      uGrid: { value: opts.grid },
      uIntensity: { value: opts.intensity },
      uFresnel: { value: opts.fresnel },
      uTime: { value: 0 },
      uScroll: { value: 0.06 },
      uFogDensity: { value: opts.fogColorDensity.density },
      uOpacity: { value: 1 },
      uFill: { value: opts.fill ?? 0.05 },
      uWidth: { value: opts.width ?? 0.1 },
      uGrad: { value: opts.grad ?? 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vN;
      varying vec3 vV;
      varying float vDepth;
      void main(){
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vec4 mv = viewMatrix * wp;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform vec3 uBright;
      uniform float uCols, uSegs, uLen, uSeed, uGrid, uIntensity, uFresnel, uTime, uScroll, uFogDensity, uOpacity, uFill, uWidth, uGrad;
      varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vDepth;
      ${HASH}
      void main(){
        float a = vUv.x * uCols;
        float col = floor(a);
        float fx = fract(a);
        float aw = fwidth(a);
        float line = 1.0 - smoothstep(uWidth, uWidth + aw * 1.25, abs(fx - 0.5));
        float rnd = hash12(vec2(col, uSeed));
        float along = vUv.y * uLen;
        float y = along * (uSegs / uLen) + rnd * 7.0 + uTime * uScroll * (uSegs / uLen) * (0.4 + rnd);
        float sid = floor(y);
        float on = step(0.40, hash12(vec2(col * 1.7 + sid, uSeed + 3.1)));
        float segLen = 0.30 + 0.65 * hash12(vec2(sid + 5.0, col + uSeed));
        on *= step(fract(y), segLen);
        float b = (0.25 + 0.75 * hash12(vec2(col + 11.0, sid))) * on * line;
        // cross-hatch: fine rings around + faint long lines
        float r = along * 9.0;
        float rw = fwidth(r);
        float ring = 1.0 - smoothstep(0.06, 0.06 + rw * 1.25, abs(fract(r) - 0.5));
        float lng = 1.0 - smoothstep(0.06, 0.06 + aw * 1.25, abs(fract(a * 0.5) - 0.5));
        float g = uGrid * max(ring, lng * 0.8);
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float fres = pow(1.0 - ndv, 2.0);
        float ends = smoothstep(0.025, 0.0, vUv.y) + smoothstep(0.975, 1.0, vUv.y);
        vec3 c = uColor * (uFill + b * 1.05 + g * 0.22 + ends * 0.9) + uBright * (b * b * 0.25);
        float grad = mix(1.0, 0.15 + 1.6 * pow(vUv.y, 1.6), uGrad);
        c *= uIntensity * (0.45 + uFresnel * fres) * grad;
        float fog = exp(-uFogDensity * uFogDensity * vDepth * vDepth);
        gl_FragColor = vec4(c * fog * uOpacity, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
}

/** Soft volumetric glow inside a holographic shell (bright where it faces the camera). */
export function makeGlowMaterial(color: THREE.Color, intensity: number, fogDensity: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: color }, uI: { value: intensity }, uFogDensity: { value: fogDensity } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV; varying float vDepth;
      void main(){
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vec4 mv = viewMatrix * wp; vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uI; uniform float uFogDensity;
      varying vec3 vN; varying vec3 vV; varying float vDepth;
      void main(){
        float ndv = abs(dot(normalize(vN), normalize(vV)));
        float fog = exp(-uFogDensity * uFogDensity * vDepth * vDepth);
        gl_FragColor = vec4(uColor * uI * pow(ndv, 1.5) * fog, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
  });
}

/**
 * Plastic part material: physical with fine light streaks along the assembly
 * axis (local X) baked in procedurally (several scales: long streaks + micro
 * scan lines), so surfaces are not uniformly smooth.
 */
export function makePartMaterial(opts: {
  color: THREE.Color;
  stripe: THREE.Color;
  stripeStrength: number;
  roughness: number;
  clearcoat: number;
}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: opts.color,
    roughness: opts.roughness,
    metalness: 0.0,
    clearcoat: opts.clearcoat,
    clearcoatRoughness: 0.35,
  });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uStripe = { value: opts.stripe };
    shader.uniforms.uStripeStrength = { value: opts.stripeStrength };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObjPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObjPos = position;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vObjPos;\nuniform vec3 uStripe;\nuniform float uStripeStrength;\n${HASH}`,
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          float ang = atan(vObjPos.z, vObjPos.y);
          float s = ang * 26.0;
          float sw = fwidth(s);
          float st = 1.0 - smoothstep(0.12, 0.12 + sw * 1.3, abs(fract(s) - 0.5));
          float seg = step(0.72, hash12(vec2(floor(s), floor(vObjPos.x * 4.0 + hash12(vec2(floor(s), 3.0)) * 3.0))));
          float micro = 1.0 - smoothstep(0.2, 0.2 + fwidth(vObjPos.x * 60.0) * 1.3, abs(fract(vObjPos.x * 60.0) - 0.5));
          float big = 0.9 + 0.2 * hash12(vec2(floor(ang * 3.0), floor(vObjPos.x * 1.5)));
          diffuseColor.rgb *= big;
          diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, clamp(st * seg * uStripeStrength + micro * uStripeStrength * 0.06, 0.0, 1.0));
        }`,
      );
  };
  m.customProgramCacheKey = () => "part-stripes";
  return m;
}

/** Unlit additive/alpha plane material for HUD canvases. */
export function makeHudMaterial(tex: THREE.Texture, opacity = 1, gain = 1) {
  return new THREE.MeshBasicMaterial({
    map: tex,
    color: new THREE.Color(gain, gain, gain),
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
    fog: true,
  });
}
