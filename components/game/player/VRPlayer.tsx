"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { XROrigin, useXRControllerLocomotion, useXRInputSourceState } from "@react-three/xr";
import { Text } from "@react-three/drei";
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
const _before = new Vector3();
const _panelPos = new Vector3();

export function VRPlayer() {
  const origin = useRef<Group>(null);
  const gun = useRef<Group>(null);
  const panel = useRef<Group>(null);
  const [hud, setHud] = useState({ health: 100, ammo: 0, reserve: 0, over: false, score: 0 });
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

    // head-locked status panel (health / ammo, or game over)
    const pn = panel.current;
    if (pn) {
      state.camera.getWorldPosition(_pos);
      state.camera.getWorldQuaternion(_q);
      _dir.set(0.0, -0.22, -0.9).applyQuaternion(_q);
      pn.position.copy(_pos).add(_dir);
      pn.quaternion.copy(_q);
      const over = st.phase === "gameover";
      if (hud.health !== Math.ceil(st.health) || hud.ammo !== st.ammo || hud.reserve !== st.reserve || hud.over !== over || hud.score !== st.score) {
        setHud({ health: Math.ceil(st.health), ammo: st.ammo, reserve: st.reserve, over, score: st.score });
      }
    }

    const ctl = controller?.gamepad;
    const a = ctl?.["a-button"]?.state === "pressed";
    if (a && !aHeld.current) {
      if (st.phase === "gameover") st.startGame("vr");
      else requestReload();
    }
    aHeld.current = a;

    if (st.phase !== "playing") {
      if (gun.current) gun.current.visible = false;
      return;
    }
    // collide the head (XZ) and shift the origin by the correction
    state.camera.getWorldPosition(_pos);
    _before.set(_pos.x, 0, _pos.z);
    _panelPos.copy(_before);
    collideCircle(_panelPos, PLAYER.RADIUS);
    o.position.x += _panelPos.x - _before.x;
    o.position.z += _panelPos.z - _before.z;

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
  });

  return (
    <>
      <XROrigin ref={origin} />
      <group ref={panel}>
        {hud.over ? (
          <Text fontSize={0.06} color="#ff4444" anchorX="center" anchorY="middle" textAlign="center">
            {`GAME OVER\nSCORE ${hud.score}\nPress A to restart`}
          </Text>
        ) : (
          <Text fontSize={0.025} color="#ffffff" anchorX="center" anchorY="middle">
            {`HP ${hud.health}   AMMO ${hud.ammo} / ${hud.reserve}`}
          </Text>
        )}
      </group>
      <group ref={gun} visible={false}>
        <WeaponModel viewmodel={false} />
      </group>
    </>
  );
}
