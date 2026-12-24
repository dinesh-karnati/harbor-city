// Architectural close-detail layer. The original low-cost city silhouettes are
// retained at distance. Each visible nearby building is only 3 geometry batches;
// each window has a geometric inset, dark reveals, frame, sill and glass.
import * as THREE from 'three';
import { facadePlan, selectArchitecture } from './architecturePlan.js';

const tmpColor=new THREE.Color();
class SurfaceBatch {
  constructor(){this.p=[];this.n=[];this.c=[];this.uv=[];}
  quad(points,color,uv=[[0,0],[1,0],[1,1],[0,1]]){
    const [a,b,c]=points;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    tmpColor.set(color);
    for(const index of [0,1,2,0,2,3]){
      this.p.push(...points[index]);this.n.push(nx,ny,nz);this.c.push(tmpColor.r,tmpColor.g,tmpColor.b);this.uv.push(...uv[index]);
    }
  }
  mesh(material){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));g.computeBoundingSphere();
    return new THREE.Mesh(g,material);
  }
}
const masonry=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,envMapIntensity:.1});
const glass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29,metalness:.38,envMapIntensity:.83});
// Original window shading: a dark perimeter, dim reflected sky, a warm room
// in selected windows. Uses per-window UVs and color, not a second render pass.
glass.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vRoomUv;')
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvRoomUv=uv;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vRoomUv;')
    .replace('#include <color_fragment>',`#include <color_fragment>
      float border=smoothstep(0.0,0.09,min(min(vRoomUv.x,1.0-vRoomUv.x),min(vRoomUv.y,1.0-vRoomUv.y)));
      float warm=smoothstep(0.08,0.21,diffuseColor.r-diffuseColor.b);
      float ceiling=smoothstep(0.72,1.0,vRoomUv.y);
      float shade=0.58+0.50*border+0.22*ceiling;
      float reflection=0.10*smoothstep(0.08,0.13,abs(vRoomUv.x-vRoomUv.y*0.48-0.16));
      diffuseColor.rgb*=shade;
      diffuseColor.rgb+=vec3(0.09,0.12,0.18)*reflection*(1.0-warm);
    `)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float roomGlow=smoothstep(0.12,0.32,diffuseColor.r-diffuseColor.b);
      totalEmissiveRadiance+=diffuseColor.rgb*roomGlow*(0.7+0.5*ceiling)*border;
    `);
};
glass.customProgramCacheKey=()=>'harbor-window-room-v1';
// uv support is required even without a texture map.
glass.defines={...glass.defines,USE_UV:''};
const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.22,envMapIntensity:.44});
const lightRooms=[0xe6b471,0xd8a16e,0xf5d39f,0xc0b1aa];
function shade(color,factor){return new THREE.Color(color).multiplyScalar(factor);}

export function buildDetailedFacade(b,index) {
  const walls=new SurfaceBatch(),panes=new SurfaceBatch(),frames=new SurfaceBatch();
  const faces=[
    {x:b.x,z:b.z+b.d/2,tx:1,tz:0,nx:0,nz:1,width:b.w},
    {x:b.x,z:b.z-b.d/2,tx:-1,tz:0,nx:0,nz:-1,width:b.w},
    {x:b.x+b.w/2,z:b.z,tx:0,tz:-1,nx:1,nz:0,width:b.d},
    {x:b.x-b.w/2,z:b.z,tx:0,tz:1,nx:-1,nz:0,width:b.d},
  ];
  for(const [faceIndex,f] of faces.entries()){
    const {style,base,floors,bays,floorHeight,bayWidth}=facadePlan(b,index,f.width);
    const p=(u,y,d)=>[f.x+f.tx*u+f.nx*d,y,f.z+f.tz*u+f.nz*d];
    const rect=(batch,u0,y0,u1,y1,d,color)=>{if(u1-u0>1e-4&&y1-y0>1e-4)batch.quad([p(u0,y0,d),p(u1,y0,d),p(u1,y1,d),p(u0,y1,d)],color);};
    const reveal=(u0,y0,u1,y1,inner,outer,color)=>{
      // Four visible cavity sides, double-sided by correct inward facing normals.
      walls.quad([p(u0,y0,outer),p(u0,y0,inner),p(u0,y1,inner),p(u0,y1,outer)],color);
      walls.quad([p(u1,y0,inner),p(u1,y0,outer),p(u1,y1,outer),p(u1,y1,inner)],color);
      walls.quad([p(u0,y0,inner),p(u0,y0,outer),p(u1,y0,outer),p(u1,y0,inner)],color);
      walls.quad([p(u0,y1,outer),p(u0,y1,inner),p(u1,y1,inner),p(u1,y1,outer)],color);
    };
    for(let row=0;row<floors;row++){
      const bottom=base+row*floorHeight,top=bottom+floorHeight;
      const band=style.name==='glass-office'?.070:.12;
      rect(walls,-f.width/2,bottom,f.width/2,bottom+band,style.depth+.04,shade(style.trim,.86));
      // Complete wall cells, so baked distant textures cannot show through.
      for(let col=0;col<bays;col++){
        const l=-f.width/2+col*bayWidth,r=l+bayWidth;
        const left=l+(bayWidth*(1-style.width))*.5,right=r-(bayWidth*(1-style.width))*.5;
        const lower=bottom+floorHeight*(1-style.height)*.51,upper=top-floorHeight*(1-style.height)*.49;
        const d=style.depth, inner=.035;
        const tone=.92+((index*19+row*13+col*3+faceIndex)%11)*.014;
        rect(walls,l,bottom+band,r,lower,d,shade(style.color,tone));
        rect(walls,l,lower,left,upper,d,shade(style.color,tone*.96));
        rect(walls,right,lower,r,upper,d,shade(style.color,tone*1.02));
        rect(walls,l,upper,r,top,d,shade(style.color,tone));
        reveal(left,lower,right,upper,inner,d,shade(style.color,.52));
        const lit=((index*7+row*11+col*13+faceIndex*17)%13)<(row<2?5:3);
        const c=lit?lightRooms[(row+col+index)%lightRooms.length]:shade(style.glass,.80+((col+row)%4)*.08);
        rect(panes,left+.018,lower+.018,right-.018,upper-.018,inner+.009,c);
        const trimWidth=style.name==='glass-office'?.035:.048;
        // Inset material frame, slim center division and top edge.
        rect(frames,left,lower,left+trimWidth,upper,d+.016,style.trim);
        rect(frames,right-trimWidth,lower,right,upper,d+.016,style.trim);
        rect(frames,left,upper-trimWidth,right,upper,d+.016,style.trim);
        rect(frames,left,lower,right,lower+trimWidth,d+.016,style.trim);
        if(row%3!==2||style.name==='glass-office')rect(frames,(left+right)/2-.016,lower,(left+right)/2+.016,upper,inner+.022,shade(style.trim,.75));
        // Sills project into space; the source facade was completely flat.
        const sill=style.name==='glass-office'?.05:.14, y=lower-.055;
        rect(walls,left-.055,y-.055,right+.055,y+.035,d+sill,shade(style.trim,.76));
        walls.quad([p(left-.055,y+.035,d+sill),p(right+.055,y+.035,d+sill),p(right+.055,y+.035,d),p(left-.055,y+.035,d)],style.trim);
      }
      if(style.name==='limestone'&&row%4===3)rect(walls,-f.width/2,top-.13,f.width/2,top,style.depth+.18,style.trim);
      if(style.name==='terraced-residential'&&row%3===1){
        // Shallow balcony fascia and delicate railing; geometry is ornamental,
        // the physical roof and wall bounds remain the same as the base city.
        const left=-f.width/2+.35,right=f.width/2-.35;
        rect(walls,left,bottom+.18,right,bottom+.32,style.depth+.22,style.trim);
        rect(frames,left,bottom+.76,right,bottom+.8,style.depth+.24,0x343c49);
        for(let u=left;u<right;u+=.7)rect(frames,u,bottom+.32,u+.034,bottom+.76,style.depth+.24,0x50565f);
      }
    }
    const roofY=b.h-.22;
    rect(walls,-f.width/2,Math.max(base,roofY-.18),f.width/2,b.h,style.depth+.09,style.trim);
  }
  const group=new THREE.Group();group.name='Architecture '+index;
  const shell=walls.mesh(masonry),detail=frames.mesh(metal),windows=panes.mesh(glass);
  shell.receiveShadow=true;detail.receiveShadow=true;
  group.add(shell,detail,windows);return group;
}

export function createArchitecture(scene,buildings){
  const groups=new Map();let last={x:Infinity,z:Infinity,y:Infinity,quality:null};
  return {update(focus,quality){
    if(Math.hypot(focus.x-last.x,focus.z-last.z)<4&&Math.abs((focus.y??0)-last.y)<8&&quality===last.quality)return;
    last={x:focus.x,z:focus.z,y:focus.y??0,quality};
    const wanted=new Set(selectArchitecture(buildings,focus,quality));
    for(const [i,g] of groups)g.visible=wanted.has(i);
    for(const i of wanted)if(!groups.has(i)){const group=buildDetailedFacade(buildings[i],i);groups.set(i,group);scene.add(group);}
    // Keep a small warm cache. The original far building meshes never vanish.
    if(groups.size>14)for(const [i,g] of groups){
      if(wanted.has(i))continue;
      scene.remove(g);g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});groups.delete(i);if(groups.size<=14)break;
    }
  },get count(){return [...groups.values()].filter(x=>x.visible).length;}};
}
