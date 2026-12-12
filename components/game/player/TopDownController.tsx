"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { type Group, type Mesh, type OrthographicCamera as OrthoCam, Plane, Vector3 } from "three";
import { ENEMY, PLAYER } from "@/lib/game/constants";
import { collideCircle } from "@/lib/game/layout";
import { enemies, playerState } from "@/lib/game/registry";
import { useGameStore } from "@/lib/game/store";
import { decayRecoil, recoil, requestReload, tryFire } from "@/lib/game/combat";
import { playFootstep } from "@/lib/game/audio";
import { touch } from "@/lib/game/touch";

const VISIBLE_M = 60;
const CAM_Y = 150;
const AIM_ASSIST = 2.5;
const _plane = new Plane(new Vector3(0, 1, 0), -PLAYER.HEIGHT);
const _aim = new Vector3();
const _origin = new Vector3();
const _dir = new Vector3();

export function TopDownController() {
  const cam = useRef<OrthoCam>(null);
  const avatar = useRef<Group>(null);
  const reticle = useRef<Mesh>(null);
  const dom = useThree((s) => s.gl.domElement);
  const keys = useRef(new Set<string>());
  const firing = useRef(false);
  const lastRun = useRef(-1);
  const stepT = useRef(0);
  const camPos = useRef(new Vector3());

  useEffect(() => {
    const k = keys.current;
    const playing = () => useGameStore.getState().phase === "playing";
    const onKeyDown = (e: KeyboardEvent) => {
      if (!playing()) return;
      k.add(e.code);
      if (e.code === "KeyR" && !e.repeat) requestReload();
    };
    const onKeyUp = (e: KeyboardEvent) => void k.delete(e.code);
    const onDown = (e: MouseEvent) => {
      if (e.button === 0 && playing()) firing.current = true;
    };
    const onUp = (e: MouseEvent) => {
      if (e.button === 0) firing.current = false;
    };
    const onBlur = () => {
      firing.current = false;
      k.clear();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    dom.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      dom.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dom]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const c = cam.current;
    if (!c) return;
    const st = useGameStore.getState();
    const pos = playerState.position;
    if (st.runId !== lastRun.current) {
      lastRun.current = st.runId;
      pos.set(0, 0, 0);
      playerState.yaw = 0;
      camPos.current.set(0, 0, 0);
      recoil.pitch = recoil.yaw = recoil.kick = 0;
    }
    const playing = st.phase === "playing";
    const k = keys.current;

    if (playing) {
      const x =
        (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + touch.move.x;
      const z =
        (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) - (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - touch.move.y;
      if (Math.abs(x) > 0.05 || Math.abs(z) > 0.05) {
        const len = Math.max(1, Math.hypot(x, z));
        const sprint = k.has("ShiftLeft") || k.has("ShiftRight") || Math.hypot(touch.move.x, touch.move.y) > 0.95;
        const v = (sprint ? PLAYER.SPRINT : PLAYER.WALK) * Math.min(1, Math.hypot(x, z));
        pos.x += (x / len) * v * dt;
        pos.z += (z / len) * v * dt;
        collideCircle(pos, PLAYER.RADIUS);
        stepT.current += dt * v;
        if (stepT.current > 2.2) {
          stepT.current = 0;
          playFootstep();
        }
      }
    }
    playerState.eye.set(pos.x, PLAYER.HEIGHT, pos.z);

    // camera: smooth follow, straight down, screen-up = -Z
    const cp = camPos.current;
    cp.x += (pos.x - cp.x) * Math.min(1, dt * 8);
    cp.z += (pos.z - cp.z) * Math.min(1, dt * 8);
    c.position.set(cp.x, CAM_Y, cp.z);
    c.up.set(0, 0, -1);
    c.lookAt(cp.x, 0, cp.z);
    const zoom = state.size.height / VISIBLE_M;
    if (c.zoom !== zoom) {
      c.zoom = zoom;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld();

    // aim: mouse ray vs plane at eye height
    let hasAim: boolean;
    if (touch.enabled) {
      // twin-stick: aim point ahead of the player along the right stick (screen up = -Z)
      if (touch.aim.active) {
        const l = Math.hypot(touch.aim.x, touch.aim.y) || 1;
        _aim.set(pos.x + (touch.aim.x / l) * 14, PLAYER.HEIGHT, pos.z - (touch.aim.y / l) * 14);
      } else {
        _aim.set(pos.x - Math.sin(playerState.yaw) * 14, PLAYER.HEIGHT, pos.z - Math.cos(playerState.yaw) * 14);
      }
      hasAim = true;
    } else {
      state.raycaster.setFromCamera(state.pointer, c);
      hasAim = state.raycaster.ray.intersectPlane(_plane, _aim) !== null;
    }
    if (hasAim) {
      // light aim assist toward a drone near the cursor
      const assist = touch.enabled ? 6 : AIM_ASSIST;
      let best = assist * assist;
      let tx = 0, ty = 0, tz = 0, found = false;
      for (const e of enemies.values()) {
        if (!e.alive) continue;
        const dx = e.position.x - _aim.x;
        const dz = e.position.z - _aim.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < best) {
          best = d2;
          tx = e.position.x; ty = e.position.y; tz = e.position.z;
          found = true;
        }
      }
      const ax = found ? tx : _aim.x;
      const az = found ? tz : _aim.z;
      const dx = ax - pos.x;
      const dz = az - pos.z;
      if (dx * dx + dz * dz > 0.04) playerState.yaw = Math.atan2(-dx, -dz);
      if (reticle.current) reticle.current.position.set(_aim.x, 0.08, _aim.z);

      if (playing && (firing.current || touch.fire)) {
        _origin.set(pos.x, found ? ty : ENEMY.HOVER, pos.z);
        _dir.set(ax - pos.x, found ? ty - _origin.y : 0, az - pos.z);
        if (_dir.lengthSq() < 1e-4) _dir.set(-Math.sin(playerState.yaw), 0, -Math.cos(playerState.yaw));
        // start slightly out from the body
        _origin.addScaledVector(_dir.normalize(), 0.6);
        _origin.y = found ? _origin.y : ENEMY.HOVER;
        tryFire(_origin, _dir, performance.now() / 1000);
      }
    }

    const a = avatar.current;
    if (a) {
      a.position.set(pos.x, 0, pos.z);
      a.rotation.y = playerState.yaw;
      a.position.addScaledVector(_dir.set(Math.sin(playerState.yaw), 0, Math.cos(playerState.yaw)), recoil.kick * 0.12);
    }
    decayRecoil(dt);
  });

  return (
    <>
      <OrthographicCamera ref={cam} makeDefault near={1} far={400} position={[0, CAM_Y, 0]} />
      <group ref={avatar}>
        <mesh position={[0, 0.9, 0]} castShadow>
          <capsuleGeometry args={[PLAYER.RADIUS, 0.9, 6, 12]} />
          <meshStandardMaterial color="#4b5a3c" roughness={0.8} />
        </mesh>
        <mesh position={[0, 1.65, 0]} castShadow>
          <sphereGeometry args={[0.2, 12, 12]} />
          <meshStandardMaterial color="#c8a98a" roughness={0.7} />
        </mesh>
        {/* rifle, pointing along local -Z */}
        <mesh position={[0.22, 1.2, -0.55]} castShadow>
          <boxGeometry args={[0.08, 0.1, 1]} />
          <meshStandardMaterial color="#1c1e20" metalness={0.8} roughness={0.4} />
        </mesh>
      </group>
      <mesh ref={reticle} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.6, 32]} />
        <meshBasicMaterial color="#ff5533" transparent opacity={0.9} depthTest={false} toneMapped={false} />
      </mesh>
    </>
  );
}
