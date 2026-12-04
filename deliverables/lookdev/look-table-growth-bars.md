### growth-bars look-dev (final, LookDev-growth-bars vs reference B)

**t = 1.2s** (element-0.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0834 | 0.0814 | -2.4% | yes |
| lum_p5 | 0.0873 | 0.0924 | +5.8% | yes |
| lum_p50 | 0.1581 | 0.1564 | -1.1% | yes |
| lum_p95 | 0.3536 | 0.382 | +8.0% | yes |
| lum_p99 | 0.6132 | 0.6302 | +2.8% | yes |
| pct_above_90 | 0.066 | 0.29 | +339.4% | yes |
| pct_below_5 | 0.009 | 0.0 | -100.0% | yes |
| sat_mean | 0.8891 | 0.8815 | -0.9% | yes |
| hue_shadows | 208.4 | 209.1 | +0.7° | yes |
| hue_mids | 207.7 | 209.1 | +1.4° | yes |
| hue_highlights | 203.9 | 205.0 | +1.1° | yes |
| glow_r50 | 0.029 | 0.0189 | -34.8% | **no** |
| glow_r25 | 0.0423 | 0.0535 | +26.5% | **no** |
| glow_r10 | 0.1414 | 0.2105 | +48.9% | **no** |
| glow_center | [np.float64(0.457), np.float64(0.702)] | [np.float64(0.565), np.float64(0.618)] | | |
| contrast_top | 0.1499 | 0.1524 | +1.7% | yes |
| contrast_mid | 0.273 | 0.2024 | -25.9% | **no** |
| contrast_bot | 0.3928 | 0.4299 | +9.4% | yes |
| contrast_near | 0.3534 | 0.3649 | +3.3% | yes |
| contrast_far | 0.1636 | 0.1704 | +4.2% | yes |
| grain | 0.0 | 0.00207 | +0.0% | **no** |
| detail_lapvar | 5.1801 | 7.2765 | +40.5% | **no** |
| vignette_ratio | 0.4579 | 0.4523 | -1.2% | yes |
| mean_rgb_hex | #0c3456 | #0d3457 | | |

**t = 2.3s** (element-1.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0829 | 0.0814 | -1.8% | yes |
| lum_p5 | 0.0873 | 0.0924 | +5.8% | yes |
| lum_p50 | 0.1791 | 0.1774 | -0.9% | yes |
| lum_p95 | 0.6158 | 0.6145 | -0.2% | yes |
| lum_p99 | 0.9291 | 0.9286 | -0.1% | yes |
| pct_above_90 | 1.342 | 1.366 | +1.8% | yes |
| pct_below_5 | 0.023 | 0.0 | -100.0% | yes |
| sat_mean | 0.8627 | 0.8495 | -1.5% | yes |
| hue_shadows | 208.7 | 209.2 | +0.5° | yes |
| hue_mids | 207.8 | 208.9 | +1.1° | yes |
| hue_highlights | 194.8 | 196.4 | +1.6° | yes |
| glow_r50 | 0.0223 | 0.0178 | -20.2% | yes |
| glow_r25 | 0.0334 | 0.0278 | -16.8% | yes |
| glow_r10 | 0.2361 | 0.2494 | +5.6% | yes |
| glow_center | [np.float64(0.722), np.float64(0.2)] | [np.float64(0.753), np.float64(0.147)] | | |
| contrast_top | 0.3365 | 0.3545 | +5.3% | yes |
| contrast_mid | 0.6672 | 0.6446 | -3.4% | yes |
| contrast_bot | 0.4142 | 0.4371 | +5.5% | yes |
| contrast_near | 0.6324 | 0.671 | +6.1% | yes |
| contrast_far | 0.1636 | 0.1707 | +4.3% | yes |
| grain | 0.0 | 0.00129 | +0.0% | yes |
| detail_lapvar | 6.4503 | 7.4583 | +15.6% | **no** |
| vignette_ratio | 0.2569 | 0.2429 | -5.4% | yes |
| mean_rgb_hex | #134264 | #144265 | | |

**t = 10.0s** (element-2.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0823 | 0.0814 | -1.1% | yes |
| lum_p5 | 0.0873 | 0.0924 | +5.8% | yes |
| lum_p50 | 0.1775 | 0.1797 | +1.2% | yes |
| lum_p95 | 0.6227 | 0.6097 | -2.1% | yes |
| lum_p99 | 0.9416 | 0.9264 | -1.6% | yes |
| pct_above_90 | 1.47 | 1.361 | -7.4% | yes |
| pct_below_5 | 0.015 | 0.0 | -100.0% | yes |
| sat_mean | 0.8643 | 0.8472 | -2.0% | yes |
| hue_shadows | 208.8 | 209.0 | +0.2° | yes |
| hue_mids | 207.9 | 209.0 | +1.1° | yes |
| hue_highlights | 194.5 | 196.5 | +2.0° | yes |
| glow_r50 | 0.02 | 0.0167 | -16.5% | yes |
| glow_r25 | 0.0312 | 0.0256 | -17.9% | yes |
| glow_r10 | 0.2494 | 0.2494 | +0.0% | yes |
| glow_center | [np.float64(0.739), np.float64(0.168)] | [np.float64(0.753), np.float64(0.147)] | | |
| contrast_top | 0.3194 | 0.3565 | +11.6% | **no** |
| contrast_mid | 0.6773 | 0.6407 | -5.4% | yes |
| contrast_bot | 0.4155 | 0.4346 | +4.6% | yes |
| contrast_near | 0.6371 | 0.6698 | +5.1% | yes |
| contrast_far | 0.1644 | 0.1707 | +3.8% | yes |
| grain | 0.0 | 0.00123 | +0.0% | yes |
| detail_lapvar | 8.0674 | 7.9794 | -1.1% | yes |
| vignette_ratio | 0.2455 | 0.2457 | +0.1% | yes |
| mean_rgb_hex | #134264 | #154265 | | |

Within target: 58/66
