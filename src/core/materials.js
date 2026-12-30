// Every geometry and material in the game is created once, here, and shared.
import * as THREE from 'three';
import { texture } from './textures.js';
import { FACADE_STYLES } from '../world/facadeGrid.js';
import { compactStaticInstances } from './renderBudget.js';

const lambert = (color) => new THREE.MeshLambertMaterial({ color });
const basic = (color) => new THREE.MeshBasicMaterial({ color });
const surface = (name, meters, color = 0xffffff) => {
  const material = new THREE.MeshLambertMaterial({ color, map: texture(name + '.webp') });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceMeters = { value: meters };
    shader.vertexShader = worldCoordinates(shader.vertexShader, 'vSurfacePos');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfacePos; uniform float surfaceMeters;')
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vSurfacePos.xz / surfaceMeters);');
  };
  return material;
};

// Photogrammetry-derived albedo, tangent-space normal and roughness maps.
// World-space projection keeps the physical tile size the same on every slab.
function scannedSurface(name, meters, color, roughness, normalStrength) {
  const base = 'afterglow/' + name;
  const linear = { colorSpace: THREE.NoColorSpace };
  const material = new THREE.MeshStandardMaterial({
    color, map: texture(base + '-color.webp'),
    normalMap: texture(base + '-normal.webp', linear),
    roughnessMap: texture(base + '-roughness.webp', linear),
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
    roughness, metalness: 0.02, envMapIntensity: name==='road' ? .84 : .45,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.tileMeters = { value: meters };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float tileMeters; varying vec3 vScannedWorld;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 worldTile = vec4(transformed,1.0);
        #ifdef USE_INSTANCING
          worldTile = instanceMatrix * worldTile;
        #endif
        vec3 w = (modelMatrix * worldTile).xyz;
        vScannedWorld = w;
        vec2 tile = abs(normal.y) > 0.5 ? vec2(w.x,-w.z) :
          (abs(normal.x) > 0.5 ? vec2(w.z,w.y) : vec2(w.x,w.y));
        vMapUv = tile / tileMeters;
        vNormalMapUv = vMapUv;
        vRoughnessMapUv = vMapUv;
      `);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vScannedWorld;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float variation = sin(vScannedWorld.x * .39 + sin(vScannedWorld.z*.17)*1.7) * sin(vScannedWorld.z*.27 + vScannedWorld.x*.12);
        diffuseColor.rgb *= 1.0 + variation*.065;
      `);
  };
  material.customProgramCacheKey = () => 'scanned-surface-v2';
  return material;
}

