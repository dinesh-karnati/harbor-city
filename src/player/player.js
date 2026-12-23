import * as THREE from 'three';
import { loadStreetAsset } from '../core/streetAssets.js';
import { createPlayerFallback } from './playerFallback.js';
import { animationRate } from './animationRate.js';

// Preserve the original gameplay root. The humanoid has real fingers, clothing,
// eyes, a skinning skeleton and in-place animation rather than rectangular limbs.
export function createPlayerModel(scene) {
  const fallback = createPlayerFallback(scene);
  const root = fallback.root;
  let mixer, idle, walk, active;
  loadStreetAsset('hero-walker').then(({ scene: character, animations }) => {
    character.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(character);
    const height = bounds.max.y - bounds.min.y;
    character.scale.setScalar(1.83 / height);
    character.position.y = -bounds.min.y * 1.83 / height;
    character.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = false;
      // Keep the model's own colours, only warmer and richer so the skin does
      // not wash out under the pale sunset light.
      const m = o.material.clone();
      m.roughness = 0.86;
      m.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
            float grey = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
            diffuseColor.rgb = max(vec3(0.0), mix(vec3(grey), diffuseColor.rgb, 1.35)) * vec3(1.06, 0.98, 0.90);
          `);
      };
      m.customProgramCacheKey = () => 'harbor-walker-warm-v1';
      o.material = m;
    });
    mixer = new THREE.AnimationMixer(character);
    idle = mixer.clipAction(THREE.AnimationClip.findByName(animations, 'idle'));
    walk = mixer.clipAction(THREE.AnimationClip.findByName(animations, 'walk'));
    active = idle.play();
    mixer.update(0);
    root.clear();
    root.add(character);
    root.userData.humanRigLoaded = true;
  }).catch(error => console.warn('Rigged player unavailable; retaining the original model.', error));

  return {
    root,
    animate(walker, dt) {
      if (!mixer) return fallback.animate(walker, dt);
      root.position.set(walker.x, walker.y, walker.z);
      root.rotation.y = walker.yaw;
      const next = walker.grounded && walker.speed > 0.15 ? walk : idle;
      if (next !== active) {
        active.fadeOut(0.16);
        active = next.reset().fadeIn(0.16).play();
      }
      walk.setEffectiveTimeScale(animationRate(walker.speed));
      mixer.update(dt);
    },
  };
}
