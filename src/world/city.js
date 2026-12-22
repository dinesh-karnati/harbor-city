// Turns the layout into instanced meshes: ground, roads, buildings, trees, lamps.
import * as THREE from 'three';
import {
  BLOCKS, BLOCK, ROAD, CURB_HEIGHT, roadLine, ROAD_EDGE, WORLD_LIMIT, SHORE_LIMIT,
} from '../config.js';
import { geo, mat, instances, createFacadeMaterial } from '../core/materials.js';

export function buildCity(scene, layout) {
  const slab = (material, x, z, sx, sz, y) => {
    const m = new THREE.Mesh(geo.flat, material);
    m.position.set(x, y, z);
    m.scale.set(sx, 1, sz);
    m.receiveShadow = true;
    scene.add(m);
  };
  const span = WORLD_LIMIT * 2 + 8;
  const north = -WORLD_LIMIT - 4;
  const promenadeEnd = ROAD_EDGE + 12;

  slab(mat.grass, 0, (north - ROAD_EDGE) / 2, span, -ROAD_EDGE - north, 0);
  for (const s of [-1, 1]) slab(mat.grass, s * (ROAD_EDGE + 4), 0, 8, ROAD_EDGE * 2, 0);
  slab(mat.asphalt, 0, 0, ROAD_EDGE * 2, ROAD_EDGE * 2, 0);
  slab(mat.sidewalk, 0, (ROAD_EDGE + promenadeEnd) / 2, span, promenadeEnd - ROAD_EDGE, 0.01);
  slab(mat.sand, 0, (promenadeEnd + SHORE_LIMIT + 4) / 2, span, SHORE_LIMIT + 4 - promenadeEnd, 0);

  // Raised block slabs (the curb) with grass on park blocks.
  const slabs = [];
  const lawns = [];
  for (const b of layout.blocks) {
    const x = b.minX + BLOCK / 2;
    const z = b.minZ + BLOCK / 2;
    slabs.push({ x, z, sx: BLOCK, sy: CURB_HEIGHT, sz: BLOCK });
    if (b.park) lawns.push({ x, y: CURB_HEIGHT + 0.01, z, sx: BLOCK - 8, sz: BLOCK - 8 });
  }
  scene.add(instances(geo.pillar, mat.sidewalk, slabs, { receive: true }));
  scene.add(instances(geo.flat, mat.grass, lawns, { receive: true }));

  // Lane markings and crosswalks.
  const dashes = [];
  const centres = [];
  const zebra = [];
  for (let i = 0; i <= BLOCKS; i++) {
    const line = roadLine(i);
    for (let j = 0; j < BLOCKS; j++) {
      const start = roadLine(j) + ROAD / 2;
      for (let d = 6; d < BLOCK - 4; d += 5) {
        for (const off of [-4.8, 4.8]) {
          dashes.push({ x: line + off, y: 0.02, z: start + d, sx: 0.12, sz: 2 });
          dashes.push({ x: start + d, y: 0.02, z: line + off, sx: 2, sz: 0.12 });
        }
      }
      for (const off of [-0.18, 0.18]) {
        centres.push({ x: line + off, y: 0.02, z: start + BLOCK / 2, sx: 0.14, sz: BLOCK - 8 });
        centres.push({ x: start + BLOCK / 2, y: 0.02, z: line + off, sx: BLOCK - 8, sz: 0.14 });
      }
      for (let s = -5.5; s <= 5.5; s += 1.6) {
        for (const end of [start + 1.8, start + BLOCK - 1.8]) {
          zebra.push({ x: line + s, y: 0.025, z: end, sx: 0.8, sz: 2.6 });
          zebra.push({ x: end, y: 0.025, z: line + s, sx: 2.6, sz: 0.8 });
        }
      }
    }
  }
  scene.add(instances(geo.flat, mat.paint, dashes, { receive: true }));
  scene.add(instances(geo.flat, mat.centre, centres, { receive: true }));
  scene.add(instances(geo.flat, mat.paint, zebra, { receive: true }));

  // Buildings: one instanced box for walls, one for roofs.
  const walls = layout.buildings.map((b) => ({ x: b.x, z: b.z, sx: b.w, sy: b.h, sz: b.d, color: b.color }));
  const roofs = layout.buildings.flatMap((b) => [
    { x: b.x, y: b.h, z: b.z, sx: b.w + 0.5, sy: 0.4, sz: b.d + 0.5 },
    { x: b.x + b.w * 0.18, y: b.h + 0.4, z: b.z - b.d * 0.15, sx: b.w * 0.3, sy: 1.6, sz: b.d * 0.3 },
  ]);
  scene.add(instances(geo.pillar, createFacadeMaterial(), walls, { cast: true, receive: true }));
  scene.add(instances(geo.pillar, mat.roof, roofs, { cast: true }));

  const trees = layout.trees.map((t) => ({ x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: t.x }));
  scene.add(instances(geo.trunk, mat.trunk, trees, { cast: true }));
  scene.add(instances(geo.canopy, mat.leaves, trees, { cast: true }));

  // Street lights: pole, arm, glowing head, and a painted light pool instead of a real light.
  const out = (l, d) => ({ x: l.x + Math.sin(l.yaw) * d, z: l.z + Math.cos(l.yaw) * d });
  scene.add(instances(geo.pole, mat.metal, layout.lamps.map((l) => ({ x: l.x, z: l.z, sy: 5.5 })), { cast: true }));
  scene.add(instances(geo.box, mat.metal, layout.lamps.map((l) => ({ ...out(l, 0.6), y: 5.5, sx: 0.1, sy: 0.1, sz: 1.3, ry: l.yaw }))));
  scene.add(instances(geo.box, mat.lampGlow, layout.lamps.map((l) => ({ ...out(l, 1.2), y: 5.4, sx: 0.35, sy: 0.18, sz: 0.6, ry: l.yaw }))));
  scene.add(instances(geo.disc, mat.pool, layout.lamps.map((l) => ({ ...out(l, 1.8), y: 0.18, sx: 3.2, sz: 3.2 }))));

  // Boundary wall on the three landward sides.
  const W = WORLD_LIMIT;
  const mid = (SHORE_LIMIT - W) / 2;
  scene.add(instances(geo.pillar, mat.wall, [
    { x: -W - 0.5, z: mid, sx: 1, sy: 1.2, sz: SHORE_LIMIT + W },
    { x: W + 0.5, z: mid, sx: 1, sy: 1.2, sz: SHORE_LIMIT + W },
    { x: 0, z: -W - 0.5, sx: W * 2 + 2, sy: 1.2, sz: 1 },
    { x: 0, z: SHORE_LIMIT + 0.5, sx: W * 2 + 2, sy: 0.3, sz: 0.4 },
  ], { cast: true, receive: true }));
}
