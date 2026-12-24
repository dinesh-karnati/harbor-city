// Pure description of the city: where everything goes. No rendering here.
import {
  BLOCKS, BLOCK, ROAD, CURB_HEIGHT, PARK_BLOCKS, roadLine,
  ROAD_EDGE, WORLD_LIMIT, SHORE_LIMIT,
} from '../config.js';

import { addStreetPropColliders } from './streetProps.js';
import { EMPIRE, addEmpireColliders } from './nyc.js';

export function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const COLORS = [0x8d5a4a, 0xb07d62, 0x6f7f95, 0x46586e, 0xc9a27e, 0x7a6b8f, 0x9aa5ad, 0x5b6b62, 0xd2b48c, 0x3f4a63];

export function createLayout(seed = 7) {
  const rand = makeRandom(seed);
  const blocks = [];
  const buildings = [];
  const trees = [];
  const lamps = [];
  const parked = [];

  for (let i = 0; i < BLOCKS; i++) {
    for (let j = 0; j < BLOCKS; j++) {
      const minX = roadLine(i) + ROAD / 2;
      const minZ = roadLine(j) + ROAD / 2;
      const block = { i, j, minX, minZ, maxX: minX + BLOCK, maxZ: minZ + BLOCK, park: PARK_BLOCKS.has(`${i},${j}`) };
      blocks.push(block);

      // Street trees and lamps along all four sidewalks.
      for (const t of [8, 40]) {
        trees.push(
          { x: minX + t, z: minZ + 1.1, s: 0.8 }, { x: minX + t, z: block.maxZ - 1.1, s: 0.8 },
          { x: minX + 1.1, z: minZ + t, s: 0.8 }, { x: block.maxX - 1.1, z: minZ + t, s: 0.8 },
        );
      }
      for (const t of [16, 32]) {
        lamps.push(
          { x: minX + t, z: minZ + 0.6, yaw: Math.PI }, { x: minX + t, z: block.maxZ - 0.6, yaw: 0 },
          { x: minX + 0.6, z: minZ + t, yaw: -Math.PI / 2 }, { x: block.maxX - 0.6, z: minZ + t, yaw: Math.PI / 2 },
        );
      }

      if (block.park) {
        for (let n = 0; n < 16; n++) {
          trees.push({ x: minX + 7 + rand() * (BLOCK - 14), z: minZ + 7 + rand() * (BLOCK - 14), s: 0.9 + rand() * 0.7 });
        }
        continue;
      }

      if (i === EMPIRE.i && j === EMPIRE.j) continue; // the Empire State Building

      // Four parcels per block, one building each.
      for (let a = 0; a < 2; a++) {
        for (let b = 0; b < 2; b++) {
          const cx = minX + 4 + 10 + a * 20;
          const cz = minZ + 4 + 10 + b * 20;
          const w = 13 + rand() * 4;
          const d = 13 + rand() * 4;
          const centre = 1 - Math.min(1, Math.hypot(cx, cz) / 220);
          let h = 9 + rand() * 14 + centre * centre * rand() * 80;
          if (j === BLOCKS - 1) h = 8 + rand() * 10; // keep the waterfront low so the sunset shows
          buildings.push({ x: cx, z: cz, w, d, h, color: COLORS[Math.floor(rand() * COLORS.length)] });
        }
      }
    }
  }

  // Tall towers on the four corners of Times Square, at the central crossing.
  for (const b of buildings) {
    if (Math.abs(b.x) < 25 && Math.abs(b.z) < 25) b.h = 48 + (b.x > 0 ? 8 : 0) + (b.z > 0 ? 4 : 0);
  }

  // Parked cars hug the curb, clear of the driving lanes.
  for (let i = 0; i <= BLOCKS; i++) {
    for (let j = 0; j < BLOCKS; j++) {
      const along = roadLine(j) + ROAD / 2 + 10 + rand() * 28;
      if (rand() < 0.3) parked.push({ x: roadLine(i) + (rand() < 0.5 ? -5.9 : 5.9), z: along, yaw: 0 });
      const along2 = roadLine(j) + ROAD / 2 + 10 + rand() * 28;
      if (rand() < 0.3) parked.push({ x: along2, z: roadLine(i) + (rand() < 0.5 ? -5.9 : 5.9), yaw: Math.PI / 2 });
    }
  }
  // One car is always waiting next to the spawn point.
  const spawn = { x: roadLine(3) + 8.5, z: roadLine(3) + 22 };
  const starter = { x: roadLine(3) + 5.9, z: roadLine(3) + 22, yaw: 0 };
  const clear = parked.filter((c) => Math.hypot(c.x - starter.x, c.z - starter.z) > 8);
  clear.unshift(starter);

  // Keep deterministic placement but replace the market park's central trees.
  const marketPark=blocks.find(b=>b.i===3&&b.j===4);
  const marketTrees=marketPark?trees.filter(t=>!(Math.abs(t.x-(marketPark.minX+BLOCK/2))<19.65&&Math.abs(t.z-(marketPark.minZ+BLOCK/2))<19.65)):trees;
  return { blocks, buildings, trees:marketTrees, lamps, parked: clear, spawn };
}

export function addStaticColliders(world, layout) {
  for (const b of layout.buildings) {
    world.addBox(b.x - b.w / 2, b.z - b.d / 2, b.x + b.w / 2, b.z + b.d / 2, b.h);
  }
  for (const t of layout.trees) world.addCircle(t.x, t.z, 0.3 * t.s);
  for (const l of layout.lamps) world.addCircle(l.x, l.z, 0.18);
  addStreetPropColliders(world, layout.blocks);
  addEmpireColliders(world);
  const W = WORLD_LIMIT;
  world.addBox(-W - 4, -W - 4, -W, SHORE_LIMIT, 1.2);
  world.addBox(W, -W - 4, W + 4, SHORE_LIMIT, 1.2);
  world.addBox(-W, -W - 4, W, -W, 1.2);
  world.addBox(-W - 4, SHORE_LIMIT, W + 4, SHORE_LIMIT + 4, 0.3);
}

/** Ground height: blocks are raised by a curb, roads are flat. */
export function groundHeight(x, z) {
  if (Math.abs(x) > ROAD_EDGE || Math.abs(z) > ROAD_EDGE) return 0;
  const inBlock = (v) => {
    const local = ((v - roadLine(0)) % (BLOCK + ROAD) + (BLOCK + ROAD)) % (BLOCK + ROAD);
    return local > ROAD / 2 && local < ROAD / 2 + BLOCK;
  };
  return inBlock(x) && inBlock(z) ? CURB_HEIGHT : 0;
}
