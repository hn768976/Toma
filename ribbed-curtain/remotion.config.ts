/**
 * Remotion CLI config. These settings apply to `npx remotion render|still|studio`.
 * All configuration options: https://remotion.dev/docs/config
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG frames: no JPEG blocking/banding in the soft gradients before the H.264 encode.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// WebGL 2 through ANGLE (also pass --gl=angle on the command line, as the README does).
Config.setChromiumOpenGlRenderer("angle");
