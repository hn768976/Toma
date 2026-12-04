/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (never WebGPU). Pass --gl=angle on the CLI as well.
Config.setChromiumOpenGlRenderer("angle");
// Lossless intermediate frames: no JPEG artefacts before the H.264 encode.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);

// Sandboxed environments that cannot download Remotion's Chrome Headless
// Shell can point REMOTION_BROWSER at a local one. Unset = Remotion's default.
const browser = process.env.REMOTION_BROWSER;
if (browser && existsSync(browser)) {
  Config.setBrowserExecutable(browser);
}
