"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Vector3,
  DoubleSide,
  Color,
} from "three";

/** Mutable simulation state shared between EnemyManager (logic) and Drone (visuals). */
export interface DroneSim {
  id: number;
  position: Vector3;
  velocity: Vector3;
  yaw: number;
  health: number;
  alive: boolean;
  flash: number; // seconds of hit flash remaining
  phase: number; // random offset for bob/rotors
}

const ARM_ANGLES = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
const ARM_LEN = 0.62;

export function Drone({ sim }: { sim: DroneSim }) {
  const root = useRef<Group>(null);
  const tilt = useRef<Group>(null);
  const rotors = useRef<(Mesh | null)[]>([]);
  const eye = useRef<Mesh>(null);
  const body = useRef<Mesh>(null);
  const tmp = useRef({ pitch: 0, roll: 0 });

  const mats = useMemo(() => {
    const body = new MeshPhysicalMaterial({
      color: "#2a2d31",
      metalness: 0.9,
      roughness: 0.38,
      clearcoat: 0.4,
      clearcoatRoughness: 0.35,
    });
    const carbon = new MeshStandardMaterial({ color: "#0e0f10", metalness: 0.4, roughness: 0.55 });
    const motor = new MeshStandardMaterial({ color: "#555a60", metalness: 1, roughness: 0.28 });
    const barrel = new MeshStandardMaterial({ color: "#16181a", metalness: 1, roughness: 0.3 });
    const disc = new MeshBasicMaterial({
      color: "#9aa3ab",
      transparent: true,
      opacity: 0.14,
      side: DoubleSide,
      depthWrite: false,
    });
    const eyeMat = new MeshStandardMaterial({
      color: "#200000",
      emissive: new Color("#ff1a1a"),
      emissiveIntensity: 4,
      roughness: 0.3,
    });
    return { body, carbon, motor, barrel, disc, eyeMat };
  }, []);

  const geo = useMemo(() => ({ disc: new CylinderGeometry(0.34, 0.34, 0.006, 24, 1) }), []);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
      geo.disc.dispose();
    },
    [mats, geo],
  );

  useFrame((state, delta) => {
    const g = root.current;
    const t = tilt.current;
    if (!g || !t) return;
    const time = state.clock.elapsedTime + sim.phase;
    g.position.set(sim.position.x, sim.position.y + Math.sin(time * 2.1) * 0.06, sim.position.z);
    g.rotation.y = sim.yaw;

    // tilt toward direction of travel (velocity expressed in drone-local frame)
    const sin = Math.sin(sim.yaw);
    const cos = Math.cos(sim.yaw);
    const lx = sim.velocity.x * cos - sim.velocity.z * sin; // local right
    const lz = sim.velocity.x * sin + sim.velocity.z * cos; // local forward (+z)
    const k = Math.min(1, delta * 6);
    tmp.current.pitch += (Math.max(-0.4, Math.min(0.4, lz * 0.08)) - tmp.current.pitch) * k;
    tmp.current.roll += (Math.max(-0.4, Math.min(0.4, -lx * 0.08)) - tmp.current.roll) * k;
    t.rotation.set(tmp.current.pitch + Math.sin(time * 1.3) * 0.01, 0, tmp.current.roll + Math.cos(time * 1.7) * 0.01);

    for (let i = 0; i < 4; i++) {
      const r = rotors.current[i];
      if (r) r.rotation.y += delta * 70 * (i % 2 ? 1 : -1);
    }

    const f = sim.flash > 0 ? Math.min(1, sim.flash / 0.12) : 0;
    const bodyMat = body.current?.material as MeshPhysicalMaterial | undefined;
    if (bodyMat) {
      bodyMat.emissive.setRGB(f, f, f);
      bodyMat.emissiveIntensity = f * 1.5;
    }
    const eyeMat = eye.current?.material as MeshStandardMaterial | undefined;
    if (eyeMat) eyeMat.emissiveIntensity = 3.5 + Math.sin(time * 6) * 1.2;
  });

  return (
    <group ref={root}>
      <group ref={tilt}>
        {/* central body */}
        <mesh ref={body} material={mats.body} castShadow receiveShadow scale={[1, 0.55, 1.35]}>
          <sphereGeometry args={[0.3, 20, 14]} />
        </mesh>
        {/* top plate */}
        <mesh material={mats.carbon} position={[0, 0.14, -0.02]} castShadow>
          <boxGeometry args={[0.34, 0.04, 0.4]} />
        </mesh>
        {/* belly battery */}
        <mesh material={mats.carbon} position={[0, -0.14, -0.06]} castShadow>
          <boxGeometry args={[0.28, 0.1, 0.34]} />
        </mesh>
        {/* sensor eye */}
        <mesh ref={eye} material={mats.eyeMat} position={[0, -0.02, 0.38]}>
          <sphereGeometry args={[0.07, 16, 12]} />
        </mesh>
        {/* gun barrel (points +z, toward target) */}
        <group position={[0, -0.17, 0.2]}>
          <mesh material={mats.motor} position={[0, 0, -0.02]} castShadow>
            <boxGeometry args={[0.1, 0.09, 0.16]} />
          </mesh>
          <mesh material={mats.barrel} position={[0, 0, 0.18]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 0.3, 10]} />
          </mesh>
        </group>
        {/* arms, motors, rotors */}
        {ARM_ANGLES.map((a, i) => {
          const x = Math.sin(a) * ARM_LEN;
          const z = Math.cos(a) * ARM_LEN;
          return (
            <group key={i}>
              <mesh
                material={mats.carbon}
                position={[x / 2, 0.03, z / 2]}
                rotation={[0, a, 0]}
                castShadow
              >
                <boxGeometry args={[0.05, 0.035, ARM_LEN]} />
              </mesh>
              <mesh material={mats.motor} position={[x, 0.06, z]} castShadow>
                <cylinderGeometry args={[0.07, 0.08, 0.1, 16]} />
              </mesh>
              <mesh
                ref={(m) => {
                  rotors.current[i] = m;
                }}
                geometry={geo.disc}
                material={mats.disc}
                position={[x, 0.13, z]}
              />
              {/* two blades inside the disc, spun with it via the child group below */}
              <mesh position={[x, 0.125, z]} material={mats.carbon}>
                <cylinderGeometry args={[0.012, 0.012, 0.03, 8]} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

export type { Vector3 };
