import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMode,modeTier,QUALITY_TIERS,pausedFrameNeeded} from '../src/core/renderMode.js';
test('auto starts balanced, fixed options select correct tiers',()=>{
  assert.equal(parseMode('unknown'),'auto');
  assert.equal(QUALITY_TIERS[modeTier('auto')].name,'balanced');
  assert.equal(QUALITY_TIERS[modeTier('cinematic')].name,'cinematic');
  assert.equal(QUALITY_TIERS[modeTier('performance')].post,false);
});
test('pause draws first frame, loads intermittently and redraws once on ready',()=>{
  const steady={dirty:false,wasPlaying:false,ready:true,lastReady:true,now:2000,lastFrame:0};
  assert.equal(pausedFrameNeeded(steady),false);
  assert.equal(pausedFrameNeeded({...steady,dirty:true}),true);
  assert.equal(pausedFrameNeeded({...steady,wasPlaying:true}),true);
  assert.equal(pausedFrameNeeded({...steady,ready:false,now:300}),false);
  assert.equal(pausedFrameNeeded({...steady,ready:false,now:700}),true);
  assert.equal(pausedFrameNeeded({...steady,lastReady:false}),true);
});
