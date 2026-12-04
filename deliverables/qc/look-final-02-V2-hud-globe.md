### 02-V2-hud-globe vs reference A (5 frames; palette intentionally changed)

**t = 0.5s** (02-V2-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0235 | -27.9% | yes |
| lum_p5 | 0.0382 | 0.0311 | -18.6% | yes |
| lum_p50 | 0.0662 | 0.0663 | +0.2% | yes |
| lum_p95 | 0.2913 | 0.514 | +76.5% | **no** |
| lum_p99 | 0.6848 | 0.747 | +9.1% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 30.699 | +47.1% | **no** |
| sat_mean | 0.8187 | 0.6216 | -24.1% | **no** |
| hue_shadows | 199.6 | 17.4 | +177.8° | **no** |
| hue_mids | 195.8 | 22.0 | -173.8° | **no** |
| hue_highlights | 160.1 | 37.6 | -122.5° | **no** |
| glow_r50 | 0.0168 | 0.0302 | +79.8% | **no** |
| glow_r25 | 0.0503 | 0.1242 | +146.9% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.6481 | +70.4% | **no** |
| contrast_mid | 0.326 | 0.5416 | +66.1% | **no** |
| contrast_bot | 0.0914 | 0.1303 | +42.6% | **no** |
| contrast_near | 0.507 | 0.6474 | +27.7% | **no** |
| contrast_far | 0.0667 | 0.0839 | +25.8% | **no** |
| grain | 0.00732 | 0.00928 | +26.8% | yes |
| detail_lapvar | 2.1244 | 2.0855 | -1.8% | yes |
| vignette_ratio | 0.3521 | 0.237 | -32.7% | **no** |
| mean_rgb_hex | #081e20 | #2b1d0f | | |

**t = 4.0s** (02-V2-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0235 | -26.6% | yes |
| lum_p5 | 0.0399 | 0.0325 | -18.5% | yes |
| lum_p50 | 0.0792 | 0.0917 | +15.8% | **no** |
| lum_p95 | 0.373 | 0.4521 | +21.2% | **no** |
| lum_p99 | 0.6025 | 0.6924 | +14.9% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 21.802 | +43.7% | **no** |
| sat_mean | 0.8066 | 0.6393 | -20.7% | **no** |
| hue_shadows | 198.4 | 18.8 | -179.6° | **no** |
| hue_mids | 190.3 | 26.6 | -163.7° | **no** |
| hue_highlights | 156.8 | 37.9 | -118.9° | **no** |
| glow_r50 | 0.0302 | 0.0638 | +111.3% | **no** |
| glow_r25 | 0.0755 | 0.1292 | +71.1% | **no** |
| glow_r10 | 0.2332 | 0.25 | +7.2% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.458), np.float64(0.251)] | | |
| contrast_top | 0.3801 | 0.5559 | +46.3% | **no** |
| contrast_mid | 0.3894 | 0.4113 | +5.6% | yes |
| contrast_bot | 0.1567 | 0.1894 | +20.9% | **no** |
| contrast_near | 0.433 | 0.5083 | +17.4% | **no** |
| contrast_far | 0.0892 | 0.1253 | +40.5% | **no** |
| grain | 0.01242 | 0.00857 | -31.0% | **no** |
| detail_lapvar | 6.9694 | 4.0141 | -42.4% | **no** |
| vignette_ratio | 0.1991 | 0.155 | -22.1% | **no** |
| mean_rgb_hex | #0a2625 | #312110 | | |

**t = 8.0s** (02-V2-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0246 | -24.5% | yes |
| lum_p5 | 0.0404 | 0.0325 | -19.6% | yes |
| lum_p50 | 0.0887 | 0.0901 | +1.6% | yes |
| lum_p95 | 0.3614 | 0.3652 | +1.1% | yes |
| lum_p99 | 0.5948 | 0.601 | +1.0% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 21.776 | +58.4% | **no** |
| sat_mean | 0.7982 | 0.6408 | -19.7% | **no** |
| hue_shadows | 197.7 | 19.2 | -178.5° | **no** |
| hue_mids | 188.0 | 26.7 | -161.3° | **no** |
| hue_highlights | 159.8 | 37.2 | -122.6° | **no** |
| glow_r50 | 0.0319 | 0.0352 | +10.3% | yes |
| glow_r25 | 0.1007 | 0.0705 | -30.0% | **no** |
| glow_r10 | 0.1695 | 0.2416 | +42.5% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.471), np.float64(0.188)] | | |
| contrast_top | 0.4015 | 0.4574 | +13.9% | **no** |
| contrast_mid | 0.3455 | 0.3198 | -7.4% | yes |
| contrast_bot | 0.203 | 0.1762 | -13.2% | **no** |
| contrast_near | 0.3757 | 0.4106 | +9.3% | yes |
| contrast_far | 0.1107 | 0.1293 | +16.8% | **no** |
| grain | 0.00723 | 0.008 | +10.7% | yes |
| detail_lapvar | 9.109 | 3.7371 | -59.0% | **no** |
| vignette_ratio | 0.2475 | 0.2643 | +6.8% | yes |
| mean_rgb_hex | #0b2826 | #2c1e0e | | |

