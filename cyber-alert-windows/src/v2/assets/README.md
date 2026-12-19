# v2 cyber assets: 2D canvas textures

Browser-canvas `CanvasTexture`s for the cyber clip (three 0.187). All are deterministic: there is no
`Math.random`/`Date`. Code columns are seeded from `seed`, or from an `rng` you pass in.

## Conventions (all three textures)

- `colorSpace = SRGBColorSpace`, mipmaps on (`LinearMipmapLinearFilter`), `anisotropy = 8` (three clamps it
  to what the GPU supports).
- **Premultiplied alpha**: `texture.premultiplyAlpha = true`. The canvas data uploads without loss.
  Filtering and mipmaps have no dark or light fringes, and rgb is black wherever the texture is transparent.
  That last point means a texture works directly as an `emissiveMap`.
- Do **not** set `material.premultipliedAlpha = true`: three would multiply rgb by alpha a second time.
  Call `applyPremultipliedBlending(material, "over" | "additive")` from `textureCommon.ts` instead.
  - `"over"` is ONE / ONE_MINUS_SRC_ALPHA, which composites the texture over what is behind it.
  - `"additive"` is ONE / ONE, a pure glow.
- To fade a premultiplied texture, scale its colour and `emissiveIntensity` by the same factor as `opacity`.
  With `"additive"`, scaling the colour alone is enough.
- Draw each texture at **2× its on-screen pixel size**. Never upscale a texture.
- `.dispose()` each texture when you are done with it (see the snippet below).

## `warningIcon.ts`

```ts
makeWarningIconTexture({ sizePx, color = "#FF3B4F", strokeRatio = 0.07, withUnderline = true, padding = 0.08 }): CanvasTexture
```

The icon is an outlined rounded-corner triangle with an exclamation bar and dot. By default the short bar
below the triangle is included, as on the ref's small warnings. The big centre icon of the hero has no
underline, so pass `withUnderline: false` for it.

- `sizePx` is the texture width in px. `padding` is the transparent margin on each side, as a fraction
  of `sizePx`. Keep it at 0.06 or more so that blur and DOF never clip the shape.
- `strokeRatio` is the stroke width divided by the triangle width. The ref measures about 0.065. Use
  0.08–0.09 for icons smaller than about 40 px on screen, so they stay readable.
- `WARNING_ICON_ASPECT` (≈1.285) and `WARNING_ICON_ASPECT_NO_UNDERLINE` (≈1.092) give width / height at
  the default padding. For other options use `warningIconAspect({ withUnderline, padding, strokeRatio })`.
  `texture.userData.aspect` holds the exact value for the texture you made.
- `texture.userData.triangleUV` and `texture.userData.triangleCenterUV` give the triangle's box and centre
  in UV space, with v pointing up. With the underline, the triangle centre is at v ≈ 0.56, not 0.5. Use
  this to anchor icons to the layout's warning positions.
- The SVG source is exported in icon units, where the triangle is 100 wide and 90 tall:
  - `WARNING_TRIANGLE_PATH` must be filled with the evenodd rule.
  - `WARNING_EXCLAMATION_PATH` and `WARNING_UNDERLINE_PATH` are the other two parts.
  - `WARNING_ICON_VIEWBOX` and `WARNING_ICON_VIEWBOX_NO_UNDERLINE` are the matching viewBoxes.
  - `buildWarningIconPaths(strokeRatio)` returns the same paths for another stroke width.
- Intended on-screen sizes at 1080p: the hero's centre icon is about 230 px wide, so use `sizePx` 512.
  The small icons are about 50–60 px wide, so use `sizePx` 128. Fly-in icons up to about 400 px wide
  need `sizePx` 1024.
- Material: render the texture as an emissive map. Bloom then gives the tight red glow, and the scene
  sets the 4–6× strength through `emissiveIntensity` or a colour scalar, with `toneMapped: false`.

## `heroUI.ts`

```ts
makeHeroUITexture({ widthPx, heightPx, titleBarRatio = 0.127, cornerRadiusRatio = 0.04 }): CanvasTexture
getHeroUILayout(widthPx, heightPx, titleBarRatio?, cornerRadiusRatio?): HeroUILayout
HERO_UI_RATIOS, HERO_UI_COLORS, HERO_BACK_ARROW_PATH, HERO_FORWARD_ARROW_PATH
```

The texture is the hero window's chrome:
- a title bar strip, a vertical grey-blue gradient at about 0.93 alpha
- red, yellow and green dots
- white back and forward discs with grey arrows and a soft contact shadow
- a grey address bar with rounded ends

Everything below the title bar is fully transparent, so the glass body shows through.

Proportions are measured on the ref at 6 s. The window there is 515 × 346 px and the title bar is 44 px,
so the bar is 0.127 of the window height. Every control is sized relative to the title bar height,
following `HERO_UI_RATIOS`.

`cornerRadiusRatio` defaults to 0.04 × width, which matches the spec's RoundedBox glass slab. The ref
window's own corners measure about 0.028. Whatever value you use, pass the slab's radius here so the
title bar never sticks out past the glass.

