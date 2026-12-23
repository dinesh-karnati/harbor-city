import test from 'node:test';
import assert from 'node:assert/strict';
import { createDelivery, deliveryPoints, REACH } from '../src/world/delivery.js';
import { engineTone } from '../src/core/sound.js';

const points = [{ x: 0, z: 40 }, { x: 0, z: 150 }, { x: 0, z: 0 }];
const start = { x: 0, z: 0 };
const make = () => createDelivery(points, () => 0);

test('reaching the pickup starts a timed drop-off somewhere else', () => {
  const job = make();
  const first = job.update(0, start);
  assert.equal(first.stage, 'pickup');
  const picked = job.update(0, first.target);
  assert.equal(picked.event, 'picked');
  assert.equal(picked.stage, 'dropoff');
  assert.ok(picked.time > 20);
  assert.ok(picked.distance > REACH);
});

test('delivering in time scores points and offers a new job', () => {
  const job = make();
  const picked = job.update(0, job.update(0, start).target);
  const done = job.update(1, picked.target);
  assert.equal(done.event, 'delivered');
  assert.equal(done.stage, 'pickup');
  assert.ok(done.score > 100);
});

test('running out of time fails the job without scoring', () => {
  const job = make();
  job.update(0, job.update(0, start).target);
  const late = job.update(1000, start);
  assert.equal(late.event, 'failed');
  assert.equal(late.score, 0);
});

test('there is one delivery point per block, on its sidewalk', () => {
  assert.deepEqual(deliveryPoints([{ minX: 10, minZ: 20 }]), [{ x: 13, z: 40 }]);
});

test('the engine gets higher and louder with speed, forward or reverse', () => {
  assert.ok(engineTone(8).pitch > engineTone(0).pitch);
  assert.ok(engineTone(30).gain > engineTone(0).gain);
  assert.deepEqual(engineTone(-5), engineTone(5));
});
