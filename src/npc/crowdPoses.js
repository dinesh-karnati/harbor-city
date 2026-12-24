// Bake three different rigged humans into inexpensive shared pose batches.
// Animation is sampled once, never evaluated 90 times per frame.
import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';
import { CURB_HEIGHT } from '../config.js';
export const CROWD_TYPES = ['hiker', 'dog-walker', 'road-worker'];
import { WALK_POSES, poseIndex } from './poseIndex.js';
function bakePose(scene, skinned) {
  scene.updateMatrixWorld(true);
  skinned.skeleton.update();
  const original = skinned.geometry;
  const v = new THREE.Vector3();
  const vertices = new Float32Array(original.attributes.position.count * 3);
  for (let i = 0; i < original.attributes.position.count; i++) {
    skinned.getVertexPosition(i, v).applyMatrix4(skinned.matrixWorld);
    v.toArray(vertices, i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geo.setAttribute('uv', original.attributes.uv.clone());
  if (original.index) geo.setIndex(original.index.clone());
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  return geo;
}
export async function createCrowdPoses(scene, people) {
  const dummy = new THREE.Object3D();
  const batches = await Promise.all(CROWD_TYPES.map(async (name, type) => {
    const {scene: human, animations} = await loadStreetAsset(name);
    let skinned;
    human.traverse(o => { if (o.isSkinnedMesh) skinned = o; });
    if (!skinned) throw new Error('Missing crowd rig: ' + name);
    const mixer = new THREE.AnimationMixer(human);
    const clip = THREE.AnimationClip.findByName(animations, 'walk');
    const action = mixer.clipAction(clip).play();
    const material = skinned.material.clone();
    material.roughness = 0.88;
    const poses = [];
    for (let i = 0; i <= WALK_POSES; i++) {
      if (i === WALK_POSES) {
        action.stop();
        mixer.clipAction(THREE.AnimationClip.findByName(animations, 'idle')).play();
        mixer.setTime(0.2);
      } else {
        mixer.setTime(clip.duration * i / WALK_POSES);
      }
      const geo = bakePose(human, skinned);
      const mesh = new THREE.InstancedMesh(geo, material, Math.ceil(people.length / CROWD_TYPES.length));
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      // Crowd shadows are contact blobs in the city rather than a large set of
      // animated shadow draw calls. The hero still casts dynamic shadows.
      poses.push(mesh);
    }
    return poses;
  }));
  for (const mesh of batches.flat()) scene.add(mesh);
  return {
    update(indexes) {
      for (const mesh of batches.flat()) mesh.count = 0;
      indexes.forEach(n => {
        const p = people[n];
        const mesh = batches[n % CROWD_TYPES.length][poseIndex(p.phase, p.waiting || p.down > 0)];
        const size = 0.91 + ((n * 37) % 19) / 100;
        dummy.position.set(p.x, CURB_HEIGHT + (p.down > 0 ? 0.18 : 0), p.z);
        dummy.rotation.set(p.down > 0 ? -Math.PI / 2 : 0, p.yaw, 0, 'YXZ');
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        mesh.setMatrixAt(mesh.count++, dummy.matrix);
      });
      for (const mesh of batches.flat()) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
