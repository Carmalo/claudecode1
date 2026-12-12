"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { Plane, Raycaster, Vector2, Vector3 } from "three";
import type { Group } from "three";
import { ENEMY, PLAYER } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { playerState } from "@/lib/game/registry";
import { collideCircle } from "@/lib/game/layout";
import { playFootstep } from "@/lib/game/audio";
import { recoil, requestReload, tryFire } from "@/lib/game/combat";
import { WeaponModel } from "./WeaponModel";

const AIM_Y = 1.2;
const plane = new Plane(new Vector3(0, 1, 0), -AIM_Y);
const _ray = new Raycaster();
const _ndc = new Vector2();
const _hit = new Vector3();
const _move = new Vector3();
const _origin = new Vector3();
const _dir = new Vector3();
const _muzzle = new Vector3();

export function TopDownController() {
  const gl = useThree((s) => s.gl);

  const player = useRef<Group>(null);
  const keys = useRef<Record<string, boolean>>({});
  const firing = useRef(false);
  const pointer = useRef({ x: 0, y: 0 });
  const aim = useRef(0);
  const lastRun = useRef(-1);
  const step = useRef(0);
  const runId = useGameStore((s) => s.runId);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === "KeyR") requestReload();
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    const el = gl.domElement;
    const pm = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.current.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    };
    const pd = (e: PointerEvent) => {
      pm(e);
      if (e.button === 0) firing.current = true;
    };
    const pu = (e: PointerEvent) => {
      if (e.button === 0) firing.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    el.addEventListener("pointermove", pm);
    el.addEventListener("pointerdown", pd);
    window.addEventListener("pointerup", pu);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      el.removeEventListener("pointermove", pm);
      el.removeEventListener("pointerdown", pd);
      window.removeEventListener("pointerup", pu);
    };
  }, [gl]);

  useFrame((state, rawDt) => {
    const st = useGameStore.getState();
    const cam = state.camera;
    if (lastRun.current !== runId) {
      lastRun.current = runId;
      playerState.position.set(0, 0, 0);
    }
    if (st.phase !== "playing") {
      firing.current = false;
      return;
    }
    const dt = Math.min(rawDt, 0.05);
    const k = keys.current;
    _move.set(0, 0, 0);
    if (k.KeyW || k.ArrowUp) _move.z -= 1;
    if (k.KeyS || k.ArrowDown) _move.z += 1;
    if (k.KeyA || k.ArrowLeft) _move.x -= 1;
    if (k.KeyD || k.ArrowRight) _move.x += 1;
    if (_move.lengthSq() > 0) {
      const sprint = k.ShiftLeft || k.ShiftRight;
      _move.normalize().multiplyScalar((sprint ? PLAYER.SPRINT : PLAYER.WALK) * dt);
      playerState.position.add(_move);
      collideCircle(playerState.position, PLAYER.RADIUS);
      step.current += dt * (sprint ? 2.8 : 2);
      if (step.current >= 1) {
        step.current = 0;
        playFootstep();
      }
    }
    const p = playerState.position;
    playerState.eye.set(p.x, AIM_Y, p.z);

    // camera follows from high above with ~85 degree pitch (keeps streets visible between tall roofs)
    cam.position.set(p.x, 150, p.z + 13);
    cam.lookAt(p.x, 0, p.z);

    _ndc.set(pointer.current.x, pointer.current.y);
    _ray.setFromCamera(_ndc, cam);
    if (_ray.ray.intersectPlane(plane, _hit)) {
      aim.current = Math.atan2(_hit.x - p.x, _hit.z - p.z);
    }
    playerState.yaw = aim.current;
    if (player.current) {
      player.current.position.set(p.x, 0, p.z);
      player.current.rotation.y = aim.current + Math.PI;
    }

    if (firing.current) {
      _dir.set(Math.sin(aim.current), 0, Math.cos(aim.current));
      // hit-test ray runs at drone hover height; the tracer still starts at the chest-high muzzle
      _origin.set(p.x, ENEMY.HOVER, p.z);
      _muzzle.set(p.x, AIM_Y, p.z).addScaledVector(_dir, 1.1);
      tryFire(_origin, _dir, _muzzle);
    }
    recoil.pitch = recoil.yaw = 0;
  });

  return (
    <>
      <OrthographicCamera makeDefault zoom={11} near={-200} far={500} position={[0, 150, 13]} />
      <group ref={player}>
        <mesh castShadow position={[0, 0.9, 0]}>
          <capsuleGeometry args={[PLAYER.RADIUS, 0.9, 6, 12]} />
          <meshStandardMaterial color="#6f8f66" emissive="#2d5a2a" emissiveIntensity={0.6} roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0, 1.6, 0]}>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshStandardMaterial color="#222" roughness={0.6} />
        </mesh>
        {/* always-on-top marker: ring around the player and an aim arrow along the facing direction (-z local) */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} renderOrder={999}>
          <ringGeometry args={[1.3, 1.7, 32]} />
          <meshBasicMaterial color="#5dff7a" transparent opacity={0.9} depthTest={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, -3]} renderOrder={999}>
          <coneGeometry args={[0.9, 2, 3]} />
          <meshBasicMaterial color="#ffe14a" transparent opacity={0.95} depthTest={false} />
        </mesh>
        <group position={[0.25, 1.1, 0]}>
          <WeaponModel viewmodel={false} />
        </group>
      </group>
    </>
  );
}
