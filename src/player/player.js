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
      // Original streetwear treatment, preserving the model's real face,
      // hair, folds, rig and silhouette. Use rest-pose local position (before
      // skinning) so jacket details move with the animation.
      const m = o.material.clone();
      m.roughness = 0.86;
      m.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vStreetRest;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvStreetRest = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vStreetRest;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            vec3 original = diffuseColor.rgb;
            float grey = dot(original, vec3(0.2126, 0.7152, 0.0722));
            // Quantized source mesh has normalized rest height [-1,1].
            float jacket = smoothstep(-0.21, -0.12, vStreetRest.y)
              * (1.0 - smoothstep(0.58, 0.68, vStreetRest.y));
            float folds = clamp(grey * 1.7 + 0.28, 0.35, 1.25);
            vec3 navy = vec3(0.055, 0.105, 0.21) * folds;
            float band = smoothstep(0.18, 0.20, vStreetRest.y)
              * (1.0 - smoothstep(0.275, 0.29, vStreetRest.y));
            float piping = smoothstep(0.292, 0.302, vStreetRest.y)
              * (1.0 - smoothstep(0.321, 0.331, vStreetRest.y));
            vec3 fabric = mix(navy, vec3(0.85, 0.09, 0.28) * folds, band);
            fabric = mix(fabric, vec3(0.18, 0.80, 0.75) * folds, piping);
            diffuseColor.rgb = mix(original, fabric, jacket);
          `);
      };
      m.customProgramCacheKey = () => 'harbor-afterglow-streetwear-v1';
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
