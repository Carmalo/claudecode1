"use client"

import { Canvas, useFrame } from "@react-three/fiber"
import { XR } from "@react-three/xr"
import { AgXToneMapping } from "three"
import { QUALITY, CITY_HALF } from "@/lib/game/constants"
import { useGameStore } from "@/lib/game/store"
import { xrStore } from "@/lib/game/xr"
import { World } from "./world/World"
import { PostEffects } from "./world/PostEffects"
import { FirstPersonController } from "./player/FirstPersonController"
import { TopDownController } from "./player/TopDownController"
import { VRPlayer } from "./player/VRPlayer"
import { FxLayer } from "./fx/FxLayer"
import { EnemyManager } from "./enemies/EnemyManager"
import { Menu } from "./Menu"
import { Hud } from "./Hud"

function MenuCamera() {
  useFrame(({ camera, clock }) => {
    if (useGameStore.getState().phase !== "menu") return
    const t = clock.elapsedTime * 0.04
    const r = CITY_HALF * 0.55
    camera.position.set(Math.cos(t) * r, 70 + Math.sin(t * 2) * 8, Math.sin(t) * r)
    camera.lookAt(0, 15, 0)
  })
  return null
}

export function GameApp() {
  const mode = useGameStore((s) => s.mode)
  const phase = useGameStore((s) => s.phase)
  const quality = useGameStore((s) => s.quality)
  const q = mode === "vr" ? "low" : quality

  return (
    <div className="fixed inset-0 overflow-hidden bg-black">
      <Canvas
        shadows={QUALITY[q].shadows ? "percentage" : false}
        dpr={QUALITY[q].dpr}
        gl={{ toneMapping: AgXToneMapping, antialias: true }}
        camera={{ fov: 70, near: 0.05, far: 1200 }}
      >
        <XR store={xrStore}>
          <World quality={q} />
          <EnemyManager />
          <FxLayer />
          {phase === "menu" && <MenuCamera />}
          {phase !== "menu" && mode === "3d" && <FirstPersonController />}
          {phase !== "menu" && mode === "2d" && <TopDownController />}
          {phase !== "menu" && mode === "vr" && <VRPlayer />}
        </XR>
        {mode !== "vr" && QUALITY[q].post && <PostEffects quality={q} />}
      </Canvas>
      <Menu />
      <Hud />
    </div>
  )
}
