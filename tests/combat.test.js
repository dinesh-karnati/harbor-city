import test from 'node:test';
import assert from 'node:assert/strict';
import { createArsenal, firstHit, createVitals, createDrones, WEAPONS, MAX_DRONES } from '../src/player/combat.js';

test('nothing fires until a weapon is drawn', () => {
  const a = createArsenal();
  assert.equal(a.trigger(true), null);
  a.cycle();
  assert.equal(a.trigger(true), WEAPONS.pistol);
  assert.equal(a.state.ammo.pistol, 11);
});

test('the pistol needs a fresh press, the rifle keeps firing', () => {
  const a = createArsenal();
  a.cycle();
  a.trigger(true);
  a.update(1);
  assert.equal(a.trigger(false), null);
  a.cycle();
  assert.equal(a.trigger(false), WEAPONS.rifle);
});

test('an empty magazine reloads before it fires again', () => {
  const a = createArsenal();
  a.cycle();
  for (let i = 0; i < 12; i++) { a.trigger(true); a.update(0.5); }
  assert.equal(a.trigger(true), null);
  assert.ok(a.state.reloading > 0);
  a.update(2);
  assert.equal(a.state.ammo.pistol, 12);
});

test('a shot hits the nearest person in line, but not through a wall', () => {
  const people = [{ x: 0, z: 20, y: 0, height: 1.8, r: 0.4 }, { x: 0, z: 10, y: 0, height: 1.8, r: 0.4 }];
  const origin = { x: 0, y: 1.4, z: 0 };
  const dir = { x: 0, y: 0, z: 1 };
  assert.equal(firstHit(origin, dir, people, 100).target, people[1]);
  assert.equal(firstHit(origin, dir, people, 5), null);
  assert.equal(firstHit({ ...origin, y: 4 }, dir, people, 100), null);
});

test('health runs out, then slowly returns', () => {
  const v = createVitals();
  assert.equal(v.hurt(60), false);
  v.update(6);
  assert.ok(v.state.health > 40);
  assert.equal(v.hurt(200), true);
  assert.equal(v.state.health, 100);
});

test('drones answer an alarm, shoot when they can see you, and leave later', () => {
  const drones = createDrones(() => 0);
  for (let i = 0; i < 9; i++) drones.raiseAlarm();
  assert.equal(drones.list.length, MAX_DRONES);
  let shots = 0;
  for (let t = 0; t < 10; t += 0.1) shots += drones.update(0.1, { x: 0, z: 0 }, () => true).length;
  assert.ok(shots > 3);
  drones.update(60, { x: 0, z: 0 }, () => true);
  assert.equal(drones.list.length, 0);
});
