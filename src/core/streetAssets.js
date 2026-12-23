// Meshopt- and Basis-compressed local assets. One loader and cache for the city.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { assetUrl, trackVisualAsset } from './textures.js';

let loader;
const cache = new Map();
export function initStreetAssets(renderer) {
  const ktx = new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL + 'vendor/basis/')
    .setWorkerLimit(2).detectSupport(renderer);
  loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx);
}

export function loadStreetAsset(name) {
  if (!cache.has(name)) {
    const done = trackVisualAsset();
    cache.set(name, loader.loadAsync(assetUrl('street-life/' + name + '.glb')).finally(done));
  }
  return cache.get(name);
}
