export const WALK_POSES = 8;
export function poseIndex(phase, waiting) {
  const p = ((phase % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return waiting ? WALK_POSES : Math.floor(p / (2 * Math.PI) * WALK_POSES);
}
