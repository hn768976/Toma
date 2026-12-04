### 01-V1-hud-globe vs reference A (5 frames)

**t = 0.5s** (01-V1-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.03 | -8.0% | yes |
| lum_p5 | 0.0382 | 0.0365 | -4.5% | yes |
| lum_p50 | 0.0662 | 0.0721 | +8.9% | yes |
| lum_p95 | 0.2913 | 0.4878 | +67.5% | **no** |
| lum_p99 | 0.6848 | 0.7392 | +7.9% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 25.549 | +22.4% | **no** |
| sat_mean | 0.8187 | 0.8371 | +2.2% | yes |
| hue_shadows | 199.6 | 200.8 | +1.2° | yes |
| hue_mids | 195.8 | 194.1 | -1.7° | yes |
| hue_highlights | 160.1 | 163.2 | +3.1° | yes |
| glow_r50 | 0.0168 | 0.0252 | +50.0% | yes |
| glow_r25 | 0.0503 | 0.1208 | +140.2% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.6367 | +67.4% | **no** |
| contrast_mid | 0.326 | 0.507 | +55.5% | **no** |
| contrast_bot | 0.0914 | 0.1544 | +68.9% | **no** |
| contrast_near | 0.507 | 0.6388 | +26.0% | **no** |
| contrast_far | 0.0667 | 0.0805 | +20.7% | **no** |
| grain | 0.00732 | 0.00562 | -23.2% | yes |
| detail_lapvar | 2.1244 | 1.2062 | -43.2% | **no** |
| vignette_ratio | 0.3521 | 0.3132 | -11.0% | **no** |
| mean_rgb_hex | #081e20 | #0a2527 | | |

**t = 4.0s** (01-V1-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.03 | -6.3% | yes |
| lum_p5 | 0.0399 | 0.0379 | -5.0% | yes |
| lum_p50 | 0.0792 | 0.0991 | +25.1% | **no** |
| lum_p95 | 0.373 | 0.4235 | +13.5% | **no** |
| lum_p99 | 0.6025 | 0.6864 | +13.9% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 18.218 | +20.1% | **no** |
| sat_mean | 0.8066 | 0.855 | +6.0% | yes |
| hue_shadows | 198.4 | 199.1 | +0.7° | yes |
| hue_mids | 190.3 | 183.0 | -7.3° | yes |
| hue_highlights | 156.8 | 160.5 | +3.7° | yes |
| glow_r50 | 0.0302 | 0.0621 | +105.6% | **no** |
| glow_r25 | 0.0755 | 0.1242 | +64.5% | **no** |
| glow_r10 | 0.2332 | 0.25 | +7.2% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.463), np.float64(0.26)] | | |
| contrast_top | 0.3801 | 0.5345 | +40.6% | **no** |
| contrast_mid | 0.3894 | 0.3667 | -5.8% | yes |
| contrast_bot | 0.1567 | 0.1998 | +27.5% | **no** |
| contrast_near | 0.433 | 0.467 | +7.9% | yes |
| contrast_far | 0.0892 | 0.1375 | +54.1% | **no** |
| grain | 0.01242 | 0.00538 | -56.7% | **no** |
| detail_lapvar | 6.9694 | 2.5371 | -63.6% | **no** |
| vignette_ratio | 0.1991 | 0.1764 | -11.4% | **no** |
| mean_rgb_hex | #0a2625 | #092c29 | | |

**t = 8.0s** (01-V1-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.03 | -8.0% | yes |
| lum_p5 | 0.0404 | 0.0379 | -6.2% | yes |
| lum_p50 | 0.0887 | 0.0985 | +11.0% | yes |
| lum_p95 | 0.3614 | 0.3882 | +7.4% | yes |
| lum_p99 | 0.5948 | 0.6308 | +6.1% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 17.96 | +30.7% | **no** |
| sat_mean | 0.7982 | 0.8545 | +7.1% | yes |
| hue_shadows | 197.7 | 199.1 | +1.4° | yes |
| hue_mids | 188.0 | 183.6 | -4.4° | yes |
| hue_highlights | 159.8 | 160.5 | +0.7° | yes |
| glow_r50 | 0.0319 | 0.0386 | +21.0% | yes |
| glow_r25 | 0.1007 | 0.1091 | +8.3% | yes |
| glow_r10 | 0.1695 | 0.2232 | +31.7% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.466), np.float64(0.203)] | | |
| contrast_top | 0.4015 | 0.4963 | +23.6% | **no** |
| contrast_mid | 0.3455 | 0.3219 | -6.8% | yes |
| contrast_bot | 0.203 | 0.1909 | -6.0% | yes |
| contrast_near | 0.3757 | 0.4273 | +13.7% | **no** |
| contrast_far | 0.1107 | 0.1375 | +24.2% | **no** |
| grain | 0.00723 | 0.00585 | -19.1% | yes |
| detail_lapvar | 9.109 | 2.456 | -73.0% | **no** |
| vignette_ratio | 0.2475 | 0.2715 | +9.7% | yes |
| mean_rgb_hex | #0b2826 | #082a27 | | |

