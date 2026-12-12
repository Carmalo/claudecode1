"use client";

import { useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { XR } from "@react-three/xr";
import { AgXToneMapping, NoToneMapping, PerspectiveCamera, SRGBColorSpace } from "three";
import { QUALITY } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { xrStore } from "@/lib/game/xr";
import { resumeAudio } from "@/lib/game/audio";
import { World } from "./world/World";
import { PostEffects } from "./world/PostEffects";
import { FxLayer } from "./fx/FxLayer";
import { EnemyManager } from "./enemies/EnemyManager";
import { FirstPersonController } from "./player/FirstPersonController";
import { TopDownController } from "./player/TopDownController";
import { VRPlayer } from "./player/VRPlayer";
import { Menu } from "./Menu";
import { Hud } from "./Hud";
import { TouchControls } from "./TouchControls";

function ToneSetup({ useAgX }: { useAgX: boolean }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    gl.toneMapping = useAgX ? AgXToneMapping : NoToneMapping;
    gl.outputColorSpace = SRGBColorSpace;
  }, [gl, useAgX]);
  return null;
}

function MenuCamera() {
  useFrame((state) => {
    const cam = state.camera;
    if (!(cam instanceof PerspectiveCamera)) return;
    const t = state.clock.elapsedTime * 0.05;
    cam.position.set(Math.cos(t) * 90, 45, Math.sin(t) * 90);
    cam.lookAt(0, 8, 0);
  });
  return null;
}

export function GameApp() {
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const quality = useGameStore((s) => s.quality);
  const q = QUALITY[quality];
  const post = q.post && mode !== "vr";

  useEffect(() => {
    const onDown = () => resumeAudio();
    window.addEventListener("pointerdown", onDown, { once: true });
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  // Escape toggles pause in 2D (3D pauses through pointer lock loss).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return;
      const s = useGameStore.getState();
      if (s.mode !== "2d") return;
      if (s.phase === "playing") s.setPhase("paused");
      else if (s.phase === "paused") s.setPhase("playing");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Release the mouse when the game is not being played.
  useEffect(() => {
    if (phase === "gameover" && document.pointerLockElement) document.exitPointerLock();
  }, [phase]);

  // VR session lifecycle.
  useEffect(() => {
    if (mode !== "vr") return;
    xrStore.enterVR().catch(() => useGameStore.getState().toMenu());
    return xrStore.subscribe((state, prev) => {
      if (prev.session && !state.session) useGameStore.getState().toMenu();
    });
  }, [mode]);

  return (
    <div className="relative h-svh w-full touch-none select-none overflow-hidden bg-black">
      <Canvas
        // three 0.187 removed PCFSoftShadowMap; PCFShadowMap is now filtered soft
        shadows={q.shadows ? "percentage" : false}
        dpr={q.dpr}
        gl={{ antialias: !post, powerPreference: "high-performance" }}
        camera={{ fov: 75, near: 0.05, far: 600 }}
        onCreated={({ gl }) => {
          gl.toneMapping = post ? NoToneMapping : AgXToneMapping;
          gl.outputColorSpace = SRGBColorSpace;
        }}
      >
        <ToneSetup useAgX={!post} />
        <XR store={xrStore}>
          <World />
          <FxLayer />
          {phase !== "menu" && <EnemyManager />}
          {mode === null && <MenuCamera />}
          {mode === "3d" && <FirstPersonController />}
          {mode === "2d" && <TopDownController />}
          {mode === "vr" && <VRPlayer />}
          {mode !== "vr" && <PostEffects />}
        </XR>
      </Canvas>
      <Menu />
      <Hud />
      <TouchControls />
    </div>
  );
}
