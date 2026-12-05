/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// lossless intermediate frames (no JPEG banding before the H.264 encode)
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL 2 through ANGLE (never WebGPU)
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines that cannot download Remotion's Chrome Headless Shell
// may ship a Playwright one at this path. Elsewhere this path does not exist and
// Remotion uses its own managed browser as usual.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
