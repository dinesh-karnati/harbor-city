// Fictional game companion squad: follow the hero in three dimensions,
// defend against the game's security drones, never pick civilian targets.
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export function createCompanions() {
  const state={active:false,charge:100,units:[],pulseCooldown:0,shield:0};
  function toggle(hero) {
    state.active=!state.active;state.shield=0;
    state.units=state.active?Array.from({length:3},(_,i)=>({x:hero.x,y:(hero.y??0)+2.2+i*.25,z:hero.z,yaw:hero.yaw??0,phase:i*2.1})):[];return state.active;
  }
  function update(dt,hero,yaw,raycast,hostileDrones=[]){
    state.shield=Math.max(0,state.shield-dt);
    state.pulseCooldown=Math.max(0,state.pulseCooldown-dt);
    state.charge=Math.min(100,state.charge+dt*(state.active?3.5:15));
    if(!state.active)return null;
    const fx=Math.sin(yaw),fz=Math.cos(yaw);
    const origin={x:hero.x,y:(hero.y??0)+1.6,z:hero.z};
    for(const [i,unit] of state.units.entries()){
      unit.phase+=dt*2.5;
      const side=(i-1)*3.15,back=i===1?-3.0:2.5;
      const goal={x:origin.x-fx*back-fz*side,y:origin.y+(i===1?2.0:1.0)+Math.sin(unit.phase)*.18+i*.1,z:origin.z-fz*back+fx*side};
      const dx=goal.x-origin.x,dy=goal.y-origin.y,dz=goal.z-origin.z,len=Math.hypot(dx,dy,dz);
      // Keep the entire formation outside solid scenery.
      const clear=clamp(raycast(origin.x,origin.y,origin.z,dx/len,dy/len,dz/len,len,.25)-.18,.20,len);
      goal.x=origin.x+dx/len*clear;goal.y=origin.y+dy/len*clear;goal.z=origin.z+dz/len*clear;
      if(distance(unit,origin)>35){Object.assign(unit,goal);}
      else{
        const k=1-Math.exp(-dt*5),nx=goal.x-unit.x,ny=goal.y-unit.y,nz=goal.z-unit.z,d=Math.hypot(nx,ny,nz);
        if(d>.001){
          const step=clamp(raycast(unit.x,unit.y,unit.z,nx/d,ny/d,nz/d,d*k,.18)-.04,0,d*k);
          unit.x+=nx/d*step;unit.y+=ny/d*step;unit.z+=nz/d*step;
        }
      }
      unit.yaw=yaw;
    }
    if(state.pulseCooldown>0||state.charge<14)return null;
    // Only the abstract enemy drone game objects are candidates.
    let best=null;
    for(const unit of state.units)for(const drone of hostileDrones){
      if(drone.x===null||!(drone.health>0))continue;
      const d=distance(unit,drone);
      if(d>20||d<.05||(best&&d>=best.d))continue;
      if(raycast(unit.x,unit.y,unit.z,(drone.x-unit.x)/d,(drone.y-unit.y)/d,(drone.z-unit.z)/d,d,0)<d-.4)continue;
      best={unit,drone,d};
    }
    if(best){state.pulseCooldown=1.15;state.charge-=14;return {from:{...best.unit},to:{x:best.drone.x,y:best.drone.y,z:best.drone.z},target:best.drone};}
    return null;
  }
  function shieldHit(){
    if(!state.active||state.charge<20||state.shield>0)return false;
    state.charge-=20;state.shield=.55;return true;
  }
  return {state,toggle,update,shieldHit,clear(){state.active=false;state.units=[];state.shield=0;}};
}
