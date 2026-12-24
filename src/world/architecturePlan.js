// Original Harbor City architecture rules: four families of real bays, not
// tiled window photos stretched across every tower. Pure and testable.
export const ARCHITECTURE = Object.freeze([
  {name:'warehouse', color:0x865e54, trim:0xb5a18b, glass:0x314252, pitch:3.55, bay:2.8, width:.69, height:.67, depth:.17},
  {name:'limestone', color:0xbda990, trim:0xe2c9a4, glass:0x303e53, pitch:3.4, bay:2.45, width:.62, height:.70, depth:.22},
  {name:'glass-office', color:0x485e6c, trim:0x728d9b, glass:0x2d5366, pitch:3.8, bay:2.65, width:.87, height:.83, depth:.09},
  {name:'terraced-residential', color:0xa2a4ab, trim:0xccbcb1, glass:0x3b455b, pitch:3.2, bay:3.05, width:.65, height:.72, depth:.20},
]);
export function architectureFamily(index){return ARCHITECTURE[(index*7+Math.floor(index/4)*3+Math.floor(index/13))%ARCHITECTURE.length];}
export function facadePlan(building,index,faceWidth) {
  const style=architectureFamily(index),base=3.8;
  const available=Math.max(0,building.h-base-.22);
  const floors=Math.max(1,Math.round(available/style.pitch)),bays=Math.max(2,Math.round(faceWidth/style.bay));
  const floorHeight=available/floors,bayWidth=faceWidth/bays;
  return {style,base,available,floors,bays,floorHeight,bayWidth};
}
export function selectArchitecture(buildings,focus,quality) {
  const lean=quality==='performance'||quality==='minimum';
  const high=(focus.y??0)>50;
  const radius=lean?39:66, limit=high?(lean?2:4):(lean?3:6);
  return buildings.map((b,i)=>({i,d:Math.hypot(Math.max(0,Math.abs(b.x-focus.x)-b.w/2),Math.max(0,Math.abs(b.z-focus.z)-b.d/2))}))
    .filter(q=>q.d<=radius).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,limit).map(q=>q.i);
}
