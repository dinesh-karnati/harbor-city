// A live inspection view of the actual game assets, rather than marketing renders.
import { createArmorRig } from './armor.js';
import * as THREE from 'three';
import { initStreetAssets, loadStreetAsset } from '../core/streetAssets.js';
import { CAST, currentCharacter, characterLink, prepareCharacter } from './characters.js';
import './gallery.css';

export async function showCharacterGallery() {
  const key = currentCharacter(), profile = CAST[key];
  document.body.className = 'character-showcase';
  const shell = document.createElement('main');
  shell.className = 'cast-shell';
  shell.innerHTML = '<header class="cast-header"><span>HARBOR CITY <b> // </b> AFTERGLOW</span><span>LIVE 3D ASSETS</span></header><section class="cast-stage"><div class="cast-info"><p class="cast-index">01 — PLAYABLE CAST</p><h1></h1><h2></h2><p class="cast-description"></p><div class="cast-motion"><button data-motion="idle" class="selected">IDLE</button><button data-motion="walk">WALK</button><button data-motion="close">CLOSE UP</button></div><a class="cast-play">PLAY AS THIS CHARACTER →</a><p class="cast-hint">Drag to rotate · actual in-game model</p></div><div class="cast-viewport" aria-label="Interactive 3D character preview"><div class="cast-loading">LOADING RIG…</div></div></section><footer class="cast-footer"><nav></nav><small>Models adapted from VRoid Project / pixiv Inc. · <a href="https://vroid.pixiv.help/hc/en-us/articles/4402394424089" target="_blank" rel="noopener">usage terms</a> · <a href="https://github.com/Mnilax/aegis">AEGIS by Mnilax</a> · <a href="https://x.com/mnilax">creator</a> (modified armor kit)</small></footer>';
  shell.querySelector('h1').textContent = profile.name;
  shell.querySelector('h2').textContent = profile.role;
  shell.querySelector('.cast-description').textContent = profile.description;
  shell.querySelector('.cast-play').href = characterLink(key);
  for (const [id, p] of Object.entries(CAST)) {
    const link=document.createElement('a');link.className=id===key?'selected':'';link.href=characterLink(id,true);link.textContent=p.name;
    shell.querySelector('nav').append(link);
  }
  document.body.append(shell);
  const viewport = shell.querySelector('.cast-viewport');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
  viewport.append(renderer.domElement);initStreetAssets(renderer);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36,1,.02,50);
  scene.add(new THREE.HemisphereLight(0xcef1ff,0x6b344d,2.4));
  for (const [color, power, pos] of [[0xffd0b1,3.8,[2,3,4]],[0x6e86ff,3.1,[-3,1,-2]],[0xf32991,2.5,[2,2,-3]]]) {
    const light = new THREE.DirectionalLight(color,power);light.position.set(...pos);scene.add(light);
  }
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(.85,1.02,.12,64),new THREE.MeshStandardMaterial({color:0x161c2b,roughness:.5,metalness:.4}));
  platform.position.y=-.07;scene.add(platform);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.86,.014,8,64),new THREE.MeshBasicMaterial({color:0xf34273}));
  ring.rotation.x=Math.PI/2;ring.position.y=.01;scene.add(ring);
  const turntable=new THREE.Group();scene.add(turntable);
  let rig;
  try {
    rig=profile.kind==='armor'?await createArmorRig():await loadStreetAsset(profile.asset).then(({scene,animations})=>prepareCharacter(scene,animations));turntable.add(rig.character);
    shell.querySelector('.cast-loading').remove();
    viewport.dataset.ready='true';
  } catch(e){shell.querySelector('.cast-loading').textContent='CHARACTER COULD NOT LOAD';console.error(e);return;}
  let yaw=-.35,drag=null,walking=false,close=false;
  viewport.addEventListener('pointerdown',e=>{drag=e.clientX;viewport.setPointerCapture(e.pointerId);});
  viewport.addEventListener('pointermove',e=>{if(drag!==null){yaw+=(e.clientX-drag)*.008;drag=e.clientX;}});
  for(const event of ['pointerup','pointercancel'])viewport.addEventListener(event,()=>{drag=null;});
  shell.querySelectorAll('[data-motion]').forEach(b=>b.addEventListener('click',()=>{
    if(b.dataset.motion==='close'){close=!close;b.classList.toggle('selected',close);}
    else{walking=b.dataset.motion==='walk';shell.querySelectorAll('[data-motion="idle"],[data-motion="walk"]').forEach(x=>x.classList.toggle('selected',x===b));}
  }));
  function resize(){const w=viewport.clientWidth,h=viewport.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();}
  new ResizeObserver(resize).observe(viewport);resize();
  let last=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=Math.min((now-last)/1000,.05);last=now;
    rig.update(dt,walking,1.0);turntable.rotation.y=yaw;
    const goal=close?1.55:.93, distance=close?1.18:3.85;
    camera.position.set(0,goal,distance);camera.lookAt(0,goal,0);
    renderer.render(scene,camera);
  });
}
