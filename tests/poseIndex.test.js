import test from 'node:test';
import assert from 'node:assert/strict';
import { poseIndex, WALK_POSES } from '../src/npc/poseIndex.js';
test('crowd pose indices wrap across a stride and reserve idle', () => {
  assert.equal(poseIndex(0, false), 0);
  assert.equal(poseIndex(2 * Math.PI, false), 0);
  assert.equal(poseIndex(Math.PI, false), 4);
  assert.equal(poseIndex(-0.1, false), WALK_POSES - 1);
  assert.equal(poseIndex(1, true), WALK_POSES);
});
