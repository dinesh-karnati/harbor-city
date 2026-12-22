import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld } from '../src/core/collision.js';
import { stepCar, carCircles, MAX_SPEED } from '../src/cars/carPhysics.js';
import { createGarage } from '../src/cars/garage.js';

const car = () => ({ x: 0, z: 0, yaw: 0, speed: 0 });
const none = { throttle: 0, steer: 0, brake: false };
const run = (c, input, seconds, world = new CollisionWorld(), obstacles = []) => {
  for (let t = 0; t < seconds; t += 1 / 60) stepCar(c, input, 1 / 60, world, obstacles);
  return c;
};

test('W accelerates up to a limit, space stops the car', () => {
  const c = run(car(), { ...none, throttle: 1 }, 8);
  assert.ok(c.speed > 15 && c.speed <= MAX_SPEED);
  run(c, { ...none, brake: true }, 1.5);
  assert.equal(c.speed, 0);
});

test('S reverses', () => {
  assert.ok(run(car(), { ...none, throttle: -1 }, 2).z < -3);
});

test('D turns right, which is -x when facing +z', () => {
  assert.ok(run(car(), { ...none, throttle: 1, steer: 1 }, 1.5).x < -1);
});

test('the nose never passes through a wall at full speed', () => {
  const world = new CollisionWorld();
  world.addBox(-20, 30, 20, 40);
  const c = car();
  c.speed = MAX_SPEED;
  run(c, { ...none, throttle: 1 }, 3, world);
  assert.ok(Math.max(...carCircles(c).map((k) => k.z + k.r)) <= 30.05);
});

test('garage finds the car beside you and picks a free exit', () => {
  const garage = createGarage();
  const c = garage.add(car());
  assert.equal(garage.nearest(2.5, 0), c);
  assert.equal(garage.nearest(9, 0), null);
  const world = new CollisionWorld();
  world.addBox(1.2, -5, 6, 5); // wall on the driver side
  const spot = garage.exitSpot(c, world);
  assert.ok(spot && spot.x < 0);
});
