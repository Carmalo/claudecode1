"use client";

import { useEffect, useState } from "react";
import { useGameStore, type GameMode } from "@/lib/game/store";
import type { QualityTier } from "@/lib/game/constants";
import { touch } from "@/lib/game/touch";

const QUALITIES: { id: QualityTier; label: string }[] = [
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low" },
];

const TOUCH_CONTROLS: Record<GameMode, string> = {
  "3d": "Left thumb moves, drag the right side to look, hold Fire (drag it to aim), R reloads.",
  "2d": "Left thumb moves, right thumb aims and fires, R reloads.",
  vr: "Left thumbstick move, right thumbstick snap turn, right trigger fire, A reload.",
};

const CONTROLS: Record<GameMode, string> = {
  "3d": "WASD move, Shift sprint, mouse look, left click fire, R reload, Esc pause.",
  "2d": "WASD move, mouse aim, left click fire, R reload, Esc pause.",
  vr: "Left thumbstick move, right thumbstick snap turn, right trigger fire, A reload.",
};

function lockPointer() {
  if (touch.enabled) return;
  // Chromium rejects a re-lock shortly after Esc; the canvas click handler retries.
  void document.querySelector("canvas")?.requestPointerLock()?.catch(() => {});
}

const btn =
  "w-full border border-neutral-600 bg-neutral-900/80 px-5 py-3 text-left font-mono text-sm uppercase tracking-widest text-neutral-100 transition-colors hover:border-amber-500 hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-neutral-600 disabled:hover:bg-neutral-900/80";

export function Menu() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const quality = useGameStore((s) => s.quality);
  const score = useGameStore((s) => s.score);
  const kills = useGameStore((s) => s.kills);
  const wave = useGameStore((s) => s.wave);
  const startGame = useGameStore((s) => s.startGame);
  const setPhase = useGameStore((s) => s.setPhase);
  const toMenu = useGameStore((s) => s.toMenu);
  const setQuality = useGameStore((s) => s.setQuality);
  const [vrOk, setVrOk] = useState<boolean | null>(null);

  useEffect(() => {
    Promise.resolve(navigator.xr?.isSessionSupported("immersive-vr") ?? false)
      .catch(() => false)
      .then(setVrOk);
  }, []);

  if (phase === "playing" || mode === "vr") return null;

  const play = (m: GameMode) => {
    startGame(m);
    if (m === "3d") lockPointer();
  };

  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="m-auto w-full max-w-md border border-neutral-700 bg-neutral-950/90 p-5 text-neutral-200 shadow-2xl sm:p-6">
        <h1 className="font-mono text-3xl font-bold uppercase tracking-[0.25em] text-neutral-50">Drone Siege</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Hold the city. Armed drones are inbound, wave after wave.
        </p>
        {phase === "menu" && (
          <p className="mt-2 text-sm text-neutral-300">
            Shoot down the hovering drones with red eyes before they wear you down. They hunt you through the streets: the
            radar at the bottom shows where they are.
          </p>
        )}

        {phase === "gameover" && (
          <div className="mt-5 border border-red-900 bg-red-950/40 p-4 font-mono text-sm">
            <div className="text-lg uppercase tracking-widest text-red-400">Mission failed</div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-neutral-300">
              <div>
                <div className="text-xs text-neutral-500">SCORE</div>
                {score}
              </div>
              <div>
                <div className="text-xs text-neutral-500">KILLS</div>
                {kills}
              </div>
              <div>
                <div className="text-xs text-neutral-500">WAVE</div>
                {wave}
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {phase === "paused" && (
            <>
              <button
                className={btn}
                onClick={() => {
                  setPhase("playing");
                  if (mode === "3d") lockPointer();
                }}
              >
                Resume
              </button>
              <button className={btn} onClick={toMenu}>
                Quit to menu
              </button>
            </>
          )}
          {phase === "gameover" && mode && (
            <>
              <button className={btn} onClick={() => play(mode)}>
                Play again
              </button>
              <button className={btn} onClick={toMenu}>
                Menu
              </button>
            </>
          )}
          {phase === "menu" && (
            <>
              <button className={btn} onClick={() => play("3d")}>
                Play 3D
              </button>
              <button className={btn} onClick={() => play("2d")}>
                Play 2D (top-down)
              </button>
              <button className={btn} disabled={!vrOk} onClick={() => play("vr")}>
                {vrOk === false ? "VR not supported" : "Play VR"}
              </button>
            </>
          )}
        </div>

        {phase === "menu" && (
          <div className="mt-5">
            <div className="mb-1 font-mono text-xs uppercase tracking-widest text-neutral-500">Quality</div>
            <div className="flex gap-2">
              {QUALITIES.map((q) => (
                <button
                  key={q.id}
                  onClick={() => setQuality(q.id)}
                  className={`flex-1 border px-3 py-2 font-mono text-xs uppercase tracking-widest ${
                    quality === q.id
                      ? "border-amber-500 bg-amber-500/15 text-amber-300"
                      : "border-neutral-700 text-neutral-400 hover:border-neutral-500"
                  }`}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 space-y-1 text-xs text-neutral-400">
          <div className="font-mono uppercase tracking-widest text-neutral-500">Controls</div>
          {(phase === "menu" ? (["3d", "2d", "vr"] as GameMode[]) : mode ? [mode] : []).map((m) => (
            <p key={m}>
              <span className="font-mono text-neutral-300">{m === "vr" ? "VR" : m.toUpperCase()}</span> {(touch.enabled ? TOUCH_CONTROLS : CONTROLS)[m]}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
