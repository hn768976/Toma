/**
 * Render settings. Note: when using the Node.js APIs this file doesn't apply;
 * pass the same options directly. All options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// Lossless frames into the encoder: soft gradients survive better than with JPEG.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// The shaders are WebGL 2; ANGLE gives a working GL context in headless Chrome.
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines may block downloading Remotion's Chrome Headless Shell
// but ship a Playwright one at this path. Only used if it exists; on a normal
// machine Remotion downloads and uses its own browser.
import { existsSync } from "node:fs";
const sandboxHeadlessShell = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
