/**
 * Remotion CLI config. All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png"); // lossless frames into the H.264 encoder
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle"); // WebGL 2 via ANGLE (same as --gl=angle)
Config.setDelayRenderTimeoutInMilliseconds(120000);

// Sandboxed build machines without internet can't download Remotion's Chrome
// Headless Shell; reuse a pre-installed one if it exists. On a normal machine
// this path is absent and Remotion uses its own managed browser.
const localHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(localHeadlessShell)) {
  Config.setBrowserExecutable(localHeadlessShell);
}
