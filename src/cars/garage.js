// Every car in the world, plus getting in and out of them.
import { carCircles } from './carPhysics.js';
import { RADIUS } from '../player/movement.js';

export const ENTER_RANGE = 2.2;

export function createGarage() {
  const cars = [];
  return {
    cars,
    add(car) {
      cars.push(car);
      return car;
    },
    /** Collision circles of every car except `skip`. */
    circles(skip = null) {
      return cars.filter((c) => c !== skip).flatMap(carCircles);
    },
    /** The car whose bodywork is within reach of (x, z), if any. */
    nearest(x, z) {
      let best = null;
      let bestGap = ENTER_RANGE;
      for (const car of cars) {
        for (const c of carCircles(car)) {
          const gap = Math.hypot(x - c.x, z - c.z) - c.r;
          if (gap < bestGap) {
            best = car;
            bestGap = gap;
          }
        }
      }
      return best;
    },
    /** A free spot beside the car: driver side first, then passenger, back, front. */
    exitSpot(car, world) {
      const fx = Math.sin(car.yaw);
      const fz = Math.cos(car.yaw);
      const tries = [[fz, -fx, 2], [-fz, fx, 2], [-fx, -fz, 3.3], [fx, fz, 3.3]];
      const solid = cars.flatMap(carCircles);
      for (const [dx, dz, distance] of tries) {
        const x = car.x + dx * distance;
        const z = car.z + dz * distance;
        const blocked = world.resolve(x, z, RADIUS).hit
          || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + RADIUS - 0.05);
        if (!blocked) return { x, z };
      }
      return null;
    },
  };
}
