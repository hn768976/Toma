import * as THREE from "three";
import { parseGlb } from "./glb";
import { ROBOT_PARTS_GLB_B64 } from "./robotPartsData";

// Original service-robot design. Rigid shell parts are modelled in Sculta
// (models/robot-parts.sculta → embedded GLB); posing happens here in three.js.
// Dark ball joints with visible gaps sit at shoulders, elbows, hips and knees;
// dark panel inlays on chest, thighs and shins; a dark visor face with two eyes.

export type RobotMaterials = {
  shell: THREE.Material;
  joint: THREE.Material;
  visor: THREE.Material;
  eye?: THREE.Material;
};

export type ArmPose = { raise: number; out: number; twist: number; elbow: number; wrist: number };
export type RobotPose = {
  spineBend: number;
  spineTwist: number;
  headYaw: number;
  headPitch: number;
  bob: number;
  left: ArmPose;
  right: ArmPose;
  legShift: number;
};

export const restArm = (): ArmPose => ({ raise: 0.05, out: 0.12, twist: 0, elbow: -0.25, wrist: 0 });

const PARTS = parseGlb(ROBOT_PARTS_GLB_B64);
const sph = (r: number) => new THREE.SphereGeometry(r, 40, 28);

export class Robot {
  root = new THREE.Group();
  hips = new THREE.Group();
  spine = new THREE.Group();
  neck = new THREE.Group();
  head = new THREE.Group();
  shoulders: { L: THREE.Group; R: THREE.Group };
  elbows: { L: THREE.Group; R: THREE.Group };
  wrists: { L: THREE.Group; R: THREE.Group };
  hipsJ: { L: THREE.Group; R: THREE.Group };
  knees: { L: THREE.Group; R: THREE.Group };

  constructor(m: RobotMaterials) {
    const matFor = (name: string) => (name === "dark" ? m.joint : m.shell);
    const part = (name: string, pos: [number, number, number] = [0, 0, 0], mat?: THREE.Material) => {
      const p = PARTS[name];
      const o = new THREE.Mesh(p.geometry, mat ?? matFor(p.material));
      o.position.set(...pos);
      return o;
    };
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scale?: [number, number, number]) => {
      const o = new THREE.Mesh(g, mat);
      o.position.set(...pos);
      if (scale) o.scale.set(...scale);
      return o;
    };
    this.root.add(this.hips);
    this.hips.position.y = 0.8;
    this.hips.add(mesh(sph(1), m.joint, [0, 0, 0], [0.15, 0.085, 0.11]));
    // legs: dark hip ball, gap, thigh shell (+inlay), dark knee ball, gap, shin shell (+inlay), boot
    const leg = (side: 1 | -1) => {
      const hip = new THREE.Group();
      hip.position.set(0.1 * side, -0.04, 0);
      hip.add(mesh(sph(0.06), m.joint, [0, 0, 0]));
      hip.add(part("thigh", [0, -0.045, 0]));
      hip.add(part("thigh_panel", [0, -0.045, 0]));
      const knee = new THREE.Group();
      knee.position.y = -0.33;
      knee.add(mesh(sph(0.052), m.joint, [0, 0, 0]));
      // knee pad with a dark inlay on the front
      knee.add(part("knee_cap", [0, 0.0, 0.05]));
      knee.add(part("knee_panel", [0, 0.0, 0.05]));
      knee.add(part("shin", [0, -0.04, 0]));
      knee.add(part("shin_panel", [0, -0.04, 0]));
      const ankle = new THREE.Group();
      ankle.position.y = -0.315;
      ankle.add(mesh(sph(0.045), m.joint, [0, 0.02, 0]));
      ankle.add(part("boot", [0, 0.0, 0.01]));
      ankle.add(part("boot_sole", [0, 0.0, 0.01]));
      knee.add(ankle);
      hip.add(knee);
      this.hips.add(hip);
      return { hip, knee };
    };
    const lL = leg(1);
    const lR = leg(-1);
    this.hipsJ = { L: lL.hip, R: lR.hip };
    this.knees = { L: lL.knee, R: lR.knee };
    // torso (Sculta loft with a recessed chest panel and a dark belt)
    this.spine.position.y = 0.04;
    this.hips.add(this.spine);
    this.spine.add(part("torso", [0, 0.02, 0]));
    this.spine.add(part("torso_panel", [0, 0.02, 0]));
    this.spine.add(part("torso_belt", [0, 0.0, 0]));
    // head
    this.neck.position.y = 0.47;
    this.spine.add(this.neck);
    this.neck.add(mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.06, 24), m.joint, [0, 0.02, 0]));
    this.head.position.y = 0.02;
    this.neck.add(this.head);
    this.head.add(part("helmet", [0, 0.19, 0]));
    this.head.add(part("visor", [0, 0.19, 0], m.visor));
    for (const s of [1, -1]) {
      this.head.add(part("ear", [0.2 * s, 0.19, -0.01]));
      if (m.eye) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), m.eye);
        eye.position.set(0.055 * s, 0.205, 0.186);
        eye.scale.set(1.1, 0.8, 0.45);
        this.head.add(eye);
      }
    }
    // arms: dark shoulder ball, gap, upper-arm shell, dark elbow ball, gap, forearm shell, hand
    const arm = (side: 1 | -1) => {
      const sh = new THREE.Group();
      sh.position.set(0.255 * side, 0.385, 0);
      sh.add(mesh(sph(0.07), m.joint, [0, 0, 0]));
      sh.add(part("upperarm", [0, -0.05, 0]));
      const el = new THREE.Group();
      el.position.y = -0.27;
      el.add(mesh(sph(0.046), m.joint, [0, 0, 0]));
      el.add(part("forearm", [0, -0.03, 0]));
      const wr = new THREE.Group();
      wr.position.y = -0.255;
      wr.add(mesh(sph(0.032), m.joint, [0, 0, 0]));
      wr.add(mesh(sph(1), m.shell, [0, -0.06, 0], [0.042, 0.06, 0.028]));
      wr.add(mesh(new THREE.BoxGeometry(0.07, 0.05, 0.032), m.joint, [0, -0.11, 0]));
      wr.add(mesh(new THREE.CapsuleGeometry(0.014, 0.03, 6, 12), m.joint, [0.035 * side, -0.075, 0.02]));
      el.add(wr);
      sh.add(el);
      this.spine.add(sh);
      return { sh, el, wr };
    };
    const aL = arm(1);
    const aR = arm(-1);
    this.shoulders = { L: aL.sh, R: aR.sh };
    this.elbows = { L: aL.el, R: aR.el };
    this.wrists = { L: aL.wr, R: aR.wr };
  }

  pose(p: RobotPose) {
    this.hips.position.y = 0.8 + p.bob;
    this.hips.rotation.z = p.legShift * 0.5;
    this.spine.rotation.set(p.spineBend, p.spineTwist, -p.legShift * 0.4);
    this.neck.rotation.set(p.headPitch * 0.4, p.headYaw * 0.4, 0);
    this.head.rotation.set(p.headPitch * 0.6, p.headYaw * 0.6, 0);
    for (const [k, s] of [["L", 1], ["R", -1]] as const) {
      const a = k === "L" ? p.left : p.right;
      this.shoulders[k].rotation.set(-a.raise, a.twist * s, a.out * s, "XZY");
      this.elbows[k].rotation.set(a.elbow, 0, 0);
      this.wrists[k].rotation.set(a.wrist, 0, 0);
      this.hipsJ[k].rotation.set(0, 0, -p.legShift * 0.5);
      this.knees[k].rotation.set(0, 0, 0);
    }
  }
}
