import { createArmorRig } from './armor.js';
import { loadStreetAsset } from '../core/streetAssets.js';
import { createPlayerFallback } from './playerFallback.js';
import { animationRate } from './animationRate.js';
import { posePoweredCharacter } from './powerPose.js';
import { CAST, currentCharacter, prepareCharacter } from './characters.js';

export function createPlayerModel(scene) {
  const fallback = createPlayerFallback(scene);
  const root = fallback.root;
  const key = currentCharacter();
  let rig, time=0;
  const loadRig=CAST[key].kind==='armor'?createArmorRig():loadStreetAsset(CAST[key].asset).then(({scene,animations})=>prepareCharacter(scene,animations));
  loadRig.then(result => {
    rig = result;
    root.clear();
    root.add(rig.character);
    root.userData.humanRigLoaded = true;
    root.userData.characterKey = key;
  }).catch(error => console.warn('Selected rig unavailable; retaining the original model.', error));
  return {
    root,
    animate(walker, dt) {
      if (!rig) return fallback.animate(walker, dt);
      root.position.set(walker.x, walker.y, walker.z);
      time+=dt;
      const flight=walker.mode==='flight';
      const pitch=flight?Math.min(.98,Math.hypot(walker.vx??0,walker.vz??0)/30):0;
      root.rotation.set(pitch,walker.yaw,0,'YXZ');
      rig.update(dt, walker.grounded && walker.speed > 0.15 && walker.mode==='ground', animationRate(walker.speed));
      posePoweredCharacter(root,walker,time);
    },
  };
}
