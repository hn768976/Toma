/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (no WebGPU anywhere in this project)
Config.setChromiumOpenGlRenderer("angle");
// PNG frames: lossless intermediates, and the H.264 output is tagged yuv420p (JPEG frames would give full-range yuvj420p)
Config.setVideoImageFormat("png");
// BT.709 colour matrix, and tag the stream as such. Remotion 4's default converts with BT.601 and leaves the
// stream untagged, which most players then decode as BT.709: colours come out about 1% off.
Config.setColorSpace("bt709");
// The first frame compiles every shader. On a machine without a GPU (software WebGL)
// that takes minutes at 4K (about 4 minutes on a 4-core server), far over Remotion's default 30 s.
Config.setDelayRenderTimeoutInMilliseconds(900000);
