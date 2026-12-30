# Roadmap fidelity — validation record

**Baseline:** `5717288d0b490bacd1badf1c2921e42516d86224`, cinematic sunset.
**Scope:** graphics and render budgets only; no simulation changes, no new
third-party assets and no change to main's Pages workflow.

## Baseline and gates

- Baseline Node tests: 86/86 passed; Vite production build passed.
- Baseline browser: existing cinematic preview loaded rigged Kai, the precision
  coupe and traffic. Flight toggle responded. Initial sampled FPS in the cloud
  browser was ~0.5–0.7 with 446 draw calls and approximately 628k triangles
  at balanced/fast quality. This session is not an agreed reference desktop
  benchmark and does not satisfy the >50 FPS gate.
- Fidelity candidate: 90 tests (including geometry placement, material profiles
  and timing sampler checks); Vite build passed. Live render and CI results
  must be checked separately; build success alone cannot verify GLSL or FPS.
- Existing Vite bundle size and ineffective dynamic-import warnings remain.

## Repeatable review

Use the same browser resolution and graphics tier, warm up assets, and capture
street spawn, night market, driving and skyline flight for 60 seconds each.
Record FPS, 1% low, p95 frame time, draw calls and triangles. Exclude hidden
or paused intervals. Preserve main at the root and promote only the cinematic
preview path after a successful build. A new original character rig, high-fidelity
vehicle replacement and complete 60-second target-device benchmark remain
follow-up roadmap work rather than claimed complete features.

## Published preview smoke test

Tested December 29, 2026, via the cloud Chrome browser at the same default
street spawn, with the Auto quality policy. The deployed rendering bundle was
`index-D2npFfPb.js`. Kai and the precision car loaded; E entered the vehicle
and displayed the vehicle controls. Stable root loaded its original menu.
The cinematic Pages deployment run 52645530495 succeeded; the isolated and
cinematic CI runs 52645393461 and 52645482794 both succeeded.

| Observation | Baseline | Fidelity preview |
| --- | ---: | ---: |
| Default-spawn balanced draw calls | 446 | 454 |
| Default-spawn balanced triangles (snapshot) | 628,135 | 533,074 |
| Initial FPS (approximate cloud samples) | 0.5–0.7 | 0.8 |

This is a same-spawn snapshot, not a statistically controlled benchmark:
traffic and simulation can differ. The candidate snapshot submitted about 15%
fewer triangles despite added surface detail; draw calls rose slightly. Auto
progressed to the performance tier, with ~1.2 FPS sampled during vehicle entry.
Neither build met the >50 FPS acceptance gate in this cloud session. The
observed console contained browser-extension metadata errors, not game or
shader errors in the captured logs. No target-device 60-second scenario run
or new original character rig is claimed. Do not mark the FPS gate complete.
