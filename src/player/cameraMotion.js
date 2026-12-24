// Original camera profile: close third-person at rest, more room and wider
// field of view only when the player moves or boosts.
export function cameraMotion(walker,{armed=false,driving=false,speed=0}={}){
  if(driving)return {distance:6.7+Math.min(2.5,Math.abs(speed)/12),height:1.65,fov:58+Math.min(15,Math.abs(speed)*.5),shoulder:0,roll:0};
  const velocity=Math.hypot(walker.vx??0,walker.vz??0);
  const dash=(walker.dashTime??0)>0;
  if(armed)return {distance:3.25,height:1.45,fov:54,shoulder:.49,roll:0};
  if(walker.mode==='flight'||walker.mode==='swing'||walker.mode==='glide'){
    const fast=Math.min(1,velocity/36),boost=Boolean(walker.boosting||dash);
    return {distance:4.55+fast*2.4+(boost?.8:0),height:1.23,fov:58+fast*13+(boost?7:0),shoulder:.30,roll:0};
  }
  if(walker.mode==='climb')return {distance:4.5,height:1.35,fov:59,shoulder:.22,roll:0};
  return {distance:3.8+Math.min(.85,velocity*.065)+(dash?.7:0),height:1.35,fov:57+Math.min(8,velocity*.6)+(dash?7:0),shoulder:.24,roll:0};
}
