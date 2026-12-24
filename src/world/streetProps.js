// Shared prop placements for rendering and collisions. All fixtures stay
// outside the 2.6 m pedestrian loop; benches are on park lawns.
export const AVENUES = [
  'Cedar Point Ave', 'North Lantern Ave', 'Copper Bay Ave', 'Harbor Ave',
  'Sea Glass Ave', 'Willow Quay Ave', 'Mariner Ave',
];
export const STREETS = [
  'Breakwater St', 'Maple Slip St', 'Lighthouse St', 'Driftwood St',
  'Silver Pier St', 'Suncrest St', 'Tidepool St',
];
export const ALL_STREET_NAMES = [...AVENUES, ...STREETS];

export function createStreetProps(blocks) {
  const benches = [], bins = [], signs = [];
  for (const b of blocks) {
    if (b.park && !(b.i === 3 && b.j === 4)) for (const x of [b.minX + 10, b.maxX - 10]) benches.push({ x, z: b.minZ + 7 });
    bins.push({ x: b.maxX - 1.1, z: b.minZ + 15.1 });
    // Outside the walking loop, clear of the regular street trees/lamps.
    signs.push({ x: b.minX + 1.2, z: b.minZ + 1.2, avenue: AVENUES[b.i], street: STREETS[b.j] });
    if (b.i === 5) signs.push({ x: b.maxX - 1.2, z: b.minZ + 1.2, avenue: AVENUES[b.i + 1], street: STREETS[b.j] });
    if (b.j === 5) signs.push({ x: b.minX + 1.2, z: b.maxZ - 1.2, avenue: AVENUES[b.i], street: STREETS[b.j + 1] });
    if (b.i === 5 && b.j === 5) signs.push({ x: b.maxX - 1.2, z: b.maxZ - 1.2, avenue: AVENUES[b.i + 1], street: STREETS[b.j + 1] });
  }
  return { benches, bins, signs };
}

export function addStreetPropColliders(world, blocks) {
  const props = createStreetProps(blocks);
  for (const b of props.benches) world.addBox(b.x - 1.2, b.z - 0.325, b.x + 1.2, b.z + 0.325, 1.26);
  for (const b of props.bins) world.addBox(b.x - 0.35, b.z - 0.35, b.x + 0.35, b.z + 0.35, 1.12);
  for (const s of props.signs) world.addCircle(s.x, s.z, 0.18);
  return props;
}
