// Pure arcade driving physics. Yaw 0 faces +z; positive steer turns right.
export const MAX_SPEED = 28;
export const MAX_REVERSE = 8;
export const CAR_RADIUS = 1.05;
const OFFSETS = [-1.35, 0, 1.35];

/** The car's footprint for collisions: three circles along its length. */
export function carCircles(car) {
  const fx = Math.sin(car.yaw);
  const fz = Math.cos(car.yaw);
  return OFFSETS.map((o) => ({ x: car.x + fx * o, z: car.z + fz * o, r: CAR_RADIUS }));
}

export function stepCar(car, input, dt, world, obstacles = []) {
  const { throttle, steer, brake } = input;
  let v = car.speed;
  if (throttle > 0) v += (v < 0 ? 24 : 12 * (1 - Math.max(0, v) / (MAX_SPEED * 1.15))) * dt;
  else if (throttle < 0) v -= (v > 0 ? 24 : 7) * dt;
  const drag = (brake ? 30 : throttle ? 0.6 : 4) * dt;
  v = Math.abs(v) <= drag ? 0 : v - Math.sign(v) * drag;
  v = Math.max(-MAX_REVERSE, Math.min(MAX_SPEED, v));

  // No turning on the spot; steering is gentler at high speed.
  const grip = Math.max(-1, Math.min(1, v / 7));
  car.yaw -= steer * grip * (2.1 - Math.min(1, Math.abs(v) / MAX_SPEED) * 1.2) * dt;
  car.x += Math.sin(car.yaw) * v * dt;
  car.z += Math.cos(car.yaw) * v * dt;

  for (const circle of carCircles(car)) {
    let { x, z } = world.resolve(circle.x, circle.z, circle.r);
    for (const o of obstacles) {
      const dx = x - o.x;
      const dz = z - o.z;
      const d = Math.hypot(dx, dz);
      const min = circle.r + o.r;
      if (d < min && d > 1e-6) {
        x = o.x + (dx / d) * min;
        z = o.z + (dz / d) * min;
      }
    }
    const px = x - circle.x;
    const pz = z - circle.z;
    const push = Math.hypot(px, pz);
    if (push < 1e-4) continue;
    car.x += px;
    car.z += pz;
    // Lose speed in proportion to how head-on the hit is.
    const into = Math.abs((px * Math.sin(car.yaw) + pz * Math.cos(car.yaw)) / push);
    v *= 1 - into * 0.8;
  }
  car.speed = v;
  return car;
}
