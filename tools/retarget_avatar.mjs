// Retarget the existing CC0 Casual Walker clips onto a VRM 0 humanoid.
// The target's standard pose faces -Z. The source and game face +Z.
// Usage: node tools/retarget_avatar.mjs source.glb target.vrm output.glb
import fs from 'node:fs';
import * as T from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const [src, dest, out] = process.argv.slice(2);
function glb(file) {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12);
  return { j: JSON.parse(b.subarray(20, 20 + len)), bin: b.subarray(28 + len) };
}
const s = glb(src), d = glb(dest);
await MeshoptDecoder.ready;
const viewCache = new Map();
function view(i) {
  if (viewCache.has(i)) return viewCache.get(i);
  const v=s.j.bufferViews[i], e=v.extensions?.EXT_meshopt_compression;
  let b;
  if (e) {
    b = Buffer.alloc(e.count*e.byteStride);
    MeshoptDecoder.decodeGltfBuffer(b,e.count,e.byteStride,s.bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);
  } else b=s.bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength);
  viewCache.set(i,b); return b;
}
function accessor(i) {
  const a=s.j.accessors[i], b=view(a.bufferView), w={SCALAR:1,VEC3:3,VEC4:4}[a.type], bytes=a.componentType===5122?2:4;
  return Array.from({length:a.count},(_,k)=>Array.from({length:w},(_,c)=>{
    let off=(a.byteOffset??0)+(k*w+c)*bytes;
    return bytes===2 ? Math.max(-1,b.readInt16LE(off)/32767) : b.readFloatLE(off);
  }));
}
function rig(j) {
  const list=j.nodes.map(n=>({q:new T.Quaternion().fromArray(n.rotation??[0,0,0,1]),p:new T.Vector3().fromArray(n.translation??[0,0,0]),parent:-1}));
  j.nodes.forEach((n,i)=>(n.children??[]).forEach(c=>list[c].parent=i));
  function world(i, qs=list.map(n=>n.q), ps=list.map(n=>n.p), cache=new Map()) {
    if(cache.has(i))return cache.get(i);
    let n=list[i], q=qs[i].clone(), p=ps[i].clone();
    if(n.parent!==-1){const w=world(n.parent,qs,ps,cache);q.premultiply(w.q);p.applyQuaternion(w.q).add(w.p);}
    const result={q,p};cache.set(i,result);return result;
  }
  const rest=list.map((_,i)=>world(i));
  return { list,rest,world };
}
const sr=rig(s.j), dr=rig(d.j);
const names = Object.fromEntries(s.j.nodes.map((n,i)=>[n.name,i]));
const human=Object.fromEntries(d.j.extensions.VRM.humanoid.humanBones.map(x=>[x.bone,x.node]));
const pairs={hips:'hips',spine:'spine',chest:'spine1',upperChest:'chest',neck:'neck',head:'head'};
const child={hips:'spine',spine:'chest',chest:'upperChest',upperChest:'neck',neck:'head'};
for(const [side,suffix] of [['left','L'],['right','R']]){
  for(const [part,name] of Object.entries({Shoulder:'shoulder',UpperArm:'upperarm',LowerArm:'forearm',Hand:'hand',UpperLeg:'thigh',LowerLeg:'calf',Foot:'foot',Toes:'toe'})) pairs[side+part]=name+'_'+suffix;
  for(const [a,b] of Object.entries({Shoulder:'UpperArm',UpperArm:'LowerArm',LowerArm:'Hand',UpperLeg:'LowerLeg',LowerLeg:'Foot',Foot:'Toes'})) child[side+a]=side+b;
}
const turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI), turnInv=turn.clone().invert();
const mappings=new Map();
for(const [humanBone,sourceName] of Object.entries(pairs)){
  const ti=human[humanBone], si=names[sourceName];
  if(ti===undefined||si===undefined)continue;
  let correction=new T.Quaternion();
  const tc=human[child[humanBone]],sc=names[pairs[child[humanBone]]];
  // Preserve torso alignment and use directional alignment for limbs (A-pose -> T-pose).
  if(tc!==undefined&&sc!==undefined && /Arm|Leg|Shoulder|Foot/.test(humanBone)) {
    const td=dr.rest[tc].p.clone().sub(dr.rest[ti].p).normalize();
    const sd=sr.rest[sc].p.clone().sub(sr.rest[si].p).normalize().applyQuaternion(turn);
    correction.setFromUnitVectors(td,sd);
  }
  mappings.set(ti,{si,correction});
  if(/^(left|right)(UpperArm|LowerArm|Hand)$/.test(humanBone)) d.j.nodes[ti].name=sourceName;
}
const buffers=[d.bin];let length=d.bin.length;
function addAccessor(values,type){
  const width=type==='SCALAR'?1:type==='VEC3'?3:4, count=values.length/width;
  const pad=(4-length%4)%4;if(pad){buffers.push(Buffer.alloc(pad));length+=pad;}
  const data=Buffer.from(new Float32Array(values).buffer);
  const vi=d.j.bufferViews.length;d.j.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length});
  buffers.push(data);length+=data.length;
  const a={bufferView:vi,componentType:5126,count,type};
  if(type==='SCALAR'){a.min=[Math.min(...values)];a.max=[Math.max(...values)];}
  return d.j.accessors.push(a)-1;
}
function sampler(a,t,isQuat) {
  const {times,values}=a;
  let h=times.findIndex(x=>x>=t);if(h<0)h=times.length-1;
  if(h===0||times[h]===t)return values[h];
  const l=h-1,k=(t-times[l])/(times[h]-times[l]);
  if(isQuat)return new T.Quaternion().fromArray(values[l]).normalize().slerp(new T.Quaternion().fromArray(values[h]).normalize(),k).toArray();
  return values[l].map((v,i)=>T.MathUtils.lerp(v,values[h][i],k));
}
d.j.animations=[];
for(const name of ['idle','walk']){
  const a=s.j.animations.find(x=>x.name===name);
  const sp=a.channels.filter(c=>c.target.path==='rotation'||c.target.path==='translation').map(c=> {
    const sm=a.samplers[c.sampler];return {node:c.target.node,path:c.target.path,times:accessor(sm.input).flat(),values:accessor(sm.output)};
  });
  const start=Math.min(...sp.map(x=>x.times[0])),end=Math.max(...sp.map(x=>x.times.at(-1))), frames=Math.ceil((end-start)*30);
  const times=Array.from({length:frames+1},(_,i)=>(end-start)*i/frames);
  const result=new Map([...mappings.keys()].map(i=>[i,[]]));
  const hipPositions=[];
  for(const t of times){
    const sq=sr.list.map(n=>n.q.clone()),pp=sr.list.map(n=>n.p.clone());
    for(const ch of sp){const v=sampler(ch,start+t,ch.path==='rotation');if(ch.path==='rotation')sq[ch.node].fromArray(v).normalize();else pp[ch.node].fromArray(v);}
    const cache=new Map(), tq=dr.list.map(n=>n.q.clone()), desiredWorld=new Map();
    function solve(i) {
      if(desiredWorld.has(i))return desiredWorld.get(i);
      const parent=dr.list[i].parent, pq=parent===-1?new T.Quaternion():solve(parent);
      if(mappings.has(i)){
        const {si,correction}=mappings.get(i);
        const source=sr.world(si,sq,pp,cache).q, delta=source.clone().multiply(sr.rest[si].q.clone().invert());
        const w=turn.clone().multiply(delta).multiply(turnInv).multiply(correction).multiply(dr.rest[i].q);
        tq[i].copy(pq.clone().invert().multiply(w)).normalize();desiredWorld.set(i,w);return w;
      }
      const w=pq.clone().multiply(tq[i]);desiredWorld.set(i,w);return w;
    }
    for(const i of mappings.keys())solve(i);
    const tps=dr.list.map(n=>n.p.clone());
    const hip=human.hips, sourceHip=names.hips;
    // In-place motion: preserve vertical bounce but discard horizontal drift.
    tps[hip].y += (pp[sourceHip].y - sr.list[sourceHip].p.y)*0.9;
    // Plant the lowest foot relative to its own bind pose, not the source height.
    const footIds=[human.leftFoot,human.rightFoot,human.leftToes,human.rightToes].filter(Number.isInteger);
    const base=Math.min(...footIds.map(i=>dr.rest[i].p.y));
    const posed=Math.min(...footIds.map(i=>dr.world(i,tq,tps).p.y));
    tps[hip].y+= T.MathUtils.clamp(base-posed,-0.10,0.13);
    hipPositions.push(...tps[hip].toArray());
    for(const [i,values] of result){
      const q=tq[i]; if(values.length&&q.dot(new T.Quaternion().fromArray(values,values.length-4))<0){q.x*=-1;q.y*=-1;q.z*=-1;q.w*=-1;}
      values.push(...q.toArray());
    }
  }
  const anim={name,channels:[],samplers:[]},input=addAccessor(times,'SCALAR');
  for(const [i,values] of result){const output=addAccessor(values,'VEC4');anim.channels.push({sampler:anim.samplers.length,target:{node:i,path:'rotation'}});anim.samplers.push({input,output,interpolation:'LINEAR'});}
  anim.channels.push({sampler:anim.samplers.length,target:{node:human.hips,path:'translation'}});anim.samplers.push({input,output:addAccessor(hipPositions,'VEC3'),interpolation:'LINEAR'});
  d.j.animations.push(anim);
}
d.j.buffers[0].byteLength=length;
let js=Buffer.from(JSON.stringify(d.j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);
let bin=Buffer.concat(buffers);bin=Buffer.concat([bin,Buffer.alloc((4-bin.length%4)%4)]);
const header=Buffer.alloc(20), bh=Buffer.alloc(8);
header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+js.length+bin.length,8);header.writeUInt32LE(js.length,12);header.write('JSON',16);
bh.writeUInt32LE(bin.length);bh.write('BIN\0',4);
fs.writeFileSync(out,Buffer.concat([header,js,bh,bin]));
console.log(out,d.j.animations.map(a=>[a.name,a.channels.length]));
