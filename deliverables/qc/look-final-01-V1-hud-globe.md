### 01-V1-hud-globe final vs reference A (5 frames)

**t = 0.5s** (01-V1-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0289 | -11.3% | yes |
| lum_p5 | 0.0382 | 0.0351 | -8.1% | yes |
| lum_p50 | 0.0662 | 0.0676 | +2.1% | yes |
| lum_p95 | 0.2913 | 0.3511 | +20.5% | **no** |
| lum_p99 | 0.6848 | 0.6553 | -4.3% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 27.826 | +33.3% | **no** |
| sat_mean | 0.8187 | 0.837 | +2.2% | yes |
| hue_shadows | 199.6 | 201.9 | +2.3° | yes |
| hue_mids | 195.8 | 197.3 | +1.5° | yes |
| hue_highlights | 160.1 | 163.3 | +3.2° | yes |
| glow_r50 | 0.0168 | 0.0252 | +50.0% | yes |
| glow_r25 | 0.0503 | 0.0654 | +30.0% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.534), np.float64(0.203)] | | |
| contrast_top | 0.3804 | 0.5069 | +33.3% | **no** |
| contrast_mid | 0.326 | 0.3551 | +8.9% | yes |
| contrast_bot | 0.0914 | 0.1129 | +23.5% | **no** |
| contrast_near | 0.507 | 0.4968 | -2.0% | yes |
| contrast_far | 0.0667 | 0.0693 | +3.9% | yes |
| grain | 0.00732 | 0.00556 | -24.0% | yes |
| detail_lapvar | 2.1244 | 1.6594 | -21.9% | **no** |
| vignette_ratio | 0.3521 | 0.2793 | -20.7% | **no** |
| mean_rgb_hex | #081e20 | #072023 | | |

**t = 4.0s** (01-V1-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0289 | -9.7% | yes |
| lum_p5 | 0.0399 | 0.0357 | -10.5% | yes |
| lum_p50 | 0.0792 | 0.078 | -1.5% | yes |
| lum_p95 | 0.373 | 0.3615 | -3.1% | yes |
| lum_p99 | 0.6025 | 0.6107 | +1.4% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 23.408 | +54.3% | **no** |
| sat_mean | 0.8066 | 0.8358 | +3.6% | yes |
| hue_shadows | 198.4 | 201.2 | +2.8° | yes |
| hue_mids | 190.3 | 192.0 | +1.7° | yes |
| hue_highlights | 156.8 | 161.6 | +4.8° | yes |
| glow_r50 | 0.0302 | 0.0386 | +27.8% | yes |
| glow_r25 | 0.0755 | 0.1275 | +68.9% | **no** |
| glow_r10 | 0.2332 | 0.1997 | -14.4% | **no** |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.461), np.float64(0.197)] | | |
| contrast_top | 0.3801 | 0.4432 | +16.6% | **no** |
| contrast_mid | 0.3894 | 0.3454 | -11.3% | **no** |
| contrast_bot | 0.1567 | 0.1434 | -8.5% | yes |
| contrast_near | 0.433 | 0.4072 | -6.0% | yes |
| contrast_far | 0.0892 | 0.0909 | +1.9% | yes |
| grain | 0.01242 | 0.00629 | -49.4% | **no** |
| detail_lapvar | 6.9694 | 4.8687 | -30.1% | **no** |
| vignette_ratio | 0.1991 | 0.24 | +20.5% | **no** |
| mean_rgb_hex | #0a2625 | #082424 | | |

