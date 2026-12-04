import { createPortal, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { CameraSetup, DURATION_FRAMES, LATTICE, LIGHTS, Palette } from "./config";
import { buildLattice } from "./lattice";
import { Look } from "./look";
import { makeCubeMaterial, makeLightUniforms, makeTrussMaterial } from "./materials";
import { applyLook, makePostFX } from "./postfx";

/** x of light #0 at a frame: the train advances two lights per colour cycle, so it loops. */
/** Depth of the side blocks: 0 at the loop seam, −sideRecess at mid-loop (cosine, seamless). */
export const sideZ = (frame: number) => -LATTICE.sideRecess * 0.5 * (1 - Math.cos((2 * Math.PI * frame) / DURATION_FRAMES));
export const lightX0 = (frame: number) => LIGHTS.x0 + ((2 * LIGHTS.spacing) / LIGHTS.cycleFrames) * frame;

type Props = { cameraSetup: CameraSetup; palette: Palette; look: Look; frame: number };

/** Lives inside ThreeCanvas. Owns a private scene (so R3F's own pass draws nothing)
 *  and renders it through the post chain once per Remotion frame. */
const LatticeRenderer: React.FC<Props & { width: number; height: number }> = ({ cameraSetup, palette, look, frame, width, height }) => {
  const gl = useThree((s) => s.gl);
  const scene = useMemo(() => new THREE.Scene(), []);
  const shared = useMemo(() => makeLightUniforms(), []);
  const mats = useMemo(
    () => ({ front: makeCubeMaterial(shared, 0), back: makeCubeMaterial(shared, 1), rail: makeTrussMaterial(shared, true), rung: makeTrussMaterial(shared, false) }),
    [shared],
  );
  const lattice = useMemo(() => buildLattice(cameraSetup.grid, mats.front, mats.back, mats.rail, mats.rung), [cameraSetup.grid, mats]);
  const camera = useMemo(() => {
    const c = new THREE.PerspectiveCamera(cameraSetup.fovDeg, width / height, 0.1, 400);
    c.position.set(...cameraSetup.position);
    c.lookAt(new THREE.Vector3(...cameraSetup.target));
    c.updateMatrixWorld();
    return c;
  }, [cameraSetup, width, height]);
  const fx = useMemo(() => makePostFX(gl, scene, camera, look), [gl, scene, camera, look]);
  const hold = useRef<number | null>(null);

  useLayoutEffect(() => {
    hold.current = delayRender(`Lattice frame ${frame}`);
  }, [frame]);

  useEffect(() => {
    // Every visual value below is a function of `frame` only.
    shared.uLx0.value = lightX0(frame);
    lattice.sides.position.z = sideZ(frame);
    shared.uLy.value = LIGHTS.y;
    shared.uLz.value = -LIGHTS.depth;
    shared.uSpacing.value = LIGHTS.spacing;
    shared.uRho.value = LIGHTS.depth;
    shared.uBeta.value = LIGHTS.beta;
    shared.uColA.value.set(...palette.lightA);
    shared.uColB.value.set(...palette.lightB);
    shared.uCam.value.copy(camera.position);
    shared.uAmbient.value = look.ambient;
    shared.uBetaD.value = look.directBeta;
    shared.uDirect.value = look.directGain;
    const f = mats.front.uniforms, b = mats.back.uniforms;
    f.uTrans.value = look.transmission; f.uSide.value = look.sideGain; f.uRim.value = look.rimGain;
    f.uWall.value = look.innerWallGain; f.uWallWidth.value = look.innerWallWidth; f.uFrostL.value = look.frostLarge; f.uFrostF.value = look.frostFine;
    b.uBack.value = look.backLayerGain; b.uFrostL.value = look.frostLarge; b.uFrostF.value = look.frostFine;
    mats.rail.uniforms.uLeakMul.value = 1;
    mats.rung.uniforms.uLeakMul.value = look.rungLeak;
    for (const t of [mats.rail.uniforms, mats.rung.uniforms]) {
      t.uAlbedo.value = look.trussAlbedo; t.uSilhouette.value = look.trussSilhouette; t.uSpec.value = look.trussSpecular; t.uShine.value = look.trussShininess;
    }
    shared.uCoreGain.value = look.coreGain;
    shared.uCoreBeta.value = look.coreBeta;
    shared.uLeakGain.value = look.leakGain;
    shared.uLeakStretch.value = look.leakStretch;
    shared.uLeakBeta.value = look.leakBeta;
    shared.uWallBeta.value = look.innerWallBeta;
    shared.uAbsX.value = look.absorbX;
    shared.uAbsY.value = look.absorbY;
    shared.uLeakV.value = look.leakVertical;
    shared.uGlint.value = look.glint.gain;
    shared.uSideStrip.value = look.sideStrip.gain;
    shared.uSideStretch.value = look.sideStrip.stretch;
    shared.uSideBeta.value = look.sideStrip.beta;
    shared.uSideX.value = LATTICE.windowHalf + 0.5;
    shared.uSideY.value = look.sideStrip.yFalloff;
    shared.uSideH.value = look.sideStrip.horizontal;
    shared.uGlintStretch.value = look.glint.stretch;
    shared.uGlintBeta.value = look.glint.beta;
    shared.uGlintWidth.value = look.glint.width;
    shared.uGlintIrr.value = look.glint.irregular;
    applyLook(fx, look, frame);
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; // the grade outputs display values itself
    gl.toneMapping = THREE.NoToneMapping;
    fx.composer.setSize(width, height);
    fx.composer.render(0);
    if (hold.current !== null) {
      continueRender(hold.current);
      hold.current = null;
    }
  }, [frame, shared, mats, lattice, palette, look, camera, fx, gl, width, height]);

  return createPortal(<primitive object={lattice.group} />, scene);
};

export const CubeLattice: React.FC<{ cameraSetup: CameraSetup; palette: Palette; look: Look; frameOverride?: number }> = ({
  cameraSetup,
  palette,
  look,
  frameOverride,
}) => {
  const current = useCurrentFrame();
  // lights and grain are periodic in DURATION_FRAMES; wrapping makes frame N exactly frame 0
  const frame = (frameOverride ?? current) % DURATION_FRAMES;
  const { width, height } = useVideoConfig();
  // Draw at device resolution: 4K at --scale=1, 1080p at --scale=0.5.
  const dpr = useMemo(() => Math.min(1, typeof window === "undefined" ? 1 : window.devicePixelRatio || 1), []);
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={dpr}
        gl={{ antialias: false, preserveDrawingBuffer: true, alpha: false, powerPreference: "high-performance" }}
        onCreated={(s) => {
          s.gl.autoClear = false; // R3F's own pass must not wipe the composited frame
        }}
      >
        <LatticeRenderer cameraSetup={cameraSetup} palette={palette} look={look} frame={frame} width={width} height={height} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
