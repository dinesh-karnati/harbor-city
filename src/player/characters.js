import * as THREE from 'three';

export const CAST = Object.freeze({
  sentinel: { asset: 'sentinel-components', kind: 'armor', name: 'SENTINEL', role: 'MERIDIAN FLIGHT ARMOR', description: 'Articulated ceramic-blue alloy plates, panoramic visor and cyan energy strips.' },
  kai: { asset: 'hero-kai', name: 'KAI', role: 'NIGHT COURIER', description: 'Technical street jacket, cargo trousers, dark layered hair.' },
  rin: { asset: 'hero-rin', name: 'RIN', role: 'ARCADE REGULAR', description: 'Bold urban fashion, long violet hair, distinctive silhouette.' },
});
export function characterKey(value) { return Object.hasOwn(CAST, value) ? value : 'kai'; }
export function currentCharacter() { return characterKey(new URLSearchParams(location.search).get('character')); }
export function characterLink(key, gallery = false) {
  const url = new URL(location.href);
  url.searchParams.set('character', characterKey(key));
  if (gallery) url.searchParams.set('view', 'characters'); else url.searchParams.delete('view');
  return url.href;
}
export function characterMaterialProfile(name='') {
  if (/_HAIR/.test(name)) return {roughness:.51,envMapIntensity:.46};
  if (/_SKIN/.test(name)) return {roughness:.77,envMapIntensity:.20};
  if (/_EYE/.test(name)) return {roughness:.46,envMapIntensity:.24};
  if (/_CLOTH/.test(name)) return {roughness:.87,envMapIntensity:.15};
  return null;
}
export function prepareCharacter(character, animations) {
  character.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(character);
  const height = bounds.max.y - bounds.min.y;
  if (!Number.isFinite(height) || height < 0.5) throw Error('Invalid character bounds');
  character.scale.setScalar(1.83 / height);
  character.position.y = -bounds.min.y * 1.83 / height;
  // VRM 0 faces -Z; Harbor City's movement and camera use +Z.
  character.rotation.y = Math.PI;
  const blinkMeshes = [];
  character.traverse(o => {
    if (!o.isMesh) return;
    for (const material of (Array.isArray(o.material)?o.material:[o.material])) {
      const style=characterMaterialProfile(material?.name);
      if(style&&material?.isMeshStandardMaterial) Object.assign(material,style);
    }
    o.castShadow = true;
    o.receiveShadow = false;
    if (o.morphTargetDictionary?.Blink !== undefined) blinkMeshes.push(o);
    // Animated skin bounds are wider than the rest pose. Avoid frustum flickering.
    if (o.isSkinnedMesh) o.frustumCulled = false;
  });
  const mixer = new THREE.AnimationMixer(character);
  const idleClip = THREE.AnimationClip.findByName(animations, 'idle');
  const walkClip = THREE.AnimationClip.findByName(animations, 'walk');
  if (!idleClip || !walkClip) throw Error('Missing locomotion clips');
  const idle = mixer.clipAction(idleClip), walk = mixer.clipAction(walkClip);
  let active = idle.play(), elapsed = 0;
  mixer.update(0);
  return {
    character, mixer,
    update(dt, moving, speed = 1) {
      const next = moving ? walk : idle;
      if (active !== next) { active.fadeOut(0.16); active = next.reset().fadeIn(0.16).play(); }
      walk.setEffectiveTimeScale(speed);
      mixer.update(dt);
      elapsed += dt;
      // Original facial shape; a brief natural blink, not a cartoon eye texture swap.
      const t = elapsed % 4.7;
      const blink = Math.max(0, 1 - Math.abs(t - 4.42) / 0.085);
      for (const m of blinkMeshes) m.morphTargetInfluences[m.morphTargetDictionary.Blink] = blink;
    },
  };
}
