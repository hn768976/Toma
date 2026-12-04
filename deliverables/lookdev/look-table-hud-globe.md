### hud-globe look-dev (final, LookDev-hud-globe vs reference A)

**t = 0.5s** (element-0.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.0326 | 0.0331 | +1.5% | yes |
| lum_p5 | 0.0382 | 0.0399 | +4.5% | yes |
| lum_p50 | 0.0662 | 0.0724 | +9.4% | yes |
| lum_p95 | 0.2913 | 0.3559 | +22.2% | **no** |
| lum_p99 | 0.6848 | 0.6605 | -3.5% | yes |
| pct_above_90 | 0.002 | 0.0 | -100.0% | yes |
| pct_below_5 | 20.876 | 19.155 | -8.2% | yes |
| sat_mean | 0.8187 | 0.8067 | -1.5% | yes |
| hue_shadows | 199.6 | 199.2 | -0.4° | yes |
| hue_mids | 195.8 | 195.4 | -0.4° | yes |
| hue_highlights | 160.1 | 162.8 | +2.7° | yes |
| glow_r50 | 0.0168 | 0.0252 | +50.0% | yes |
| glow_r25 | 0.0503 | 0.0654 | +30.0% | **no** |
| glow_r10 | 0.1913 | 0.25 | +30.7% | **no** |
| glow_center | [np.float64(0.502), np.float64(0.238)] | [np.float64(0.534), np.float64(0.203)] | | |
| contrast_top | 0.3804 | 0.5047 | +32.7% | **no** |
| contrast_mid | 0.326 | 0.3564 | +9.3% | yes |
| contrast_bot | 0.0914 | 0.1136 | +24.3% | **no** |
| contrast_near | 0.507 | 0.4946 | -2.4% | yes |
| contrast_far | 0.0667 | 0.0718 | +7.6% | yes |
| grain | 0.00732 | 0.00666 | -9.0% | yes |
| detail_lapvar | 2.1244 | 1.7715 | -16.6% | **no** |
| vignette_ratio | 0.3521 | 0.3029 | -14.0% | **no** |
| mean_rgb_hex | #081e20 | #082123 | | |

**t = 4.0s** (element-1.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0328 | +2.5% | yes |
| lum_p5 | 0.0399 | 0.0401 | +0.5% | yes |
| lum_p50 | 0.0792 | 0.0811 | +2.4% | yes |
| lum_p95 | 0.373 | 0.3699 | -0.8% | yes |
| lum_p99 | 0.6025 | 0.6206 | +3.0% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 15.172 | 16.881 | +11.3% | **no** |
| sat_mean | 0.8066 | 0.8064 | -0.0% | yes |
| hue_shadows | 198.4 | 198.5 | +0.1° | yes |
| hue_mids | 190.3 | 191.3 | +1.0° | yes |
| hue_highlights | 156.8 | 161.1 | +4.3° | yes |
| glow_r50 | 0.0302 | 0.0386 | +27.8% | yes |
| glow_r25 | 0.0755 | 0.1309 | +73.4% | **no** |
| glow_r10 | 0.2332 | 0.1997 | -14.4% | **no** |
| glow_center | [np.float64(0.465), np.float64(0.211)] | [np.float64(0.461), np.float64(0.197)] | | |
| contrast_top | 0.3801 | 0.4438 | +16.8% | **no** |
| contrast_mid | 0.3894 | 0.3509 | -9.9% | yes |
| contrast_bot | 0.1567 | 0.144 | -8.1% | yes |
| contrast_near | 0.433 | 0.4182 | -3.4% | yes |
| contrast_far | 0.0892 | 0.0898 | +0.7% | yes |
| grain | 0.01242 | 0.00679 | -45.3% | **no** |
| detail_lapvar | 6.9694 | 5.0935 | -26.9% | **no** |
| vignette_ratio | 0.1991 | 0.2671 | +34.2% | **no** |
| mean_rgb_hex | #0a2625 | #092525 | | |

**t = 12.0s** (element-2.png)

| measure | reference | this build | diff | ok |
|---|---|---|---|---|
| lum_p1 | 0.032 | 0.0328 | +2.5% | yes |
| lum_p5 | 0.0404 | 0.0401 | -0.7% | yes |
| lum_p50 | 0.0848 | 0.08 | -5.7% | yes |
| lum_p95 | 0.3761 | 0.391 | +4.0% | yes |
| lum_p99 | 0.6648 | 0.6774 | +1.9% | yes |
| pct_above_90 | 0.0 | 0.0 | +0.0% | yes |
| pct_below_5 | 13.832 | 17.047 | +23.2% | **no** |
| sat_mean | 0.7996 | 0.7993 | -0.0% | yes |
| hue_shadows | 198.1 | 198.7 | +0.6° | yes |
| hue_mids | 189.0 | 192.4 | +3.4° | yes |
| hue_highlights | 157.4 | 160.6 | +3.2° | yes |
| glow_r50 | 0.0369 | 0.0436 | +18.2% | yes |
| glow_r25 | 0.0973 | 0.0856 | -12.0% | **no** |
| glow_r10 | 0.1695 | 0.193 | +13.9% | **no** |
| glow_center | [np.float64(0.384), np.float64(0.256)] | [np.float64(0.458), np.float64(0.191)] | | |
| contrast_top | 0.4003 | 0.5261 | +31.4% | **no** |
| contrast_mid | 0.4147 | 0.3732 | -10.0% | **no** |
| contrast_bot | 0.2018 | 0.1529 | -24.2% | **no** |
| contrast_near | 0.4933 | 0.5007 | +1.5% | yes |
| contrast_far | 0.0956 | 0.0909 | -4.9% | yes |
| grain | 0.00622 | 0.00661 | +6.3% | yes |
| detail_lapvar | 8.8262 | 5.3053 | -39.9% | **no** |
| vignette_ratio | 0.2277 | 0.3584 | +57.4% | **no** |
| mean_rgb_hex | #0b2826 | #0a2425 | | |

Within target: 44/66
