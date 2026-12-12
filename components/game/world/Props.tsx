"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  type PointLight,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { parkedCars, streetlights } from "@/lib/game/layout";
import { playerState } from "@/lib/game/registry";

const LAMP_Y = 7.9;
const ARM = 2;
const NUM_LIGHTS = 8;
const LAMP_COLOR = "#ffc27a";

const lampPos = streetlights.map((s) => ({
  x: s.x + Math.sin(s.rotY) * ARM,
  z: s.z + Math.cos(s.rotY) * ARM,
}));

function makeInstanced(
  geo: ConstructorParameters<typeof InstancedMesh>[0],
  mat: ConstructorParameters<typeof InstancedMesh>[1],
  count: number,
  shadows: boolean,
) {
  const m = new InstancedMesh(geo, mat, count);
  m.castShadow = shadows;
  m.receiveShadow = true;
  m.frustumCulled = false;
  return m;
}

function buildStreetlights() {
  const pole = new CylinderGeometry(0.07, 0.11, LAMP_Y, 8);
  pole.translate(0, LAMP_Y / 2, 0);
  const arm = new BoxGeometry(0.08, 0.08, ARM + 0.2);
  arm.translate(0, LAMP_Y, ARM / 2);
  const body = mergeGeometries([pole, arm])!;
  const head = new BoxGeometry(0.55, 0.12, 0.32);
  head.translate(0, LAMP_Y - 0.1, ARM);

  const poles = makeInstanced(body, new MeshStandardMaterial({ color: "#2b2f33", roughness: 0.5, metalness: 0.8 }), streetlights.length, true);
  const lamps = makeInstanced(
    head,
    new MeshStandardMaterial({ color: "#222", emissive: LAMP_COLOR, emissiveIntensity: 6, roughness: 0.4 }),
    streetlights.length,
    false,
  );
  const o = new Object3D();
  streetlights.forEach((s, i) => {
    o.position.set(s.x, 0, s.z);
    o.rotation.set(0, s.rotY, 0);
    o.updateMatrix();
    poles.setMatrixAt(i, o.matrix);
    lamps.setMatrixAt(i, o.matrix);
  });
  return { poles, lamps };
}

function buildCars() {
  const n = parkedCars.length;
  const bodyGeo = new BoxGeometry(1.8, 0.55, 4.4);
  bodyGeo.translate(0, 0.58, 0);
  const cabinGeo = new BoxGeometry(1.55, 0.5, 2.2);
  cabinGeo.translate(0, 1.1, -0.2);
  const wheelGeo = new CylinderGeometry(0.33, 0.33, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);

  const body = makeInstanced(
    bodyGeo,
    new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.35, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.08 }),
    n,
    true,
  );
  const cabin = makeInstanced(
    cabinGeo,
    new MeshPhysicalMaterial({ color: "#0b1118", roughness: 0.08, metalness: 0.9, clearcoat: 1 }),
    n,
    true,
  );
  const wheels = makeInstanced(wheelGeo, new MeshStandardMaterial({ color: "#111", roughness: 0.9 }), n * 4, false);

  const o = new Object3D();
  const w = new Matrix4();
  const local = new Object3D();
  parkedCars.forEach((c, i) => {
    o.position.set(c.x, 0, c.z);
    o.rotation.set(0, c.rotY, 0);
    o.updateMatrix();
    body.setMatrixAt(i, o.matrix);
    cabin.setMatrixAt(i, o.matrix);
    body.setColorAt(i, new Color(c.color));
    let k = 0;
    for (const sx of [-0.88, 0.88]) {
      for (const sz of [-1.4, 1.4]) {
        local.position.set(sx, 0.33, sz);
        local.updateMatrix();
        w.multiplyMatrices(o.matrix, local.matrix);
        wheels.setMatrixAt(i * 4 + k++, w);
      }
    }
  });
  return { body, cabin, wheels };
}

export function Props() {
  const lights = useRef<(PointLight | null)[]>([]);
  const timer = useRef(1);
  const lampRefs = useMemo(() => buildStreetlights(), []);
  const carRefs = useMemo(() => buildCars(), []);
  const orderRef = useRef(lampPos.map((_, i) => i));

  useFrame((_, dt) => {
    timer.current += dt;
    if (timer.current < 0.25) return;
    timer.current = 0;
    const order = orderRef.current;
    const px = playerState.position.x, pz = playerState.position.z;
    // partial selection of the nearest NUM_LIGHTS lamps
    const d = (i: number) => (lampPos[i].x - px) ** 2 + (lampPos[i].z - pz) ** 2;
    for (let k = 0; k < NUM_LIGHTS; k++) {
      let best = k;
      for (let i = k + 1; i < order.length; i++) if (d(order[i]) < d(order[best])) best = i;
      const t = order[k];
      order[k] = order[best];
      order[best] = t;
      lights.current[k]?.position.set(lampPos[order[k]].x, LAMP_Y - 0.4, lampPos[order[k]].z);
    }
  });

  return (
    <group>
      <primitive object={lampRefs.poles as Mesh} />
      <primitive object={lampRefs.lamps as Mesh} />
      <primitive object={carRefs.body as Mesh} />
      <primitive object={carRefs.cabin as Mesh} />
      <primitive object={carRefs.wheels as Mesh} />
      {Array.from({ length: NUM_LIGHTS }, (_, i) => (
        <pointLight
          key={i}
          ref={(l) => {
            lights.current[i] = l;
          }}
          position={[0, -50, 0]}
          color={LAMP_COLOR}
          intensity={180}
          distance={34}
          decay={2}
        />
      ))}
    </group>
  );
}
