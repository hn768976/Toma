/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// Lossless PNG intermediates: JPEG frames would smear the fine LED texture /
// grain and add blocking to soft gradients before the H.264 encode.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL 2 through ANGLE (the render commands also pass --gl=angle).
Config.setChromiumOpenGlRenderer("angle");

// Some sandboxed build machines cannot download Remotion's own Chrome Headless
// Shell but ship a Playwright one at this path. Use it only if it exists; on a
// normal machine Remotion uses its own managed browser.
const sandboxHeadlessShell = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
