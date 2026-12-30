// Deterministic, surface-only details; never add to the collision footprint.
import { BLOCKS, BLOCK, ROAD, LANE_OFFSET, roadLine } from '../config.js';

export function streetFidelityPlan() {
  const arrows=[], tracks=[], repairs=[];
  for(let i=0;i<=BLOCKS;i++) for(let j=0;j<BLOCKS;j++){
    const line=roadLine(i), start=roadLine(j)+ROAD/2;
    for (const sign of [-1,1]) {
      // Existing traffic direction right = [-dz,dx]. Arrows are placed
      // before the approach stop line, away from the zebra crossing.
      const along=sign>0?BLOCK-12:12;
      arrows.push({x:line-sign*LANE_OFFSET,z:start+along,y:.028,sx:1.10,sz:2.7,ry:sign>0?0:Math.PI});
      arrows.push({x:start+along,z:line+sign*LANE_OFFSET,y:.028,sx:1.10,sz:2.7,ry:sign>0?Math.PI/2:-Math.PI/2});
      for(const wheel of [-.78,.78]){
        tracks.push({x:line-sign*LANE_OFFSET+wheel,z:start+BLOCK/2,y:.004,sx:.52,sz:BLOCK-10});
        tracks.push({x:start+BLOCK/2,z:line+sign*LANE_OFFSET+wheel,y:.004,sx:.52,sz:BLOCK-10,ry:Math.PI/2});
      }
    }
    if ((i*11+j*7)%3===0) {
      const along=17+(i*5+j*3)%13;
      repairs.push({x:line+1.25,z:start+along,y:.006,sx:1.9,sz:3.3,ry:.12});
      repairs.push({x:start+along,z:line-1.25,y:.006,sx:1.9,sz:3.3,ry:Math.PI/2+.12});
    }
  }
  return {arrows,tracks,repairs};
}

// Assign one storefront identity per building, not each pane.
export function storefrontStyle(index) {
  return (index*7+Math.floor(index/5))%4;
}
