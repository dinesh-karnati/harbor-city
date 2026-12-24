// Rendering budgets do not change physics, collisions or NPC simulation.
// Return the original indexes so compact instance buffers can use stable
// per-object appearance (paint and proportions) despite changing render slots.
export function selectRenderEntries(items, focus, { nearRadius, nearLimit, farRadius, farLimit }) {
  const ranked = [];
  if (!focus || !Number.isFinite(focus.x) || !Number.isFinite(focus.z))
    return { near: [], far: [] };
  for (let index = 0; index < items.length; index++) {
    const { x, z } = items[index];
    const d2 = (x - focus.x) ** 2 + (z - focus.z) ** 2;
    if (Number.isFinite(d2) && d2 <= farRadius ** 2) ranked.push({ index, d2 });
  }
  ranked.sort((a, b) => a.d2 - b.d2 || a.index - b.index);
  const near = [], far = [];
  for (const { index, d2 } of ranked) {
    if (near.length < nearLimit && d2 <= nearRadius ** 2) near.push(index);
    else if (far.length < farLimit) far.push(index);
  }
  return { near, far };
}

export const TRAFFIC_BUDGET = Object.freeze({
  nearRadius: 52, nearLimit: 10, farRadius: 172, farLimit: 26,
});
export const PEDESTRIAN_BUDGET = Object.freeze({
  nearRadius: 46, nearLimit: 14, farRadius: 135, farLimit: 32,
});
export const TREE_BUDGET = Object.freeze({
  nearRadius: 30, nearLimit: 12, farRadius: 210, farLimit: 150,
});


// Pack whole static instance records and matching colors, preserving the
// original immutable buffers for when the camera returns to the area.
export function compactStaticInstances(items, focus, radius, matrices, outputMatrices, colors, outputColors) {
  let count=0;
  const r2=radius*radius;
  for (let i=0;i<items.length;i++) {
    const {x,z}=items[i];
    if ((x-focus.x)**2+(z-focus.z)**2 > r2) continue;
    outputMatrices.set(matrices.subarray(i*16,i*16+16),count*16);
    if (colors && outputColors) outputColors.set(colors.subarray(i*3,i*3+3),count*3);
    count++;
  }
  return count;
}

// A stricter visual-only budget for low-power devices and aerial views.
export const FAST_TRAFFIC_BUDGET = Object.freeze({nearRadius:28,nearLimit:3,farRadius:125,farLimit:17});
export const FAST_PEDESTRIAN_BUDGET = Object.freeze({nearRadius:28,nearLimit:7,farRadius:90,farLimit:15});
export const FAST_TREE_BUDGET = Object.freeze({nearRadius:22,nearLimit:3,farRadius:150,farLimit:85});
export function isLowRenderQuality(quality){return quality==='performance'||quality==='minimum';}
