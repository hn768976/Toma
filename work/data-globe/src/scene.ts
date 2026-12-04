import * as THREE from "three";
import { interpolate } from "remotion";
import {
  BloomEffect,
  DepthOfFieldEffect,
  Effect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { CameraRig, GRID, KEYWORDS, MOTION, PALETTE, RINGS, VIDEO, CAMERA_V1 } from "./config";
import { LOOK } from "./look";
import { mulberry32 } from "./random";
import { SPHERE_FRAG, SPHERE_VERT } from "./sphereShader";

const lin = (hex: string) => new THREE.Color(hex); // THREE.Color converts sRGB hex -> linear working space

/* ------------------------------------------------------------------ glyph atlas */
export const FONT_FAMILY = "PlexMonoGlobe";
const CELL_W = 96;
const CELL_H = 128;
export const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)); // index 0 = space

const buildAtlas = (): THREE.Texture => {
  const canvas = document.createElement("canvas");
  canvas.width = 16 * CELL_W;
  canvas.height = 12 * CELL_H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#fff";
  for (let bold = 0; bold < 2; bold++) {
    for (let i = 0; i < CHARS.length; i++) {
      const gi = i + bold * 96;
      const x = (gi % 16) * CELL_W + CELL_W / 2;
      const y = Math.floor(gi / 16) * CELL_H + CELL_H * 0.8;
      // thin terminal-style glyphs; keywords slightly larger and semi-bold
      ctx.font = `${bold ? 600 : 400} ${bold ? 112 : 108}px ${FONT_FAMILY}`;
      ctx.fillText(CHARS[i], x, y);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
};

/* ------------------------------------------------------------------ rig & motion */
/** Globe rotation at a frame: turning about X so the top surface flows away (-z), plus a slow drift. */
export const globeQuaternion = (frame: number) => {
  const t = frame / VIDEO.durationInFrames;
  const e = new THREE.Euler(-MOTION.rotation * t, MOTION.drift * t, 0, "YXZ");
  return new THREE.Quaternion().setFromEuler(e);
};

export const placeCamera = (cam: THREE.PerspectiveCamera, rig: CameraRig, aspect: number) => {
  const dir = new THREE.Vector3(Math.sin(rig.side), Math.cos(rig.back), Math.sin(rig.back)).normalize();
  cam.position.copy(dir.multiplyScalar(1 + rig.height));
  cam.rotation.set(-rig.pitch, rig.yaw, rig.roll, "YXZ");
  cam.fov = rig.fov;
  cam.aspect = aspect;
  cam.near = 0.004;
  cam.far = 6;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};

const rigCamera = (rig: CameraRig) => {
  const cam = new THREE.PerspectiveCamera();
  placeCamera(cam, rig, VIDEO.width / VIDEO.height);
  return cam;
};
const UNIT = new THREE.Sphere(new THREE.Vector3(), 1);
const hitAt = (cam: THREE.PerspectiveCamera, x: number, y: number) => {
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), cam);
  return { ray: rc.ray, hit: rc.ray.intersectSphere(UNIT, new THREE.Vector3()) };
};

/** Screen row (fraction, y down) of the globe's horizon in column x: 0 when the globe fills the column top. */
const horizonRow = (cam: THREE.PerspectiveCamera, x: number) => {
  if (hitAt(cam, x, 0).hit) return 0;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (hitAt(cam, x, m).hit) hi = m; else lo = m;
  }
  return hi;
};

/** Screen row at fraction f of the visible surface in column x (f = 0 at the horizon or frame top, 1 at the bottom). */
const surfaceRow = (cam: THREE.PerspectiveCamera, x: number, f: number) => {
  const h = horizonRow(cam, x);
  return h + f * (1 - h);
};

/**
 * Camera-to-surface distance at the middle of the visible surface (for depth-based look settings).
 * When the globe fills the frame (V1) that is the frame centre; with the horizon in frame (V2) it is
 * the middle of the globe's part of the frame, so both cameras get the same focus band and dimming.
 */
export const centreDistance = (rig: CameraRig) => {
  const cam = rigCamera(rig);
  const { hit } = hitAt(cam, 0.5, surfaceRow(cam, 0.5, 0.5));
  return hit ? hit.distanceTo(cam.position) : 1;
};

