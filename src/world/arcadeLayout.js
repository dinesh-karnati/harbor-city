// Pure, testable district placement and venue assignment.
const shops = [
  { name: 'AFTERGLOW', sub: 'ARCADE / 오락실', alt: 'PLAY • 01', color: '#ff4d9c', secondary: '#55e9db', dark: '#101b35', type: 'arcade' },
  { name: 'SIDE A', sub: 'RECORDS / 음반', alt: 'LISTEN • 02', color: '#ffc36e', secondary: '#eae1b6', dark: '#302333', type: 'records' },
  { name: 'STUDIO 03', sub: 'DANCE / 스튜디오', alt: 'MOVE • 03', color: '#a98dff', secondary: '#79e3ff', dark: '#19283f', type: 'studio' },
  { name: 'MOON MILK', sub: 'CAFÉ / 카페', alt: 'PAUSE • 04', color: '#83eab6', secondary: '#f9dcb0', dark: '#142c31', type: 'cafe' },
];

export function arcadeShop(building) {
  // At spawn (+x,+z), give the arcade the most visible corner.
  return shops[building.x > 0 ? (building.z > 0 ? 0 : 2) : (building.z > 0 ? 1 : 3)];
}

export function arcadeFaces(b) {
  const sx = -Math.sign(b.x), sz = -Math.sign(b.z);
  return [
    { x: b.x + sx * (b.w / 2 + 0.17), z: b.z, yaw: sx * Math.PI / 2, width: b.d - 0.28 },
    { x: b.x, z: b.z + sz * (b.d / 2 + 0.17), yaw: sz > 0 ? 0 : Math.PI, width: b.w - 0.28 },
  ];
}

