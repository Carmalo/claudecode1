"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { recoil } from "@/lib/game/combat";
import { useGameStore } from "@/lib/game/store";

const metal = { color: "#2b2e32", metalness: 0.95, roughness: 0.38 } as const; // brushed steel
const darkMetal = { color: "#17181a", metalness: 0.9, roughness: 0.5 } as const; // parkerized
const poly = { color: "#1c1d1f", metalness: 0.05, roughness: 0.82 } as const; // matte polymer
const glass = { color: "#14304a", metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.75 } as const;
const R = Math.PI / 2;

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
    <group ref={root} scale={viewmodel ? 0.78 : 1}>
      {/* receiver: upper + lower, with a rounded top */}
      <mesh castShadow position={[0, 0.012, 0]}>
        <boxGeometry args={[0.046, 0.05, 0.3]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      <mesh castShadow position={[0, 0.036, 0]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.023, 0.023, 0.3, 14]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      <mesh position={[0, -0.025, 0.02]}>
        <boxGeometry args={[0.044, 0.03, 0.2]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      {/* top picatinny rail */}
      <mesh position={[0, 0.062, -0.02]}>
        <boxGeometry args={[0.02, 0.008, 0.46]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* handguard: round tube with rail slots */}
      <mesh castShadow position={[0, 0.012, -0.3]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.26, 16]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <mesh position={[0, 0.012, -0.3]}>
        <boxGeometry args={[0.062, 0.01, 0.2]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      <mesh position={[0, 0.012, -0.3]}>
        <boxGeometry args={[0.01, 0.062, 0.2]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      {/* barrel, gas block, muzzle brake */}
      <mesh position={[0, 0.012, -0.5]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.0075, 0.0075, 0.16, 12]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh position={[0, 0.012, -0.585]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.05, 14]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      <mesh position={[0, 0.012, -0.572]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.006, 14]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      {/* front sight post */}
      <mesh position={[0, 0.045, -0.43]}>
        <boxGeometry args={[0.006, 0.03, 0.008]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      {/* optic: tube, rear/front bezels, lens, mount */}
      <group position={[0, 0.093, 0.0]}>
        <mesh rotation={[R, 0, 0]} castShadow>
          <cylinderGeometry args={[0.019, 0.019, 0.15, 16]} />
          <meshStandardMaterial {...darkMetal} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, -0.085]} rotation={[R, 0, 0]}>
          <cylinderGeometry args={[0.026, 0.021, 0.04, 16]} />
          <meshStandardMaterial {...darkMetal} />
        </mesh>
        <mesh position={[0, 0, -0.106]} rotation={[R, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.003, 16]} />
          <meshStandardMaterial {...glass} />
        </mesh>
        <mesh position={[0, 0, 0.08]} rotation={[R, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.019, 0.025, 16]} />
          <meshStandardMaterial {...darkMetal} />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <boxGeometry args={[0.022, 0.026, 0.07]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      </group>
      {/* stock: buffer tube + tapered butt + pad */}
      <mesh position={[0, 0.0, 0.26]} rotation={[R, 0, 0]}>
        <cylinderGeometry args={[0.017, 0.017, 0.2, 14]} />
        <meshStandardMaterial {...metal} />
      </mesh>
      <mesh castShadow position={[0, -0.012, 0.36]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.04, 0.08, 0.16]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <mesh position={[0, -0.014, 0.443]} rotation={[-0.08, 0, 0]}>
        <boxGeometry args={[0.042, 0.088, 0.012]} />
        <meshStandardMaterial color="#0c0c0d" metalness={0} roughness={0.95} />
      </mesh>
      {/* pistol grip + trigger guard */}
      <mesh castShadow position={[0, -0.085, 0.1]} rotation={[0.35, 0, 0]}>
        <cylinderGeometry args={[0.016, 0.02, 0.1, 12]} />
        <meshStandardMaterial {...poly} />
      </mesh>
      <mesh position={[0, -0.05, 0.0]} rotation={[0, 0, R]}>
        <torusGeometry args={[0.02, 0.003, 6, 14, Math.PI]} />
        <meshStandardMaterial {...darkMetal} />
      </mesh>
      {/* curved magazine */}
      <group ref={mag} position={[0, -0.075, -0.06]}>
        <mesh rotation={[0.1, 0, 0]} castShadow>
          <boxGeometry args={[0.032, 0.09, 0.052]} />
          <meshStandardMaterial {...metal} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.075, 0.01]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[0.032, 0.07, 0.052]} />
          <meshStandardMaterial {...metal} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.112, 0.022]} rotation={[0.35, 0, 0]}>
          <boxGeometry args={[0.036, 0.008, 0.058]} />
          <meshStandardMaterial {...poly} />
        </mesh>
      </group>
    </group>
  );
}