**t = 12.0s** (01-V1-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.03 | -6.3% | yes |
| lum_p5 | 0.0404 | 0.0379 | -6.2% | yes |
| lum_p50 | 0.0848 | 0.0988 | +16.5% | **no** |
| lum_p95 | 0.3761 | 0.4033 | +7.2% | yes |
| lum_p99 | 0.6648 | 0.6266 | -5.7% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 17.769 | +28.5% | **no** |
| sat_mean | 0.7996 | 0.8514 | +6.5% | yes |
| hue_shadows | 198.1 | 199.2 | +1.1° | yes |
| hue_mids | 189.0 | 183.0 | -6.0° | yes |
| hue_highlights | 157.4 | 156.9 | -0.5° | yes |
| glow_r50 | 0.0369 | 0.0235 | -36.3% | **no** |
| glow_r25 | 0.0973 | 0.1091 | +12.1% | **no** |
| glow_r10 | 0.1695 | 0.2483 | +46.5% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.518), np.float64(0.176)] | | |
| contrast_top | 0.4003 | 0.4912 | +22.7% | **no** |
| contrast_mid | 0.4147 | 0.3544 | -14.5% | **no** |
| contrast_bot | 0.2018 | 0.1939 | -3.9% | yes |
| contrast_near | 0.4933 | 0.4422 | -10.4% | **no** |
| contrast_far | 0.0956 | 0.1389 | +45.3% | **no** |
| grain | 0.00622 | 0.00485 | -22.0% | yes |
| detail_lapvar | 8.8262 | 2.3808 | -73.0% | **no** |
| vignette_ratio | 0.2277 | 0.2059 | -9.6% | yes |
| mean_rgb_hex | #0b2826 | #082b27 | | |

**t = 16.5s** (01-V1-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.03 | -6.3% | yes |
| lum_p5 | 0.0404 | 0.0379 | -6.2% | yes |
| lum_p50 | 0.0822 | 0.0999 | +21.5% | **no** |
| lum_p95 | 0.4018 | 0.3746 | -6.8% | yes |
| lum_p99 | 0.6577 | 0.5849 | -11.1% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 17.293 | +21.5% | **no** |
| sat_mean | 0.8006 | 0.8576 | +7.1% | yes |
| hue_shadows | 197.9 | 198.9 | +1.0° | yes |
| hue_mids | 190.0 | 182.4 | -7.6° | yes |
| hue_highlights | 154.3 | 159.3 | +5.0° | yes |
| glow_r50 | 0.0285 | 0.0352 | +23.5% | yes |
| glow_r25 | 0.1174 | 0.1107 | -5.7% | yes |
| glow_r10 | 0.2131 | 0.25 | +17.3% | **no** |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.473), np.float64(0.221)] | | |
| contrast_top | 0.3794 | 0.4444 | +17.1% | **no** |
| contrast_mid | 0.4539 | 0.3359 | -26.0% | **no** |
| contrast_bot | 0.1878 | 0.1961 | +4.4% | yes |
| contrast_near | 0.5121 | 0.368 | -28.1% | **no** |
| contrast_far | 0.1001 | 0.1395 | +39.4% | **no** |
| grain | 0.00695 | 0.00565 | -18.7% | yes |
| detail_lapvar | 8.5139 | 2.365 | -72.2% | **no** |
| vignette_ratio | 0.1809 | 0.1989 | +10.0% | yes |
| mean_rgb_hex | #0b2926 | #082b27 | | |

Within target: 62/110
