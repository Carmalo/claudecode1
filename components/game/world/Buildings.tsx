"use client";

import { useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute } from "three";
import { buildings, type Building } from "@/lib/game/layout";
import { FACADE_TILE_H, FACADE_TILE_W, getConcrete, getFacade } from "@/lib/game/textures";

interface Buf {
  p: number[];
  n: number[];
  uv: number[];
  i: number[];
}

function quad(b: Buf, v: number[][], n: number[], uv: number[][]) {
  const base = b.p.length / 3;
  for (let k = 0; k < 4; k++) {
    b.p.push(v[k][0], v[k][1], v[k][2]);
    b.n.push(n[0], n[1], n[2]);
    b.uv.push(uv[k][0], uv[k][1]);
  }
  b.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function toGeometry(b: Buf) {
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(b.p, 3));
  g.setAttribute("normal", new Float32BufferAttribute(b.n, 3));
  g.setAttribute("uv", new Float32BufferAttribute(b.uv, 2));
  g.setIndex(b.i);
  g.computeBoundingSphere();
  return g;
}

/** Four walls, UVs in metres so windows tile every 3 m bay / 3.2 m floor. */
function walls(b: Buf, bd: Building, idx: number) {
  const hw = bd.w / 2, hd = bd.d / 2;
  // random bay/floor offsets (whole bays) so neighbours do not look identical
  const ou = ((idx * 7) % 4) * 3;
  const ov = ((idx * 5) % 4) * 3.2;
  const faces = [
    { n: [0, 1], r: [1, 0], half: hd, len: bd.w },
    { n: [1, 0], r: [0, -1], half: hw, len: bd.d },
    { n: [0, -1], r: [-1, 0], half: hd, len: bd.w },
    { n: [-1, 0], r: [0, 1], half: hw, len: bd.d },
  ];
  faces.forEach((f, k) => {
    const ax = bd.x + f.n[0] * f.half - f.r[0] * (f.len / 2);
    const az = bd.z + f.n[1] * f.half - f.r[1] * (f.len / 2);
    const bx = ax + f.r[0] * f.len;
    const bz = az + f.r[1] * f.len;
    const u0 = (ou + k * 3) / FACADE_TILE_W;
    const u1 = u0 + f.len / FACADE_TILE_W;
    const v0 = ov / FACADE_TILE_H;
    const v1 = v0 + bd.h / FACADE_TILE_H;
    quad(
      b,
      [[ax, 0, az], [bx, 0, bz], [bx, bd.h, bz], [ax, bd.h, az]],
      [f.n[0], 0, f.n[1]],
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]],
    );
  });
}

/** Roof cap plus a small rooftop plant box. */
function roof(b: Buf, bd: Building, idx: number) {
  const x0 = bd.x - bd.w / 2, x1 = bd.x + bd.w / 2;
  const z0 = bd.z - bd.d / 2, z1 = bd.z + bd.d / 2;
  const s = 1 / 4;
  quad(
    b,
    [[x0, bd.h, z0], [x0, bd.h, z1], [x1, bd.h, z1], [x1, bd.h, z0]],
    [0, 1, 0],
    [[x0 * s, z0 * s], [x0 * s, z1 * s], [x1 * s, z1 * s], [x1 * s, z0 * s]],
  );
  // plant box
  const sw = Math.min(6, bd.w * 0.3), sd = Math.min(6, bd.d * 0.3), sh = 2.2 + (idx % 3) * 0.6;
  const cx = bd.x + (((idx * 13) % 7) - 3) * (bd.w / 20);
  const cz = bd.z + (((idx * 11) % 7) - 3) * (bd.d / 20);
  const a0 = cx - sw / 2, a1 = cx + sw / 2, c0 = cz - sd / 2, c1 = cz + sd / 2;
  const y0 = bd.h, y1 = bd.h + sh;
  const uvq = (a: number, c: number) => [a * s, c * s];
  quad(b, [[a0, y1, c0], [a0, y1, c1], [a1, y1, c1], [a1, y1, c0]], [0, 1, 0], [uvq(a0, c0), uvq(a0, c1), uvq(a1, c1), uvq(a1, c0)]);
  quad(b, [[a0, y0, c1], [a1, y0, c1], [a1, y1, c1], [a0, y1, c1]], [0, 0, 1], [uvq(a0, y0), uvq(a1, y0), uvq(a1, y1), uvq(a0, y1)]);
  quad(b, [[a1, y0, c1], [a1, y0, c0], [a1, y1, c0], [a1, y1, c1]], [1, 0, 0], [uvq(c1, y0), uvq(c0, y0), uvq(c0, y1), uvq(c1, y1)]);
  quad(b, [[a1, y0, c0], [a0, y0, c0], [a0, y1, c0], [a1, y1, c0]], [0, 0, -1], [uvq(a1, y0), uvq(a0, y0), uvq(a0, y1), uvq(a1, y1)]);
  quad(b, [[a0, y0, c0], [a0, y0, c1], [a0, y1, c1], [a0, y1, c0]], [-1, 0, 0], [uvq(c0, y0), uvq(c1, y0), uvq(c1, y1), uvq(c0, y1)]);
}

export function Buildings() {
  const { facadeGeos, roofGeo, facadeTex, roofTex } = useMemo(() => {
    const bufs: Buf[] = [0, 1, 2].map(() => ({ p: [], n: [], uv: [], i: [] }));
    const roofBuf: Buf = { p: [], n: [], uv: [], i: [] };
    buildings.forEach((bd, idx) => {
      walls(bufs[bd.variant], bd, idx);
      roof(roofBuf, bd, idx);
    });
    return {
      facadeGeos: bufs.map(toGeometry),
      roofGeo: toGeometry(roofBuf),
      facadeTex: [getFacade(0), getFacade(1), getFacade(2)],
      roofTex: getConcrete(),
    };
  }, []);

  return (
    <group>
      {facadeGeos.map((geo, v) => (
        <mesh key={v} geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial
            map={facadeTex[v].map}
            roughnessMap={facadeTex[v].roughnessMap}
            roughness={1}
            metalness={v === 2 ? 0.45 : 0.05}
            emissive="#ffffff"
            emissiveMap={facadeTex[v].emissiveMap}
            emissiveIntensity={2.2}
          />
        </mesh>
      ))}
      <mesh geometry={roofGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={roofTex.map}
          roughnessMap={roofTex.roughnessMap}
          color="#7a7a78"
          roughness={1}
          metalness={0}
        />
      </mesh>
    </group>
  );
}
