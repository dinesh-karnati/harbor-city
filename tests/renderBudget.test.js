import test from 'node:test';
import assert from 'node:assert/strict';
import { selectRenderEntries, compactStaticInstances, FAST_TRAFFIC_BUDGET,FAST_TREE_BUDGET,FAST_PEDESTRIAN_BUDGET,TRAFFIC_BUDGET,TREE_BUDGET,PEDESTRIAN_BUDGET,isLowRenderQuality } from '../src/core/renderBudget.js';
const budget = { nearRadius: 10, nearLimit: 2, farRadius: 50, farLimit: 2 };
test('closest two get detail and the mid-distance budget is compact', () => {
  const items = [{ x: 20, z: 0 }, { x: 8, z: 0 }, { x: 0, z: 4 }, { x: 4, z: 0 }, { x: 55, z: 0 }, { x: 21, z: 0 }];
  assert.deepEqual(selectRenderEntries(items, { x: 0, z: 0 }, budget), { near: [2,3], far: [1,0] });
  // Selection is only a list of indexes; original simulation inputs survive.
  assert.deepEqual(items[0], { x: 20, z: 0 });
});
test('selection follows the camera focus and ignores invalid coordinates', () => {
  const items = [{x: 10, z: 20}, {x: 121, z: 20}, {x: NaN, z: 0}];
  assert.deepEqual(selectRenderEntries(items, { x: 120, z: 20 }, budget), { near: [1], far: [] });
  assert.deepEqual(selectRenderEntries(items, null, budget), { near: [], far: [] });
});

test('static packing preserves full transforms and colors when focus moves', () => {
  const items=[{x:0,z:0},{x:100,z:0},{x:12,z:3}];
  const matrices=Float32Array.from({length:48},(_,i)=>i+.5);
  const colors=Float32Array.from({length:9},(_,i)=>i+.25);
  const dst=new Float32Array(48), dstColors=new Float32Array(9);
  assert.equal(compactStaticInstances(items,{x:0,z:0},20,matrices,dst,colors,dstColors),2);
  assert.deepEqual(dst.slice(16,32),matrices.slice(32,48));
  assert.deepEqual(dstColors.slice(3,6),colors.slice(6,9));
  assert.equal(compactStaticInstances(items,{x:100,z:0},20,matrices,dst,colors,dstColors),1);
  assert.deepEqual(dst.slice(0,16),matrices.slice(16,32));
  assert.deepEqual(dstColors.slice(0,3),colors.slice(3,6));
});

test('performance and aerial budgets reduce rendering without deleting simulated entities',()=>{
  const people=Array.from({length:120},(_,i)=>({x:i*1.1,z:0}));
  for(const [full,fast] of [[TRAFFIC_BUDGET,FAST_TRAFFIC_BUDGET],[TREE_BUDGET,FAST_TREE_BUDGET],[PEDESTRIAN_BUDGET,FAST_PEDESTRIAN_BUDGET]]){
    const f=selectRenderEntries(people,{x:0,z:0},full),n=selectRenderEntries(people,{x:0,z:0},fast);
    assert.ok(n.near.length<f.near.length);assert.ok(n.near.length+n.far.length<f.near.length+f.far.length);
  }
  assert.equal(people.length,120);assert.equal(isLowRenderQuality('performance'),true);assert.equal(isLowRenderQuality('cinematic'),false);
});
