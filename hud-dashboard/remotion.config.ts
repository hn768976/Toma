// Render settings shared by every command (CLI flags still override these).
import {Config} from "@remotion/cli/config";

Config.setRspack(true);
Config.setChromiumOpenGlRenderer("angle");
// lossless intermediate frames (no JPEG artefacts before the H.264 encode)
Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
// the dashboard texture is redrawn every frame on the CPU: allow slow frames
Config.setDelayRenderTimeoutInMilliseconds(120000);
