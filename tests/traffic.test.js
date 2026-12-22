import test from 'node:test';
import assert from 'node:assert/strict';
import { createDriver, stepDriver, exits } from '../src/cars/traffic.js';
import { signalAt, CYCLE } from '../src/world/signalCycle.js';
import { walkPoint, LOOP, INSET } from '../src/npc/walkPath.js';
import { roadLine, BLOCKS, BLOCK } from '../src/config.js';
import { makeRandom, createLayout, addStaticColliders } from '../src/world/layout.js';
import { CollisionWorld } from '../src/core/collision.js';

const green = () => 'green';
const run = (d, seconds, signal = green, solid = [], traffic = [], random = makeRandom(1)) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepDriver(d, 1 / 60, signal, solid, traffic, random);
  return d;
};

test('the two axes are never green together', () => {
  for (let t = 0; t < CYCLE; t += 0.25) assert.ok(signalAt(t, 'x') === 'red' || signalAt(t, 'z') === 'red');
});

test('a driver stops before the crosswalk on red', () => {
  const d = run(createDriver([0, 0], [1, 0]), 12, () => 'red');
  assert.equal(d.speed, 0);
  assert.ok(d.x < roadLine(1) - 11, `x=${d.x}`);
});

test('a driver stops for someone standing in the lane', () => {
  const d = createDriver([0, 0], [1, 0]);
  const person = { x: d.x + 20, z: d.z, r: 0.5 };
  run(d, 8, green, [person]);
  assert.equal(d.speed, 0);
  assert.ok(d.x < person.x - 2.4);
});

test('drivers stay on the road grid for ten minutes', () => {
  const d = createDriver([3, 3], [0, 1]);
  const random = makeRandom(5);
  for (let t = 0; t < 600; t += 1 / 30) {
    stepDriver(d, 1 / 30, green, [], [], random);
    assert.ok(Math.abs(d.x) <= roadLine(BLOCKS) + 4 && Math.abs(d.z) <= roadLine(BLOCKS) + 4);
  }
});

test('corners of the grid always have a way out', () => {
  assert.ok(exits([1, 0], [-1, 0]).length >= 1);
});

test('every sidewalk loop is clear of trees, lamps and buildings', () => {
  const layout = createLayout();
  const world = new CollisionWorld();
  addStaticColliders(world, layout);
  for (const block of layout.blocks.filter((b) => !b.park)) {
    for (let s = 0; s < LOOP; s += 0.5) {
      const p = walkPoint(block, s);
      assert.equal(world.resolve(p.x, p.z, 0.35).hit, false, `hit at ${p.x},${p.z}`);
      assert.ok(p.x >= block.minX + INSET - 1e-6 && p.x <= block.minX + BLOCK - INSET + 1e-6);
    }
  }
});

test('spawn is clear and next to a car', () => {
  const layout = createLayout();
  const world = new CollisionWorld();
  addStaticColliders(world, layout);
  assert.equal(world.resolve(layout.spawn.x, layout.spawn.z, 0.4).hit, false);
  assert.ok(Math.hypot(layout.spawn.x - layout.parked[0].x, layout.spawn.z - layout.parked[0].z) < 4);
});
