/**
 * Remotion CLI config. All options: https://remotion.dev/docs/config
 */
import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// A 4K frame drawn in software WebGL (no GPU) can take longer than the
// default 30 s per frame; allow up to 5 minutes.
Config.setDelayRenderTimeoutInMilliseconds(300000);
// WebGL2 needs a GL backend in headless Chrome. "angle" works on GPU and
// GPU-less machines (falls back to SwiftShader). Same as --gl=angle.
Config.setChromiumOpenGlRenderer("angle");

// Sandboxed build machines that cannot download Remotion's Chrome Headless
// Shell ship a Playwright one at this path. On a normal machine the path does
// not exist and Remotion uses (and downloads) its own browser as usual.
const sandboxHeadlessShell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
