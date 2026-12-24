// Crowd drawn with four instanced meshes; they wait for you and jump clear of cars.
import * as THREE from 'three';
import { CURB_HEIGHT } from '../config.js';
import { geo, mat } from '../core/materials.js';
import { makeRandom } from '../world/layout.js';
import { walkPoint, LOOP } from './walkPath.js';
import { createCrowdPoses } from './crowdPoses.js';
import { selectRenderEntries, PEDESTRIAN_BUDGET, FAST_PEDESTRIAN_BUDGET } from '../core/renderBudget.js';

const SHIRTS = [0xe4572e, 0x17bebb, 0xffc914, 0x76b041, 0x8e7dbe, 0xf2f2f2, 0x2e4057];

export function createPedestrians(scene, blocks, collision, count = 90) {
  const random = makeRandom(99);
  const people = Array.from({ length: count }, (_, n) => ({
    block: blocks[(n * 7) % blocks.length],
    s: random() * LOOP,
    dir: random() < 0.5 ? 1 : -1,
    speed: 1.1 + random() * 0.8,
    phase: random() * 6,
    push: { x: 0, z: 0 },
    x: 0, z: 0, r: 0.35,
    health: 60, down: 0, flee: 0,
  }));

  const make = (material, total) => {
    const mesh = new THREE.InstancedMesh(geo.box, material, total);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.castShadow = false;
    scene.add(mesh);
    return mesh;
  };
  const torsos = make(mat.cloth, count);
  const heads = make(mat.skin, count);
  const legs = make(mat.jeans, count * 2);
  const color = new THREE.Color();

  let poseCrowd;
  let lastFocus = { x:0, z:0 }, activeBudget=PEDESTRIAN_BUDGET;
  createCrowdPoses(scene, people).then(result => {
    poseCrowd = result;
    updateVisuals(lastFocus);
  }).catch(error => console.warn('Crowd models unavailable; keeping original pedestrians.', error));
  const dummy = new THREE.Object3D();
  const put = (mesh, n, x, y, z, yaw, sx, sy, sz, swing = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(swing, yaw, 0, 'YXZ');
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
  };

  function updateVisuals(focus,budget=activeBudget) {
    activeBudget=budget;
    lastFocus = focus ?? lastFocus;
    const { near, far } = selectRenderEntries(people, lastFocus, lastFocus.y>20?FAST_PEDESTRIAN_BUDGET:budget);
    poseCrowd?.update(near);
    // The cheaper original silhouettes remain as the mid-distance LOD.
    // No dead zero-scale instances: the renderer sees only compact counts.
    const visible = poseCrowd ? far : [...near,...far];
    torsos.count = heads.count = legs.count = 0;
    for (const n of visible) {
      const p = people[n];
      const { x, z, yaw } = p;
      const swing = p.waiting ? 0 : Math.sin(p.phase) * 0.5;
      const y = CURB_HEIGHT;
      torsos.setColorAt(torsos.count,color.setHex(SHIRTS[n % SHIRTS.length]));
      put(torsos, torsos.count++, x, y + 1.15, z, yaw, 0.5, 0.65, 0.3);
      put(heads, heads.count++, x, y + 1.65, z, yaw, 0.3, 0.3, 0.3);
      for (let side = 0; side < 2; side++) {
        const offset = side ? 0.13 : -0.13;
        const angle = side ? swing : -swing;
        const forward = -Math.sin(angle) * 0.42;
        put(legs, legs.count++,
          x + Math.cos(yaw) * offset + Math.sin(yaw) * forward,
          y + 0.84 - Math.cos(angle) * 0.42,
          z - Math.sin(yaw) * offset + Math.cos(yaw) * forward,
          yaw, 0.18, 0.84, 0.2, angle);
      }
    }
    for (const mesh of [torsos, heads, legs]) mesh.instanceMatrix.needsUpdate = true;
    if (torsos.instanceColor) torsos.instanceColor.needsUpdate=true;
  }

  return {
    people,
    update(dt, player, carCircles, focus = player, budget=activeBudget) {
      people.forEach((p, n) => {
        if (p.down > 0) {
          p.down -= dt;
          if (p.down > 0) return;
          Object.assign(p, { health: 60, r: 0.35, flee: 0, s: random() * LOOP });
        }
        p.flee = Math.max(0, p.flee - dt);
        const hurry = p.flee ? 2.8 : 1;
        let spot = walkPoint(p.block, p.s);
        const ahead = walkPoint(p.block, p.s + p.dir * 0.9);
        const waiting = !p.flee && player && Math.hypot(ahead.x - player.x, ahead.z - player.z) < 0.9;
        if (!waiting) {
          p.s += p.dir * p.speed * hurry * dt;
          p.phase += p.speed * hurry * dt * 4;
          spot = walkPoint(p.block, p.s);
        }

        // Step back towards the path, but get out of the way of cars.
        const ease = Math.exp(-dt * 1.5);
        p.push.x *= ease;
        p.push.z *= ease;
        let x = spot.x + p.push.x;
        let z = spot.z + p.push.z;
        for (const c of carCircles) {
          const dx = x - c.x;
          const dz = z - c.z;
          if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
          const d = Math.hypot(dx, dz);
          const min = c.r + 0.8;
          if (d < min && d > 1e-6) {
            ({ x, z } = collision.resolve(c.x + (dx / d) * min, c.z + (dz / d) * min, p.r));
            p.push.x = x - spot.x;
            p.push.z = z - spot.z;
          }
        }
        p.x = x;
        p.z = z;

        const yaw = spot.yaw + (p.dir < 0 ? Math.PI : 0);
        p.yaw = yaw;
        p.waiting = waiting;
      });
      updateVisuals(focus,budget);
    },
  };
}
