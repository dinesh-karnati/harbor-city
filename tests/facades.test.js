import test from 'node:test';
import assert from 'node:assert/strict';
import { facadeRepeatCounts, FACADE_STYLES } from '../src/world/facadeGrid.js';

test('four facade families use integer repeats on each local face; no partial corner tiles', () => {
  for(let style=0;style<FACADE_STYLES.length;style++){
    for(const dims of [{sx:5.3,sy:9,sz:14.8},{sx:16.7,sy:54.9,sz:13.5},{sx:39.2,sy:17.3,sz:6.9}]){
      const counts=facadeRepeatCounts(dims,style);
      assert.equal(counts.length,3);
      assert.ok(counts.every(n=>Number.isInteger(n)&&n>=1));
    }
  }
});
test('repeat counts depend on the footprint and height, not world coordinates', () => {
  const a={sx:23,sy:48,sz:11,x:0,z:0};
  assert.deepEqual(facadeRepeatCounts(a,0),facadeRepeatCounts({...a,x:143,z:-53},0));
  assert.deepEqual(facadeRepeatCounts(a,0),[2,4,1]);
});
