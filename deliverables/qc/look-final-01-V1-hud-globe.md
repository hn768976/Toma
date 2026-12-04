### 01-V1-hud-globe vs reference A (5 frames)

**t = 0.5s** (01-V1-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0233 | -28.5% | yes |
| lum_p5 | 0.0382 | 0.0311 | -18.6% | yes |
| lum_p50 | 0.0662 | 0.0676 | +2.1% | yes |
| lum_p95 | 0.2913 | 0.4959 | +70.2% | **no** |
| lum_p99 | 0.6848 | 0.745 | +8.8% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 28.673 | +37.3% | **no** |
| sat_mean | 0.8187 | 0.8287 | +1.2% | yes |
| hue_shadows | 199.6 | 205.2 | +5.6° | yes |
| hue_mids | 195.8 | 200.1 | +4.3° | yes |
| hue_highlights | 160.1 | 163.5 | +3.4° | yes |
| glow_r50 | 0.0168 | 0.0268 | +59.5% | **no** |
| glow_r25 | 0.0503 | 0.1225 | +143.5% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.6492 | +70.7% | **no** |
| contrast_mid | 0.326 | 0.5307 | +62.8% | **no** |
| contrast_bot | 0.0914 | 0.1255 | +37.3% | **no** |
| contrast_near | 0.507 | 0.642 | +26.6% | **no** |
| contrast_far | 0.0667 | 0.0812 | +21.7% | **no** |
| grain | 0.00732 | 0.00839 | +14.6% | yes |
| detail_lapvar | 2.1244 | 2.0253 | -4.7% | yes |
| vignette_ratio | 0.3521 | 0.234 | -33.5% | **no** |
| mean_rgb_hex | #081e20 | #0a2327 | | |

**t = 4.0s** (01-V1-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0239 | -25.3% | yes |
| lum_p5 | 0.0399 | 0.0328 | -17.8% | yes |
| lum_p50 | 0.0792 | 0.0898 | +13.4% | **no** |
| lum_p95 | 0.373 | 0.4283 | +14.8% | **no** |
| lum_p99 | 0.6025 | 0.6927 | +15.0% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 20.825 | +37.3% | **no** |
| sat_mean | 0.8066 | 0.8438 | +4.6% | yes |
| hue_shadows | 198.4 | 204.1 | +5.7° | yes |
| hue_mids | 190.3 | 190.1 | -0.2° | yes |
| hue_highlights | 156.8 | 159.9 | +3.1° | yes |
| glow_r50 | 0.0302 | 0.057 | +88.7% | **no** |
| glow_r25 | 0.0755 | 0.1275 | +68.9% | **no** |
| glow_r10 | 0.2332 | 0.2466 | +5.7% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.458), np.float64(0.251)] | | |
| contrast_top | 0.3801 | 0.5507 | +44.9% | **no** |
| contrast_mid | 0.3894 | 0.3858 | -0.9% | yes |
| contrast_bot | 0.1567 | 0.1776 | +13.3% | **no** |
| contrast_near | 0.433 | 0.5009 | +15.7% | **no** |
| contrast_far | 0.0892 | 0.1187 | +33.1% | **no** |
| grain | 0.01242 | 0.00829 | -33.3% | **no** |
| detail_lapvar | 6.9694 | 3.6459 | -47.7% | **no** |
| vignette_ratio | 0.1991 | 0.1572 | -21.0% | **no** |
| mean_rgb_hex | #0a2625 | #092928 | | |

**t = 8.0s** (01-V1-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0239 | -26.7% | yes |
| lum_p5 | 0.0404 | 0.0334 | -17.3% | yes |
| lum_p50 | 0.0887 | 0.0887 | +0.0% | yes |
| lum_p95 | 0.3614 | 0.348 | -3.7% | yes |
| lum_p99 | 0.5948 | 0.5976 | +0.5% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 20.707 | +50.6% | **no** |
| sat_mean | 0.7982 | 0.8469 | +6.1% | yes |
| hue_shadows | 197.7 | 203.9 | +6.2° | yes |
| hue_mids | 188.0 | 190.4 | +2.4° | yes |
| hue_highlights | 159.8 | 162.7 | +2.9° | yes |
| glow_r50 | 0.0319 | 0.0336 | +5.3% | yes |
| glow_r25 | 0.1007 | 0.0688 | -31.7% | **no** |
| glow_r10 | 0.1695 | 0.2047 | +20.8% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.471), np.float64(0.188)] | | |
| contrast_top | 0.4015 | 0.4532 | +12.9% | **no** |
| contrast_mid | 0.3455 | 0.3002 | -13.1% | **no** |
| contrast_bot | 0.203 | 0.165 | -18.7% | **no** |
| contrast_near | 0.3757 | 0.3975 | +5.8% | yes |
| contrast_far | 0.1107 | 0.1218 | +10.0% | **no** |
| grain | 0.00723 | 0.00778 | +7.6% | yes |
| detail_lapvar | 9.109 | 3.4526 | -62.1% | **no** |
| vignette_ratio | 0.2475 | 0.2694 | +8.8% | yes |
| mean_rgb_hex | #0b2826 | #072526 | | |

