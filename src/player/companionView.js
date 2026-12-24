// Original non-branded airborne support robots. Shared geometry merged by
// finish means each figure needs only four draws, not dozens of component meshes.
import { armorCompanionTemplate } from './armor.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export function createCompanionView(scene) {
  const armor=new THREE.MeshStandardMaterial({color:0xced9e0,metalness:.62,roughness:.35});
  const trim=new THREE.MeshStandardMaterial({color:0x33435a,metalness:.72,roughness:.31});
  const light=new THREE.MeshBasicMaterial({color:0x60e6ff,toneMapped:false});
  const jets=new THREE.MeshBasicMaterial({color:0x498eff,toneMapped:false,transparent:true,opacity:.6,depthWrite:false});
  const groups=new Map([ [armor,[]],[trim,[]],[light,[]],[jets,[]] ]);
  function body(material,geo,x,y,z,rx=0,ry=0,rz=0){
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
    groups.get(material).push(geo.index?geo.toNonIndexed():geo);
  }
  const rounded=(x,y,z)=>new RoundedBoxGeometry(x,y,z,2,.05);
  // Helmet, chest, shoulder plates and tapered limbs. No existing superhero likeness.
  body(armor,rounded(.36,.39,.32),0,1.53,0);
  body(trim,rounded(.29,.115,.08),0,1.55,.15);
  body(light,rounded(.23,.03,.04),0,1.56,.2);
  body(armor,rounded(.48,.51,.27),0,1.08,0);
  body(trim,rounded(.30,.19,.24),0,.71,0);
  body(light,new THREE.CircleGeometry(.068,16),0,1.16,.143);
  body(trim,rounded(.43,.09,.16),0,.8,.06);
  for(const s of [-1,1]){
    body(armor,rounded(.24,.22,.27),s*.36,1.25,0);
    body(trim,new THREE.CapsuleGeometry(.085,.24,4,8),s*.38,1.01,-.02,0,0,s*.13);
    body(armor,rounded(.18,.28,.19),s*.41,.73,-.02);
    body(light,new THREE.SphereGeometry(.06,8,6),s*.41,.58,.045);
    body(armor,rounded(.19,.30,.23),s*.15,.49,0);
    body(trim,new THREE.CapsuleGeometry(.085,.24,4,8),s*.16,.26,-.02);
    body(armor,rounded(.19,.13,.30),s*.16,.09,.055);
    body(jets,new THREE.ConeGeometry(.075,.35,10).rotateX(Math.PI),s*.16,-.15,0);
    body(trim,rounded(.11,.24,.10),s*.22,1.13,-.15);
  }
  const shared=[...groups.entries()].map(([material,geos])=>[material,mergeGeometries(geos,false)]);
  const robots=Array.from({length:3},()=>{
    const g=new THREE.Group();for(const [m,geo] of shared)g.add(new THREE.Mesh(geo,m));g.scale.setScalar(.86);g.visible=false;scene.add(g);return g;
  });
  // Load on first summon, not while the city is streaming.
  let requested=false;
  const shield=new THREE.Mesh(new THREE.SphereGeometry(1.55,18,12),new THREE.MeshBasicMaterial({color:0x76eaff,wireframe:true,transparent:true,opacity:.4,depthWrite:false,toneMapped:false}));shield.visible=false;scene.add(shield);
  return {update(state,hero){
    if(state.active&&!requested){requested=true;armorCompanionTemplate().then(parts=>{if(parts.length)for(const g of robots){g.clear();for(const {geometry,material} of parts)g.add(new THREE.Mesh(geometry,material));}}).catch(()=>{});}
    robots.forEach((m,i)=>{const u=state.units[i];m.visible=state.active&&Boolean(u);if(u){m.position.set(u.x,u.y-.7,u.z);m.rotation.set(.12,u.yaw,0,'YXZ');}});
    shield.visible=state.shield>0;shield.position.set(hero.x,(hero.y??0)+1.05,hero.z);
    if(shield.visible)shield.material.opacity=state.shield/.55*.4;
  }};
}
