import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("png"); // lossless frames before H.264 (no JPEG blocking in gradients)
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("angle");
