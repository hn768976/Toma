import { loadFont } from "@remotion/fonts";
import { continueRender, delayRender, staticFile } from "remotion";
import { FONTS } from "../fontlist";

/** Loads every font in src/fontlist.ts behind delayRender before anything draws text. */
const handle = delayRender("Loading fonts");
export const fontsReady: Promise<void> = Promise.all(
  FONTS.map((f) => loadFont({ family: f.family, url: staticFile(f.file), weight: f.weight, format: "woff2" })),
)
  .then(() => Promise.all(FONTS.map((f) => document.fonts.load(`${f.weight} 32px "${f.family}"`))))
  .then(() => {
    continueRender(handle);
  });
