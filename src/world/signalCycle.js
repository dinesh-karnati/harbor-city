// One shared traffic light cycle. Axis 'x' is east-west travel, 'z' is north-south.
const PHASES = [
  { time: 9, x: 'red', z: 'green' },
  { time: 2, x: 'red', z: 'yellow' },
  { time: 1.5, x: 'red', z: 'red' },
  { time: 9, x: 'green', z: 'red' },
  { time: 2, x: 'yellow', z: 'red' },
  { time: 1.5, x: 'red', z: 'red' },
];
export const CYCLE = PHASES.reduce((sum, p) => sum + p.time, 0);

export function signalAt(seconds, axis) {
  let t = seconds % CYCLE;
  for (const p of PHASES) {
    if (t < p.time) return p[axis];
    t -= p.time;
  }
  return 'red';
}
