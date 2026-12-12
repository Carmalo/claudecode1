import { CanvasTexture, LinearSRGBColorSpace, RepeatWrapping, SRGBColorSpace } from "three";

/** One facade texture tile covers 4 bays x 4 floors. */
export const FACADE_TILE_W = 12;
export const FACADE_TILE_H = 12.8;

export interface PbrTextures {
  map: CanvasTexture;
  roughnessMap: CanvasTexture;
  emissiveMap?: CanvasTexture;
}

function rng(seed: number) {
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
  const ctx = c.getContext("2d")!;
  return { c, ctx };
}

function tex(c: HTMLCanvasElement, srgb: boolean) {
  const t = new CanvasTexture(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Add per-pixel monochrome noise on top of whatever is drawn. */
function speckle(ctx: CanvasRenderingContext2D, size: number, amount: number, r: () => number) {
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

let asphalt: PbrTextures | null = null;
/** 8 m tile. */
export function getAsphalt(): PbrTextures {
  if (asphalt) return asphalt;
  const S = 512;
  const r = rng(11);
  const a = canvas(S);
  a.ctx.fillStyle = "#2b2c2f";
  a.ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 40; i++) {
    a.ctx.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "90,90,95"},${0.04 + r() * 0.06})`;
    a.ctx.beginPath();
    a.ctx.ellipse(r() * S, r() * S, 20 + r() * 60, 10 + r() * 40, r() * 3, 0, Math.PI * 2);
    a.ctx.fill();
  }
  a.ctx.strokeStyle = "rgba(0,0,0,0.5)";
  for (let i = 0; i < 6; i++) {
    a.ctx.lineWidth = 1 + r();
    a.ctx.beginPath();
    let x = r() * S, y = r() * S;
    a.ctx.moveTo(x, y);
    for (let k = 0; k < 6; k++) a.ctx.lineTo((x += (r() - 0.5) * 60), (y += (r() - 0.5) * 60));
    a.ctx.stroke();
  }
  speckle(a.ctx, S, 38, r);
  const b = canvas(S);
  b.ctx.fillStyle = "rgb(225,225,225)";
  b.ctx.fillRect(0, 0, S, S);
  speckle(b.ctx, S, 40, r);
  asphalt = { map: tex(a.c, true), roughnessMap: tex(b.c, false) };
  return asphalt;
}

let concrete: PbrTextures | null = null;
/** 4 m tile with 2x2 slabs. Also used for roofs. */
export function getConcrete(): PbrTextures {
  if (concrete) return concrete;
  const S = 512;
  const r = rng(23);
  const a = canvas(S);
  a.ctx.fillStyle = "#8d8c87";
  a.ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 30; i++) {
    a.ctx.fillStyle = `rgba(${r() < 0.5 ? "40,40,40" : "200,200,195"},${0.04 + r() * 0.05})`;
    a.ctx.fillRect(r() * S, r() * S, 30 + r() * 120, 30 + r() * 120);
  }
  speckle(a.ctx, S, 26, r);
  a.ctx.strokeStyle = "rgba(30,30,30,0.7)";
  a.ctx.lineWidth = 3;
  a.ctx.strokeRect(0, 0, S, S);
  a.ctx.beginPath();
  a.ctx.moveTo(S / 2, 0);
  a.ctx.lineTo(S / 2, S);
  a.ctx.moveTo(0, S / 2);
  a.ctx.lineTo(S, S / 2);
  a.ctx.stroke();
  const b = canvas(S);
  b.ctx.fillStyle = "rgb(210,210,210)";
  b.ctx.fillRect(0, 0, S, S);
  speckle(b.ctx, S, 40, r);
  concrete = { map: tex(a.c, true), roughnessMap: tex(b.c, false) };
  return concrete;
}

const LIT = ["#ffd9a0", "#ffe6bf", "#ffc880", "#d6e6ff", "#fff1d6"];
const facades: (PbrTextures | undefined)[] = [];

/** 512 px tile = 4 bays x 4 floors (128 px per window cell). */
export function getFacade(variant: 0 | 1 | 2): PbrTextures {
  const cached = facades[variant];
  if (cached) return cached;
  const S = 512, N = 4, C = S / N;
  const r = rng(100 + variant);
  const a = canvas(S); // albedo
  const e = canvas(S); // emissive
  const m = canvas(S); // roughness
  const wallRough = variant === 2 ? 70 : 220;

  a.ctx.fillStyle = variant === 0 ? "#80838a" : variant === 1 ? "#8c5142" : "#1c2c3d";
  a.ctx.fillRect(0, 0, S, S);
  e.ctx.fillStyle = "#000";
  e.ctx.fillRect(0, 0, S, S);
  m.ctx.fillStyle = `rgb(${wallRough},${wallRough},${wallRough})`;
  m.ctx.fillRect(0, 0, S, S);

  if (variant === 1) {
    // brick courses
    a.ctx.strokeStyle = "rgba(40,25,20,0.55)";
    a.ctx.lineWidth = 1;
    for (let y = 0; y < S; y += 8) {
      a.ctx.beginPath();
      a.ctx.moveTo(0, y);
      a.ctx.lineTo(S, y);
      a.ctx.stroke();
      for (let x = ((y / 8) % 2) * 12; x < S; x += 24) {
        a.ctx.beginPath();
        a.ctx.moveTo(x, y);
        a.ctx.lineTo(x, y + 8);
        a.ctx.stroke();
      }
    }
  }

  for (let fy = 0; fy < N; fy++) {
    for (let fx = 0; fx < N; fx++) {
      const x0 = fx * C, y0 = fy * C;
      // window rect inside the cell
      let wx = x0 + 22, wy = y0 + 20, ww = C - 44, wh = C - 52;
      if (variant === 0) { wx = x0 + 6; ww = C - 12; wy = y0 + 30; wh = C - 62; }
      if (variant === 2) { wx = x0 + 5; ww = C - 10; wy = y0 + 4; wh = C - 8; }

      const lit = r() < 0.38;
      // frame / sill
      a.ctx.fillStyle = variant === 2 ? "#0f1218" : "#b9b6ad";
      a.ctx.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);
      // glass albedo with a slight sky gradient
      const g = a.ctx.createLinearGradient(0, wy, 0, wy + wh);
      g.addColorStop(0, variant === 2 ? "#3b5a78" : "#2c3b4d");
      g.addColorStop(1, variant === 2 ? "#18283a" : "#10161f");
      a.ctx.fillStyle = g;
      a.ctx.fillRect(wx, wy, ww, wh);
      if (variant !== 2) {
        a.ctx.fillStyle = "#b9b6ad";
        a.ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); // mullion
        a.ctx.fillStyle = "#6f6c66";
        a.ctx.fillRect(wx - 5, wy + wh + 3, ww + 10, 4); // sill
      }
      // glass roughness (low)
      m.ctx.fillStyle = "rgb(25,25,25)";
      m.ctx.fillRect(wx, wy, ww, wh);

      if (lit) {
        const col = LIT[Math.floor(r() * LIT.length)];
        e.ctx.fillStyle = col;
        e.ctx.globalAlpha = 0.55 + r() * 0.45;
        const half = r() < 0.3; // curtain drawn over part of the window
        e.ctx.fillRect(wx, wy, half ? ww * (0.35 + r() * 0.4) : ww, wh);
        e.ctx.globalAlpha = 1;
      }
    }
  }
  speckle(a.ctx, S, 22, r);

  const t = {
    map: tex(a.c, true),
    emissiveMap: tex(e.c, true),
    roughnessMap: tex(m.c, false),
  };
  facades[variant] = t;
  return t;
}
