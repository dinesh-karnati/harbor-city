import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('precision car is untextured, budgeted, forward-facing and fits the game footprint', () => {
  const glb = readFileSync(new URL('../public/assets/harbor/precision-coupe.glb', import.meta.url));
  assert.equal(glb.subarray(0, 4).toString(), 'glTF');
  assert.ok(glb.length < 1_000_000);
  const doc = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  assert.equal(doc.images?.length || 0, 0);
  const primitives = doc.meshes.flatMap(mesh => mesh.primitives);
  const tri = primitives.reduce((n, p) => n + doc.accessors[p.indices].count / 3, 0);
  assert.ok(tri < 30_000 && primitives.length <= 18);
  const extents = primitives.map(p => doc.accessors[p.attributes.POSITION]);
  assert.ok(extents.every(p => p.min[0] > -1.05 && p.max[0] < 1.05));
  assert.ok(extents.every(p => p.min[2] > -2.21 && p.max[2] < 2.21));
  const lamp = name => primitives.find(p => doc.materials[p.material].name === name);
  assert.ok(doc.accessors[lamp('HarborHeadlamp').attributes.POSITION].min[2] > 0);
  assert.ok(doc.accessors[lamp('HarborTaillamp').attributes.POSITION].max[2] < 0);
  assert.ok(doc.nodes.every(n => !/license plate|emblem|logo/i.test(n.name || '')));
});
