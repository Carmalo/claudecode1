"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { XROrigin, XRSpace, useXRInputSourceState } from "@react-three/xr";
import { type Group, Vector3 } from "three";
import { PLAYER } from "@/lib/game/constants";
import { collideCircle } from "@/lib/game/layout";
import { playerState } from "@/lib/game/registry";
import { useGameStore } from "@/lib/game/store";
import { decayRecoil, recoil, requestReload, tryFire } from "@/lib/game/combat";
import { WeaponModel } from "./WeaponModel";

const SNAP = Math.PI / 6;
const DEAD = 0.15;
const _head = new Vector3();
const _fwd = new Vector3();
const _origin = new Vector3();
const _dir = new Vector3();

export function VRPlayer() {
  const origin = useRef<Group>(null);
  const gun = useRef<Group>(null);
  const xrCamera = useThree((s) => s.gl.xr.getCamera());
  const left = useXRInputSourceState("controller", "left");
  const right = useXRInputSourceState("controller", "right");
  const snapped = useRef(false);
  const aWas = useRef(false);
  const lastRun = useRef(-1);
  const turn = useRef(0);

  useEffect(() => () => void (turn.current = 0), []);

  useFrame((_, rawDt) => {
    const o = origin.current;
    if (!o) return;
    const dt = Math.min(rawDt, 0.05);
    const st = useGameStore.getState();
    if (st.runId !== lastRun.current) {
      lastRun.current = st.runId;
      playerState.position.set(0, 0, 0);
      turn.current = 0;
      recoil.pitch = recoil.yaw = recoil.kick = 0;
    }
    const playing = st.phase === "playing";

    // head yaw (includes snap-turn rotation of the origin)
    xrCamera.getWorldDirection(_fwd);
    const headYaw = Math.atan2(-_fwd.x, -_fwd.z);

    if (playing) {
      const ls = left?.gamepad["xr-standard-thumbstick"];
      const lx = ls?.xAxis ?? 0;
      const ly = ls?.yAxis ?? 0;
      if (Math.abs(lx) > DEAD || Math.abs(ly) > DEAD) {
        const sin = Math.sin(headYaw);
        const cos = Math.cos(headYaw);
        const f = -ly;
        playerState.position.x += (-sin * f + cos * lx) * PLAYER.WALK * dt;
        playerState.position.z += (-cos * f - sin * lx) * PLAYER.WALK * dt;
        collideCircle(playerState.position, PLAYER.RADIUS);
      }
      const rs = right?.gamepad["xr-standard-thumbstick"];
      const rx = rs?.xAxis ?? 0;
      if (Math.abs(rx) > 0.7) {
        if (!snapped.current) {
          snapped.current = true;
          turn.current -= Math.sign(rx) * SNAP;
        }
      } else if (Math.abs(rx) < 0.3) snapped.current = false;

      const a = right?.gamepad["a-button"]?.state === "pressed";
      if (a && !aWas.current) requestReload();
      aWas.current = a;
    }

    o.position.set(playerState.position.x, 0, playerState.position.z);
    o.rotation.y = turn.current;
    o.updateMatrixWorld(true);

    xrCamera.getWorldPosition(_head);
    playerState.eye.copy(_head);
    playerState.yaw = headYaw;

    const g = gun.current;
    if (g && playing && (right?.gamepad["xr-standard-trigger"]?.button ?? 0) > 0.5) {
      g.getWorldPosition(_origin);
      _dir.set(0, 0, -1).transformDirection(g.matrixWorld);
      _origin.addScaledVector(_dir, 0.5);
      tryFire(_origin, _dir, performance.now() / 1000);
    }
    decayRecoil(dt);
  });

  const space = right ? (right.inputSource.gripSpace ?? right.inputSource.targetRaySpace) : undefined;

  return (
    <XROrigin ref={origin}>
      {space && (
        <XRSpace space={space}>
          {/* grip space is tilted relative to the pointing direction; compensate so the barrel points forward */}
          <group ref={gun} rotation={[0.45, 0, 0]}>
            <WeaponModel vr />
          </group>
        </XRSpace>
      )}
    </XROrigin>
  );
}
