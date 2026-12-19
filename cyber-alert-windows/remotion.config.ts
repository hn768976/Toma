/**
 * Remotion CLI config. (When using the Node.js APIs this file doesn't apply.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import path from "node:path";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (no WebGPU). Same as passing --gl=angle.
Config.setChromiumOpenGlRenderer("angle");
// Lossless intermediate frames so the dither and soft gradients survive until encoding.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);

// Sandboxed machines that block Remotion's Chrome download but ship a Playwright
// headless shell: reuse it. On a normal machine this path doesn't exist and Remotion
// uses its own managed browser.
const playwrightHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(playwrightHeadlessShell)) {
  Config.setBrowserExecutable(playwrightHeadlessShell);
}

// three-gpu-pathtracer 0.0.31 (Pathtrace-cyber still) feature-tests `THREE.GPUTimer` (three r188+)
// on the `three/webgpu` namespace; with three r187 that missing export is a link error in
// rspack. Alias `three/webgpu` to a shim that re-exports it and adds GPUTimer = undefined.
Config.overrideRspackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: {
      ...(config.resolve?.alias as Record<string, string> | undefined),
      "three/webgpu$": path.join(process.cwd(), "src/v2/shims/three-webgpu.js"),
    },
  },
}));
