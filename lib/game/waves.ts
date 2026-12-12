import { Vector3 } from "three";
import { WAVES } from "./constants";
import { lineOfSight, spawnPoints } from "./layout";

export function waveSize(wave: number): number {
  return WAVES.BASE + (wave - 1) * WAVES.PER_WAVE;
}

/**
 * Picks a spawn point 40-90 m from the player (falls back to the nearest points beyond that ring),
 * preferring points without line of sight to the player. Returns a fresh Vector3.
 */
export function pickSpawn(rng: () => number, playerPos: Vector3): Vector3 {
  const d = (p: Vector3) => Math.hypot(p.x - playerPos.x, p.z - playerPos.z);
  let pool = spawnPoints.filter((p) => d(p) >= 40 && d(p) <= 90);
  if (pool.length === 0) {
    pool = [...spawnPoints].sort((a, b) => d(a) - d(b)).slice(0, 4);
  }
  const eye = new Vector3(playerPos.x, 1.7, playerPos.z);
  const hidden = pool.filter((p) => !lineOfSight(new Vector3(p.x, 3, p.z), eye));
  if (hidden.length > 0) pool = hidden;
  const p = pool[Math.floor(rng() * pool.length)] ?? new Vector3(0, 0, 0);
  return p.clone();
}
