"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  NormalBlending,
  Object3D,
  PointLight,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
  SphereGeometry,
  DynamicDrawUsage,
  type Texture,
} from "three";
import { fx, playerState, type FxEvent } from "@/lib/game/registry";

const TRACERS = 32;
const TRACER_LIFE = 0.09;
const FLASHES = 4;
const FLASH_LIFE = 0.05;
const FIREBALLS = 4;
const FIRE_LIFE = 0.6;

interface Particles {
  points: Points;
  n: number;
  pos: Float32Array;
  vel: Float32Array;
  col: Float32Array;
  age: Float32Array;
  life: Float32Array;
  grav: number;
  drag: number;
  grow: number;
  head: number;
}

function makeParticles(n: number, size: number, map: Texture, additive: boolean, grav: number, drag: number): Particles {
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  const geo = new BufferGeometry();
  const pa = new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage);
  const ca = new BufferAttribute(col, 4).setUsage(DynamicDrawUsage);
  geo.setAttribute("position", pa);
  geo.setAttribute("color", ca);
  const mat = new PointsMaterial({
    size,
    map,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    sizeAttenuation: true,
    blending: additive ? AdditiveBlending : NormalBlending,
    toneMapped: !additive,
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  const life = new Float32Array(n);
  life.fill(1);
  const age = new Float32Array(n);
  age.fill(1);
  return { points, n, pos, vel: new Float32Array(n * 3), col, age, life, grav, drag, grow: 0, head: 0 };
}

function emit(
  p: Particles,
  x: number, y: number, z: number,
  vx: number, vy: number, vz: number,
  r: number, g: number, b: number, a: number,
  life: number,
) {
  const i = p.head;
  p.head = (i + 1) % p.n;
  p.pos[i * 3] = x; p.pos[i * 3 + 1] = y; p.pos[i * 3 + 2] = z;
  p.vel[i * 3] = vx; p.vel[i * 3 + 1] = vy; p.vel[i * 3 + 2] = vz;
  p.col[i * 4] = r; p.col[i * 4 + 1] = g; p.col[i * 4 + 2] = b; p.col[i * 4 + 3] = a;
  p.age[i] = 0;
  p.life[i] = life;
}

function stepParticles(p: Particles, dt: number, baseAlpha: number) {
  const drag = Math.exp(-p.drag * dt);
  for (let i = 0; i < p.n; i++) {
    if (p.age[i] >= p.life[i]) {
      p.col[i * 4 + 3] = 0;
      continue;
    }
    p.age[i] += dt;
    const t = p.age[i] / p.life[i];
    if (t >= 1) {
      p.col[i * 4 + 3] = 0;
      continue;
    }
    const o = i * 3;
    p.vel[o + 1] -= p.grav * dt;
    p.vel[o] *= drag; p.vel[o + 1] *= drag; p.vel[o + 2] *= drag;
    p.pos[o] += p.vel[o] * dt;
    p.pos[o + 1] += p.vel[o + 1] * dt;
    p.pos[o + 2] += p.vel[o + 2] * dt;
    if (p.pos[o + 1] < 0.02 && p.grav > 0) {
      p.pos[o + 1] = 0.02;
      p.vel[o + 1] *= -0.3;
      p.vel[o] *= 0.6;
      p.vel[o + 2] *= 0.6;
    }
    p.col[i * 4 + 3] = baseAlpha * (1 - t);
  }
  (p.points.geometry.getAttribute("position") as BufferAttribute).needsUpdate = true;
  (p.points.geometry.getAttribute("color") as BufferAttribute).needsUpdate = true;
}

function softTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.35, "rgba(255,255,255,0.6)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(c);
  return t;
}

