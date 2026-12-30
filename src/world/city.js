// Turns the layout into instanced meshes: ground, roads, buildings, trees, lamps.
import * as THREE from 'three';
import {
  BLOCKS, BLOCK, ROAD, CURB_HEIGHT, roadLine, ROAD_EDGE, WORLD_LIMIT, SHORE_LIMIT,
} from '../config.js';
import { createStreetProps, ALL_STREET_NAMES } from './streetProps.js';
import { facadeRepeatCounts } from './facadeGrid.js';
import { createTreeDetail } from './treeDetail.js';
import { buildUrbanDetail } from './urbanDetail.js';
import { buildStreetFidelity, createStorefrontMaterials } from './streetFidelity.js';
import { storefrontStyle } from './streetFidelityPlan.js';
import { geo, mat, instances, createFacadeMaterial, facadeCount } from '../core/materials.js';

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
  const edges = [];
  const stopBars = [];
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
      for (const off of [-6.55, 6.55]) {
        edges.push({ x: line + off, y: 0.022, z: start + BLOCK / 2, sx: 0.10, sz: BLOCK - 7 });
        edges.push({ x: start + BLOCK / 2, y: 0.022, z: line + off, sx: BLOCK - 7, sz: 0.10 });
      }
      for (const sign of [-1,1]) {
        const end=sign>0?start+BLOCK-5.5:start+5.5;
        stopBars.push({ x: line-sign*3.5, y: 0.024, z: end, sx: 5.7, sz: 0.28 });
        stopBars.push({ x: end, y: 0.024, z: line+sign*3.5, sx: 0.28, sz: 5.7 });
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
  scene.add(instances(geo.flat, mat.paint, dashes, { receive: true, radius: 210 }));
  scene.add(instances(geo.flat, mat.centre, centres, { receive: true, radius: 210 }));
  scene.add(instances(geo.flat, mat.paint, [...zebra, ...edges, ...stopBars], { receive: true, radius: 210 }));

  // Keep the original collision boxes and parcels. Each of the four facade
  // materials is drawn as one batch, with world-space texture coordinates.
  const walls = Array.from({ length: facadeCount }, () => []);
  layout.buildings.forEach((b, i) => {
    walls[(i * 7 + Math.floor(i / 4) * 3 + Math.floor(i / 13)) % facadeCount].push({ x: b.x, z: b.z, sx: b.w, sy: b.h, sz: b.d, color: [0xffffff, 0xebeff5, 0xf7e5d4, 0xdce5e1][(i * 13 + Math.floor(i / 7)) % 4] });
  });
  walls.forEach((batch, i) => {
    const geometry = geo.pillar.clone();
    geometry.setAttribute('facadeRepeats', new THREE.InstancedBufferAttribute(
      new Float32Array(batch.flatMap(b => facadeRepeatCounts(b, i))), 3,
    ));
    scene.add(instances(geometry, createFacadeMaterial(i), batch, { cast: true, receive: true }));
  });
  const roofs = layout.buildings.flatMap((b) => [
    { x: b.x, y: b.h, z: b.z, sx: b.w + 0.32, sy: 0.35, sz: b.d + 0.32 },
    { x: b.x + b.w * 0.18, y: b.h + 0.4, z: b.z - b.d * 0.15, sx: b.w * 0.29, sy: 1.6, sz: b.d * 0.32 },
  ]);
  const trim = [];
  const storefronts = [];
  const glass = Array.from({length:4},()=>[]);
  layout.buildings.forEach((b, i) => {
    trim.push({ x: b.x, y: 0.08, z: b.z, sx: b.w + 0.09, sy: 0.35, sz: b.d + 0.09 });
    trim.push({ x: b.x, y: 3.35, z: b.z, sx: b.w + 0.20, sy: 0.18, sz: b.d + 0.20 });
    if (i % 4 === 1) {
      for (let y = 12.8; y < b.h - 0.8; y += 12.8) trim.push({ x: b.x, y, z: b.z, sx: b.w + 0.13, sy: 0.12, sz: b.d + 0.13 });
    }
    // Shallow street-level storefronts sit directly on the existing wall,
    // never move or enlarge its collision geometry.
    for (const side of [-1, 1]) {
      const z = b.z + side * (b.d / 2 + 0.035);
      for (let x = b.x - b.w / 2 + 2.0; x < b.x + b.w / 2 - 1.1; x += 3.35) {
        storefronts.push({ x, y: 1.55, z, sx: 2.70, sy: 2.65, sz: 0.13 });
        glass[storefrontStyle(i)].push({ x, y: 1.60, z: z + side * 0.143, sx: 2.37, sy: 2.30, ry: side>0?0:Math.PI });
      }
    }
  });
  scene.add(instances(geo.pillar, mat.roof, roofs, { cast: true, receive: true }));
  scene.add(instances(geo.pillar, mat.trim, trim, { receive: true }));
  scene.add(instances(geo.box, mat.storefront, storefronts, { receive: true }));
  const shopMaterials=createStorefrontMaterials();
  glass.forEach((panes,i)=>scene.add(instances(new THREE.PlaneGeometry(1,1),shopMaterials[i],panes,{receive:true})));

  // Sculpted, multi-lobed foliage with subtle color variation, still only
  // two draw batches (trunks and crowns) for every single tree.
  const trees = layout.trees.map((t) => ({ x: t.x, z: t.z, sx: t.s, sy: t.s, sz: t.s, ry: t.x }));
  const canopies = layout.trees.flatMap((t, i) => [
    { x: t.x, y: 3.85 * t.s, z: t.z, sx: t.s, sy: t.s * 1.18, sz: t.s, ry: i, color: 0x7f9b69 },
    { x: t.x - 0.62 * t.s, y: 3.55 * t.s, z: t.z + 0.45 * t.s, sx: t.s * 0.75, sy: t.s * 0.82, sz: t.s * 0.78, ry: i, color: 0x91ad7c },
    { x: t.x + 0.63 * t.s, y: 4.05 * t.s, z: t.z - 0.3 * t.s, sx: t.s * 0.73, sy: t.s * 0.80, sz: t.s * 0.73, ry: -i, color: 0x577d53 },
  ]);
  const trunkBatch = instances(geo.trunk, mat.trunk, trees, { cast: true });
  const crownBatch = instances(geo.canopy, mat.leaves, canopies, { cast: true, receive: true });
  scene.add(trunkBatch, crownBatch);
  const treeDetail = createTreeDetail(scene, layout.trees, trunkBatch, crownBatch);

  // Street lights: pole, arm, glowing head, and a painted light pool instead of a real light.
  const out = (l, d) => ({ x: l.x + Math.sin(l.yaw) * d, z: l.z + Math.cos(l.yaw) * d });
  scene.add(instances(geo.pole, mat.metal, layout.lamps.map((l) => ({ x: l.x, z: l.z, sy: 5.5 })), { cast: true, radius: 150 }));
  scene.add(instances(geo.box, mat.metal, layout.lamps.map((l) => ({ ...out(l, 0.6), y: 5.5, sx: 0.1, sy: 0.1, sz: 1.3, ry: l.yaw })), { radius: 150 }));
  scene.add(instances(geo.box, mat.lampGlow, layout.lamps.map((l) => ({ ...out(l, 1.2), y: 5.4, sx: 0.35, sy: 0.18, sz: 0.6, ry: l.yaw })), { radius: 150 }));
  scene.add(instances(geo.flat, mat.pool, layout.lamps.map((l) => ({ ...out(l, 1.8), y: 0.18, sx: 8, sz: 8 })), { radius: 120 }));
  buildStreetProps(scene, layout);
  buildUrbanDetail(scene, layout);
  buildStreetFidelity(scene);

  // Boundary wall on the three landward sides.
  const W = WORLD_LIMIT;
  const mid = (SHORE_LIMIT - W) / 2;
  scene.add(instances(geo.pillar, mat.wall, [
    { x: -W - 0.5, z: mid, sx: 1, sy: 1.2, sz: SHORE_LIMIT + W },
    { x: W + 0.5, z: mid, sx: 1, sy: 1.2, sz: SHORE_LIMIT + W },
    { x: 0, z: -W - 0.5, sx: W * 2 + 2, sy: 1.2, sz: 1 },
    { x: 0, z: SHORE_LIMIT + 0.5, sx: W * 2 + 2, sy: 0.3, sz: 0.4 },
  ], { cast: true, receive: true }));
  return treeDetail;
}

