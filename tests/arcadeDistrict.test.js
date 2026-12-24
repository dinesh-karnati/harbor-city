import test from 'node:test';
import assert from 'node:assert/strict';
import { arcadeShop, arcadeFaces } from '../src/world/arcadeLayout.js';

test('each central corner has a different original venue', () => {
  const corners = [[21,21],[-21,21],[21,-21],[-21,-21]];
  const labels = corners.map(([x,z]) => arcadeShop({x,z}).name);
  assert.equal(labels[0], 'AFTERGLOW');
  assert.equal(new Set(labels).size, 4);
});

test('facades face the intersection and remain shallow', () => {
  for (const x of [-21,21]) for (const z of [-21,21]) {
    const b={x,z,w:16,d:14};
    const [side,front]=arcadeFaces(b);
    assert.ok(Math.abs(side.x)<Math.abs(x) && Math.abs(front.z)<Math.abs(z));
    assert.ok(Math.abs(Math.sin(side.yaw)+Math.sign(x))<1e-9);
    assert.ok(Math.abs(Math.cos(front.yaw)+Math.sign(z))<1e-9);
    assert.ok(side.width<b.d && front.width<b.w);
  }
});
