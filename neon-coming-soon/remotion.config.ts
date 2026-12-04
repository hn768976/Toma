/**
 * Remotion CLI config. (Node.js APIs ignore this file; pass the same options there.)
 * All options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// Lossless PNG frames into the encoder (JPEG frames would add blocking to the soft glows).
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// The scene is drawn with WebGL 2: ANGLE gives a working GL context in headless Chrome.
Config.setChromiumOpenGlRenderer("angle");
// One WebGL context at 4K per tab is heavy on CPU-only machines; keep the tab count sane.
Config.setConcurrency(2);

// Optional: point Remotion at an already-installed Chrome Headless Shell
// (only needed on machines that cannot download Remotion's own browser).
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}