**t = 12.0s** (01-V1-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0241 | -24.7% | yes |
| lum_p5 | 0.0404 | 0.0337 | -16.6% | yes |
| lum_p50 | 0.0848 | 0.0887 | +4.6% | yes |
| lum_p95 | 0.3761 | 0.3776 | +0.4% | yes |
| lum_p99 | 0.6648 | 0.6062 | -8.8% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 20.668 | +49.4% | **no** |
| sat_mean | 0.7996 | 0.8451 | +5.7% | yes |
| hue_shadows | 198.1 | 203.8 | +5.7° | yes |
| hue_mids | 189.0 | 190.3 | +1.3° | yes |
| hue_highlights | 157.4 | 158.6 | +1.2° | yes |
| glow_r50 | 0.0369 | 0.0201 | -45.5% | **no** |
| glow_r25 | 0.0973 | 0.0956 | -1.7% | yes |
| glow_r10 | 0.1695 | 0.2483 | +46.5% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.534), np.float64(0.179)] | | |
| contrast_top | 0.4003 | 0.4676 | +16.8% | **no** |
| contrast_mid | 0.4147 | 0.3378 | -18.5% | **no** |
| contrast_bot | 0.2018 | 0.1695 | -16.0% | **no** |
| contrast_near | 0.4933 | 0.4358 | -11.7% | **no** |
| contrast_far | 0.0956 | 0.121 | +26.6% | **no** |
| grain | 0.00622 | 0.00734 | +18.0% | yes |
| detail_lapvar | 8.8262 | 3.3431 | -62.1% | **no** |
| vignette_ratio | 0.2277 | 0.2366 | +3.9% | yes |
| mean_rgb_hex | #0b2826 | #082626 | | |

**t = 16.5s** (01-V1-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0241 | -24.7% | yes |
| lum_p5 | 0.0404 | 0.034 | -15.8% | yes |
| lum_p50 | 0.0822 | 0.0895 | +8.9% | yes |
| lum_p95 | 0.4018 | 0.3701 | -7.9% | yes |
| lum_p99 | 0.6577 | 0.5787 | -12.0% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 20.458 | +43.8% | **no** |
| sat_mean | 0.8006 | 0.8468 | +5.8% | yes |
| hue_shadows | 197.9 | 203.6 | +5.7° | yes |
| hue_mids | 190.0 | 189.8 | -0.2° | yes |
| hue_highlights | 154.3 | 158.6 | +4.3° | yes |
| glow_r50 | 0.0285 | 0.0285 | +0.0% | yes |
| glow_r25 | 0.1174 | 0.1124 | -4.3% | yes |
| glow_r10 | 0.2131 | 0.2282 | +7.1% | yes |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.477), np.float64(0.191)] | | |
| contrast_top | 0.3794 | 0.4263 | +12.4% | **no** |
| contrast_mid | 0.4539 | 0.3541 | -22.0% | **no** |
| contrast_bot | 0.1878 | 0.1664 | -11.4% | **no** |
| contrast_near | 0.5121 | 0.4329 | -15.5% | **no** |
| contrast_far | 0.1001 | 0.1209 | +20.8% | **no** |
| grain | 0.00695 | 0.00833 | +19.9% | yes |
| detail_lapvar | 8.5139 | 3.461 | -59.3% | **no** |
| vignette_ratio | 0.1809 | 0.1998 | +10.4% | **no** |
| mean_rgb_hex | #0b2926 | #082726 | | |

Within target: 60/110
