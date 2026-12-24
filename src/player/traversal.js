// Pure flight, wall-running and energy-tether movement. Spatial collision is
// height-aware and substepped, so boosting cannot pass through tall buildings.
import { pushFromCircle } from '../core/collision.js';
import { RADIUS, WALK, SPRINT, GRAVITY, JUMP_SPEED } from './movement.js';
import { STEP_HEIGHT } from './traversalSpace.js';

export const MAX_ALTITUDE=225;
export const FLIGHT_SPEED=22;
export const BOOST_SPEED=42;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const turnToward=(a,b,dt)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.min(1,dt*14);
const ease=(v,target,rate,dt)=>target+(v-target)*Math.exp(-rate*dt);

export function resetTraversal(walker) {
  Object.assign(walker,{mode:'ground',vx:0,vz:0,anchor:null,rope:0,climb:null,boosting:false,dashTime:0,dashCooldown:0});
  return walker;
}
export const airborne = s=>s.mode==='flight'||s.mode==='swing'||s.mode==='glide'||s.mode==='climb'||!s.grounded;
export const powered = s=>s.mode!=='ground';
export function stepTraversal(s,input,yaw,dt,space,movers=[]) {
  if(!s.mode)resetTraversal(s);
  if(!(dt>0))return null;
  let event=null;
  s.dashTime=Math.max(0,(s.dashTime??0)-dt);s.dashCooldown=Math.max(0,(s.dashCooldown??0)-dt);
  const fx=Math.sin(yaw),fz=Math.cos(yaw);
  let dx=fx*input.forward-fz*input.side,dz=fz*input.forward+fx*input.side;
  const len=Math.hypot(dx,dz);if(len){dx/=len;dz/=len;}
  // Fictional dash burst is still constrained by the same swept collision.
  if(input.dash&&s.dashCooldown===0&&s.mode!=='climb'&&s.mode!=='swing'){s.dashTime=.26;s.dashCooldown=1.25;if(!len){dx=fx;dz=fz;}s.vx=dx*(s.mode==='flight'?48:21);s.vz=dz*(s.mode==='flight'?48:21);event='Dash pulse';}
  if(input.toggleFlight) {
    if(s.mode==='flight'){s.mode='glide';event='Flight released';}
    else{ s.mode='flight';s.anchor=null;s.climb=null;s.grounded=false;s.y+=.045;s.vy=Math.max(s.vy,4);event='Flight engaged'; }
  }
  if(input.grapplePressed&&s.mode!=='climb'){
    const a=space.anchor(s.x,s.y,s.z,yaw);
    if(a){
      s.anchor=a;s.climb=null;s.mode='swing';s.grounded=false;
      const d=Math.hypot(a.x-s.x,a.y-(s.y+1.2),a.z-s.z);
      s.rope=Math.max(5,d);
      const h=Math.hypot(a.x-s.x,a.z-s.z)||1;
      s.vx=fx*14+(a.x-s.x)/h*3;s.vz=fz*14+(a.z-s.z)/h*3;s.vy=Math.max(15,s.vy);
      event='Energy tether attached';
    } else event='Face a rooftop within tether range';
  }
  if(s.mode==='swing'&&!input.grappleHeld){s.mode='glide';s.anchor=null;event='Tether released';}
  if(s.mode==='climb'&&!input.climbHeld){s.mode='glide';s.climb=null;event='Wall released';}
  if(input.climbHeld&&s.mode!=='climb'&&s.mode!=='swing'){
    const wall=space.wall(s.x,s.z,s.y,s.yaw,1.35);
    if(wall){s.climb=wall;s.mode='climb';s.anchor=null;s.vx=s.vz=s.vy=0;s.grounded=false;event='Wall climb engaged';}
  }
  if(s.mode==='climb'){
    const c=s.climb;
    // Keep a fixed clearance outside the facade and climb vertically.
    s.yaw=Math.atan2(-c.nx,-c.nz);
    s.x=c.sx+c.nx*(RADIUS+.06);s.z=c.sz+c.nz*(RADIUS+.06);
    const climbSpeed=input.sprint?12:7;
    s.y=Math.max(space.floor(s.x,s.z,s.y),s.y+(input.forward||0)*climbSpeed*dt);
    s.speed=Math.abs(input.forward)*climbSpeed;
    if(s.y>=c.b.height-.10){
      // Mantle the lip only after the feet reach the actual rooftop.
      const x=c.sx-c.nx*.7,z=c.sz-c.nz*.7;
      const r=space.resolve(x,z,c.b.height+.04,RADIUS);
      s.x=r.x;s.z=r.z;s.y=c.b.height+.04;s.climb=null;s.mode='ground';s.grounded=true;s.vx=s.vz=s.vy=0;event='Rooftop reached';
    } else if(input.jump){s.vx=c.nx*6;s.vz=c.nz*6;s.vy=7;s.mode='glide';s.climb=null;event='Wall leap';}
    s.boosting=false;return event;
  }
  // A movement request is discrete per rendered frame; physics itself is
  // advanced in short slices at no more than 1/120 second.
  const n=Math.max(1,Math.ceil(Math.min(dt,.125)*120)),h=Math.min(dt,.125)/n;
  if(s.mode==='ground'&&input.jump&&s.grounded){s.vy=JUMP_SPEED;s.grounded=false;}
  const oldX=s.x,oldZ=s.z;
  for(let i=0;i<n;i++){
    const prevY=s.y;
    if(s.mode==='flight'){
      const speed=s.dashTime>0?48:input.sprint?BOOST_SPEED:FLIGHT_SPEED;
      if(s.dashTime>0&&!len){const v=Math.hypot(s.vx,s.vz)||1;dx=s.vx/v;dz=s.vz/v;}
      s.vx=ease(s.vx,dx*speed,5.4,h);s.vz=ease(s.vz,dz*speed,5.4,h);
      s.vy=ease(s.vy,((input.ascend?1:0)-(input.descend?1:0))*(input.sprint?21:12),5.8,h);
      s.grounded=false;
    } else if(s.mode==='swing'&&s.anchor){
      s.vx+=dx*16*h;s.vz+=dz*16*h;s.vy-=GRAVITY*h;
      s.rope=Math.max(5,s.rope-(input.ascend?12:2.4)*h);
      if(input.descend)s.rope=Math.min(95,s.rope+11*h);
      const max=34,vel=Math.hypot(s.vx,s.vy,s.vz);
      if(vel>max){s.vx*=max/vel;s.vy*=max/vel;s.vz*=max/vel;}
    } else if(s.mode==='glide'){
      s.vx=ease(s.vx,dx*14,1.45,h);s.vz=ease(s.vz,dz*14,1.45,h);s.vy=Math.max(-27,s.vy-GRAVITY*h);
    } else {
      const speed=s.dashTime>0?22:input.sprint?SPRINT:WALK;
      if(s.dashTime>0&&!len){const v=Math.hypot(s.vx,s.vz)||1;dx=s.vx/v;dz=s.vz/v;}
      s.vx=ease(s.vx,dx*speed,20,h);s.vz=ease(s.vz,dz*speed,20,h);
      s.vy-=GRAVITY*h;
    }
    let x=s.x+s.vx*h,z=s.z+s.vz*h,y=clamp(s.y+s.vy*h,0,MAX_ALTITUDE);
    if(s.mode==='swing'&&s.anchor){
      const a=s.anchor,rx=x-a.x,ry=y+1.2-a.y,rz=z-a.z,d=Math.hypot(rx,ry,rz);
      if(d>s.rope&&d>.001){
        const ux=rx/d,uy=ry/d,uz=rz/d;
        x=a.x+ux*s.rope;y=a.y+uy*s.rope-1.2;z=a.z+uz*s.rope;
        const outward=s.vx*ux+s.vy*uy+s.vz*uz;
        if(outward>0){s.vx-=outward*ux;s.vy-=outward*uy;s.vz-=outward*uz;}
      }
    }
    // Resolve lateral movement at the lower of the two altitudes, not at the
    // intended altitude: cannot enter a building and then materialize on top.
    const step=s.mode==='ground'&&s.grounded?STEP_HEIGHT:0;
    const before=space.resolve(x,z,prevY,RADIUS,step);
    if(before.hit){
      if(Math.abs(before.x-x)>.0001)s.vx=0;
      if(Math.abs(before.z-z)>.0001)s.vz=0;
    }
    x=before.x;z=before.z;
    if(s.mode==='ground'&&s.grounded){
      const next=space.floor(x,z,prevY+STEP_HEIGHT);
      if(next>=prevY-.06&&next<=prevY+STEP_HEIGHT){y=next;s.vy=0;}
      else if(next<prevY-.06)s.grounded=false;
    }
    if(y<3&&s.mode==='ground'){
      for(const m of movers){const p=pushFromCircle(x,z,RADIUS,m);if(p){x+=p.x;z+=p.z;}}
      ({x,z}=space.resolve(x,z,prevY,RADIUS,step));
    }
    const v=space.vertical(x,z,prevY,y);
    s.x=x;s.z=z;s.y=v.y;
    if(v.landed){
      s.vy=0;s.grounded=true;
      if(s.mode==='flight'&&input.descend){s.mode='ground';event='Landed';}
      if(s.mode==='glide'||s.mode==='swing'){s.mode='ground';s.anchor=null;event='Landed';}
    } else if(v.ceiling){s.vy=Math.min(0,s.vy);s.grounded=false;}
    else if(!(s.mode==='ground'&&Math.abs(s.y-space.floor(x,z,s.y))<.025))s.grounded=false;
    if(s.y>=MAX_ALTITUDE)s.vy=Math.min(0,s.vy);
  }
  const velocity=Math.hypot(s.vx,s.vz);
  s.speed=Math.hypot(s.x-oldX,s.z-oldZ)/Math.max(Math.min(dt,.125),1e-6);
  if(velocity>.3)s.yaw=turnToward(s.yaw,Math.atan2(s.vx,s.vz),dt);
  else if(len&&s.mode==='ground')s.yaw=turnToward(s.yaw,Math.atan2(dx,dz),dt);
  s.boosting=s.mode==='flight'&&(s.dashTime>0||(input.sprint&&Boolean(len||input.ascend||input.descend)));
  return event;
}
