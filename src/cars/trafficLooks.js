// Four different real mesh silhouettes, instanced by shared GLTF primitive.
// No changes to driving physics, spawn positions or collision dimensions.
import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';
import { createRollState, rollWheels, TRAFFIC_WHEEL_RADIUS } from './trafficWheels.js';
import { geo, mat } from '../core/materials.js';
export const TRAFFIC_MODELS = ['family-sedan', 'hatchback', 'suv', 'classic-coupe'];
const PAINTS = [0xc6c8c9, 0x7d9aa7, 0xb1978c, 0x6e8982, 0xdcd0aa, 0x92969f, 0xa9a0b6];
export function createTrafficLooks(scene, cars) {
  let fleets = [];
  const world = new THREE.Matrix4();
  const color = new THREE.Color();
  const rotation = new THREE.Matrix4(), spin = new THREE.Matrix4(), translated = new THREE.Matrix4();
  const offset = new THREE.Matrix4(), transformed = new THREE.Matrix4();
  const rolls = new Map(cars.map(car => [car,createRollState()]));
  const shadows = new THREE.InstancedMesh(geo.flat,mat.contactShadow,cars.length);
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.frustumCulled=false;
  scene.add(shadows);
  const shadowDummy = new THREE.Object3D();
  Promise.all(TRAFFIC_MODELS.map(async (name, type) => {
    const members = cars.filter((_, index) => index > 0 && (index - 1) % TRAFFIC_MODELS.length === type);
    const { scene: model } = await loadStreetAsset(name);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    // Remain within the collision footprint; normalize independently in x/z
    // to preserve the original car interaction radius.
    const normalize = new THREE.Matrix4().makeScale(2.02 / size.x, 1, 4.34 / size.z)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));
    const parts = [];
    model.traverse(object => {
      if (!object.isMesh) return;
      const partsMaterials = Array.isArray(object.material) ? object.material : [object.material];
      const material = partsMaterials.map(source => {
        const result = source.clone();
        result.envMapIntensity = 0.75;
        return result;
      });
      const mesh = new THREE.InstancedMesh(object.geometry, Array.isArray(object.material) ? material : material[0], members.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      const isPaint = /body|paint|bonnet|boot/i.test(object.name) && !/glass|wheel/i.test(object.name);
      if (isPaint) members.forEach((car, i) => mesh.setColorAt(i, color.setHex(PAINTS[(i * 3 + type) % PAINTS.length])));
      const local = normalize.clone().multiply(object.matrixWorld);
      const wheel = /^wheel_([FR][LR])_mesh$/.exec(object.name);
      const pivot = wheel ? new THREE.Vector3().setFromMatrixPosition(object.parent.matrixWorld) : null;
      parts.push({mesh, local, wheel: wheel?.[1], pivot, raw: object.matrixWorld.clone(), normalize});
    });
    return {members, parts};
  })).then(results => {
    fleets = results;
    for (const fleet of fleets) {
      for (const {mesh} of fleet.parts) scene.add(mesh);
      for (const car of fleet.members) {
        car.model.root.visible = false;
        car.model.root.userData.trafficMeshLoaded = true;
      }
    }
    update();
  }).catch(error => console.warn('Varied traffic models unavailable; keeping shared originals.', error));
  function update() {
    for(let i=0;i<cars.length;i++) {
      const car=cars[i];
      rollWheels(rolls.get(car),car);
      shadowDummy.position.set(car.x,0.031,car.z);
      shadowDummy.rotation.set(0,car.yaw,0);
      shadowDummy.scale.set(2.75,1,5.0);
      shadowDummy.updateMatrix();
      shadows.setMatrixAt(i,shadowDummy.matrix);
    }
    shadows.instanceMatrix.needsUpdate=true;
    for (const {members, parts} of fleets) {
      for (let i = 0; i < members.length; i++) {
        const root = members[i].model.root;
        root.updateMatrix();
        for (const {mesh, local, wheel, pivot, raw, normalize} of parts) {
          if (wheel) {
            const state=rolls.get(members[i]);
            // The wheel pivot is expressed in source model space; rotate
            // before normalizing the footprint, so scaled wheels stay round.
            rotation.makeRotationY(wheel[0] === 'F' ? state.steer : 0);
            spin.makeRotationX(state.spin * TRAFFIC_WHEEL_RADIUS / Math.max(0.25, pivot.y));
            translated.makeTranslation(pivot.x,pivot.y,pivot.z);
            offset.makeTranslation(-pivot.x,-pivot.y,-pivot.z);
            transformed.copy(normalize).multiply(translated).multiply(rotation).multiply(spin).multiply(offset).multiply(raw);
            mesh.setMatrixAt(i,world.multiplyMatrices(root.matrix,transformed));
          } else mesh.setMatrixAt(i, world.multiplyMatrices(root.matrix, local));
        }
      }
      for (const {mesh} of parts) mesh.instanceMatrix.needsUpdate = true;
    }
  }
  update();
  return { update };
}
