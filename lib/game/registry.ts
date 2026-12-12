import { Vector3 } from "three";
import { PLAYER } from "./constants";

export const playerState = { position: new Vector3(), eye: new Vector3(0, PLAYER.HEIGHT, 0), yaw: 0 };

export interface EnemyHandle {
  id: number;
  position: Vector3;
  alive: boolean;
  damage(amount: number, point: Vector3): void;
}
export const enemies = new Map<number, EnemyHandle>();

export type FxEvent =
  | { type: "impact"; point: Vector3; normal: Vector3; surface: "world" | "enemy" }
  | { type: "tracer"; from: Vector3; to: Vector3; hostile: boolean }
  | { type: "muzzle"; position: Vector3; direction: Vector3 }
  | { type: "explosion"; point: Vector3 };

const listeners = new Set<(e: FxEvent) => void>();
export const fx: { emit(e: FxEvent): void; subscribe(fn: (e: FxEvent) => void): () => void } = {
  emit(e) {
    listeners.forEach((fn) => fn(e));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
