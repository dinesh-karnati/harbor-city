// Entry point: renderer, input, HUD and the frame loop.
import * as THREE from 'three';
import { createInput } from './core/input.js';
import { createHud } from './ui/hud.js';
import { createGame } from './game.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.3, 1200);
const input = createInput(renderer.domElement);
const hud = createHud({ onPlay: () => input.lock() });
const game = createGame(scene, camera, input, hud);
game.prime();

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

const timer = new THREE.Timer();
renderer.setAnimationLoop((now) => {
  timer.update(now);
  const dt = Math.min(timer.getDelta(), 1 / 30);
  if (!hud.paused) game.update(dt);
  renderer.render(scene, camera);
  input.endFrame();
});

if (import.meta.env.DEV) window.__game = { ...game, renderer, scene, camera };
