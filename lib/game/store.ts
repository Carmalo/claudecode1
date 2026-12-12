import { create } from "zustand";
import { PLAYER, WEAPON, type QualityTier } from "./constants";

export type GameMode = "3d" | "2d" | "vr";
export type GamePhase = "menu" | "playing" | "paused" | "gameover";

export interface GameState {
  mode: GameMode | null;
  phase: GamePhase;
  quality: QualityTier;
  runId: number;
  health: number;
  ammo: number;
  reserve: number;
  reloading: boolean;
  score: number;
  kills: number;
  wave: number;
  enemiesAlive: number;
  lastHitAt: number;
  lastDamageAt: number;
  startGame: (mode: GameMode) => void;
  setPhase: (p: GamePhase) => void;
  toMenu: () => void;
  setQuality: (q: QualityTier) => void;
  damagePlayer: (n: number) => void;
  consumeAmmo: () => boolean;
  startReload: () => void;
  finishReload: () => void;
  registerHit: () => void;
  addKill: (points: number) => void;
  setWave: (n: number) => void;
  addReserve: (n: number, cap?: number) => void;
  setEnemiesAlive: (n: number) => void;
}

export const useGameStore = create<GameState>()((set, get) => ({
  mode: null,
  phase: "menu",
  quality: "high",
  runId: 0,
  health: PLAYER.MAX_HEALTH,
  ammo: WEAPON.MAG,
  reserve: WEAPON.RESERVE,
  reloading: false,
  score: 0,
  kills: 0,
  wave: 1,
  enemiesAlive: 0,
  lastHitAt: 0,
  lastDamageAt: 0,
  startGame: (mode) =>
    set((s) => ({
      mode,
      phase: "playing",
      runId: s.runId + 1,
      health: PLAYER.MAX_HEALTH,
      ammo: WEAPON.MAG,
      reserve: WEAPON.RESERVE,
      reloading: false,
      score: 0,
      kills: 0,
      wave: 1,
      enemiesAlive: 0,
      lastHitAt: 0,
      lastDamageAt: 0,
    })),
  setPhase: (phase) => set({ phase }),
  toMenu: () => set((s) => ({ phase: "menu", mode: null, reloading: false, runId: s.runId + 1 })),
  setQuality: (quality) => set({ quality }),
  damagePlayer: (n) => {
    if (get().phase !== "playing") return;
    const health = Math.max(0, get().health - n);
    set({ health, lastDamageAt: performance.now(), ...(health <= 0 ? { phase: "gameover" as const } : {}) });
  },
  consumeAmmo: () => {
    const s = get();
    if (s.ammo <= 0 || s.reloading) return false;
    set({ ammo: s.ammo - 1 });
    return true;
  },
  startReload: () => set({ reloading: true }),
  finishReload: () => {
    const s = get();
    const take = Math.min(WEAPON.MAG - s.ammo, s.reserve);
    set({ ammo: s.ammo + take, reserve: s.reserve - take, reloading: false });
  },
  registerHit: () => set({ lastHitAt: performance.now() }),
  addKill: (points) => set((s) => ({ score: s.score + points, kills: s.kills + 1 })),
  setWave: (wave) => set({ wave }),
  addReserve: (n, cap = 240) => set((s) => ({ reserve: Math.min(cap, s.reserve + n) })),
  setEnemiesAlive: (enemiesAlive) => set({ enemiesAlive }),
}));
