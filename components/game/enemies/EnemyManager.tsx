"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { ENEMY, WAVES } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { enemies, fx, playerState } from "@/lib/game/registry";
import { collideCircle, lineOfSight } from "@/lib/game/layout";
import { playEnemyShot, playExplosion } from "@/lib/game/audio";
import { pickSpawn, waveSize } from "@/lib/game/waves";
import { Drone, type DroneSim } from "./Drone";

interface Internal extends DroneSim {
  strafe: number;
  strafeTimer: number;
  fireTimer: number;
}

const SPAWN_GAP = 0.8;
const tmpTarget = new Vector3();
const tmpMuzzle = new Vector3();
const tmpDir = new Vector3();

export function EnemyManager() {
  const [list, setList] = useState<DroneSim[]>([]);
  const sims = useRef(new Map<number, Internal>());
  const run = useRef({
    runId: -1,
    nextId: 1,
    wave: 1,
    spawned: 0,
    spawnTimer: 1,
    clearedAt: -1, // seconds timer until next wave, -1 = inactive
    lastAlive: -1,
  });

  const clearAll = () => {
    sims.current.forEach((s) => {
      s.alive = false;
      enemies.delete(s.id);
    });
    sims.current.clear();
    setList([]);
  };

  useEffect(() => clearAll, []);

  const kill = (s: Internal) => {
    if (!s.alive) return;
    s.alive = false;
    sims.current.delete(s.id);
    enemies.delete(s.id);
    const st = useGameStore.getState();
    fx.emit({ type: "explosion", point: s.position.clone() });
    playExplosion(s.position.distanceTo(playerState.position));
    st.addKill(100 * run.current.wave);
    setList((l) => l.filter((d) => d.id !== s.id));
  };

  const spawn = () => {
    const r = run.current;
    const pos = pickSpawn(Math.random, playerState.position);
    pos.y = ENEMY.HOVER;
    const id = r.nextId++;
    const s: Internal = {
      id,
      position: pos,
      velocity: new Vector3(),
      yaw: 0,
      health: ENEMY.HEALTH,
      alive: true,
      flash: 0,
      phase: Math.random() * 100,
      strafe: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1 + Math.random() * 2,
      fireTimer: ENEMY.FIRE_INTERVAL * (0.5 + Math.random()),
    };
    sims.current.set(id, s);
    enemies.set(id, {
      id,
      position: s.position,
      get alive() {
        return s.alive;
      },
      damage(amount: number) {
        if (!s.alive) return;
        s.health -= amount;
        s.flash = 0.12;
        if (s.health <= 0) kill(s);
      },
    } as never);
    r.spawned++;
    setList((l) => [...l, s]);
  };

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const st = useGameStore.getState();
    const r = run.current;

    if (r.runId !== st.runId) {
      r.runId = st.runId;
      r.nextId = 1;
      r.wave = 1;
      r.spawned = 0;
      r.spawnTimer = 1;
      r.clearedAt = -1;
      r.lastAlive = -1;
      clearAll();
    }

    sims.current.forEach((s) => {
      if (s.flash > 0) s.flash -= dt;
    });

    if (st.phase !== "playing") return;

    // wave progression
    r.wave = st.wave;
    const quota = waveSize(r.wave);
    if (r.clearedAt < 0 && r.spawned >= quota && sims.current.size === 0) {
      r.clearedAt = WAVES.DELAY;
    }
    if (r.clearedAt >= 0) {
      r.clearedAt -= dt;
      if (r.clearedAt <= 0) {
        r.clearedAt = -1;
        r.spawned = 0;
        r.spawnTimer = 1;
        st.setWave(r.wave + 1);
        st.addReserve(60);
        st.setEnemiesAlive(waveSize(r.wave + 1));
        r.lastAlive = -1;
      }
    } else if (r.spawned < quota && sims.current.size < WAVES.MAX_ALIVE) {
      r.spawnTimer -= dt;
      if (r.spawnTimer <= 0) {
        r.spawnTimer = SPAWN_GAP;
        spawn();
      }
    }

    const eye = playerState.eye;
    const all = Array.from(sims.current.values());
    for (const s of all) {
      const p = s.position;
      const dx = eye.x - p.x;
      const dz = eye.z - p.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const fx_ = dx / dist;
      const fz_ = dz / dist;

      s.strafeTimer -= dt;
      if (s.strafeTimer <= 0) {
        s.strafeTimer = 1.5 + Math.random() * 2.5;
        if (Math.random() < 0.6) s.strafe *= -1;
      }

      // desired planar velocity: approach / retreat to keep 8-15 m, plus strafing
      let radial = 0;
      if (dist > 15) radial = 1;
      else if (dist < 8) radial = -1;
      else radial = (dist - 11.5) / 3.5 * 0.3;
      let vx = fx_ * radial + -fz_ * s.strafe * 0.6;
      let vz = fz_ * radial + fx_ * s.strafe * 0.6;

      // separation
      for (const o of all) {
        if (o === s) continue;
        const ox = p.x - o.position.x;
        const oz = p.z - o.position.z;
        const d2 = ox * ox + oz * oz;
        if (d2 < 16 && d2 > 1e-4) {
          const d = Math.sqrt(d2);
          vx += (ox / d) * (4 - d) * 0.4;
          vz += (oz / d) * (4 - d) * 0.4;
        }
      }
      const vl = Math.hypot(vx, vz);
      if (vl > 1) {
        vx /= vl;
        vz /= vl;
      }
      const k = Math.min(1, dt * 3);
      s.velocity.x += (vx * ENEMY.SPEED - s.velocity.x) * k;
      s.velocity.z += (vz * ENEMY.SPEED - s.velocity.z) * k;
      p.x += s.velocity.x * dt;
      p.z += s.velocity.z * dt;
      p.y += (ENEMY.HOVER - p.y) * Math.min(1, dt * 2);
      s.velocity.y = 0;

      const bx = p.x;
      const bz = p.z;
      collideCircle(p, ENEMY.RADIUS);
      if (p.x !== bx || p.z !== bz) {
        s.velocity.x += (p.x - bx) / Math.max(dt, 1e-3) * 0.2;
        s.velocity.z += (p.z - bz) / Math.max(dt, 1e-3) * 0.2;
      }

      // face player (visual forward is +z)
      const targetYaw = Math.atan2(dx, dz);
      let dy = targetYaw - s.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      s.yaw += dy * Math.min(1, dt * 6);

      // shooting
      s.fireTimer -= dt;
      if (s.fireTimer <= 0) {
        const d3 = p.distanceTo(eye);
        if (d3 <= ENEMY.RANGE && lineOfSight(p, eye)) {
          s.fireTimer = ENEMY.FIRE_INTERVAL;
          tmpDir.copy(eye).sub(p).normalize();
          tmpMuzzle.copy(p).addScaledVector(tmpDir, 0.6);
          tmpMuzzle.y -= 0.17;
          const hit = Math.random() < ENEMY.HIT_CHANCE;
          tmpTarget.copy(eye);
          if (!hit) {
            tmpTarget.x += (Math.random() - 0.5) * 3;
            tmpTarget.y += (Math.random() - 0.5) * 2;
            tmpTarget.z += (Math.random() - 0.5) * 3;
          }
          fx.emit({ type: "tracer", from: tmpMuzzle.clone(), to: tmpTarget.clone(), hostile: true });
          playEnemyShot(d3);
          if (hit) st.damagePlayer(ENEMY.DAMAGE);
        } else {
          s.fireTimer = 0.25;
        }
      }
    }

    const alive = sims.current.size;
    if (alive !== r.lastAlive) {
      r.lastAlive = alive;
      useGameStore.getState().setEnemiesAlive(alive + Math.max(0, quota - r.spawned));
    }
  });

  return (
    <>
      {list.map((s) => (
        <Drone key={s.id} sim={s} />
      ))}
    </>
  );
}
