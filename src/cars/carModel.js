// One car = three meshes (paint, dark trim and wheels, lights) sharing geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from '../core/materials.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { assetUrl, trackVisualAsset } from '../core/textures.js';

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

const wheel = (x, z) => new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12).rotateZ(Math.PI / 2).translate(x, 0.42, z).toNonIndexed();
const darkGeometry = mergeGeometries([
  cabin(),
  rounded(1.55, 0.15, 0.17, 0.04, 0, 0.58, 2.10),
  rounded(1.70, 0.12, 0.19, 0.04, 0, 0.48, -2.1),
  wheel(-0.95, 1.4), wheel(0.95, 1.4), wheel(-0.95, -1.4), wheel(0.95, -1.4),
]);

function tinted(geometry, hex) {
  const color = new THREE.Color(hex);
  const data = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) data.set([color.r, color.g, color.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}
const wheelRims = mergeGeometries([-1, 1].flatMap(side => [-1.4, 1.4].map(z =>
  new THREE.CylinderGeometry(0.23, 0.23, 0.03, 10).rotateZ(Math.PI / 2).translate(side * 1.09, 0.42, z).toNonIndexed())));
const rimMaterial = new THREE.MeshLambertMaterial({ color: 0xa3aaaf });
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
  root.add(body, dark, new THREE.Mesh(lightGeometry, mat.carLights), new THREE.Mesh(wheelRims, rimMaterial));
  scene.add(root);
  // The starter car alone uses the generated, optimized GLB. Every traffic
  // car keeps inexpensive shared geometry and the exact same physics.
  if (colorIndex === 0) {
    const finished = trackVisualAsset();
    import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) =>
      new GLTFLoader().loadAsync(assetUrl('hero-coupe.glb'))
    ).then(({ scene: model }) => {
      const bounds = new THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new THREE.Vector3());
      if (size.x > size.z) model.rotation.y = Math.PI / 2;
      // The generated front originally pointed -Z (towards the follow camera).
      // Game yaw zero faces +Z; rotate the model, never the physics heading.
      model.rotation.y += Math.PI;
      bounds.setFromObject(model);
      bounds.getSize(size);
      const scale = 4.4 / size.z;
      model.scale.setScalar(scale);
      bounds.setFromObject(model);
      const center = bounds.getCenter(new THREE.Vector3());
      model.position.set(-center.x, -bounds.min.y, -center.z);
      model.traverse(object => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        if (object.material.isMeshStandardMaterial) {
          object.material.metalness = 0.38;
          object.material.roughness = 0.65;
          object.material.envMapIntensity = 0.65;
        }
      });
      for (const child of [...root.children]) root.remove(child);
      root.add(model);
    }).catch(error => console.warn('Using the shared car model: hero asset did not load.', error)).finally(finished);
  }
  return {
    root,
    place(car) {
      root.position.set(car.x, 0, car.z);
      root.rotation.y = car.yaw;
    },
  };
}
