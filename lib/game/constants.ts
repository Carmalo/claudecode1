export const CITY = { GRID: 6, BLOCK: 44, ROAD: 14, SIDEWALK: 3, SEED: 1337 } as const;
export const CITY_HALF = (CITY.GRID * CITY.BLOCK + (CITY.GRID + 1) * CITY.ROAD) / 2;
export const PLAYER = { HEIGHT: 1.7, RADIUS: 0.35, WALK: 4.5, SPRINT: 7.5, MAX_HEALTH: 100 } as const;
export const WEAPON = { MAG: 30, RESERVE: 180, INTERVAL: 0.1, DAMAGE: 34, RANGE: 250, RELOAD: 2.2, SPREAD: 0.004 } as const;
export const ENEMY = { HEALTH: 100, SPEED: 3.5, HOVER: 3, RADIUS: 0.7, FIRE_INTERVAL: 1.6, DAMAGE: 6, HIT_CHANCE: 0.35, RANGE: 45 } as const;
export const WAVES = { BASE: 4, PER_WAVE: 2, MAX_ALIVE: 10, DELAY: 5 } as const;
export type QualityTier = "high" | "medium" | "low";
export const QUALITY: Record<
  QualityTier,
  { shadows: boolean; shadowMapSize: number; post: boolean; ao: boolean; dpr: [number, number] }
> = {
  high: { shadows: true, shadowMapSize: 4096, post: true, ao: true, dpr: [1, 2] },
  medium: { shadows: true, shadowMapSize: 2048, post: true, ao: false, dpr: [1, 1.5] },
  low: { shadows: false, shadowMapSize: 1024, post: false, ao: false, dpr: [1, 1] },
};
