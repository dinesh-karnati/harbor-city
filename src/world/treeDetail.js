import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';
import { selectRenderEntries, TREE_BUDGET, FAST_TREE_BUDGET } from '../core/renderBudget.js';

// Detailed trees within a bounded radius, compact cheap crowns further away.
// Keep every collider/layout entry; only draw instance matrices near focus.
export function createTreeDetail(scene, trees, trunkBatch, crownBatch) {
  const parts = [];
  const farTrunks = trees.map((_, i) => {
    const m = new THREE.Matrix4();
    trunkBatch.getMatrixAt(i, m);
    return m;
  });
  const farCrowns = Array.from({ length: crownBatch.count }, (_, i) => {
    const matrix = new THREE.Matrix4(), color = new THREE.Color();
    crownBatch.getMatrixAt(i, matrix);
    if (crownBatch.instanceColor) crownBatch.getColorAt(i, color);
    return {matrix,color};
  });
  trunkBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  crownBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  trunkBatch.frustumCulled = crownBatch.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const matrix = new THREE.Matrix4();
  let lastX = Infinity, lastZ = Infinity, activeBudget=TREE_BUDGET, lastBudget=null;
  loadStreetAsset('plane-tree').then(({scene: model}) => {
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const normalized = new THREE.Matrix4().makeScale(5.0 / (bounds.max.y - bounds.min.y),
      5.0 / (bounds.max.y - bounds.min.y), 5.0 / (bounds.max.y - bounds.min.y))
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
    model.traverse(object => {
      if (!object.isMesh) return;
      const mesh = new THREE.InstancedMesh(object.geometry, object.material, TREE_BUDGET.nearLimit);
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
  function update(target,budget=activeBudget) {
    activeBudget=budget;
    const use=target.y>25?FAST_TREE_BUDGET:budget;
    // Repack only when travelling a few meters, not on every frame.
    if (lastBudget===use&&Math.hypot(target.x - lastX, target.z - lastZ) < 6) return;
    lastBudget=use;
    lastX = target.x; lastZ = target.z;
    const {near,far} = selectRenderEntries(trees,target,use);
    const fallback = parts.length ? far : [...near,...far];
    trunkBatch.count = crownBatch.count = 0;
    for (const i of fallback) {
      trunkBatch.setMatrixAt(trunkBatch.count++,farTrunks[i]);
      for (let j=0;j<3;j++) {
        const {matrix,color} = farCrowns[i*3+j], slot=crownBatch.count++;
        crownBatch.setMatrixAt(slot,matrix);
        if (crownBatch.instanceColor) crownBatch.setColorAt(slot,color);
      }
    }
    for (let n = 0; n < near.length; n++) {
      const i = near[n], t = trees[i];
      dummy.position.set(t.x, 0.15, t.z);
      dummy.rotation.set(0, i * 2.39996, 0);
      dummy.scale.set(t.s * 0.9, t.s * (0.93 + (i % 5) * 0.075), t.s * 0.9);
      dummy.updateMatrix();
      for (const {mesh, local} of parts) mesh.setMatrixAt(n, matrix.multiplyMatrices(dummy.matrix, local));
    }
    for (const {mesh} of parts) { mesh.count = near.length; mesh.instanceMatrix.needsUpdate = true; }
    trunkBatch.instanceMatrix.needsUpdate = true;
    crownBatch.instanceMatrix.needsUpdate = true;
    if(crownBatch.instanceColor) crownBatch.instanceColor.needsUpdate=true;
  }
  return { update };
}
