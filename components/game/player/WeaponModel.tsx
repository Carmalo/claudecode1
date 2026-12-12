"use client";

import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, DoubleSide, type Group, MeshBasicMaterial, MeshStandardMaterial } from "three";
import { fx } from "@/lib/game/registry";
import { recoil } from "@/lib/game/combat";
import { useGameStore } from "@/lib/game/store";

const MUZZLE_Z = -0.78;

const mats = {
  metal: new MeshStandardMaterial({ color: "#2a2d31", metalness: 0.9, roughness: 0.35 }),
  polymer: new MeshStandardMaterial({ color: "#16181a", metalness: 0.1, roughness: 0.7 }),
  accent: new MeshStandardMaterial({ color: "#4a4f45", metalness: 0.3, roughness: 0.6 }),
  flash: new MeshBasicMaterial({
    color: "#ffb35a",
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  }),
};

export function WeaponModel({ vr = false }: { vr?: boolean }) {
  const root = useRef<Group>(null);
  const flash = useRef<Group>(null);
  const flashT = useRef(0);
  const reload = useRef(0);

  useEffect(() => {
    const off = fx.subscribe((e) => {
      if (e.type === "muzzle") flashT.current = 0.05;
    });
    return off;
  }, []);

  useFrame((state, dt) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    const reloading = useGameStore.getState().reloading;
    reload.current += ((reloading ? 1 : 0) - reload.current) * Math.min(1, dt * 7);
    const rl = reload.current;
    const k = recoil.kick;
    const bx = vr ? 0 : 0.2;
    const by = vr ? 0 : -0.2;
    const bz = vr ? 0 : -0.42;
    const sway = vr ? 0 : 1;
    g.position.set(
      bx + Math.sin(t * 1.3) * 0.002 * sway,
      by + Math.sin(t * 2.1) * 0.002 * sway - rl * 0.16,
      bz + k * 0.07,
    );
    g.rotation.set(k * 0.09 + rl * 0.7, rl * 0.25, -rl * 0.3);

    const f = flash.current;
    if (f) {
      flashT.current = Math.max(0, flashT.current - dt);
      const on = flashT.current > 0;
      f.visible = on;
      if (on) {
        const s = 0.7 + Math.random() * 0.6;
        f.scale.setScalar(s);
        f.rotation.z = Math.random() * Math.PI;
        mats.flash.opacity = flashT.current / 0.05;
      }
    }
  });

  const box = (x: number, y: number, z: number, w: number, h: number, d: number, m: MeshStandardMaterial, rx = 0) => (
    <mesh position={[x, y, z]} rotation={[rx, 0, 0]} material={m} castShadow={false}>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
  const cyl = (x: number, y: number, z: number, r: number, len: number, m: MeshStandardMaterial) => (
    <mesh position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} material={m}>
      <cylinderGeometry args={[r, r, len, 12]} />
    </mesh>
  );

  return (
    <group ref={root}>
      {/* receiver */}
      {box(0, 0, -0.1, 0.05, 0.075, 0.42, mats.metal)}
      {/* handguard */}
      {box(0, -0.005, -0.5, 0.06, 0.06, 0.3, mats.accent)}
      {/* barrel + muzzle device */}
      {cyl(0, 0.005, -0.7, 0.011, 0.2, mats.metal)}
      {cyl(0, 0.005, -0.78, 0.017, 0.06, mats.metal)}
      {/* magazine */}
      {box(0, -0.12, -0.14, 0.04, 0.17, 0.07, mats.polymer, 0.18)}
      {/* pistol grip */}
      {box(0, -0.09, 0.06, 0.035, 0.11, 0.045, mats.polymer, -0.3)}
      {/* stock */}
      {box(0, -0.02, 0.34, 0.045, 0.085, 0.24, mats.polymer)}
      {/* rear and front sights */}
      {box(0, 0.05, 0.02, 0.012, 0.025, 0.02, mats.metal)}
      {box(0, 0.05, -0.6, 0.008, 0.03, 0.012, mats.metal)}
      {/* muzzle flash */}
      <group ref={flash} position={[0, 0.005, MUZZLE_Z - 0.03]} visible={false}>
        <mesh material={mats.flash}>
          <planeGeometry args={[0.28, 0.28]} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]} position={[0, 0, 0.08]} material={mats.flash}>
          <planeGeometry args={[0.3, 0.14]} />
        </mesh>
      </group>
    </group>
  );
}

