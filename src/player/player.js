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
      // Original midnight-violet / stone streetwear colorway. Use the bind-pose
      // model position to distinguish the fabric while preserving face/hands.
      const m = o.material.clone();
      m.roughness = 0.86;
      m.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vClothPoint;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvClothPoint = position;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vClothPoint;')
          .replace('#include <map_fragment>', `#include <map_fragment>
            vec3 c = diffuseColor.rgb;
            float chroma = max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
            // Neutral hoodie fabric gets a deep plum tint; preserve shoes,
            // hair, denim, skin and the fine wrinkles in the base texture.
            if (chroma < 0.13 && c.r > 0.09 && c.r < 0.72 &&
                abs(vClothPoint.y) > 0.18) {
              diffuseColor.rgb = mix(c, c * vec3(0.60,0.54,0.82),0.82);
            }
          `);
      };
      m.customProgramCacheKey = () => 'harbor-streetwear-v1';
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
