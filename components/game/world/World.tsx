"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, Sky } from "@react-three/drei";
import { Vector3 } from "three";
import type { DirectionalLight } from "three";
import { QUALITY } from "@/lib/game/constants";
import type { QualityTier } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { playerState } from "@/lib/game/registry";
import { Buildings } from "./Buildings";
import { Streets } from "./Streets";
import { Props } from "./Props";

const FOG = "#b8aea2";
const ELEV = (13 * Math.PI) / 180;
const AZ = (140 * Math.PI) / 180;
const SUN_DIR = new Vector3(Math.sin(AZ) * Math.cos(ELEV), Math.sin(ELEV), Math.cos(AZ) * Math.cos(ELEV));
const SHADOW_EXTENT = 70;

export function World({ quality }: { quality: QualityTier }) {
  const q = QUALITY[quality];
  // fog is tuned for eye level; the 2D camera sits ~150 m up and would be washed out by it
  const topDown = useGameStore((s) => s.mode === "2d");
  const light = useRef<DirectionalLight>(null);

  useFrame(() => {
    const l = light.current;
    if (!l) return;
    // snap to shadow texels to avoid shimmering
    const texel = (SHADOW_EXTENT * 2) / q.shadowMapSize;
    const px = Math.round(playerState.position.x / texel) * texel;
    const pz = Math.round(playerState.position.z / texel) * texel;
    l.target.position.set(px, 0, pz);
    l.target.updateMatrixWorld();
    l.position.set(px + SUN_DIR.x * 200, SUN_DIR.y * 200, pz + SUN_DIR.z * 200);
  });

  return (
    <>
      <color attach="background" args={[FOG]} />
      <fogExp2 attach="fog" args={[FOG, topDown ? 0 : 0.0065]} />
      <Sky distance={1000} sunPosition={SUN_DIR.clone().multiplyScalar(400).toArray()} turbidity={9} rayleigh={1.6} mieCoefficient={0.012} mieDirectionalG={0.85} />
      <hemisphereLight args={["#a9bdd6", "#4d4538", 0.55]} />
      <directionalLight
        key={`${q.shadows}-${q.shadowMapSize}`}
        ref={light}
        color="#ffd2a0"
        intensity={3.6}
        castShadow={q.shadows}
        shadow-mapSize={[q.shadowMapSize, q.shadowMapSize]}
        shadow-camera-left={-SHADOW_EXTENT}
        shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT}
        shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1}
        shadow-camera-far={450}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
      />
      <Environment resolution={256} frames={1} environmentIntensity={0.7}>
        <Lightformer form="rect" intensity={2.5} color="#ffd9b0" position={[SUN_DIR.x * 20, SUN_DIR.y * 20 + 2, SUN_DIR.z * 20]} scale={14} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#9db8da" position={[0, 18, 0]} rotation-x={Math.PI / 2} scale={[40, 40, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#cfd6e0" position={[-18, 6, -10]} rotation-y={Math.PI / 2} scale={[20, 8, 1]} />
        <Lightformer form="rect" intensity={0.35} color="#6a5c4c" position={[0, -8, 0]} rotation-x={-Math.PI / 2} scale={[40, 40, 1]} />
      </Environment>
      <Streets />
      <Buildings />
      <Props quality={quality} />
    </>
  );
}
