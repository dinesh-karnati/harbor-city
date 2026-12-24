import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../public/assets/harbor/street-life/', import.meta.url);
const files = readdirSync(dir).filter(file => file.endsWith('.glb') && file!=='sentinel-components.glb' && !/^hero-(kai|rin)\.glb$/.test(file) && !/^market-(walker|food-cart)\.glb$/.test(file));
test('new assets are compressed, licensed GLBs within the streaming budget', () => {
  assert.equal(files.length, 9);
  let total = 0;
  for (const file of files) {
    const buffer = readFileSync(new URL(file, dir));
    assert.equal(buffer.toString('ascii', 0, 4), 'glTF');
    assert.ok(buffer.length < 700_000, file);
    total += buffer.length;
    const doc = JSON.parse(buffer.toString('utf8', 20, 20 + buffer.readUInt32LE(12)));
    assert.match(doc.asset.copyright, /CC0/);
    assert.ok(doc.extensionsUsed.includes('EXT_meshopt_compression'));
    assert.ok(doc.extensionsUsed.includes('KHR_texture_basisu'));
    if (/hero-walker|hiker|dog-walker|road-worker/.test(file)) {
      assert.ok(doc.skins.length);
      assert.ok(doc.animations.some(clip => clip.name === 'walk'));
      assert.ok(doc.animations.some(clip => clip.name === 'idle'));
    }
  }
  assert.ok(total < 2_600_000);
});

test('market adds two pinned, compressed CC0 models without expanding the base asset budget',()=>{
  const names=['market-walker.glb','market-food-cart.glb'];
  for(const file of names){
    const b=readFileSync(new URL(file,dir));
    assert.ok(b.length<260_000);
    const j=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
    assert.match(j.asset.copyright,/CC0/);
    assert.ok(j.extensionsUsed.includes('EXT_meshopt_compression'));
    if(file.includes('walker'))assert.ok(j.skins.length&&j.animations.some(a=>a.name==='walk'));
  }
});
