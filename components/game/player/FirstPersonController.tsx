"use client";

import { useEffect, useRef } from "react";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { PointerLockControls } from "@react-three/drei";
import { Euler, Vector3 } from "three";
import { PLAYER } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { playerState } from "@/lib/game/registry";
import { collideCircle } from "@/lib/game/layout";
import { playFootstep } from "@/lib/game/audio";
import { recoil, requestReload, tryFire } from "@/lib/game/combat";
import { WeaponModel } from "./WeaponModel";

const _e = new Euler(0, 0, 0, "YXZ");
const _fwd = new Vector3();
const _right = new Vector3();
const _move = new Vector3();
const _origin = new Vector3();
const _dir = new Vector3();
const _muzzle = new Vector3();

export function FirstPersonController() {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const keys = useRef<Record<string, boolean>>({});
  const firing = useRef(false);
  const bob = useRef(0);
  const lastRun = useRef(-1);
  const stepSide = useRef(false);
  const runId = useGameStore((s) => s.runId);

  useEffect(() => {
    scene.add(camera);
    return () => {
      scene.remove(camera);
    };
  }, [camera, scene]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true;
      if (e.code === "KeyR") requestReload();
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    const md = (e: MouseEvent) => {
      if (e.button === 0 && document.pointerLockElement) firing.current = true;
    };
    const mu = (e: MouseEvent) => {
      if (e.button === 0) firing.current = false;
    };
    const blur = () => {
      keys.current = {};
      firing.current = false;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("mousedown", md);
    window.addEventListener("mouseup", mu);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("mousedown", md);
      window.removeEventListener("mouseup", mu);
      window.removeEventListener("blur", blur);
      if (document.pointerLockElement) document.exitPointerLock();
    };
  }, []);

  // Leave pointer lock on game over.
  useEffect(
    () =>
      useGameStore.subscribe((s, p) => {
        if (s.phase === "gameover" && p.phase !== "gameover" && document.pointerLockElement) {
          document.exitPointerLock();
        }
      }),
    [],
  );

  useFrame((_, rawDt) => {
    const st = useGameStore.getState();
    if (lastRun.current !== runId) {
      lastRun.current = runId;
      playerState.position.set(0, 0, 0);
      camera.rotation.set(0, 0, 0);
      recoil.pitch = recoil.yaw = recoil.kick = 0;
    }
    if (st.phase !== "playing") {
      firing.current = false;
      return;
    }
    const dt = Math.min(rawDt, 0.05);
    const k = keys.current;

    _e.setFromQuaternion(camera.quaternion, "YXZ");
    if (recoil.pitch !== 0 || recoil.yaw !== 0) {
      const take = Math.min(1, dt * 30);
      _e.x = Math.max(-1.45, Math.min(1.45, _e.x + recoil.pitch * take));
      _e.y += recoil.yaw * take;
      recoil.pitch *= 1 - take;
      recoil.yaw *= 1 - take;
      if (Math.abs(recoil.pitch) < 1e-5) recoil.pitch = 0;
      if (Math.abs(recoil.yaw) < 1e-5) recoil.yaw = 0;
      camera.quaternion.setFromEuler(_e);
    }
    const yaw = _e.y;
    _fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw));
    _right.set(Math.cos(yaw), 0, -Math.sin(yaw));
    _move.set(0, 0, 0);
    if (k.KeyW || k.ArrowUp) _move.add(_fwd);
    if (k.KeyS || k.ArrowDown) _move.sub(_fwd);
    if (k.KeyD || k.ArrowRight) _move.add(_right);
    if (k.KeyA || k.ArrowLeft) _move.sub(_right);
    const moving = _move.lengthSq() > 0;
    const sprint = (k.ShiftLeft || k.ShiftRight) && moving;
    if (moving) {
      const speed = sprint ? PLAYER.SPRINT : PLAYER.WALK;
      _move.normalize().multiplyScalar(speed * dt);
      playerState.position.add(_move);
      collideCircle(playerState.position, PLAYER.RADIUS);
      const prev = Math.sin(bob.current);
      bob.current += dt * (sprint ? 13 : 9);
      if (prev > 0 !== Math.sin(bob.current) > 0) {
        stepSide.current = !stepSide.current;
        playFootstep();
      }
    } else {
      bob.current += dt * 1.5;
    }
    const amp = moving ? (sprint ? 0.055 : 0.035) : 0.004;
    const by = Math.abs(Math.sin(bob.current)) * amp;
    const bx = Math.cos(bob.current) * amp * 0.5;
    playerState.position.y = 0;
    camera.position.set(playerState.position.x + _right.x * bx, PLAYER.HEIGHT + by, playerState.position.z + _right.z * bx);
    playerState.eye.set(playerState.position.x, PLAYER.HEIGHT, playerState.position.z);
    playerState.yaw = yaw;

    if (firing.current) {
      camera.getWorldDirection(_dir);
      _origin.copy(camera.position);
      _muzzle.copy(_origin).addScaledVector(_dir, 0.9).addScaledVector(_right, 0.18);
      _muzzle.y -= 0.14;
      tryFire(_origin, _dir, _muzzle);
    }
  });

  return (
    <>
      <PointerLockControls
        onLock={() => {
          const s = useGameStore.getState();
          if (s.phase === "paused") s.setPhase("playing");
        }}
        onUnlock={() => {
          firing.current = false;
          const s = useGameStore.getState();
          if (s.phase === "playing") s.setPhase("paused");
        }}
      />
      {createPortal(<WeaponModel />, camera)}
    </>
  );
}
