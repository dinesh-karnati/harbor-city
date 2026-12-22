// Sunset sky with a sun disc, fog, sea, and the sun light that casts soft shadows.
import * as THREE from 'three';
import { SHORE_LIMIT } from '../config.js';

const SUN_DIR = new THREE.Vector3(-0.45, 0.3, 0.84).normalize();
const HORIZON = 0xe8906a;

export function createSky(scene) {
  scene.fog = new THREE.Fog(HORIZON, 90, 520);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { sunDir: { value: SUN_DIR }, horizon: { value: new THREE.Color(HORIZON) } },
      vertexShader: `varying vec3 vDir;
        void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 sunDir; uniform vec3 horizon; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.0);
          vec3 c = mix(horizon, vec3(0.55, 0.20, 0.33), smoothstep(0.0, 0.22, h));
          c = mix(c, vec3(0.05, 0.07, 0.22), smoothstep(0.18, 0.75, h));
          float s = max(dot(d, sunDir), 0.0);
          c += vec3(1.0, 0.5, 0.2) * pow(s, 12.0) * 0.45;
          c = mix(c, vec3(1.0, 0.9, 0.65), smoothstep(0.9985, 0.9991, s));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);

  const time = { value: 0 };
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 700, 1, 1).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      fog: false,
      uniforms: { time, horizon: { value: new THREE.Color(HORIZON) } },
      vertexShader: `varying vec3 vPos;
        void main() { vPos = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.0); }`,
      fragmentShader: `uniform float time; uniform vec3 horizon; varying vec3 vPos;
        void main() {
          float w = sin(vPos.x * 0.35 + time * 1.3) * sin(vPos.z * 0.8 - time * 1.7);
          float glint = smoothstep(0.55, 1.0, w) * exp(-pow((vPos.x - cameraPosition.x + (vPos.z - cameraPosition.z) * 0.53) / 45.0, 2.0));
          vec3 c = vec3(0.07, 0.13, 0.27) + w * 0.015 + vec3(1.0, 0.6, 0.3) * glint * 0.8;
          c = mix(c, horizon, smoothstep(200.0, 650.0, distance(vPos, cameraPosition)));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  sea.position.set(0, -0.05, SHORE_LIMIT + 4 + 350);
  scene.add(sea);

  scene.add(new THREE.HemisphereLight(0xb9a6ff, 0x5a4038, 1.7));
  const sun = new THREE.DirectionalLight(0xffb377, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 400 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  return {
    /** Keeps the sky centred on the camera and the shadow box centred on the player. */
    update(dt, camera, focus) {
      time.value += dt;
      sky.position.copy(camera.position);
      const x = Math.round(focus.x / 2) * 2;
      const z = Math.round(focus.z / 2) * 2;
      sun.target.position.set(x, 0, z);
      sun.position.copy(SUN_DIR).multiplyScalar(180).add(sun.target.position);
    },
  };
}
