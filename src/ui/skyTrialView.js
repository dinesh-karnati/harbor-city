import * as THREE from 'three';
export function createSkyTrialView(scene){
  const g=new THREE.Group();
  const ring=new THREE.Mesh(new THREE.TorusGeometry(4,.09,8,48),new THREE.MeshBasicMaterial({color:0x8deaff,toneMapped:false,transparent:true,opacity:.75}));
  const rim=new THREE.Mesh(new THREE.TorusGeometry(4.1,.035,6,48),new THREE.MeshBasicMaterial({color:0x3d88d8,toneMapped:false}));
  g.add(ring,rim);scene.add(g);
  return {update(trial,player){const t=trial.target;g.visible=Boolean(t);if(t){g.position.set(t.x,t.y,t.z);g.lookAt(player.x,player.y+1.1,player.z);}}};
}
