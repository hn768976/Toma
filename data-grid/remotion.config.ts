/**
 * Remotion CLI config for data-grid.
 * All configuration options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// Lossless intermediate frames so soft gradients are not pre-quantised by JPEG.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL 2 through ANGLE (works with or without a GPU).
Config.setChromiumOpenGlRenderer("angle");

// The sandbox this was built in cannot download Remotion's managed Chrome Headless
// Shell but ships a Playwright one. Use it only if that exact path exists; on a
// normal machine it is absent and Remotion downloads/uses its own browser.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}

