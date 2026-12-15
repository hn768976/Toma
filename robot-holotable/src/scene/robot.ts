import * as THREE from "three";

// A friendly, generic service robot built from primitives (original design):
// round helmet head with a dark face visor, segmented white shell limbs,
// dark joints, chunky boots with a dark side panel.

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

const caps = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 10, 28);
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
    const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], scale?: [number, number, number]) => {
      const o = new THREE.Mesh(g, mat);
      o.position.set(...pos);
      if (scale) o.scale.set(...scale);
      return o;
    };
    this.root.add(this.hips);
    this.hips.position.y = 0.8;
    this.hips.add(mesh(sph(1), m.joint, [0, 0, 0], [0.155, 0.085, 0.115]));
    // legs
    const leg = (side: 1 | -1) => {
      const hip = new THREE.Group();
      hip.position.set(0.095 * side, -0.03, 0);
      hip.add(mesh(sph(0.062), m.joint, [0, 0, 0]));
      hip.add(mesh(caps(0.088, 0.12), m.shell, [0, -0.15, 0]));
      hip.add(mesh(new THREE.TorusGeometry(0.084, 0.012, 10, 32), m.joint, [0, -0.08, 0]).rotateX(Math.PI / 2));
      const knee = new THREE.Group();
      knee.position.y = -0.31;
      knee.add(mesh(sph(0.06), m.joint, [0, 0, 0]));
      knee.add(mesh(caps(0.095, 0.11), m.shell, [0, -0.15, 0.005], [1, 1, 1.08]));
      knee.add(mesh(new THREE.TorusGeometry(0.098, 0.012, 10, 32), m.joint, [0, -0.06, 0]).rotateX(Math.PI / 2));
      // dark side/front panel on the shin
      knee.add(mesh(new THREE.BoxGeometry(0.085, 0.09, 0.03), m.joint, [0, -0.16, 0.09]));
      knee.add(mesh(new THREE.BoxGeometry(0.03, 0.09, 0.085), m.joint, [0.09 * side, -0.16, 0]));
      // boot
      const boot = new THREE.Group();
      boot.position.y = -0.33;
      boot.add(mesh(sph(1), m.shell, [0, -0.03, 0.045], [0.105, 0.075, 0.16]));
      boot.add(mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.03, 28), m.joint, [0, -0.085, 0.045], [1, 1, 1.75]));
      boot.add(mesh(caps(0.098, 0.06), m.shell, [0, 0.04, 0]));
      boot.add(mesh(new THREE.BoxGeometry(0.045, 0.06, 0.06), m.joint, [0.095 * side, 0.03, 0]));
      knee.add(boot);
      hip.add(knee);
      this.hips.add(hip);
      return { hip, knee };
    };
    const lL = leg(1);
    const lR = leg(-1);
    this.hipsJ = { L: lL.hip, R: lR.hip };
    this.knees = { L: lL.knee, R: lR.knee };
    // torso
    this.spine.position.y = 0.05;
    this.hips.add(this.spine);
    this.spine.add(mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.09, 36), m.joint, [0, 0.03, 0]));
    this.spine.add(mesh(sph(1), m.shell, [0, 0.25, 0], [0.215, 0.225, 0.165]));
    this.spine.add(mesh(sph(1), m.shell, [0, 0.29, 0.05], [0.19, 0.16, 0.125]));
    this.spine.add(mesh(new THREE.TorusGeometry(0.16, 0.028, 16, 48), m.joint, [0, 0.11, 0], [1, 1, 0.78]).rotateX(Math.PI / 2));
    this.spine.add(mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.05, 32), m.joint, [0, 0.445, 0]));
    // head
    this.neck.position.y = 0.47;
    this.spine.add(this.neck);
    this.neck.add(mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.07, 24), m.joint, [0, 0.03, 0]));
    this.head.position.y = 0.06;
    this.neck.add(this.head);
    this.head.add(mesh(sph(0.205), m.shell, [0, 0.18, 0], [1, 0.97, 1]));
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.2085, 48, 32, Math.PI / 2 - 0.62, 1.24, Math.PI / 2 - 0.5, 0.92),
      m.visor,
    );
    visor.position.y = 0.18;
    visor.scale.set(1, 0.97, 1);
    this.head.add(visor);
    if (m.eye) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 12), m.eye);
      eye.position.set(0.062, 0.195, 0.2);
      eye.scale.set(1, 1, 0.4);
      this.head.add(eye);
    }
    this.head.add(mesh(new THREE.TorusGeometry(0.175, 0.008, 8, 64), m.joint, [0, 0.18, 0]).rotateX(Math.PI / 2));
    for (const s of [1, -1]) {
      const ear = mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.03, 32), m.joint, [0.198 * s, 0.18, -0.01]);
      ear.rotation.z = Math.PI / 2;
      this.head.add(ear);
      const cap = mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.02, 32), m.shell, [0.215 * s, 0.18, -0.01]);
      cap.rotation.z = Math.PI / 2;
      this.head.add(cap);
    }
    // arms
    const arm = (side: 1 | -1) => {
      const sh = new THREE.Group();
      sh.position.set(0.26 * side, 0.385, 0);
      sh.add(mesh(sph(0.085), m.shell, [0, 0, 0]));
      sh.add(mesh(caps(0.058, 0.09), m.shell, [0, -0.13, 0]));
      const el = new THREE.Group();
      el.position.y = -0.245;
      el.add(mesh(sph(0.045), m.joint, [0, 0, 0]));
      el.add(mesh(caps(0.075, 0.075), m.shell, [0, -0.115, 0], [1, 1, 1.05]));
      el.add(mesh(new THREE.TorusGeometry(0.077, 0.011, 10, 32), m.joint, [0, -0.06, 0]).rotateX(Math.PI / 2));
      el.add(mesh(new THREE.TorusGeometry(0.068, 0.011, 10, 32), m.joint, [0, -0.175, 0]).rotateX(Math.PI / 2));
      const wr = new THREE.Group();
      wr.position.y = -0.235;
      wr.add(mesh(sph(0.033), m.joint, [0, 0, 0]));
      wr.add(mesh(sph(1), m.shell, [0, -0.06, 0], [0.042, 0.06, 0.028]));
      wr.add(mesh(new THREE.BoxGeometry(0.07, 0.05, 0.032), m.joint, [0, -0.11, 0]));
      wr.add(mesh(caps(0.014, 0.03), m.joint, [0.035 * side, -0.075, 0.02]));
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
