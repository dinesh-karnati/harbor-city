// Shared, local WebP assets. Vite's relative base keeps GitHub Pages working.
import * as THREE from 'three';

const cache = new Map();
export const assetUrl = (file) => import.meta.env.BASE_URL + 'assets/harbor/' + file;
export function texture(file, { repeat = true } = {}) {
  if (cache.has(file)) return cache.get(file);
  const map = new THREE.TextureLoader().load(assetUrl(file));
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.anisotropy = 4;
  cache.set(file, map);
  return map;
}
