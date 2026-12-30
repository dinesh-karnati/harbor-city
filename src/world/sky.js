// Sunset sky with a sun disc, fog, sea, and the sun light that casts soft shadows.
import * as THREE from 'three';
import { texture, assetUrl, trackVisualAsset } from '../core/textures.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { SHORE_LIMIT } from '../config.js';

const SUN_DIR = new THREE.Vector3(-0.30, 0.10, 0.91).normalize();
const HORIZON = 0x877d91;

export function createSky(scene) {
  scene.fog = new THREE.FogExp2(HORIZON, 0.0052);

  const sunsetMap = texture('sunset-environment.webp', { repeat: false });
  sunsetMap.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = sunsetMap;
  scene.environmentIntensity = 0.38;
  // Real, CC0, unclipped urban sunset radiance for reflections, not a
  // visible second horizon. The original sky remains the only background.
  const done = trackVisualAsset();
  new HDRLoader().load(assetUrl('afterglow/sunset-reflections.hdr'), env => {
    env.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = env;
    scene.environmentIntensity = 0.60;
    done();
  }, undefined, error => { console.warn('HDR reflection fallback', error); done(); });
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { sunDir: { value: SUN_DIR }, sunsetMap: { value: sunsetMap } },
      vertexShader: `varying vec3 vDir;
        void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 sunDir; uniform sampler2D sunsetMap; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float longitude = atan(d.x, d.z) - atan(sunDir.x, sunDir.z);
          vec2 uv = vec2(fract(longitude / 6.2831853 + 0.5), asin(d.y) / 3.14159265 + 0.5);
          vec3 c = texture2D(sunsetMap, uv).rgb;
          // Blend mirrored opposing edge samples into a shared seam. At
          // longitude ±π both sides evaluate to the same average color.
          float edgeDistance = min(uv.x, 1.0 - uv.x);
          if (edgeDistance < 0.075) {
            vec3 edgeColor = (texture2D(sunsetMap, vec2(edgeDistance, uv.y)).rgb
              + texture2D(sunsetMap, vec2(1.0 - edgeDistance, uv.y)).rgb) * 0.5;
            c = mix(edgeColor, c, smoothstep(0.0, 0.075, edgeDistance));
          }
          float skyHeight = smoothstep(-0.07,0.60,d.y);
          c = mix(c * vec3(0.84,0.79,0.94), vec3(0.055,0.074,0.19), skyHeight * 0.74);
          float alignment = max(dot(d, sunDir), 0.0);
          c += vec3(1.2, 0.46, 0.12) * pow(alignment, 90.0) * 0.22;
          // The source panorama contains only diffuse sunset haze, no sun
          // disk. This single analytic disk is aligned with the world light.
          c += vec3(2.7, 1.35, 0.52) * smoothstep(0.9994, 0.99975, alignment);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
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

  scene.add(new THREE.HemisphereLight(0xa9c1ed, 0x85746b, 1.30));
  const sun = new THREE.DirectionalLight(0xffbf91, 2.65);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 400 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 2.4;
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
