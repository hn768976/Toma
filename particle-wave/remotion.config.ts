/**
 * Remotion CLI config. (The Node.js render APIs don't read this file; pass options directly.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (pass --gl=angle on the command line as well).
Config.setChromiumOpenGlRenderer("angle");
// Lossless PNG intermediate frames: JPEG would add blocking to the dark gradients and bokeh.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);

// Sandboxed environments that block Remotion's own Chrome Headless Shell download may ship a
// Playwright headless shell instead. On a normal machine none of these paths exist and Remotion
// uses its managed browser.
const fallbackBrowsers = [
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
];
const fallback = fallbackBrowsers.find((p) => existsSync(p));
if (fallback) {
  Config.setBrowserExecutable(fallback);
}
