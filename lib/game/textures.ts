import {
  BoxGeometry,
  CanvasTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  NoColorSpace,
} from "three";
import type { Texture } from "three";

// All textures are created lazily (never at module load) and cached.
export const FACADE_TILE = 25.6; // metres per texture tile: 8 floors x 8 bays
const cache = new Map<string, Texture>();

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvas(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

function finish(c: HTMLCanvasElement, color: boolean): Texture {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

function grain(ctx: CanvasRenderingContext2D, size: number, rng: () => number, amount: number) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rng() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function blotches(ctx: CanvasRenderingContext2D, size: number, rng: () => number, n: number, maxR: number, dark: boolean) {
  for (let i = 0; i < n; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 4 + rng() * maxR;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.03 + rng() * 0.06;
    g.addColorStop(0, dark ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

export function getAsphaltTexture(): Texture {
  const hit = cache.get("asphalt");
  if (hit) return hit;
  const s = 512;
  const c = canvas(s);
  const ctx = c.getContext("2d")!;
  const rng = mulberry(11);
  ctx.fillStyle = "#3a3b3d";
  ctx.fillRect(0, 0, s, s);
  blotches(ctx, s, rng, 90, 60, true);
  blotches(ctx, s, rng, 60, 50, false);
  // aggregate speckles
  for (let i = 0; i < 5000; i++) {
    const v = 40 + rng() * 80;
    ctx.fillStyle = `rgba(${v},${v},${v + 4},${0.25 + rng() * 0.4})`;
    ctx.fillRect(rng() * s, rng() * s, 1 + rng() * 1.5, 1 + rng() * 1.5);
  }
  // cracks (wrapped by drawing at offsets)
  ctx.strokeStyle = "rgba(10,10,10,0.7)";
  for (let k = 0; k < 7; k++) {
    let x = rng() * s;
    let y = rng() * s;
    let a = rng() * Math.PI * 2;
    ctx.lineWidth = 0.6 + rng() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < 24; i++) {
      a += (rng() - 0.5) * 0.9;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  grain(ctx, s, rng, 26);
  const t = finish(c, true);
  cache.set("asphalt", t);
  return t;
}

export function getSidewalkTexture(): Texture {
  const hit = cache.get("sidewalk");
  if (hit) return hit;
  const s = 512;
  const c = canvas(s);
  const ctx = c.getContext("2d")!;
  const rng = mulberry(23);
  ctx.fillStyle = "#8b8a85";
  ctx.fillRect(0, 0, s, s);
  blotches(ctx, s, rng, 80, 70, true);
  blotches(ctx, s, rng, 60, 60, false);
  // slab joints (4x4 slabs per tile)
  ctx.strokeStyle = "rgba(30,30,30,0.65)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 4; i++) {
    const p = (i * s) / 4;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, s);
    ctx.moveTo(0, p);
    ctx.lineTo(s, p);
    ctx.stroke();
  }
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(20,20,20,${0.2 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.arc(rng() * s, rng() * s, 1 + rng() * 3, 0, 7);
    ctx.fill();
  }
  grain(ctx, s, rng, 30);
  const t = finish(c, true);
  cache.set("sidewalk", t);
  return t;
}

export function getRoofTexture(): Texture {
  const hit = cache.get("roof");
  if (hit) return hit;
  const s = 256;
  const c = canvas(s);
  const ctx = c.getContext("2d")!;
  const rng = mulberry(31);
  ctx.fillStyle = "#3b3a38";
  ctx.fillRect(0, 0, s, s);
  blotches(ctx, s, rng, 50, 40, true);
  grain(ctx, s, rng, 28);
  const t = finish(c, true);
  cache.set("roof", t);
  return t;
}

interface FacadeStyle {
  wall: [string, string]; // base, mortar/panel line
  glass: string;
  frame: string;
  glassRough: number;
  wallRough: number;
  punched: boolean; // window inset in wall vs. continuous ribbon
  brick: boolean;
}

const STYLES: FacadeStyle[] = [
  { wall: ["#9a9893", "#6f6d69"], glass: "#1c2a35", frame: "#2a2a2c", glassRough: 0.12, wallRough: 0.88, punched: false, brick: false },
  { wall: ["#7a4a3a", "#4a3028"], glass: "#1a2128", frame: "#d8d4c8", glassRough: 0.15, wallRough: 0.92, punched: true, brick: true },
  { wall: ["#3d5666", "#24343e"], glass: "#27485c", frame: "#15191c", glassRough: 0.05, wallRough: 0.25, punched: false, brick: false },
];

export interface FacadeTextures {
  map: Texture;
  emissiveMap: Texture;
  roughnessMap: Texture;
}

export function getFacadeTextures(variant: 0 | 1 | 2): FacadeTextures {
  const key = `facade${variant}`;
  const hitM = cache.get(key + "m");
  if (hitM) {
    return { map: hitM, emissiveMap: cache.get(key + "e")!, roughnessMap: cache.get(key + "r")! };
  }
  const st = STYLES[variant];
  const S = 1024;
  const cm = canvas(S);
  const ce = canvas(S);
  const cr = canvas(S);
  const m = cm.getContext("2d")!;
  const e = ce.getContext("2d")!;
  const r = cr.getContext("2d")!;
  const rng = mulberry(100 + variant);
  const N = 8;
  const cell = S / N;

  // wall base
  m.fillStyle = st.wall[0];
  m.fillRect(0, 0, S, S);
  if (st.brick) {
    m.strokeStyle = st.wall[1];
    m.lineWidth = 1;
    for (let y = 0; y < S; y += 8) {
      m.beginPath();
      m.moveTo(0, y);
      m.lineTo(S, y);
      m.stroke();
      const off = (y / 8) % 2 ? 8 : 0;
      for (let x = off; x < S; x += 16) {
        m.beginPath();
        m.moveTo(x, y);
        m.lineTo(x, y + 8);
        m.stroke();
      }
    }
  } else if (variant === 0) {
    // concrete panel seams
    m.strokeStyle = st.wall[1];
    m.lineWidth = 2;
    for (let i = 0; i <= N; i++) {
      m.beginPath();
      m.moveTo(0, i * cell);
      m.lineTo(S, i * cell);
      m.stroke();
    }
  }
  blotches(m, S, rng, 120, 90, true);
  // water streaks
  for (let i = 0; i < 60; i++) {
    const x = rng() * S;
    const y = rng() * S;
    const g = m.createLinearGradient(0, y, 0, y + 120);
    g.addColorStop(0, "rgba(0,0,0,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    m.fillStyle = g;
    m.fillRect(x, y, 2 + rng() * 5, 120);
  }
  grain(m, S, rng, 22);

  r.fillStyle = `rgb(${st.wallRough * 255},${st.wallRough * 255},${st.wallRough * 255})`;
  r.fillRect(0, 0, S, S);
  e.fillStyle = "#000";
  e.fillRect(0, 0, S, S);

  const gray = (v: number) => `rgb(${(v * 255) | 0},${(v * 255) | 0},${(v * 255) | 0})`;
  for (let fy = 0; fy < N; fy++) {
    // canvas y=0 is the top of the texture; v is flipped, rows are symmetric so this is fine
    if (!st.punched) {
      // ribbon glazing band: window band spans most of floor height
      const by = fy * cell + cell * 0.22;
      const bh = cell * 0.58;
      m.fillStyle = st.frame;
      m.fillRect(0, by - 3, S, bh + 6);
      r.fillStyle = gray(st.glassRough);
      r.fillRect(0, by, S, bh);
    }
    for (let fx = 0; fx < N; fx++) {
      const x0 = fx * cell;
      const y0 = fy * cell;
      const wx = st.punched ? x0 + cell * 0.2 : x0 + 4;
      const wy = y0 + cell * 0.22;
      const ww = st.punched ? cell * 0.6 : cell - 8;
      const wh = cell * 0.58;
      const lit = rng() < 0.3;
      const shade = 0.75 + rng() * 0.5;
      if (st.punched) {
        m.fillStyle = st.frame;
        m.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);
        r.fillStyle = gray(st.glassRough);
        r.fillRect(wx, wy, ww, wh);
      }
      const gg = m.createLinearGradient(wx, wy, wx + ww, wy + wh);
      gg.addColorStop(0, st.glass);
      gg.addColorStop(0.5, "#0b1115");
      gg.addColorStop(1, st.glass);
      m.fillStyle = gg;
      m.fillRect(wx, wy, ww, wh);
      // mullion
      m.fillStyle = st.frame;
      m.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      if (lit) {
        const a = 0.55 + rng() * 0.45;
        const warm = rng() < 0.8;
        e.fillStyle = warm
          ? `rgba(255,${190 + (rng() * 40) | 0},${120 + (rng() * 40) | 0},${a * shade})`
          : `rgba(190,220,255,${a * shade})`;
        e.fillRect(wx, wy, ww, wh);
        e.fillStyle = "#000";
        e.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
      }
      // sill
      m.fillStyle = "rgba(0,0,0,0.35)";
      m.fillRect(wx, wy + wh, ww, 4);
    }
  }
  // ground-floor darkening is not tiled; leave as is.

  const tm = finish(cm, true);
  const te = finish(ce, true);
  const tr = finish(cr, false);
  cache.set(key + "m", tm);
  cache.set(key + "e", te);
  cache.set(key + "r", tr);
  return { map: tm, emissiveMap: te, roughnessMap: tr };
}

/**
 * BoxGeometry whose UVs are in world units divided by `tile`, so textures keep
 * a constant physical scale regardless of box size.
 */
export function worldUVBox(w: number, h: number, d: number, tile: number): BoxGeometry {
  const g = new BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  // face order: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const idx = f * 4 + i;
      uv.setXY(idx, (uv.getX(idx) * dims[f][0]) / tile, (uv.getY(idx) * dims[f][1]) / tile);
    }
  }
  uv.needsUpdate = true;
  return g;
}
