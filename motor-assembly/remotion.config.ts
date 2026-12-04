/**
 * Remotion CLI config. (When using the Node.JS APIs this file does not apply.)
 * All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (the prompt's --gl=angle; also passed on the CLI).
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// The scene is heavy at 4K; give each frame time on software GL.
Config.setDelayRenderTimeoutInMilliseconds(120000);

// Sandboxed build machines may block Remotion's Chrome Headless Shell download
// but ship a Playwright headless shell here. On a normal machine this path does
// not exist and Remotion uses its own managed browser.
for (const p of [
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell",
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-linux/headless_shell",
]) {
  if (existsSync(p)) {
    Config.setBrowserExecutable(p);
    break;
  }
}
