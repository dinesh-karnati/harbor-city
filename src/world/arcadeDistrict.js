// A small, authored district at the central crossing. Original signs and
// storefront artwork are generated once; low-profile facade planes and a
// single batch of architectural details keep the area inexpensive to draw.
import * as THREE from 'three';
import { geo, instances } from '../core/materials.js';

import { arcadeShop, arcadeFaces } from './arcadeLayout.js';

function drawLabel(ctx, text, x, y, size, color, weight = 800, align = 'left') {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function scenery(ctx, s, x, y, w, h, variant) {
  // Draw a legible interior illustration rather than a blank glass rectangle.
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, s.dark); g.addColorStop(1, '#080e1b');
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#263143'; ctx.fillRect(x, y + h * .81, w, h * .19);
  ctx.strokeStyle = '#476071'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const xx = x + w * (i - .2) / 3;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * .52); ctx.lineTo(xx, y + h); ctx.stroke();
  }
  if (s.type === 'arcade') {
    for (let i = 0; i < 3; i++) {
      const xx = x + w * (.1 + i * .29), yy = y + h * (.23 + (i % 2) * .05);
      const ww = w * .22, hh = h * .6;
      ctx.fillStyle = '#243049'; ctx.fillRect(xx, yy, ww, hh);
      ctx.fillStyle = [s.color, s.secondary, '#a58aff'][i]; ctx.fillRect(xx + 3, yy, ww - 6, hh * .14);
      ctx.fillStyle = '#070d19'; ctx.fillRect(xx + 7, yy + hh * .19, ww - 14, hh * .30);
      ctx.strokeStyle = s.secondary; ctx.strokeRect(xx + 12, yy + hh * .23, ww - 24, hh * .22);
      ctx.fillStyle = '#c1d8ef'; ctx.fillRect(xx + 8, yy + hh * .58, ww - 16, 7);
      ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(xx + ww * .69, yy + hh * .66, 5, 0, 7); ctx.fill();
    }
  } else if (s.type === 'records') {
    for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) {
      const xx = x + 12 + i * (w - 24) / 5, yy = y + h * (.20 + row * .29);
      ctx.fillStyle = [s.color,'#d4667a','#688ca8','#c4ae92','#666594'][(i+row+variant)%5];
      ctx.fillRect(xx, yy, (w - 35) / 5, h * .24);
      ctx.fillStyle = '#222038'; ctx.beginPath(); ctx.arc(xx + w * .075, yy + h * .12, h * .09, 0, 7); ctx.fill();
      ctx.fillStyle = s.secondary; ctx.beginPath(); ctx.arc(xx + w * .075, yy + h * .12, 4, 0, 7); ctx.fill();
    }
  } else if (s.type === 'studio') {
    ctx.fillStyle = '#374766'; ctx.fillRect(x + w*.12, y + h*.2, w*.76, h*.55);
    ctx.strokeStyle = s.secondary; ctx.lineWidth = 5;
    for(let k=0;k<4;k++){ const xx=x+w*(.12+k*.25);ctx.beginPath();ctx.moveTo(xx,y+h*.2);ctx.lineTo(xx,y+h*.75);ctx.stroke(); }
    ctx.fillStyle = '#a98dff';ctx.fillRect(x+w*.12,y+h*.63,w*.76,5);
    drawLabel(ctx,'03',x+w*.5,y+h*.47,65,'#c4b3fa',900,'center');
  } else {
    ctx.fillStyle = '#8a624e';ctx.fillRect(x+w*.07,y+h*.58,w*.86,h*.15);
    ctx.fillStyle = '#e0c79d';ctx.fillRect(x+w*.12,y+h*.24,w*.76,h*.13);
    for(let i=0;i<5;i++){ctx.fillStyle=i%2?s.secondary:'#9c967d';ctx.fillRect(x+w*(.17+i*.14),y+h*.28,14,h*.08);}
    ctx.fillStyle = '#d3d4c9';ctx.fillRect(x+w*.56,y+h*.43,w*.22,h*.16);
  }
  // Window reflections: subdued translucent bands, not a solid emissive wall.
  ctx.fillStyle = 'rgba(190,228,255,.10)';
  ctx.beginPath();ctx.moveTo(x+w*.09,y);ctx.lineTo(x+w*.40,y);ctx.lineTo(x+w*.84,y+h);ctx.lineTo(x+w*.60,y+h);ctx.closePath();ctx.fill();
  ctx.restore();
}

