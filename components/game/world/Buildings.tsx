"use client";

import { useEffect, useMemo } from "react";
import { MeshStandardMaterial } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { buildings } from "@/lib/game/layout";
import { FACADE_TILE, getFacadeTextures, getRoofTexture, worldUVBox } from "@/lib/game/textures";

const GROUND = 0.15;
const SPEC = [
  { metalness: 0.05, env: 0.8 },
  { metalness: 0.0, env: 0.5 },
  { metalness: 0.6, env: 1.4 },
];

export function Buildings() {
  const { walls, roofs, mats, roofMat } = useMemo(() => {
    const walls: BufferGeometry[] = [];
    const roofParts: BufferGeometry[] = [];
    for (let v = 0; v < 3; v++) {
      const list: BufferGeometry[] = [];
      for (const b of buildings) {
        if (b.variant !== v) continue;
        // Offset the texture per building so repeats are less obvious.
        const g = worldUVBox(b.w, b.h, b.d, FACADE_TILE);
        const ox = ((b.x * 0.137) % 1 + 1) % 1;
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + ox);
        g.translate(b.x, GROUND + b.h / 2, b.z);
        list.push(g);
      }
      walls.push(list.length ? mergeGeometries(list, false) : worldUVBox(0.01, 0.01, 0.01, 1));
      list.forEach((g) => g.dispose());
    }
    for (const b of buildings) {
      // roof slab + parapet-ish rim + rooftop units
      const slab = worldUVBox(b.w + 0.4, 0.5, b.d + 0.4, 6);
      slab.translate(b.x, GROUND + b.h + 0.25, b.z);
      roofParts.push(slab);
      const n = 1 + ((Math.abs(b.x * 7 + b.z * 13) | 0) % 3);
      for (let k = 0; k < n; k++) {
        const s = 1.5 + ((Math.abs(b.x + k * 31) | 0) % 30) / 10;
        const px = b.x + (((k * 0.37 + 0.2) % 0.7) - 0.35) * (b.w - 4);
        const pz = b.z + (((k * 0.53 + 0.1) % 0.7) - 0.35) * (b.d - 4);
        const u = worldUVBox(s * 1.4, s * 0.8, s, 3);
        u.translate(px, GROUND + b.h + 0.5 + s * 0.4, pz);
        roofParts.push(u);
      }
    }
    const roofs = mergeGeometries(roofParts, false);
    roofParts.forEach((g) => g.dispose());

    const mats = [0, 1, 2].map((v) => {
      const t = getFacadeTextures(v as 0 | 1 | 2);
      const s = SPEC[v];
      return new MeshStandardMaterial({
        map: t.map,
        roughnessMap: t.roughnessMap,
        roughness: 1,
        metalness: s.metalness,
        emissive: "#ffffff",
        emissiveMap: t.emissiveMap,
        emissiveIntensity: 1.6,
        envMapIntensity: s.env,
      });
    });
    const roofMat = new MeshStandardMaterial({ map: getRoofTexture(), roughness: 0.95, metalness: 0.0, color: "#9a9a9a" });
    return { walls, roofs, mats, roofMat };
  }, []);

  useEffect(
    () => () => {
      walls.forEach((g) => g.dispose());
      roofs.dispose();
      mats.forEach((m) => m.dispose());
      roofMat.dispose();
    },
    [walls, roofs, mats, roofMat],
  );

  return (
    <group>
      {walls.map((g, i) => (
        <mesh key={i} geometry={g} material={mats[i]} castShadow receiveShadow />
      ))}
      <mesh geometry={roofs} material={roofMat} castShadow receiveShadow />
    </group>
  );
}
