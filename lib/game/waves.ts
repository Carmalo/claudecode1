import { Vector3 } from "three";
import { WAVES } from "./constants";
import { spawnPoints } from "./layout";

export function waveSize(wave: number): number {
  return WAVES.BASE + (wave - 1) * WAVES.PER_WAVE;
}

/** Picks one of the farthest spawn points from the player (with slight randomness). Returns a fresh Vector3. */
export function pickSpawn(rng: () => number, playerPos: Vector3): Vector3 {
  const sorted = [...spawnPoints].sort(
    (a, b) => b.distanceToSquared(playerPos) - a.distanceToSquared(playerPos),
  );
  const pool = sorted.slice(0, Math.min(3, sorted.length));
  const p = pool[Math.floor(rng() * pool.length)] ?? new Vector3(0, 0, 0);
  return p.clone();
}
