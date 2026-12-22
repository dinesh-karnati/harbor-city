// Every geometry and material in the game is created once, here, and shared.
import * as THREE from 'three';

const lambert = (color) => new THREE.MeshLambertMaterial({ color });
const basic = (color) => new THREE.MeshBasicMaterial({ color });

export const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  // Same box with its base at y = 0, for things that stand on the ground.
  pillar: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  disc: new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2),
  trunk: new THREE.CylinderGeometry(0.18, 0.28, 3, 6).translate(0, 1.5, 0),
  canopy: new THREE.IcosahedronGeometry(1.7, 0).translate(0, 4, 0),
  pole: new THREE.CylinderGeometry(0.09, 0.13, 1, 6).translate(0, 0.5, 0),
  sphere: new THREE.SphereGeometry(0.5, 8, 6),
};

export const mat = {
  asphalt: lambert(0x2c2c35),
  sidewalk: lambert(0x8f8a8c),
  grass: lambert(0x3f6b3a),
  sand: lambert(0xc9a878),
  paint: lambert(0xe8e4d8),
  centre: lambert(0xe0b23c),
  roof: lambert(0x34343d),
  trunk: lambert(0x5a4030),
  leaves: lambert(0x3c6e44),
  metal: lambert(0x3a3d45),
  wall: lambert(0x6e6468),
  lampGlow: basic(0xffd9a0),
  signal: basic(0xffffff),
  pool: new THREE.MeshBasicMaterial({
    color: 0xffb566, transparent: true, opacity: 0.13, depthWrite: false, blending: THREE.AdditiveBlending,
  }),
  carDark: lambert(0x1c2029),
  carLights: new THREE.MeshBasicMaterial({ vertexColors: true }),
  cloth: lambert(0xffffff),
  skin: lambert(0xd8a67f),
  jacket: lambert(0xd64550),
  jeans: lambert(0x2b3a55),
  hair: lambert(0x2a1d16),
};

/** Building walls: a grid of windows, some lit, drawn in the shader from world position. */
export function createFacadeMaterial() {
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacadePos;\nvarying vec3 vFacadeNormal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 facadeWorld = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          facadeWorld = instanceMatrix * facadeWorld;
        #endif
        vFacadePos = (modelMatrix * facadeWorld).xyz;
        vFacadeNormal = normal;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacadePos;\nvarying vec3 vFacadeNormal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (abs(vFacadeNormal.y) < 0.5) {
          float along = abs(vFacadeNormal.x) > 0.5 ? vFacadePos.z : vFacadePos.x;
          vec2 cell = vec2(along / 2.4, vFacadePos.y / 3.2);
          vec2 f = fract(cell);
          float win = step(0.2, f.x) * step(f.x, 0.8) * step(0.25, f.y) * step(f.y, 0.78);
          float n = fract(sin(dot(floor(cell) + floor(vFacadePos.xz / 62.0) * 17.0, vec2(12.9898, 78.233))) * 43758.5453);
          float lit = step(0.62, n);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.10, 0.17), win);
          vec3 glow = mix(vec3(1.0, 0.68, 0.32), vec3(0.45, 0.8, 1.0), step(0.93, n));
          totalEmissiveRadiance += glow * win * lit * 0.95;
        }`);
  };
  return material;
}

/** Instanced mesh from a list of {x, y, z, sx, sy, sz, ry, color}. */
export function instances(geometry, material, list, { cast = false, receive = false } = {}) {
  const mesh = new THREE.InstancedMesh(geometry, material, list.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  list.forEach((it, n) => {
    dummy.position.set(it.x, it.y ?? 0, it.z);
    dummy.scale.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    dummy.rotation.set(0, it.ry ?? 0, 0);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
    if (it.color !== undefined) mesh.setColorAt(n, color.setHex(it.color));
  });
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  mesh.computeBoundingSphere();
  return mesh;
}
