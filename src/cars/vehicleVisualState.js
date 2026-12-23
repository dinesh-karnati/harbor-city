// Pure presentation state: the physics position, yaw and collision are untouched.
export const WHEEL_RADIUS = 0.36;
export const AXLES = Object.freeze([
  { x: -0.85, z: 1.26, front: true },
  { x: 0.85, z: 1.26, front: true },
  { x: -0.85, z: -1.57, front: false },
  { x: 0.85, z: -1.57, front: false },
]);
const TAU = 2 * Math.PI;
export function createVehicleVisualState() {
  return { rotation: 0, steer: 0, brake: 0, previousSpeed: 0 };
}
export function updateVehicleVisualState(state, speed, { dt = 0, steer = 0, brake = false } = {}) {
  if (!Number.isFinite(speed) || !Number.isFinite(dt) || dt <= 0) return state;
  const seconds = Math.min(dt, 0.1);
  const response = 1 - Math.exp(-seconds * 12);
  state.rotation = (state.rotation + speed * seconds / WHEEL_RADIUS) % TAU;
  const steering = -Math.max(-1, Math.min(1, steer)) * 0.47 / (1 + Math.abs(speed) * 0.045);
  state.steer += (steering - state.steer) * response;
  // A strong deceleration also triggers brake lights, e.g. on collision.
  const hardDecel = Math.abs(state.previousSpeed) - Math.abs(speed) > 5 * seconds;
  state.brake += ((brake || hardDecel ? 1 : 0) - state.brake) * response;
  state.previousSpeed = speed;
  return state;
}
