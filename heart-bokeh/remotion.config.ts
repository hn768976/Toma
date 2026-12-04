/**
 * Remotion CLI config. (When using the Node.js APIs, pass these options directly.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG frames: lossless intermediate, so soft gradients don't pick up JPEG blocking.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL 2 through ANGLE (the prompt requires --gl=angle; this makes it the default too).
Config.setChromiumOpenGlRenderer("angle");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");

// Sandboxed build machines sometimes block Remotion's own Chrome Headless Shell
// download but ship a Playwright one. Use it only if it exists; on a normal
// machine this path is absent and Remotion uses its managed browser.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