/** World position of the key-light pool: where the camera sees LOOK.keySpot, measured within the visible surface. */
const keySpotWorld = (rig: CameraRig) => {
  const cam = rigCamera(rig);
  const x = LOOK.keySpot[0];
  const { ray, hit } = hitAt(cam, x, surfaceRow(cam, x, LOOK.keySpot[1]));
  if (hit) return hit;
  // grazing the limb: closest point of the ray to the globe, pushed onto the surface
  const p = new THREE.Vector3();
  ray.closestPointToPoint(new THREE.Vector3(), p);
  return p.normalize();
};

/** Plane for the orbit lines: tangent to the globe at the V1 look-at point, lifted by RINGS.altitude. */
const ringPlane = () => {
  const cam = new THREE.PerspectiveCamera();
  placeCamera(cam, CAMERA_V1, VIDEO.width / VIDEO.height);
  const rc = new THREE.Raycaster();
  rc.setFromCamera(new THREE.Vector2(0, 0), cam);
  const look = rc.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3())!;
  const N = look.clone().normalize();
  const e1 = new THREE.Vector3(1, 0, 0).sub(N.clone().multiplyScalar(N.x)).normalize();
  const e2 = N.clone().cross(e1);
  return { origin: N.clone().multiplyScalar(1 + RINGS.altitude), e1, e2, basis: new THREE.Matrix4().makeBasis(e1, e2, N) };
};

