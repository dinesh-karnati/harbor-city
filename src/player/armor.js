// Harbor City's original Meridian Sentinel design built with licensed generic
// articulated AEGIS component meshes. AEGIS by Mnilax:
// https://github.com/Mnilax/aegis · https://x.com/mnilax (Attribution License 1.0).
// Original Titan helmet, faceplate and chest core are intentionally excluded.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadStreetAsset } from '../core/streetAssets.js';
const metal=new THREE.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.32,metalness:.69,envMapIntensity:1.1});
const glow=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});
const helmArmor=new THREE.MeshStandardMaterial({color:0x7195a5,metalness:.78,roughness:.28,envMapIntensity:1.25});
const helmDark=new THREE.MeshStandardMaterial({color:0x152237,metalness:.46,roughness:.20,envMapIntensity:.90});
const trim=new THREE.MeshStandardMaterial({color:0xacc4ce,metalness:.69,roughness:.28});
const energy=new THREE.MeshBasicMaterial({color:0x7cf0ff,toneMapped:false});
let templatesPromise;
const group=(parent,name,x=0,y=0,z=0)=>{const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;};
function sculpt(parent,geometry,material,x,y,z,scale=[1,1,1],rotate=[0,0,0]){
  const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.scale.set(...scale);m.rotation.set(...rotate);m.castShadow=true;parent.add(m);return m;
}
function rounded(x,y,z){return new RoundedBoxGeometry(x,y,z,3,Math.min(x,y,z)*.32);}
function headDesign(parent){
  // Distinct enclosed aerodynamic helmet with continuous dark glass visor,
  // pale ceramic perimeter and narrow cyan status strip (not an Iron Man mask).
  sculpt(parent,new THREE.SphereGeometry(.147,24,16),helmArmor,0,.115,0,[.86,1.05,.92]);
  sculpt(parent,rounded(.232,.083,.085),helmDark,0,.145,-.102,[1,1,1]);
  sculpt(parent,rounded(.206,.013,.026),energy,0,.14,-.147);
  sculpt(parent,rounded(.172,.061,.126),helmArmor,0,.018,-.034);
  sculpt(parent,rounded(.067,.052,.195),trim,0,.249,.014);
  for(const s of [-1,1]){
    sculpt(parent,new THREE.CylinderGeometry(.049,.049,.029,16).rotateZ(Math.PI/2),helmDark,s*.116,.111,.007);
    sculpt(parent,new THREE.CylinderGeometry(.033,.033,.032,16).rotateZ(Math.PI/2),trim,s*.13,.111,.007);
    sculpt(parent,rounded(.032,.10,.045),helmDark,s*.096,.061,-.087);
  }
}
function coreDesign(parent){
  sculpt(parent,rounded(.127,.23,.055),helmDark,0,.372,-.178);
  for(const x of [-.032,.032])sculpt(parent,rounded(.024,.168,.026),energy,x,.372,-.208);
  sculpt(parent,rounded(.108,.023,.04),trim,0,.285,-.208);
  sculpt(parent,rounded(.108,.023,.04),trim,0,.458,-.208);
}
async function templates(source){
  if(!templatesPromise) templatesPromise=(source?Promise.resolve({scene:source}):loadStreetAsset('sentinel-components')).then(({scene})=>{
    scene.updateMatrixWorld(true);
    const parts=[];
    scene.traverse(o=>{
      if(!o.isMesh)return;
      let node=o;while(node&&!/^([a-zA-Z]+)__/.test(node.name))node=node.parent;
      if(!node)return;
      const key=node.name.split('__')[0];
      const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
      parts.push({key,g,mat:o.material});
    });
    const cache=new Map();
    function geometry(specs){
      const key=JSON.stringify(specs);if(cache.has(key))return cache.get(key);
      const output=[];
      for(const isLight of [false,true]){
        const positions=[],normals=[],colors=[];
        for(const {part,sign=1,x=0,y=0,z=0} of specs){
          for(const src of parts.filter(v=>v.key===part)){
            const m=src.mat;if((m.name==='7'||m.name==='8')!==isLight)continue;
            const g=src.g,a=g.attributes.position,n=g.attributes.normal,idx=g.index;
            const color=m.color??new THREE.Color(0xffffff);
            for(let i=0;i<(idx?.count??a.count);i+=3)for(const k of (sign<0?[0,2,1]:[0,1,2])){
              const v=idx?idx.getX(i+k):i+k;
              positions.push(sign*a.getX(v)+x,a.getY(v)+y,a.getZ(v)+z);
              normals.push(sign*n.getX(v),n.getY(v),n.getZ(v));colors.push(color.r,color.g,color.b);
            }
          }
        }
        if(!positions.length)continue;
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeBoundingSphere();
        output.push({geo,material:isLight?glow:metal});
      }
      cache.set(key,output);return output;
    }
    return geometry;
  });
  return templatesPromise;
}
export async function createArmorRig(source){
  const mount=await templates(source),character=new THREE.Group();character.name='Meridian Sentinel';character.rotation.y=Math.PI;character.scale.setScalar(.92);
  function install(parent,spec){for(const {geo,material} of mount(spec)){const m=new THREE.Mesh(geo,material);m.castShadow=true;parent.add(m);}}
  const pivot=group(character,'ArmorHip',0,1.035,0),hip=group(pivot,'J_Bip_C_Hips'),spine=group(pivot,'J_Bip_C_Spine',0,.085,0);
  install(hip,[{part:'hip',sign:1},{part:'hip',sign:-1}]);
  install(spine,[{part:'spine',sign:1},{part:'spine',sign:-1},{part:'collarRight'},{part:'collarLeft'},
    ...[-1,1].flatMap(sign=>[{part:'hatch',sign,x:sign*.059,y:.49,z:.236},{part:'scoop',sign,x:sign*.107,y:.433,z:.168}])]);
  coreDesign(spine);const head=group(spine,'J_Bip_C_Head',0,.612,-.006);headDesign(head);
  const limbs=[];
  for(const [side,s] of [['L',-1],['R',1]]){
    const arm=group(spine,'upperarm_'+side,s*.221,.458,0);
    install(arm,[{part:'arm',sign:s},{part:'guard',sign:s}]);
    const elbow=group(arm,'forearm_'+side,0,-.325,0);install(elbow,[{part:'elbow',sign:s}]);
    const wrist=group(elbow,'hand_'+side,0,-.287,0);
    install(wrist,[{part:'wrist',sign:s},{part:'knuckles',sign:s,y:-.099,z:-.001},{part:'tips',sign:s,y:-.146,z:-.001},{part:'distal',sign:s,y:-.172,z:-.001},{part:'thumb',sign:s,x:s*.043,y:-.043,z:-.014},{part:'thumbTip',sign:s,x:s*.043,y:-.104,z:-.014}]);
    const thigh=group(hip,'J_Bip_'+side+'_UpperLeg',s*.093,0,0);install(thigh,[{part:'thigh',sign:s}]);
    const knee=group(thigh,'J_Bip_'+side+'_LowerLeg',0,-.451,0);install(knee,[{part:'knee',sign:s}]);
    const foot=group(knee,'J_Bip_'+side+'_Foot',0,-.445,0);install(foot,[{part:'boot',sign:s}]);
    group(wrist,'J_Bip_'+side+'_Middle1',0,-.11,0);
    limbs.push({s,arm,elbow,wrist,thigh,knee,foot});
  }
  let phase=0,t=0;
  return {character,update(dt,moving,speed=1){
    t+=dt;phase+=dt*speed*6.1;
    pivot.position.y=1.035+(moving?Math.abs(Math.sin(phase))*.019:Math.sin(t*1.5)*.007);
    spine.rotation.set(moving?.08:.015,Math.sin(phase)*.04*(moving?1:0),0);
    head.rotation.set(-spine.rotation.x*.45,Math.sin(t*.65)*.045,0);
    for(const l of limbs){
      const w=moving?Math.sin(phase+(l.s<0?Math.PI:0)):0;
      l.arm.rotation.set(-w*.44,0,l.s*.10);l.elbow.rotation.set(-.14-Math.max(0,w)*.24,0,0);
      l.wrist.rotation.set(0,0,0);l.thigh.rotation.set(w*.43,0,l.s*.025);
      l.knee.rotation.set(Math.max(0,-w)*.63,0,0);l.foot.rotation.set(-Math.max(0,-w)*.22,0,0);
    }
  }};
}
// Bake a shared standing armor into a few static material batches for the
// companion squad. Same authored panels, no repeated per-robot skinning cost.
let companionTemplate;
export async function armorCompanionTemplate(){
  if(!companionTemplate)companionTemplate=createArmorRig().then(r=>{
    r.update(0,false);r.character.updateMatrixWorld(true);
    const groups=new Map();
    r.character.traverse(o=>{
      if(!o.isMesh)return;
      const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
      const geo=g.index?g.toNonIndexed():g;
      const key=o.material.uuid+Object.keys(geo.attributes).sort().join(',');
      if(!groups.has(key))groups.set(key,{material:o.material,parts:[]});
      groups.get(key).parts.push(geo);
    });
    const result=[];for(const {material,parts} of groups.values()){
      const geo=mergeGeometries(parts,false);if(geo)result.push({geometry:geo,material});
    }return result;
  });
  return companionTemplate;
}
