import assert from 'node:assert/strict';
import test from 'node:test';
import {createMarketLayout, MARKET_HEIGHT, MARKET_VENUES} from '../src/world/marketLayout.js';
import {createLayout} from '../src/world/layout.js';
import {CURB_HEIGHT} from '../src/config.js';
const contains=(b,x,z,pad=0)=>x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad;
test('three market rises are nested and walkable from the curb',()=>{
  const market=createMarketLayout(createLayout().blocks),{steps,block}=market;
  assert.equal(market.center.x,31);assert.equal(market.center.z,93);
  let previous=CURB_HEIGHT;
  for(let i=0;i<steps.length;i++){
    const step=steps[i];
    assert.ok(step.height-previous<=.28);
    assert.ok(step.height>previous);
    assert.ok(step.minX>block.minX&&step.maxX<block.maxX);
    assert.ok(step.minZ>block.minZ&&step.maxZ<block.maxZ);
    if(i>0){assert.ok(step.minX>steps[i-1].minX&&step.maxX<steps[i-1].maxX);}
    previous=step.height;
  }
  assert.equal(previous,MARKET_HEIGHT);
});
test('market has diverse shops, matching vendor positions and usable main aisle',()=>{
  const market=createMarketLayout(createLayout().blocks),{center,solids,stalls,people}=market;
  assert.equal(stalls.length,MARKET_VENUES.length);
  assert.equal(new Set(stalls.map(s=>s.name)).size,stalls.length);
  assert.equal(people.filter(p=>p.role==='vendor').length,stalls.length);
  assert.equal(people.filter(p=>p.role==='customer').length,8);
  // North and south gateway through the center connects over every step.
  for(let offset=-20;offset<=20;offset+=.5)
    assert.ok(!solids.some(b=>contains(b,center.x,center.z+offset,.4)));
  for(const p of people.filter(p=>p.role!=='walker'))
    assert.ok(!solids.some(b=>contains(b,p.x,p.z,.30)),p.role);
});
