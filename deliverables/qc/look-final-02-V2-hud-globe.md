### 02-V2-hud-globe vs reference A (5 frames; palette intentionally changed)

**t = 0.5s** (02-V2-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0286 | -12.3% | yes |
| lum_p5 | 0.0382 | 0.0377 | -1.3% | yes |
| lum_p50 | 0.0662 | 0.0805 | +21.6% | **no** |
| lum_p95 | 0.2913 | 0.518 | +77.8% | **no** |
| lum_p99 | 0.6848 | 0.7468 | +9.1% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 17.275 | -17.2% | **no** |
| sat_mean | 0.8187 | 0.6482 | -20.8% | **no** |
| hue_shadows | 199.6 | 19.4 | +179.8° | **no** |
| hue_mids | 195.8 | 22.2 | -173.6° | **no** |
| hue_highlights | 160.1 | 37.6 | -122.5° | **no** |
| glow_r50 | 0.0168 | 0.0302 | +79.8% | **no** |
| glow_r25 | 0.0503 | 0.1258 | +150.1% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.6446 | +69.5% | **no** |
| contrast_mid | 0.326 | 0.5345 | +64.0% | **no** |
| contrast_bot | 0.0914 | 0.13 | +42.2% | **no** |
| contrast_near | 0.507 | 0.6343 | +25.1% | **no** |
| contrast_far | 0.0667 | 0.0982 | +47.2% | **no** |
| grain | 0.00732 | 0.00903 | +23.4% | yes |
| detail_lapvar | 2.1244 | 2.0096 | -5.4% | yes |
| vignette_ratio | 0.3521 | 0.2493 | -29.2% | **no** |
| mean_rgb_hex | #081e20 | #301f11 | | |

**t = 4.0s** (02-V2-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0288 | -10.0% | yes |
| lum_p5 | 0.0399 | 0.0392 | -1.8% | yes |
| lum_p50 | 0.0792 | 0.1041 | +31.4% | **no** |
| lum_p95 | 0.373 | 0.4579 | +22.8% | **no** |
| lum_p99 | 0.6025 | 0.6929 | +15.0% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 12.884 | -15.1% | **no** |
| sat_mean | 0.8066 | 0.6587 | -18.3% | **no** |
| hue_shadows | 198.4 | 20.2 | -178.2° | **no** |
| hue_mids | 190.3 | 26.2 | -164.1° | **no** |
| hue_highlights | 156.8 | 37.9 | -118.9° | **no** |
| glow_r50 | 0.0302 | 0.0638 | +111.3% | **no** |
| glow_r25 | 0.0755 | 0.1292 | +71.1% | **no** |
| glow_r10 | 0.2332 | 0.25 | +7.2% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.458), np.float64(0.251)] | | |
| contrast_top | 0.3801 | 0.5547 | +45.9% | **no** |
| contrast_mid | 0.3894 | 0.408 | +4.8% | yes |
| contrast_bot | 0.1567 | 0.1857 | +18.5% | **no** |
| contrast_near | 0.433 | 0.5025 | +16.1% | **no** |
| contrast_far | 0.0892 | 0.1309 | +46.7% | **no** |
| grain | 0.01242 | 0.00861 | -30.7% | **no** |
| detail_lapvar | 6.9694 | 3.7877 | -45.7% | **no** |
| vignette_ratio | 0.1991 | 0.1763 | -11.5% | **no** |
| mean_rgb_hex | #0a2625 | #342311 | | |

**t = 8.0s** (02-V2-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0288 | -11.7% | yes |
| lum_p5 | 0.0404 | 0.0392 | -3.0% | yes |
| lum_p50 | 0.0887 | 0.1026 | +15.7% | **no** |
| lum_p95 | 0.3614 | 0.3699 | +2.4% | yes |
| lum_p99 | 0.5948 | 0.604 | +1.5% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 12.746 | -7.3% | yes |
| sat_mean | 0.7982 | 0.6597 | -17.4% | **no** |
| hue_shadows | 197.7 | 20.3 | -177.4° | **no** |
| hue_mids | 188.0 | 26.1 | -161.9° | **no** |
| hue_highlights | 159.8 | 37.1 | -122.7° | **no** |
| glow_r50 | 0.0319 | 0.0352 | +10.3% | yes |
| glow_r25 | 0.1007 | 0.0705 | -30.0% | **no** |
| glow_r10 | 0.1695 | 0.2416 | +42.5% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.471), np.float64(0.188)] | | |
| contrast_top | 0.4015 | 0.4542 | +13.1% | **no** |
| contrast_mid | 0.3455 | 0.3138 | -9.2% | yes |
| contrast_bot | 0.203 | 0.1724 | -15.1% | **no** |
| contrast_near | 0.3757 | 0.4042 | +7.6% | yes |
| contrast_far | 0.1107 | 0.1329 | +20.1% | **no** |
| grain | 0.00723 | 0.009 | +24.5% | yes |
| detail_lapvar | 9.109 | 3.6176 | -60.3% | **no** |
| vignette_ratio | 0.2475 | 0.2871 | +16.0% | **no** |
| mean_rgb_hex | #0b2826 | #302010 | | |

