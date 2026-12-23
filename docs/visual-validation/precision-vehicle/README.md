# Harbor GT precision vehicle validation

- [Before](before.jpg) and [after](after.jpg): actual Pages game at the unchanged initial spawn camera, 1363 × 936 viewport, forced cinematic quality.
- [Driving](driving.jpg): final upgraded car in chase camera after acceleration and braking.
- [Playable preview](https://dinesh-karnati.github.io/harbor-city/preview/cinematic-sunset/?quality=cinematic)
- Tested runtime commit: `77b20d7779178a63e668d3392f398d9357c8af49`.
- [Branch CI #1](https://github.com/dinesh-karnati/harbor-city/actions/runs/51211776784), [branch CI #2](https://github.com/dinesh-karnati/harbor-city/actions/runs/51211772927): both completed successfully (33 tests and production build).
- [Pages deployment](https://github.com/dinesh-karnati/harbor-city/actions/runs/51211841368): successful. Browser script verified `index-ctSb3ltN.js` and `data-hero-model=precision`.

## Browser smoke check

Entered the hero car (E), accelerated (W) to 5 km/h, and braked to 0 km/h (Space). No game-related console errors or warnings were captured; the browser extension emitted unrelated metadata errors. Corrected visible glass/roof shading artifacts during the iteration; final screenshot shows strong sunset specular glare. To avoid self-shadow acne on the hero body it no longer receives the coarse world shadow map; it still casts shadows and wheel meshes still receive shadows.

## Performance

The foreground cloud browser reported `ANGLE (NVIDIA Corporation, NVIDIA L40S-2Q/PCI/SSE2, OpenGL 4.5.0)`. Baseline cinematic sample at spawn 1.6 FPS, final cinematic sample 1.9 FPS (HUD rounds to 2). Forced performance sample 1.6 FPS. These are measured samples, not a controlled physical-GPU benchmark; the 50 FPS target was not achieved or verified. Final cinematic sample reported 167 draws and 307,412 triangles (full frame including composer; shadow-refresh frames cost more).

The hero body mesh is based on the separately attributed Khronos Car Concept geometry, not a new Higgsfield generation. See [asset sourcing](../../../public/assets/harbor/SOURCES.md). All screenshots are browser captures, not concept art.
