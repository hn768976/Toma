// `three/webgpu` plus the one export three-gpu-pathtracer 0.0.31 probes for (GPUTimer, added in
// three r188). Undefined here, so the path tracer takes its r187 code path. Wired up by the
// alias in remotion.config.ts (only the Pathtrace-cyber still imports three/webgpu).
export * from "../../../node_modules/three/build/three.webgpu.js";
export const GPUTimer = undefined;
