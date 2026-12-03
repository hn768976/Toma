/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */
import {existsSync} from 'node:fs';
import {Config} from '@remotion/cli/config';

Config.setRspack(true);
// PNG intermediates: no JPEG artefacts on soft glows before the H.264 encode
Config.setVideoImageFormat('png');
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
Config.setChromiumOpenGlRenderer('angle');

// Only for sandboxes that cannot download Remotion's own browser: reuse a
// pre-installed Chromium headless shell if one is at this path. On a normal
// machine this path does not exist and Remotion uses its managed browser.
const sandboxHeadlessShell =
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
if (existsSync(sandboxHeadlessShell)) {
  Config.setBrowserExecutable(sandboxHeadlessShell);
}
