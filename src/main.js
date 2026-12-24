// Entry point: renderer, input, HUD and the frame loop.
import * as THREE from 'three';
import { createInput } from './core/input.js';
import { createHud } from './ui/hud.js';
import { createGame } from './game.js';
import { createVisuals } from './core/visuals.js';
import { initStreetAssets } from './core/streetAssets.js';
import { parseMode } from './core/renderMode.js';

if (new URLSearchParams(location.search).get('view') === 'characters') {
  import('./player/characterGallery.js').then(m => m.showCharacterGallery());
} else {
const renderer = new THREE.WebGLRenderer({ antialias: new URLSearchParams(location.search).get('quality')==='cinematic', powerPreference: 'high-performance' });
document.body.appendChild(renderer.domElement);
initStreetAssets(renderer);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 1200);
const input = createInput(renderer.domElement);
let visuals;
const hud = createHud({ onPlay: () => input.lock(),
  initialQuality:parseMode(new URLSearchParams(location.search).get('quality')),
  onQuality:mode => visuals?.setMode(mode) });
const game = createGame(scene, camera, input, hud);
game.prime();
visuals = createVisuals(renderer, scene, camera);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  visuals.resize();
});

const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 0.20);
  game.sound.setPaused(hud.paused||document.hidden);
  game.setQuality(visuals.quality);
  if (!hud.paused&&!document.hidden) game.update(dt);
  hud.setFps(visuals.render(now, !hud.paused),visuals.quality);
  renderer.domElement.dataset.heroModel = game.garage.cars[0].model.root.userData.precisionVehicleLoaded ? 'precision' : 'fallback';
  renderer.domElement.dataset.humanRig = game.playerModel.root.userData.humanRigLoaded ? "rigged" : "fallback";
  renderer.domElement.dataset.traversal = game.driving() ? 'vehicle' : game.walker.mode;
  renderer.domElement.dataset.altitude = game.walker.y.toFixed(2);
  renderer.domElement.dataset.playerPosition = [game.walker.x,game.walker.z].map(v=>v.toFixed(2)).join(',');
  renderer.domElement.dataset.architecture = String(game.architecture.count);
  renderer.domElement.dataset.companions = String(game.squad.state.units.length);
  renderer.domElement.dataset.marketActors = game.market.rigReady ? String(game.market.people.length) : 'loading';
  renderer.domElement.dataset.skyGate = String(game.skyTrial.state.index);
  renderer.domElement.dataset.character = game.playerModel.root.userData.characterKey ?? 'loading';
  renderer.domElement.dataset.trafficModels = String(game.garage.cars.filter(car => car.model.root.userData.trafficMeshLoaded).length);
  input.endFrame();
});

if (import.meta.env.DEV) window.__game = { ...game, renderer, scene, camera };

}
