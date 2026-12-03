/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG frames: lossless capture before the final H.264 encode (avoids
// JPEG blocking in the soft gradients).
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL 2 through ANGLE (same as passing --gl=angle).
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines that block Remotion's browser download may ship
// a Playwright Chrome Headless Shell at this path. Use it only when present;
// on a normal machine Remotion downloads and uses its own managed browser.
const localHeadlessShell = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(localHeadlessShell)) {
  Config.setBrowserExecutable(localHeadlessShell);
}
