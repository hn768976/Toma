import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("png"); // lossless frames before H.264
Config.setOverwriteOutput(true);
