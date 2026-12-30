// A pedestrian night market built from low-cost shared geometry, original
// sign art, and the existing CC0 human rigs. No extra network assets or
// point lights: the city's existing lighting and emissive practicals do the work.
import * as THREE from 'three';
import { geo, mat, instances } from '../core/materials.js';
import { loadStreetAsset } from '../core/streetAssets.js';
import { createCrowdPoses } from '../npc/crowdPoses.js';
import { CURB_HEIGHT } from '../config.js';
import { MARKET_HEIGHT } from './marketLayout.js';

const solid = color => new THREE.MeshLambertMaterial({color});
const standard = (color,roughness=.72,metalness=.1) => new THREE.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.45});
const enamel=solid(0xffffff), steel=standard(0x2d3942,.66,.5), slate=solid(0x313c43);
const oak=standard(0x9c7855,.77,.04), white=solid(0xded1b9), black=solid(0x19202b);
const lampMaterial = new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
const warmGlow = new THREE.MeshBasicMaterial({color:new THREE.Color(1.35,.83,.41)});
const ledBand = new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
const unitPlane=new THREE.PlaneGeometry(1,1);
const sphere=new THREE.SphereGeometry(.5,8,6);
const cyl=new THREE.CylinderGeometry(.5,.5,1,8);
const roofShape=new THREE.Shape();
roofShape.moveTo(-.5,0);roofShape.lineTo(0,1);roofShape.lineTo(.5,0);roofShape.closePath();
const gable=new THREE.ExtrudeGeometry(roofShape,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
const capsule=new THREE.CapsuleGeometry(.35,.4,3,6);
const shirtColors=[0x647b8c,0xc57669,0xd9b77e,0x639c94,0x9682b9,0x9aa2a5,0x8f494c];
function label(ctx,text,x,y,size,color,weight=700,align='left') {
  ctx.fillStyle=color;ctx.textAlign=align;ctx.font=`${weight} ${size}px system-ui, sans-serif`;
  ctx.fillText(text,x,y);
}
function canvasMap(width,height,draw) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  draw(c.getContext('2d'),width,height);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}
const css = hex=> '#'+hex.toString(16).padStart(6,'0');
function signAtlas(stalls) {
  const w=384,h=112,columns=5,rows=2;
  const map=canvasMap(w*columns,h*rows,(ctx)=>{
    stalls.forEach(s=>{
      const x=s.id%columns*w,y=Math.floor(s.id/columns)*h,accent=css(s.color);
      ctx.fillStyle='#17212d';ctx.fillRect(x,y,w,h);
      ctx.fillStyle=accent;ctx.fillRect(x+8,y+8,5,h-16);
      ctx.strokeStyle='#52606c';ctx.lineWidth=2;ctx.strokeRect(x+4,y+4,w-8,h-8);
      label(ctx,String(s.id+1).padStart(2,'0'),x+28,y+36,14,accent,800);
      label(ctx,s.name,x+28,y+70,30,'#f2ece1',850);
      label(ctx,s.sub,x+29,y+90,13,accent,650);
      ctx.fillStyle=accent;ctx.fillRect(x+w-36,y+17,15,15);
    });
  });
  const material=new THREE.MeshBasicMaterial({map,color:0xffffff,toneMapped:false});
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute float marketTile;')
      .replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv = (uv * vec2(.985,.95) + vec2(.0075,.025) + vec2(mod(marketTile,5.0),1.0-floor(marketTile/5.0))) / vec2(5.0,2.0);');
  };
  material.customProgramCacheKey=()=> 'market-stall-atlas-v1';
  return material;
}
function entranceMap(){
  return canvasMap(960,220,(ctx,w,h)=>{
    ctx.fillStyle='#15222f';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#f4a75e';ctx.lineWidth=8;ctx.strokeRect(10,10,w-20,h-20);
    ctx.fillStyle='#6ad4c5';ctx.fillRect(26,27,34,166);
    label(ctx,'HARBOR / 04',w/2,58,25,'#7bdccd',750,'center');
    label(ctx,'AFTER DARK MARKET',w/2,135,64,'#fff2d6',900,'center');
    label(ctx,'EAT  •  SHOP  •  EXPLORE',w/2,180,24,'#eeb57f',650,'center');
    ctx.fillStyle='#ef937a';ctx.fillRect(w-60,27,34,166);
  });
}
const spec=(x,y,z,sx,sy,sz,color,ry=0)=>({x,y,z,sx,sy,sz,color,ry});
export function buildMarket(scene,layout) {
  if (!layout.center) return {update() {}};
  const {center,steps,stalls,entrances,benches,people,cart}=layout;
  const base=MARKET_HEIGHT;
  const market=new THREE.Group();
  market.name='After Dark Market';scene.add(market);
  const cubeBatches=new Map(), cylinderBatches=new Map(), sphereBatches=new Map();
  const push=(map,material,item)=>{
    if(!map.has(material))map.set(material,[]);
    map.get(material).push(item);
  };
  const cube=(material,...args)=>push(cubeBatches,material,spec(...args));
  const cylinder=(material,...args)=>push(cylinderBatches,material,spec(...args));
  const ball=(material,...args)=>push(sphereBatches,material,spec(...args));
  const roofList=[],signList=[],bulbs=[],cable=[],sleeves=[];
  // Continuous paving and three visible rises from curb height.
  const stepMaterial=solid(0x59656b);
  for(const step of steps){
    const sx=step.maxX-step.minX,sz=step.maxZ-step.minZ;
    const thickness=step.height-CURB_HEIGHT;
    cube(stepMaterial,center.x,CURB_HEIGHT+thickness/2,center.z,sx,thickness,sz);
    // Distinct contrasting nosings expose the depth of every rise.
    for(const side of [-1,1]){
      cube(oak,center.x,step.height-.03,center.z+side*(sz/2-.035),sx,.055,.055);
      cube(oak,center.x+side*(sx/2-.035),step.height-.03,center.z,.055,.055,sz);
    }
  }
  market.add(instances(geo.flat,mat.sidewalk,[spec(center.x,base+.005,center.z,33.85,1,33.85)],{receive:true}));
  // A warm steel-inlaid pavement spine hints at a real market wayfinding system.
  for (const side of [-1,1]) {
    cube(steel,center.x+side*6.9,base+.012,center.z,.035,.02,31.6);
    for(let z=-14;z<=14;z+=2)
      cube(ledBand,center.x+side*6.9,base+.025,center.z+z,.075,.02,.48,0x75b8b0);
  }

  for(const s of stalls){
    const {x,z,side,color}=s, top=base+2.62;
    for(const dx of [-2.4,2.4]) for(const dz of [-2.45,2.45])
      cube(steel,x+dx,base+1.35,z+dz,.16,2.70,.16);
    // Back wall: lightweight painted board, frame, two display shelves.
    cube(slate,s.backX,base+1.3,z,.16,2.60,4.8);
    cube(enamel,s.backX-side*.11,base+1.40,z,.025,2.20,4.55,color);
    for(const zz of [-1.65,1.65])
      cube(steel,s.backX-side*.16,base+1.25,z+zz,.08,2.35,.08);
    for(const y of [.88,1.62]){
      cube(oak,s.backX-side*.36,base+y,z,.70,.11,4.40);
      for(let k=0;k<5;k++)
        cube(enamel,s.backX-side*.40,base+y+.22,z-1.68+k*.84,.31,.34,.52,[0xe2cb99,0x717e8f,color,0xc09a79,0x4c5966][(s.id+k)%5]);
    }
    // Every stall has a deep counter, wood top, toe kick and colorful
    // face panels rather than a flat box copied ten times.
    cube(slate,s.counterX,base+.50,z,.82,1.00,4.48);
    cube(oak,s.counterX,base+1.09,z,1.02,.11,4.65);
    cube(steel,s.counterX-side*.43,base+.10,z,.08,.14,4.5);
    for(let k=0;k<4;k++)
      cube(enamel,s.counterX-side*.44,base+.55,z+(k-1.5)*1.10,.04,.74,1.00,
        k%2===0?color:((s.id%2)?0x303e4d:0x35424a));
    // The real gabled canopy has distinct material and a metal fascia;
    // the folds remain silhouetted even when bloom is disabled.
    roofList.push(spec(x,top,z,5.72,.68+(s.id%3)*.06,5.70,color));
    cube(steel,x,top+.015,z,5.77,.1,5.72);
    cube(steel,x-side*2.70,top+.14,z,.09,.38,5.66);
    const signX=x-side*2.78,faceYaw=-side*Math.PI/2;
    cube(black,signX,top-.20,z,.14,.61,4.65);
    signList.push(spec(signX-side*.08,top-.20,z,4.55,.57,1,undefined,faceYaw));
    cube(warmGlow,signX-side*.04,top-.53,z,.04,.035,4.7);
    // Side window framing and a shelf of small merchandise at street level.
    for(const dz of [-2.45,2.45]){
      cube(steel,x,base+1.10,z+dz,4.90,.08,.08);
      cube(enamel,x+side*.80,base+.68,z+dz,.95,.90,.06,color);
    }
    // Different silhouettes and colors by actual merchandise category.
    const counterY=base+1.16;
    if(s.kind==='produce'){
      for(let bin=0;bin<3;bin++){
        const zz=z-1.38+bin*1.38;
        cube(oak,s.counterX,counterY+.055,zz,.83,.11,1.17);
        for(let p=0;p<12;p++){
          const fruitColor=[0xe49337,0xa83842,0x80ab47][(bin+s.id)%3];
          ball(enamel,s.counterX+((p%3)-1)*.19,counterY+.18+Math.floor(p/9)*.10,zz+(Math.floor(p/3)%3-1)*.27,.23,.23,.23,fruitColor);
        }
      }
    } else if(s.kind==='food'){
      for(let p=0;p<5;p++){
        const zz=z+(p-2)*.76;
        cylinder(white,s.counterX,counterY+.075,zz,.43,.15,.43);
        cylinder(enamel,s.counterX,counterY+.159,zz,.33,.027,.33,[0xd0aa62,0xaf6550,0x87ad68][(p+s.id)%3]);
        if(p%2) cylinder(steel,s.counterX+side*.12,counterY+.21,zz+.18,.17,.27,.17);
        else {cube(oak,s.counterX-.12,counterY+.19,zz,.018,.015,.49);cube(oak,s.counterX-.08,counterY+.19,zz,.018,.015,.49);}
      }
    } else if(s.kind==='records'){
      for(let p=0;p<8;p++){
        const zz=z+(p-3.5)*.48;
        const sleeveColor=[0x8d75c7,0x4c8eac,0xcf704f,0xd5b47d,0x6d8a78][p%5];
        cube(enamel,s.counterX,counterY+.24,zz,.07,.48,.42,sleeveColor);
        sleeves.push(spec(s.counterX-side*.045,counterY+.24,zz,.29,.29,1,undefined,faceYaw));
      }
    } else if(s.kind==='clothes'){
      for(let p=0;p<5;p++) for(let k=0;k<3;k++){
        const zz=z+(p-2)*.73;
        cube(enamel,s.counterX,counterY+.055+k*.075,zz,.54,.075,.56,shirtColors[(p+k+s.id)%shirtColors.length]);
      }
      // Hanging tops are actual silhouette geometry: torso + sleeves.
      for(let p=0;p<4;p++){
        const zz=z+(p-1.5)*.86,c=shirtColors[(p+s.id)%shirtColors.length];
        cube(enamel,s.backX-side*.45,base+1.68,zz,.12,.65,.46,c);
        cube(enamel,s.backX-side*.45,base+1.82,zz-.28,.12,.30,.17,c);
        cube(enamel,s.backX-side*.45,base+1.82,zz+.28,.12,.30,.17,c);
      }
    } else {
      for(let p=0;p<4;p++){
        const zz=z+(p-1.5)*.92;
        cube(black,s.counterX,counterY+.13,zz,.45,.26,.52);
        cube(enamel,s.counterX-side*.235,counterY+.13,zz,.028,.16,.38,p%2?0x6fa1c7:0x7bc6be);
        cylinder(steel,s.counterX+.15,counterY+.25,zz+.11,.13,.18,.13);
      }
    }
  }
  for(const e of entrances){
    for(const dx of [-4.5,4.5]){
      cube(steel,e.x+dx,base+1.88,e.z,.29,3.76,.29);
      cube(enamel,e.x+dx,base+.34,e.z,.51,.68,.51,0x5a6a72);
      cube(ledBand,e.x+dx,base+1.70,e.z+e.side*.16,.06,2.65,.03,0x70d0bf);
    }
    cube(steel,e.x,base+3.46,e.z,9.15,.84,.32);
    const map=entranceMap();
    for(const side of [-1,1]){
      const panel=new THREE.Mesh(unitPlane,new THREE.MeshBasicMaterial({map,toneMapped:false}));
      panel.position.set(e.x,base+3.46,e.z+side*.175);
      panel.rotation.y=side===1?0:Math.PI;
      panel.scale.set(8.30,.82,1);
      market.add(panel);
    }
    cube(warmGlow,e.x,base+3.01,e.z+e.side*.11,9.04,.055,.10);
  }
  for(const b of benches){
    cube(oak,b.x,base+.48,b.z,.55,.12,2.20);
    for(const dz of [-.80,.80]) cube(steel,b.x,base+.20,b.z+dz,.40,.40,.13);
  }

  // Overhead festoon cables curve between paired stall-line supports.
  // Bright visible bulbs are one batch; no dozens of real-time point lights.
  for(const zOffset of [-12,-6,0,6,12]){
    let previous=null;
    for(let i=0;i<=16;i++){
      const t=i/16, xx=center.x-10.1+t*20.2, zz=center.z+zOffset;
      const yy=base+3.50-.55*Math.sin(t*Math.PI);
      if(previous)cable.push(previous.x,previous.y,previous.z,xx,yy,zz);
      previous={x:xx,y:yy,z:zz};
      if(i%2===0) bulbs.push(spec(xx,yy-.09,zz,.12,.16,.12,[0xffd3a0,0xffbb87,0xf9e2c0][i%3]));
    }
  }

  for(const [material,list] of cubeBatches) market.add(instances(geo.box,material,list));
  for(const [material,list] of cylinderBatches) market.add(instances(cyl,material,list));
  for(const [material,list] of sphereBatches) market.add(instances(sphere,material,list));
  market.add(instances(gable,enamel,roofList));
  market.add(instances(sphere,lampMaterial,bulbs));
  if(sleeves.length) market.add(instances(new THREE.CircleGeometry(.5,14),black,sleeves));
  const signGeometry=unitPlane.clone();
  signGeometry.setAttribute('marketTile',new THREE.InstancedBufferAttribute(Float32Array.from(stalls,s=>s.id),1));
  market.add(instances(signGeometry,signAtlas(stalls),signList));
  const wire=new THREE.BufferGeometry();
  wire.setAttribute('position',new THREE.Float32BufferAttribute(cable,3));
  market.add(new THREE.LineSegments(wire,new THREE.LineBasicMaterial({color:0x36424b})));

  // Textured CC0 street-food cart sits just off the main entrance. Retain a
  // compact physical counter as loading fallback so the obstacle is visible.
  if(cart){
    const stand=new THREE.Mesh(new THREE.BoxGeometry(3,1.3,1.5),oak);
    stand.position.set(cart.x,cart.y+.65,cart.z);market.add(stand);
    loadStreetAsset('market-food-cart').then(({scene:asset})=>{
      asset.position.set(cart.x,cart.y,cart.z);market.add(asset);stand.removeFromParent();
    }).catch(e=>console.warn('Market cart unavailable',e));
  }
  const actors=new THREE.Group(), fallback=new THREE.Group();
  market.add(actors,fallback);
  let rig=null,time=0,lastFocus=center,lastQuality="balanced";
  const fallbackBatches=[capsule,sphere,cyl,cyl].map((geometry,i)=>{
    const count=people.length*(i>=2?2:1),m=new THREE.InstancedMesh(geometry,
      i===1?mat.skin:i===2?mat.jeans:enamel,count);
    m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);fallback.add(m);return m;
  });
  const dummy=new THREE.Object3D(), color=new THREE.Color();
  const poseFallback=()=>{
    for(let i=0;i<people.length;i++){
      const p=people[i],s=p.size;
      const matrix=(mesh,slot,x,y,z,sx,sy,sz,dyaw=0,tilt=0)=>{
        dummy.position.set(x,y,z);dummy.rotation.set(tilt,p.yaw+dyaw,0);
        dummy.scale.set(sx,sy,sz);dummy.updateMatrix();mesh.setMatrixAt(slot,dummy.matrix);
      };
      const [torso,head,legs,arms]=fallbackBatches;
      matrix(torso,i,p.x,p.y+1.18*s,p.z,.71*s,.60*s,.53*s);
      torso.setColorAt(i,color.setHex(shirtColors[i%shirtColors.length]));
      matrix(head,i,p.x,p.y+1.68*s,p.z,.29*s,.36*s,.30*s);
      for(const [n,side] of [-1,1].entries()){
        const {yaw}=p, sway=p.waiting?0:Math.sin(p.phase)*side*.12;
        matrix(legs,i*2+n,p.x+Math.cos(yaw)*side*.13*s,p.y+.47*s,
          p.z-Math.sin(yaw)*side*.13*s,.16*s,.87*s,.17*s,0,sway);
        matrix(arms,i*2+n,p.x+Math.cos(yaw)*side*.29*s,p.y+1.17*s,
          p.z-Math.sin(yaw)*side*.29*s,.13*s,.59*s,.13*s,0,-sway);
        arms.setColorAt(i*2+n,color.setHex(shirtColors[i%shirtColors.length]));
      }
    }
    for(const mesh of fallbackBatches){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  };
  const indexes=people.map((_,i)=>i);
  createCrowdPoses(actors,people).then(result=>{
    rig=result;
    fallback.visible=false;
    update(0,lastFocus,lastQuality);
  }).catch(error=>console.warn('Market crowd rigs unavailable; keeping compact silhouettes.',error));
  function update(dt,focus,quality=lastQuality){
    lastQuality=quality;
    lastFocus=focus??lastFocus;
    time+=dt;
    const dist=Math.hypot(lastFocus.x-center.x,lastFocus.z-center.z);
    const lean=quality==="performance"||quality==="minimum";
    const visible=dist<(lean?62:88);
    const detailed=visible&&Boolean(rig)&&dist<(lean?26:52);
    actors.visible=detailed;fallback.visible=visible&&!detailed;
    if(!visible)return;
    for(const p of people) {
      if(p.role!=='walker')continue;
      const t=time*.13+p.offset*Math.PI*2;
      p.x=center.x+Math.sin(t)*3.8;p.z=center.z+Math.cos(t)*12.1;
      p.yaw=Math.atan2(Math.cos(t)*3.8,-Math.sin(t)*12.1);
      p.phase+=dt*4;
    }
    if(detailed)rig.update(indexes); else poseFallback();
  }
  update(0,center);
  return {update,people,get rigReady(){return Boolean(rig);}};
}
