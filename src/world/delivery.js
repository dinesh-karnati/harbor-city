// Parcel delivery rules. Pure logic: no rendering, no DOM.
export const REACH = 8;

export function deliveryPoints(blocks) {
  // A clear spot on the west sidewalk of each block, reachable on foot or by car.
  return blocks.map((b) => ({ x: b.minX + 3, z: b.minZ + 20 }));
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function createDelivery(points, random = Math.random) {
  const pick = (from, min, max) => {
    const fitting = points.filter((p) => distance(p, from) >= min && distance(p, from) <= max);
    const list = fitting.length ? fitting : points.filter((p) => distance(p, from) > REACH);
    return list[Math.floor(random() * list.length)];
  };
  const state = { stage: 'pickup', target: null, time: 0, score: 0, delivered: 0 };

  return {
    state,
    update(dt, position) {
      if (!state.target) state.target = pick(position, 25, 90);
      let event = null;
      if (state.stage === 'dropoff') {
        state.time = Math.max(0, state.time - dt);
        if (state.time === 0) event = 'failed';
      }
      if (!event && (position.y??0)<=2.2 && distance(position, state.target) <= REACH) {
        if (state.stage === 'pickup') {
          event = 'picked';
          state.stage = 'dropoff';
          state.target = pick(position, 70, 230);
          state.time = 20 + distance(position, state.target) / 4;
        } else {
          event = 'delivered';
          state.delivered += 1;
          state.score += 100 + Math.round(state.time) * 2;
        }
      }
      if (event === 'delivered' || event === 'failed') {
        state.stage = 'pickup';
        state.time = 0;
        state.target = pick(position, 25, 130);
      }
      return { ...state, event, distance: distance(position, state.target) };
    },
  };
}
