
Notes on the table:

- **Item 5 for the conveyor videos.** Reference A does not loop (section 1), so the pixel-for-pixel
  loop check does not apply. For comparison, the reference's own last-to-first step is 8.5 grey
  levels against a normal step of 3.6; the video's is 8.9 against 4.0. The belt, the parcels and
  the light are periodic in the composition; only the background drifts.
- **Item 5 for the Mars videos** was checked on lossless PNGs rendered from the `LoopCheck`
  composition, which shows frame N (the frame after the last) and frame 0 side by side in time.
- **Item 6** compares the PNG of the middle frame rendered alone from a cold start
  (`remotion still`) with the same frame taken from a sequential render that started four frames
  earlier: the two files have the same MD5.
- **Item 7, "throughout".** The look numbers do not all stay inside the ±10% target (section 2).
  They are steady, though: the same measures are inside or outside at all five moments, and the
  per-frame scan shows no jumps in brightness, contrast or fine detail (grain) between frames.
  The largest single-frame change in mean brightness is in the conveyor videos (1.4 grey levels),
  where the hard edge of the light zone crosses the carton, as it does in the reference.
- **Item 8.** Dark and softly graded areas of three frames per video were stretched ×4 around
  their median and inspected: no visible steps in the gradients, no aliasing on the roller edges,
  cables or ribs, no texture seams. The half-float pipeline is dithered by ±1/255 before 8-bit
  output. Crops are linked in the table.
