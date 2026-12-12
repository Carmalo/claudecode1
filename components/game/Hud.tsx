"use client";

import { PLAYER } from "@/lib/game/constants";
import { useGameStore } from "@/lib/game/store";
import { Radar } from "./Radar";

const CSS = `
@keyframes hud-hit { from { opacity: 1; transform: scale(1.25); } to { opacity: 0; transform: scale(0.9); } }
@keyframes hud-dmg { from { opacity: 0.75; } to { opacity: 0; } }
@keyframes hud-low { 0%, 100% { opacity: 0.1; } 50% { opacity: 0.35; } }
`;

export function Hud() {
  const phase = useGameStore((s) => s.phase);
  const mode = useGameStore((s) => s.mode);
  const health = useGameStore((s) => s.health);
  const ammo = useGameStore((s) => s.ammo);
  const reserve = useGameStore((s) => s.reserve);
  const reloading = useGameStore((s) => s.reloading);
  const wave = useGameStore((s) => s.wave);
  const enemiesAlive = useGameStore((s) => s.enemiesAlive);
  const score = useGameStore((s) => s.score);
  const lastHitAt = useGameStore((s) => s.lastHitAt);
  const lastDamageAt = useGameStore((s) => s.lastDamageAt);

  if ((phase !== "playing" && phase !== "paused") || mode === null || mode === "vr") return null;

  const pct = Math.max(0, Math.min(100, (health / PLAYER.MAX_HEALTH) * 100));
  const low = health <= 30;

  return (
    <div className="pointer-events-none absolute inset-0 z-[5] select-none font-mono text-neutral-100">
      <style>{CSS}</style>

      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-coarse:bottom-auto pointer-coarse:top-16">
        <Radar headingUp={mode === "3d"} />
      </div>

      {lastDamageAt > 0 && (
        <div
          key={lastDamageAt}
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at center, transparent 45%, rgba(200,0,0,0.75) 100%)",
            animation: "hud-dmg 0.5s ease-out forwards",
          }}
        />
      )}
      {low && (
        <div
          className="absolute inset-0"
          style={{
            background: "radial-gradient(ellipse at center, transparent 55%, rgba(160,0,0,0.9) 100%)",
            animation: "hud-low 1s ease-in-out infinite",
          }}
        />
      )}

      {mode === "3d" && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="relative h-8 w-8">
            <div className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-white/80" />
            <div className="absolute bottom-0 left-1/2 h-2 w-px -translate-x-1/2 bg-white/80" />
            <div className="absolute left-0 top-1/2 h-px w-2 -translate-y-1/2 bg-white/80" />
            <div className="absolute right-0 top-1/2 h-px w-2 -translate-y-1/2 bg-white/80" />
            {lastHitAt > 0 && (
              <div
                key={lastHitAt}
                className="absolute inset-0 rotate-45 border border-red-500"
                style={{ animation: "hud-hit 0.15s ease-out forwards" }}
              />
            )}
          </div>
        </div>
      )}
      {mode === "2d" && lastHitAt > 0 && (
        <div
          key={lastHitAt}
          className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rotate-45 border border-red-500"
          style={{ animation: "hud-hit 0.15s ease-out forwards" }}
        />
      )}

      <div className="absolute left-4 top-4 text-right sm:left-auto sm:right-4 pointer-coarse:left-auto pointer-coarse:right-4">
        <div className="text-xs uppercase tracking-widest text-neutral-400">Wave</div>
        <div className="text-3xl font-bold leading-none">{wave}</div>
        <div className="mt-2 text-xs uppercase tracking-widest text-neutral-400">Hostiles</div>
        <div className="text-xl leading-none">{enemiesAlive}</div>
        <div className="mt-2 text-xs uppercase tracking-widest text-neutral-400">Score</div>
        <div className="text-xl leading-none">{score}</div>
      </div>

      <div className="absolute bottom-4 left-4 w-56 pointer-coarse:bottom-auto pointer-coarse:top-4 pointer-coarse:w-40">
        <div className="mb-1 flex items-baseline justify-between text-xs uppercase tracking-widest text-neutral-400">
          <span>Health</span>
          <span className={`text-lg font-bold ${low ? "text-red-500" : "text-neutral-100"}`}>{Math.ceil(health)}</span>
        </div>
        <div className="h-2 w-full bg-neutral-800/80">
          <div
            className={`h-full transition-[width] duration-150 ${low ? "bg-red-600" : "bg-emerald-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="absolute bottom-4 right-4 text-right pointer-coarse:bottom-auto pointer-coarse:left-4 pointer-coarse:right-auto pointer-coarse:top-16 pointer-coarse:text-left">
        <div className="text-xs uppercase tracking-widest text-neutral-400">Ammo</div>
        <div className={`text-3xl font-bold leading-none ${ammo === 0 ? "text-red-500" : ""}`}>
          {ammo} <span className="text-lg font-normal text-neutral-400">/ {reserve}</span>
        </div>
        <div className="mt-1 h-4 text-xs uppercase tracking-widest text-amber-400">
          {reloading ? "Reloading" : ammo === 0 && reserve > 0 ? "Press R to reload" : ammo === 0 && reserve === 0 ? "No ammo" : ""}
        </div>
      </div>
    </div>
  );
}