function createFx() {
  const map = softTexture();
  const group = new Group();

  // tracers: one instanced box, per-instance colour carries the fade
  const tGeo = new BoxGeometry(1, 1, 1);
  const tMat = new MeshBasicMaterial({
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const tracers = new InstancedMesh(tGeo, tMat, TRACERS);
  tracers.instanceMatrix.setUsage(DynamicDrawUsage);
  tracers.frustumCulled = false;
  const zero = new Color(0, 0, 0);
  for (let i = 0; i < TRACERS; i++) tracers.setColorAt(i, zero);
  group.add(tracers);

  const sparks = makeParticles(384, 0.07, map, true, 9.8, 0.6);
  const dust = makeParticles(96, 0.9, map, false, 0, 2.2);
  const smoke = makeParticles(64, 3.2, map, false, -0.6, 0.8);
  group.add(sparks.points, dust.points, smoke.points);

  // muzzle sprites
  const sprites: Sprite[] = [];
  for (let i = 0; i < FLASHES; i++) {
    const s = new Sprite(
      new SpriteMaterial({ map, color: "#ffb25a", blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }),
    );
    s.visible = false;
    group.add(s);
    sprites.push(s);
  }

  // fireballs
  const fGeo = new SphereGeometry(1, 16, 12);
  const fireballs: Mesh[] = [];
  for (let i = 0; i < FIREBALLS; i++) {
    const m = new Mesh(
      fGeo,
      new MeshBasicMaterial({ color: new Color(3, 1.2, 0.3), blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.visible = false;
    group.add(m);
    fireballs.push(m);
  }

  // lights are always mounted (intensity 0 when idle) so the light count never changes
  const muzzleLight = new PointLight("#ffb060", 0, 18, 2);
  const boomLight = new PointLight("#ff8030", 0, 70, 2);
  group.add(muzzleLight, boomLight);

  return {
    map, group, tracers, tGeo, tMat, sparks, dust, smoke, sprites, fireballs, fGeo, muzzleLight, boomLight,
    tFrom: new Float32Array(TRACERS * 3),
    tTo: new Float32Array(TRACERS * 3),
    tAge: new Float32Array(TRACERS).fill(1),
    tHostile: new Uint8Array(TRACERS),
    tHead: 0,
    sAge: new Float32Array(FLASHES).fill(1),
    sHead: 0,
    fAge: new Float32Array(FIREBALLS).fill(1),
    fHead: 0,
    mAge: 1,
    bAge: 1,
    dummy: new Object3D(),
    color: new Color(),
  };
}

type FxState = ReturnType<typeof createFx>;

function handle(f: FxState, e: FxEvent) {
  switch (e.type) {
    case "tracer": {
      const i = f.tHead;
      f.tHead = (i + 1) % TRACERS;
      f.tFrom[i * 3] = e.from.x; f.tFrom[i * 3 + 1] = e.from.y; f.tFrom[i * 3 + 2] = e.from.z;
      f.tTo[i * 3] = e.to.x; f.tTo[i * 3 + 1] = e.to.y; f.tTo[i * 3 + 2] = e.to.z;
      f.tAge[i] = 0;
      f.tHostile[i] = e.hostile ? 1 : 0;
      break;
    }
    case "muzzle": {
      f.mAge = 0;
      f.muzzleLight.position.copy(e.position).addScaledVector(e.direction, 0.8);
      const dx = e.position.x - playerState.eye.x;
      const dy = e.position.y - playerState.eye.y;
      const dz = e.position.z - playerState.eye.z;
      // first-person: the viewmodel draws its own flash, a sprite on the camera would blind the view
      if (dx * dx + dy * dy + dz * dz > 0.36) {
        const i = f.sHead;
        f.sHead = (i + 1) % FLASHES;
        f.sAge[i] = 0;
        f.sprites[i].position.copy(e.position).addScaledVector(e.direction, 0.9);
        f.sprites[i].visible = true;
      }
      break;
    }
    case "impact": {
      const { point: p, normal: n } = e;
      const enemy = e.surface === "enemy";
      const count = enemy ? 16 : 8;
      for (let k = 0; k < count; k++) {
        const s = 2 + Math.random() * (enemy ? 7 : 5);
        emit(
          f.sparks, p.x, p.y, p.z,
          n.x * s + (Math.random() - 0.5) * 4,
          n.y * s + (Math.random() - 0.5) * 4 + 1,
          n.z * s + (Math.random() - 0.5) * 4,
          enemy ? 3 : 2.5, enemy ? 1.8 : 1.6, enemy ? 0.6 : 0.5, 1,
          0.25 + Math.random() * 0.4,
        );
      }
      if (!enemy) {
        for (let k = 0; k < 3; k++) {
          emit(
            f.dust, p.x + n.x * 0.1, p.y + n.y * 0.1, p.z + n.z * 0.1,
            n.x * 0.8 + (Math.random() - 0.5) * 0.8, n.y * 0.8 + Math.random() * 0.6, n.z * 0.8 + (Math.random() - 0.5) * 0.8,
            0.55, 0.5, 0.45, 0.4, 0.5 + Math.random() * 0.4,
          );
        }
      }
      break;
    }
    case "explosion": {
      const p = e.point;
      const i = f.fHead;
      f.fHead = (i + 1) % FIREBALLS;
      f.fAge[i] = 0;
      f.fireballs[i].position.copy(p);
      f.fireballs[i].visible = true;
      f.bAge = 0;
      f.boomLight.position.copy(p);
      for (let k = 0; k < 40; k++) {
        const th = Math.random() * Math.PI * 2;
        const ph = Math.acos(Math.random() * 2 - 1);
        const s = 6 + Math.random() * 12;
        emit(
          f.sparks, p.x, p.y, p.z,
          Math.sin(ph) * Math.cos(th) * s, Math.abs(Math.cos(ph)) * s * 0.8 + 2, Math.sin(ph) * Math.sin(th) * s,
          3, 1.4 + Math.random(), 0.4, 1, 0.5 + Math.random() * 0.7,
        );
      }
      for (let k = 0; k < 10; k++) {
        emit(
          f.smoke, p.x + (Math.random() - 0.5) * 2, p.y + (Math.random() - 0.5), p.z + (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 3, 1 + Math.random() * 2, (Math.random() - 0.5) * 3,
          0.15, 0.15, 0.16, 0.55, 1.4 + Math.random() * 1.2,
        );
      }
      break;
    }
  }
}

export function FxLayer() {
  const scene = useThree((s) => s.scene);
  const ref = useRef<FxState | null>(null);

  useEffect(() => {
    const f = createFx();
    ref.current = f;
    scene.add(f.group);
    const off = fx.subscribe((e) => handle(f, e));
    return () => {
      off();
      scene.remove(f.group);
      ref.current = null;
      f.map.dispose();
      f.tGeo.dispose();
      f.tMat.dispose();
      f.fGeo.dispose();
      for (const p of [f.sparks, f.dust, f.smoke]) {
        p.points.geometry.dispose();
        (p.points.material as PointsMaterial).dispose();
      }
      f.sprites.forEach((s) => s.material.dispose());
      f.fireballs.forEach((m) => (m.material as MeshBasicMaterial).dispose());
      f.tracers.dispose();
    };
  }, [scene]);

  useFrame((_, rawDt) => {
    const f = ref.current;
    if (!f) return;
    const dt = Math.min(rawDt, 0.05);

    // tracers
    const d = f.dummy;
    const col = f.tracers.instanceColor!;
    for (let i = 0; i < TRACERS; i++) {
      const alive = f.tAge[i] < TRACER_LIFE;
      if (!alive) {
        if (f.tAge[i] === Infinity) continue;
        f.tAge[i] = Infinity; // mark as already cleared
        d.position.set(0, -1000, 0);
        d.scale.set(0, 0, 0);
        d.updateMatrix();
        f.tracers.setMatrixAt(i, d.matrix);
        continue;
      }
      f.tAge[i] += dt;
      const fade = Math.max(0, 1 - f.tAge[i] / TRACER_LIFE);
      const o = i * 3;
      const fx0 = f.tFrom[o], fy0 = f.tFrom[o + 1], fz0 = f.tFrom[o + 2];
      const tx = f.tTo[o], ty = f.tTo[o + 1], tz = f.tTo[o + 2];
      const len = Math.hypot(tx - fx0, ty - fy0, tz - fz0);
      d.position.set((fx0 + tx) / 2, (fy0 + ty) / 2, (fz0 + tz) / 2);
      d.lookAt(tx, ty, tz);
      const w = f.tHostile[i] ? 0.07 : 0.035;
      d.scale.set(w, w, Math.max(0.01, len));
      d.updateMatrix();
      f.tracers.setMatrixAt(i, d.matrix);
      if (f.tHostile[i]) col.setXYZ(i, 3 * fade, 0.7 * fade, 0.25 * fade);
      else col.setXYZ(i, 3 * fade, 2.4 * fade, 1.3 * fade);
    }
    f.tracers.instanceMatrix.needsUpdate = true;
    col.needsUpdate = true;

    // muzzle light + sprites
    f.mAge += dt;
    f.muzzleLight.intensity = f.mAge < FLASH_LIFE ? 250 * (1 - f.mAge / FLASH_LIFE) : 0;
    for (let i = 0; i < FLASHES; i++) {
      const s = f.sprites[i];
      if (!s.visible) continue;
      f.sAge[i] += dt;
      const t = f.sAge[i] / FLASH_LIFE;
      if (t >= 1) {
        s.visible = false;
        continue;
      }
      s.scale.setScalar(0.5 + Math.random() * 0.4);
      s.material.opacity = 1 - t;
    }

    // fireballs + light
    for (let i = 0; i < FIREBALLS; i++) {
      const m = f.fireballs[i];
      if (!m.visible) continue;
      f.fAge[i] += dt;
      const t = f.fAge[i] / FIRE_LIFE;
      if (t >= 1) {
        m.visible = false;
        continue;
      }
      m.scale.setScalar(0.4 + 4.2 * Math.sqrt(t));
      (m.material as MeshBasicMaterial).opacity = (1 - t) * (1 - t);
    }
    f.bAge += dt;
    f.boomLight.intensity = f.bAge < 0.5 ? 2500 * (1 - f.bAge / 0.5) ** 2 : 0;

    stepParticles(f.sparks, dt, 1);
    stepParticles(f.dust, dt, 0.4);
    stepParticles(f.smoke, dt, 0.5);
  });

  return null;
}
