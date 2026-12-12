"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { BackSide, Color, DirectionalLight, Mesh, ShaderMaterial, Vector3 } from "three";
import { QUALITY } from "@/lib/game/constants";
import { playerState } from "@/lib/game/registry";
import { useGameStore } from "@/lib/game/store";
import { Buildings } from "./Buildings";
import { Props } from "./Props";
import { Streets } from "./Streets";

const FOG = "#7d7480";
const _skyPos = new Vector3();
const SUN_OFFSET: [number, number, number] = [-70, 60, -45];

function SkyDome() {
  const mesh = useRef<Mesh>(null);
  const mat = useMemo(
    () =>
      new ShaderMaterial({
        side: BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new Color("#1d2a45") },
          mid: { value: new Color("#6b6f8e") },
          low: { value: new Color(FOG) },
          glow: { value: new Color("#e8885a") },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 glow;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(low, mid, smoothstep(0.0, 0.18, h));
            c = mix(c, top, smoothstep(0.15, 0.7, h));
            float sun = max(dot(normalize(vDir.xz + 1e-5), normalize(vec2(-70.0, -45.0))), 0.0);
            c += glow * pow(sun, 6.0) * exp(-h * 9.0) * 0.6;
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useFrame(({ camera, gl }) => {
    // in VR the default camera is idle; follow the headset instead
    if (gl.xr.isPresenting) gl.xr.getCamera().getWorldPosition(_skyPos);
    else _skyPos.copy(camera.position);
    mesh.current?.position.copy(_skyPos);
  });
  return (
    <mesh ref={mesh} material={mat} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[400, 24, 16]} />
    </mesh>
  );
}

export function World() {
  const quality = useGameStore((s) => s.quality);
  const q = QUALITY[quality];
  const sun = useRef<DirectionalLight>(null);

  useFrame(() => {
    const l = sun.current;
    if (!l) return;
    // snap to 1 m so the shadow map does not shimmer while walking
    const x = Math.round(playerState.position.x);
    const z = Math.round(playerState.position.z);
    l.target.position.set(x, 0, z);
    l.target.updateMatrixWorld();
    l.position.set(x + SUN_OFFSET[0], SUN_OFFSET[1], z + SUN_OFFSET[2]);
  });

  return (
    <>
      <color attach="background" args={[FOG]} />
      <fogExp2 attach="fog" args={[FOG, 0.0048]} />
      <SkyDome />
      <hemisphereLight args={["#8fa0c8", "#3b3128", 0.55]} />
      <ambientLight intensity={0.12} color="#9aa4c0" />
      <directionalLight
        key={q.shadowMapSize}
        ref={sun}
        color="#ffb887"
        intensity={2.4}
        castShadow={q.shadows}
        shadow-mapSize={[q.shadowMapSize, q.shadowMapSize]}
        shadow-camera-left={-55}
        shadow-camera-right={55}
        shadow-camera-top={55}
        shadow-camera-bottom={-55}
        shadow-camera-near={1}
        shadow-camera-far={220}
        shadow-bias={-0.0004}
        shadow-normalBias={0.06}
        shadow-radius={3}
      />
      <Environment resolution={256} environmentIntensity={0.5}>
        <Lightformer form="rect" intensity={2.5} color="#ff9d6b" position={[-8, 2, -6]} scale={[14, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#8fb0ff" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[20, 20, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#c8d4ff" position={[8, 4, 6]} scale={6} />
        <Lightformer form="rect" intensity={0.6} color="#503c34" position={[0, -4, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
      <Streets />
      <Buildings />
      <Props />
    </>
  );
}
