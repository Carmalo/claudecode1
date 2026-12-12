"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Vector3 } from "three";
import { ENEMY, WAVES, WEAPON } from "@/lib/game/constants";
import { useGameStore, type GameState } from "@/lib/game/store";
import { enemies, fx, playerState, type EnemyHandle } from "@/lib/game/registry";
import { collideCircle, lineOfSight } from "@/lib/game/layout";
import { pickSpawn, waveSize } from "@/lib/game/waves";
import { playEnemyShot, playExplosion } from "@/lib/game/audio";
import { Drone, type DroneSim } from "./Drone";

interface Ent {
  sim: DroneSim;
  nextFire: number;
  side: number; // strafe direction
  hoverY: number;
}

const _to = new Vector3();
const _muzzle = new Vector3();
const _aim = new Vector3();

function stepDrone(e: Ent, list: Ent[], time: number, dt: number, store: GameState) {
    const { sim } = e;
  const eye = playerState.eye;
    sim.flash = Math.max(0, sim.flash - dt);
    _to.set(eye.x - sim.position.x, 0, eye.z - sim.position.z);
    const dist = _to.length() || 1e-3;
    _to.divideScalar(dist);

    let radial = 0;
    if (dist > 25) radial = 1;
    else if (dist < 10) radial = -1;
    let vx = _to.x * radial * ENEMY.SPEED;
    let vz = _to.z * radial * ENEMY.SPEED;
    // strafe around the player
    vx += -_to.z * e.side * ENEMY.SPEED * 0.35;
    vz += _to.x * e.side * ENEMY.SPEED * 0.35;
    // separation
    for (const o of list) {
      if (o === e) continue;
      const dx = sim.position.x - o.sim.position.x;
      const dz = sim.position.z - o.sim.position.z;
      const dd = dx * dx + dz * dz;
      if (dd < 16 && dd > 1e-4) {
        const d = Math.sqrt(dd);
        const push = ((4 - d) / 4) * ENEMY.SPEED;
        vx += (dx / d) * push;
        vz += (dz / d) * push;
      }
    }
    const vy = (e.hoverY + Math.sin(time * 0.8 + sim.phase) * 0.6 - sim.position.y) * 1.5;
    const k = Math.min(1, dt * 3);
    sim.velocity.x += (vx - sim.velocity.x) * k;
    sim.velocity.z += (vz - sim.velocity.z) * k;
    sim.velocity.y += (vy - sim.velocity.y) * k;
    sim.position.addScaledVector(sim.velocity, dt);
    collideCircle(sim.position, ENEMY.RADIUS);

    // face the player
    const target = Math.atan2(eye.x - sim.position.x, eye.z - sim.position.z);
    let dy = target - sim.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    sim.yaw += dy * Math.min(1, dt * 6);

    // fire
    if (time >= e.nextFire) {
      e.nextFire = time + ENEMY.FIRE_INTERVAL * (0.8 + Math.random() * 0.5);
      const d3 = sim.position.distanceTo(eye);
      if (d3 <= ENEMY.RANGE && lineOfSight(sim.position, eye)) {
        _muzzle.set(Math.sin(sim.yaw) * 0.5, -0.17, Math.cos(sim.yaw) * 0.5).add(sim.position);
        const hit = Math.random() < ENEMY.HIT_CHANCE;
        if (hit) {
          _aim.set(eye.x, eye.y - 0.3, eye.z);
        } else {
          _aim.set(
            eye.x + (Math.random() - 0.5) * 3,
            eye.y - 0.5 + (Math.random() - 0.5) * 2,
            eye.z + (Math.random() - 0.5) * 3,
          );
        }
        fx.emit({ type: "tracer", from: _muzzle.clone(), to: _aim.clone(), hostile: true });
        playEnemyShot(d3);
        if (hit) store.damagePlayer(ENEMY.DAMAGE);
      }
    }
}

function Manager() {
  const [list, setList] = useState<DroneSim[]>([]);
  const ents = useRef<Ent[]>([]);
  const st = useRef({ nextId: 1, wave: 0, spawned: 0, nextSpawn: 1.5, clearTimer: 0, reported: -1, time: 0 });

  useEffect(() => {
    const holder = ents;
    return () => {
      for (const e of holder.current) enemies.delete(e.sim.id);
      holder.current = [];
    };
  }, []);

  const kill = (ent: Ent) => {
    const { sim } = ent;
    if (!sim.alive) return;
    sim.alive = false;
    enemies.delete(sim.id);
    const i = ents.current.indexOf(ent);
    if (i >= 0) ents.current.splice(i, 1);
    setList((l) => l.filter((s) => s !== sim));
    fx.emit({ type: "explosion", point: sim.position.clone() });
    playExplosion(sim.position.distanceTo(playerState.eye));
    useGameStore.getState().addKill(100 * useGameStore.getState().wave);
  };

  const spawn = () => {
    const s = st.current;
    const p = pickSpawn(Math.random, playerState.position);
    const id = s.nextId++;
    const sim: DroneSim = {
      id,
      position: new Vector3(p.x, ENEMY.HOVER + 6, p.z),
      velocity: new Vector3(),
      yaw: 0,
      health: ENEMY.HEALTH,
      alive: true,
      flash: 0,
      phase: Math.random() * 100,
    };
    const ent: Ent = {
      sim,
      nextFire: s.time + 1 + Math.random() * ENEMY.FIRE_INTERVAL,
      side: Math.random() < 0.5 ? -1 : 1,
      hoverY: ENEMY.HOVER + (id % 3) * 1.2,
    };
    const handle: EnemyHandle = {
      id,
      position: sim.position,
      get alive() {
        return sim.alive;
      },
      set alive(v: boolean) {
        sim.alive = v;
      },
      damage(amount: number) {
        if (!sim.alive) return;
        sim.health -= amount;
        sim.flash = 0.12;
        if (sim.health <= 0) kill(ent);
      },
    };
    enemies.set(id, handle);
    ents.current.push(ent);
    setList((l) => [...l, sim]);
  };

  useFrame((_, rawDt) => {
    const store = useGameStore.getState();
    if (store.phase !== "playing") return;
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    s.time += dt;

    // wave logic
    if (s.wave !== store.wave) {
      s.wave = store.wave;
      s.spawned = 0;
      s.clearTimer = 0;
      s.nextSpawn = s.time + 1.5;
    }
    const quota = waveSize(s.wave);
    const alive = ents.current.length;
    if (s.spawned < quota) {
      if (alive < WAVES.MAX_ALIVE && s.time >= s.nextSpawn) {
        spawn();
        s.spawned++;
        s.nextSpawn = s.time + 0.6;
      }
    } else if (alive === 0) {
      s.clearTimer += dt;
      if (s.clearTimer >= WAVES.DELAY) {
        store.setWave(s.wave + 1);
        // resupply between waves so ammo never runs out for good
        useGameStore.setState((g) => ({ reserve: Math.max(g.reserve, WEAPON.RESERVE) }));
      }
    }

    // AI
    const list = ents.current;
    for (const e of list) stepDrone(e, list, s.time, dt, store);

    const remaining = list.length + Math.max(0, quota - s.spawned);
    if (remaining !== s.reported) {
      s.reported = remaining;
      store.setEnemiesAlive(remaining);
    }
  });

  return (
    <>
      {list.map((sim) => (
        <Drone key={sim.id} sim={sim} />
      ))}
    </>
  );
}

export function EnemyManager() {
  const runId = useGameStore((s) => s.runId);
  return <Manager key={runId} />;
}
