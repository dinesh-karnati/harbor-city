// Original street-level architecture and pavement infrastructure. All repeated
// detail is instanced; geometry sits flush against existing collision boxes.
import * as THREE from 'three';
import { geo, mat, instances } from '../core/materials.js';
import { BLOCKS, BLOCK, ROAD, roadLine } from '../config.js';

const bronze = new THREE.MeshLambertMaterial({ color: 0x50443c });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x44484b, metalness: 0.5, roughness: 0.76 });
const gutter = new THREE.MeshLambertMaterial({ color: 0x4f4d4b });
const cloth = new THREE.MeshLambertMaterial({ color: 0xffffff });
const sign = new THREE.MeshLambertMaterial({ color: 0xffffff });
const NAME = ['MORROW', 'TIDE & THREAD', 'BAY PRESS', 'LANTERN', 'COVE MARKET', 'WESTWARD', 'NORTHLINE', 'MICA STUDIO', 'EIGHTH WAVE', 'SEABRIGHT', 'JUNIPER', 'VESPER'];
function signAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 512;
  const ctx = canvas.getContext('2d');
  for (let i=0;i<NAME.length;i++) {
    const x=(i%4)*256, y=Math.floor(i/4)*128;
    ctx.fillStyle = ['#253538','#57372c','#353744','#4c4e38'][i%4];
    ctx.fillRect(x,y,256,128);
    ctx.strokeStyle='#c4b79a'; ctx.lineWidth=2; ctx.strokeRect(x+8,y+8,240,112);
    ctx.fillStyle='#f4e8ca'; ctx.font='600 20px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(NAME[i],x+128,y+64,229);
  }
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace=THREE.SRGBColorSpace;
  return tex;
}
export function buildUrbanDetail(scene, layout) {
  const awnings=[], columns=[], panels=[], vents=[], signs=[];
  layout.buildings.forEach((b,i) => {
    // Local storefronts vary between fabric shops, stone entries, and offices.
    const z=b.z-b.d/2-0.14;
    const x=b.x;
    const authoredCorner = Math.abs(b.x) < 25 && Math.abs(b.z) < 25;
    if (!authoredCorner && (i%5===0 || i%5===2)) {
      awnings.push({x,y:3.0,z:z-0.37,sx:Math.min(5.8,b.w*0.43),sy:0.16,sz:0.84,color:[0x7b2d26,0x334d4d,0xb59155,0x394354][i%4]});
      signs.push({x,y:3.52,z:z-0.04,sx:4.5,sy:0.66,ry:Math.PI,name:i%NAME.length});
    } else if (!authoredCorner && i%5===1) {
      for (const d of [-2.15,2.15]) columns.push({x:x+d,y:1.67,z,sx:0.24,sy:3.03,sz:0.20});
      signs.push({x,y:3.50,z:z-0.04,sx:3.8,sy:0.56,ry:Math.PI,name:i%NAME.length});
    }
    // Alternate setback roof caps, dark louver banks and cornices.
    if (i%3===0) panels.push({x:b.x,y:b.h+0.2,z:b.z,sx:b.w*0.74,sy:0.52,sz:b.d*0.72});
    if (i%4===1) {
      vents.push({x:b.x-b.w*0.2,y:b.h+0.9,z:b.z+b.d*0.24,sx:1.8,sy:1.4,sz:1.1});
      vents.push({x:b.x+b.w*0.29,y:b.h+0.7,z:b.z-b.d*0.24,sx:1.2,sy:1.0,sz:1.8});
    }
  });
  scene.add(instances(geo.box, cloth, awnings, {cast:true,radius:125}));
  scene.add(instances(geo.box, mat.trim, columns, {receive:true,radius:125}));
  scene.add(instances(geo.box, mat.trim, panels, {cast:true}));
  scene.add(instances(geo.box, bronze, vents, {cast:true}));
  if (signs.length) {
    const geometry=new THREE.PlaneGeometry(1,1);
    geometry.setAttribute('shopIndex',new THREE.InstancedBufferAttribute(new Float32Array(signs.map(s=>s.name)),1));
    const material=sign.clone(); material.map=signAtlas(); material.emissive.setHex(0x5e4d34); material.emissiveIntensity=0.18;
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float shopIndex;')
        .replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv = (uv + vec2(mod(shopIndex,4.0),3.0-floor(shopIndex/4.0)))/vec2(4.0,4.0);');
    };
    scene.add(instances(geometry,material,signs));
  }
  const edges=[],covers=[],grates=[],slots=[];
  // Drainage lines, access covers and old repair seams make roads read as
  // constructed infrastructure; keep every marking at road-surface height.
  for(let i=0;i<=BLOCKS;i++) for(let j=0;j<BLOCKS;j++) {
    const line=roadLine(i), start=roadLine(j)+ROAD/2;
    for(const off of [-6.72,6.72]) {
      edges.push({x:line+off,y:0.009,z:start+BLOCK/2,sx:0.24,sz:BLOCK-1});
      edges.push({x:start+BLOCK/2,y:0.009,z:line+off,sx:BLOCK-1,sz:0.24});
      for(const d of [12,37]) {
        grates.push({x:line+off,y:0.016,z:start+d,sx:0.23,sz:0.65});
        grates.push({x:start+d,y:0.016,z:line+off,sx:0.65,sz:0.23});
        for(let k=-2;k<=2;k++) {
          slots.push({x:line+off,y:0.019,z:start+d+k*0.10,sx:0.18,sz:0.028});
          slots.push({x:start+d+k*0.10,y:0.019,z:line+off,sx:0.028,sz:0.18});
        }
      }
    }
    const d=10+((i*17+j*11)%27);
    covers.push({x:line+2.15,y:0.013,z:start+d,sx:0.39,sz:0.39});
    covers.push({x:start+d,y:0.013,z:line-2.1,sx:0.36,sz:0.36});
  }
  scene.add(instances(geo.flat,gutter,edges,{receive:true}));
  scene.add(instances(geo.disc,darkMetal,covers,{receive:true,radius:105}));
  scene.add(instances(geo.flat,darkMetal,grates,{receive:true,radius:105}));
  scene.add(instances(geo.flat,gutter,slots,{radius:100}));
}
