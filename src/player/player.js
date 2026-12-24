import { loadStreetAsset } from '../core/streetAssets.js';
import { createPlayerFallback } from './playerFallback.js';
import { animationRate } from './animationRate.js';
import { CAST, currentCharacter, prepareCharacter } from './characters.js';

export function createPlayerModel(scene) {
  const fallback = createPlayerFallback(scene);
  const root = fallback.root;
  const key = currentCharacter();
  let rig;
  loadStreetAsset(CAST[key].asset).then(({ scene: character, animations }) => {
    rig = prepareCharacter(character, animations);
    root.clear();
    root.add(character);
    root.userData.humanRigLoaded = true;
    root.userData.characterKey = key;
  }).catch(error => console.warn('Selected rig unavailable; retaining the original model.', error));
  return {
    root,
    animate(walker, dt) {
      if (!rig) return fallback.animate(walker, dt);
      root.position.set(walker.x, walker.y, walker.z);
      root.rotation.y = walker.yaw;
      rig.update(dt, walker.grounded && walker.speed > 0.15, animationRate(walker.speed));
    },
  };
}
