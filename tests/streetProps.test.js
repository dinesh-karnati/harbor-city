import test from 'node:test';
import assert from 'node:assert/strict';
import { createLayout, addStaticColliders } from '../src/world/layout.js';
import { createStreetProps, ALL_STREET_NAMES } from '../src/world/streetProps.js';
import { CollisionWorld } from '../src/core/collision.js';
import { LOOP, walkPoint } from '../src/npc/walkPath.js';

test('every prop fixture collides with players', () => {
  const layout=createLayout(), world=new CollisionWorld();
  addStaticColliders(world,layout);
  const props=createStreetProps(layout.blocks);
  for(const prop of [...props.benches,...props.bins,...props.signs]) assert.ok(world.resolve(prop.x,prop.z,0.4).hit);
});
test('props leave the pedestrian loop open throughout the city', () => {
  const layout=createLayout(),world=new CollisionWorld();
  addStaticColliders(world,layout);
  for(const block of layout.blocks) for(let d=0;d<LOOP;d+=0.2) {
    const p=walkPoint(block,d);
    assert.equal(world.resolve(p.x,p.z,0.4).hit,false,JSON.stringify({i:block.i,j:block.j,d}));
  }
});
test('cross streets have different consistent original names', () => {
  assert.equal(new Set(ALL_STREET_NAMES).size,14);
  const props=createStreetProps(createLayout().blocks);
  assert.equal(new Set(props.signs.map(s=>s.avenue)).size,6);
  assert.equal(new Set(props.signs.map(s=>s.street)).size,6);
  for(const sign of props.signs) assert.notEqual(sign.avenue,sign.street);
});
