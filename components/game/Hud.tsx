"use client"

import { useEffect, useState } from "react"
import { useGameStore } from "@/lib/game/store"
import { PLAYER } from "@/lib/game/constants"
import { resumeAudio } from "@/lib/game/audio"

function useRecent(ts: number, ms: number) {
  const [expired, setExpired] = useState(0)
  useEffect(() => {
    if (!ts) return
    const id = setTimeout(() => setExpired(ts), ms)
    return () => clearTimeout(id)
  }, [ts, ms])
  return ts !== 0 && expired !== ts
}

export function Hud() {
  const s = useGameStore()
  const hit = useRecent(s.lastHitAt, 150)
  const hurt = useRecent(s.lastDamageAt, 400)
  const [retry, setRetry] = useState(false)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Escape") return
      const st = useGameStore.getState()
      if (st.mode === "2d" && st.phase === "playing") st.setPhase("paused")
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  if (s.phase === "menu") return null

  const resume = () => {
    resumeAudio()
    if (s.mode === "3d") {
      // FirstPersonController's onLock switches to "playing" once the lock is granted
      setRetry(false)
      try {
        Promise.resolve(document.querySelector("canvas")?.requestPointerLock()).catch(() => setRetry(true))
      } catch {
        setRetry(true)
      }
    } else {
      s.setPhase("playing")
    }
  }

  const btn =
    "border border-white/30 bg-black/50 px-6 py-3 font-mono tracking-widest text-white hover:bg-white hover:text-black"
  const pct = Math.max(0, (s.health / PLAYER.MAX_HEALTH) * 100)

  return (
    <div className="pointer-events-none absolute inset-0 font-mono text-white select-none">
      {hurt && s.phase !== "gameover" && (
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(180,0,0,0.6)_100%)]" />
      )}
      {s.mode === "3d" && s.phase === "playing" && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className={`size-1.5 rounded-full ${hit ? "bg-red-500" : "bg-white/80"}`} />
          {hit && <div className="absolute -inset-3 rotate-45 border border-red-500" />}
        </div>
      )}

      <div className="absolute top-4 right-5 text-right text-sm tracking-widest">
        <div className="text-2xl">{s.score.toString().padStart(6, "0")}</div>
        <div className="text-neutral-300">WAVE {s.wave}</div>
        <div className="text-neutral-300">HOSTILES {s.enemiesAlive}</div>
      </div>

      <div className="absolute bottom-5 left-5 w-64">
        <div className="mb-1 text-xs tracking-widest text-neutral-300">HEALTH {Math.ceil(s.health)}</div>
        <div className="h-2 w-full border border-white/40 bg-black/40">
          <div className={`h-full ${pct < 30 ? "bg-red-500" : "bg-emerald-400"}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="absolute right-5 bottom-5 text-right">
        <div className="text-4xl tracking-widest">
          {s.ammo}
          <span className="text-xl text-neutral-400"> / {s.reserve}</span>
        </div>
        <div className="h-5 text-xs tracking-widest text-amber-300">
          {s.reloading ? "RELOADING" : s.ammo === 0 && s.reserve > 0 ? "PRESS R TO RELOAD" : s.ammo === 0 ? "NO AMMO" : ""}
        </div>
      </div>

      {s.phase === "paused" && (
        <div
          className="pointer-events-auto absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-6 bg-black/60"
          onClick={resume}
        >
          <div className="text-4xl tracking-[0.3em]">PAUSED</div>
          <div className="text-sm tracking-widest text-neutral-300">{retry ? "Click again" : "Click to resume"}</div>
          <button
            className={btn}
            onClick={(e) => {
              e.stopPropagation()
              s.toMenu()
            }}
          >
            MENU
          </button>
        </div>
      )}

      {s.phase === "gameover" && (
        <div className="pointer-events-auto absolute inset-0 flex flex-col items-center justify-center gap-6 bg-black/75">
          <div className="text-5xl tracking-[0.3em] text-red-500">GAME OVER</div>
          <div className="text-xl tracking-widest">
            SCORE {s.score} / KILLS {s.kills} / WAVE {s.wave}
          </div>
          <div className="flex gap-4">
            <button
              className={btn}
              onClick={() => {
                resumeAudio()
                if (s.mode) s.startGame(s.mode)
              }}
            >
              RESTART
            </button>
            <button className={btn} onClick={s.toMenu}>
              MENU
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