**t = 12.0s** (02-V2-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0238 | -25.6% | yes |
| lum_p5 | 0.0404 | 0.0325 | -19.6% | yes |
| lum_p50 | 0.0848 | 0.0901 | +6.2% | yes |
| lum_p95 | 0.3761 | 0.3934 | +4.6% | yes |
| lum_p99 | 0.6648 | 0.6074 | -8.6% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 21.721 | +57.0% | **no** |
| sat_mean | 0.7996 | 0.6388 | -20.1% | **no** |
| hue_shadows | 198.1 | 19.1 | -179.0° | **no** |
| hue_mids | 189.0 | 26.7 | -162.3° | **no** |
| hue_highlights | 157.4 | 36.4 | -121.0° | **no** |
| glow_r50 | 0.0369 | 0.0218 | -40.9% | **no** |
| glow_r25 | 0.0973 | 0.0956 | -1.7% | yes |
| glow_r10 | 0.1695 | 0.2483 | +46.5% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.534), np.float64(0.179)] | | |
| contrast_top | 0.4003 | 0.4704 | +17.5% | **no** |
| contrast_mid | 0.4147 | 0.3548 | -14.4% | **no** |
| contrast_bot | 0.2018 | 0.1812 | -10.2% | **no** |
| contrast_near | 0.4933 | 0.4453 | -9.7% | yes |
| contrast_far | 0.0956 | 0.1293 | +35.3% | **no** |
| grain | 0.00622 | 0.00767 | +23.3% | yes |
| detail_lapvar | 8.8262 | 3.6881 | -58.2% | **no** |
| vignette_ratio | 0.2277 | 0.2327 | +2.2% | yes |
| mean_rgb_hex | #0b2826 | #2d1f0f | | |

**t = 16.5s** (02-V2-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0246 | -23.1% | yes |
| lum_p5 | 0.0404 | 0.0327 | -19.1% | yes |
| lum_p50 | 0.0822 | 0.0912 | +10.9% | yes |
| lum_p95 | 0.4018 | 0.3856 | -4.0% | yes |
| lum_p99 | 0.6577 | 0.5828 | -11.4% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 21.297 | +49.7% | **no** |
| sat_mean | 0.8006 | 0.641 | -19.9% | **no** |
| hue_shadows | 197.9 | 19.6 | -178.3° | **no** |
| hue_mids | 190.0 | 26.7 | -163.3° | **no** |
| hue_highlights | 154.3 | 36.3 | -118.0° | **no** |
| glow_r50 | 0.0285 | 0.0302 | +6.0% | yes |
| glow_r25 | 0.1174 | 0.1141 | -2.8% | yes |
| glow_r10 | 0.2131 | 0.25 | +17.3% | **no** |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.477), np.float64(0.191)] | | |
| contrast_top | 0.3794 | 0.4378 | +15.4% | **no** |
| contrast_mid | 0.4539 | 0.3712 | -18.2% | **no** |
| contrast_bot | 0.1878 | 0.1771 | -5.7% | yes |
| contrast_near | 0.5121 | 0.4409 | -13.9% | **no** |
| contrast_far | 0.1001 | 0.1287 | +28.6% | **no** |
| grain | 0.00695 | 0.00892 | +28.3% | yes |
| detail_lapvar | 8.5139 | 3.7645 | -55.8% | **no** |
| vignette_ratio | 0.1809 | 0.197 | +8.9% | yes |
| mean_rgb_hex | #0b2926 | #2e1f0f | | |

Within target: 43/110
