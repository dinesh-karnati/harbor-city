import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAST, characterKey } from '../src/player/characters.js';
test('character selection accepts only the known cast',()=>{
  assert.equal(characterKey('rin'),'rin');
  assert.equal(characterKey('kai'),'kai');
  for (const invalid of [null,'','__proto__','constructor','other']) assert.equal(characterKey(invalid),'kai');
});
for(const [key, profile] of Object.entries(CAST).filter(([,p])=>p.kind!=='armor')){
  test(key+' uses a compact, genuinely skinned and animated 3D model',()=>{
    const buf=readFileSync(new URL('../public/assets/harbor/street-life/'+profile.asset+'.glb',import.meta.url));
    assert.equal(buf.toString('ascii',0,4),'glTF');
    assert.ok(buf.length<2_100_000);
    const jsonLength=buf.readUInt32LE(12), j=JSON.parse(buf.toString('utf8',20,20+jsonLength));
    const bytes=buf.subarray(28+jsonLength);
    assert.match(j.asset.extras.license,/vroid\.pixiv\.help/);
    assert.equal(j.asset.extras.author,'VRoid Project / pixiv Inc.');
    assert.ok(j.skins.length>=1);
    for(const m of j.materials) for(const tex of [m.normalTexture,m.occlusionTexture,m.emissiveTexture,m.pbrMetallicRoughness?.baseColorTexture,m.pbrMetallicRoughness?.metallicRoughnessTexture]){
      if(tex) assert.ok(tex.index>=0&&tex.index<j.textures.length,'material texture index must exist');
    }
    assert.ok(j.meshes.some(m=>m.extras?.targetNames?.includes('Blink')));
    assert.ok(j.animations.every(a=>a.channels.length>=20));
    assert.deepEqual(j.animations.map(a=>a.name),['idle','walk']);
    for(const name of ['upperarm_L','upperarm_R','forearm_L','forearm_R','hand_L','hand_R'])assert.ok(j.nodes.some(n=>n.name===name));
    let triangles=0,primitives=0;
    for(const mesh of j.meshes)for(const p of mesh.primitives){
      primitives++;const pos=j.accessors[p.attributes.POSITION], i=j.accessors[p.indices], v=j.bufferViews[i.bufferView];
      triangles+=i.count/3;
      const width=i.componentType===5123?2:4;
      for (let k=0;k<i.count;k++) {
        const o=(v.byteOffset??0)+(i.byteOffset??0)+k*width;
        assert.ok((width===2?bytes.readUInt16LE(o):bytes.readUInt32LE(o))<pos.count, 'index out of range');
      }
      assert.equal(j.accessors[p.attributes.WEIGHTS_0].count,pos.count);
      assert.equal(j.accessors[p.attributes.JOINTS_0].count,pos.count);
    }
    assert.ok(triangles>=20000&&triangles<35000);
    assert.ok(primitives<=20);
    for(const a of j.animations) for(const ch of a.channels){
      const sm=a.samplers[ch.sampler],t=j.accessors[sm.input],v=j.accessors[sm.output];
      assert.equal(t.count,v.count);
      const bv=j.bufferViews[v.bufferView];
      for(let i=0;i<bv.byteLength;i+=4)assert.ok(Number.isFinite(bytes.readFloatLE(bv.byteOffset+i)));
    }
  });
}
