import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld } from '../src/core/collision.js';
import { createLayout, addStaticColliders, groundHeight } from '../src/world/layout.js';
import { createMarketLayout, MARKET_HEIGHT } from '../src/world/marketLayout.js';
import { createWalker } from '../src/player/movement.js';
import { createTraversalSpace } from '../src/player/traversalSpace.js';
import { stepTraversal, resetTraversal, MAX_ALTITUDE } from '../src/player/traversal.js';
import { createSkyTrial, createSkyCourse } from '../src/world/skyTrial.js';
import { createDelivery } from '../src/world/delivery.js';
const layout=createLayout(), market=createMarketLayout(layout.blocks);
const world=new CollisionWorld();addStaticColliders(world,layout);
const space=createTraversalSpace(world,layout,market);
const frame=1/60;
const base={forward:0,side:0,sprint:false,jump:false,ascend:false,descend:false,toggleFlight:false,climbHeld:false,grappleHeld:false,grapplePressed:false};
function step(s,command={},yaw=s.yaw,seconds=1/60,env=space) {
  for(let i=0;i<Math.round(seconds/frame);i++)stepTraversal(s,{...base,...command,toggleFlight:i===0&&Boolean(command.toggleFlight),grapplePressed:i===0&&Boolean(command.grapplePressed),jump:i===0&&Boolean(command.jump)},yaw,frame,env);
}
function walker(x,z,y=groundHeight(x,z),yaw=0){return Object.assign(resetTraversal(createWalker(x,z)),{y,yaw});}