**t = 8.0s** (01-V1-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0289 | -11.3% | yes |
| lum_p5 | 0.0404 | 0.0354 | -12.4% | yes |
| lum_p50 | 0.0887 | 0.0772 | -13.0% | **no** |
| lum_p95 | 0.3614 | 0.3297 | -8.8% | yes |
| lum_p99 | 0.5948 | 0.6114 | +2.8% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 23.457 | +70.6% | **no** |
| sat_mean | 0.7982 | 0.8379 | +5.0% | yes |
| hue_shadows | 197.7 | 201.3 | +3.6° | yes |
| hue_mids | 188.0 | 193.1 | +5.1° | yes |
| hue_highlights | 159.8 | 166.3 | +6.5° | yes |
| glow_r50 | 0.0319 | 0.0268 | -16.0% | yes |
| glow_r25 | 0.1007 | 0.0688 | -31.7% | **no** |
| glow_r10 | 0.1695 | 0.1997 | +17.8% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.455), np.float64(0.188)] | | |
| contrast_top | 0.4015 | 0.4071 | +1.4% | yes |
| contrast_mid | 0.3455 | 0.3062 | -11.4% | **no** |
| contrast_bot | 0.203 | 0.1406 | -30.7% | **no** |
| contrast_near | 0.3757 | 0.3531 | -6.0% | yes |
| contrast_far | 0.1107 | 0.0929 | -16.1% | **no** |
| grain | 0.00723 | 0.00612 | -15.4% | yes |
| detail_lapvar | 9.109 | 4.7958 | -47.4% | **no** |
| vignette_ratio | 0.2475 | 0.3187 | +28.8% | **no** |
| mean_rgb_hex | #0b2826 | #072224 | | |

**t = 12.0s** (01-V1-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0289 | -9.7% | yes |
| lum_p5 | 0.0404 | 0.0354 | -12.4% | yes |
| lum_p50 | 0.0848 | 0.0772 | -9.0% | yes |
| lum_p95 | 0.3761 | 0.3834 | +1.9% | yes |
| lum_p99 | 0.6648 | 0.6705 | +0.9% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 23.714 | +71.4% | **no** |
| sat_mean | 0.7996 | 0.8282 | +3.6% | yes |
| hue_shadows | 198.1 | 201.5 | +3.4° | yes |
| hue_mids | 189.0 | 193.2 | +4.2° | yes |
| hue_highlights | 157.4 | 161.2 | +3.8° | yes |
| glow_r50 | 0.0369 | 0.0436 | +18.2% | yes |
| glow_r25 | 0.0973 | 0.0856 | -12.0% | **no** |
| glow_r10 | 0.1695 | 0.193 | +13.9% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.458), np.float64(0.191)] | | |
| contrast_top | 0.4003 | 0.5271 | +31.7% | **no** |
| contrast_mid | 0.4147 | 0.3654 | -11.9% | **no** |
| contrast_bot | 0.2018 | 0.1541 | -23.6% | **no** |
| contrast_near | 0.4933 | 0.4863 | -1.4% | yes |
| contrast_far | 0.0956 | 0.0926 | -3.1% | yes |
| grain | 0.00622 | 0.0063 | +1.3% | yes |
| detail_lapvar | 8.8262 | 5.0263 | -43.1% | **no** |
| vignette_ratio | 0.2277 | 0.3125 | +37.2% | **no** |
| mean_rgb_hex | #0b2826 | #092324 | | |

**t = 16.5s** (01-V1-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0289 | -9.7% | yes |
| lum_p5 | 0.0404 | 0.0356 | -11.9% | yes |
| lum_p50 | 0.0822 | 0.078 | -5.1% | yes |
| lum_p95 | 0.4018 | 0.4482 | +11.5% | **no** |
| lum_p99 | 0.6577 | 0.6656 | +1.2% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 23.703 | +66.6% | **no** |
| sat_mean | 0.8006 | 0.8219 | +2.7% | yes |
| hue_shadows | 197.9 | 201.5 | +3.6° | yes |
| hue_mids | 190.0 | 192.4 | +2.4° | yes |
| hue_highlights | 154.3 | 153.1 | -1.2° | yes |
| glow_r50 | 0.0285 | 0.0453 | +58.9% | **no** |
| glow_r25 | 0.1174 | 0.1091 | -7.1% | yes |
| glow_r10 | 0.2131 | 0.2315 | +8.6% | yes |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.503), np.float64(0.215)] | | |
| contrast_top | 0.3794 | 0.5305 | +39.8% | **no** |
| contrast_mid | 0.4539 | 0.441 | -2.8% | yes |
| contrast_bot | 0.1878 | 0.1437 | -23.5% | **no** |
| contrast_near | 0.5121 | 0.5153 | +0.6% | yes |
| contrast_far | 0.1001 | 0.094 | -6.1% | yes |
| grain | 0.00695 | 0.00709 | +2.0% | yes |
| detail_lapvar | 8.5139 | 4.7501 | -44.2% | **no** |
| vignette_ratio | 0.1809 | 0.1981 | +9.5% | yes |
| mean_rgb_hex | #0b2926 | #0a2525 | | |

Within target: 71/110
