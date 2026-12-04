### 02-V2-hud-globe vs reference A (5 frames; palette intentionally changed)

**t = 0.5s** (02-V2-hud-globe.mp4@0.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0176 | -46.0% | **no** |
| lum_p5 | 0.0382 | 0.0254 | -33.5% | **no** |
| lum_p50 | 0.0662 | 0.0554 | -16.3% | **no** |
| lum_p95 | 0.2913 | 0.4418 | +51.7% | **no** |
| lum_p99 | 0.6848 | 0.7072 | +3.3% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 43.206 | +107.0% | **no** |
| sat_mean | 0.8187 | 0.6031 | -26.3% | **no** |
| hue_shadows | 199.6 | 5.0 | +165.4° | **no** |
| hue_mids | 195.8 | 13.5 | +177.7° | **no** |
| hue_highlights | 160.1 | 35.1 | -125.0° | **no** |
| glow_r50 | 0.0168 | 0.0252 | +50.0% | yes |
| glow_r25 | 0.0503 | 0.1174 | +133.4% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.518), np.float64(0.275)] | | |
| contrast_top | 0.3804 | 0.5913 | +55.4% | **no** |
| contrast_mid | 0.326 | 0.468 | +43.6% | **no** |
| contrast_bot | 0.0914 | 0.1091 | +19.4% | **no** |
| contrast_near | 0.507 | 0.5949 | +17.3% | **no** |
| contrast_far | 0.0667 | 0.0763 | +14.4% | yes |
| grain | 0.00732 | 0.00845 | +15.4% | yes |
| detail_lapvar | 2.1244 | 2.1064 | -0.8% | yes |
| vignette_ratio | 0.3521 | 0.2492 | -29.2% | **no** |
| mean_rgb_hex | #081e20 | #27180e | | |

**t = 4.0s** (02-V2-hud-globe.mp4@4.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0196 | -38.8% | **no** |
| lum_p5 | 0.0399 | 0.0274 | -31.3% | **no** |
| lum_p50 | 0.0792 | 0.0775 | -2.1% | yes |
| lum_p95 | 0.373 | 0.389 | +4.3% | yes |
| lum_p99 | 0.6025 | 0.6338 | +5.2% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 31.122 | +105.1% | **no** |
| sat_mean | 0.8066 | 0.6241 | -22.6% | **no** |
| hue_shadows | 198.4 | 5.4 | +167.0° | **no** |
| hue_mids | 190.3 | 20.3 | -170.0° | **no** |
| hue_highlights | 156.8 | 35.6 | -121.2° | **no** |
| glow_r50 | 0.0302 | 0.0537 | +77.8% | **no** |
| glow_r25 | 0.0755 | 0.1158 | +53.4% | **no** |
| glow_r10 | 0.2332 | 0.2383 | +2.2% | yes |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.46), np.float64(0.248)] | | |
| contrast_top | 0.3801 | 0.4978 | +31.0% | **no** |
| contrast_mid | 0.3894 | 0.3519 | -9.6% | yes |
| contrast_bot | 0.1567 | 0.1586 | +1.2% | yes |
| contrast_near | 0.433 | 0.4559 | +5.3% | yes |
| contrast_far | 0.0892 | 0.106 | +18.8% | **no** |
| grain | 0.01242 | 0.0082 | -34.0% | **no** |
| detail_lapvar | 6.9694 | 3.5532 | -49.0% | **no** |
| vignette_ratio | 0.1991 | 0.1687 | -15.3% | **no** |
| mean_rgb_hex | #0a2625 | #2b1c0e | | |

