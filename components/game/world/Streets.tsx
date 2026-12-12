"use client";

import { useMemo } from "react";
import { BoxGeometry, BufferGeometry, PlaneGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CITY, CITY_HALF } from "@/lib/game/constants";
import { getAsphalt, getConcrete } from "@/lib/game/textures";

const PITCH = CITY.BLOCK + CITY.ROAD;
const blockCenter = (i: number) => -CITY_HALF + CITY.ROAD + CITY.BLOCK / 2 + i * PITCH;
const roadCenter = (j: number) => -CITY_HALF + CITY.ROAD / 2 + j * PITCH;

function scaleUv(g: BufferGeometry, su: number, sv: number) {
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return g;
}

function buildMarkings() {
  const parts: BufferGeometry[] = [];
  const Y = 0.03;
  const flat = (w: number, d: number, x: number, z: number) => {
    const g = new PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(x, Y, z);
    parts.push(g);
  };
  const half = CITY.ROAD / 2;
  for (let j = 0; j <= CITY.GRID; j++) {
    const rc = roadCenter(j);
    for (let b = 0; b < CITY.GRID; b++) {
      const bc = blockCenter(b);
      const start = bc - CITY.BLOCK / 2; // segment between two intersections
      // dashed centre line (skip 5 m next to crosswalks)
      for (let t = 6; t + 3 <= CITY.BLOCK - 6; t += 6) {
        flat(3, 0.18, start + t + 1.5, rc); // road along X
        flat(0.18, 3, rc, start + t + 1.5); // road along Z
      }
      // zebra crossings on both ends of each segment
      for (const e of [start + 2.5, start + CITY.BLOCK - 2.5]) {
        for (let s = -half + 1.2; s < half - 0.5; s += 1.3) {
          flat(3, 0.6, e, rc + s); // road along X, stripes parallel to traffic
          flat(0.6, 3, rc + s, e); // road along Z
        }
      }
    }
  }
  return mergeGeometries(parts)!;
}

export function Streets() {
  const { ground, sidewalks, markings, asphalt, concrete } = useMemo(() => {
    const size = CITY_HALF * 2 + 900;
    const ground = scaleUv(new PlaneGeometry(size, size), size / 8, size / 8);
    ground.rotateX(-Math.PI / 2);

    const slabs: BufferGeometry[] = [];
    for (let i = 0; i < CITY.GRID; i++) {
      for (let j = 0; j < CITY.GRID; j++) {
        const g = scaleUv(new BoxGeometry(CITY.BLOCK, 0.15, CITY.BLOCK), CITY.BLOCK / 4, CITY.BLOCK / 4);
        g.translate(blockCenter(i), 0.075, blockCenter(j));
        slabs.push(g);
      }
    }
    return {
      ground,
      sidewalks: mergeGeometries(slabs)!,
      markings: buildMarkings(),
      asphalt: getAsphalt(),
      concrete: getConcrete(),
    };
  }, []);

  return (
    <group>
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial map={asphalt.map} roughnessMap={asphalt.roughnessMap} roughness={1} metalness={0} />
      </mesh>
      <mesh geometry={sidewalks} receiveShadow castShadow>
        <meshStandardMaterial map={concrete.map} roughnessMap={concrete.roughnessMap} roughness={1} metalness={0} />
      </mesh>
      <mesh geometry={markings} receiveShadow>
        <meshStandardMaterial color="#cfcfc4" roughness={0.7} metalness={0} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
    </group>
  );
}
