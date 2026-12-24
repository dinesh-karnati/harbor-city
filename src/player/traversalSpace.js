// Height-aware collision for the superpowered character. Cars retain the existing
// road-plane collision world. Coordinates are metres and heights are absolute.
import { pushFromBox, pushFromCircle } from '../core/collision.js';
import { WORLD_LIMIT, SHORE_LIMIT } from '../config.js';
import { EMPIRE, DECK_Y } from '../world/nyc.js';
import { groundHeight } from '../world/layout.js';

export const BODY_HEIGHT = 1.8;
export const STEP_HEIGHT = 0.30;
const EPS = 0.015;
const inside = (b, x, z, pad = 0) => x >= b.minX-pad && x <= b.maxX+pad && z >= b.minZ-pad && z <= b.maxZ+pad;
const solid = (b, bottom=0, climbable=false) => ({ ...b, bottom, climbable });
function fromCenter(x,z,w,d,height,bottom=0,climbable=false) {
  return solid({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2,height},bottom,climbable);
}

export function createTraversalSpace(collision, layout, market = { steps:[], solids:[] }) {
  const buildings = layout.buildings.map(b => fromCenter(b.x,b.z,b.w+.32,b.d+.32,b.h+.35,0,true));
  const tower = [
    fromCenter(EMPIRE.x, EMPIRE.z, 30,30,60,8,true),
    fromCenter(EMPIRE.x, EMPIRE.z, 22,22,DECK_Y,60,true),
    fromCenter(EMPIRE.x, EMPIRE.z, 14,14,160,DECK_Y,true),
    fromCenter(EMPIRE.x, EMPIRE.z, 8,8,176,160,true),
    fromCenter(EMPIRE.x, EMPIRE.z, 23,23,DECK_Y+.20,DECK_Y-.25,false),
  ];
  // Building roof lips and air conditioners match the render geometry. Keep
  // existing wall/desk/street furniture colliders, without duplicating buildings.
  const occupied = new Set(layout.buildings.map(b=>[b.x-b.w/2,b.z-b.d/2,b.x+b.w/2,b.z+b.d/2].join(',')));
  const boxes = collision.boxes.filter(b=>!occupied.has([b.minX,b.minZ,b.maxX,b.maxZ].join(','))).map(b=>solid(b));
  const rooftopUnits = layout.buildings.map(b=>fromCenter(b.x+b.w*.18,b.z-b.d*.15,b.w*.29,b.d*.32,b.h+2.0,b.h+.35));
  const steps = market.steps.map(b=>solid(b));
  const all = [...buildings,...boxes,...tower,...rooftopUnits,...steps,...market.solids.map(b=>solid(b,b.bottom??0))];
  const climbable = [...buildings,...tower.filter(b=>b.climbable)];
  const cells=new Map(), size=16;
  for(const b of all)for(let x=Math.floor(b.minX/size);x<=Math.floor(b.maxX/size);x++)for(let z=Math.floor(b.minZ/size);z<=Math.floor(b.maxZ/size);z++){
    const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(b);
  }
  function candidates(x,z,r=0) {
    const found=new Set();
    for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let k=Math.floor((z-r)/size);k<=Math.floor((z+r)/size);k++){
      for(const b of cells.get(i+','+k)??[])found.add(b);
    }
    return found;
  }
  const floor=(x,z,maxY=Infinity)=>{
    let top=groundHeight(x,z);
    for(const b of candidates(x,z)) if(inside(b,x,z)&&b.height<=maxY+EPS)top=Math.max(top,b.height);
    return top;
  };
  function resolve(x,z,y,r,step=0) {
    const highest=y+step+EPS;
    let hit=false;
    for(let pass=0;pass<3;pass++){
      for(const b of candidates(x,z,r)){
        if(b.height<=highest||b.bottom>=y+BODY_HEIGHT-EPS)continue;
        const p=pushFromBox(x,z,r,b);if(p){x+=p.x;z+=p.z;hit=true;}
      }
      // Existing circles are small ground-level objects; a flying hero clears them.
      if(y<4)for(const c of collision.near(x,z,r))if(c.type==='circle'){
        const p=pushFromCircle(x,z,r,c);if(p){x+=p.x;z+=p.z;hit=true;}
      }
    }
    const cx=Math.max(-WORLD_LIMIT+r,Math.min(WORLD_LIMIT-r,x));
    const cz=Math.max(-WORLD_LIMIT+r,Math.min(SHORE_LIMIT-r,z));
    return {x:cx,z:cz,hit:hit||cx!==x||cz!==z};
  }
  function vertical(x,z,oldY,newY) {
    if(newY<=oldY){
      const top=floor(x,z,oldY+EPS);
      return newY<=top ? {y:top,landed:true,ceiling:false} : {y:newY,landed:false,ceiling:false};
    }
    let ceiling=Infinity;
    for(const b of candidates(x,z,.30))if(inside(b,x,z,.26)&&b.bottom>0&&b.bottom>=oldY+BODY_HEIGHT-EPS&&b.bottom<=newY+BODY_HEIGHT){
      ceiling=Math.min(ceiling,b.bottom-BODY_HEIGHT-EPS);
    }
    return {y:Math.min(newY,ceiling),landed:false,ceiling:ceiling!==Infinity};
  }
  function wall(x,z,y,yaw, maxGap=1.2) {
    let best=null;
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    for(const b of candidates(x,z,maxGap+0.5)){
      if(!b.climbable||y+0.5<b.bottom||y>=b.height-.05)continue;
      const faces=[
        {nx:-1,nz:0,sx:b.minX,sz:Math.max(b.minZ+.25,Math.min(b.maxZ-.25,z))},
        {nx:1,nz:0,sx:b.maxX,sz:Math.max(b.minZ+.25,Math.min(b.maxZ-.25,z))},
        {nx:0,nz:-1,sx:Math.max(b.minX+.25,Math.min(b.maxX-.25,x)),sz:b.minZ},
        {nx:0,nz:1,sx:Math.max(b.minX+.25,Math.min(b.maxX-.25,x)),sz:b.maxZ},
      ];
      for(const f of faces){
        if((x-f.sx)*f.nx+(z-f.sz)*f.nz < -EPS)continue;
        const gap=Math.hypot(x-f.sx,z-f.sz);
        const facing=-(fx*f.nx+fz*f.nz);
        if(gap>maxGap||facing<.2)continue;
        const score=gap+(1-facing)*.25;
        if(!best||score<best.score)best={...f,b,score};
      }
    }
    return best;
  }
  /** Segment raycast through actual layered solids; used by camera and energy tether. */
  function raycast(ox,oy,oz,dx,dy,dz,max,pad=.3) {
    let best=max;
    for(const b of all){
      let t0=0,t1=best;
      for(const [o,d,lo,hi] of [[ox,dx,b.minX-pad,b.maxX+pad],[oy,dy,b.bottom-pad,b.height+pad],[oz,dz,b.minZ-pad,b.maxZ+pad]]){
        if(Math.abs(d)<1e-8){if(o<lo||o>hi){t0=Infinity;break;}continue;}
        const a=(lo-o)/d,c=(hi-o)/d;t0=Math.max(t0,Math.min(a,c));t1=Math.min(t1,Math.max(a,c));if(t0>t1)break;
      }
      if(t0<=t1&&t0<best)best=t0;
    }
    return best;
  }
  function anchor(x,y,z,yaw,range=85){
    let best=null;
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    for(const b of climbable){
      if(b.height<y+5)continue;
      // Anchor on the roof edge facing the player (not the inaccessible centre).
      const tx=Math.max(b.minX,Math.min(b.maxX,x)),tz=Math.max(b.minZ,Math.min(b.maxZ,z));
      const dx=tx-x,dz=tz-z,dy=b.height+.65-y;
      const flat=Math.hypot(dx,dz),d=Math.hypot(flat,dy);
      if(d<5||d>range)continue;
      const alignment=flat<.01?0:(dx*fx+dz*fz)/flat;
      if(alignment<-.05)continue;
      const fromY=y+1.3,ny=b.height+.65-fromY,length=Math.hypot(dx,ny,dz);
      const clear=raycast(x,fromY,z,dx/length,ny/length,dz/length,length,0);
      if(clear<length-1.2)continue;
      const score=d+(1-alignment)*30;
      if(!best||score<best.score)best={x:tx,y:b.height+.65,z:tz,score};
    }
    return best;
  }
  return { floor,resolve,vertical,wall,anchor,raycast,boxes:all };
}
