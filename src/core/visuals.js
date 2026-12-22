// The rendering budget is independent of the gameplay simulation.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Soft shadows and HDR bloom are available in cinematic mode. On slower
// devices we progressively reduce pixel cost, then skip the extra passes.
export function createVisuals(renderer, scene, camera) {
  const forced = new URLSearchParams(location.search).get('quality');
  const tiers = [
    { name: 'cinematic', scale: 1, shadows: true, bloom: true },
    { name: 'balanced', scale: 0.8, shadows: true, bloom: false },
    { name: 'fast', scale: 0.6, shadows: true, bloom: false },
    { name: 'performance', scale: 0.45, shadows: false, bloom: false },
    { name: 'minimum', scale: 0.3, shadows: false, bloom: false },
  ];
  let tier = forced === 'cinematic' ? 0 : forced === 'performance' ? 3 : 0;
  let composer = null;
  let frames = 0, last = performance.now(), shadowFrame = 0;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const buildComposer = () => {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.30, 0.48, 1.12));
    composer.addPass(new OutputPass());
  };
  function resize() {
    const q = tiers[tier];
    const ratio = Math.min(devicePixelRatio, 1.25) * q.scale;
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    if (composer) {
      composer.setPixelRatio(ratio);
      composer.setSize(innerWidth, innerHeight);
    }
  }
  function apply() {
    const q = tiers[tier];
    if (q.bloom && !composer) buildComposer();
    renderer.shadowMap.enabled = q.shadows;
    renderer.shadowMap.needsUpdate = q.shadows;
    renderer.domElement.dataset.quality = q.name;
    resize();
  }
  apply();
  return {
    resize,
    render(now) {
      const q = tiers[tier];
      // Shadow refresh is amortized instead of redrawing the entire shadow
      // scene at 60 Hz. Dynamic objects still cast moving shadows.
      renderer.shadowMap.needsUpdate = q.shadows && shadowFrame++ % 4 === 0;
      if (q.bloom) composer.render(); else renderer.render(scene, camera);
      frames++;
      if (now - last > 1800) {
        const fps = frames * 1000 / (now - last);
        renderer.domElement.dataset.measuredFps = fps.toFixed(1);
        renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls);
        if (!forced && fps < 51 && tier < tiers.length - 1) { tier++; apply(); }
        frames = 0;
        last = now;
      }
    },
  };
}
