# hud-globe MP4s (split for GitHub)

`01-V1-hud-globe.mp4` (113 MB) and `02-V2-hud-globe.mp4` (110 MB) are larger than GitHub's 100 MB file limit, and Git LFS was not reachable from the build machine. So each file is stored here in two byte-exact parts. Join them:

```console
cat 01-V1-hud-globe.mp4.part0 01-V1-hud-globe.mp4.part1 > 01-V1-hud-globe.mp4
cat 02-V2-hud-globe.mp4.part0 02-V2-hud-globe.mp4.part1 > 02-V2-hud-globe.mp4
```

On Windows: `copy /b 01-V1-hud-globe.mp4.part0 + 01-V1-hud-globe.mp4.part1 01-V1-hud-globe.mp4`

SHA-256 of the joined files:

```
729428294cbcbc36b13a177ffd95677ffee21eec0083b748f4307b77014995fb  01-V1-hud-globe.mp4
8cf105c63fa94f0554efcbc69dbea7ba1f994bfa062aeb10f37258d4379c6c46  02-V2-hud-globe.mp4
```