/* ------------------------------------------------------------------ cell data */
const buildCells = (): THREE.DataTexture => {
  const { cols, rows, cellW, cellH, seed } = GRID;
  const rnd = mulberry32(seed);
  const data = new Uint8Array(cols * rows * 4);
  for (let i = 0; i < cols * rows; i++) {
    data[i * 4] = Math.floor(rnd() * 255);
    data[i * 4 + 1] = 0;
    data[i * 4 + 2] = Math.floor(rnd() * 255);
    data[i * 4 + 3] = Math.floor(rnd() * 255);
  }
  // keywords: ray-cast each anchor (V1 camera at its frame) onto the globe -> object-space cell
  const cam = new THREE.PerspectiveCamera();
  placeCamera(cam, CAMERA_V1, VIDEO.width / VIDEO.height);
  const ray = new THREE.Raycaster();
  const sphere = new THREE.Sphere(new THREE.Vector3(), 1);
  for (const k of KEYWORDS) {
    ray.setFromCamera(new THREE.Vector2(k.x * 2 - 1, 1 - k.y * 2), cam);
    const hit = ray.ray.intersectSphere(sphere, new THREE.Vector3());
    if (!hit) continue;
    hit.applyQuaternion(globeQuaternion(k.frame).invert()).normalize();
    const lat = Math.asin(hit.x);
    const lon = Math.atan2(hit.z, hit.y);
    const c0 = Math.floor(lat / cellW) + cols / 2;
    // anchors were measured at the text centre: take the row just below the hit point
    const r = Math.floor(-lon / cellH - 0.5) + rows / 2;
    const text = `>${k.word}<`;
    for (let j = 0; j < text.length; j++) {
      const c = c0 + j;
      if (c < 0 || c >= cols || r < 0 || r >= rows) continue;
      const i = (r * cols + c) * 4;
      data[i] = text.charCodeAt(j) - 32;
      data[i + 1] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, cols, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
};

/* ------------------------------------------------------------------ grain + dither */
class GrainDitherEffect extends Effect {
  constructor() {
    super(
      "GrainDither",
      /* glsl */ `
      uniform float uFrame;
      uniform float uGrain;
      uniform float uGamma;
      uniform vec2 uRes;
      uint pcgH(uint v) {
        uint s = v * 747796405u + 2891336453u;
        uint w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
        return (w >> 22u) ^ w;
      }
      float hpx(vec2 p, uint k) {
        return float(pcgH(uint(p.x) + 8192u * uint(p.y) + pcgH(uint(uFrame) * 2u + k))) / 4294967295.0;
      }
      vec3 toS(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      vec3 toL(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec2 p = floor(uv * uRes);
        // grain clumps scale with the output size (2 px at 1080p, 4 px at 4K)
        vec2 pg = floor(p / max(1.0, floor(uRes.y / 540.0)));
        vec3 s = toS(max(inputColor.rgb, 0.0));
        // display-space grade curve: deeper blacks between the glyphs
        s = pow(s, vec3(uGamma));
        float l = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float g1 = hpx(pg, 1u), n1 = hpx(p, 3u), n2 = hpx(p, 2u);
        // film grain (gamma space), faded out in pure black
        s += (g1 - 0.5) * uGrain * mix(0.5, 1.0, smoothstep(0.0, 0.06, l));
        // +/- 1 code value triangular dither against banding (not on pure black)
        s += (n1 + n2 - 1.0) / 255.0 * step(0.002, l);
        outputColor = vec4(toL(clamp(s, 0.0, 1.0)), inputColor.a);
      }`,
      {
        uniforms: new Map<string, THREE.Uniform>([
          ["uFrame", new THREE.Uniform(0)],
          ["uGrain", new THREE.Uniform(LOOK.grain)],
          ["uGamma", new THREE.Uniform(LOOK.gradeGamma)],
          ["uRes", new THREE.Uniform(new THREE.Vector2(1, 1))],
        ]),
      },
    );
  }
}

/* ------------------------------------------------------------------ the scene */
export type Globe = {
  render: (frame: number) => void;
  dispose: () => void;
};

export const createGlobe = (
  canvas: HTMLCanvasElement,
  bufferW: number,
  bufferH: number,
  rig: CameraRig,
): Globe => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
    stencil: false,
    depth: true,
  });
  renderer.setPixelRatio(1);
  renderer.setSize(bufferW, bufferH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in the post chain

  const scene = new THREE.Scene();
  scene.background = lin(PALETTE.background);
  const camera = new THREE.PerspectiveCamera();
  const aspect = VIDEO.width / VIDEO.height;
  // set near/far/projection before the post effects copy the camera settings (depth of field)
  placeCamera(camera, rig, aspect);
  // depth-based look settings (focus, fog, foreground dimming, key size) are in world units for a
  // distance of LOOK.referenceDistance to the middle of the visible surface; scale them with each
  // camera's own distance
  const depthScale = centreDistance(rig) / LOOK.referenceDistance;

  const cells = buildCells();
  const atlas = buildAtlas();
  const uniforms = {
    uAtlas: { value: atlas },
    uCells: { value: cells },
    uCellsDim: { value: new THREE.Vector2(GRID.cols, GRID.rows) },
    uCellSize: { value: new THREE.Vector2(GRID.cellW, GRID.cellH) },
    uTime: { value: 0 },
    uBlankRate: { value: GRID.blankRate },
    uFlickerRate: { value: GRID.flickerRate },
    uFlickerSpeed: { value: GRID.flickerSpeed },
    uGridLine: { value: GRID.gridLine },
    uSeed: { value: GRID.seed },
    uGlyphGain: { value: LOOK.glyphGain },
    uKeywordGain: { value: LOOK.keywordGain },
    uGlyphVar: { value: LOOK.glyphVariation },
    uGlyphCol: { value: lin(PALETTE.glyph) },
    uKeywordCol: { value: lin(PALETTE.keyword) },
    uGridCol: { value: lin(PALETTE.grid) },
    uSurfaceCol: { value: lin(PALETTE.surface) },
    uHazeCol: { value: lin(PALETTE.haze) },
    uBgCol: { value: lin(PALETTE.background) },
    uKeyPos: { value: keySpotWorld(rig) },
    uKeyRadius: { value: LOOK.keyRadius * depthScale },
    uKeyPower: { value: LOOK.keyPower },
    uKeyWide: { value: LOOK.keyWide },
    uKeySpread: { value: LOOK.keySpread },
    uRipple: { value: new THREE.Vector2(...LOOK.ripple) },
    uNear: { value: new THREE.Vector3(LOOK.near[0] * depthScale, LOOK.near[1] * depthScale, LOOK.near[2]) },
    uFill: { value: LOOK.fill },
    uHaze: { value: LOOK.haze },
    uHazePower: { value: LOOK.hazePower },
    uFogDensity: { value: LOOK.fogDensity / depthScale },
  };
  const globeMat = new THREE.ShaderMaterial({
    vertexShader: SPHERE_VERT,
    fragmentShader: SPHERE_FRAG,
    uniforms,
    extensions: { derivatives: true } as never,
  });
  const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 720, 360), globeMat);
  scene.add(globe);

  // orbit lines: thin, very bright (HDR) tubes so bloom gives them their glow
  const ringMat = new THREE.MeshBasicMaterial({ color: lin(PALETTE.ring).multiplyScalar(RINGS.intensity) });
  const plane = ringPlane();
  const rings = RINGS.lines.map(() => {
    const m = new THREE.Mesh(new THREE.BufferGeometry(), ringMat);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  const ringGeos = RINGS.lines.map((L) => new THREE.TorusGeometry(L.radius, RINGS.thickness, 6, 4000));
  // soft halo around each line: a wider tube that fades towards its silhouette (additive)
  const haloMat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: lin(PALETTE.ringHalo).multiplyScalar(RINGS.haloIntensity) } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uCol; varying vec3 vN; varying vec3 vV;
      void main() { float k = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uCol * pow(k, 3.0), 1.0); }`,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  });
  const haloGeos = RINGS.lines.map((L) => new THREE.TorusGeometry(L.radius, RINGS.thickness * RINGS.haloScale, 12, 4000));
  const halos = RINGS.lines.map((_, i) => {
    const m = new THREE.Mesh(haloGeos[i], haloMat);
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    scene.add(m);
    return m;
  });
  const placeRings = (frame: number) => {
    RINGS.lines.forEach((L, i) => {
      const m = rings[i];
      m.visible = RINGS.enabled && frame >= L.frames[0];
      halos[i].visible = false;
      if (!m.visible) return;
      if (m.geometry !== ringGeos[i]) m.geometry = ringGeos[i];
      const cx = interpolate(frame, [...L.frames], [...L.cx], { extrapolateRight: "clamp" });
      const cy = interpolate(frame, [...L.frames], [...L.cy], { extrapolateRight: "clamp" });
      m.matrixAutoUpdate = false;
      m.matrix.copy(plane.basis).setPosition(plane.origin.clone().addScaledVector(plane.e1, cx).addScaledVector(plane.e2, cy));
      m.matrixWorldNeedsUpdate = true;
      halos[i].visible = true;
      halos[i].matrix.copy(m.matrix);
      halos[i].matrixWorldNeedsUpdate = true;
    });
  };


  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  composer.addPass(new RenderPass(scene, camera));
  const dof = new DepthOfFieldEffect(camera, {
    worldFocusDistance: LOOK.focusDistance * depthScale,
    worldFocusRange: LOOK.focusRange * depthScale,
    // the bokeh kernel is measured in pixels: scale it with the output height so 1080p and 4K match
    bokehScale: (LOOK.bokehScale * bufferH) / 1080,
    resolutionScale: 1,
  });
  // asymmetric blur: the foreground defocuses sooner than the far field (as in the reference)
  dof.cocMaterial.fragmentShader = dof.cocMaterial.fragmentShader.replace(
    "smoothstep(0.0,focusRange,abs(signedDistance))",
    `smoothstep(0.0,focusRange*(signedDistance<0.0?${LOOK.focusNearScale.toFixed(4)}:${LOOK.focusFarScale.toFixed(4)}),abs(signedDistance))`,
  );
  dof.cocMaterial.needsUpdate = true;
  composer.addPass(new EffectPass(camera, dof));
  const bloom = new BloomEffect({
    mipmapBlur: true,
    luminanceThreshold: LOOK.bloomThreshold,
    luminanceSmoothing: LOOK.bloomSmoothing,
    intensity: LOOK.bloomIntensity,
    radius: LOOK.bloomRadius,
  });
  composer.addPass(new EffectPass(camera, bloom));
  const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  renderer.toneMappingExposure = LOOK.exposure;
  const grain = new GrainDitherEffect();
  (grain.uniforms.get("uRes")!.value as THREE.Vector2).set(bufferW, bufferH);
  const finals: Effect[] = [tone, grain];
  if (LOOK.vignette > 0) finals.splice(1, 0, new VignetteEffect({ darkness: LOOK.vignette, offset: 0.3 }));
  composer.addPass(new EffectPass(camera, ...finals));
  composer.setSize(bufferW, bufferH, false);

  const render = (frame: number) => {
    const t = frame / VIDEO.fps;
    placeCamera(camera, rig, aspect);
    globe.quaternion.copy(globeQuaternion(frame));
    placeRings(frame);
    uniforms.uTime.value = t;
    grain.uniforms.get("uFrame")!.value = frame;
    composer.render(1 / VIDEO.fps);
    renderer.getContext().finish();
  };

  const dispose = () => {
    composer.dispose();
    renderer.dispose();
    atlas.dispose();
    cells.dispose();
    renderer.forceContextLoss();
  };
  return { render, dispose };
};
