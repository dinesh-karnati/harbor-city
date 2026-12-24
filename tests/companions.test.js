import test from 'node:test';import assert from 'node:assert/strict';
import {createCompanions} from '../src/player/companions.js';
import {createCompanionView} from '../src/player/companionView.js';
import * as THREE from 'three';
const clear=(x,y,z,dx,dy,dz,d)=>d;
test('summon exactly three visible support robots, follow ground and flight, recall',()=>{
  const s=createCompanions(),hero={x:0,y:0,z:0,yaw:0};
  assert.equal(s.toggle(hero),true);assert.equal(s.state.units.length,3);
  hero.y=30;hero.x=10;for(let i=0;i<100;i++)s.update(.05,hero,0,clear);
  assert.ok(s.state.units.every(u=>u.y>30&&u.x>5&&u.x<15));
  assert.equal(s.toggle(hero),false);assert.equal(s.state.units.length,0);
});
test('defensive pulses only select hostile drones with clear scenery and consume finite charge',()=>{
  const s=createCompanions(),hero={x:0,y:0,z:0,yaw:0};s.toggle(hero);
  const drone={x:4,y:3,z:3,health:60};
  assert.equal(s.update(.03,hero,0,()=>0,[drone]),null);
  assert.equal(s.update(.03,hero,0,clear,[]),null);
  const event=s.update(.03,hero,0,clear,[drone]);assert.equal(event.target,drone);assert.ok(s.state.charge<100);
  assert.equal(s.update(.03,hero,0,clear,[drone]),null);
});
test('shield consumes charge and has a cooldown, then recharges when recalled',()=>{
  const s=createCompanions(),hero={x:0,y:0,z:0,yaw:0};
  assert.equal(s.shieldHit(),false);s.toggle(hero);assert.equal(s.shieldHit(),true);assert.equal(s.shieldHit(),false);
  assert.equal(s.state.charge,80);s.toggle(hero);s.update(2,hero,0,clear);assert.equal(s.state.charge,100);
});
test('original robots render four merged material groups and hide when recalled',()=>{
  const scene=new THREE.Scene(), view=createCompanionView(scene),s=createCompanions(),hero={x:0,z:0,y:0,yaw:0};
  s.toggle(hero);view.update(s.state,hero);assert.ok(scene.children.slice(0,3).every(o=>o.visible&&o.children.length===4&&o.children.every(m=>m.geometry?.attributes.position)));
  s.toggle(hero);view.update(s.state,hero);assert.ok(scene.children.slice(0,3).every(o=>!o.visible));
});