**t = 8.0s** (02-V2-hud-globe.mp4@8.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0196 | -39.9% | **no** |
| lum_p5 | 0.0404 | 0.0275 | -31.9% | **no** |
| lum_p50 | 0.0887 | 0.0761 | -14.2% | **no** |
| lum_p95 | 0.3614 | 0.3083 | -14.7% | **no** |
| lum_p99 | 0.5948 | 0.537 | -9.7% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.746 | 31.119 | +126.4% | **no** |
| sat_mean | 0.7982 | 0.6242 | -21.8% | **no** |
| hue_shadows | 197.7 | 6.7 | +169.0° | **no** |
| hue_mids | 188.0 | 20.2 | -167.8° | **no** |
| hue_highlights | 159.8 | 34.7 | -125.1° | **no** |
| glow_r50 | 0.0319 | 0.0302 | -5.3% | yes |
| glow_r25 | 0.1007 | 0.0654 | -35.1% | **no** |
| glow_r10 | 0.1695 | 0.203 | +19.8% | **no** |
| glow_center | [np.float64(0.393), np.float64(0.253)] | [np.float64(0.473), np.float64(0.185)] | | |
| contrast_top | 0.4015 | 0.4011 | -0.1% | yes |
| contrast_mid | 0.3455 | 0.2719 | -21.3% | **no** |
| contrast_bot | 0.203 | 0.1462 | -28.0% | **no** |
| contrast_near | 0.3757 | 0.3584 | -4.6% | yes |
| contrast_far | 0.1107 | 0.1071 | -3.3% | yes |
| grain | 0.00723 | 0.00805 | +11.3% | yes |
| detail_lapvar | 9.109 | 3.2938 | -63.8% | **no** |
| vignette_ratio | 0.2475 | 0.2836 | +14.6% | **no** |
| mean_rgb_hex | #0b2826 | #27190d | | |

**t = 12.0s** (02-V2-hud-globe.mp4@12.0)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0196 | -38.8% | **no** |
| lum_p5 | 0.0404 | 0.0275 | -31.9% | **no** |
| lum_p50 | 0.0848 | 0.0759 | -10.5% | yes |
| lum_p95 | 0.3761 | 0.3313 | -11.9% | **no** |
| lum_p99 | 0.6648 | 0.5436 | -18.2% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 31.072 | +124.6% | **no** |
| sat_mean | 0.7996 | 0.6228 | -22.1% | **no** |
| hue_shadows | 198.1 | 6.8 | +168.7° | **no** |
| hue_mids | 189.0 | 20.4 | -168.6° | **no** |
| hue_highlights | 157.4 | 33.8 | -123.6° | **no** |
| glow_r50 | 0.0369 | 0.0201 | -45.5% | **no** |
| glow_r25 | 0.0973 | 0.0923 | -5.1% | yes |
| glow_r10 | 0.1695 | 0.2366 | +39.6% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.534), np.float64(0.179)] | | |
| contrast_top | 0.4003 | 0.4123 | +3.0% | yes |
| contrast_mid | 0.4147 | 0.3005 | -27.5% | **no** |
| contrast_bot | 0.2018 | 0.1498 | -25.8% | **no** |
| contrast_near | 0.4933 | 0.3901 | -20.9% | **no** |
| contrast_far | 0.0956 | 0.1066 | +11.5% | **no** |
| grain | 0.00622 | 0.00745 | +19.8% | yes |
| detail_lapvar | 8.8262 | 3.2025 | -63.7% | **no** |
| vignette_ratio | 0.2277 | 0.2523 | +10.8% | **no** |
| mean_rgb_hex | #0b2826 | #28190d | | |

**t = 16.5s** (02-V2-hud-globe.mp4@16.5)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0196 | -38.8% | **no** |
| lum_p5 | 0.0404 | 0.0277 | -31.4% | **no** |
| lum_p50 | 0.0822 | 0.0766 | -6.8% | yes |
| lum_p95 | 0.4018 | 0.3246 | -19.2% | **no** |
| lum_p99 | 0.6577 | 0.5188 | -21.1% | **no** |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 14.231 | 30.68 | +115.6% | **no** |
| sat_mean | 0.8006 | 0.6252 | -21.9% | **no** |
| hue_shadows | 197.9 | 7.0 | +169.1° | **no** |
| hue_mids | 190.0 | 20.3 | -169.7° | **no** |
| hue_highlights | 154.3 | 33.6 | -120.7° | **no** |
| glow_r50 | 0.0285 | 0.0268 | -6.0% | yes |
| glow_r25 | 0.1174 | 0.0923 | -21.4% | **no** |
| glow_r10 | 0.2131 | 0.2265 | +6.3% | yes |
| glow_center | [np.float64(0.408), np.float64(0.226)] | [np.float64(0.477), np.float64(0.191)] | | |
| contrast_top | 0.3794 | 0.3773 | -0.6% | yes |
| contrast_mid | 0.4539 | 0.3129 | -31.1% | **no** |
| contrast_bot | 0.1878 | 0.1468 | -21.8% | **no** |
| contrast_near | 0.5121 | 0.3867 | -24.5% | **no** |
| contrast_far | 0.1001 | 0.1058 | +5.7% | yes |
| grain | 0.00695 | 0.00868 | +24.9% | yes |
| detail_lapvar | 8.5139 | 3.2506 | -61.8% | **no** |
| vignette_ratio | 0.1809 | 0.2179 | +20.5% | **no** |
| mean_rgb_hex | #0b2926 | #29190d | | |

Within target: 33/110
