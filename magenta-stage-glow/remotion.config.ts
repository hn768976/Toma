/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG intermediate frames: JPEG would add 8x8 blocking/banding to the smooth gradients.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// WebGL 2 through ANGLE (same as passing --gl=angle on the command line).
Config.setChromiumOpenGlRenderer("angle");

