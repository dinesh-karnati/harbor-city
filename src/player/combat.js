// Weapons, hits, health and security drones. Pure logic: no rendering, no DOM.
export const WEAPONS = {
  pistol: { name: 'Pulse pistol', size: 12, interval: 0.34, damage: 34, range: 70, reload: 1.1, auto: false },
  rifle: { name: 'Arc rifle', size: 30, interval: 0.11, damage: 20, range: 110, reload: 1.7, auto: true },
};
const ORDER = [null, 'pistol', 'rifle'];

export function createArsenal() {
  const ammo = { pistol: WEAPONS.pistol.size, rifle: WEAPONS.rifle.size };
  const state = { weapon: null, ammo, reloading: 0, cooldown: 0 };
  return {
    state,
    cycle() {
      state.weapon = ORDER[(ORDER.indexOf(state.weapon) + 1) % ORDER.length];
      state.reloading = 0;
    },
    reload() {
      const w = WEAPONS[state.weapon];
      if (w && !state.reloading && ammo[state.weapon] < w.size) state.reloading = w.reload;
    },
    update(dt) {
      state.cooldown = Math.max(0, state.cooldown - dt);
      if (!state.reloading) return;
      state.reloading = Math.max(0, state.reloading - dt);
      if (!state.reloading) ammo[state.weapon] = WEAPONS[state.weapon].size;
    },
    /** Returns the weapon that fired, or null. `fresh` is true on the press itself. */
    trigger(fresh) {
      const w = WEAPONS[state.weapon];
      if (!w || state.reloading || state.cooldown || (!w.auto && !fresh)) return null;
      if (!ammo[state.weapon]) { this.reload(); return null; }
      ammo[state.weapon] -= 1;
      state.cooldown = w.interval;
      return w;
    },
  };
}

/** Distance along a unit ray to an upright cylinder {x, z, y, height, r}, or null. */
export function rayCylinder(o, d, t) {
  const flat = d.x * d.x + d.z * d.z;
  if (flat < 1e-8) return null;
  const px = o.x - t.x;
  const pz = o.z - t.z;
  const b = px * d.x + pz * d.z;
  const disc = b * b - flat * (px * px + pz * pz - t.r * t.r);
  if (disc < 0) return null;
  const s = (-b - Math.sqrt(disc)) / flat;
  if (s < 0) return null;
  const y = o.y + d.y * s;
  return y >= t.y && y <= t.y + t.height ? s : null;
}

/** The nearest target the ray reaches before `limit` (a wall), if any. */
export function firstHit(origin, dir, targets, limit) {
  let best = null;
  for (const target of targets) {
    const s = rayCylinder(origin, dir, target);
    if (s !== null && s < limit && (!best || s < best.distance)) best = { target, distance: s };
  }
  return best;
}

export function createVitals() {
  const state = { health: 100, calm: 0 };
  return {
    state,
    /** Returns true if this hit knocked you out; health is then restored. */
    hurt(amount) {
      state.health -= amount;
      state.calm = 0;
      if (state.health > 0) return false;
      state.health = 100;
      return true;
    },
    update(dt) {
      state.calm += dt;
      if (state.calm > 5) state.health = Math.min(100, state.health + dt * 9);
    },
  };
}

export const MAX_DRONES = 3;

export function createDrones(random = Math.random) {
  const list = [];
  let alarm = 0;
  return {
    list,
    /** A civilian was hit: security responds for the next half minute. */
    raiseAlarm() {
      alarm = 30;
      if (list.filter((d) => d.health > 0).length >= MAX_DRONES) return;
      const angle = random() * Math.PI * 2;
      list.push({ angle, x: null, z: null, y: 14, health: 60, shot: 2 + random() });
    },
    clear() { list.length = 0; alarm = 0; },
    /** Moves the drones and returns those that fired at the player this frame. */
    update(dt, player, canSee) {
      alarm = Math.max(0, alarm - dt);
      const fired = [];
      for (let i = list.length - 1; i >= 0; i--) {
        const d = list[i];
        if (d.health <= 0 || !alarm) { list.splice(i, 1); continue; }
        d.angle += dt * 0.35;
        const tx = player.x + Math.cos(d.angle) * 11;
        const tz = player.z + Math.sin(d.angle) * 11;
        if (d.x === null) { d.x = tx + Math.cos(d.angle) * 25; d.z = tz + Math.sin(d.angle) * 25; }
        const k = Math.min(1, dt * 1.6);
        d.x += (tx - d.x) * k;
        d.z += (tz - d.z) * k;
        d.y += ((player.y ?? 0) + 5.5 - d.y) * k;
        d.shot -= dt;
        if (d.shot <= 0) {
          d.shot = 1.3 + random() * 0.8;
          if (Math.hypot(d.x - player.x, d.z - player.z) < 24 && canSee(d)) fired.push({ ...d, hit: random() < 0.55 });
        }
      }
      return fired;
    },
  };
}
