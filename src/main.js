// Entry point: renderer, input, HUD and the frame loop.
import * as THREE from 'three';
import { createInput } from './core/input.js';
import { createHud } from './ui/hud.js';
import { createGame } from './game.js';
import { createVisuals } from './core/visuals.js';
import { initStreetAssets } from './core/streetAssets.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
document.body.appendChild(renderer.domElement);
initStreetAssets(renderer);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 1200);
const input = createInput(renderer.domElement);
const hud = createHud({ onPlay: () => input.lock() });
const game = createGame(scene, camera, input, hud);
game.prime();
const visuals = createVisuals(renderer, scene, camera);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  visuals.resize();
});

const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 1 / 30);
  game.sound.setPaused(hud.paused);
  if (!hud.paused) game.update(dt);
  hud.setFps(visuals.render(now, !hud.paused));
  renderer.domElement.dataset.heroModel = game.garage.cars[0].model.root.userData.precisionVehicleLoaded ? 'precision' : 'fallback';
  renderer.domElement.dataset.humanRig = game.playerModel.root.userData.humanRigLoaded ? "rigged" : "fallback";
  renderer.domElement.dataset.trafficModels = String(game.garage.cars.filter(car => car.model.root.userData.trafficMeshLoaded).length);
  input.endFrame();
});

if (import.meta.env.DEV) window.__game = { ...game, renderer, scene, camera };
