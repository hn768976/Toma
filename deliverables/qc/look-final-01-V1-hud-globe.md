### 01-V1-hud-globe vs reference A (5 frames)

**t = 0.5s** (01-V1-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0306 | -6.1% | yes |
| lum_p5 | 0.0382 | 0.0384 | +0.5% | yes |
| lum_p50 | 0.0662 | 0.0772 | +16.6% | **no** |
| lum_p95 | 0.2913 | 0.5039 | +73.0% | **no** |
| lum_p99 | 0.6848 | 0.7564 | +10.5% | **no** |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 18.49 | -11.4% | **no** |
| sat_mean | 0.8187 | 0.847 | +3.5% | yes |
| hue_shadows | 199.6 | 206.5 | +6.9° | yes |
| hue_mids | 195.8 | 202.4 | +6.6° | yes |
| hue_highlights | 160.1 | 163.8 | +3.7° | yes |
| glow_r50 | 0.0168 | 0.0252 | +50.0% | yes |
| glow_r25 | 0.0503 | 0.1208 | +140.2% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.6513 | +71.2% | **no** |
| contrast_mid | 0.326 | 0.5306 | +62.8% | **no** |
| contrast_bot | 0.0914 | 0.1218 | +33.3% | **no** |
| contrast_near | 0.507 | 0.6469 | +27.6% | **no** |
| contrast_far | 0.0667 | 0.0879 | +31.8% | **no** |
| grain | 0.00732 | 0.00892 | +21.9% | yes |
| detail_lapvar | 2.1244 | 1.923 | -9.5% | yes |
| vignette_ratio | 0.3521 | 0.285 | -19.1% | **no** |
| mean_rgb_hex | #081e20 | #0a262c | | |

**t = 4.0s** (01-V1-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0312 | -2.5% | yes |
| lum_p5 | 0.0399 | 0.0404 | +1.3% | yes |
| lum_p50 | 0.0792 | 0.0999 | +26.1% | **no** |
| lum_p95 | 0.373 | 0.4402 | +18.0% | **no** |
| lum_p99 | 0.6025 | 0.7015 | +16.4% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 13.173 | -13.2% | **no** |
| sat_mean | 0.8066 | 0.8584 | +6.4% | yes |
| hue_shadows | 198.4 | 205.4 | +7.0° | yes |
| hue_mids | 190.3 | 192.3 | +2.0° | yes |
| hue_highlights | 156.8 | 160.1 | +3.3° | yes |
| glow_r50 | 0.0302 | 0.057 | +88.7% | **no** |
| glow_r25 | 0.0755 | 0.1258 | +66.6% | **no** |
| glow_r10 | 0.2332 | 0.2383 | +2.2% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.458), np.float64(0.251)] | | |
| contrast_top | 0.3801 | 0.5528 | +45.4% | **no** |
| contrast_mid | 0.3894 | 0.3866 | -0.7% | yes |
| contrast_bot | 0.1567 | 0.1765 | +12.6% | **no** |
| contrast_near | 0.433 | 0.5032 | +16.2% | **no** |
| contrast_far | 0.0892 | 0.1229 | +37.8% | **no** |
| grain | 0.01242 | 0.0082 | -34.0% | **no** |
| detail_lapvar | 6.9694 | 3.4667 | -50.3% | **no** |
| vignette_ratio | 0.1991 | 0.1911 | -4.0% | yes |
| mean_rgb_hex | #0a2625 | #092c2c | | |

**t = 8.0s** (01-V1-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0314 | -3.7% | yes |
| lum_p5 | 0.0404 | 0.0404 | +0.0% | yes |
| lum_p50 | 0.0887 | 0.0982 | +10.7% | yes |
| lum_p95 | 0.3614 | 0.3619 | +0.1% | yes |
| lum_p99 | 0.5948 | 0.6075 | +2.1% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 12.858 | -6.5% | yes |
| sat_mean | 0.7982 | 0.8624 | +8.0% | yes |
| hue_shadows | 197.7 | 205.1 | +7.4° | yes |
| hue_mids | 188.0 | 192.7 | +4.7° | yes |
| hue_highlights | 159.8 | 163.3 | +3.5° | yes |
| glow_r50 | 0.0319 | 0.0336 | +5.3% | yes |
| glow_r25 | 0.1007 | 0.0688 | -31.7% | **no** |
| glow_r10 | 0.1695 | 0.2047 | +20.8% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.471), np.float64(0.188)] | | |
| contrast_top | 0.4015 | 0.4628 | +15.3% | **no** |
| contrast_mid | 0.3455 | 0.3071 | -11.1% | **no** |
| contrast_bot | 0.203 | 0.1662 | -18.1% | **no** |
| contrast_near | 0.3757 | 0.4028 | +7.2% | yes |
| contrast_far | 0.1107 | 0.1265 | +14.3% | **no** |
| grain | 0.00723 | 0.00862 | +19.2% | yes |
| detail_lapvar | 9.109 | 3.2502 | -64.3% | **no** |
| vignette_ratio | 0.2475 | 0.3206 | +29.5% | **no** |
| mean_rgb_hex | #0b2826 | #08282a | | |

