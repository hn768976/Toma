/**
 * Remotion CLI config. (Node.js render APIs ignore this file: pass options directly.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (never WebGPU).
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);

// Sandboxed machines that block Remotion's own Chrome Headless Shell download can
// point REMOTION_BROWSER at a local headless shell. The build machine used a
// Playwright copy at the path below. On a normal machine neither exists and
// Remotion downloads and uses its own managed browser.
const fallback =
  process.env.REMOTION_BROWSER ??
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(fallback)) {
  Config.setBrowserExecutable(fallback);
}
