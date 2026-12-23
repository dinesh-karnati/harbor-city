import test from 'node:test';
import assert from 'node:assert/strict';
import { createRollState, rollWheels, TRAFFIC_WHEEL_RADIUS } from '../src/cars/trafficWheels.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('wheels roll forward by the distance driven', () => {
  const s = createRollState();
  rollWheels(s, { x: 0, z: 0, yaw: 0 });
  rollWheels(s, { x: 0, z: 0.42, yaw: 0 });
  close(s.spin, 0.42 / TRAFFIC_WHEEL_RADIUS);
});

test('wheels roll backward when reversing', () => {
  const s = createRollState();
  rollWheels(s, { x: 0, z: 0, yaw: 0 });
  rollWheels(s, { x: 0, z: -0.21, yaw: 0 });
  close(s.spin, -0.5);
});

test('front wheels turn toward the direction the car turns', () => {
  const s = createRollState();
  rollWheels(s, { x: 0, z: 0, yaw: 0 });
  rollWheels(s, { x: 0, z: 0.5, yaw: 0.05 });
  assert.ok(s.steer > 0);
});

test('a parked or respawned car does not spin its wheels', () => {
  const s = createRollState();
  rollWheels(s, { x: 0, z: 0, yaw: 0 });
  rollWheels(s, { x: 0, z: 0, yaw: 0 });
  rollWheels(s, { x: 40, z: 40, yaw: 0 });
  close(s.spin, 0);
});
