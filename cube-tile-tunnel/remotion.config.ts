/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png");
Config.setChromiumOpenGlRenderer("angle");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);

// Optional: use a locally installed Chrome / headless shell instead of downloading one.
// e.g. REMOTION_BROWSER_EXECUTABLE=/path/to/chrome-headless-shell npx remotion render ...
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
}
