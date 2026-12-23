// Each source image contains a complete window grid. Repeat only whole tiles
// across a face so building corners and rooflines always land on tile edges.
export const FACADE_STYLES = [
  { name: 'brick', width: 11.2, height: 12.8 },
  { name: 'deco', width: 9.6, height: 9.6 },
  { name: 'glass', width: 11.2, height: 12.8 },
  { name: 'concrete', width: 11.2, height: 12.8 },
];
const tiles = (length, target) => Math.max(1, Math.round(length / target));

// x-facing walls use z repeats; z-facing use x repeats. Vertical repeats
// are calculated independently so the actual building height is respected.
export function facadeRepeatCounts({sx, sy, sz}, styleIndex) {
  const {width,height}=FACADE_STYLES[styleIndex];
  return [tiles(sx,width),tiles(sy,height),tiles(sz,width)];
}
