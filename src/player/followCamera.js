// Orbit camera that follows smoothly and pulls in front of walls.
export function createFollowCamera(camera, world, startYaw = 0) {
  const state = { yaw: startYaw, pitch: 0.25, distance: 6 };
  const focus = { x: 0, y: 0, z: 0 };
  let ready = false;
  let idle = 0;
  let impulse=0;

  return {
    state,
    look(mouse, dt) {
      state.yaw -= mouse.x * 0.0024;
      state.pitch = Math.max(-0.15, Math.min(1.2, state.pitch + mouse.y * 0.002));
      idle = mouse.x || mouse.y ? 0 : idle + dt;
    },
    /** While driving, swing back behind the car once the mouse has been still. */
    followHeading(heading, speed, dt) {
      if (idle < 1 || Math.abs(speed) < 3) return;
      const diff = Math.atan2(Math.sin(heading - state.yaw), Math.cos(heading - state.yaw));
      state.yaw += diff * Math.min(1, dt * 2.5);
    },
    kick(amount){impulse=Math.min(.35,impulse+Math.max(0,amount));},
    update(target, height, wanted, dt, motion=null) {
      const k = ready ? 1 - Math.exp(-dt * 18) : 1;
      focus.x += (target.x - focus.x) * k;
      focus.y += ((target.y ?? 0) + height - focus.y) * k;
      focus.z += (target.z - focus.z) * k;

      const flat = Math.cos(state.pitch);
      const dx = -Math.sin(state.yaw) * flat;
      const dy = Math.sin(state.pitch);
      const dz = -Math.cos(state.yaw) * flat;
      const clear = world.raycast(focus.x, focus.y, focus.z, dx, dy, dz, wanted);
      // Snap inwards so walls are never crossed; ease outwards.
      if (!ready || clear < state.distance) state.distance = clear;
      else state.distance += (clear - state.distance) * (1 - Math.exp(-dt * 5));
      ready = true;

      impulse*=Math.exp(-Math.max(0,dt)*12);
      camera.position.set(
        focus.x + dx * state.distance,
        Math.max(0.35, focus.y + dy * state.distance - impulse),
        focus.z + dz * state.distance,
      );
      camera.lookAt(focus.x, focus.y, focus.z);
      if(motion&&Number.isFinite(camera.fov)&&typeof camera.updateProjectionMatrix==='function'){
        const next=motion.fov+(camera.fov-motion.fov)*Math.exp(-Math.max(0,dt)*5);
        if(dt===0)camera.fov=motion.fov;else camera.fov=next;
        camera.updateProjectionMatrix();
      }
    },
  };
}
