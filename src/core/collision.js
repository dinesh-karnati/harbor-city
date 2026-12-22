// 2D (XZ) collision against static boxes and circles, plus a 3D ray test for the camera.

export class CollisionWorld {
  constructor(cell = 16) {
    this.cell = cell;
    this.grid = new Map();
    this.boxes = [];
  }

  addBox(minX, minZ, maxX, maxZ, height = 100) {
    const box = { type: 'box', minX, minZ, maxX, maxZ, height };
    this.boxes.push(box);
    this.#insert(box, minX, minZ, maxX, maxZ);
  }

  addCircle(x, z, r) {
    this.#insert({ type: 'circle', x, z, r }, x - r, z - r, x + r, z + r);
  }

  #insert(item, minX, minZ, maxX, maxZ) {
    const c = this.cell;
    for (let i = Math.floor(minX / c); i <= Math.floor(maxX / c); i++) {
      for (let j = Math.floor(minZ / c); j <= Math.floor(maxZ / c); j++) {
        const key = `${i},${j}`;
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(item);
      }
    }
  }

  near(x, z, r) {
    const c = this.cell;
    const found = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) {
      for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
        for (const item of this.grid.get(`${i},${j}`) ?? []) found.add(item);
      }
    }
    return found;
  }

  /** Pushes a circle out of every static collider. Returns {x, z, hit, nx, nz}. */
  resolve(x, z, r) {
    let hit = false;
    let nx = 0;
    let nz = 0;
    for (let pass = 0; pass < 2; pass++) {
      for (const item of this.near(x, z, r)) {
        const push = item.type === 'box' ? pushFromBox(x, z, r, item) : pushFromCircle(x, z, r, item);
        if (!push) continue;
        x += push.x;
        z += push.z;
        const len = Math.hypot(push.x, push.z) || 1;
        nx = push.x / len;
        nz = push.z / len;
        hit = true;
      }
    }
    return { x, z, hit, nx, nz };
  }

  /** Distance along a ray to the first box (padded by `pad`), or `max` if clear. */
  raycast(ox, oy, oz, dx, dy, dz, max, pad = 0.3) {
    let best = max;
    for (const b of this.boxes) {
      let t0 = 0;
      let t1 = best;
      const slabs = [
        [ox, dx, b.minX - pad, b.maxX + pad],
        [oy, dy, -1, b.height + pad],
        [oz, dz, b.minZ - pad, b.maxZ + pad],
      ];
      for (const [o, d, lo, hi] of slabs) {
        if (Math.abs(d) < 1e-8) {
          if (o < lo || o > hi) { t0 = Infinity; break; }
          continue;
        }
        const a = (lo - o) / d;
        const c = (hi - o) / d;
        t0 = Math.max(t0, Math.min(a, c));
        t1 = Math.min(t1, Math.max(a, c));
        if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 < best) best = t0;
    }
    return best;
  }
}

export function pushFromCircle(x, z, r, c) {
  const dx = x - c.x;
  const dz = z - c.z;
  const d = Math.hypot(dx, dz);
  const min = r + c.r;
  if (d >= min) return null;
  if (d < 1e-6) return { x: min, z: 0 };
  return { x: (dx / d) * (min - d), z: (dz / d) * (min - d) };
}

export function pushFromBox(x, z, r, b) {
  const cx = Math.max(b.minX, Math.min(x, b.maxX));
  const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
  const dx = x - cx;
  const dz = z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= r * r) return null;
  if (d2 > 1e-10) {
    const d = Math.sqrt(d2);
    return { x: (dx / d) * (r - d), z: (dz / d) * (r - d) };
  }
  // Centre is inside the box: leave by the nearest face.
  const exits = [
    { x: b.minX - r - x, z: 0 },
    { x: b.maxX + r - x, z: 0 },
    { x: 0, z: b.minZ - r - z },
    { x: 0, z: b.maxZ + r - z },
  ];
  return exits.reduce((a, c) => (Math.abs(c.x + c.z) < Math.abs(a.x + a.z) ? c : a));
}