// World-space UVs keep texture scale consistent across differently sized instances.
function worldCoordinates(source, varying) {
  return source.replace('#include <common>', '#include <common>\nvarying vec3 ' + varying + ';')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 detailWorld = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        detailWorld = instanceMatrix * detailWorld;
      #endif
      ${varying} = (modelMatrix * detailWorld).xyz;`);
}

function softPool() {
  const size = 64, pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const d = Math.hypot((x + 0.5) / size * 2 - 1, (y + 0.5) / size * 2 - 1);
    const i = (y * size + x) * 4;
    pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - d) ** 2)], i);
  }
  const map = new THREE.DataTexture(pixels, size, size);
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export const geo = {
  box: new THREE.BoxGeometry(1, 1, 1),
  // Same box with its base at y = 0, for things that stand on the ground.
  pillar: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0),
  flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  disc: new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2),
  trunk: new THREE.CylinderGeometry(0.18, 0.28, 3, 6).translate(0, 1.5, 0),
  canopy: new THREE.IcosahedronGeometry(1.55, 1),
  capsule: new THREE.CapsuleGeometry(0.5, 0.5, 3, 8),
  pole: new THREE.CylinderGeometry(0.09, 0.13, 1, 6).translate(0, 0.5, 0),
  sphere: new THREE.SphereGeometry(0.5, 8, 6),
};

export const mat = {
  asphalt: scannedSurface('road', 3.0, 0xa1a3a7, 0.72, 0.55),
  sidewalk: scannedSurface('pavement', 1.8, 0xe0d9ce, 0.94, 0.54),
  grass: surface('grass', 5, 0xc8d4b0),
  sand: surface('sand', 6, 0xf1d4b5),
  paint: lambert(0xc4c4ba),
  centre: lambert(0xcba23d),
  roof: lambert(0x58585b),
  trim: lambert(0x847d72),
  storefront: lambert(0x293b40),
  storefrontGlass: new THREE.MeshLambertMaterial({ color: 0x46545a, emissive: 0x342219, emissiveIntensity: 0.3 }),
  wood: lambert(0x765039),
  planter: lambert(0x555c5a),
  sign: lambert(0x245350),
  white: lambert(0xeee5d6),
  trunk: lambert(0x5a4030),
  leaves: lambert(0x9eb7a9),
  metal: lambert(0x3a3d45),
  wall: lambert(0x6e6468),
  lampGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.5, 0.88) }),
  signal: basic(0xffffff),
  pool: new THREE.MeshBasicMaterial({
    color: 0xffb566, map: softPool(), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending,
  }),
  contactShadow: new THREE.MeshBasicMaterial({color: 0x1f1b18, map: softPool(), transparent: true, opacity: 0.65, depthWrite: false}),
  carDark: lambert(0x1c2029),
  carLights: new THREE.MeshBasicMaterial({ vertexColors: true }),
  cloth: lambert(0xffffff),
  skin: lambert(0xd8a67f),
  jacket: lambert(0x28363d),
  jacketTrim: lambert(0xb46031),
  jeans: lambert(0x303638),
  shoes: lambert(0xded8c8),
  hair: lambert(0x2a1d16),
};

// Four photo-texture facade variations. Bright warm pixels become real emissive
// window highlights, instead of painting all windows the same flat color.
export const facadeCount = FACADE_STYLES.length;
export function createFacadeMaterial(index) {
  const { name } = FACADE_STYLES[index];
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff, map: texture('facade-' + name + '.webp') });
  material.onBeforeCompile = (shader) => {
    // Local unit box coordinates and per-building whole-tile counts.
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 facadeRepeats; varying vec3 vFacadeLocal; varying vec3 vFacadeNormal; varying vec3 vFacadeRepeats;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacadeLocal = position; vFacadeNormal = normal; vFacadeRepeats = facadeRepeats;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFacadeLocal; varying vec3 vFacadeNormal; varying vec3 vFacadeRepeats;')
      .replace('#include <map_fragment>', `
        bool xFace = abs(vFacadeNormal.x) > 0.5;
        float along = xFace ? vFacadeLocal.z + 0.5 : vFacadeLocal.x + 0.5;
        float horizontal = xFace ? vFacadeRepeats.z : vFacadeRepeats.x;
        vec2 facadeUV = vec2(along * horizontal, vFacadeLocal.y * vFacadeRepeats.y);
        vec3 facadeSample = texture2D(map, facadeUV).rgb;
        diffuseColor.rgb *= abs(vFacadeNormal.y) < 0.5 ? facadeSample : vec3(0.22);
      `)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (abs(vFacadeNormal.y) < 0.5) {
          float warm = smoothstep(0.15, 0.38, facadeSample.r - facadeSample.b);
          float bright = smoothstep(0.27, 0.55, facadeSample.g) * smoothstep(0.48, 0.82, facadeSample.r);
          totalEmissiveRadiance += facadeSample * warm * bright * 1.4;
        }`);
  };
  return material;
}

/** Instanced mesh from a list of {x, y, z, sx, sy, sz, ry, color}. */
export function instances(geometry, material, list, { cast = false, receive = false, radius = 0 } = {}) {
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
  if (radius > 0) {
    // Capture the complete static data once, then repack only surviving
    // nearby instances. Never zero-scale objects (that still submits every
    // triangle). Only use for simple repeated fine detail, not atlas meshes
    // or building silhouettes that must remain visible over the whole city.
    const matrices = mesh.instanceMatrix.array.slice();
    const colors = mesh.instanceColor?.array.slice();
    let lastX = Infinity, lastZ = Infinity, lastRadius=0;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if (mesh.instanceColor) mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.userData.updateRenderBudget = (focus, quality) => {
      const activeRadius = quality==='performance'||quality==='minimum' ? radius*.68 : radius;
      if (lastRadius===activeRadius&&Math.hypot(focus.x-lastX, focus.z-lastZ) < 8) return;
      lastX=focus.x; lastZ=focus.z;lastRadius=activeRadius;
      mesh.count = compactStaticInstances(list,focus,activeRadius,matrices,mesh.instanceMatrix.array,
        colors,mesh.instanceColor?.array);
      mesh.instanceMatrix.needsUpdate=true;
      if (colors) mesh.instanceColor.needsUpdate=true;
    };
  }
  return mesh;
}
