// Skeletal visual posing only. The rig remains the artist-authored mesh and
// the retargeted locomotion still runs on the ground.
import * as THREE from 'three';
const a=new THREE.Vector3(),b=new THREE.Vector3(),v=new THREE.Vector3(),q=new THREE.Quaternion(),p=new THREE.Quaternion();
const axis=new THREE.Vector3();
function aimBone(bone, child, direction, amount=1) {
  if(!bone||!child)return;
  child.getWorldPosition(a);bone.getWorldPosition(b);v.copy(a).sub(b).normalize();
  if(v.lengthSq()<.1||direction.lengthSq()<.01)return;
  q.setFromUnitVectors(v,direction);q.slerp(new THREE.Quaternion(),1-amount);
  bone.getWorldQuaternion(p);p.premultiply(q);
  bone.parent.getWorldQuaternion(q).invert();
  bone.quaternion.copy(q.multiply(p));bone.updateWorldMatrix(false,true);
}
export function posePoweredCharacter(root,s,time) {
  root.updateMatrixWorld(true);
  if(s.mode==='ground'||!s.mode){
    for(const side of ['L','R']){
      const hand=root.getObjectByName('hand_'+side),lower=root.getObjectByName('forearm_'+side),middle=root.getObjectByName('J_Bip_'+side+'_Middle1');
      if(hand&&lower&&middle){hand.getWorldPosition(a);lower.getWorldPosition(b);axis.copy(a).sub(b).normalize();aimBone(hand,middle,axis,.70);}
    }
    return;
  }
  const forward=new THREE.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw));
  const right=new THREE.Vector3(-forward.z,0,forward.x);
  for(const [side,sign] of [['L',-1],['R',1]]){
    const upper=root.getObjectByName('upperarm_'+side),lower=root.getObjectByName('forearm_'+side),hand=root.getObjectByName('hand_'+side);
    const thigh=root.getObjectByName('J_Bip_'+side+'_UpperLeg'),knee=root.getObjectByName('J_Bip_'+side+'_LowerLeg'),foot=root.getObjectByName('J_Bip_'+side+'_Foot');
    if(s.mode==='climb'){
      const alternation=Math.sin(time*11+sign*Math.PI/2)*.26;
      axis.copy(forward).multiplyScalar(.72).addScaledVector(right,sign*.34);axis.y=.54+alternation;
      aimBone(upper,lower,axis.normalize(),.95);
      axis.copy(forward).multiplyScalar(.68);axis.y=.56-alternation;
      aimBone(lower,hand,axis.normalize(),.95);
      axis.copy(forward).multiplyScalar(.22+Math.max(0,-alternation));axis.y=-.9;
      aimBone(thigh,knee,axis.normalize(),.8);
      axis.copy(forward).multiplyScalar(-.24-Math.max(0,alternation));axis.y=-.9;
      aimBone(knee,foot,axis.normalize(),.8);
    } else if(s.mode==='swing'&&s.anchor){
      axis.set(s.anchor.x-s.x,s.anchor.y-(s.y+1.35),s.anchor.z-s.z).normalize();
      if(side==='R'){aimBone(upper,lower,axis,.98);aimBone(lower,hand,axis,.98);}
      else {axis.copy(forward).multiplyScalar(-.38).addScaledVector(right,sign*.46);axis.y=-.62;aimBone(upper,lower,axis.normalize(),.8);}
      axis.copy(forward).multiplyScalar(.25);axis.y=-.9;aimBone(thigh,knee,axis.normalize(),.65);
    } else {
      const isMoving=Math.hypot(s.vx??0,s.vz??0)>5;
      // Upright hover, with arms out; at speed the torso banks and arms trail.
      axis.copy(forward).multiplyScalar(isMoving?-.20:.12).addScaledVector(right,sign*(isMoving?.15:.43));axis.y=-.88;
      aimBone(upper,lower,axis.normalize(),.94);
      axis.copy(forward).multiplyScalar(isMoving?-.12:.22);axis.y=-.94;
      aimBone(lower,hand,axis.normalize(),.88);
      axis.copy(forward).multiplyScalar(isMoving?-.13:.10);axis.y=-.95;
      aimBone(thigh,knee,axis.normalize(),.8);
      axis.copy(forward).multiplyScalar(-.18);axis.y=-.98;aimBone(knee,foot,axis.normalize(),.8);
    }
    // Relax the wrist in the direction of the forearm while powered.
    const middle=root.getObjectByName('J_Bip_'+side+'_Middle1');
    if(hand&&lower&&middle){hand.getWorldPosition(a);lower.getWorldPosition(b);axis.copy(a).sub(b).normalize();aimBone(hand,middle,axis,.8);}
  }
}
