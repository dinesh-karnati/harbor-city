# Cinematic preview validation

- Before: `before.jpg` — deployed main game.
- After: `after.jpg` — deployed cinematic preview; both captures use the unchanged initial player position/camera and 1363 × 936 browser viewport.
- Preview URL: https://dinesh-karnati.github.io/harbor-city/preview/cinematic-sunset/?quality=cinematic
- Validated code: `cbc4cd6560ce9ef5a0a0dca49fb752d260b49af2`.
- [Preview CI](https://github.com/dinesh-karnati/harbor-city/actions/runs/51204255967): tests and build passed.
- [Pages deployment](https://github.com/dinesh-karnati/harbor-city/actions/runs/51204395941): successful.

## Performance and console

The cloud browser reported `ANGLE (AMD, AMD Radeon RX 9070 XT (radeonsi gfx1201 LLVM 19.1.7), OpenGL 4.6 (Core Profile) Mesa 25.2.1)` through WebGL. In the foreground, after the loading/warmup exclusion, forced cinematic mode recorded 0.7–2.2 FPS (2.1 FPS at the after screenshot). This is an actual measurement in the cloud browser, not a controlled benchmark on a separately verified physical GPU; the hardware renderer identification alone does not establish that a physical card was dedicated to this session. The >50 FPS goal is not verified or achieved by this measurement.

No application JavaScript, asset loading or shader errors were present in the captured browser console. There were unrelated Chrome-extension metadata errors. This is a spawn-view smoke check, not a complete gameplay playthrough.

The car's tail and front direction, paint visibility, street prop placement and facade alignment are observable at spawn. Sky seam blending and the single sun disc are implemented in shader code; no full 360-degree visual inspection is claimed.
