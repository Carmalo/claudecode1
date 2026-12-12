"use client";

import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  Object3D,
  PointLight,
  Quaternion,
  Vector3,
} from "three";
import { fx, type FxEvent } from "@/lib/game/registry";
import { useGameStore } from "@/lib/game/store";

const DECALS = 30;
const TRACERS = 16;
const PARTS = 160;
const TRACER_LIFE = 0.07;
const DECAL_LIFE = 12;

const _o = new Object3D();
const _q = new Quaternion();
const _z = new Vector3(0, 0, 1);
const _y = new Vector3(0, 1, 0);
const _tmp = new Vector3();

interface Part {
  p: Vector3;
  v: Vector3;
  life: number;
  max: number;
  size: number;
  color: Color;
  gravity: number;
}

export function FxLayer() {
  const decals = useRef<InstancedMesh>(null);
  const parts = useRef<InstancedMesh>(null);
  const tracerMeshes = useRef<Mesh[]>([]);
  const light = useRef<PointLight>(null);
  const flash = useRef<Mesh>(null);

  const [initial] = useState(() => ({
      decalIdx: 0,
      decalAge: new Float32Array(DECALS).fill(Infinity),
      decalPos: Array.from({ length: DECALS }, () => new Vector3()),
      decalNrm: Array.from({ length: DECALS }, () => new Vector3()),
      parts: Array.from(
        { length: PARTS },
        (): Part => ({
          p: new Vector3(),
          v: new Vector3(),
          life: 0,
          max: 1,
          size: 0.03,
          color: new Color(),
          gravity: 9,
        }),
      ),
      partIdx: 0,
      tracerIdx: 0,
      tracerAge: new Float32Array(TRACERS).fill(Infinity),
      lightT: 0,
      lightPeak: 0,
      flashT: 0,
  }));
  const stateRef = useRef(initial);
  const state = initial;

  useEffect(() => {
    const spawn = (
      at: Vector3,
      dir: Vector3,
      count: number,
      speed: number,
      spread: number,
      color: string,
      life: number,
      size: number,
      gravity: number,
    ) => {
      for (let i = 0; i < count; i++) {
        const pt = state.parts[state.partIdx++ % PARTS];
        pt.p.copy(at);
        pt.v
          .set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
          .multiplyScalar(spread)
          .add(dir)
          .multiplyScalar(speed * (0.4 + Math.random() * 0.8));
        pt.max = pt.life = life * (0.6 + Math.random() * 0.6);
        pt.size = size * (0.6 + Math.random() * 0.8);
        pt.color.set(color);
        pt.gravity = gravity;
      }
    };
    const flashLight = (peak: number) => {
      state.lightT = 1;
      state.lightPeak = peak;
    };
    return fx.subscribe((e: FxEvent) => {
      switch (e.type) {
        case "impact": {
          if (e.surface === "world") {
            const i = state.decalIdx++ % DECALS;
            state.decalPos[i].copy(e.point).addScaledVector(e.normal, 0.01);
            state.decalNrm[i].copy(e.normal);
            state.decalAge[i] = 0;
            spawn(e.point, e.normal, 10, 6, 1.4, "#ffc46b", 0.35, 0.025, 9);
            spawn(e.point, e.normal, 4, 2, 1.6, "#7a7670", 0.6, 0.06, 1);
          } else {
            spawn(e.point, e.normal, 12, 7, 1.5, "#ff9a3c", 0.3, 0.03, 9);
          }
          break;
        }
        case "tracer": {
          const i = state.tracerIdx++ % TRACERS;
          const m = tracerMeshes.current[i];
          if (!m) break;
          const len = _tmp.copy(e.to).sub(e.from).length();
          m.position.copy(e.from).lerp(e.to, 0.5);
          _tmp.normalize();
          m.quaternion.setFromUnitVectors(_z, _tmp);
          m.scale.set(1, 1, len);
          (m.material as unknown as { color: Color }).color.set(e.hostile ? "#ff3b2a" : "#ffe2a0");
          m.visible = true;
          state.tracerAge[i] = 0;
          break;
        }
        case "muzzle": {
          if (light.current) light.current.position.copy(e.position);
          if (flash.current) {
            flash.current.position.copy(e.position);
            _q.setFromUnitVectors(_z, e.direction);
            flash.current.quaternion.copy(_q);
            flash.current.rotateZ(Math.random() * Math.PI);
            state.flashT = 1;
          }
          flashLight(60);
          break;
        }
        case "explosion": {
          if (light.current) light.current.position.copy(e.point);
          flashLight(400);
          spawn(e.point, _y, 40, 9, 2.5, "#ff7a1a", 0.9, 0.12, 6);
          spawn(e.point, _y, 24, 6, 2.5, "#2a2a2a", 1.2, 0.08, 9);
          spawn(e.point, _y, 12, 12, 2, "#ffe9b0", 0.4, 0.05, 4);
          break;
        }
      }
    });
  }, [state]);

  // Clear everything on new run.
  const runId = useGameStore((s) => s.runId);
  useEffect(() => {
    state.decalAge.fill(Infinity);
    state.tracerAge.fill(Infinity);
    state.parts.forEach((p) => (p.life = 0));
  }, [runId, state]);

  useFrame((_, rawDt) => {
    const state = stateRef.current;
    const dt = Math.min(rawDt, 0.05);
    const d = decals.current;
    if (d) {
      for (let i = 0; i < DECALS; i++) {
        state.decalAge[i] += dt;
        const age = state.decalAge[i];
        if (age > DECAL_LIFE) {
          _o.position.set(0, -1000, 0);
          _o.scale.setScalar(0);
        } else {
          _o.position.copy(state.decalPos[i]);
          _q.setFromUnitVectors(_z, state.decalNrm[i]);
          _o.quaternion.copy(_q);
          _o.scale.setScalar(age > DECAL_LIFE - 2 ? (DECAL_LIFE - age) / 2 : 1);
        }
        _o.updateMatrix();
        d.setMatrixAt(i, _o.matrix);
      }
      d.instanceMatrix.needsUpdate = true;
    }

    const pm = parts.current;
    if (pm) {
      _o.quaternion.identity();
      for (let i = 0; i < PARTS; i++) {
        const pt = state.parts[i];
        if (pt.life > 0) {
          pt.life -= dt;
          pt.v.y -= pt.gravity * dt;
          pt.v.multiplyScalar(1 - Math.min(1, dt * 1.5));
          pt.p.addScaledVector(pt.v, dt);
          if (pt.p.y < 0.02) {
            pt.p.y = 0.02;
            pt.v.y *= -0.3;
          }
          _o.position.copy(pt.p);
          _o.scale.setScalar(pt.size * Math.max(0, pt.life / pt.max) * 2);
          pm.setColorAt(i, pt.color);
        } else {
          _o.position.set(0, -1000, 0);
          _o.scale.setScalar(0);
        }
        _o.updateMatrix();
        pm.setMatrixAt(i, _o.matrix);
      }
      pm.instanceMatrix.needsUpdate = true;
      if (pm.instanceColor) pm.instanceColor.needsUpdate = true;
    }

    for (let i = 0; i < TRACERS; i++) {
      const m = tracerMeshes.current[i];
      if (!m || !m.visible) continue;
      state.tracerAge[i] += dt;
      const f = 1 - state.tracerAge[i] / TRACER_LIFE;
      if (f <= 0) m.visible = false;
      else m.scale.x = m.scale.y = Math.max(0.01, f);
    }

    if (light.current) {
      state.lightT = Math.max(0, state.lightT - dt * 14);
      light.current.intensity = state.lightT * state.lightPeak;
    }
    if (flash.current) {
      state.flashT = Math.max(0, state.flashT - dt * 30);
      flash.current.visible = state.flashT > 0;
      flash.current.scale.setScalar(0.15 + state.flashT * 0.15);
    }
  });

  return (
    <group>
      <instancedMesh
        ref={decals}
        args={[undefined, undefined, DECALS]}
        frustumCulled={false}
        onUpdate={(m) => m.instanceMatrix.setUsage(DynamicDrawUsage)}
      >
        <circleGeometry args={[0.07, 10]} />
        <meshBasicMaterial color="#0c0c0c" transparent opacity={0.8} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
      </instancedMesh>
      <instancedMesh ref={parts} args={[undefined, undefined, PARTS]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      {Array.from({ length: TRACERS }, (_, i) => (
        <mesh
          key={i}
          visible={false}
          frustumCulled={false}
          ref={(m) => {
            if (m) tracerMeshes.current[i] = m;
          }}
        >
          <boxGeometry args={[0.012, 0.012, 1]} />
          <meshBasicMaterial color="#ffe2a0" toneMapped={false} blending={AdditiveBlending} transparent depthWrite={false} />
        </mesh>
      ))}
      <mesh ref={flash} visible={false} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} blending={AdditiveBlending} transparent depthWrite={false} side={2} />
      </mesh>
      <pointLight ref={light} color="#ffb060" intensity={0} distance={40} decay={2} />
    </group>
  );
}
