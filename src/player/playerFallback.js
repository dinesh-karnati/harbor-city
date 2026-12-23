// Original low-poly character, based on the Higgsfield concept sheet.
// The existing root and arm/leg animation remain unchanged.
import * as THREE from 'three';
import { geo, mat } from '../core/materials.js';

function detail(geometry, material, sx, sy, sz, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}
const box = (m, sx, sy, sz, x, y, z) => detail(geo.box, m, sx, sy, sz, x, y, z);
const round = (m, sx, sy, sz, x, y, z) => detail(geo.sphere, m, sx, sy, sz, x, y, z);
const capsule = (m, sx, sy, sz, x, y, z) => detail(geo.capsule, m, sx, sy / 1.5, sz, x, y, z);

function leg(x) {
  const pivot = new THREE.Group();
  pivot.position.set(x, 0.88, 0);
  pivot.add(
    capsule(mat.jeans, 0.21, 0.51, 0.24, 0, -0.23, 0),
    capsule(mat.jeans, 0.17, 0.38, 0.19, 0, -0.62, 0),
    box(mat.jeans, 0.05, 0.22, 0.17, Math.sign(x) * 0.11, -0.28, 0),
    round(mat.shoes, 0.22, 0.15, 0.39, 0, -0.80, 0.065),
    box(mat.white, 0.20, 0.04, 0.31, 0, -0.865, 0.065),
  );
  return pivot;
}
function arm(x) {
  const pivot = new THREE.Group();
  pivot.position.set(x, 1.48, 0);
  pivot.rotation.z = -Math.sign(x) * 0.08;
  pivot.add(
    capsule(mat.jacket, 0.19, 0.37, 0.21, 0, -0.17, 0),
    capsule(mat.jacket, 0.15, 0.33, 0.17, 0, -0.43, 0),
    box(mat.jeans, 0.15, 0.08, 0.16, 0, -0.57, 0),
    round(mat.skin, 0.13, 0.18, 0.12, 0, -0.67, 0.015),
  );
  return pivot;
}

export function createPlayerFallback(scene) {
  const root = new THREE.Group();
  const legs = [leg(-0.135), leg(0.135)];
  const arms = [arm(-0.30), arm(0.30)];
  const strap = box(mat.wood, 0.065, 0.54, 0.035, 0, 1.18, -0.17);
  strap.rotation.z = -0.60;
  const frontZip = box(mat.jacketTrim, 0.035, 0.47, 0.025, 0, 1.20, 0.167);
  root.add(
    ...legs, ...arms,
    round(mat.jacket, 0.57, 0.68, 0.36, 0, 1.19, 0),
    box(mat.jacket, 0.45, 0.16, 0.30, 0, 0.94, 0),
    round(mat.jacketTrim, 0.26, 0.14, 0.24, 0, 1.53, 0),
    round(mat.skin, 0.16, 0.19, 0.16, 0, 1.59, 0),
    round(mat.skin, 0.29, 0.34, 0.29, 0, 1.74, 0),
    round(mat.hair, 0.31, 0.20, 0.32, 0, 1.86, -0.015),
    round(mat.skin, 0.06, 0.10, 0.06, 0.145, 1.74, 0),
    round(mat.skin, 0.06, 0.10, 0.06, -0.145, 1.74, 0),
    round(mat.hair, 0.036, 0.028, 0.027, 0.058, 1.76, 0.139),
    round(mat.hair, 0.036, 0.028, 0.027, -0.058, 1.76, 0.139),
    frontZip, strap,
    box(mat.wood, 0.25, 0.20, 0.11, -0.14, 1.02, -0.21),
    box(mat.carDark, 0.04, 0.12, 0.025, -0.14, 1.02, -0.27),
  );
  scene.add(root);

  let phase = 0;
  return {
    root,
    animate(walker, dt) {
      root.position.set(walker.x, walker.y, walker.z);
      root.rotation.y = walker.yaw;
      phase += walker.speed * dt * 1.6;
      let swing = Math.sin(phase) * Math.min(1, walker.speed / 6) * 0.9;
      if (!walker.grounded) swing = 0.6;
      legs[0].rotation.x = swing;
      legs[1].rotation.x = -swing;
      arms[0].rotation.x = -swing;
      arms[1].rotation.x = swing;
    },
  };
}
