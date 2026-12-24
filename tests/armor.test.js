import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createArmorRig, armorCompanionTemplate } from '../src/player/armor.js';
import { posePoweredCharacter } from '../src/player/powerPose.js';
test('Sentinel uses adjusted, attributed components with its own helmet and core', async()=>{
  const data=readFileSync(new URL('../public/assets/harbor/street-life/sentinel-components.glb',import.meta.url));
  const doc=JSON.parse(data.toString('utf8',20,20+data.readUInt32LE(12)));
  assert.match(doc.asset.copyright,/AEGIS by Mnilax/);
  assert.ok(doc.nodes.every(n=>!n.name.startsWith('head__')&&!n.name.startsWith('spine__core__')));
  assert.ok(data.length<1_200_000);
  assert.match(readFileSync(new URL('../public/assets/harbor/AEGIS-LICENSE.txt',import.meta.url),'utf8'),/AEGIS Attribution License/);
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const rig=await createArmorRig(scene);
  rig.update(0,false);
  const b=new THREE.Box3().setFromObject(rig.character);
  assert.ok(b.min.y>-.03 && b.max.y>1.75 && b.max.y<1.95);
  let meshes=0;rig.character.traverse(o=>{if(o.isMesh)meshes++});
  assert.ok(meshes>20 && meshes<45);
  for(const mode of ['flight','climb','swing','ground']){
    rig.update(.016,true);
    posePoweredCharacter(rig.character,{mode,yaw:0,vx:5,vz:10,x:0,y:0,z:0,anchor:{x:3,y:7,z:4}},.016);
    rig.character.traverse(o=>assert.ok(o.quaternion.toArray().every(Number.isFinite)));
  }
  const batches=await armorCompanionTemplate();
  assert.ok(batches.length>=3&&batches.length<=7);
});
