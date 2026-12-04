/**
 * Remotion CLI config (the Node.js APIs ignore this file).
 * All configuration options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL through ANGLE (render with --gl=angle as well)
Config.setChromiumOpenGlRenderer("angle");
// lossless frames into the encoder: no JPEG blocking in the soft gradients
Config.setVideoImageFormat("png");
// optional: use a locally installed Chrome / headless shell instead of downloading one
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}
