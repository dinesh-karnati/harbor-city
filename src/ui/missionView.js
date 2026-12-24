// Delivery beacon in the world, job panel and minimap on screen.
import * as THREE from 'three';
import { BLOCKS, ROAD, CITY_MIN, CITY_MAX, roadLine } from '../config.js';

const SIZE = 168;

export function createMissionView(scene) {
  const material = new THREE.MeshBasicMaterial({
    color: 0xffc83d, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 40, 20, 1, true), material);
  scene.add(beacon);

  const panel = document.createElement('div');
  panel.className = 'mission-panel';
  const map = document.createElement('canvas');
  map.width = map.height = SIZE;
  map.className = 'map-panel';
  map.setAttribute('aria-label','City minimap');
  // Keep both behind the start / pause menu.
  const menu = document.querySelector('.menu');
  document.body.insertBefore(panel, menu);
  document.body.insertBefore(map, menu);

  const ctx = map.getContext('2d');
  const min = CITY_MIN - ROAD;
  const scale = SIZE / (CITY_MAX - CITY_MIN + ROAD * 2);
  const px = (v) => (v - min) * scale;

  let lastMap=0;
  return {
    update(job, position, yaw, market, skyGate) {
      beacon.position.set(job.target.x, 20, job.target.z);
      const title = job.stage === 'pickup' ? 'Collect the parcel' : 'Deliver the parcel';
      const clock = job.stage === 'dropoff' ? `\nTime ${Math.ceil(job.time)} s` : '';
      const text = `${title}\n${Math.round(job.distance)} m away${clock}\nScore ${job.score}`;
      if (panel.textContent !== text) panel.textContent = text;

      const now=performance.now();
      if(now-lastMap<80)return;
      lastMap=now;
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.strokeStyle = '#4b5262';
      ctx.lineWidth = Math.max(2, ROAD * scale);
      ctx.beginPath();
      for (let i = 0; i <= BLOCKS; i++) {
        const line = px(roadLine(i));
        ctx.moveTo(line, px(CITY_MIN)); ctx.lineTo(line, px(CITY_MAX));
        ctx.moveTo(px(CITY_MIN), line); ctx.lineTo(px(CITY_MAX), line);
      }
      ctx.stroke();
      ctx.fillStyle = '#f4ad71';
      ctx.beginPath();
      ctx.arc(px(job.target.x), px(job.target.z), 5, 0, Math.PI * 2);
      ctx.fill();
      // Distinct street market and aerial checkpoint waypoints.
      if(market){ctx.fillStyle='#62e0b4';ctx.fillRect(px(market.x)-3,px(market.z)-3,6,6);}
      if(skyGate){ctx.strokeStyle='#7cecff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px(skyGate.x),px(skyGate.z),6,0,Math.PI*2);ctx.stroke();}
      // Arrow points the way you face: +x is right and +z is down on the map.
      ctx.save();
      ctx.translate(px(position.x), px(position.z));
      ctx.rotate(Math.atan2(Math.cos(yaw), Math.sin(yaw)));
      ctx.fillStyle = '#ff4765';
      ctx.beginPath();
      ctx.moveTo(8, 0); ctx.lineTo(-5, 5); ctx.lineTo(-5, -5);
      ctx.fill();
      ctx.restore();
    },
  };
}
