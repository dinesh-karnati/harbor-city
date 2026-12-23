import test from 'node:test';
import assert from 'node:assert/strict';
import { createFpsSampler, createQualityPolicy } from '../src/core/qualityPolicy.js';

test('FPS sampler ignores the loading period and requires fresh warmup after visibility changes', () => {
  const sample = createFpsSampler({warmupMs: 1000, sampleMs: 1000});
  assert.equal(sample.frame(0, false), null);
  assert.equal(sample.frame(9000, false), null);
  assert.equal(sample.frame(10000), null);
  assert.equal(sample.frame(10999), null);
  assert.equal(sample.frame(11000), null);
  let fps;
  for(let i=1; i<=60; i++) fps=sample.frame(11000+i*1000/60);
  assert.ok(fps>59 && fps<61);
  sample.frame(13000,false);
  assert.equal(sample.frame(80000),null);
  assert.equal(sample.frame(80999),null);
});
test('one bad FPS sample is insufficient; lower after consecutive readings only', () => {
  const policy = createQualityPolicy();
  assert.equal(policy.record(14),false);
  assert.equal(policy.record(60),false);
  assert.equal(policy.record(40),false);
  assert.equal(policy.record(39),false);
  assert.equal(policy.record(49),true);
  assert.equal(policy.tier,1);
});
test('recovery raises the quality after several consecutive healthy readings', () => {
  const policy=createQualityPolicy({initial:2});
  for(const fps of [60,60,56,60,60,60]) assert.equal(policy.record(fps),false);
  assert.equal(policy.record(60),true);
  assert.equal(policy.tier,1);
  policy.resetStreak();
  for(let i=0;i<4;i++) policy.record(60);
  assert.equal(policy.tier,0);
});
