// The old physics uses fast 5/10 m/s arcade movement. Do not change it;
// cap clip speed to avoid cartoonishly frantic leg motion.
export function animationRate(speed) {
  return Math.max(0.55, Math.min(2.35, speed / 2.2));
}
