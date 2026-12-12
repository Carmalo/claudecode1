import { Vector3 } from "three";
import { ENEMY, WEAPON } from "./constants";
import { raycastBuildings } from "./layout";
import { enemies, fx, type EnemyHandle } from "./registry";
import { useGameStore } from "./store";
import { playGunshot, playHit, playReload } from "./audio";

/** Accumulated camera recoil (radians) and weapon kick 0..1. */
export const recoil = { pitch: 0, yaw: 0, kick: 0 };

let lastShot = -Infinity;
const _dir = new Vector3();
const _oc = new Vector3();
const _to = new Vector3();
const _hit = new Vector3();
const _n = new Vector3();

export function tryFire(origin: Vector3, dir: Vector3, now: number): boolean {
  const st = useGameStore.getState();
  if (st.phase !== "playing" || st.reloading) return false;
  if (now - lastShot < WEAPON.INTERVAL) return false;
  if (st.ammo <= 0) {
    if (st.reserve > 0) requestReload();
    return false;
  }
  if (!st.consumeAmmo()) return false;
  lastShot = now;

  // spread
  _dir.copy(dir).normalize();
  _dir.x += (Math.random() * 2 - 1) * WEAPON.SPREAD;
  _dir.y += (Math.random() * 2 - 1) * WEAPON.SPREAD;
  _dir.z += (Math.random() * 2 - 1) * WEAPON.SPREAD;
  _dir.normalize();

  // nearest enemy sphere hit
  let best: number = WEAPON.RANGE;
  let target: EnemyHandle | null = null;
  const r2 = ENEMY.RADIUS * ENEMY.RADIUS;
  for (const e of enemies.values()) {
    if (!e.alive) continue;
    _oc.subVectors(e.position, origin);
    const t = _oc.dot(_dir);
    if (t < 0 || t > best) continue;
    const d2 = _oc.lengthSq() - t * t;
    if (d2 > r2) continue;
    const t0 = t - Math.sqrt(r2 - d2);
    const dist = Math.max(0, t0);
    if (dist < best) {
      best = dist;
      target = e;
    }
  }

  // world hit (buildings / ground)
  const wh = raycastBuildings(origin, _dir, best);
  fx.emit({ type: "muzzle", position: origin.clone(), direction: _dir.clone() });

  if (wh) {
    // world is closer than any enemy
    fx.emit({ type: "tracer", from: _to.copy(origin).addScaledVector(_dir, 0.8).clone(), to: wh.point, hostile: false });
    fx.emit({ type: "impact", point: wh.point, normal: wh.normal, surface: "world" });
  } else if (target) {
    _hit.copy(origin).addScaledVector(_dir, best);
    const hp = _hit.clone();
    fx.emit({ type: "tracer", from: _to.copy(origin).addScaledVector(_dir, 0.8).clone(), to: hp, hostile: false });
    _n.copy(_dir).negate();
    fx.emit({ type: "impact", point: hp, normal: _n.clone(), surface: "enemy" });
    target.damage(WEAPON.DAMAGE, hp);
    st.registerHit();
    playHit();
  } else {
    _hit.copy(origin).addScaledVector(_dir, WEAPON.RANGE);
    fx.emit({ type: "tracer", from: _to.copy(origin).addScaledVector(_dir, 0.8).clone(), to: _hit.clone(), hostile: false });
  }

  playGunshot();
  recoil.pitch += 0.012 + Math.random() * 0.006;
  recoil.yaw += (Math.random() * 2 - 1) * 0.006;
  recoil.kick = 1;
  return true;
}

export function requestReload(): void {
  const st = useGameStore.getState();
  if (st.reloading || st.ammo >= WEAPON.MAG || st.reserve <= 0) return;
  const runId = st.runId;
  st.startReload();
  playReload();
  setTimeout(() => {
    const s = useGameStore.getState();
    if (s.reloading && s.runId === runId) s.finishReload();
  }, WEAPON.RELOAD * 1000);
}

export function decayRecoil(dt: number): void {
  const k = Math.exp(-dt * 9);
  recoil.pitch *= k;
  recoil.yaw *= k;
  recoil.kick *= Math.exp(-dt * 14);
  if (Math.abs(recoil.pitch) < 1e-5) recoil.pitch = 0;
  if (Math.abs(recoil.yaw) < 1e-5) recoil.yaw = 0;
  if (recoil.kick < 1e-3) recoil.kick = 0;
}
