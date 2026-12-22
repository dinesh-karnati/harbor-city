# Notes for AI coding agents

- Run `npm test` and `npm run build` before calling a change done, then play it in a browser.
- Put logic that can be tested without rendering in its own module (see `movement.js`, `carPhysics.js`, `traffic.js`).
- Geometries and materials are shared: add them in `src/core/materials.js`, not per object.
- Use `InstancedMesh` for anything repeated many times. Keep the frame rate at 60.
- No placeholders, TODOs or buttons that do nothing.
- Original content only: no names, characters or assets from other games or films.
