// Pure walking and jumping physics, relative to where the camera is facing.
export const WALK = 5;
export const SPRINT = 10;
export const JUMP_SPEED = 7.2;
export const GRAVITY = 20;
export const RADIUS = 0.4;

export function createWalker(x, z) {
  return { x, y: 0, z, vy: 0, yaw: 0, speed: 0, grounded: true };
}

export function stepWalker(s, input, cameraYaw, dt, world, ground, movers = []) {
  const fx = Math.sin(cameraYaw);
  const fz = Math.cos(cameraYaw);
  let dx = fx * input.forward - fz * input.side;
  let dz = fz * input.forward + fx * input.side;
  const len = Math.hypot(dx, dz);
  const speed = len ? (input.sprint ? SPRINT : WALK) : 0;
  if (len) {
    dx /= len;
    dz /= len;
    const target = Math.atan2(dx, dz);
    const turn = Math.atan2(Math.sin(target - s.yaw), Math.cos(target - s.yaw));
    s.yaw += turn * Math.min(1, dt * 14);
  }

  let { x, z } = world.resolve(s.x + dx * speed * dt, s.z + dz * speed * dt, RADIUS);
  for (const m of movers) {
    const ox = x - m.x;
    const oz = z - m.z;
    const d = Math.hypot(ox, oz);
    const min = RADIUS + m.r;
    if (d < min && d > 1e-6) {
      x = m.x + (ox / d) * min;
      z = m.z + (oz / d) * min;
    }
  }
  // Being pushed by a car or person must never push you into a wall.
  ({ x, z } = world.resolve(x, z, RADIUS));
  s.speed = Math.hypot(x - s.x, z - s.z) / Math.max(dt, 1e-6);
  s.x = x;
  s.z = z;

  const floor = ground(x, z);
  if (input.jump && s.grounded) {
    s.vy = JUMP_SPEED;
    s.grounded = false;
  }
  s.vy -= GRAVITY * dt;
  s.y += s.vy * dt;
  if (s.y <= floor) {
    s.y = floor;
    s.vy = 0;
    s.grounded = true;
  } else if (s.y > floor + 0.2) {
    s.grounded = false;
  }
  return s;
}
