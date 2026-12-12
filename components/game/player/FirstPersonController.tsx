"use client";

import { useEffect, useRef } from "react";
import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { Euler, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { PLAYER } from "@/lib/game/constants";
import { collideCircle } from "@/lib/game/layout";
import { playerState } from "@/lib/game/registry";
import { useGameStore } from "@/lib/game/store";
import { decayRecoil, recoil, requestReload, tryFire } from "@/lib/game/combat";
import { playFootstep } from "@/lib/game/audio";
import { WeaponModel } from "./WeaponModel";
import { touch } from "@/lib/game/touch";

const SENS = 0.0022;
const TOUCH_SENS = 0.005;
const PITCH_MAX = Math.PI / 2 - 0.05;
const _dir = new Vector3();
const _euler = new Euler(0, 0, 0, "YXZ");

export function FirstPersonController() {
  const camera = useThree((s) => s.camera);
  const scene = useThree((s) => s.scene);
  const dom = useThree((s) => s.gl.domElement);
  const keys = useRef(new Set<string>());
  const firing = useRef(false);
  const hadLock = useRef(false);
  const yaw = useRef(0);
  const pitch = useRef(0);
  const bob = useRef(0);
  const lastStep = useRef(0);
  const speed = useRef(0);
  const lastRun = useRef(-1);

  // camera setup; the camera must be in the scene for the viewmodel child to render
  useEffect(() => {
    scene.add(camera);
    return () => {
      scene.remove(camera);
    };
  }, [camera, scene]);

  useEffect(() => {
    const k = keys.current;
    const playing = () => useGameStore.getState().phase === "playing";
    const onKeyDown = (e: KeyboardEvent) => {
      if (!playing()) return;
      k.add(e.code);
      if (e.code === "KeyR" && !e.repeat) requestReload();
    };
    const onKeyUp = (e: KeyboardEvent) => void k.delete(e.code);
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== dom || !playing()) return;
      // Chromium can report a bogus huge delta right after the pointer gets locked
      if (Math.abs(e.movementX) > 250 || Math.abs(e.movementY) > 250) return;
      yaw.current -= e.movementX * SENS;
      pitch.current = MathUtils.clamp(pitch.current - e.movementY * SENS, -PITCH_MAX, PITCH_MAX);
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || !playing()) return;
      if (document.pointerLockElement !== dom) {
        void dom.requestPointerLock?.()?.catch(() => {});
        return;
      }
      firing.current = true;
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) firing.current = false;
    };
    const onLockChange = () => {
      if (document.pointerLockElement === dom) {
        hadLock.current = true;
      } else {
        firing.current = false;
        k.clear();
        if (hadLock.current && playing()) useGameStore.getState().setPhase("paused");
        hadLock.current = false;
      }
    };
    const onBlur = () => {
      firing.current = false;
      k.clear();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("mousemove", onMouseMove);
    dom.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    document.addEventListener("pointerlockchange", onLockChange);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("mousemove", onMouseMove);
      dom.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      document.removeEventListener("pointerlockchange", onLockChange);
      if (document.pointerLockElement === dom) document.exitPointerLock();
    };
  }, [dom]);

  useFrame((state, rawDt) => {
    const cam = state.camera as PerspectiveCamera;
    if (cam.isPerspectiveCamera && (cam.fov !== 75 || cam.near !== 0.05)) {
      cam.fov = 75;
      cam.near = 0.05;
      cam.updateProjectionMatrix();
    }
    const dt = Math.min(rawDt, 0.05);
    const st = useGameStore.getState();
    if (st.runId !== lastRun.current) {
      lastRun.current = st.runId;
      playerState.position.set(0, 0, 0);
      yaw.current = 0;
      pitch.current = 0;
      recoil.pitch = recoil.yaw = recoil.kick = 0;
    }
    const playing = st.phase === "playing";
    const k = keys.current;
    let moving = false;
    if (playing) {
      if (touch.look.x !== 0 || touch.look.y !== 0) {
        yaw.current -= touch.look.x * TOUCH_SENS;
        pitch.current = MathUtils.clamp(pitch.current - touch.look.y * TOUCH_SENS, -PITCH_MAX, PITCH_MAX);
        touch.look.x = touch.look.y = 0;
      }
      const f =
        (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0) + touch.move.y;
      const r =
        (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0) + touch.move.x;
      const stick = Math.hypot(touch.move.x, touch.move.y);
      if (Math.abs(f) > 0.05 || Math.abs(r) > 0.05) {
        // keys normalise to full speed; the stick is analog, and a full push sprints
        const len = Math.max(1, Math.hypot(f, r));
        const sprint = k.has("ShiftLeft") || k.has("ShiftRight") || stick > 0.95;
        const v = (sprint ? PLAYER.SPRINT : PLAYER.WALK) * Math.min(1, Math.hypot(f, r));
        const sin = Math.sin(yaw.current);
        const cos = Math.cos(yaw.current);
        // forward = (-sin, -cos), right = (cos, -sin)
        playerState.position.x += ((-sin * f + cos * r) / len) * v * dt;
        playerState.position.z += ((-cos * f - sin * r) / len) * v * dt;
        collideCircle(playerState.position, PLAYER.RADIUS);
        speed.current = v;
        moving = true;
      }
    }
    if (moving) {
      bob.current += dt * speed.current * 1.9;
      const step = Math.floor(bob.current / Math.PI);
      if (step !== lastStep.current) {
        lastStep.current = step;
        playFootstep();
      }
    } else {
      // settle bob toward the nearest rest phase
      bob.current += (Math.round(bob.current / Math.PI) * Math.PI - bob.current) * Math.min(1, dt * 8);
    }
    const bobAmt = moving ? (speed.current > PLAYER.WALK ? 0.05 : 0.03) : 0;
    const bobY = Math.abs(Math.sin(bob.current)) * bobAmt;
    const bobX = Math.sin(bob.current) * bobAmt * 0.5;

    playerState.yaw = yaw.current;
    playerState.eye.set(playerState.position.x, PLAYER.HEIGHT + bobY, playerState.position.z);

    camera.position.copy(playerState.eye);
    _euler.set(pitch.current + recoil.pitch, yaw.current + recoil.yaw, bobX * 0.2);
    camera.quaternion.setFromEuler(_euler);

    if (playing && (firing.current || touch.fire)) {
      camera.getWorldDirection(_dir);
      tryFire(camera.position, _dir, performance.now() / 1000);
    }
    decayRecoil(dt);
  });

  return createPortal(<WeaponModel />, camera);
}
