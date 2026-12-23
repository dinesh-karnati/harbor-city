import test from 'node:test';
import assert from 'node:assert/strict';
import { animationRate } from '../src/player/animationRate.js';
test('walk clip rate stays bounded at idle, walk, sprint and high speed', () => {
  assert.equal(animationRate(0), 0.55);
  assert.equal(animationRate(2.2), 1);
  assert.ok(animationRate(5) > 1);
  assert.equal(animationRate(10), 2.35);
  assert.equal(animationRate(100), 2.35);
});
