"use client";

import { useEffect, useMemo } from "react";
import { MeshStandardMaterial, PlaneGeometry } from "three";
import type { BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CITY, CITY_HALF } from "@/lib/game/constants";
import { getAsphaltTexture, getSidewalkTexture, worldUVBox } from "@/lib/game/textures";

const PITCH = CITY.BLOCK + CITY.ROAD;
const roadCenter = (j: number) => -CITY_HALF + CITY.ROAD / 2 + j * PITCH;
const blockCenter = (i: number) => -CITY_HALF + CITY.ROAD + CITY.BLOCK / 2 + i * PITCH;

function flat(w: number, d: number, x: number, z: number, y: number): BufferGeometry {
  const g = new PlaneGeometry(w, d);
  g.rotateX(-Math.PI / 2);
  g.translate(x, y, z);
  return g;
}

export function Streets() {
  const data = useMemo(() => {
    const size = CITY_HALF * 2;
    const asphalt = new PlaneGeometry(size, size);
    asphalt.rotateX(-Math.PI / 2);
    const au = asphalt.attributes.uv;
    for (let i = 0; i < au.count; i++) au.setXY(i, au.getX(i) * (size / 6), au.getY(i) * (size / 6));

    const outer = new PlaneGeometry(4000, 4000);
    outer.rotateX(-Math.PI / 2);
    outer.translate(0, -0.02, 0);
    const ou = outer.attributes.uv;
    for (let i = 0; i < ou.count; i++) ou.setXY(i, ou.getX(i) * 400, ou.getY(i) * 400);

    const slabs: BufferGeometry[] = [];
    for (let i = 0; i < CITY.GRID; i++)
      for (let j = 0; j < CITY.GRID; j++) {
        const g = worldUVBox(CITY.BLOCK, 0.15, CITY.BLOCK, 4);
        g.translate(blockCenter(i), 0.075, blockCenter(j));
        slabs.push(g);
      }
    const sidewalk = mergeGeometries(slabs, false);
    slabs.forEach((g) => g.dispose());

    // markings
    const white: BufferGeometry[] = [];
    const yellow: BufferGeometry[] = [];
    const Y = 0.012;
    const half = CITY.ROAD / 2;
    const inter = (k: number) => roadCenter(k);
    for (let r = 0; r <= CITY.GRID; r++) {
      const c = roadCenter(r);
      // dashed/double center line, broken at intersections
      const start = -CITY_HALF;
      const end = CITY_HALF;
      for (let a = start; a < end; a += 6) {
        const mid = a + 1.5;
        let near = false;
        for (let k = 0; k <= CITY.GRID; k++) if (Math.abs(mid - inter(k)) < half + 4.5) near = true;
        if (near) continue;
        // along x on road r (z = c) and along z on road r (x = c)
        yellow.push(flat(3, 0.14, mid, c - 0.18, Y), flat(3, 0.14, mid, c + 0.18, Y));
        yellow.push(flat(0.14, 3, c - 0.18, mid, Y), flat(0.14, 3, c + 0.18, mid, Y));
        // lane edge lines
        white.push(flat(3, 0.12, mid, c - half + 0.5, Y), flat(3, 0.12, mid, c + half - 0.5, Y));
        white.push(flat(0.12, 3, c - half + 0.5, mid, Y), flat(0.12, 3, c + half - 0.5, mid, Y));
      }
    }
    // crosswalks: at each intersection, on each arm leading to another intersection
    for (let i = 0; i <= CITY.GRID; i++)
      for (let j = 0; j <= CITY.GRID; j++) {
        const cx = roadCenter(i);
        const cz = roadCenter(j);
        const arms: [number, number][] = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ];
        for (const [dx, dz] of arms) {
          if (i + dx < 0 || i + dx > CITY.GRID || j + dz < 0 || j + dz > CITY.GRID) continue;
          const ax = cx + dx * (half + 1.6);
          const az = cz + dz * (half + 1.6);
          for (let s = -half + 1; s <= half - 0.9; s += 1.1) {
            if (dx !== 0) white.push(flat(2.6, 0.55, ax, cz + s, Y));
            else white.push(flat(0.55, 2.6, cx + s, az, Y));
          }
          // stop line
          if (dx !== 0) white.push(flat(0.4, half - 0.3, cx + dx * (half + 4), cz - dx * (half / 2), Y));
          else white.push(flat(half - 0.3, 0.4, cx + dz * (half / 2), cz + dz * (half + 4), Y));
        }
      }
    const whiteGeo = mergeGeometries(white, false);
    const yellowGeo = mergeGeometries(yellow, false);
    [...white, ...yellow].forEach((g) => g.dispose());

    const asphaltMat = new MeshStandardMaterial({ map: getAsphaltTexture(), roughness: 0.92, metalness: 0, envMapIntensity: 0.5 });
    const outerMat = new MeshStandardMaterial({ map: getAsphaltTexture(), color: "#6a6358", roughness: 1 });
    const sideMat = new MeshStandardMaterial({ map: getSidewalkTexture(), roughness: 0.9, metalness: 0 });
    const whiteMat = new MeshStandardMaterial({ color: "#d8d8d2", roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const yellowMat = new MeshStandardMaterial({ color: "#d9a920", roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return { asphalt, outer, sidewalk, whiteGeo, yellowGeo, asphaltMat, outerMat, sideMat, whiteMat, yellowMat };
  }, []);

  useEffect(
    () => () => {
      Object.values(data).forEach((o) => (o as { dispose(): void }).dispose());
    },
    [data],
  );

  return (
    <group>
      <mesh geometry={data.outer} material={data.outerMat} receiveShadow />
      <mesh geometry={data.asphalt} material={data.asphaltMat} receiveShadow />
      <mesh geometry={data.sidewalk} material={data.sideMat} castShadow receiveShadow />
      <mesh geometry={data.whiteGeo} material={data.whiteMat} receiveShadow />
      <mesh geometry={data.yellowGeo} material={data.yellowMat} receiveShadow />
    </group>
  );
}
