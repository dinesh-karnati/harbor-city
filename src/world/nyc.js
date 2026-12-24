// Midtown landmarks: Times Square screens, the Empire State Building (with a
// walk-in lobby and an observation deck), New Jersey across the water and
// flying traffic. Brand names on the screens are invented.
import * as THREE from 'three';
import { CollisionWorld } from '../core/collision.js';
import { roadLine, ROAD, BLOCK, SHORE_LIMIT, CURB_HEIGHT } from '../config.js';

export const EMPIRE = { i: 2, j: 1, x: roadLine(2) + ROAD / 2 + BLOCK / 2, z: roadLine(1) + ROAD / 2 + BLOCK / 2 };
export const DECK_Y = 120;
export const LIFT = { x: EMPIRE.x, z: EMPIRE.z - 13.5 };
export const DECK_LIFT = { x: EMPIRE.x, z: EMPIRE.z + 9 };

/** Solid walls of the lobby; the doorway faces +z. */
export function addEmpireColliders(world) {
  const { x, z } = EMPIRE;
  world.addBox(x - 17, z - 17, x + 17, z - 16, 9);
  world.addBox(x - 17, z - 16, x - 16, z + 17, 9);
  world.addBox(x + 16, z - 16, x + 17, z + 17, 9);
  world.addBox(x - 16, z + 16, x - 4, z + 17, 9);
  world.addBox(x + 4, z + 16, x + 16, z + 17, 9);
  world.addBox(x - 3, z - 9, x + 3, z - 7.6, 1.2); // reception desk
  for (const sx of [-9, 9]) for (const sz of [-7, 7]) world.addCircle(x + sx, z + sz, 0.8);
}

export function createDeckWorld() {
  const world = new CollisionWorld();
  const { x, z } = EMPIRE;
  const rim = DECK_Y + 1.2;
  world.addBox(x - 12, z - 12, x + 12, z - 11, rim);
  world.addBox(x - 12, z + 11, x + 12, z + 12, rim);
  world.addBox(x - 12, z - 11, x - 11, z + 11, rim);
  world.addBox(x + 11, z - 11, x + 12, z + 11, rim);
  world.addBox(x - 7, z - 7, x + 7, z + 7, 200);
  return world;
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

const windows = (wall, lit) => canvasTexture(128, 128, (ctx) => {
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      ctx.fillStyle = (i * 7 + j * 5) % 9 < 4 ? lit : '#232b3d';
      ctx.fillRect(i * 16 + 5, j * 16 + 3, 6, 11);
    }
  }
});

