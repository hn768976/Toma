/**
 * Remotion CLI config. (Node.js APIs ignore this file; pass options directly.)
 * https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG intermediates: lossless frames before the H.264 encode (no JPEG ringing on soft gradients).
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL 2 through ANGLE (works headless, with or without a GPU).
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines that block Remotion's browser download but ship a Playwright
// headless shell can set REMOTION_BROWSER (or use the path below). On a normal machine
// neither exists and Remotion downloads its own Chrome Headless Shell.
import { existsSync } from "node:fs";
const sandboxShell =
  process.env.REMOTION_BROWSER ?? "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxShell)) {
  Config.setBrowserExecutable(sandboxShell);
}
