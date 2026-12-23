import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AXLES, WHEEL_RADIUS, createVehicleVisualState, updateVehicleVisualState } from '../src/cars/vehicleVisualState.js';

test('wheel layout fits the collision footprint, axle radius is above ground', () => {
  assert.equal(AXLES.length, 4);
  assert.equal(AXLES.filter(w => w.front).length, 2);
  assert.ok(AXLES.every(w => Math.abs(w.x) + .132 < 1.05 && Math.abs(w.z) + WHEEL_RADIUS < 2.4));
});
test('wheels spin by travelled distance and reverse direction', () => {
  const s = createVehicleVisualState();
  updateVehicleVisualState(s, 3.6, { dt: .1 });
  assert.ok(Math.abs(s.rotation - 1) < 1e-10);
  updateVehicleVisualState(s, -3.6, { dt: .1 });
  assert.ok(Math.abs(s.rotation) < 1e-10);
});
test('steering is damped, opposite to input convention, and less at speed', () => {
  const slow = createVehicleVisualState(), fast = createVehicleVisualState();
  updateVehicleVisualState(slow, 2, { dt: .1, steer: 1 });
  updateVehicleVisualState(fast, 25, { dt: .1, steer: 1 });
  assert.ok(slow.steer < fast.steer && fast.steer < 0);
  updateVehicleVisualState(slow, 2, { dt: .1, steer: 0 });
  assert.ok(slow.steer > -.47 && slow.steer < 0);
});
test('brake lamps respond to braking and fade when released', () => {
  const s = createVehicleVisualState();
  updateVehicleVisualState(s, 10, { dt: .1, brake: true });
  assert.ok(s.brake > .5);
  const lit = s.brake;
  updateVehicleVisualState(s, 10, { dt: .1 });
  assert.ok(s.brake < lit);
});
test('invalid and paused frame updates leave state unchanged', () => {
  const s = createVehicleVisualState();
  updateVehicleVisualState(s, 10, { dt: 0, steer: 1, brake: true });
  updateVehicleVisualState(s, NaN, { dt: .1 });
  assert.deepEqual(s, createVehicleVisualState());
});
