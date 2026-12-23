// One car = three meshes (paint, dark trim and wheels, lights) sharing geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from '../core/materials.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assetUrl, trackVisualAsset } from '../core/textures.js';
import { createRollState, rollWheels, TRAFFIC_WHEEL_RADIUS } from './trafficWheels.js';

const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
const rounded = (w, h, d, r, x, y, z) => new RoundedBoxGeometry(w, h, d, 1, r).translate(x, y, z);
function cabin() {
  const mesh = new THREE.BoxGeometry(1.65, 0.53, 2.35);
  const pos = mesh.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > 0) {
      pos.setX(i, pos.getX(i) * 0.77);
      pos.setZ(i, pos.getZ(i) * 0.62 - 0.16);
    }
  }
  mesh.computeVertexNormals();
  return mesh.translate(0, 1.27, -0.25).toNonIndexed();
}

const paintGeometry = mergeGeometries([
  rounded(1.99, 0.61, 4.34, 0.18, 0, 0.73, 0),
  rounded(1.30, 0.10, 1.53, 0.06, 0, 1.56, -0.40),
  rounded(1.80, 0.12, 1.20, 0.06, 0, 1.015, 1.26),
  rounded(1.72, 0.12, 0.66, 0.06, 0, 1.015, -1.68),
  block(0.11, 0.45, 0.10, 0.73, 1.27, -0.22),
  block(0.11, 0.45, 0.10, -0.73, 1.27, -0.22),
]);

const darkGeometry = mergeGeometries([
  cabin(),
  rounded(1.55, 0.15, 0.17, 0.04, 0, 0.58, 2.10),
  rounded(1.70, 0.12, 0.19, 0.04, 0, 0.48, -2.1),
]);

function tinted(geometry, hex) {
  const color = new THREE.Color(hex);
  const data = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) data.set([color.r, color.g, color.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}
// One wheel mesh, drawn four times per car. The crossed spokes make the
// rotation visible.
const wheelGeometry = mergeGeometries([
  tinted(new THREE.CylinderGeometry(TRAFFIC_WHEEL_RADIUS, TRAFFIC_WHEEL_RADIUS, 0.28, 16).rotateZ(Math.PI / 2).toNonIndexed(), 0x17191f),
  tinted(new THREE.CylinderGeometry(0.25, 0.25, 0.30, 12).rotateZ(Math.PI / 2).toNonIndexed(), 0x4a5058),
  ...[-0.16, 0.16].flatMap(x => [
    tinted(block(0.02, 0.44, 0.07, x, 0, 0), 0xc3c9ce),
    tinted(block(0.02, 0.07, 0.44, x, 0, 0), 0xc3c9ce),
  ]),
]);
const wheelMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
const AXLE_POSITIONS = [[-0.95, 1.4], [0.95, 1.4], [-0.95, -1.4], [0.95, -1.4]];
const lightGeometry = mergeGeometries([
  tinted(block(0.42, 0.18, 0.06, -0.65, 0.8, 2.22), 0xffeecc),
  tinted(block(0.42, 0.18, 0.06, 0.65, 0.8, 2.22), 0xffeecc),
  tinted(block(0.42, 0.18, 0.06, -0.65, 0.8, -2.22), 0xff4338),
  tinted(block(0.42, 0.18, 0.06, 0.65, 0.8, -2.22), 0xff4338),
]);

const paints = [0xb85b25, 0xc2a45e, 0x38678a, 0x427d71, 0xd5d8d9, 0x5e516c, 0x3a3f4b]
  .map((c) => new THREE.MeshPhongMaterial({ color: c, shininess: 45, specular: 0x8f8a83 }));

export function createCarModel(scene, colorIndex) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(paintGeometry, paints[colorIndex % paints.length]);
  const dark = new THREE.Mesh(darkGeometry, mat.carDark);
  body.castShadow = true;
  dark.castShadow = true;
  root.add(body, dark, new THREE.Mesh(lightGeometry, mat.carLights));
  const wheels = new THREE.InstancedMesh(wheelGeometry, wheelMaterial, 4);
  wheels.castShadow = true;
  const roll = createRollState();
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const poseWheels = () => {
    AXLE_POSITIONS.forEach(([x, z], i) => {
      dummy.position.set(x, TRAFFIC_WHEEL_RADIUS, z);
      dummy.rotation.set(roll.spin, z > 0 ? roll.steer : 0, 0);
      dummy.updateMatrix();
      wheels.setMatrixAt(i, dummy.matrix);
    });
    wheels.instanceMatrix.needsUpdate = true;
  };
  poseWheels();
  root.add(wheels);
  scene.add(root);
  // The starter car alone uses the optimized precision GLB. Every traffic
  // car keeps inexpensive shared geometry and the exact same physics.
  let precision = null;
  let lastInput = {};
  if (colorIndex === 0) {
    const finished = trackVisualAsset();
    Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('./precisionCar.js'),
    ]).then(async ([{ GLTFLoader }, { createPrecisionCar }]) => {
      const { scene: model } = await new GLTFLoader().loadAsync(assetUrl('precision-coupe.glb'));
      precision = createPrecisionCar(model);
      for (const child of [...root.children]) root.remove(child);
      root.add(precision.group);
      precision.update({ speed: 0 }, lastInput);
      root.userData.precisionVehicleLoaded = true;
    }).catch(error => console.warn('Using the shared car model: precision asset did not load.', error)).finally(finished);
  }
  return {
    root,
    place(car, input = {}) {
      lastInput = input;
      root.position.set(car.x, 0, car.z);
      root.rotation.y = car.yaw;
      if (!precision) {
        rollWheels(roll, car);
        poseWheels();
      }
      precision?.update(car, input);
    },
  };
}