export function createNewYork(scene) {
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  const basic = (options) => new THREE.MeshBasicMaterial(options);
  const glow = (color) => basic({ color, toneMapped: false });
  const box = (sx, sy, sz) => new THREE.BoxGeometry(sx, sy, sz);
  const { x, z } = EMPIRE;

  // Empire State Building: walk-in lobby, stepped tower and mast.
  const stone = new THREE.MeshLambertMaterial({ color: 0xc9bda6 });
  const tiles = canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#4a4038';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#b9a88c';
    ctx.fillRect(1, 1, 30, 30);
    ctx.fillRect(33, 33, 30, 30);
  });
  tiles.repeat.set(8, 8);
  const marble = basic({ map: tiles });
  const panels = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#3b2f2a';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#54433a';
    ctx.fillRect(8, 8, 112, 112);
    ctx.fillStyle = '#d8a93e';
    ctx.fillRect(0, 0, 4, 128);
    ctx.fillRect(0, 118, 128, 3);
  });
  panels.repeat.set(10, 2);
  const inner = basic({ map: panels });
  const lining = (width, px, pz, turn) => { add(new THREE.PlaneGeometry(width, 8), inner, x + px, 4, z + pz).rotation.y = turn; };
  lining(32, 0, -15.95, 0);
  lining(32, -15.95, 0, Math.PI / 2);
  lining(32, 15.95, 0, -Math.PI / 2);
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a93e, metalness: 0.75, roughness: 0.3 });
  const wall = (sx, sy, sz, px, py, pz) => { add(box(sx, sy, sz), stone, x + px, py, z + pz).castShadow = true; };
  wall(34, 8, 1, 0, 4, -16.5);
  wall(1, 8, 33, -16.5, 4, 0.5);
  wall(1, 8, 33, 16.5, 4, 0.5);
  wall(12, 8, 1, -10, 4, 16.5);
  wall(12, 8, 1, 10, 4, 16.5);
  wall(8, 3, 1, 0, 6.5, 16.5);
  add(box(32, 0.04, 32), marble, x, CURB_HEIGHT + 0.03, z);
  for (let i = -12; i <= 12; i += 6) add(box(2.4, 0.06, 30), glow(0xfff0c9), x + i, 7.9, z);
  for (const sx of [-9, 9]) for (const sz of [-7, 7]) add(new THREE.CylinderGeometry(0.8, 0.8, 8, 16), gold, x + sx, 4, z + sz);
  add(box(6, 1.2, 1.4), gold, x, 0.75, z - 8.3);
  add(box(5, 4, 0.2), gold, x, 2.15, z - 15.9);
  add(box(5.6, 0.25, 0.25), glow(0x6ff3ff), x, 4.35, z - 15.8);
  add(new THREE.PlaneGeometry(9, 1.6), basic({ map: canvasTexture(512, 92, (ctx, w, h) => {
    ctx.fillStyle = '#14202e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffe6a3';
    ctx.textAlign = 'center';
    ctx.font = '800 44px system-ui,sans-serif';
    ctx.fillText('EMPIRE STATE BUILDING', w / 2, 60, w - 20);
  }), toneMapped: false }), x, 6.4, z + 17.05);

  const towerWindows = windows('#b9ae97', '#ffd98a');
  for (const [width, from, to] of [[30, 8, 60], [22, 60, DECK_Y], [14, DECK_Y, 160], [8, 160, 176]]) {
    const map = towerWindows.clone();
    map.repeat.set(width / 16, (to - from) / 24);
    add(box(width, to - from, width), basic({ map, fog: false }), x, (from + to) / 2, z);
    add(box(width + 1, 0.8, width + 1), stone, x, from, z);
  }
  add(new THREE.CylinderGeometry(0.4, 2.2, 36, 8), basic({ color: 0xd9e4ee, fog: false }), x, 194, z);
  add(new THREE.SphereGeometry(1.1, 12, 8), basic({ color: 0xff4d6d, fog: false, toneMapped: false }), x, 213, z);
  // Observation deck floor, rail and lift door.
  add(box(23, 0.3, 23), basic({ color: 0x6d7280 }), x, DECK_Y - 0.1, z);
  for (const [sx, sz, px, pz] of [[23, 0.12, 0, -11.2], [23, 0.12, 0, 11.2], [0.12, 23, -11.2, 0], [0.12, 23, 11.2, 0]]) {
    add(box(sx, 0.1, sz), gold, x + px, DECK_Y + 1.15, z + pz);
    add(box(sx, 1, sz), basic({ color: 0x9fd8ff, transparent: true, opacity: 0.18, depthWrite: false }), x + px, DECK_Y + 0.6, z + pz);
  }
  add(box(3, 3, 0.2), gold, x, DECK_Y + 1.5, z + 7.1);
  for (const lift of [{ ...LIFT, y: 0.2 }, { ...DECK_LIFT, y: DECK_Y + 0.08 }]) {
    add(new THREE.RingGeometry(1, 1.3, 32).rotateX(-Math.PI / 2), glow(0x6ff3ff), lift.x, lift.y, lift.z);
  }

  // Across the harbor: three layers of low-rise waterfront buildings,
  // setback office towers and residential slabs. Everything is cheaply
  // instanced; the skyline reads through scale and proportion, not a giant
  // floating label or dozens of unique detailed models.
  const shore = SHORE_LIMIT + 190;
  const dummy = new THREE.Object3D();
  add(box(900, 2, 136), basic({color:0x454756,fog:false}),0,0,shore+68);
  add(box(900, .5, 5), basic({color:0x68616a,fog:false}),0,.88,shore+2.5);
  const blocks = [[],[],[]], crowns=[], aerials=[], quay=[], quayLights=[];
  const rng = i => ((i * 13931 + 1039) % 1009)/1009;
  const put=(list,x,y,z,sx,sy,sz,color)=>list.push({x,y,z,sx,sy,sz,color});
  const facadeTints = [0xabb7c5,0xc8b9ae,0x9bb0c6];
  for(let layer=0;layer<3;layer++){
    let x=-441;
    for(let i=0;x<441;i++){
      const n=i+layer*113;
      const w=9+rng(n)*17, d=8+rng(n+19)*14;
      const z=shore+14+layer*39+rng(n+7)*9;
      const ridge=Math.exp(-Math.pow((x+65)/158,2))*.9+Math.exp(-Math.pow((x-242)/120,2))*.72;
      const h=layer===0 ? 8+rng(n+29)*17 : layer===1
        ? 20+rng(n+31)*(22+ridge*34)
        : 26+rng(n+37)*(25+ridge*48);
      const kind=(n+layer)%3, tint=facadeTints[kind];
      if(layer>0 && h>42 && i%3===0){
        // Stepped crowns and varied base setbacks rather than identical slabs.
        put(blocks[kind],x,h*.33+1,z,w,h*.66,d,tint);
        put(blocks[(kind+1)%3],x+.4,h*.83+1,z,w*.68,h*.34,d*.79,tint);
        put(crowns,x+.4,h+1.6,z,w*.71,1.2,d*.82,0x515563);
        if(i%2) put(aerials,x+.4,h+6,z,.20,8,.20,0x727382);
      }else{
        put(blocks[kind],x,h/2+1,z,w,h,d,tint);
        if(i%4===1) put(crowns,x,h+2.5,z,w*.62,3,d*.65,0x656675);
        else if(i%3===0) put(crowns,x,h+1.4,z,w+.45,.8,d+.45,0x51545f);
      }
      x+=w+3+rng(n+42)*4.5;
    }
  }
  const batch=(geometry,material,list,repeatUV=false)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,list.length), color=new THREE.Color();
    list.forEach((b,i)=>{
      dummy.position.set(b.x,b.y,b.z);
      dummy.rotation.set(0,0,0);
      dummy.scale.set(b.sx,b.sy,b.sz);dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,color.setHex(b.color));
    });
    if(repeatUV)geometry.setAttribute('skylineRepeat',new THREE.InstancedBufferAttribute(Float32Array.from(list.flatMap(b=>[Math.max(1,Math.round(b.sx/16)),Math.max(1,Math.round(b.sy/22)),Math.max(1,Math.round(b.sz/16))])),3));
    mesh.computeBoundingSphere();scene.add(mesh);
    return mesh;
  };
  const facadePalettes=[['#566273','#e9c58c'],['#665b62','#f1cb99'],['#414f65','#b8d6de']];
  blocks.forEach((list,i)=>{
    const [wall,lit]=facadePalettes[i],map=windows(wall,lit);
    const material=basic({map,fog:false,color:0xffffff});
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 skylineRepeat;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv = uv * vec2(abs(normal.x) > 0.5 ? skylineRepeat.z : skylineRepeat.x, abs(normal.y) > .5 ? 1.0 : skylineRepeat.y);');
    };
    material.customProgramCacheKey=()=> 'distant-skyline-facades-v1';
    batch(box(1,1,1),material,list,true);
  });
  batch(box(1,1,1),basic({color:0xffffff,fog:false}),crowns);
  batch(box(1,1,1),basic({color:0xffffff,fog:false}),aerials);
  // Waterfront service piers and a continuous subtle line of quay lights.
  for(let x=-402;x<=402;x+=42) put(quay,x,.10,shore-5,12,.6,15,0x4d4d56);
  for(let x=-430;x<=430;x+=8) put(quayLights,x,2.1,shore+3,.42,.42,.42,0xe5bc89);
  batch(box(1,1,1),basic({color:0xffffff,fog:false}),quay);
  batch(new THREE.SphereGeometry(.5,6,4),basic({color:0xffffff,fog:false,toneMapped:false}),quayLights);

  // Flying traffic.
  const count = 16;
  const hulls = new THREE.InstancedMesh(box(1.6, 0.6, 4), new THREE.MeshStandardMaterial({ color: 0x8a94a8, metalness: 0.7, roughness: 0.3 }), count);
  const jets = new THREE.InstancedMesh(box(1.4, 0.14, 0.5), glow(0x6ff3ff), count);
  hulls.frustumCulled = jets.frustumCulled = false;
  scene.add(hulls, jets);

  let time = 0;
  return {
    update(dt) {
      time += dt;
      for (let i = 0; i < count; i++) {
        const way = i % 2 ? 1 : -1;
        const along = ((time * (14 + (i % 4) * 4) + i * 71) % 500 - 250) * way;
        const lane = roadLine(1 + (i % 5));
        const y = 34 + (i % 6) * 7;
        const eastWest = i % 3 === 0;
        dummy.position.set(eastWest ? along : lane, y, eastWest ? lane : along);
        dummy.rotation.set(0, eastWest ? way * Math.PI / 2 : (way > 0 ? 0 : Math.PI), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        hulls.setMatrixAt(i, dummy.matrix);
        dummy.translateZ(-2.1);
        dummy.updateMatrix();
        jets.setMatrixAt(i, dummy.matrix);
      }
      hulls.instanceMatrix.needsUpdate = jets.instanceMatrix.needsUpdate = true;
    },
  };
}
