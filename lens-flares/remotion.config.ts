/**
 * Remotion CLI config. (Node render APIs ignore this file; pass options directly.)
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG intermediate frames: no JPEG blocking/banding in the soft glows.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL 2 through ANGLE (required: the renderer is a WebGL 2 pipeline).
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed environments that cannot download Remotion's Chrome Headless Shell
// can point to a local one. On a normal machine this path does not exist and
// Remotion uses its own managed browser.
import { existsSync } from "node:fs";
const localHeadlessShell = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(localHeadlessShell)) {
  Config.setBrowserExecutable(localHeadlessShell);
}
