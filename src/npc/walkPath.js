// Pedestrians walk a rectangular loop around their block's sidewalk.
import { BLOCK } from '../config.js';

export const INSET = 2.6;
const SIDE = BLOCK - INSET * 2;
export const LOOP = SIDE * 4;

export function walkPoint(block, s) {
  const d = ((s % LOOP) + LOOP) % LOOP;
  const side = Math.floor(d / SIDE);
  const t = d - side * SIDE;
  const x0 = block.minX + INSET;
  const z0 = block.minZ + INSET;
  if (side === 0) return { x: x0 + t, z: z0, yaw: Math.PI / 2 };
  if (side === 1) return { x: x0 + SIDE, z: z0 + t, yaw: 0 };
  if (side === 2) return { x: x0 + SIDE - t, z: z0 + SIDE, yaw: -Math.PI / 2 };
  return { x: x0, z: z0 + SIDE - t, yaw: Math.PI };
}
