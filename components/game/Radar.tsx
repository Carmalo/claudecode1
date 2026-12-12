"use client";

import { useEffect, useRef } from "react";
import { enemies, playerState } from "@/lib/game/registry";

const SIZE = 132;
const RANGE = 80; // metres shown from centre to edge

/** Mini radar: drones as red dots around the player. 3D is heading-up, 2D is north-up like the camera. */
export function Radar({ headingUp }: { headingUp: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    const g = cv?.getContext("2d");
    if (!cv || !g) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = cv.height = SIZE * dpr;
    g.scale(dpr, dpr);
    const c = SIZE / 2, r = c - 4;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      g.clearRect(0, 0, SIZE, SIZE);
      g.fillStyle = "rgba(10,10,10,0.55)";
      g.strokeStyle = "rgba(255,255,255,0.25)";
      g.lineWidth = 1;
      g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(c, c, r / 2, 0, Math.PI * 2); g.stroke();
      // player marker
      g.fillStyle = "#e5e5e5";
      g.save(); g.translate(c, c);
      if (!headingUp) g.rotate(-playerState.yaw);
      g.beginPath(); g.moveTo(0, -6); g.lineTo(4.5, 5); g.lineTo(-4.5, 5); g.closePath(); g.fill();
      g.restore();
      const yaw = playerState.yaw, sin = Math.sin(yaw), cos = Math.cos(yaw);
      const t = performance.now() / 1000;
      for (const e of enemies.values()) {
        if (!e.alive) continue;
        const dx = e.position.x - playerState.position.x;
        const dz = e.position.z - playerState.position.z;
        let sx: number, sy: number;
        if (headingUp) {
          sx = dx * cos - dz * sin; // along camera right
          sy = dx * sin + dz * cos; // minus along camera forward
        } else {
          sx = dx;
          sy = dz;
        }
        const d = Math.hypot(sx, sy);
        const k = (Math.min(d, RANGE) / RANGE) * r / (d || 1);
        const far = d > RANGE;
        g.fillStyle = far ? "rgba(255,80,60,0.6)" : "#ff3b2f";
        g.beginPath();
        g.arc(c + sx * k, c + sy * k, far ? 3 : 4 + Math.sin(t * 6) * 0.8, 0, Math.PI * 2);
        g.fill();
      }
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [headingUp]);

  return <canvas ref={ref} style={{ width: SIZE, height: SIZE }} aria-label="Radar" />;
}
