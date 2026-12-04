import { staticFile } from "remotion";

const loaded = new Map<string, Promise<void>>();

/** Loads a font file from public/ once. Callers await it inside delayRender. */
export function loadFont(family: string, file: string): Promise<void> {
  const key = `${family}|${file}`;
  if (!loaded.has(key)) {
    const face = new FontFace(family, `url(${staticFile(file)}) format('woff2')`);
    loaded.set(
      key,
      face.load().then((f) => {
        document.fonts.add(f);
      }),
    );
  }
  return loaded.get(key)!;
}
