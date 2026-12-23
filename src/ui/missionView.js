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
  panel.style.cssText = 'position:fixed;left:16px;top:16px;padding:10px 14px;border-radius:10px;'
    + 'background:rgba(16,20,30,.72);color:#fff;font:600 14px/1.5 system-ui,sans-serif;white-space:pre;pointer-events:none';
  const map = document.createElement('canvas');
  map.width = map.height = SIZE;
  map.style.cssText = 'position:fixed;right:16px;bottom:16px;width:168px;height:168px;border-radius:12px;'
    + 'background:rgba(16,20,30,.72);pointer-events:none';
  // Keep both behind the start / pause menu.
  const menu = document.querySelector('.menu');
  document.body.insertBefore(panel, menu);
  document.body.insertBefore(map, menu);

  const ctx = map.getContext('2d');
  const min = CITY_MIN - ROAD;
  const scale = SIZE / (CITY_MAX - CITY_MIN + ROAD * 2);
  const px = (v) => (v - min) * scale;

  return {
    update(job, position, yaw) {
      beacon.position.set(job.target.x, 20, job.target.z);
      const title = job.stage === 'pickup' ? 'Collect the parcel' : 'Deliver the parcel';
      const clock = job.stage === 'dropoff' ? `\nTime ${Math.ceil(job.time)} s` : '';
      const text = `${title}\n${Math.round(job.distance)} m away${clock}\nScore ${job.score}`;
      if (panel.textContent !== text) panel.textContent = text;

      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.strokeStyle = '#69727f';
      ctx.lineWidth = Math.max(2, ROAD * scale);
      ctx.beginPath();
      for (let i = 0; i <= BLOCKS; i++) {
        const line = px(roadLine(i));
        ctx.moveTo(line, px(CITY_MIN)); ctx.lineTo(line, px(CITY_MAX));
        ctx.moveTo(px(CITY_MIN), line); ctx.lineTo(px(CITY_MAX), line);
      }
      ctx.stroke();
      ctx.fillStyle = '#ffc83d';
      ctx.beginPath();
      ctx.arc(px(job.target.x), px(job.target.z), 5, 0, Math.PI * 2);
      ctx.fill();
      // Arrow points the way you face: +x is right and +z is down on the map.
      ctx.save();
      ctx.translate(px(position.x), px(position.z));
      ctx.rotate(Math.atan2(Math.cos(yaw), Math.sin(yaw)));
      ctx.fillStyle = '#4fd1ff';
      ctx.beginPath();
      ctx.moveTo(8, 0); ctx.lineTo(-5, 5); ctx.lineTo(-5, -5);
      ctx.fill();
      ctx.restore();
    },
  };
}
