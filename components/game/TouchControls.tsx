"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { useGameStore } from "@/lib/game/store";
import { requestReload } from "@/lib/game/combat";
import { isTouchDevice, resetTouch, touch } from "@/lib/game/touch";

const RADIUS = 56;

type StickTarget = "move" | "aim";

function Stick({ target, className }: { target: StickTarget; className: string }) {
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const id = useRef<number | null>(null);
  const start = useRef({ x: 0, y: 0 });
  const knob = useRef<HTMLDivElement>(null);

  const write = (dx: number, dy: number) => {
    const len = Math.hypot(dx, dy);
    const k = len > RADIUS ? RADIUS / len : 1;
    const cx = dx * k;
    const cy = dy * k;
    if (knob.current) knob.current.style.transform = `translate(${cx}px, ${cy}px)`;
    if (target === "move") {
      touch.move.x = cx / RADIUS;
      touch.move.y = -cy / RADIUS;
    } else {
      touch.aim.x = cx / RADIUS;
      touch.aim.y = -cy / RADIUS;
      touch.aim.active = len > RADIUS * 0.3;
      touch.fire = touch.aim.active;
    }
  };

  const end = (e: RPointerEvent) => {
    if (e.pointerId !== id.current) return;
    id.current = null;
    setOrigin(null);
    write(0, 0);
  };

  return (
    <div
      className={className}
      onPointerDown={(e) => {
        if (id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = e.currentTarget.getBoundingClientRect();
        start.current = { x: e.clientX, y: e.clientY };
        setOrigin({ x: e.clientX - r.left, y: e.clientY - r.top });
      }}
      onPointerMove={(e) => {
        if (e.pointerId === id.current) write(e.clientX - start.current.x, e.clientY - start.current.y);
      }}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {origin && (
        <div
          className="absolute rounded-full border border-white/30 bg-white/5"
          style={{ left: origin.x - RADIUS, top: origin.y - RADIUS, width: RADIUS * 2, height: RADIUS * 2 }}
        >
          <div
            ref={knob}
            className="absolute left-1/2 top-1/2 -ml-6 -mt-6 h-12 w-12 rounded-full border border-white/50 bg-white/25"
          />
        </div>
      )}
    </div>
  );
}

/** Drag anywhere in this zone to look around (3D). */
function LookZone({ className }: { className: string }) {
  const id = useRef<number | null>(null);
  const last = useRef({ x: 0, y: 0 });
  const end = (e: RPointerEvent) => {
    if (e.pointerId === id.current) id.current = null;
  };
  return (
    <div
      className={className}
      onPointerDown={(e) => {
        if (id.current !== null) return;
        id.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (e.pointerId !== id.current) return;
        touch.look.x += e.clientX - last.current.x;
        touch.look.y += e.clientY - last.current.y;
        last.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}

const roundBtn =
  "pointer-events-auto flex items-center justify-center rounded-full border font-mono uppercase tracking-widest select-none touch-none";

export function TouchControls() {
  const mode = useGameStore((s) => s.mode);
  const phase = useGameStore((s) => s.phase);
  const setPhase = useGameStore((s) => s.setPhase);
  const [isTouch, setIsTouch] = useState(false);
  const fireId = useRef<number | null>(null);
  const fireLast = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const t = isTouchDevice();
    touch.enabled = t;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsTouch(t);
    if (t && useGameStore.getState().quality === "high") useGameStore.getState().setQuality("medium");
  }, []);

  const active = isTouch && phase === "playing" && (mode === "3d" || mode === "2d");
  useEffect(() => {
    if (!active) resetTouch();
  }, [active]);

  if (!active) return null;

  const endFire = (e: RPointerEvent) => {
    if (e.pointerId !== fireId.current) return;
    fireId.current = null;
    touch.fire = false;
  };

  return (
    <div className="absolute inset-0 z-[6] touch-none select-none">
      <Stick target="move" className="absolute bottom-0 left-0 top-16 w-1/2" />
      {mode === "3d" ? (
        <LookZone className="absolute bottom-0 right-0 top-16 w-1/2" />
      ) : (
        <Stick target="aim" className="absolute bottom-0 right-0 top-16 w-1/2" />
      )}

      <button
        aria-label="Pause"
        className={`${roundBtn} absolute left-1/2 top-3 h-11 w-11 -translate-x-1/2 border-white/40 bg-black/40 text-xs text-neutral-200`}
        onPointerDown={() => setPhase("paused")}
      >
        II
      </button>

      <button
        className={`${roundBtn} absolute bottom-40 right-6 h-14 w-14 border-white/40 bg-black/40 text-[11px] text-neutral-200 active:bg-white/20`}
        onPointerDown={(e) => {
          e.stopPropagation();
          requestReload();
        }}
      >
        R
      </button>

      {mode === "3d" && (
        <button
          className={`${roundBtn} absolute bottom-16 right-20 h-20 w-20 border-red-400/60 bg-red-600/25 text-xs text-red-100 active:bg-red-600/50`}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (fireId.current !== null) return;
            fireId.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            fireLast.current = { x: e.clientX, y: e.clientY };
            touch.fire = true;
          }}
          onPointerMove={(e) => {
            // dragging while holding fire also aims
            if (e.pointerId !== fireId.current) return;
            touch.look.x += e.clientX - fireLast.current.x;
            touch.look.y += e.clientY - fireLast.current.y;
            fireLast.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={endFire}
          onPointerCancel={endFire}
        >
          Fire
        </button>
      )}
    </div>
  );
}
