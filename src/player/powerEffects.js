// Original fictional energy effects. A few small shared meshes, no expensive
// lights, additional postprocess passes, or audio.
import * as THREE from 'three';

export function createPowerEffects(scene) {
  const color = 0x7cecff;
  const core=new THREE.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.86,depthWrite:false});
  const halo=new THREE.MeshBasicMaterial({color:0x3a76ff,toneMapped:false,transparent:true,opacity:.25,depthWrite:false});
  const glowGeo=new THREE.SphereGeometry(1,10,8);
  const flares = Array.from({length:4},()=> {
    const g=new THREE.Group();
    const bright=new THREE.Mesh(glowGeo,core),outer=new THREE.Mesh(glowGeo,halo);
    bright.scale.set(.055,.20,.055);outer.scale.set(.16,.38,.16);
    g.add(outer,bright);scene.add(g);g.visible=false;return g;
  });
  const beamGeometry=new THREE.BufferGeometry();
  const beamPoints=new Float32Array(6);
  beamGeometry.setAttribute('position',new THREE.BufferAttribute(beamPoints,3).setUsage(THREE.DynamicDrawUsage));
  const beam=new THREE.Line(beamGeometry,new THREE.LineBasicMaterial({color:0x92eeff,toneMapped:false,transparent:true,opacity:.92}));
  beam.frustumCulled=false;beam.visible=false;scene.add(beam);
  const spark=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),core);scene.add(spark);spark.visible=false;
  const pulse=new THREE.Mesh(new THREE.RingGeometry(.62,.71,32).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,toneMapped:false,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));
  scene.add(pulse);pulse.visible=false;
  let lastMode='ground',t=0;
  const local=new THREE.Vector3(),hand=new THREE.Vector3();
  return {
    update(dt,walker,root,driving){
      const flight=!driving&&walker.mode==='flight',swing=!driving&&walker.mode==='swing'&&walker.anchor;
      root.updateMatrixWorld(true);
      const limbs=['hand_L','hand_R','J_Bip_L_Foot','J_Bip_R_Foot'];
      for(let i=0;i<4;i++){
        const g=flares[i];g.visible=flight;
        if(!g.visible)continue;
        const bone=root.getObjectByName(limbs[i]);
        if(bone)bone.getWorldPosition(g.position);else{g.position.copy(root.position);g.position.x+=(i%2?-1:1)*.27;g.position.y+=i<2?1.0:.15;}
        const speed=walker.boosting?1.6:1;
        g.scale.setScalar(speed);
        // Repulsor-like fictional visual streaks vent opposite the current motion.
        local.set(-(walker.vx??0)*.025,-Math.max(.4,(walker.vy??0)*.03+.55),-(walker.vz??0)*.025).normalize();
        g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),local);
        g.position.addScaledVector(local,.20*speed);
      }
      beam.visible=spark.visible=Boolean(swing);
      if(swing){
        const b=root.getObjectByName('hand_R');if(b)b.getWorldPosition(hand);else hand.set(walker.x,walker.y+1.3,walker.z);
        beamPoints.set([hand.x,hand.y,hand.z,walker.anchor.x,walker.anchor.y,walker.anchor.z]);
        beamGeometry.attributes.position.needsUpdate=true;spark.position.set(walker.anchor.x,walker.anchor.y,walker.anchor.z);
      }
      if(flight&&lastMode!=='flight'){t=.44;pulse.position.set(walker.x,walker.y+.08,walker.z);}
      t=Math.max(0,t-dt);pulse.visible=t>0;
      if(t>0){pulse.scale.setScalar(1+(1-t/.44)*3);pulse.material.opacity=t/.44*.5;}
      lastMode=driving?'ground':walker.mode;
    },
  };
}
