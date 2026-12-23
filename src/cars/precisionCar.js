// A single hero vehicle: original PBR finishes and real, moving wheel geometry.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AXLES, WHEEL_RADIUS, createVehicleVisualState, updateVehicleVisualState } from './vehicleVisualState.js';

const physical = (color, metalness, roughness, clearcoat = 0) => new THREE.MeshPhysicalMaterial({
  color, metalness, roughness, clearcoat, clearcoatRoughness: 0.14, envMapIntensity: 0.85,
});
const finish = {
  HarborPaint: physical(0xbf4a20, 0.62, 0.29, 0.90),
  HarborDarkPaint: physical(0x242a30, 0.45, 0.30, 0.4),
  HarborTrim: new THREE.MeshStandardMaterial({ color: 0x282d31, roughness: 0.76 }),
  HarborGlass: new THREE.MeshPhysicalMaterial({
    color: 0x354957, metalness: 0.20, roughness: 0.16, clearcoat: 0.9,
    clearcoatRoughness: 0.15, opacity: 0.59, transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }),
  HarborMetal: physical(0x9aa5ac, 0.78, 0.30),
  HarborLeather: new THREE.MeshStandardMaterial({ color: 0x794021, roughness: 0.78 }),
  HarborHeadlamp: new THREE.MeshStandardMaterial({ color: 0xe9f7ff, emissive: 0xaad9ff, emissiveIntensity: 1.5, roughness: 0.22 }),
  HarborTaillamp: new THREE.MeshStandardMaterial({ color: 0xb8140c, emissive: 0xff2a15, emissiveIntensity: 0.85, roughness: 0.23 }),
  HarborSignal: new THREE.MeshStandardMaterial({ color: 0x9a4910, emissive: 0xff8d0c, emissiveIntensity: 0.10, roughness: 0.3 }),
  HarborDashboard: new THREE.MeshStandardMaterial({ color: 0x153b48, emissive: 0x1d6c85, emissiveIntensity: 0.30, roughness: 0.4 }),
};
const tireMaterial = new THREE.MeshStandardMaterial({ color: 0x202126, roughness: 0.94 });
const treadMaterial = new THREE.MeshStandardMaterial({ color: 0x101116, roughness: 0.94 });
const alloyMaterial = physical(0x9ca2ab, 0.82, 0.25, 0.2);
const innerMaterial = physical(0x31363c, 0.56, 0.42);
const rotorMaterial = physical(0x747a80, 0.72, 0.40);
const caliperMaterial = new THREE.MeshStandardMaterial({ color: 0xb82f20, metalness: 0.38, roughness: 0.34 });

function profile(points, segments = 40) {
  // Lathe coordinates: radius / axle distance. Convert axle Y to X.
  return new THREE.LatheGeometry(points.map(([r, a]) => new THREE.Vector2(r, a)), segments).rotateZ(-Math.PI / 2);
}
const tire = profile([
  [.20, -.113], [.29, -.132], [.335, -.118], [.355, -.09], [.36, -.070],
  [.36, .070], [.355, .09], [.335, .118], [.29, .132], [.20, .113], [.20, -.113],
]);
const rim = profile([
  [.055, -.108], [.23, -.108], [.247, -.12], [.255, -.12], [.255, -.098], [.24, -.086],
  [.24, .086], [.255, .098], [.255, .12], [.247, .12], [.23, .108], [.055, .108], [.055, -.108],
]);
const cylinder = (r, w, segments = 32) => new THREE.CylinderGeometry(r, r, w, segments).rotateZ(Math.PI / 2);
const rotor = cylinder(.20, .035);
const hub = cylinder(.078, .27, 24);
const spokes = [];
for (const side of [-1, 1]) {
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const spoke = new RoundedBoxGeometry(.035, .185, .034, 1, .012)
      .translate(side * .116, .145, 0).rotateX(angle + .08);
    spokes.push(spoke);
  }
}
const spokeGeometry = mergeGeometries(spokes);
const treadGeometry = mergeGeometries(Array.from({ length: 28 }, (_, i) => {
  const angle = i * Math.PI * 2 / 28;
  return new THREE.BoxGeometry(.12, .004, .012)
    .rotateY(i % 2 ? .25 : -.25).translate(0, WHEEL_RADIUS + .001, 0).rotateX(angle).toNonIndexed();
}));
const caliper = new RoundedBoxGeometry(.045, .09, .15, 1, .012).translate(.09, .04, .18);
const wheelMesh = (geometry, material) => new THREE.Mesh(geometry, material);

function buildWheel(axle) {
  const steering = new THREE.Group();
  steering.position.set(axle.x, WHEEL_RADIUS, axle.z);
  const spin = new THREE.Group();
  spin.add(wheelMesh(tire, tireMaterial), wheelMesh(treadGeometry, treadMaterial),
    wheelMesh(rim, innerMaterial), wheelMesh(spokeGeometry, alloyMaterial),
    wheelMesh(hub, alloyMaterial), wheelMesh(rotor, rotorMaterial));
  // Brake caliper steers with the hub but never rotates with the tyre.
  const brake = wheelMesh(caliper, caliperMaterial);
  if (axle.x < 0) brake.rotation.y = Math.PI;
  steering.add(spin, brake);
  spin.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { steering, spin, front: axle.front };
}

function makePlate() {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 112;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e8e7d8'; ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#4e5153'; ctx.lineWidth = 6; ctx.strokeRect(6, 6, 244, 100);
  ctx.fillStyle = '#173b53'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('HARBOR CITY', 128, 30);
  ctx.font = 'bold 48px monospace'; ctx.fillText('HC 104', 128, 82);
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.33, .13),
    new THREE.MeshStandardMaterial({ map, roughness: 0.65, metalness: .08 }));
  plate.position.set(0, .292, -2.18); plate.rotation.y = Math.PI;
  return plate;
}

export function createPrecisionCar(model) {
  const group = new THREE.Group();
  group.name = 'Harbor GT';
  const brakeLamp = finish.HarborTaillamp.clone();
  model.traverse(object => {
    if (!object.isMesh) return;
    const resolve = material => material.name === 'HarborTaillamp' ? brakeLamp
      : finish[material.name] || finish.HarborTrim;
    object.material = Array.isArray(object.material) ? object.material.map(resolve) : resolve(object.material);
    object.castShadow = object.material !== finish.HarborGlass;
    object.receiveShadow = true;
  });
  group.add(model, makePlate());
  const wheels = AXLES.map(buildWheel);
  for (const wheel of wheels) group.add(wheel.steering);
  const state = createVehicleVisualState();
  return {
    group,
    update(car, input) {
      updateVehicleVisualState(state, car.speed || 0, input);
      for (const wheel of wheels) {
        wheel.spin.rotation.x = state.rotation;
        wheel.steering.rotation.y = wheel.front ? state.steer : 0;
      }
      brakeLamp.emissiveIntensity = 0.85 + state.brake * 3.2;
    },
  };
}
