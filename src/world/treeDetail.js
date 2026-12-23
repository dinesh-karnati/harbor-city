import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';

const NEAR_RADIUS = 52;
const MAX_NEAR = 64;
// Detailed tree mesh around the player, cheap crowns in the distance.
// Keep collision and layout unchanged and preserve a hard upper GPU budget.
export function createTreeDetail(scene, trees, trunkBatch, crownBatch) {
  const parts = [];
  const farTrunks = trees.map((_, i) => {
    const m = new THREE.Matrix4();
    trunkBatch.getMatrixAt(i, m);
    return m;
  });
  const farCrowns = Array.from({ length: crownBatch.count }, (_, i) => {
    const m = new THREE.Matrix4();
    crownBatch.getMatrixAt(i, m);
    return m;
  });
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  const dummy = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  let lastX = Infinity, lastZ = Infinity, near = [];
  loadStreetAsset('plane-tree').then(({scene: model}) => {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const normalized = new THREE.Matrix4().makeScale(5.0 / (bounds.max.y - bounds.min.y),
      5.0 / (bounds.max.y - bounds.min.y), 5.0 / (bounds.max.y - bounds.min.y))
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
    model.traverse(object => {
      if (!object.isMesh) return;
      const mesh = new THREE.InstancedMesh(object.geometry, object.material, MAX_NEAR);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(mesh);
      parts.push({mesh, local: normalized.clone().multiply(object.matrixWorld)});
    });
    const x = lastX, z = lastZ;
    lastX = Infinity;
    if (Number.isFinite(x)) update({x,z});
  }).catch(error => console.warn('Tree detail unavailable; preserving the distant geometry.', error));
  function update(target) {
    if (Math.hypot(target.x - lastX, target.z - lastZ) < 6) return;
    lastX = target.x; lastZ = target.z;
    if (!parts.length) return;
    for (const i of near) {
      trunkBatch.setMatrixAt(i, farTrunks[i]);
      for (let j = 0; j < 3; j++) crownBatch.setMatrixAt(i * 3 + j, farCrowns[i * 3 + j]);
    }
    near = trees.map((t, i) => ({i, distance: Math.hypot(t.x - target.x, t.z - target.z)}))
      .filter(t => t.distance < NEAR_RADIUS)
      .sort((a,b) => a.distance-b.distance).slice(0, MAX_NEAR).map(t=>t.i);
    for (let n = 0; n < near.length; n++) {
      const i = near[n], t = trees[i];
      trunkBatch.setMatrixAt(i, hidden);
      for (let j = 0; j < 3; j++) crownBatch.setMatrixAt(i * 3 + j, hidden);
      dummy.position.set(t.x, 0.15, t.z);
      dummy.rotation.set(0, i * 2.39996, 0);
      dummy.scale.set(t.s * 0.9, t.s * (0.93 + (i % 5) * 0.075), t.s * 0.9);
      dummy.updateMatrix();
      for (const {mesh, local} of parts) mesh.setMatrixAt(n, matrix.multiplyMatrices(dummy.matrix, local));
    }
    for (const {mesh} of parts) { mesh.count = near.length; mesh.instanceMatrix.needsUpdate = true; }
    trunkBatch.instanceMatrix.needsUpdate = true;
    crownBatch.instanceMatrix.needsUpdate = true;
  }
  return { update };
}