// Props share exact positions with collision registration in layout.js.
// The street signs use a single text atlas and one instanced draw batch.
function buildStreetProps(scene, layout) {
  const treePits = layout.trees.map(t => ({ x: t.x, z: t.z, y: 0.16, sx: 1.55 * t.s, sy: 0.04, sz: 1.55 * t.s }));
  const seats = [], supports = [], bins = [], lids = [], posts = [], signBoards = [];
  const props = createStreetProps(layout.blocks);
  for (const {x,z} of props.benches) {
    seats.push({ x, y: 0.68, z, sx: 2.4, sy: 0.14, sz: 0.65 });
    seats.push({ x, y: 1.05, z: z + 0.28, sx: 2.4, sy: 0.42, sz: 0.10 });
    for (const off of [-0.8, 0.8]) supports.push({ x: x + off, y: 0.15, z, sx: 0.12, sy: 0.48, sz: 0.52 });
  }
  for (const {x,z} of props.bins) {
    bins.push({ x, z, y: 0.15, sx: 0.62, sy: 0.88, sz: 0.62 });
    lids.push({ x, z, y: 1.03, sx: 0.7, sy: 0.09, sz: 0.7 });
  }
  for (const {x,z,avenue,street} of props.signs) {
    posts.push({ x, z, sy: 3.2 });
    signBoards.push({ x, z, y: 3.05, sx: 2.20, sy: 0.36, sz: 0.08, ry: Math.PI / 2, name: avenue });
    signBoards.push({ x, z, y: 2.65, sx: 2.20, sy: 0.34, sz: 0.08, ry: 0, name: street });
  }
  scene.add(instances(geo.pillar, mat.planter, treePits, { receive: true, radius: 150 }));
  scene.add(instances(geo.box, mat.wood, seats, { receive: true, radius: 150 }));
  scene.add(instances(geo.pillar, mat.metal, [...supports, ...bins, ...lids], { receive: true, radius: 150 }));
  scene.add(instances(geo.pole, mat.metal, posts));
  scene.add(instances(geo.box, mat.sign, signBoards));

  const columns = 4, rows = 4, tileWidth = 256, tileHeight = 48;
  const canvas = document.createElement('canvas');
  canvas.width = columns * tileWidth; canvas.height = rows * tileHeight;
  const ctx = canvas.getContext('2d');
  ALL_STREET_NAMES.forEach((name, i) => {
    const x = (i % columns) * tileWidth, y = Math.floor(i / columns) * tileHeight;
    ctx.fillStyle = '#204944'; ctx.fillRect(x, y, tileWidth, tileHeight);
    ctx.strokeStyle = '#dfe4d5'; ctx.lineWidth = 2; ctx.strokeRect(x + 3, y + 3, tileWidth - 6, tileHeight - 6);
    ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8f4dc'; ctx.fillText(name.toUpperCase(), x + tileWidth / 2, y + tileHeight / 2, tileWidth - 14);
  });
  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const signMaterial = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  signMaterial.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 streetRect;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv * streetRect.zw + streetRect.xy;');
  };
  const signFaces = signBoards.flatMap(s => {
    const dx = Math.sin(s.ry) * 0.044, dz = Math.cos(s.ry) * 0.044;
    return [
      { ...s, x: s.x + dx, z: s.z + dz, sz: 1 },
      { ...s, x: s.x - dx, z: s.z - dz, sz: 1, ry: s.ry + Math.PI },
    ];
  });
  const geometry = new THREE.PlaneGeometry(1, 1);
  const rectangles = signFaces.flatMap(s => {
    const i = ALL_STREET_NAMES.indexOf(s.name);
    // A one-pixel inset prevents neighboring atlas cells bleeding at edges.
    return [(i % columns * tileWidth + 1) / canvas.width,
      1 - ((Math.floor(i / columns) + 1) * tileHeight - 1) / canvas.height,
      (tileWidth - 2) / canvas.width, (tileHeight - 2) / canvas.height];
  });
  geometry.setAttribute('streetRect', new THREE.InstancedBufferAttribute(new Float32Array(rectangles), 4));
  scene.add(instances(geometry, signMaterial, signFaces));
}
