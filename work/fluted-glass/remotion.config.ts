/**
 * Remotion CLI config. All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL 2 through ANGLE (no WebGPU anywhere in this project).
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines that cannot download Remotion's managed
// Chrome Headless Shell may ship Playwright's copy at this path.
// On a normal machine the path does not exist and Remotion uses its own browser.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
