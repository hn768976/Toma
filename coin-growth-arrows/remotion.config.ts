/**
 * Remotion CLI config. (When using the Node.js APIs this file doesn't apply.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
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
