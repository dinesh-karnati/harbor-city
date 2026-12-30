// Original procedural art. Shared generated textures and bounded batches.
import * as THREE from 'three';
import { geo, instances } from '../core/materials.js';
import { streetFidelityPlan } from './streetFidelityPlan.js';

function canvasTexture(w,h,draw) {
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;return tex;
}
function decalMaterial(map,opacity) {
  return new THREE.MeshLambertMaterial({map,transparent:true,opacity,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
}
export function buildStreetFidelity(scene) {
  const plan=streetFidelityPlan();
  const arrow=canvasTexture(128,256,(ctx,w,h)=>{
    ctx.fillStyle='#efeadb';
    ctx.beginPath();ctx.moveTo(w*.50,h*.07);ctx.lineTo(w*.91,h*.43);
    ctx.lineTo(w*.65,h*.43);ctx.lineTo(w*.65,h*.94);ctx.lineTo(w*.35,h*.94);
    ctx.lineTo(w*.35,h*.43);ctx.lineTo(w*.09,h*.43);ctx.closePath();ctx.fill();
    // Scattered imperfections remain transparent and reveal the actual road.
    ctx.globalCompositeOperation='destination-out';
    for(let k=0;k<165;k++){ctx.globalAlpha=.18+(k%4)*.13;ctx.fillRect((k*43)%w,(k*67)%h,1+k%4,1+(k*7)%5);}
  });
  // Plane UV's up is -Z; rotate arrow image to point along local +Z.
  arrow.center.set(.5,.5);arrow.rotation=Math.PI;
  const track=canvasTexture(32,128,(ctx,w,h)=>{
    const grad=ctx.createLinearGradient(0,0,w,0);
    grad.addColorStop(0,'rgba(21,20,19,0)');grad.addColorStop(.5,'rgba(21,20,19,.55)');grad.addColorStop(1,'rgba(21,20,19,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-in';const fade=ctx.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,'transparent');fade.addColorStop(.1,'white');fade.addColorStop(.9,'white');fade.addColorStop(1,'transparent');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  });
  const repair=canvasTexture(128,128,(ctx,w,h)=>{
    ctx.fillStyle='rgba(27,29,30,.62)';ctx.beginPath();
    ctx.moveTo(9,17);ctx.lineTo(106,9);ctx.lineTo(119,28);ctx.lineTo(112,111);ctx.lineTo(18,119);ctx.lineTo(6,92);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(15,17,19,.7)';ctx.lineWidth=2;ctx.stroke();
    ctx.globalCompositeOperation='destination-out';
    for(let k=0;k<220;k++){ctx.globalAlpha=.25;ctx.fillRect((k*17)%w,(k*31)%h,1+k%3,1+k%2);}
  });
  scene.add(instances(geo.flat,decalMaterial(arrow,.9),plan.arrows,{receive:true,radius:125}));
  scene.add(instances(geo.flat,decalMaterial(track,.32),plan.tracks,{receive:true,radius:95}));
  scene.add(instances(geo.flat,decalMaterial(repair,.32),plan.repairs,{receive:true,radius:85}));
}

// Original storefront imagery, not photographs pasted onto entire buildings.
// Four reusable interior types are drawn at a high enough resolution for the
// sidewalk camera; glazed reflections and mullions make the scene read as depth.
export function createStorefrontMaterials(){
  const themes=[
    {wall:'#a17a52',floor:'#614c3c',accent:'#e0ae69',type:0},
    {wall:'#587273',floor:'#425052',accent:'#b8d5c3',type:1},
    {wall:'#825968',floor:'#553e50',accent:'#d4a1b2',type:2},
    {wall:'#526178',floor:'#384254',accent:'#b4c7e5',type:3}
  ];
  return themes.map(({wall,floor,accent,type})=>{
    const map=canvasTexture(256,256,(c,w,h)=>{
      c.fillStyle='#252d33';c.fillRect(0,0,w,h);
      c.fillStyle=wall;c.beginPath();c.moveTo(31,31);c.lineTo(225,31);c.lineTo(213,178);c.lineTo(43,178);c.closePath();c.fill();
      c.fillStyle=floor;c.beginPath();c.moveTo(43,178);c.lineTo(213,178);c.lineTo(256,256);c.lineTo(0,256);c.closePath();c.fill();
      c.strokeStyle='rgba(13,19,25,.35)';c.lineWidth=2;
      for(let k=0;k<7;k++){c.beginPath();c.moveTo(48+k*27,178);c.lineTo(k*43-4,256);c.stroke();}
      for(let k=0;k<4;k++){
        const x=54+k*48;c.fillStyle='#393536';c.fillRect(x,50,37,109);
        c.fillStyle=accent;
        if(type===0||type===2){for(let r=0;r<4;r++){c.fillStyle='#29282a';c.fillRect(x,59+r*23,37,3);for(let n=0;n<4;n++){c.fillStyle=[accent,'#92664a','#d1c1ac','#47565c'][(r+n+k)%4];c.fillRect(x+2+n*8,63+r*23,6,14);}}}
        else { c.fillRect(x+6,68,25,41);c.fillStyle='#293338';c.fillRect(x+5,129,28,26);}
      }
      c.fillStyle='#2e3336';c.fillRect(35,164,186,15);c.fillRect(48,179,10,38);c.fillRect(198,179,10,38);
      for(const x of [56,128,200]) {
        const glow=c.createRadialGradient(x,24,1,x,24,31);glow.addColorStop(0,'rgba(255,225,175,.8)');glow.addColorStop(1,'rgba(255,210,142,0)');
        c.fillStyle=glow;c.fillRect(x-32,0,64,60);c.fillStyle='#f5dbac';c.fillRect(x-10,15,20,4);
      }
      const ref=c.createLinearGradient(0,0,256,256);ref.addColorStop(0,'rgba(144,179,212,.25)');ref.addColorStop(.5,'rgba(153,176,204,.025)');ref.addColorStop(1,'rgba(117,147,193,.18)');
      c.fillStyle=ref;c.fillRect(0,0,w,h);
      c.fillStyle='#263137';c.fillRect(0,0,w,8);c.fillRect(0,248,w,8);c.fillRect(0,0,8,h);c.fillRect(248,0,8,h);c.fillRect(125,0,5,h);c.fillRect(0,83,w,4);
      c.fillStyle='rgba(204,222,230,.16)';c.beginPath();c.moveTo(12,83);c.lineTo(85,8);c.lineTo(102,8);c.lineTo(28,83);c.closePath();c.fill();
    });
    return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.28,roughness:.49,metalness:.08,envMapIntensity:.4});
  });
}
