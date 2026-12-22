import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld } from '../src/core/collision.js';
import { createWalker, stepWalker, RADIUS } from '../src/player/movement.js';
import { createFollowCamera } from '../src/player/followCamera.js';

const flat = () => 0;
const idle = { forward: 0, side: 0, sprint: false, jump: false };
const run = (s, input, seconds, world = new CollisionWorld(), movers = []) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepWalker(s, input, 0, 1 / 60, world, flat, movers);
  return s;
};

test('W walks forward, shift is faster', () => {
  const walk = run(createWalker(0, 0), { ...idle, forward: 1 }, 1);
  const sprint = run(createWalker(0, 0), { ...idle, forward: 1, sprint: true }, 1);
  assert.ok(walk.z > 4.5 && sprint.z > walk.z * 1.8);
});

test('D moves to screen right (-x when facing +z)', () => {
  assert.ok(run(createWalker(0, 0), { ...idle, side: 1 }, 1).x < -4);
});

test('a wall stops the player, even when sprinting', () => {
  const world = new CollisionWorld();
  world.addBox(-5, 3, 5, 8);
  const s = run(createWalker(0, 0), { ...idle, forward: 1, sprint: true }, 2, world);
  assert.ok(s.z <= 3 - RADIUS + 1e-6);
});

test('a moving obstacle cannot push the player into a wall', () => {
  const world = new CollisionWorld();
  world.addBox(-5, 3, 5, 8);
  const s = run(createWalker(0, 2.5), idle, 0.5, world, [{ x: 0, z: 2, r: 1 }]);
  assert.ok(s.z <= 3 - RADIUS + 1e-6);
});

test('jump leaves the ground and lands again', () => {
  const s = createWalker(0, 0);
  run(s, { ...idle, jump: true }, 0.2);
  assert.ok(s.y > 0.8 && !s.grounded);
  run(s, idle, 1);
  assert.ok(s.y === 0 && s.grounded);
});

test('camera stays in front of a wall behind the player', () => {
  const world = new CollisionWorld();
  world.addBox(-10, -6, 10, -3, 20);
  const camera = { position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, lookAt() {} };
  createFollowCamera(camera, world, 0).update({ x: 0, y: 0, z: 0 }, 1.6, 6, 1 / 60);
  assert.ok(camera.position.z > -3, `camera z=${camera.position.z}`);
});

test('camera can follow a car, which has no height of its own', () => {
  const camera = { position: { set(x, y, z) { Object.assign(this, { x, y, z }); } }, lookAt() {} };
  createFollowCamera(camera, new CollisionWorld()).update({ x: 3, z: 4 }, 1.8, 9, 1 / 60);
  assert.ok(Object.values(camera.position).filter((v) => typeof v === 'number').every(Number.isFinite));
});
