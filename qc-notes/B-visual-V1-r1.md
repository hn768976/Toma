# 03-V1-stock-candles visual check, round 1 (fresh sub-agent)
1. Candles missing at 9.0 s: reference has a solid run at the left end of the cluster; ours has gaps (removed out of order); red candle cut at right edge missing at 5.0/9.0 s.
2. Red candle wicks missing: reference has long thin dim dark-red wicks (~rgb 100,0,0), ours only stubs.
3. Number grid too legible: reference digits heavily defocused smudges; ours readable and crisper; ours slightly dimmer (peak ~83 vs ~93) with a mauve tint.
4. Lower white line shape at 5.0 s: reference dips to ~(1245,708) before the peak; ours runs flat.
5. Line drawing slightly late at 1.0 s (red line ~1 segment behind, white tips ~20-25 px behind).
6. Some candle bodies offset vertically by 20-40 px.
7. Cell blacks ~6 vs ~3 (ours lifted slightly).
8. Grid rules: reference wider/softer plateau (~12 px), ours narrower with purple tint.
9. White lines slightly dimmer / harder-edged; red line a little thinner.
10. Reference has video compression softness; ours pixel-crisp.
Matches: layout, grid, line paths at 1.0 s, candle count at 5.0 s, empty left half and no lines at 9.0 s, overall black level.
