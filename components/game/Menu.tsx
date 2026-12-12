"use client"

import { useEffect, useState } from "react"
import { useGameStore, type GameMode } from "@/lib/game/store"
import { resumeAudio } from "@/lib/game/audio"
import { xrStore } from "@/lib/game/xr"
import type { QualityTier } from "@/lib/game/constants"

const CONTROLS: Record<GameMode, string> = {
  "3d": "WASD move, Shift sprint, mouse aim, hold left click to fire, R reload, Esc pause",
  "2d": "WASD move, mouse aim, hold left click to fire, R reload, Esc pause",
  vr: "Left stick move, right trigger fire, A button reload",
}

export function Menu() {
  const phase = useGameStore((s) => s.phase)
  const quality = useGameStore((s) => s.quality)
  const setQuality = useGameStore((s) => s.setQuality)
  const startGame = useGameStore((s) => s.startGame)
  const [vrOk, setVrOk] = useState(false)

  useEffect(() => {
    const xr = navigator.xr
    if (!xr) return
    xr.isSessionSupported("immersive-vr").then(setVrOk, () => setVrOk(false))
  }, [])

  if (phase !== "menu") return null

  const start = (mode: GameMode) => {
    resumeAudio()
    startGame(mode)
    if (mode === "vr") void xrStore.enterVR().catch(() => {})
  }

  const btn =
    "border border-white/30 bg-black/50 px-8 py-4 font-mono text-lg tracking-widest text-white transition-colors hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-black/50 disabled:hover:text-white"

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 bg-gradient-to-b from-black/70 via-black/30 to-black/80 text-white">
      <div className="text-center">
        <h1 className="text-6xl font-semibold tracking-[0.3em]">CITY STRIKE</h1>
        <p className="mt-3 font-mono text-sm tracking-widest text-neutral-300">DEFEND THE CITY. DOWN THE DRONES.</p>
      </div>
      <div className="flex gap-4">
        <button className={btn} onClick={() => start("3d")}>3D</button>
        <button className={btn} onClick={() => start("2d")}>2D</button>
        <button className={btn} disabled={!vrOk} onClick={() => start("vr")}>
          {vrOk ? "VR" : "VR not supported"}
        </button>
      </div>
      <label className="flex items-center gap-3 font-mono text-sm tracking-widest text-neutral-300">
        QUALITY
        <select
          value={quality}
          onChange={(e) => setQuality(e.target.value as QualityTier)}
          className="border border-white/30 bg-black/70 px-3 py-1 text-white"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
      </label>
      <div className="max-w-xl space-y-1 text-center font-mono text-xs text-neutral-400">
        {(Object.keys(CONTROLS) as GameMode[]).map((m) => (
          <p key={m}>
            <span className="text-neutral-200">{m.toUpperCase()}:</span> {CONTROLS[m]}
          </p>
        ))}
      </div>
    </div>
  )
}
