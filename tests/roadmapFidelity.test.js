import test from 'node:test';
import assert from 'node:assert/strict';
import { BLOCKS, BLOCK, ROAD, LANE_OFFSET, roadLine } from '../src/config.js';
import { streetFidelityPlan, storefrontStyle } from '../src/world/streetFidelityPlan.js';
import { createFrameMetrics } from '../src/core/frameMetrics.js';
import { characterMaterialProfile } from '../src/player/characters.js';

test('road decals deterministic, in traffic lanes and under crossing paint',()=>{
 const p=streetFidelityPlan();
 assert.deepEqual(p,streetFidelityPlan());
 assert.equal(p.arrows.length,(BLOCKS+1)*BLOCKS*4);
 for(const a of p.arrows){
   const dx=Math.min(...Array.from({length:BLOCKS+1},(_,i)=>Math.abs(a.x-roadLine(i))));
   const dz=Math.min(...Array.from({length:BLOCKS+1},(_,i)=>Math.abs(a.z-roadLine(i))));
   assert.equal(Math.min(dx,dz),LANE_OFFSET);
   assert.ok(Math.max(dx,dz)>=ROAD/2+10);
   assert.ok(a.y<.035&&a.y>.025);
 }
 for(const t of [...p.tracks,...p.repairs]) assert.ok(t.y<.02&&t.y>0);
 assert.ok(p.repairs.length<p.arrows.length);
});
test('each building has a stable storefront identity and all four themes appear',()=>{
 const styles=Array.from({length:80},(_,i)=>storefrontStyle(i));
 assert.deepEqual(new Set(styles),new Set([0,1,2,3]));
});
test('frame metrics reflect p95 and low FPS, and exclude hidden/paused periods',()=>{
 const m=createFrameMetrics({minSamples:20,limit:60});
 let r;for(let i=0;i<=60;i++)r=m.frame(i*16,true);
 assert.equal(r.samples,60);assert.equal(r.p95,16);assert.equal(r.fps,62.5);
 r=m.frame(1040,true);assert.ok(r.onePercentLow<r.fps);
 assert.equal(m.frame(2000,false),null);assert.equal(m.frame(3000,true),null);
 assert.equal(m.frame(9000,true),null);
 for(let i=1;i<=19;i++)r=m.frame(9000+i*16,true);
 assert.ok(r.fps<4,"a visible six-second stall is measured, not dropped");
});
test('material profiles preserve skin, hair and fabric distinction',()=>{
 assert.ok(characterMaterialProfile('F00_HAIR').roughness<characterMaterialProfile('F00_CLOTH').roughness);
 assert.equal(characterMaterialProfile('unnamed'),null);
});
