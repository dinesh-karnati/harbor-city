// Guns, arm aiming, tracers, drones, crosshair and health bar.
import * as THREE from 'three';
import { WEAPONS } from '../player/combat.js';

const glow = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function part(group, material, sx, sy, sz, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
  mesh.position.set(x, y, z);
  group.add(mesh);
  return mesh;
}

function buildGun(kind) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x2a2f38, metalness: 0.7, roughness: 0.35 });
  const light = glow(kind === 'rifle' ? 0x7df9ff : 0xff5ad1);
  const gun = new THREE.Group(); // barrel points along +z, grip at the origin
  part(gun, metal, 0.05, 0.14, 0.07, 0, -0.04, 0);
  if (kind === 'pistol') {
    part(gun, metal, 0.06, 0.08, 0.28, 0, 0.05, 0.09);
    part(gun, light, 0.064, 0.016, 0.2, 0, 0.05, 0.1);
  } else {
    part(gun, metal, 0.075, 0.11, 0.62, 0, 0.06, 0.2);
    part(gun, metal, 0.04, 0.04, 0.24, 0, 0.07, 0.62);
    part(gun, metal, 0.06, 0.18, 0.08, 0, -0.07, 0.2);
    part(gun, metal, 0.06, 0.09, 0.22, 0, 0.03, -0.2);
    part(gun, light, 0.08, 0.02, 0.42, 0, 0.085, 0.22);
  }
  gun.visible = false;
  return gun;
}

/** Turns a bone so that the line to its child points along `dir` (world space). */
function pointBone(bone, child, dir) {
  const from = child.getWorldPosition(new THREE.Vector3()).sub(bone.getWorldPosition(new THREE.Vector3())).normalize();
  const turn = new THREE.Quaternion().setFromUnitVectors(from, dir);
  const world = bone.getWorldQuaternion(new THREE.Quaternion()).premultiply(turn);
  const parent = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
  bone.quaternion.copy(parent.multiply(world));
  bone.updateWorldMatrix(false, true);
}

export function createCombatView(scene) {
  const guns = { pistol: buildGun('pistol'), rifle: buildGun('rifle') };
  scene.add(guns.pistol, guns.rifle);

  const tracers = [];
  function tracer(from, to, color) {
    const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, toneMapped: false, transparent: true }));
    line.frustumCulled = false;
    scene.add(line);
    tracers.push({ line, life: 0.09 });
  }
  const spark = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), glow(0xfff2b0));
  spark.visible = false;
  scene.add(spark);
  let sparkLife = 0;

  const droneMeshes = [];
  const droneBody = new THREE.MeshStandardMaterial({ color: 0x1c2330, metalness: 0.8, roughness: 0.3 });
  function droneMesh() {
    const g = new THREE.Group();
    part(g, droneBody, 0.9, 0.28, 0.9, 0, 0, 0);
    part(g, glow(0xff3048), 0.3, 0.12, 0.06, 0, 0, 0.47);
    for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) part(g, glow(0x59d8ff), 0.45, 0.03, 0.45, x, 0.1, z);
    scene.add(g);
    return g;
  }

  const css = (node, style) => { node.style.cssText = style; return node; };
  const cross = css(document.createElement('div'), 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);'
    + 'color:#fff;font:700 22px/1 system-ui;text-shadow:0 0 4px #000;pointer-events:none');
  cross.textContent = '+';
  const panel = css(document.createElement('div'), 'position:fixed;left:50%;top:12px;transform:translateX(-50%);'
    + 'padding:8px 14px;border-radius:10px;background:rgba(10,14,28,.75);color:#dff6ff;'
    + 'font:600 13px/1.6 system-ui,sans-serif;white-space:pre;text-align:center;pointer-events:none');
  const flash = css(document.createElement('div'), 'position:fixed;inset:0;background:#f02;opacity:0;pointer-events:none');
  const menu = document.querySelector('.menu');
  for (const node of [flash, cross, panel]) document.body.insertBefore(node, menu);
  let pain = 0;

  return {
    tracer,
    impact(point) { spark.position.copy(point); spark.visible = true; sparkLife = 0.08; },
    pain() { pain = 0.35; },
    /** Raises the arms, puts the gun in the right hand and returns the muzzle position. */
    pose(root, weapon, aim) {
      for (const [kind, gun] of Object.entries(guns)) gun.visible = kind === weapon && root.visible;
      if (!weapon || !root.visible) return null;
      const bone = (name) => root.getObjectByName(name);
      root.updateMatrixWorld(true);
      const right = new THREE.Vector3(-aim.z, 0, aim.x).normalize();
      for (const side of ['R', 'L']) {
        if (side === 'L' && weapon !== 'rifle') continue;
        const upper = bone(`upperarm_${side}`);
        const fore = bone(`forearm_${side}`);
        const hand = bone(`hand_${side}`);
        if (!upper || !fore || !hand) continue;
        const sign = side === 'R' ? 1 : -1;
        const elbow = aim.clone().addScaledVector(right, sign * 0.3);
        elbow.y -= 0.55;
        pointBone(upper, fore, elbow.normalize());
        const reach = aim.clone().addScaledVector(right, side === 'L' ? 0.55 : -0.05);
        pointBone(fore, hand, reach.normalize());
      }
      const gun = guns[weapon];
      const hand = bone('hand_R');
      if (hand) hand.getWorldPosition(gun.position);
      else gun.position.copy(root.position).addScaledVector(right, 0.3).add(new THREE.Vector3(0, 1.25, 0));
      gun.position.addScaledVector(aim, 0.08);
      gun.lookAt(gun.position.clone().add(aim));
      return gun.position.clone().addScaledVector(aim, weapon === 'rifle' ? 0.75 : 0.25);
    },
    update(dt, { arsenal, health, drones, onFoot }) {
      for (let i = tracers.length - 1; i >= 0; i--) {
        const t = tracers[i];
        t.life -= dt;
        if (t.life > 0) continue;
        scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        tracers.splice(i, 1);
      }
      sparkLife -= dt;
      spark.visible = sparkLife > 0;
      while (droneMeshes.length < drones.length) droneMeshes.push(droneMesh());
      droneMeshes.forEach((mesh, i) => {
        const d = drones[i];
        mesh.visible = Boolean(d) && d.x !== null;
        if (mesh.visible) mesh.position.set(d.x, d.y, d.z);
      });
      pain = Math.max(0, pain - dt);
      flash.style.opacity = String(pain * 0.8);
      const w = arsenal.weapon;
      cross.hidden = !w || !onFoot;
      const gunText = !w ? 'Q: draw a weapon'
        : `${WEAPONS[w].name}  ${arsenal.reloading ? 'reloading' : `${arsenal.ammo[w]} / ${WEAPONS[w].size}`}\nClick or F: fire · R: reload · Q: switch`;
      const text = `Health ${Math.ceil(health)}\n${gunText}`;
      if (panel.textContent !== text) panel.textContent = text;
    },
    hideGuns() { guns.pistol.visible = guns.rifle.visible = false; },
  };
}
