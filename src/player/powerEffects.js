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
  // Two short camera-facing reusable ribbon meshes. No particle sprites,
  // textures, or extra light/shadow passes; they fade behind motion.
  const trailMaterial=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
    uniforms:{},vertexShader:`
      attribute float fade;varying float vFade;varying vec2 vTrailUv;
      void main(){vFade=fade;vTrailUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
    `,fragmentShader:`
      varying float vFade;varying vec2 vTrailUv;
      void main(){float edge=pow(max(0.,1.-abs(vTrailUv.x*2.-1.)),1.7);
      vec3 color=mix(vec3(.21,.26,1.),vec3(.45,1.,1.),vFade);
      gl_FragColor=vec4(color,edge*vFade*.68);}
    `
  });
  const trails=Array.from({length:2},()=>{
    const max=15,positions=new Float32Array(max*2*3),uv=new Float32Array(max*2*2),fade=new Float32Array(max*2);
    const geometry=new THREE.BufferGeometry(),order=[];
    for(let i=0;i<max;i++){uv.set([0,i/(max-1),1,i/(max-1)],i*4);if(i<max-1){const a=i*2;order.push(a,a+1,a+2,a+1,a+3,a+2);}}
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setAttribute('fade',new THREE.BufferAttribute(fade,1).setUsage(THREE.DynamicDrawUsage));geometry.setIndex(order);geometry.setDrawRange(0,0);
    const mesh=new THREE.Mesh(geometry,trailMaterial);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
    return {mesh,geometry,positions,fade,history:[],max};
  });
  const rel=new THREE.Vector3(),tangent=new THREE.Vector3(),offset=new THREE.Vector3();
  function updateTrails(active,camera,dt){
    for(let i=0;i<trails.length;i++){
      const trail=trails[i],history=trail.history;
      for(const p of history)p.age+=dt;
      while(history.length&&(history.at(-1).age>.62||history.length>=trail.max))history.pop();
      const current=flares[i+2].position;
      if(active&&(!history[0]||history[0].point.distanceTo(current)>.07))history.unshift({point:current.clone(),age:0});
      if(!active&&history.length<2)history.length=0;
      const size=history.length;trail.mesh.visible=size>1;
      if(size<2)continue;
      for(let k=0;k<size;k++){
        const {point,age}=history[k],a=history[Math.max(0,k-1)].point,b=history[Math.min(size-1,k+1)].point;
        tangent.copy(a).sub(b).normalize();rel.copy(camera.position).sub(point).normalize();
        offset.crossVectors(tangent,rel).normalize().multiplyScalar((1-Math.min(1,age/.62))*.095);
        point.clone().add(offset).toArray(trail.positions,k*6);point.clone().sub(offset).toArray(trail.positions,k*6+3);
        const alpha=Math.max(0,1-age/.62);trail.fade[k*2]=trail.fade[k*2+1]=alpha;
      }
      trail.geometry.attributes.position.needsUpdate=true;trail.geometry.attributes.fade.needsUpdate=true;
      trail.geometry.setDrawRange(0,(size-1)*6);
    }
  }
  let lastMode='ground',t=0;
  const local=new THREE.Vector3(),hand=new THREE.Vector3();
  return {
    update(dt,walker,root,driving,camera){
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
      if(camera)updateTrails(flight&&(walker.boosting||Math.hypot(walker.vx??0,walker.vz??0,walker.vy??0)>5),camera,dt);
      if((flight&&lastMode!=='flight')||(!driving&&walker.mode==='ground'&&lastMode!=='ground'&&walker.grounded)){t=.44;pulse.position.set(walker.x,walker.y+.08,walker.z);}
      t=Math.max(0,t-dt);pulse.visible=t>0;
      if(t>0){pulse.scale.setScalar(1+(1-t/.44)*3);pulse.material.opacity=t/.44*.5;}
      lastMode=driving?'ground':walker.mode;
    },
  };
}
