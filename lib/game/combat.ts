import { Vector3 } from "three";
import { ENEMY, WEAPON } from "./constants";
import { enemies, fx } from "./registry";
import { raycastBuildings } from "./layout";
import { useGameStore } from "./store";
import { playGunshot, playHit, playReload } from "./audio";

/** Mutable shared recoil signal. kick decays to 0; pitch/yaw are camera kick (radians) consumed by controllers. */
export const recoil = { kick: 0, pitch: 0, yaw: 0 };

let lastShot = 0;
const _d = new Vector3();
const _oc = new Vector3();
const _p = new Vector3();

export function tryFire(origin: Vector3, dir: Vector3, muzzle?: Vector3): boolean {
  const now = performance.now();
  const st = useGameStore.getState();
  if (st.phase !== "playing" || st.reloading) return false;
  if (now - lastShot < WEAPON.INTERVAL * 1000) return false;
  if (!st.consumeAmmo()) {
    if (st.ammo <= 0) requestReload();
    return false;
  }
  lastShot = now;

  _d.copy(dir).normalize();
  _d.x += (Math.random() - 0.5) * 2 * WEAPON.SPREAD;
  _d.y += (Math.random() - 0.5) * 2 * WEAPON.SPREAD;
  _d.z += (Math.random() - 0.5) * 2 * WEAPON.SPREAD;
  _d.normalize();

  let bestT: number = WEAPON.RANGE;
  let hitEnemy: (typeof enemies extends Map<number, infer V> ? V : never) | null = null;
  enemies.forEach((e) => {
    if (!e.alive) return;
    _oc.copy(e.position).sub(origin);
    const t = _oc.dot(_d);
    if (t < 0 || t > bestT) return;
    const d2 = _oc.lengthSq() - t * t;
    const r2 = ENEMY.RADIUS * ENEMY.RADIUS;
    if (d2 > r2) return;
    const th = t - Math.sqrt(r2 - d2);
    if (th < bestT) {
      bestT = Math.max(th, 0);
      hitEnemy = e;
    }
  });
  const wall = raycastBuildings(origin, _d, bestT);
  const end = new Vector3();
  const start = (muzzle ?? origin).clone();
  const direction = _d.clone();

  if (wall && wall.distance < bestT) {
    end.copy(wall.point);
    fx.emit({ type: "impact", point: wall.point.clone(), normal: wall.normal.clone(), surface: "world" });
  } else if (hitEnemy) {
    const e = hitEnemy as { position: Vector3; damage(a: number, p: Vector3): void };
    end.copy(origin).addScaledVector(_d, bestT);
    _p.copy(end).sub(e.position).normalize();
    e.damage(WEAPON.DAMAGE, end.clone());
    fx.emit({ type: "impact", point: end.clone(), normal: _p.clone(), surface: "enemy" });
    st.registerHit();
    playHit();
  } else {
    end.copy(origin).addScaledVector(_d, WEAPON.RANGE);
  }

  fx.emit({ type: "tracer", from: start.clone(), to: end, hostile: false });
  fx.emit({ type: "muzzle", position: start, direction });
  playGunshot();
  recoil.kick = Math.min(1, recoil.kick + 0.6);
  recoil.pitch += 0.0045 + Math.random() * 0.003;
  recoil.yaw += (Math.random() - 0.5) * 0.004;

  if (useGameStore.getState().ammo <= 0) requestReload();
  return true;
}

let reloadTimer: ReturnType<typeof setTimeout> | null = null;

export function requestReload(): void {
  const st = useGameStore.getState();
  if (st.phase !== "playing" || st.reloading || st.ammo >= WEAPON.MAG || st.reserve <= 0) return;
  st.startReload();
  playReload();
  const run = st.runId;
  if (reloadTimer) clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => {
    reloadTimer = null;
    const s = useGameStore.getState();
    if (s.runId !== run || !s.reloading) return;
    s.finishReload();
  }, WEAPON.RELOAD * 1000);
}
