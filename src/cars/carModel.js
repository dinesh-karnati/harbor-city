// One car = three meshes (paint, dark trim and wheels, lights) sharing geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from '../core/materials.js';

const block = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

const paintGeometry = mergeGeometries([
  block(2.0, 0.6, 4.4, 0, 0.72, 0),
  block(1.72, 0.12, 2.0, 0, 1.6, -0.3),
]);

const wheel = (x, z) => new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10).rotateZ(Math.PI / 2).translate(x, 0.42, z);
const darkGeometry = mergeGeometries([
  block(1.7, 0.52, 2.2, 0, 1.28, -0.3),
  wheel(-0.95, 1.4), wheel(0.95, 1.4), wheel(-0.95, -1.4), wheel(0.95, -1.4),
]);

function tinted(geometry, hex) {
  const color = new THREE.Color(hex);
  const data = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) data.set([color.r, color.g, color.b], i);
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}
const lightGeometry = mergeGeometries([
  tinted(block(0.42, 0.18, 0.06, -0.65, 0.8, 2.22), 0xfff1c4),
  tinted(block(0.42, 0.18, 0.06, 0.65, 0.8, 2.22), 0xfff1c4),
  tinted(block(0.42, 0.18, 0.06, -0.65, 0.8, -2.22), 0xff2a2a),
  tinted(block(0.42, 0.18, 0.06, 0.65, 0.8, -2.22), 0xff2a2a),
]);

const paints = [0xd9443f, 0xf2b632, 0x2f7fd6, 0x2fb59b, 0xe8e8ee, 0x8d4fd0, 0x3a3f4b]
  .map((c) => new THREE.MeshLambertMaterial({ color: c }));

export function createCarModel(scene, colorIndex) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(paintGeometry, paints[colorIndex % paints.length]);
  const dark = new THREE.Mesh(darkGeometry, mat.carDark);
  body.castShadow = true;
  dark.castShadow = true;
  root.add(body, dark, new THREE.Mesh(lightGeometry, mat.carLights));
  scene.add(root);
  return {
    root,
    place(car) {
      root.position.set(car.x, 0, car.z);
      root.rotation.y = car.yaw;
    },
  };
}
