/**
 * All configuration options: https://remotion.dev/docs/config
 * (CLI only; when using the Node APIs pass these options directly.)
 */
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (no WebGPU).
Config.setChromiumOpenGlRenderer("angle");
// Lossless intermediate frames (no JPEG artefacts in soft gradients).
Config.setVideoImageFormat("png");
