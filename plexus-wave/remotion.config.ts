// All configuration options: https://remotion.dev/docs/config
// Note: when using the Node.js APIs, this file does not apply.
import { existsSync } from 'node:fs';
import { Config } from '@remotion/cli/config';

Config.setRspack(true);
// WebGL 2 through ANGLE (pass --gl=angle on the command line as well).
Config.setChromiumOpenGlRenderer('angle');
// Lossless intermediate frames: JPEG would add banding to the soft glows.
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);

// Sandboxed environments that block Remotion's browser download can reuse a
// pre-installed Chrome Headless Shell. On a normal machine this path does not
// exist and Remotion uses its own managed browser.
const localHeadlessShell = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
if (existsSync(localHeadlessShell)) {
  Config.setBrowserExecutable(localHeadlessShell);
}
