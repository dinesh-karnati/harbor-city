// Guns, arm aiming, tracers, drones, crosshair and health bar.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
  const gun = new THREE.Group(); // fictional sci-fi prop, not a replica firearm
  const armor = new THREE.MeshStandardMaterial({color:0x435267,metalness:.68,roughness:.36});
  const inset = new THREE.MeshStandardMaterial({color:0x0f1926,metalness:.3,roughness:.65});
  const shell=(m,sx,sy,sz,x,y,z)=>{const model=new THREE.Mesh(new RoundedBoxGeometry(sx,sy,sz,2,Math.min(sx,sy,sz)*.23),m);model.position.set(x,y,z);gun.add(model);};
  shell(inset,.072,.105,.10,0,-.03,.015);
  shell(armor,kind==='rifle'?.11:.093,.105,kind==='rifle'?.48:.22,0,.065,kind==='rifle'?.17:.09);
  shell(inset,.06,.044,kind==='rifle'?.44:.18,0,.12,kind==='rifle'?.22:.11);
  for(const x of [-1,1]){shell(armor,.028,.065,kind==='rifle'?.16:.085,x*.039,.044,.15);shell(light,.015,.015,.055,x*.057,.07,.16);}
  const emitter=new THREE.Mesh(new THREE.TorusGeometry(.03,.009,8,16),light);emitter.position.set(0,.064,kind==='rifle'?.74:.25);gun.add(emitter);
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
  const cross = document.createElement('div');
  cross.className='combat-cross';
  cross.textContent = '+';
  const panel = document.createElement('div');
  panel.className='combat-panel';
  const flash = css(document.createElement('div'), 'position:fixed;inset:0;background:#f02;opacity:0;pointer-events:none');
  const menu = document.querySelector('.menu');
  for (const node of [flash, cross, panel]) document.body.insertBefore(node, menu);
  let pain = 0, hitMarker = 0;

  return {
    tracer,
    impact(point) { spark.position.copy(point); spark.visible = true; sparkLife = 0.08; },
    pain() { pain = 0.35; },
    markHit() { hitMarker=.20; },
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
    update(dt, { arsenal, health, drones, onFoot, powerMode=false }) {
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
      cross.hidden = (!w || !onFoot) && !powerMode;
      hitMarker=Math.max(0,hitMarker-dt);cross.textContent=hitMarker>0?'✧':'+';cross.classList.toggle('combat-hit',hitMarker>0);
      const gunText = powerMode ? 'F · Energy pulse (hostile drones)' : !w ? 'Q: draw a weapon'
        : `${WEAPONS[w].name}  ${arsenal.reloading ? 'reloading' : `${arsenal.ammo[w]} / ${WEAPONS[w].size}`}\nClick or F: fire · R: reload · Q: switch`;
      const text = `Health ${Math.ceil(health)}\n${gunText}`;
      if (panel.textContent !== text) panel.textContent = text;
    },
    hideGuns() { guns.pistol.visible = guns.rifle.visible = false; },
  };
}
