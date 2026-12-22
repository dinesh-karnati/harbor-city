// The third-person character: a jointed figure built from the shared box geometry.
import * as THREE from 'three';
import { geo, mat } from '../core/materials.js';

function box(material, sx, sy, sz, y, x = 0, z = 0) {
  const m = new THREE.Mesh(geo.box, material);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function limb(material, x, y, sx, length) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.add(box(material, sx, length, sx * 1.1, -length / 2));
  return pivot;
}

export function createPlayerModel(scene) {
  const root = new THREE.Group();
  const legs = [limb(mat.jeans, -0.14, 0.85, 0.2, 0.85), limb(mat.jeans, 0.14, 0.85, 0.2, 0.85)];
  const arms = [limb(mat.jacket, -0.38, 1.48, 0.15, 0.65), limb(mat.jacket, 0.38, 1.48, 0.15, 0.65)];
  root.add(
    ...legs, ...arms,
    box(mat.jacket, 0.56, 0.68, 0.32, 1.19),
    box(mat.skin, 0.32, 0.32, 0.3, 1.71),
    box(mat.hair, 0.35, 0.12, 0.34, 1.9),
    box(mat.hair, 0.2, 0.06, 0.04, 1.72, 0, 0.16),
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
