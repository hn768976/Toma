// Procedural server-rack scene: a stack of 2U 24-bay storage chassis and 1U servers, seen
// at a grazing angle from the right while the camera trucks along the rack face.
import * as THREE from "three";
import { Builder } from "./engine/Stage";
import { hash01, mulberry32 } from "./engine/random";
import { CAMERA, DURATION_IN_FRAMES, Palette, RACK } from "./config";
import { LOOK } from "./look";
import { GlbPart, parseGlb } from "./engine/glb";
import caddyGlb from "./models/caddy";
import server1uGlb from "./models/server1u";

const rngTex = mulberry32(0x5eed01);

const c = (hex: string) => new THREE.Color(hex);
const smooth = (t: number) => t * t * (3 - 2 * t);

// ---------- procedural textures (canvas, seeded) ----------
const noiseCanvas = (size: number, streak: number, seed: number) => {
  const r = mulberry32(seed);
  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(size, size);
  // multi-scale value noise: large blotches + medium streaks + fine grain
  const grid = (n: number) => Array.from({ length: n * n }, () => r());
  const lv = [grid(4), grid(16), grid(64)];
  const sample = (arr: number[], n: number, x: number, y: number) => {
    const fx = (x / size) * n;
    const fy = (y / size) * n;
    const x0 = Math.floor(fx) % n;
    const y0 = Math.floor(fy) % n;
    const x1 = (x0 + 1) % n;
    const y1 = (y0 + 1) % n;
    const tx = smooth(fx - Math.floor(fx));
    const ty = smooth(fy - Math.floor(fy));
    const a = arr[y0 * n + x0] * (1 - tx) + arr[y0 * n + x1] * tx;
    const b = arr[y1 * n + x0] * (1 - tx) + arr[y1 * n + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
  const colStreak = Array.from({ length: size }, () => r());
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v =
        0.5 * sample(lv[0], 4, x, y) +
        0.3 * sample(lv[1], 16, x, y) +
        0.12 * sample(lv[2], 64, x, y) +
        streak * (colStreak[x] - 0.5) +
        0.08 * (r() - 0.5);
      const o = (y * size + x) * 4;
      const b = Math.max(0, Math.min(255, Math.round(v * 255)));
      img.data[o] = img.data[o + 1] = img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

const ventCanvas = () => {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 96;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#4a5470";
  g.fillRect(0, 0, cv.width, cv.height);
  // horizontal slats in short blocks
  for (let y = 6; y < cv.height - 4; y += 9) {
    for (let x = 4; x < cv.width - 4; x += 64) {
      g.fillStyle = "#05060a";
      g.fillRect(x, y, 58, 4);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const postHolesCanvas = () => {
  const cv = document.createElement("canvas");
  cv.width = 32;
  cv.height = 512;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#2a3040";
  g.fillRect(0, 0, 32, 512);
  for (let y = 4; y < 512; y += 16) {
    g.fillStyle = "#020306";
    g.fillRect(10, y, 12, 9);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  return t;
};

// ---------- environment: procedural soft-box room for reflections ----------
const buildEnv = (renderer: THREE.WebGLRenderer, p: Palette) => {
  const envScene = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(10, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { top: { value: c(p.envTop) }, bottom: { value: c(p.envBottom) } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0);} ",
      fragmentShader:
        "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y*0.5+0.5,0.0,1.0); gl_FragColor = vec4(mix(bottom, top, pow(h,1.6))*0.6, 1.0);} ",
    }),
  );
  envScene.add(sky);
  const box = (col: string, k: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: c(col).multiplyScalar(k), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    envScene.add(m);
  };
  box(p.key, 5, 8, 3, [-3, 4, 5]); // large cool softbox front-left-up (gloss gradient on the faces)
  box(p.rim, 3, 8, 1.2, [0, 7, 2]); // overhead strip (rail highlights)
  box(p.warm, 1.2, 1.5, 6, [7, 0, -2]); // warm strip to the right (behind)
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(envScene, 0.02);
  pm.dispose();
  return rt.texture;
};

// ---------- the scene ----------
export const makeRackBuilder = (p: Palette): Builder => ({ renderer, pxH }) => {
  const scene = new THREE.Scene();
  scene.background = c(p.fog);
  scene.fog = new THREE.FogExp2(c(p.fog), LOOK.fogDensity);
  scene.environment = buildEnv(renderer, p);
  scene.environmentIntensity = LOOK.envIntensity;

  const camera = new THREE.PerspectiveCamera(CAMERA.fov, 16 / 9, 0.01, 6);

  // lights (all coloured)
  scene.add(new THREE.HemisphereLight(c(p.envTop), c(p.envBottom), LOOK.hemiIntensity));
  const key = new THREE.DirectionalLight(c(p.key), p.keyIntensity);
  key.position.set(-1.0, 0.8, 0.55);
  scene.add(key);
  const warm = new THREE.DirectionalLight(c(p.warm), p.warmIntensity);
  warm.position.set(1.0, 0.0, -0.2); // grazing from behind-right: side faces only (no top faces)
  scene.add(warm);
  const warmPt = new THREE.PointLight(c(p.warm), 0, 0, 2);
  warmPt.position.set(0.75, 0.12, 0.12);
  scene.add(warmPt);
  // top-down falloff light: caddy tops brighter than their bottoms (inverse-square gradient)
  const topLight = new THREE.PointLight(c(p.key), 0.06, 0, 2);
  topLight.position.set(0.3, 0.22, 0.14);
  scene.add(topLight);
  // key from the upper left: point light, so brightness falls off across the rows left -> right
  const keyPt = new THREE.PointLight(c(p.keyPoint), LOOK.keyPointIntensity, 0, 2);
  keyPt.position.set(-0.12, 0.38, 0.3);
  scene.add(keyPt);
  // rim on the handles, from behind-left
  const handleRim = new THREE.DirectionalLight(c(p.handleRim), LOOK.handleRimIntensity);
  handleRim.position.set(-1.0, 0.35, -0.55);
  scene.add(handleRim);
  const rim = new THREE.DirectionalLight(c(p.rim), 1.6);
  rim.position.set(0.1, 1.0, 0.35);
  scene.add(rim);

  const noise = noiseCanvas(256, 0.25, 0x77);
  noise.repeat.set(1, 1);
  const U = RACK.unit;
  const W = RACK.chassisWidth;
  const pitch = RACK.bayPitch;

  // ---- materials for the rack frame ----
  const mChassis = new THREE.MeshStandardMaterial({ color: c(p.chassis), metalness: 0.85, roughness: 0.32, roughnessMap: noise, emissive: c(p.rim), emissiveIntensity: 0.05 });
  const mBack = new THREE.MeshStandardMaterial({ color: c("#020309"), metalness: 0.2, roughness: 0.9 });
  const mHandle = new THREE.MeshStandardMaterial({ color: c(p.handle), metalness: 0.6, roughness: 0.42 });
  const mPost = new THREE.MeshStandardMaterial({ color: c("#8a9ac8"), map: postHolesCanvas(), metalness: 0.7, roughness: 0.35 });

  // ---- Sculta models: drive caddy and 1U server front (see models/*.sculta) ----
  const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const ledMat = () => new THREE.MeshBasicMaterial({ color: 0xffffff });
  const materialFor = (part: GlbPart): THREE.Material => {
    switch (part.material) {
      case "body": return std({ color: c(p.body), metalness: 0.35, roughness: 0.5, roughnessMap: noise, bumpMap: noise, bumpScale: 0.4 });
      case "head": return std({ color: c(p.plate), metalness: 0.2, roughness: 0.62 }); // matte, no emissive glow
      case "edge": return std({ color: c(p.latch), metalness: 0.35, roughness: 0.55, emissive: c(p.latch), emissiveIntensity: 0.045 });
      case "grip": return std({ color: c("#04050a"), metalness: 0.1, roughness: 0.95 });
      case "strip": return std({ color: c("#04060e"), metalness: 0.5, roughness: 0.5 });
      case "tab": return std({ color: c(p.tab), metalness: 0.1, roughness: 0.7 });
      case "foot": return std({ color: c(p.rim).multiplyScalar(0.35), metalness: 0.2, roughness: 0.8, emissive: c(p.rim), emissiveIntensity: 0.28 });
      case "grille": return std({ color: c(p.body).multiplyScalar(0.6), metalness: 0.0, roughness: 0.95 });
      case "rail": return std({ color: c(p.rim).multiplyScalar(0.7), metalness: 0.85, roughness: 0.3, emissive: c(p.rim), emissiveIntensity: 0.12 });
      case "panel": return std({ color: c(p.serverPanel), metalness: 0.6, roughness: 0.35, roughnessMap: noise });
      case "bay": return std({ color: c(p.plate).multiplyScalar(0.55), metalness: 0.4, roughness: 0.45 });
      case "latch": return std({ color: c("#d8e0f0"), metalness: 0.95, roughness: 0.18 });
      case "latch_tab": return std({ color: c(p.latch), metalness: 0.3, roughness: 0.4 });
      case "led_d": return new THREE.MeshBasicMaterial({ color: c(p.led).multiplyScalar(0.12) });
      case "led_g":
      case "led_s": return ledMat();
      default: return std({ color: part.color, metalness: part.metallic, roughness: part.roughness });
    }
  };
  const instanceParts = (parts: GlbPart[], matrices: THREE.Matrix4[]) => {
    const byName: Record<string, THREE.InstancedMesh> = {};
    for (const part of parts) {
      const m = new THREE.InstancedMesh(part.geometry, materialFor(part), matrices.length);
      matrices.forEach((mt, i) => m.setMatrixAt(i, mt));
      m.instanceMatrix.needsUpdate = true;
      scene.add(m);
      byName[part.material] = m;
    }
    return byName;
  };

  // y of the main chassis centre: everything is placed so that it sits at y = 0
  let yAcc = 0;
  const chassisY: number[] = [];
  RACK.stack.forEach((s) => {
    chassisY.push(yAcc);
    yAcc += s.u * U;
  });
  const yOff = -(chassisY[RACK.mainIndex] + U); // main 2U centre -> 0

  const box = new THREE.BoxGeometry(1, 1, 1);
  const driveStacks = RACK.stack.map((s, i) => ({ ...s, y: chassisY[i] + yOff })).filter((s) => s.type === "drives");
  const caddyMatrices: THREE.Matrix4[] = [];
  const ledBase: { idx: number; period: number; duty: number; phase: number; mode: number }[] = [];
  const x0 = 0.008;
  driveStacks.forEach((s) => {
    const H = s.u * U;
    const y0 = s.y;
    // chassis shell
    const back = new THREE.Mesh(box, mBack);
    back.scale.set(W, H, 0.004);
    back.position.set(W / 2, y0 + H / 2, -0.012);
    scene.add(back);
    for (const yy of [y0 + 0.0018, y0 + H - 0.0018]) {
      const rail = new THREE.Mesh(box, mChassis);
      rail.scale.set(W, 0.0036, 0.014);
      rail.position.set(W / 2, yy, -0.0065); // recessed behind the caddy fronts
      scene.add(rail);
    }
    for (let i = 0; i < RACK.bays; i++) {
      const idx = caddyMatrices.length;
      caddyMatrices.push(new THREE.Matrix4().makeTranslation(x0 + (i + 0.5) * pitch, y0 + 0.0035, 0.0005));
      // each LED blinks on its own seeded rhythm: steady, slow heartbeat, or fast activity
      const r = hash01(idx * 7 + 3);
      ledBase.push({
        idx,
        mode: r < 0.3 ? 0 : r < 0.7 ? 1 : 2,
        period: 0.35 + 2.4 * hash01(idx * 29 + 5),
        duty: 0.25 + 0.55 * hash01(idx * 31 + 11),
        phase: hash01(idx * 13 + 1),
      });
    }
    // rack ears at both ends; U handle on the left end only (the right end meets the cabinet frame)
    for (const side of [-1, 1]) {
      const ex = side < 0 ? -0.011 : W + 0.011;
      const ear = new THREE.Mesh(box, mChassis);
      ear.scale.set(0.02, H - 0.001, 0.004);
      ear.position.set(ex, y0 + H / 2, 0.0);
      scene.add(ear);
      const path = new THREE.CurvePath<THREE.Vector3>();
      const zf = 0.024;
      const a = y0 + 0.012;
      const b = y0 + H - 0.012;
      const r = 0.008;
      path.add(new THREE.LineCurve3(new THREE.Vector3(ex, a, 0), new THREE.Vector3(ex, a, zf - r)));
      path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(ex, a, zf - r), new THREE.Vector3(ex, a, zf), new THREE.Vector3(ex, a + r, zf)));
      path.add(new THREE.LineCurve3(new THREE.Vector3(ex, a + r, zf), new THREE.Vector3(ex, b - r, zf)));
      path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(ex, b - r, zf), new THREE.Vector3(ex, b, zf), new THREE.Vector3(ex, b, zf - r)));
      path.add(new THREE.LineCurve3(new THREE.Vector3(ex, b, zf - r), new THREE.Vector3(ex, b, 0)));
      if (side < 0) {
        const h = new THREE.Mesh(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 64, 0.0046, 16, false), mHandle);
        scene.add(h);
      }
    }
  });
  const caddy = instanceParts(parseGlb(caddyGlb), caddyMatrices);
  const leds = caddy["led_g"];
  const ledCol = c(p.led);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < caddyMatrices.length; i++) leds.setColorAt(i, ledCol);

  // 1U servers (Sculta model): vent slots, a small drive bay, a latch, rails, a status LED
  const serverMatrices: THREE.Matrix4[] = [];
  RACK.stack.forEach((s, i) => {
    if (s.type !== "server") return;
    const y0 = chassisY[i] + yOff;
    const back = new THREE.Mesh(box, mBack);
    back.scale.set(W, U, 0.004);
    back.position.set(W / 2, y0 + U / 2, -0.012);
    scene.add(back);
    serverMatrices.push(new THREE.Matrix4().makeTranslation(0, y0, 0));
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(box, mChassis);
      ear.scale.set(0.02, U - 0.001, 0.004);
      ear.position.set(side < 0 ? -0.011 : W + 0.011, y0 + U / 2, 0);
      scene.add(ear);
    }
  });
  const servers = instanceParts(parseGlb(server1uGlb), serverMatrices);
  for (let i = 0; i < serverMatrices.length; i++) servers["led_s"].setColorAt(i, c(p.led).multiplyScalar(p.ledIntensity * 0.8));

  // rack posts (left and right) with square holes and a few amber status lights
  const postH = yAcc + 0.4;
  const mkPost = (x: number) => {
    const post = new THREE.Mesh(box, mPost);
    post.scale.set(0.018, postH, 0.03);
    post.position.set(x, yOff + yAcc / 2, -0.004);
    (post.material as THREE.MeshStandardMaterial).map!.repeat.set(1, postH / 0.16);
    scene.add(post);
  };
  mkPost(-0.032);
  mkPost(W + 0.032);
  const amberMat = new THREE.MeshBasicMaterial({ color: c(p.amber).multiplyScalar(2.4) });
  for (let k = 0; k < 14; k++) {
    const a = new THREE.Mesh(box, amberMat);
    a.scale.set(0.0025, 0.002, 0.001);
    a.position.set(-0.05, yOff + k * 0.018 - 0.02, 0.012);
    scene.add(a);
  }
  // neighbouring cabinet to the left: door frame, perforated door, a few status lights
  const doorTex = ventCanvas();
  doorTex.wrapS = doorTex.wrapT = THREE.RepeatWrapping;
  doorTex.repeat.set(1, 6);
  const door = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color: c("#3a4060"), map: doorTex, metalness: 0.6, roughness: 0.5 }));
  door.scale.set(0.004, postH, 0.12);
  door.position.set(-0.075, yOff + yAcc / 2, 0.04);
  door.rotation.y = 0.25;
  scene.add(door);
  for (const x of [-0.06, -0.14, -0.2]) {
    const f = new THREE.Mesh(box, mChassis);
    f.scale.set(0.02, postH, 0.03);
    f.position.set(x, yOff + yAcc / 2, x * 0.25);
    scene.add(f);
  }
  for (let k = 0; k < 16; k++) {
    const a = new THREE.Mesh(box, amberMat);
    a.scale.set(0.003, 0.0022, 0.001);
    a.position.set(-0.115, yOff + k * 0.016 - 0.12, 0.01);
    scene.add(a);
  }
  for (let k = 0; k < 36; k++) {
    const a = new THREE.Mesh(box, amberMat);
    a.scale.set(0.006, 0.005, 0.001);
    a.position.set(-0.06 - 0.012 * (k % 2), yOff + k * 0.012 - 0.2, 0.035);
    scene.add(a);
  }
  // soft blue haze glowing in front of the far (left) end of the rack
  const hazeCv = document.createElement("canvas");
  hazeCv.width = hazeCv.height = 128;
  const hg = hazeCv.getContext("2d")!;
  const grad = hg.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.5, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  hg.fillStyle = grad;
  hg.fillRect(0, 0, 128, 128);
  const hazeTex = new THREE.CanvasTexture(hazeCv);
  const haze = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: hazeTex, color: c(p.key).multiplyScalar(LOOK.hazeStrength), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, fog: false, transparent: true }),
  );
  haze.scale.set(0.35, 0.5, 1);
  haze.position.set(-0.06, 0.0, 0.05);
  scene.add(haze);
  // bright metal edge of the neighbouring cabinet frame (catches the key light)
  const edgeMat = new THREE.MeshStandardMaterial({ color: c("#b0c0ff"), metalness: 0.95, roughness: 0.18, emissive: c(p.rim), emissiveIntensity: 1.4 });
  const edge = new THREE.Mesh(box, edgeMat);
  edge.scale.set(0.004, postH, 0.004);
  edge.position.set(-0.085, yOff + yAcc / 2, 0.03);
  scene.add(edge);
  // cabinet frame beyond the right end of the rack + the next cabinet's side
  const frame = new THREE.Mesh(box, mChassis);
  frame.scale.set(0.03, postH, 0.06);
  frame.position.set(W + 0.07, yOff + yAcc / 2, 0.01);
  scene.add(frame);
  const side = new THREE.Mesh(box, mBack);
  side.scale.set(0.004, postH, 0.5);
  side.position.set(W + 0.09, yOff + yAcc / 2, -0.2);
  scene.add(side);
  const glowStrip = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: c(p.warm).multiplyScalar(2.2) }));
  glowStrip.scale.set(0.012, postH, 0.004);
  glowStrip.position.set(W + 0.11, yOff + yAcc / 2, -0.08);
  scene.add(glowStrip);

  // floating dust catching the light (fixed positions, slow frame-driven drift)
  const dustN = 260;
  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(dustN * 3);
  const dustBase = Array.from({ length: dustN }, () => [rngTex() * 0.7 - 0.05, rngTex() * 0.4 - 0.2, rngTex() * 0.16 + 0.01, rngTex()]);
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: c(p.rim).multiplyScalar(0.5), size: 0.0007, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false }),
  );
  scene.add(dust);

  const vFrom = (a: readonly number[]) => new THREE.Vector3(a[0], a[1], a[2]);
  const P0 = vFrom(CAMERA.from.pos);
  const P1 = vFrom(CAMERA.to.pos);
  const T0 = vFrom(CAMERA.from.target);
  const T1 = vFrom(CAMERA.to.target);
  const look = { ...LOOK.post, dof: { ...LOOK.post.dof } };
  void pxH;

  const update = (frame: number) => {
    const t = frame / (DURATION_IN_FRAMES - 1);
    // near-linear truck with a gentle ease at both ends
    const e = t; // the reference truck is linear (≈12 px/s at 596 px wide)
    camera.position.lerpVectors(P0, P1, e);
    const tgt = new THREE.Vector3().lerpVectors(T0, T1, e);
    camera.lookAt(tgt);
    look.dof.focusDistance = camera.position.distanceTo(tgt) * 0.97; // middle rows sharp; near-right edge softens slightly
    // LED activity: deterministic per LED and per frame
    const tSec = frame / 30;
    for (const l of ledBase) {
      let on = 1;
      if (l.mode === 1) on = ((tSec / l.period + l.phase) % 1) < l.duty ? 1 : 0; // own heartbeat
      if (l.mode === 2) on = hash01(l.idx * 977 + Math.floor(tSec * (4 + 8 * l.phase) + l.phase * 50)) > 0.4 ? 1 : 0; // activity
      leds.setColorAt(l.idx, tmpCol.copy(ledCol).multiplyScalar(p.ledIntensity * (on ? 0.55 + 0.45 * hash01(l.idx * 53 + 7) : 0.06)));
    }
    leds.instanceColor!.needsUpdate = true;
    for (let i = 0; i < dustN; i++) {
      const d = dustBase[i];
      dustPos[i * 3] = d[0] + 0.004 * Math.sin(frame * 0.02 + d[3] * 6.28);
      dustPos[i * 3 + 1] = d[1] + frame * 0.00003 * (0.5 + d[3]);
      dustPos[i * 3 + 2] = d[2];
    }
    dustGeo.attributes.position.needsUpdate = true;
  };

  return { scene, camera, look, update: (f) => update(f) };
};
