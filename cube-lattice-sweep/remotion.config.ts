/**
 * Remotion CLI config. All options: https://remotion.dev/docs/config
 */
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// WebGL 2 through ANGLE (never WebGPU). Same as passing --gl=angle.
Config.setChromiumOpenGlRenderer("angle");
// PNG frames into the encoder: no JPEG generation loss on soft glows.
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);

// Sandboxed build machines that cannot download Remotion's own Chrome Headless
// Shell may ship a Playwright headless shell under /opt/pw-browsers. Use it only
// if it exists; on a normal machine Remotion downloads and uses its own browser.
const pwRoot = "/opt/pw-browsers";
if (existsSync(pwRoot)) {
  const dir = readdirSync(pwRoot).find((d) => d.startsWith("chromium_headless_shell-"));
  if (dir) {
    for (const sub of ["chrome-headless-shell-linux64/chrome-headless-shell", "chrome-linux/headless_shell"]) {
      const exe = path.join(pwRoot, dir, sub);
      if (existsSync(exe)) {
        Config.setBrowserExecutable(exe);
        break;
      }
    }
  }
}
