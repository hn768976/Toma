Each ZIP was extracted into a fresh, empty folder. Then `npm ci` ran, followed by one 4K still (`--scale=1`) of every composition the project registers.

| project | step | result |
|---|---|---|
| diagonal-light | `npm ci` | PASS (exit 0, 6 s, 207 top-level packages) |
| diagonal-light | still `LookDev-middle` (still) | PASS: 3840x2160, mean 72.6/255, 4.1 s |
| diagonal-light | still `LookDev-peak` (still) | PASS: 3840x2160, mean 73.3/255, 4.4 s |
| diagonal-light | still `LookDev-start` (still) | PASS: 3840x2160, mean 72.5/255, 4.3 s |
| diagonal-light | still `V1-diagonal-light` (frame 150) | PASS: 3840x2160, mean 72.6/255, 4.3 s |
| diagonal-light | still `V2-diagonal-light` (frame 150) | PASS: 3840x2160, mean 107.6/255, 4.3 s |
| data-globe | `npm ci` | PASS (exit 0, 8 s, 212 top-level packages) |
| data-globe | still `LookDev-end` (still) | PASS: 3840x2160, mean 51.2/255, 15.3 s |
| data-globe | still `LookDev-middle` (still) | PASS: 3840x2160, mean 47.8/255, 14.8 s |
| data-globe | still `LookDev-peak` (still) | PASS: 3840x2160, mean 48.6/255, 14.4 s |
| data-globe | still `LookDev-probe` (still) | PASS: 3840x2160, mean 45.5/255, 14.5 s |
| data-globe | still `LookDev-start` (still) | PASS: 3840x2160, mean 44.9/255, 13.6 s |
| data-globe | still `V1-data-globe` (frame 150) | PASS: 3840x2160, mean 48.1/255, 13.4 s |
| data-globe | still `V2-data-globe` (frame 150) | PASS: 3840x2160, mean 38.3/255, 14.4 s |

Note: npm ci was fast because this machine's npm cache already held the packages; the lockfile was installed exactly. The 4K stills match the 1080p finals in framing and look (resolution-dependent effects scale with output height).
