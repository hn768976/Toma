Two reference clips, two Remotion projects, four videos. Everything is procedural 3D (three.js via
`@remotion/three` and React Three Fiber, WebGL 2); no image, model, font or audio assets, no AI
generators, no stock material, no MCP servers.

| # | file | what it is |
|---|---|---|
| 1 | `deliverables/01-V1-conveyor-parcels.mp4` | Reference A matched: strapped cartons on a roller conveyor, travelling light. 1920×1080, 30 fps, 313 frames. |
| 2 | `deliverables/02-V2-conveyor-parcels.mp4` | Same shot, **colour palette** changed (cold steel-blue, orange straps). |
| 3 | `deliverables/03-V1-mars-dome.mp4` | Reference B matched: glass-domed Mars base, slow hand-held drift. 1920×1080, 30 fps, 311 frames. |
| 4 | `deliverables/04-V2-mars-dome.mp4` | Same scene, **camera movement** changed (orbit and push-in that starts and ends on the Version 1 frame). |
| 5 | `deliverables/conveyor-parcels-project.zip`, `deliverables/mars-dome-project.zip` | Source, 4K compositions, pinned lockfile, config, README. |

**Where it stands, in short**

- **Technical checks:** specs, duration, full decode, frame scan, determinism (cold frame
  byte-identical to the sequential render), banding and the ZIP test pass for all four videos.
  Item 7 (look within target throughout) is not met; see the next point. The Mars
  videos loop pixel-for-pixel. The conveyor videos do not loop, because reference A does not.
- **Look measures:** not all within ±10%. Across five moments per video, 67 of 110 measures are
  within target for the conveyor Version 1 and 69 of 110 for the Mars Version 1 (about 60%). The misses are
  the same few measures each time (glow falloff, contrast by thirds, the extreme percentiles) and
  are explained in sections 2 and 8.
- **Independent visual checks:** every reviewer confirmed concept, composition, palette and timing,
  and every reviewer also said the videos read as clean CG next to photographic references. For
  both Version 2s the change was judged clearly visible in every round; "same quality as the
  reference" was not reached in three rounds. Section 5 has every reviewer's notes.
- **Not matched:** photographic surface detail (section 8).

