// The rendering budget is independent of the gameplay simulation.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createFpsSampler, createQualityPolicy } from './qualityPolicy.js';
import { visualAssetsReady } from './textures.js';

// Soft shadows and HDR bloom are available in cinematic mode. On slower
// devices we progressively reduce pixel cost, then skip the extra passes.
export function createVisuals(renderer, scene, camera) {
  const requested = new URLSearchParams(location.search).get('quality');
  const forced = ['cinematic', 'performance'].includes(requested) ? requested : null;
  const tiers = [
    { name: 'cinematic', scale: 1, shadows: true, bloom: true },
    { name: 'balanced', scale: 0.8, shadows: true, bloom: false },
    { name: 'fast', scale: 0.6, shadows: true, bloom: false },
    { name: 'performance', scale: 0.45, shadows: false, bloom: false },
    { name: 'minimum', scale: 0.3, shadows: false, bloom: false },
  ];
  let tier = forced === 'cinematic' ? 0 : forced === 'performance' ? 3 : 0;
  let composer = null;
  const policy = createQualityPolicy({ tiers: tiers.length, initial: tier });
  const sampler = createFpsSampler();
  let shadowFrame = 0;
  document.addEventListener('visibilitychange', () => { sampler.reset(); policy.resetStreak(); });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  // Count the entire scene, shadow and compositor work, not just the last
  // full-screen output pass (which previously reported one draw call).
  renderer.info.autoReset = false;
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  renderer.domElement.dataset.gpuRenderer = debug
    ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
    : gl.getParameter(gl.RENDERER);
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
  // Static repeating fine detail can opt into distance compaction.
  // Collect once: creation of the static city is synchronous and complete.
  const staticBudgetUpdates = [];
  scene.traverse(object => {
    if (object.userData.updateRenderBudget) staticBudgetUpdates.push(object.userData.updateRenderBudget);
  });
  apply();
  return {
    resize,
    render(now, playing = true) {
      if (document.hidden) { sampler.reset(); policy.resetStreak(); return null; }
      for (const update of staticBudgetUpdates) update(camera.position);
      renderer.info.reset();
      const q = tiers[tier];
      // Shadow refresh is amortized instead of redrawing the entire shadow
      // scene at 60 Hz. Dynamic objects still cast moving shadows.
      renderer.shadowMap.needsUpdate = q.shadows && shadowFrame++ % 4 === 0;
      if (q.bloom) composer.render(); else renderer.render(scene, camera);
      const eligible = playing && !document.hidden && visualAssetsReady();
      if (!eligible) { policy.resetStreak(); delete renderer.domElement.dataset.measuredFps; }
      const fps = sampler.frame(now, eligible);
      if (fps !== null) {
        renderer.domElement.dataset.measuredFps = fps.toFixed(1);
        renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls);
        renderer.domElement.dataset.triangles = String(renderer.info.render.triangles);
        if (!forced && policy.record(fps)) {
          tier = policy.tier;
          apply();
          sampler.reset(); // Ignore quality-transition and shader warm-up frames.
        }
      }
      return eligible ? fps : null;
    },
  };
}
