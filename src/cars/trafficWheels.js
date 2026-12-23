// Rolling and steering angles for ordinary cars, worked out from how far the
// car actually moved, so parked, player and traffic cars all share it.
export const TRAFFIC_WHEEL_RADIUS = 0.42;
const WHEELBASE = 2.8;
const MAX_STEER = 0.5;

export function createRollState() {
  return { x: null, z: null, yaw: 0, spin: 0, steer: 0 };
}

export function rollWheels(state, car) {
  if (state.x !== null) {
    const distance = (car.x - state.x) * Math.sin(car.yaw) + (car.z - state.z) * Math.cos(car.yaw);
    // A very large step is a respawn, not driving.
    if (Math.abs(distance) > 0.005 && Math.abs(distance) < 5) {
      state.spin = (state.spin + distance / TRAFFIC_WHEEL_RADIUS) % (Math.PI * 2);
      const turn = Math.atan2(Math.sin(car.yaw - state.yaw), Math.cos(car.yaw - state.yaw));
      const target = Math.atan(WHEELBASE * turn / distance);
      state.steer += (Math.max(-MAX_STEER, Math.min(MAX_STEER, target)) - state.steer) * 0.25;
    }
  }
  state.x = car.x;
  state.z = car.z;
  state.yaw = car.yaw;
  return state;
}