**t = 12.0s** (02-V2-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0288 | -10.0% | yes |
| lum_p5 | 0.0404 | 0.0392 | -3.0% | yes |
| lum_p50 | 0.0848 | 0.1027 | +21.1% | **no** |
| lum_p95 | 0.3761 | 0.3968 | +5.5% | yes |
| lum_p99 | 0.6648 | 0.6105 | -8.2% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 12.701 | -8.2% | yes |
| sat_mean | 0.7996 | 0.6575 | -17.8% | **no** |
| hue_shadows | 198.1 | 20.1 | -178.0° | **no** |
| hue_mids | 189.0 | 26.1 | -162.9° | **no** |
| hue_highlights | 157.4 | 36.4 | -121.0° | **no** |
| glow_r50 | 0.0369 | 0.0235 | -36.3% | **no** |
| glow_r25 | 0.0973 | 0.0956 | -1.7% | yes |
| glow_r10 | 0.1695 | 0.2483 | +46.5% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.534), np.float64(0.179)] | | |
| contrast_top | 0.4003 | 0.468 | +16.9% | **no** |
| contrast_mid | 0.4147 | 0.3476 | -16.2% | **no** |
| contrast_bot | 0.2018 | 0.1779 | -11.8% | **no** |
| contrast_near | 0.4933 | 0.4383 | -11.1% | **no** |
| contrast_far | 0.0956 | 0.1334 | +39.5% | **no** |
| grain | 0.00622 | 0.00814 | +30.9% | yes |
| detail_lapvar | 8.8262 | 3.5437 | -59.9% | **no** |
| vignette_ratio | 0.2277 | 0.2562 | +12.5% | **no** |
| mean_rgb_hex | #0b2826 | #312110 | | |

**t = 16.5s** (02-V2-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0288 | -10.0% | yes |
| lum_p5 | 0.0404 | 0.0392 | -3.0% | yes |
| lum_p50 | 0.0822 | 0.104 | +26.5% | **no** |
| lum_p95 | 0.4018 | 0.3899 | -3.0% | yes |
| lum_p99 | 0.6577 | 0.5852 | -11.0% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 12.499 | -12.2% | **no** |
| sat_mean | 0.8006 | 0.6595 | -17.6% | **no** |
| hue_shadows | 197.9 | 20.5 | -177.4° | **no** |
| hue_mids | 190.0 | 26.2 | -163.8° | **no** |
| hue_highlights | 154.3 | 36.2 | -118.1° | **no** |
| glow_r50 | 0.0285 | 0.0319 | +11.9% | yes |
| glow_r25 | 0.1174 | 0.1158 | -1.4% | yes |
| glow_r10 | 0.2131 | 0.25 | +17.3% | **no** |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.477), np.float64(0.191)] | | |
| contrast_top | 0.3794 | 0.4348 | +14.6% | **no** |
| contrast_mid | 0.4539 | 0.3649 | -19.6% | **no** |
| contrast_bot | 0.1878 | 0.1734 | -7.7% | yes |
| contrast_near | 0.5121 | 0.4328 | -15.5% | **no** |
| contrast_far | 0.1001 | 0.1326 | +32.5% | **no** |
| grain | 0.00695 | 0.00874 | +25.8% | yes |
| detail_lapvar | 8.5139 | 3.6442 | -57.2% | **no** |
| vignette_ratio | 0.1809 | 0.2198 | +21.5% | **no** |
| mean_rgb_hex | #0b2926 | #322110 | | |

Within target: 37/110
