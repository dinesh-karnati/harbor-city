// Four different real mesh silhouettes near the player; compact shared
// silhouettes in the distance. The full traffic simulation is unchanged.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadStreetAsset } from '../core/streetAssets.js';
import { selectRenderEntries, TRAFFIC_BUDGET, FAST_TRAFFIC_BUDGET } from '../core/renderBudget.js';
import { createRollState, rollWheels, TRAFFIC_WHEEL_RADIUS } from './trafficWheels.js';
import { geo, mat } from '../core/materials.js';
export const TRAFFIC_MODELS = ['family-sedan', 'hatchback', 'suv', 'classic-coupe'];
const PAINTS = [0xc6c8c9, 0x7d9aa7, 0xb1978c, 0x6e8982, 0xdcd0aa, 0x92969f, 0xa9a0b6];
// Distinct cheap LOD silhouettes, within the same collision footprint.
const SHAPES = [
  [1.04, 1.97, 4.25, 1.68, .62, 2.28],
  [1.06, 1.91, 4.02, 1.62, .68, 2.43],
  [1.25, 2.01, 4.30, 1.85, .72, 2.74],
  [.91, 1.94, 4.29, 1.50, .42, 1.96],
];
export function createTrafficLooks(scene, cars) {
  let fleets = [];
  let activeBudget=TRAFFIC_BUDGET;
  let target = cars[0] ?? {x:0,z:0};
  const world = new THREE.Matrix4();
  const color = new THREE.Color();
  const rotation = new THREE.Matrix4(), spin = new THREE.Matrix4(), translated = new THREE.Matrix4();
  const offset = new THREE.Matrix4(), transformed = new THREE.Matrix4();
  const rolls = new Map(cars.map(car => [car,createRollState()]));
  const batch = (geometry, material, capacity) => {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);
    mesh.count = 0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const shadows = batch(geo.flat, mat.contactShadow, TRAFFIC_BUDGET.nearLimit + TRAFFIC_BUDGET.farLimit + 1);
  const farBody = batch(geo.box, new THREE.MeshLambertMaterial({color:0xffffff}), TRAFFIC_BUDGET.farLimit);
  const farCabin = batch(geo.box, mat.carDark, TRAFFIC_BUDGET.farLimit);
  const wheelGeo = new THREE.CylinderGeometry(.35,.35,.28,8).rotateZ(Math.PI/2);
  const farWheel = batch(wheelGeo, mat.carDark, TRAFFIC_BUDGET.farLimit * 4);
  const dummy = new THREE.Object3D();
  const place = (mesh, x, y, z, yaw, sx, sy, sz, parent = null) => {
    dummy.position.set(x,y,z);
    dummy.rotation.set(0,yaw,0);
    dummy.scale.set(sx,sy,sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(mesh.count++, parent ? world.multiplyMatrices(parent,dummy.matrix) : dummy.matrix);
  };
  const memberType = index => (index - 1) % TRAFFIC_MODELS.length;
  const paint = (index) => PAINTS[((index-1) * 3 + memberType(index)) % PAINTS.length];

  Promise.all(TRAFFIC_MODELS.map(async (name, type) => {
    const { scene: model } = await loadStreetAsset(name);
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const normalize = new THREE.Matrix4().makeScale(2.02 / size.x, 1, 4.34 / size.z)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -bounds.min.y, -center.z));

    // GLB primitives frequently share the same material. Baking static
    // transforms into one primitive per material avoids a draw for every
    // body panel and window. Wheels remain separate so they still rotate.
    const parts = [], merged = new Map();
    const materialCopies = new Map();
    const materialFor = source => {
      if (!materialCopies.has(source)) {
        const result = source.clone();
        result.envMapIntensity = 0.75;
        if (/^paint$/i.test(source.name)) result.color.setHex(0xffffff);
        materialCopies.set(source,result);
      }
      return materialCopies.get(source);
    };
    model.traverse(object => {
      if (!object.isMesh) return;
      const source = object.material;
      const raw = object.matrixWorld.clone();
      const local = normalize.clone().multiply(raw);
      let wheelParent = object;
      while (wheelParent && !/^wheel_([FR][LR])_mesh(?:_\d+)?$/.test(wheelParent.name))
        wheelParent = wheelParent.parent;
      const wheel = wheelParent && /^wheel_([FR][LR])_mesh(?:_\d+)?$/.exec(wheelParent.name)?.[1];
      const isPaint = !Array.isArray(source) && /^paint$/i.test(source.name);
      if (wheel || Array.isArray(source)) {
        const materials = Array.isArray(source) ? source.map(materialFor) : materialFor(source);
        const pivot = wheel ? new THREE.Vector3().setFromMatrixPosition(wheelParent.parent.matrixWorld) : null;
        parts.push({geometry: object.geometry, material:materials, local, wheel, pivot, raw, normalize, isPaint});
        return;
      }
      // Expand quantized attributes into float before moving the primitive
      // to car-space, otherwise translated coordinates may be clipped.
      const input = object.geometry;
      const geometry = new THREE.BufferGeometry();
      for (const name of Object.keys(input.attributes)) {
        const attr = input.attributes[name];
        const floats = new Float32Array(attr.count * attr.itemSize);
        for (let i=0;i<attr.count;i++) for(let k=0;k<attr.itemSize;k++)
          floats[i*attr.itemSize+k] = attr.getComponent(i,k);
        geometry.setAttribute(name,new THREE.BufferAttribute(floats,attr.itemSize));
      }
      if (input.index) geometry.setIndex(input.index.clone());
      const transformedGeo = geometry.index ? geometry.toNonIndexed() : geometry;
      if (transformedGeo !== geometry) geometry.dispose();
      transformedGeo.applyMatrix4(local);
      const key = source.uuid + ':' + Object.keys(transformedGeo.attributes).sort().join(',');
      if (!merged.has(key)) merged.set(key,{geometries:[],material:materialFor(source),isPaint});
      merged.get(key).geometries.push(transformedGeo);
    });
    for (const {geometries,material,isPaint} of merged.values()) {
      const geometry = mergeGeometries(geometries);
      if (geometry) {
        geometries.forEach(g=>g.dispose());
        parts.push({geometry,material,isPaint,local:new THREE.Matrix4()});
      } else {
        for(const g of geometries) parts.push({geometry:g,material,isPaint,local:new THREE.Matrix4()});
      }
    }
    return {type,parts};
  })).then(results => {
    fleets = results;
    for (const fleet of fleets) for (const part of fleet.parts)
      part.mesh = batch(part.geometry, part.material, TRAFFIC_BUDGET.nearLimit);
    for (let i=1;i<cars.length;i++) {
      cars[i].model.root.visible = false;
      cars[i].model.root.userData.trafficMeshLoaded = true;
    }
    update(target);
  }).catch(error => console.warn('Varied traffic models unavailable; keeping shared originals.', error));

  function update(focus = target, budget=activeBudget) {
    target = focus;activeBudget=budget;
    const selection = selectRenderEntries(cars.slice(1),target,focus.y>25?FAST_TRAFFIC_BUDGET:budget);
    const near = selection.near.map(i=>i+1), far = selection.far.map(i=>i+1);
    const visible = [...near,...far];
    if (cars[0] && Math.hypot(cars[0].x-focus.x,cars[0].z-focus.z)<TRAFFIC_BUDGET.farRadius) visible.unshift(0);
    shadows.count = farBody.count = farCabin.count = farWheel.count = 0;
    for (const index of visible) {
      const car = cars[index];
      place(shadows,car.x,0.031,car.z,car.yaw,2.75,1,5.0);
    }
    shadows.instanceMatrix.needsUpdate=true;
    if (!fleets.length) return;
    for (const car of cars) rollWheels(rolls.get(car),car);
    for (const {parts} of fleets)
      for (const {mesh} of parts) mesh.count = 0;
    for (const index of near) {
      const car = cars[index], {parts} = fleets[memberType(index)];
      const root = car.model.root;
      root.updateMatrix();
      for (const {mesh,local,wheel,pivot,raw,normalize,isPaint} of parts) {
        const slot = mesh.count++;
        if (isPaint) mesh.setColorAt(slot,color.setHex(paint(index)));
        if (wheel) {
          const state=rolls.get(car);
          rotation.makeRotationY(wheel[0] === 'F' ? state.steer : 0);
          spin.makeRotationX(state.spin * TRAFFIC_WHEEL_RADIUS / Math.max(0.25, pivot.y));
          translated.makeTranslation(pivot.x,pivot.y,pivot.z);
          offset.makeTranslation(-pivot.x,-pivot.y,-pivot.z);
          transformed.copy(normalize).multiply(translated).multiply(rotation).multiply(spin).multiply(offset).multiply(raw);
          mesh.setMatrixAt(slot,world.multiplyMatrices(root.matrix,transformed));
        } else mesh.setMatrixAt(slot,world.multiplyMatrices(root.matrix,local));
      }
    }
    for (const index of far) {
      const car=cars[index],root=car.model.root;
      root.updateMatrix();
      const [h,w,d,cw,ch,cd]=SHAPES[memberType(index)];
      farBody.setColorAt(farBody.count,color.setHex(paint(index)));
      place(farBody,0,.36+h*.31,0,0,w,h*.58,d,root.matrix);
      place(farCabin,0,.36+h*.6+ch/2,-.23,0,cw,ch,cd,root.matrix);
      for (const x of [-w*.47,w*.47]) for (const z of [-d*.33,d*.33])
        place(farWheel,x,.35,z,0,1,1,1,root.matrix);
    }
    for (const {parts} of fleets)
      for (const {mesh} of parts) {
        mesh.instanceMatrix.needsUpdate=true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate=true;
      }
    for (const mesh of [farBody,farCabin,farWheel]) mesh.instanceMatrix.needsUpdate=true;
    if (farBody.instanceColor) farBody.instanceColor.needsUpdate=true;
  }
  update(target);
  return { update };
}
