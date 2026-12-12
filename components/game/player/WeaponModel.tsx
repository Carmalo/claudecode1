"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { recoil } from "@/lib/game/combat";
import { useGameStore } from "@/lib/game/store";

const metal = { color: "#1b1d20", metalness: 0.9, roughness: 0.35 } as const;
const poly = { color: "#2a2c2e", metalness: 0.1, roughness: 0.75 } as const;

export function WeaponModel({ viewmodel = true }: { viewmodel?: boolean }) {
  const root = useRef<Group>(null);
  const mag = useRef<Group>(null);
  const t = useRef(0);

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    dt = Math.min(dt, 0.05);
    t.current += dt;
    recoil.kick = Math.max(0, recoil.kick - dt * 8);
    const reloading = useGameStore.getState().reloading;
    const k = recoil.kick;
    const sway = viewmodel ? 1 : 0;
    g.position.set(
      (viewmodel ? 0.18 : 0) + Math.sin(t.current * 1.3) * 0.002 * sway,
      (viewmodel ? -0.16 : 0) + Math.sin(t.current * 1.9) * 0.0025 * sway - (reloading ? 0.06 : 0),
      (viewmodel ? -0.35 : -0.05) + k * 0.05,
    );
    g.rotation.set(k * 0.12 + (reloading ? -0.5 : 0), 0.02, Math.sin(t.current * 1.1) * 0.004 * sway);
    if (mag.current) mag.current.position.y = reloading ? -0.12 : -0.075;
  });

  return (
    <group ref={root}>
      <mesh castShadow position={[0, 0, 0]}>
        <boxGeometry args={[0.05, 0.075, 0.42]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 0.045, -0.02]}>
        <boxGeometry args={[0.03, 0.02, 0.3]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 0.005, -0.34]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.009, 0.009, 0.26, 12]} />
        <meshStandardMaterial {...metal} metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.005, -0.48]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.05, 12]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, -0.01, -0.22]}>
        <boxGeometry args={[0.06, 0.06, 0.2]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <mesh position={[0, -0.01, 0.3]}>
        <boxGeometry args={[0.045, 0.085, 0.22]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <mesh position={[0, -0.09, 0.08]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.04, 0.1, 0.05]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <group ref={mag} position={[0, -0.075, -0.06]}>
        <mesh rotation={[0.15, 0, 0]}>
          <boxGeometry args={[0.04, 0.14, 0.07]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      </group>
      <mesh position={[0, 0.07, -0.12]}>
        <boxGeometry args={[0.04, 0.04, 0.1]} />
        <meshStandardMaterial {...metal} />
      </mesh>
    </group>
  );
}