function facadeMap(s, variant, width = 1280, height = 640) {
  const c = document.createElement('canvas'); c.width = width; c.height = height;
  const ctx = c.getContext('2d');
  ctx.fillStyle = s.dark; ctx.fillRect(0,0,width,height);
  // Upper panel, signature colour, distinct brand typography.
  ctx.fillStyle = '#121923'; ctx.fillRect(18,18,width-36,174);
  ctx.fillStyle = s.color; ctx.fillRect(18,18,12,174);
  drawLabel(ctx, variant ? s.alt : s.name, 60, 112, variant ? 73 : 82, '#f3f0e9');
  drawLabel(ctx, s.sub, 65, 159, 31, s.secondary, 600);
  // Small geometric icon, like an original label mark.
  ctx.strokeStyle = s.color; ctx.lineWidth = 12;
  ctx.strokeRect(width-190,63,86,86);
  ctx.fillStyle=s.secondary;ctx.fillRect(width-167,86,40,40);
  ctx.fillStyle = s.color; ctx.fillRect(0,200,width,9);
  ctx.fillStyle = '#242d3e'; ctx.fillRect(0,215,width,370);
  for(let i=0;i<3;i++){
    const x=42+i*408;
    scenery(ctx,s,x,240,386,315,variant+i);
    ctx.strokeStyle='#4b5364';ctx.lineWidth=12;ctx.strokeRect(x,240,386,315);
    ctx.fillStyle = '#262d3b'; ctx.fillRect(x,550,386,27);
  }
  // Separate entry line and believable scale cues.
  ctx.strokeStyle = '#9da7b2';ctx.lineWidth=4;
  ctx.strokeRect(453,239,374,317);ctx.fillStyle='#b7c0ce';ctx.fillRect(777,421,9,47);
  ctx.fillStyle = '#21252f';ctx.fillRect(0,585,width,55);
  ctx.fillStyle = s.secondary;ctx.fillRect(43,600,53,8);ctx.fillRect(width-96,600,53,8);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  return tex;
}

function marqueeMap(s) {
  const c=document.createElement('canvas'); c.width=384;c.height=896;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#101827';ctx.fillRect(0,0,384,896);
  ctx.strokeStyle=s.color;ctx.lineWidth=12;ctx.strokeRect(12,12,360,872);
  ctx.fillStyle=s.color;ctx.fillRect(30,32,324,12);
  const lettering={arcade:['AFTER','GLOW'],records:['SIDE','A'],studio:['STUDIO','03'],cafe:['MOON','MILK']}[s.type];
  drawLabel(ctx,lettering[0],192,250,62,'#f4f0ec',900,'center');
  drawLabel(ctx,lettering[1],192,326,72,s.secondary,900,'center');
  ctx.strokeStyle=s.color;ctx.lineWidth=14;ctx.beginPath();ctx.arc(192,525,97,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=s.secondary;ctx.fillRect(154,487,76,76);
  drawLabel(ctx, s.alt.split(' • ')[0],192,715,45,'#dfe5ee',800,'center');
  drawLabel(ctx, 'HARBOR / 03',192,819,26,s.secondary,600,'center');
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  return tex;
}

const trimMaterial = new THREE.MeshLambertMaterial({color:0x313e50});
const bandMaterial = new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false});

export function buildArcadeDistrict(scene, buildings) {
  const trim = [], accents = [];
  for(const b of buildings.filter(b=>Math.abs(b.x)<25 && Math.abs(b.z)<25)) {
    const s = arcadeShop(b);
    arcadeFaces(b).forEach((face,i)=>{
      const map=facadeMap(s,i);
      const material=new THREE.MeshBasicMaterial({map, color:0xeeeeee});
      const panel=new THREE.Mesh(plane,material);
      panel.position.set(face.x,3.47,face.z);
      panel.rotation.y=face.yaw;
      panel.scale.set(face.width,6.60,1);
      scene.add(panel);
      // A compact landmark above eye level, distinct from the old giant ads.
      if (i === 0) {
        const marquee = new THREE.Mesh(plane, new THREE.MeshBasicMaterial({map:marqueeMap(s)}));
        marquee.position.set(face.x+Math.sin(face.yaw)*.08,10.15,face.z+Math.cos(face.yaw)*.08);
        marquee.rotation.y=face.yaw; marquee.scale.set(3.2,6.9,1);
        scene.add(marquee);
      }
      const normal={ x:Math.sin(face.yaw),z:Math.cos(face.yaw)};
      const tangent={ x:Math.cos(face.yaw),z:-Math.sin(face.yaw)};
      const at=(u,y,out)=>({ x:face.x+tangent.x*u+normal.x*out,y,z:face.z+tangent.z*u+normal.z*out,ry:face.yaw });
      // Shallow relief: canopies and metal mullions, no collision intrusion.
      trim.push({...at(0,4.75,.10),sx:face.width,sy:.16,sz:.22});
      for (const u of [-face.width/2+.12, -face.width/6,face.width/6,face.width/2-.12]) {
        trim.push({...at(u,1.95,.025),sx:.13,sy:3.55,sz:.11});
      }
      accents.push({...at(0,4.84,.11),sx:face.width-.35,sy:.035,sz:.05,color:new THREE.Color(s.color).getHex()});
    });
  }
  if(trim.length) scene.add(instances(geo.box,trimMaterial,trim));
  if(accents.length) scene.add(instances(geo.box,bandMaterial,accents));
}
const plane = new THREE.PlaneGeometry(1,1);
