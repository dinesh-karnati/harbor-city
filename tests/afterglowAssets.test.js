import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { FloatType } from 'three';

const root = new URL('../public/assets/harbor/afterglow/', import.meta.url);
test('scanned surface textures are valid WebP within the incremental asset budget', () => {
  const files = readdirSync(root);
  assert.deepEqual(files.sort(), ['pavement-color.webp','pavement-normal.webp','pavement-roughness.webp','road-color.webp','road-normal.webp','road-roughness.webp','sunset-reflections.hdr']);
  let bytes = 0;
  for (const name of files) {
    const data=readFileSync(new URL(name,root)); bytes+=data.length;
    if (name.endsWith('.webp')) {
      assert.equal(data.toString('ascii',0,4),'RIFF');
      assert.equal(data.toString('ascii',8,12),'WEBP');
    }
  }
  assert.ok(bytes<1_300_000, `Additional asset budget: ${bytes} bytes`);
});
test('reflection image is a genuine HDR panorama retaining values above white', () => {
  const bytes=readFileSync(new URL('sunset-reflections.hdr',root));
  const parsed=new HDRLoader().setDataType(FloatType).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
  assert.equal(parsed.width,512);
  assert.equal(parsed.height,256);
  assert.ok(parsed.data.some(v=>v>4));
});
