// Bake four different rigged humans into inexpensive shared pose batches.
// Animation is sampled once, never evaluated 90 times per frame.
import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';
import { CURB_HEIGHT } from '../config.js';
export const CROWD_TYPES = ['hiker', 'dog-walker', 'road-worker', 'market-walker'];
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
let templatesPromise;
function crowdTemplates() {
  if (!templatesPromise) templatesPromise = Promise.all(CROWD_TYPES.map(async name => {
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
      poses.push({geometry:bakePose(human, skinned),material});
    }
    return poses;
  }));
  return templatesPromise;
}

// City and market share the same baked rig geometry/materials, avoiding a
// second copy of the animation atlas on GPU. Each group has its own compact
// instance buffers so its characters can be independently culled.
export async function createCrowdPoses(scene, people) {
  const dummy = new THREE.Object3D();
  const kind = (p,n) => Number.isInteger(p.kind) && p.kind>=0 && p.kind<CROWD_TYPES.length ? p.kind : n%CROWD_TYPES.length;
  const capacities = CROWD_TYPES.map((_,i)=>people.filter((p,n)=>kind(p,n)===i).length);
  const templates = await crowdTemplates();
  const batches = templates.map((poses,type)=>poses.map(({geometry,material})=>{
    const mesh = new THREE.InstancedMesh(geometry,material,Math.max(1,capacities[type]));
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  }));
  return {
    update(indexes) {
      for (const mesh of batches.flat()) mesh.count = 0;
      indexes.forEach(n => {
        const p = people[n];
        const mesh = batches[kind(p,n)][poseIndex(p.phase,p.waiting || p.down > 0)];
        const size = p.size ?? (0.91 + ((n*37)%19)/100);
        dummy.position.set(p.x,(p.y ?? CURB_HEIGHT)+(p.down>0?0.18:0),p.z);
        dummy.rotation.set(p.down>0?-Math.PI/2:0,p.yaw,0,'YXZ');
        dummy.scale.setScalar(size);
        dummy.updateMatrix();
        mesh.setMatrixAt(mesh.count++,dummy.matrix);
      });
      for(const mesh of batches.flat()) mesh.instanceMatrix.needsUpdate=true;
    },
  };
}
