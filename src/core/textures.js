// Shared, local WebP assets. Vite's relative base keeps GitHub Pages working.
import * as THREE from 'three';

const cache = new Map();
let outstanding = 0;
export function trackVisualAsset() {
  outstanding++;
  let done = false;
  return () => { if (!done) { done = true; outstanding--; } };
}
export const visualAssetsReady = () => outstanding === 0;
export const assetUrl = (file) => import.meta.env.BASE_URL + 'assets/harbor/' + file;
export function texture(file, { repeat = true, colorSpace = THREE.SRGBColorSpace } = {}) {
  if (cache.has(file)) return cache.get(file);
  const finished = trackVisualAsset();
  const map = new THREE.TextureLoader().load(assetUrl(file), finished, undefined, finished);
  map.colorSpace = colorSpace;
  map.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  cache.set(file, map);
  return map;
}
