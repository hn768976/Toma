import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BARREL, CAMERA, COLORS, DURATION_FRAMES, LOOP_PITCHES, TIERS, Variant } from "../config";
import { LOOK } from "../look";
import { makeBarrelBody, makeBarrelLid } from "./geometry";
import { makeBarrelColorTexture, makeBarrelRoughnessTexture, makeLabelEmissiveTexture } from "./textures";
import { PostFX } from "./PostFX";

RectAreaLightUniformsLib.init();

const DEG = Math.PI / 180;

/**
 * Camera and lights stay fixed; the barrels slide by `phase * LOOP_PITCHES`
 * pitches.  The rows repeat every LOOP_PITCHES barrels, so phase 1 equals
 * phase 0 exactly: the loop is seamless and frame N (= 0) is byte-identical
 * to frame 0.
 */
export const BarrelScene: React.FC<{ frame: number; variant: Variant; aspect: number }> = ({ frame, variant, aspect }) => {
  const { gl, scene, set } = useThree();
  const cam = CAMERA[variant];
  const phase = (frame % DURATION_FRAMES) / DURATION_FRAMES;
  const shift = phase * LOOP_PITCHES * BARREL.pitch;

  const camera = useMemo(() => {
    const vfov = 2 * Math.atan(Math.tan((cam.hfovDeg * DEG) / 2) / aspect) / DEG;
    const c = new THREE.PerspectiveCamera(vfov, aspect, 0.1, 80);
    c.position.set(...cam.position);
    c.rotation.order = "YXZ";
    c.rotation.set(cam.pitchDeg * DEG, cam.yawDeg * DEG, 0);
    c.updateMatrixWorld();
    return c;
  }, [cam, aspect]);

  useLayoutEffect(() => {
    set({ camera });
  }, [camera, set]);

  // environment for subtle reflections in the satin paint
  useLayoutEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = LOOK.envIntensity;
    scene.background = new THREE.Color(COLORS.background);
    scene.fog = new THREE.FogExp2(new THREE.Color(LOOK.fogColor).getHex(), LOOK.fogDensity);
    return () => {
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  const { body, lid, mat, lidMat } = useMemo(() => {
    const map = makeBarrelColorTexture();
    const roughnessMap = makeBarrelRoughnessTexture(LOOK.paintRoughness);
    const mat = new THREE.MeshPhysicalMaterial({
      map,
      roughness: 1,
      roughnessMap,
      metalness: 0,
      clearcoat: LOOK.paintClearcoat,
      clearcoatRoughness: LOOK.paintClearcoatRoughness,
      emissive: new THREE.Color("#ffffff"),
      emissiveMap: makeLabelEmissiveTexture(),
      emissiveIntensity: LOOK.labelSelfLight,
    });
    const lidMat = new THREE.MeshPhysicalMaterial({
      color: COLORS.paint,
      roughness: LOOK.paintRoughness,
      clearcoat: LOOK.paintClearcoat,
      clearcoatRoughness: LOOK.paintClearcoatRoughness,
    });
    return { body: makeBarrelBody(), lid: makeBarrelLid(), mat, lidMat };
  }, []);

  // instance transforms
  const [i0, i1] = cam.extent;
  const count = TIERS.length * (i1 - i0 + 1);
  const bodies = useMemo(() => {
    const m = new THREE.InstancedMesh(body, mat, count);
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [body, mat, count]);
  const lids = useMemo(() => {
    const m = new THREE.InstancedMesh(lid, lidMat, count);
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [lid, lidMat, count]);

  {
    const o = new THREE.Object3D();
    let k = 0;
    const tint = new THREE.Color();
    for (const [t, tier] of TIERS.entries()) {
      tint.setScalar(LOOK.tierBrightness[t] ?? 1);
      for (let i = i0; i <= i1; i++) {
        const idx = ((i % LOOP_PITCHES) + LOOP_PITCHES) % LOOP_PITCHES;
        o.position.set((i + tier.xOffset) * BARREL.pitch - shift, tier.y, tier.z);
        // label is at u = 0.5 (local -Z); turn it to face the camera, then apply yaw
        o.rotation.set(0, Math.PI + tier.yaw[idx] * DEG, 0);
        o.updateMatrix();
        bodies.setMatrixAt(k, o.matrix);
        lids.setMatrixAt(k, o.matrix);
        bodies.setColorAt(k, tint);
        lids.setColorAt(k, tint);
        k++;
      }
    }
    bodies.instanceMatrix.needsUpdate = true;
    lids.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    if (lids.instanceColor) lids.instanceColor.needsUpdate = true;
  }

  // lights (fixed relative to camera rig)
  const lights = useMemo(() => {
    const g = new THREE.Group();
    const st = LOOK.strip;
    const rect = new THREE.RectAreaLight(st.color, st.intensity, st.width, st.height);
    rect.position.set(...st.position);
    rect.lookAt(new THREE.Vector3(...st.target));
    g.add(rect);
    const key = new THREE.DirectionalLight(LOOK.key.color, LOOK.key.intensity);
    key.position.set(...LOOK.key.direction);
    g.add(key);
    const fill = new THREE.DirectionalLight(LOOK.fill.color, LOOK.fill.intensity);
    fill.position.set(...LOOK.fill.direction);
    fill.target.position.set(0, 0, 0);
    g.add(fill);
    g.add(fill.target);
    g.add(new THREE.HemisphereLight(LOOK.ambient.sky, LOOK.ambient.ground, LOOK.ambient.intensity));
    return g;
  }, []);

  return (
    <>
      <primitive object={lights} />
      <primitive object={bodies} />
      <primitive object={lids} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
        <planeGeometry args={[200, 60]} />
        <meshBasicMaterial color={COLORS.floor} />
      </mesh>
      <PostFX camera={camera} frame={frame} />
    </>
  );
};
