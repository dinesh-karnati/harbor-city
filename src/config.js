export const BLOCKS = 6;
export const BLOCK = 48;
export const ROAD = 14;
export const PITCH = BLOCK + ROAD;
export const CITY_MIN = -(BLOCKS * PITCH) / 2;
export const CITY_MAX = -CITY_MIN;
export const ROAD_EDGE = CITY_MAX + ROAD / 2;
export const CURB_HEIGHT = 0.15;
export const WORLD_LIMIT = ROAD_EDGE + 4;
export const SHORE_LIMIT = ROAD_EDGE + 29;
export const LANE_OFFSET = 3.5;

export const PARK_BLOCKS = new Set(['1,3', '4,1', '3,4']);

export const roadLine = (i) => CITY_MIN + i * PITCH;