`texture.userData.layout.bodyTopV` is the UV v of the title bar's lower edge.

Use it on a plane the same size as the hero's front face, just behind it. With 2× sizing, a hero that is
about 1030 px wide on screen needs `widthPx` 2060 and `heightPx` 1384.

## `codeColumns.ts`

```ts
makeCodeColumnsTexture({ widthPx, heightPx, seed, columns, fontPx, color = "#5FD0FF", opacity = 0.9, density = 0.85, backing = 0, rng? }): CanvasTexture
loadCodeFont(staticFileUrl): Promise<void>   // FontFace on the bundled woff2, idempotent
CODE_FONT_FAMILY ("CyberCodeMono"), CODE_FONT_STACK, CODE_LINE_HEIGHT (1.42)
```

The texture is dense pseudo-code built from invented identifiers, indented blocks, brackets, hex numbers,
hexdump lines and dimmer comments. A few keywords and numbers are highlighted toward white. There are no
ligatures.

- `wrapS` and `wrapT` are `RepeatWrapping`. The line pitch is adjusted so the height holds exactly
  `userData.rows` lines, and each column stays inside its own cell. Both directions therefore tile
  seamlessly. Scroll the texture with `texture.offset.y = frame * speed`, and use `repeat` to make the
  pattern denser.
- Call `loadCodeFont(staticFile("fonts/JetBrainsMono-500.woff2"))` before you create any code textures,
  for example behind `delayRender`. If you don't, the text falls back to the system monospace font.
- `backing` is the alpha of a uniform dark fill behind the text, and it defaults to 0. A tiny value such
  as 0.03–0.05 makes the whole plane write depth. That stops DOF from treating the gaps between letters as
  far background, which smears the text.
- Suggested layers at 1080p:

  | Layer | Texture size | Glyphs on screen | `fontPx` | `opacity` |
  | --- | --- | --- | --- | --- |
  | far | 1024² | 6–8 px | 14–16 | 0.4 |
  | mid | 1024² | 9–11 px | 18–22 | 0.6 |
  | near / bokeh | 2048 × 1024 | 14–18 px | 28–36 | 0.9 |

  Use 2–4 columns and a different `seed` for each layer.
- The ref's code reads brighter than `#5FD0FF` × alpha because it glows. For near layers, raise
  `material.color` to 1.5–3 with `toneMapped: false` so that bloom picks the text up.

## React Three Fiber usage

```tsx
import { useEffect, useMemo } from "react";
import { MeshBasicMaterial } from "three";
import { useCurrentFrame } from "remotion";
import { makeWarningIconTexture, WARNING_ICON_ASPECT } from "./assets/warningIcon";
import { makeHeroUITexture } from "./assets/heroUI";
import { makeCodeColumnsTexture } from "./assets/codeColumns";
import { applyPremultipliedBlending } from "./assets/textureCommon";
// loadCodeFont(staticFile("fonts/JetBrainsMono-500.woff2")) must have resolved before this mounts.

export const WarningIcon: React.FC<{ h: number; intensity: number }> = ({ h, intensity }) => {
  const tex = useMemo(() => makeWarningIconTexture({ sizePx: 256 }), []);
  const mat = useMemo(() => {
    const m = new MeshBasicMaterial({ map: tex, toneMapped: false, depthWrite: false });
    return applyPremultipliedBlending(m, "over");
  }, [tex]);
  useEffect(() => () => { tex.dispose(); mat.dispose(); }, [tex, mat]);
  mat.color.setScalar(intensity); // 4–6 for the emissive look; rgb is premultiplied, alpha stays from the map
  return (
    <mesh material={mat}>
      <planeGeometry args={[h * WARNING_ICON_ASPECT, h]} />
    </mesh>
  );
};

export const HeroChrome: React.FC<{ w: number; h: number }> = ({ w, h }) => {
  const tex = useMemo(() => makeHeroUITexture({ widthPx: 2060, heightPx: Math.round(2060 * (h / w)) }), [w, h]);
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position-z={-0.002}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} depthWrite={false}
        ref={(m) => { if (m) applyPremultipliedBlending(m, "over"); }} />
    </mesh>
  );
};

export const CodeLayer: React.FC<{ w: number; h: number; seed: number; speed: number }> = ({ w, h, seed, speed }) => {
  const frame = useCurrentFrame();
  const tex = useMemo(
    () => makeCodeColumnsTexture({ widthPx: 1024, heightPx: 1024, seed, columns: 3, fontPx: 18, opacity: 0.6 }),
    [seed],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  tex.offset.y = frame * speed; // driven by the frame, so a single frame renders the same as in a full render
  return (
    <mesh>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial map={tex} toneMapped={false} depthWrite={false}
        ref={(m) => { if (m) applyPremultipliedBlending(m, "over"); }} />
    </mesh>
  );
};
```

With a lit material, use `MeshStandardMaterial({ color: 0x000000, map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 5 })`.
`map` provides the alpha, and the premultiplied rgb gives exact anti-aliased edges. Apply
`applyPremultipliedBlending` to it as well. Do not use these textures as `alphaMap`: an alphaMap reads the
green channel.
