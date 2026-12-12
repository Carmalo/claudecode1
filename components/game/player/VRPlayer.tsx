"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { XROrigin, useXRControllerLocomotion, useXRInputSourceState } from "@react-three/xr";
import { Quaternion, Vector3 } from "three";
import type { Group } from "three";
import { PLAYER } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { playerState } from "@/lib/game/registry";
import { collideCircle } from "@/lib/game/layout";
import { requestReload, tryFire } from "@/lib/game/combat";
import { WeaponModel } from "./WeaponModel";

const _pos = new Vector3();
const _q = new Quaternion();
const _dir = new Vector3();
const _muzzle = new Vector3();

export function VRPlayer() {
  const origin = useRef<Group>(null);
  const gun = useRef<Group>(null);
  const lastRun = useRef(-1);
  const aHeld = useRef(false);
  const controller = useXRInputSourceState("controller", "right");

  useXRControllerLocomotion(origin, { speed: PLAYER.WALK }, { type: "snap" }, "left");

  useFrame((state) => {
    const o = origin.current;
    if (!o) return;
    const st = useGameStore.getState();
    if (lastRun.current !== st.runId) {
      lastRun.current = st.runId;
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
    }
    if (st.phase !== "playing") return;
    collideCircle(o.position, PLAYER.RADIUS);

    state.camera.getWorldPosition(_pos);
    playerState.position.set(_pos.x, 0, _pos.z);
    playerState.eye.copy(_pos);
    _dir.set(0, 0, -1).applyQuaternion(state.camera.getWorldQuaternion(_q));
    playerState.yaw = Math.atan2(-_dir.x, -_dir.z);

    const obj = controller?.object;
    const g = gun.current;
    if (!obj || !g) {
      if (g) g.visible = false;
      return;
    }
    obj.updateWorldMatrix(true, false);
    obj.getWorldPosition(g.position);
    obj.getWorldQuaternion(g.quaternion);
    g.visible = true;

    const gp = controller.gamepad;
    if (gp["xr-standard-trigger"]?.state === "pressed") {
      _dir.set(0, 0, -1).applyQuaternion(g.quaternion);
      _muzzle.copy(g.position).addScaledVector(_dir, 0.5);
      tryFire(g.position, _dir, _muzzle);
    }
    const a = gp["a-button"]?.state === "pressed";
    if (a && !aHeld.current) requestReload();
    aHeld.current = a;
  });

  return (
    <>
      <XROrigin ref={origin} />
      <group ref={gun} visible={false}>
        <WeaponModel viewmodel={false} />
      </group>
    </>
  );
}