test('G starts flight, Space climbs, shift boosts with a finite altitude cap',()=>{
  const s=walker(0,0);
  step(s,{toggleFlight:true,ascend:true},0,2);
  assert.equal(s.mode,'flight');assert.ok(s.y>15);
  step(s,{ascend:true,sprint:true},0,20);
  assert.ok(s.y<=MAX_ALTITUDE&&s.y>200);
  step(s,{sprint:true,forward:1},0,1);
  assert.ok(s.speed>25);assert.equal(s.boosting,true);
});
test('Ctrl descends from flight, lands on an actual rooftop, and permits walking there',()=>{
  const b=layout.buildings.find(b=>b.x>0&&b.x<25&&b.z>0&&b.z<25);
  const x=b.x-b.w*.26,z=b.z+b.d*.18;
  const s=walker(x,z,b.h+14);s.mode='flight';s.grounded=false;
  step(s,{descend:true},0,3);
  assert.equal(s.mode,'ground');assert.ok(s.grounded);assert.ok(Math.abs(s.y-(b.h+.35))<.06);
  const before=s.z;step(s,{forward:1},0,.3);
  assert.ok(s.z>before+.3);assert.ok(s.y>=b.h+.3);
});
test('aircraft cannot fly through a facade at low altitude, but can clear it above the roof',()=>{
  const b={x:20,z:0,w:10,d:10,h:20}, cw=new CollisionWorld();cw.addBox(15,-5,25,5,20);
  const env=createTraversalSpace(cw,{buildings:[b]},{steps:[],solids:[]});
  const s=walker(11,0,5,Math.PI/2);s.mode='flight';s.grounded=false;
  step(s,{forward:1,sprint:true},Math.PI/2,1,env);
  assert.ok(s.x<15,'must not enter the building');
  s.y=24;step(s,{forward:1,sprint:true},Math.PI/2,1,env);
  assert.ok(s.x>25,'can pass over the roof');
});
test('hold C and W to ascend a wall and mantle onto the visible roof',()=>{
  const b={x:20,z:0,w:10,d:10,h:20},cw=new CollisionWorld();cw.addBox(15,-5,25,5,20);
  const env=createTraversalSpace(cw,{buildings:[b]},{steps:[],solids:[]});
  const s=walker(14.2,0,0,Math.PI/2);
  step(s,{climbHeld:true,forward:1},Math.PI/2,1,env);
  assert.equal(s.mode,'climb');assert.ok(s.y>5&&s.y<9);
  step(s,{climbHeld:true,forward:1},Math.PI/2,2.1,env);
  assert.equal(s.mode,'ground');assert.ok(s.y>=20.3);assert.ok(s.x>15);
});
test('walk up all three market risers from a sidewalk, then walk off again',()=>{
  const s=walker(market.center.x,market.center.z-20.3);
  const sampled=[];
  for(let i=0;i<90;i++){step(s,{forward:1},0);sampled.push(s.y);}
  assert.ok(sampled.some(y=>Math.abs(y-.36)<.04));assert.ok(sampled.some(y=>Math.abs(y-.57)<.04));
  assert.ok(Math.abs(s.y-MARKET_HEIGHT)<.04);assert.ok(s.z>market.center.z-17);assert.equal(s.mode,'ground');
  step(s,{forward:-1},0,2.5);
  assert.ok(s.y<.35);
});
test('energy tether attaches only to a visible forward roof, pulls and releases with momentum',()=>{
  const b={x:20,z:0,w:10,d:10,h:30},cw=new CollisionWorld();cw.addBox(15,-5,25,5,30);
  const env=createTraversalSpace(cw,{buildings:[b]},{steps:[],solids:[]});
  const s=walker(0,0,1,Math.PI/2);
  const target=env.anchor(s.x,s.y,s.z,s.yaw);assert.ok(target);
  step(s,{grapplePressed:true,grappleHeld:true,forward:1},Math.PI/2,.43,env);
  assert.equal(s.mode,'swing');assert.ok(s.y>1);assert.ok(s.x>2&&s.x<15);
  const d=Math.hypot(s.x-s.anchor.x,s.y+1.2-s.anchor.y,s.z-s.anchor.z);
  assert.ok(d<=s.rope+.15,'rope constrains the player');
  step(s,{},Math.PI/2,.25,env);assert.equal(s.mode,'glide');assert.equal(s.anchor,null);
  assert.ok(Math.hypot(s.vx,s.vz)>1);
});
test('flight cancellation glides to ground and does not snap altitude',()=>{
  const s=walker(0,0,20);s.mode='flight';s.grounded=false;
  step(s,{toggleFlight:true},0,.2);assert.equal(s.mode,'glide');assert.ok(s.y>18);
  step(s,{},0,3);assert.equal(s.mode,'ground');assert.equal(s.grounded,true);assert.ok(s.y<.2);
});
test('skyline trial requires 3D proximity to each ring, records finish time and resets',()=>{
  const points=createSkyCourse(layout,market.center),trial=createSkyTrial(points);
  const p=points[0];assert.equal(trial.update(1,{x:p.x,z:p.z,y:0}),null);assert.equal(trial.state.index,0);
  for(const t of points){trial.update(1,{x:t.x,z:t.z,y:t.y-1.1});}
  assert.equal(trial.state.finished,true);assert.ok(trial.state.best>0);trial.reset();assert.equal(trial.state.index,0);assert.ok(trial.state.best>0);
});
test('no delivery is completed while flying high above a parcel',()=>{
  const d=createDelivery([{x:0,z:0},{x:80,z:0},{x:150,z:0}],()=>0);
  d.update(0,{x:0,z:0,y:50});const target=d.state.target;
  assert.equal(d.update(0,{...target,y:30}).event,null);
  assert.equal(d.update(0,{...target,y:0}).event,'picked');
});

test('Z dash creates a brief controlled burst, respects cooldown and wall collision',()=>{
  const b={x:20,z:0,w:10,d:10,h:20}, cw=new CollisionWorld();cw.addBox(15,-5,25,5,20);
  const env=createTraversalSpace(cw,{buildings:[b]},{steps:[],solids:[]});
  const s=walker(8,0,3,Math.PI/2);s.mode='flight';s.grounded=false;
  stepTraversal(s,{...base,dash:true},Math.PI/2,1/60,env);
  assert.ok(s.dashTime>0&&s.dashCooldown>0);
  assert.ok(s.vx>40);
  step(s,{forward:1},Math.PI/2,.5,env);
  assert.ok(s.x<15,'dash must not tunnel through the wall');
  assert.ok(s.dashCooldown>0);
});
