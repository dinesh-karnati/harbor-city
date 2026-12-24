// Signal posts at every intersection; lamp colours follow the shared cycle.
import * as THREE from 'three';
import { BLOCKS, roadLine } from '../config.js';
import { geo, mat, instances } from '../core/materials.js';
import { signalAt } from './signalCycle.js';

const LAMPS = [
  { name: 'red', y: 4.75, on: 0xff3b30, off: 0x3a1210 },
  { name: 'yellow', y: 4.35, on: 0xffcc33, off: 0x3a2e0c },
  { name: 'green', y: 3.95, on: 0x35ff77, off: 0x0c3019 },
];
const DIRS = [[0, 1], [0, -1], [1, 0], [-1, 0]];

export function createTrafficLights(scene, collision) {
  const poles = [];
  const heads = [];
  const bulbs = [];
  for (let i = 0; i <= BLOCKS; i++) {
    for (let j = 0; j <= BLOCKS; j++) {
      for (const [dx, dz] of DIRS) {
        // Near-right corner for a driver travelling (dx, dz).
        const x = roadLine(i) - dx * 7.7 - dz * 7.7;
        const z = roadLine(j) - dz * 7.7 + dx * 7.7;
        collision.addCircle(x, z, 0.18);
        poles.push({ x, z, sy: 3.8 });
        const yaw = Math.atan2(-dx, -dz); // faces the oncoming driver
        heads.push({ x, y: 4.35, z, sx: 0.45, sy: 1.3, sz: 0.4, ry: yaw });
        for (const lamp of LAMPS) {
          bulbs.push({
            x: x - dx * 0.22, y: lamp.y, z: z - dz * 0.22, sx: 0.3, sy: 0.3, sz: 0.3,
            color: lamp.off, lamp, axis: dx !== 0 ? 'x' : 'z',
          });
        }
      }
    }
  }
  scene.add(instances(geo.pole, mat.metal, poles, { cast: true, radius: 175 }));
  scene.add(instances(geo.box, mat.metal, heads, {radius:175}));
  const lamps = instances(new THREE.SphereGeometry(.5,6,4), mat.signal, bulbs);
  scene.add(lamps);

  const color = new THREE.Color();
  let clock = 0;
  let shown = '';
  return {
    state: (axis) => signalAt(clock, axis),
    update(dt) {
      clock += dt;
      const now = `${signalAt(clock, 'x')}|${signalAt(clock, 'z')}`;
      if (now === shown) return;
      shown = now;
      bulbs.forEach((b, n) => {
        lamps.setColorAt(n, color.setHex(signalAt(clock, b.axis) === b.lamp.name ? b.lamp.on : b.lamp.off));
      });
      lamps.instanceColor.needsUpdate = true;
    },
  };
}