**t = 12.0s** (01-V1-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0314 | -1.9% | yes |
| lum_p5 | 0.0404 | 0.0404 | +0.0% | yes |
| lum_p50 | 0.0848 | 0.0982 | +15.8% | **no** |
| lum_p95 | 0.3761 | 0.3907 | +3.9% | yes |
| lum_p99 | 0.6648 | 0.6158 | -7.4% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 12.982 | -6.1% | yes |
| sat_mean | 0.7996 | 0.8593 | +7.5% | yes |
| hue_shadows | 198.1 | 205.3 | +7.2° | yes |
| hue_mids | 189.0 | 192.8 | +3.8° | yes |
| hue_highlights | 157.4 | 159.1 | +1.7° | yes |
| glow_r50 | 0.0369 | 0.0201 | -45.5% | **no** |
| glow_r25 | 0.0973 | 0.0956 | -1.7% | yes |
| glow_r10 | 0.1695 | 0.2483 | +46.5% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.534), np.float64(0.179)] | | |
| contrast_top | 0.4003 | 0.4749 | +18.6% | **no** |
| contrast_mid | 0.4147 | 0.3428 | -17.3% | **no** |
| contrast_bot | 0.2018 | 0.17 | -15.8% | **no** |
| contrast_near | 0.4933 | 0.4397 | -10.9% | **no** |
| contrast_far | 0.0956 | 0.1269 | +32.7% | **no** |
| grain | 0.00622 | 0.00766 | +23.2% | yes |
| detail_lapvar | 8.8262 | 3.2614 | -63.0% | **no** |
| vignette_ratio | 0.2277 | 0.2824 | +24.0% | **no** |
| mean_rgb_hex | #0b2826 | #08292a | | |

**t = 16.5s** (01-V1-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0314 | -1.9% | yes |
| lum_p5 | 0.0404 | 0.041 | +1.5% | yes |
| lum_p50 | 0.0822 | 0.0995 | +21.0% | **no** |
| lum_p95 | 0.4018 | 0.3841 | -4.4% | yes |
| lum_p99 | 0.6577 | 0.5879 | -10.6% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 12.653 | -11.1% | **no** |
| sat_mean | 0.8006 | 0.8621 | +7.7% | yes |
| hue_shadows | 197.9 | 204.9 | +7.0° | yes |
| hue_mids | 190.0 | 192.2 | +2.2° | yes |
| hue_highlights | 154.3 | 159.4 | +5.1° | yes |
| glow_r50 | 0.0285 | 0.0285 | +0.0% | yes |
| glow_r25 | 0.1174 | 0.1107 | -5.7% | yes |
| glow_r10 | 0.2131 | 0.2282 | +7.1% | yes |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.477), np.float64(0.191)] | | |
| contrast_top | 0.3794 | 0.4355 | +14.8% | **no** |
| contrast_mid | 0.4539 | 0.362 | -20.2% | **no** |
| contrast_bot | 0.1878 | 0.1661 | -11.6% | **no** |
| contrast_near | 0.5121 | 0.4359 | -14.9% | **no** |
| contrast_far | 0.1001 | 0.1257 | +25.6% | **no** |
| grain | 0.00695 | 0.00823 | +18.4% | yes |
| detail_lapvar | 8.5139 | 3.2639 | -61.7% | **no** |
| vignette_ratio | 0.1809 | 0.2399 | +32.6% | **no** |
| mean_rgb_hex | #0b2926 | #082a2a | | |

Within target: 58/110
