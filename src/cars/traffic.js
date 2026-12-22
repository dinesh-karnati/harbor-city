// NPC cars: keep to the right-hand lane, turn at intersections, obey signals,
// and stop for whatever is in front of them.
import { BLOCKS, ROAD, PITCH, LANE_OFFSET, roadLine } from '../config.js';

const HALF = ROAD / 2;
const STOP_LINE = 5.5;
const CRUISE = 9;
const SEGMENT = PITCH - ROAD;

const right = ([dx, dz]) => [-dz, dx];
const inGrid = (i, j) => i >= 0 && j >= 0 && i <= BLOCKS && j <= BLOCKS;

function lanePoint([i, j], dir, along) {
  const r = right(dir);
  return [roadLine(i) + dir[0] * along + r[0] * LANE_OFFSET, roadLine(j) + dir[1] * along + r[1] * LANE_OFFSET];
}

/** Straight, right and left exits from the intersection at the end of this road. */
export function exits(node, dir) {
  const next = [node[0] + dir[0], node[1] + dir[1]];
  const [rx, rz] = right(dir);
  return [dir, [rx, rz], [-rx, -rz]].filter(([dx, dz]) => inGrid(next[0] + dx, next[1] + dz));
}

export function createDriver(node, dir, distance = 0) {
  const driver = { node, dir, mode: 'road', t: distance, next: null, x: 0, z: 0, yaw: 0, speed: 0, stuck: 0, ghost: 0 };
  place(driver);
  return driver;
}

function place(d) {
  if (d.mode === 'road') {
    const [x, z] = lanePoint(d.node, d.dir, HALF + d.t);
    d.x = x;
    d.z = z;
    d.yaw = Math.atan2(d.dir[0], d.dir[1]);
    return;
  }
  const u = Math.min(1, d.t / d.curve.length);
  const [a, b, c] = d.curve.points;
  const at = (k) => (1 - u) ** 2 * a[k] + 2 * (1 - u) * u * b[k] + u ** 2 * c[k];
  const slope = (k) => (1 - u) * (b[k] - a[k]) + u * (c[k] - b[k]);
  d.x = at(0);
  d.z = at(1);
  d.yaw = Math.atan2(slope(0), slope(1));
}

function beginTurn(d, random) {
  const end = [d.node[0] + d.dir[0], d.node[1] + d.dir[1]];
  const options = exits(d.node, d.dir);
  const out = options[Math.floor(random() * options.length)];
  const from = lanePoint(end, d.dir, -HALF);
  const to = lanePoint(end, out, HALF);
  const straight = out[0] === d.dir[0] && out[1] === d.dir[1];
  const a = right(d.dir);
  const b = right(out);
  const corner = straight
    ? [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
    : [roadLine(end[0]) + (a[0] + b[0]) * LANE_OFFSET, roadLine(end[1]) + (a[1] + b[1]) * LANE_OFFSET];
  const length = Math.hypot(corner[0] - from[0], corner[1] - from[1]) + Math.hypot(to[0] - corner[0], to[1] - corner[1]);
  d.curve = { points: [from, corner, to], length };
  d.next = { node: end, dir: out };
  d.mode = 'turn';
  d.t = 0;
}

/** Free distance ahead before hitting something in this car's path. */
function gapAhead(d, obstacles) {
  const fx = Math.sin(d.yaw);
  const fz = Math.cos(d.yaw);
  let gap = Infinity;
  for (const o of obstacles) {
    const dx = o.x - d.x;
    const dz = o.z - d.z;
    const ahead = dx * fx + dz * fz;
    if (ahead <= 0.5 || ahead > 14) continue;
    if (Math.abs(dx * fz - dz * fx) > 1.1 + o.r) continue;
    gap = Math.min(gap, ahead - o.r - 2.9);
  }
  return gap;
}

/**
 * `solid` obstacles are always respected (player, abandoned cars).
 * `traffic` obstacles can be ignored briefly to break a gridlock.
 */
export function stepDriver(d, dt, signal, solid, traffic, random = Math.random) {
  d.ghost = Math.max(0, d.ghost - dt);
  let gap = gapAhead(d, d.ghost ? solid : [...solid, ...traffic]);
  const blocked = gap <= 0.3;

  if (d.mode === 'road') {
    const toLine = SEGMENT - d.t - STOP_LINE;
    const light = signal(d.dir[0] ? 'x' : 'z');
    const mustStop = (light === 'red' && toLine > -0.5) || (light === 'yellow' && toLine > 4);
    if (mustStop) gap = Math.min(gap, toLine);
  }

  const target = Math.min(CRUISE, Math.sqrt(2 * 7 * Math.max(0, gap)));
  d.speed = target < d.speed ? Math.max(target, d.speed - 18 * dt) : Math.min(target, d.speed + 4 * dt);

  d.stuck = blocked && d.speed < 0.2 ? d.stuck + dt : 0;
  if (d.stuck > 6) {
    d.ghost = 3;
    d.stuck = 0;
  }

  d.t += d.speed * dt;
  if (d.mode === 'road' && d.t >= SEGMENT) beginTurn(d, random);
  else if (d.mode === 'turn' && d.t >= d.curve.length) {
    d.node = d.next.node;
    d.dir = d.next.dir;
    d.mode = 'road';
    d.t = 0;
  }
  place(d);
}
