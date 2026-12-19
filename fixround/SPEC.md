# Fix round spec (from the user, verbatim intent)

STOCK CLIPS — FIX ROUND: "coins-growth-arrows" (10 s) + "cyber-warning-windows" (12 s)
Work in the existing Remotion project. Keep the old compositions; build new ones with the suffix _v2.
After the V1 clips, do the same for videos 2 and 4 (the V2 variants: coin palette change, cyber camera arc).

REFERENCES: refs/coins_ref.mp4 and refs/cyber_ref.mp4 (Shutterstock previews).
- Study them frame by frame first; side-by-side contact sheet (ref | current render, 1 fps) before changing anything
  (done: fixround/sheets/*-ref-vs-current.png).
- Goal: MATCH THE REFERENCE LOOK. Keep current layout & timing (they already follow the refs).
  What must change: materials, lighting, glass, background depth & contrast.
- Match the look, don't trace it. Never reproduce the "shutterstock" watermark.

0. SETUP
- Remotion agent skills (installed in .agents/skills), CloudAI-X/threejs-skills (installed). Determinism rules override them.
- No MCP servers.
- Stack: Remotion + @remotion/three (ThreeCanvas = react-three-fiber); three r163+; @react-three/drei;
  @react-three/postprocessing (pmndrs postprocessing); n8ao; three-gpu-pathtracer (reference still only).
- Coin model: Sculta CLI (`npx -y sculta-3d eval coin.scl --out coin.glb`), then clean/decimate/UV with Hullyeah CLI.
- Compositions 3840×2160, 16:9, 30 fps. Coins 300 frames, warnings 360. Render mp4 (H.264).
- DETERMINISM: everything from useCurrentFrame(). No useFrame-driven animation, no requestAnimationFrame, no TAA,
  no Date/Math.random (seeded random only). No drei helpers that animate on their own clock (Float, Sparkles, Cloud)
  or accumulate over frames (AccumulativeShadows). AA: SMAA or MSAA. Any frame rendered alone must look identical
  to that frame in a full render.
- All HDRIs/textures local in public/. No CDN at render time.

1. LIGHT & GLOW SYSTEM (both clips) — designed studio rig
A. HDRI base: Poly Haven studio HDRI (CC0). drei <Environment files=…>, background OFF, environmentIntensity 0.5–1.0.
   Test 2–3 against the ref, keep the closest; rotate until reflections match.
B. Lightformers inside <Environment>:
   KEY: large rect softbox upper-left, #EAF2FF, intensity 2–3.
   RIM: two thin vertical strips behind left and right, #CFE6FF, intensity 4–6 (bright edge lines on coin rims / glass edges).
   TOP FILL: wide soft rect above, 0.6–1.
   BLUE BOUNCE: large rect low in front, #1E5BFF, 0.8 (blue tint on coins and glass).
C. Real lights: only 1 directional key for shadows (soft, PCFSoft, 4096 map) matched to the KEY Lightformer direction,
   plus drei <ContactShadows> (opacity 0.6, blur 2.5) under objects.
D. Post (pmndrs, in order): 1 N8AO; 2 Bloom (mipmap, tight core + medium + wide halo; luminanceThreshold 1.0, only
   emissive 3–10× blooms); 3 DepthOfField (bokeh) where the ref has it; 4 AgX tone mapping AFTER bloom (ACES if AgX
   looks dull vs ref); 5 very subtle vignette; 6 fine noise only if the ref has grain.
   Dither all gradients, no banding at 4K. Background clip: deep gradient + haze. Rim/flare/chromatic only where the ref
   shows them. Optional: three-good-godrays, Ultimate Lens Flare, pixi-filters v6.
E. Ground truth: ONE still of each scene (frame 240) with three-gpu-pathtracer (≥512 samples, same scene/materials/HDRI).
   Tune the raster render to match it and the ref frame. Save the triptych ref | pathtraced | raster.

2. CLIP A — coins-growth-arrows_v2 (10 s)
KEEP stack layout, heights, arrow positions, growth timing.
PEDESTAL: big box corner-on, front corner at bottom centre; bevelled edges (~1.5% of box size); soft cyan glow line on
  the edges (emissive 2–3× on the bevel only); top: drei <MeshReflectorMaterial> deep blue (#0F3FA8 → darker toward
  the back), mirror 0.4, blur [400,100], mixStrength 1.2, roughness 0.35, stacks reflect softly; sides darker blue with
  a soft vertical gradient.
COINS (most important): Sculta model ~10:1 diameter:thickness, raised rim lip, ~120 fine edge reeds, recessed face with
  a beaded ring + plain raised centre (no symbols/lettering), all edges slightly bevelled. MeshPhysicalMaterial,
  metalness 1, #C9D3E3 cool silver; roughness faces 0.22, edge 0.3, rim 0.15. Subtle seeded micro-scratch normal (0.05).
  Per-coin variation: roughness ±0.03, rotation 0–360°, tilt ≤1.5°, offset ≤2% of radius, nothing sticks out.
  Colour from HDRI + blue bounce: blue-silver like the ref, never chalk white. N8AO + ContactShadows: dark gaps between
  coins and under stacks. InstancedMesh.
ARROWS: 3D extruded (stem + head), depth ~25% of head width, slight bevel. Emissive gradient: #6FD6FF at the tip (6–8×)
  fading to transparent at the bottom of the stem. Soft bloom halo. Depth order like the ref: stack-top arrows behind/above
  their stacks; the front-centre arrow is the only one in front.
BACKGROUND: gradient near-black top (#020814) → blue haze at horizon (#0D3A8C), soft fog where pedestal meets background.
CAMERA & MOTION: ref's slow drift (gentle orbit + push over 10 s); same growth timing; afterwards camera drift continues
  and arrow glow breathes ±10%.

3. CLIP B — cyber-warning-windows_v2 (12 s)
KEEP layout, icon set (folder, document, AI, DATA), warning positions (with underline bars) and fly-in timing.
GLASS (most important): each panel a thin RoundedBoxGeometry slab (corner radius ~4% of width, depth ~1.5%).
  Hero + ~8 mid panels: drei <MeshTransmissionMaterial> transmission 1, thickness 0.4, roughness 0.25 (hero 0.15),
  ior 1.45, chromaticAberration 0.03, anisotropicBlur 0.2, distortion 0, samples 8, resolution 1024, backside false,
  color #9FDBFF, attenuationColor #5FC8FF. Blurred code text behind must show THROUGH the glass like the ref.
  Far panels: MeshPhysicalMaterial (transmission 0.9, roughness 0.4) + DOF.
  Edges: bright cyan rim (fresnel or thin emissive bevel 1.5–2.5×).
  Hero UI (title bar, red/yellow/green dots, back/forward, address bar) on a plane just behind the front face, crisp,
  SVG → canvas texture at 2× on-screen size.
WARNING ICONS: clean SVG path (outlined triangle + ! bar + dot + underline bar), canvas texture at 2× on-screen size,
  never upscaled. #FF3B4F emissive 4–6×. Tight red bloom, no pink wash. Defocused icons in the fly-in stay proper
  triangles (blur the correct shape, no broken blobs).
BACKGROUND & DEPTH: dark navy (#06101F → #0B1F3A); 3–4 depth layers of DENSE code columns, bright cyan #5FD0FF mono,
  seeded pseudo-code, opacity 40–90% by depth, slowly scrolling, canvas textures on planes. Panels spread across layers.
  DOF: near and far layers clean bokeh, hero + mid icons sharp, nothing smeary.
CAMERA & MOTION: fast fly-in through panels, settle on hero, slow drift. Warnings pulse softly; code scrolls slowly;
  gentle glass highlight sweep as the camera drifts.

4. CHECK, THEN DELIVER (per clip): contact sheet ref | v2 at 1 fps; one 4K still at peak (coins ~f240, warnings ~f270)
  named like the video (.png); the ref | pathtraced | raster triptych. Fresh strict Shutterstock/Adobe Stock reviewer
  agent (material realism, lighting match, contrast, glow tight/no wash, depth order, broken shapes, smeary blur, banding,
  cheap/AI look); fix everything; deliver 720p preview mp4 per clip, 4K stills, sheets, triptychs, review.md, whole
  project zip; report changes per clip in 5–8 lines.
