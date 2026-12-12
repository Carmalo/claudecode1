"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  InstancedMesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { parkedCars, streetlights } from "@/lib/game/layout";
import { playerState } from "@/lib/game/registry";
import type { QualityTier } from "@/lib/game/constants";

const POLE_H = 8;
const ARM_LEN = 2.4;
const NEAR_LIGHTS = 4;

function Streetlights() {
  const pole = useRef<InstancedMesh>(null);
  const arm = useRef<InstancedMesh>(null);
  const head = useRef<InstancedMesh>(null);
  const res = useMemo(
    () => ({
      poleG: new CylinderGeometry(0.07, 0.11, POLE_H, 10),
      armG: new BoxGeometry(0.08, 0.08, ARM_LEN),
      headG: new BoxGeometry(0.5, 0.1, 0.9),
      metal: new MeshStandardMaterial({ color: "#2b2e30", roughness: 0.55, metalness: 0.8 }),
      lamp: new MeshStandardMaterial({ color: "#222", emissive: new Color("#ffc680"), emissiveIntensity: 5, roughness: 0.4 }),
    }),
    [],
  );
  useLayoutEffect(() => {
    const o = new Object3D();
    streetlights.forEach((s, i) => {
      o.rotation.set(0, s.rotY, 0);
      o.position.set(s.x, POLE_H / 2 + 0.15, s.z);
      o.updateMatrix();
      pole.current!.setMatrixAt(i, o.matrix);
      // arm and head extend along local +Z toward the road
      const fx = Math.sin(s.rotY);
      const fz = Math.cos(s.rotY);
      o.position.set(s.x + fx * (ARM_LEN / 2), POLE_H + 0.15, s.z + fz * (ARM_LEN / 2));
      o.updateMatrix();
      arm.current!.setMatrixAt(i, o.matrix);
      o.position.set(s.x + fx * ARM_LEN, POLE_H + 0.1, s.z + fz * ARM_LEN);
      o.updateMatrix();
      head.current!.setMatrixAt(i, o.matrix);
    });
    for (const r of [pole, arm, head]) r.current!.instanceMatrix.needsUpdate = true;
  }, []);
  useEffect(
    () => () => Object.values(res).forEach((o) => o.dispose()),
    [res],
  );
  const n = streetlights.length;
  return (
    <>
      <instancedMesh ref={pole} args={[res.poleG, res.metal, n]} castShadow frustumCulled={false} />
      <instancedMesh ref={arm} args={[res.armG, res.metal, n]} castShadow frustumCulled={false} />
      <instancedMesh ref={head} args={[res.headG, res.lamp, n]} frustumCulled={false} />
    </>
  );
}

function NearbyLights() {
  const refs = useRef<(PointLight | null)[]>([]);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current -= dt;
    if (t.current > 0) return;
    t.current = 0.3;
    const p = playerState.position;
    const best: { i: number; d: number }[] = [];
    streetlights.forEach((s, i) => {
      const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2;
      if (best.length < NEAR_LIGHTS || d < best[best.length - 1].d) {
        best.push({ i, d });
        best.sort((a, b) => a.d - b.d);
        if (best.length > NEAR_LIGHTS) best.pop();
      }
    });
    best.forEach((b, k) => {
      const l = refs.current[k];
      const s = streetlights[b.i];
      if (!l) return;
      l.position.set(s.x + Math.sin(s.rotY) * ARM_LEN, POLE_H - 0.3, s.z + Math.cos(s.rotY) * ARM_LEN);
    });
  });
  return (
    <>
      {Array.from({ length: NEAR_LIGHTS }, (_, k) => (
        <pointLight
          key={k}
          ref={(l) => {
            refs.current[k] = l;
          }}
          color="#ffc88a"
          intensity={180}
          distance={34}
          decay={2}
          position={[0, -100, 0]}
        />
      ))}
    </>
  );
}

function Cars() {
  const body = useRef<InstancedMesh>(null);
  const cabin = useRef<InstancedMesh>(null);
  const wheels = useRef<InstancedMesh>(null);
  const lights = useRef<InstancedMesh>(null);
  const res = useMemo(() => {
    const bodyG = new RoundedBoxGeometry(1.9, 0.7, 4.5, 3, 0.18);
    const cabinG = new RoundedBoxGeometry(1.7, 0.6, 2.3, 3, 0.2);
    const wheelG = new CylinderGeometry(0.34, 0.34, 0.26, 16);
    wheelG.rotateZ(Math.PI / 2);
    const lightG = new BoxGeometry(1.7, 0.1, 0.05);
    return {
      bodyG,
      cabinG,
      wheelG,
      lightG,
      paint: new MeshPhysicalMaterial({ color: "#ffffff", metalness: 0.6, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 }),
      glass: new MeshPhysicalMaterial({ color: "#0a0f14", metalness: 0.9, roughness: 0.05, clearcoat: 1 }),
      tyre: new MeshStandardMaterial({ color: "#111", roughness: 0.9 }),
      tail: new MeshStandardMaterial({ color: "#400", emissive: new Color("#a00"), emissiveIntensity: 1.2 }),
    };
  }, []);
  useLayoutEffect(() => {
    const o = new Object3D();
    const col = new Color();
    const place = (mesh: InstancedMesh, idx: number, car: { x: number; z: number; rotY: number }, lx: number, ly: number, lz: number) => {
      const c = Math.cos(car.rotY);
      const s = Math.sin(car.rotY);
      o.position.set(car.x + lx * c + lz * s, ly, car.z - lx * s + lz * c);
      o.rotation.set(0, car.rotY, 0);
      o.updateMatrix();
      mesh.setMatrixAt(idx, o.matrix);
    };
    parkedCars.forEach((car, i) => {
      place(body.current!, i, car, 0, 0.68, 0);
      place(cabin.current!, i, car, 0, 1.22, -0.2);
      body.current!.setColorAt(i, col.set(car.color));
      for (let w = 0; w < 4; w++) {
        place(wheels.current!, i * 4 + w, car, w % 2 ? 0.88 : -0.88, 0.34, w < 2 ? 1.45 : -1.45);
      }
      place(lights.current!, i * 2, car, 0, 0.85, -2.26);
      place(lights.current!, i * 2 + 1, car, 0, 0.78, 2.26);
    });
    for (const r of [body, cabin, wheels, lights]) r.current!.instanceMatrix.needsUpdate = true;
    if (body.current!.instanceColor) body.current!.instanceColor.needsUpdate = true;
  }, []);
  useEffect(() => () => Object.values(res).forEach((o) => o.dispose()), [res]);
  const n = parkedCars.length;
  return (
    <>
      <instancedMesh ref={body} args={[res.bodyG, res.paint, n]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={cabin} args={[res.cabinG, res.glass, n]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={wheels} args={[res.wheelG, res.tyre, n * 4]} castShadow frustumCulled={false} />
      <instancedMesh ref={lights} args={[res.lightG, res.tail, n * 2]} frustumCulled={false} />
    </>
  );
}

export function Props({ quality }: { quality: QualityTier }) {
  return (
    <group>
      <Streetlights />
      <Cars />
      {quality !== "low" && <NearbyLights />}
    </group>
  );
}
