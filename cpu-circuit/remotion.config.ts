// All configuration options: https://remotion.dev/docs/config
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png"); // PNG intermediates: output stays limited-range yuv420p
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
Config.setDelayRenderTimeoutInMilliseconds(120000);

// Sandboxed environments that cannot download Remotion's Chrome Headless Shell may ship a
// Playwright build at this path; on a normal machine it does not exist and Remotion uses its
// own managed browser.
const pw = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(pw)) {
  Config.setBrowserExecutable(pw);
}
