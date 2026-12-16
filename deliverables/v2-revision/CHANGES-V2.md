# V2 revision: what changed from V1

Both revisions are new compositions in the existing projects. V1 is unchanged.

| Clip | Composition | Length | Preview (720p) | 4K still (strongest frame) |
|---|---|---|---|---|
| Server rack | `V2rev-server-rack` | 10 s, 300 frames | `01-V2-server-rack.mp4` | `01-V2-server-rack.png` (frame 150) |
| CPU circuit | `V2rev-cpu-circuit` | 20 s, 600 frames | `03-V2-cpu-circuit.mp4` | `03-V2-cpu-circuit.png` (frame 330) |

Both compositions are 3840×2160 at 30 fps. Render the full 4K MP4 from the ZIPs with the command in each `README.md` ("V2 revision" section):

```bash
npm ci
npx remotion render V2rev-server-rack out/01-V2-server-rack-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
npx remotion render V2rev-cpu-circuit out/03-V2-cpu-circuit-4k.mp4 --codec=h264 --scale=1 --gl=angle --crf=16 --pixel-format=yuv420p
```

## 01-V2-server-rack

- **Trays**
  - Rebuilt in Sculta (`models/caddy_v2.sculta`) as dark graphite metal.
  - Fronts: a fine powder-coated upper front with a crisp bevelled lip, and a brushed lower front.
  - Detail: a perforated mesh vent panel, a recessed pull handle, thin metal side trims and a small dark metal latch.
- **Colour**
  - The rack frame, rails, ears and posts are dark charcoal metal, and the handles are dark metal.
  - The pink-red tubes and the pinkish strip are gone.
  - Everything except the LEDs is neutral dark metal under cool light.
- **LEDs**
  - Every drive has a steady status LED (mostly green, a few blue or amber) and a separate activity LED.
  - Each activity LED blinks on its own seeded pattern. Mostly green and blue, a few amber.
    - bursts of fast flicker;
    - slow 0.5–1 Hz blinks;
    - random busy blinking;
    - fast "busy" drives;
    - rare idle blips.
  - Emissive at 3–8×, with a lens that has a hot core and a saturated rim, and small tight bloom.
- **Stray object:** the orange-and-grey latch is removed. A neat bundle of seven cables with ties runs along the top rail, past both edges of the frame.
- **Lighting**
  - Darker and moodier overall.
  - A cool rim light grazes the tray lips and rails from above-left.
  - Light haze, and a deep navy-to-black background gradient.
- **Depth**
  - A second rack row recedes in soft focus on the left, with its own blinking LEDs as bokeh.
  - The drive row now runs on past the right edge of the frame, so it never ends in view during the camera move.
- **Kept from V1:** the camera path, depth of field and row-of-drives composition. The length is now 300 frames, as you specified; V1 is 301.

## 03-V2-cpu-circuit

- **Chip top**
  - A dark, finely brushed heat spreader with a faint embossed square, small etched generic lettering and a pin-1 dot.
  - Rounded bevelled edges.
  - A soft reflection slides slowly across the top over the clip.
- **Data flow**
  - Light pulses travel along the traces, toward and away from the chip.
  - Each pulse is a cyan streak with a near-white head and a fading tail.
  - Timings are seeded and staggered, so activity is steady but never a synchronised wave.
  - The trace glows faintly around a passing pulse, so its path stays readable.
  - Traces keep a minimum on-screen width, with brightness compensated, so they don't break into dashes at 720p.
  - Twelve small static glowing nodes sit at trace bends.
- **Dots:** V1's 2,400 floating sparkles and its blue glint patches are gone. A few soft out-of-focus specks remain far behind the chip.
- **Board detail**
  - Components have shaded bevel edges and fine surface texture.
  - Pin rows on some components, more in the in-focus foreground.
  - Tiny solder pads at trace ends and next to components.
- **Light**
  - A faint cool cyan-blue edge light and a soft glow field around the package.
  - A low cool light on the lid's front walls, and light haze over the far board.
- **Depth of field:** the defocused foreground no longer washes out to grey. In V1 the depth-of-field library's near-field blur caused this; V2 scales the near blur to 40% and keeps V1's far blur.
- **Kept from V1:** the board layout, navy palette, camera path (push-in, then slow drift) and composition. There are no warm or pink pulses any more.

## Review rounds

Each round used a fresh sub-agent that had seen none of the code or reasoning. It was given the V1 4K stills, the new 4K stills (plus 100% crops), one frame per second from each preview, and the measured flicker and determinism data. Scores are materials / lighting and glow / motion clarity / artefacts.

| Round | Server rack | CPU circuit | Main fixes applied afterwards |
|---|---|---|---|
| 1 | 7 / 7 / 7 / 6 | 7 / 7 / 7 / 6 | **Circuit:** minimum-width traces (720p dashes), pulse heads with fading tails. **Rack:** the row continues past the frame, LEDs spaced apart with real off phases, cable runs through. |
| 2 | 7 / 6 / 8 / 7 | 7 / 7 / 7 / 6 | **Circuit:** soft package glow instead of an outline; no pink pulses, far glints or floating lid ring; 12 nodes; foreground pins. **Rack:** darker background rack and haze, grazing rim light, LED lenses, wider drive row. |
| 3 | **8 / 8 / 9 / 8 (passes)** | 8 / 7 / 8 / 6 | **Circuit:** the glow field fades to zero (the blocker was a hard-edged rectangle); cyan pulses; less corner glare on blocks; stronger lid reflection; a few far bokeh specks. |

- **Rack:** passed in round 3, and the delivered rack is exactly the version that was reviewed. Optional polish the round-3 reviewer suggested, not applied:
  - a brushed normal map on the upper fronts;
  - module detail on the blurred background rack;
  - ending the cable bundle before the gap between racks.
- **Circuit:** three rounds ran without reaching 8 on every point. After round 3 I fixed the blocker and the other round-3 notes listed in the table. A fourth review round would have exceeded your limit, so I checked those fixes myself:
  - the glow has no visible edge even with levels stretched 4× on the 4K still;
  - frame scan, flicker and determinism all pass (see below).
  - Round-3 suggestions not applied: biasing pulses toward the chip, and an extra key light on the lid bevel.

## Checks (both clips)

- **Previews:** 1280×720, H.264, yuv420p, 30/1; 300 and 600 frames; full decode with no errors.
- **Determinism:** a cold-rendered frame is byte-identical to the same frame in a sequential render, checked every round (rack frame 150, circuit frame 240).
- **Flicker:** the largest change in mean brightness between frames is 0.0014 (rack) and 0.0009 (circuit).
- **ZIP test:** each ZIP extracted into a fresh folder, installed with `npm ci`, and rendered to a 4K still. Both are pixel-identical to the delivered stills.
- **Note on 720p:** Remotion can't stitch a video at a non-integer scaled size (2160 / 3), so the previews are a 1280×720 PNG sequence encoded with ffmpeg. The 4K renders don't need this step.
