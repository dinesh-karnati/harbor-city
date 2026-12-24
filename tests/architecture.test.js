import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from 'three';
import {architectureFamily, facadePlan, selectArchitecture} from '../src/world/architecturePlan.js';
import {buildDetailedFacade, createArchitecture} from '../src/world/architecture.js';
import {cameraMotion} from '../src/player/cameraMotion.js';
const buildings=Array.from({length:18},(_,i)=>({x:(i%6)*22,z:Math.floor(i/6)*22,w:15,d:16,h:22+(i%4)*12}));
test('four architectural families and finite full-height bay grids',()=>{
  assert.equal(new Set(buildings.map((b,i)=>architectureFamily(i).name)).size,4);
  for(const [i,b] of buildings.entries()){
    const p=facadePlan(b,i,b.w);
    assert.ok(p.floors>=1&&p.bays>=2);
    assert.ok(Math.abs(p.base+p.floors*p.floorHeight-b.h+.22)<1e-6);
    assert.ok(p.style.depth>.035);
  }
});
test('real inset architecture has three finite geometry batches and bounded detail',()=>{
  const group=buildDetailedFacade(buildings[3],3);
  assert.equal(group.children.length,3);
  let triangles=0;
  for(const m of group.children){
    const pos=m.geometry.attributes.position;assert.ok(pos.count>0);triangles+=pos.count/3;
    assert.ok(pos.array.every(Number.isFinite));
    assert.equal(m.geometry.attributes.normal.count,pos.count);
    assert.equal(m.geometry.attributes.uv.count,pos.count);
    assert.equal(m.geometry.attributes.color.count,pos.count);
  }
  assert.ok(triangles<25_000);
  // Panes are closer to the original wall than the protruding outer frame.
  const b=buildings[3], z=Math.max(...group.children[1].geometry.attributes.position.array.filter((_,i)=>i%3===2));
  assert.ok(z>b.z+b.d/2);
});
test('architecture LOD culls and retains only nearest detailed buildings',()=>{
  assert.equal(selectArchitecture(buildings,{x:22,z:22,y:0},'performance').length,3);
  assert.equal(selectArchitecture(buildings,{x:22,z:22,y:0},'cinematic').length,6);
  const scene=new THREE.Scene(), detail=createArchitecture(scene,buildings);
  detail.update({x:0,z:0,y:0},'performance');assert.equal(detail.count,3);
  detail.update({x:100,z:40,y:0},'performance');assert.ok(detail.count<=3);
  assert.ok(scene.children.length<=14);
});
test('camera stays close on foot, widens when moving fast, and tightens for aiming',()=>{
  const onFoot=cameraMotion({mode:'ground',vx:0,vz:0}),fast=cameraMotion({mode:'flight',vx:40,vz:0,boosting:true});
  assert.ok(onFoot.distance<4);
  assert.ok(fast.fov>onFoot.fov&&fast.distance>onFoot.distance);
  assert.ok(cameraMotion({mode:'ground'},{armed:true}).distance<onFoot.distance);
});
