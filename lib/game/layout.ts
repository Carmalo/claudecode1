import { Vector3 } from "three";
import { CITY, CITY_HALF } from "./constants";

export interface Building {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  variant: 0 | 1 | 2;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PITCH = CITY.BLOCK + CITY.ROAD;
const blockCenter = (i: number) => -CITY_HALF + CITY.ROAD + CITY.BLOCK / 2 + i * PITCH;
const roadCenter = (j: number) => -CITY_HALF + CITY.ROAD / 2 + j * PITCH;

const rng = mulberry32(CITY.SEED);
const rand = (a: number, b: number) => a + rng() * (b - a);

function makeHeight(): number {
  // mostly mid-rise, some towers up to 90 m
  return rng() < 0.2 ? rand(55, 90) : rand(12, 50);
}

export const buildings: Building[] = [];
export const streetlights: { x: number; z: number; rotY: number }[] = [];
// rotY 0 = car long axis along +Z; +/-PI/2 = along X
export const parkedCars: { x: number; z: number; rotY: number; color: string }[] = [];
export const spawnPoints: Vector3[] = [];

const GAP = 2;
const USABLE = CITY.BLOCK - CITY.SIDEWALK * 2; // 38

for (let bi = 0; bi < CITY.GRID; bi++) {
  for (let bj = 0; bj < CITY.GRID; bj++) {
    const cx = blockCenter(bi);
    const cz = blockCenter(bj);
    const half = USABLE / 2;
    const count = 1 + Math.floor(rng() * 3);
    const add = (x0: number, x1: number, z0: number, z1: number) => {
      buildings.push({
        x: (x0 + x1) / 2,
        z: (z0 + z1) / 2,
        w: x1 - x0,
        d: z1 - z0,
        h: makeHeight(),
        variant: Math.floor(rng() * 3) as 0 | 1 | 2,
      });
    };
    const x0 = cx - half, x1 = cx + half, z0 = cz - half, z1 = cz + half;
    if (count === 1) {
      add(x0, x1, z0, z1);
    } else {
      const alongX = rng() < 0.5;
      const split = rand(0.4, 0.6);
      if (alongX) {
        const s = x0 + (x1 - x0) * split;
        add(x0, s - GAP / 2, z0, z1);
        if (count === 2) add(s + GAP / 2, x1, z0, z1);
        else {
          const m = z0 + (z1 - z0) * rand(0.4, 0.6);
          add(s + GAP / 2, x1, z0, m - GAP / 2);
          add(s + GAP / 2, x1, m + GAP / 2, z1);
        }
      } else {
        const s = z0 + (z1 - z0) * split;
        add(x0, x1, z0, s - GAP / 2);
        if (count === 2) add(x0, x1, s + GAP / 2, z1);
        else {
          const m = x0 + (x1 - x0) * rand(0.4, 0.6);
          add(x0, m - GAP / 2, s + GAP / 2, z1);
          add(m + GAP / 2, x1, s + GAP / 2, z1);
        }
      }
    }

    // streetlights: one per block side, on the sidewalk edge facing the road
    const e = CITY.BLOCK / 2 - 0.8;
    const off = rand(-12, 12);
    streetlights.push({ x: cx + off, z: cz - e, rotY: Math.atan2(0, -1) });
    streetlights.push({ x: cx - off, z: cz + e, rotY: 0 });
    streetlights.push({ x: cx - e, z: cz + off, rotY: -Math.PI / 2 });
    streetlights.push({ x: cx + e, z: cz - off, rotY: Math.PI / 2 });
  }
}

// parked cars along the curbs of every road, only on the stretch beside blocks
const colors = ["#1b1f26", "#8a8d92", "#7a1d1d", "#d8d8d4", "#1e3a5f", "#2f4a3a", "#c9a227"];
for (let j = 0; j <= CITY.GRID; j++) {
  const rc = roadCenter(j);
  const lane = CITY.ROAD / 2 - 2.2;
  for (let b = 0; b < CITY.GRID; b++) {
    const bc = blockCenter(b);
    for (const side of [-1, 1]) {
      if (rng() < 0.45) continue;
      const along = bc + rand(-14, 14);
      // road running along X (z = rc)
      parkedCars.push({ x: along, z: rc + side * lane, rotY: Math.PI / 2, color: colors[Math.floor(rng() * colors.length)] });
    }
    for (const side of [-1, 1]) {
      if (rng() < 0.45) continue;
      const along = bc + rand(-14, 14);
      // road running along Z (x = rc)
      parkedCars.push({ x: rc + side * lane, z: along, rotY: 0, color: colors[Math.floor(rng() * colors.length)] });
    }
  }
}

// spawn points on the outer ring roads
{
  const edge = roadCenter(0);
  const far = roadCenter(CITY.GRID);
  for (let b = 0; b < CITY.GRID; b++) {
    const c = blockCenter(b);
    spawnPoints.push(new Vector3(c, 0, edge), new Vector3(c, 0, far), new Vector3(edge, 0, c), new Vector3(far, 0, c));
  }
}

const LIM = CITY_HALF - 1;

export function collideCircle(pos: Vector3, r: number): void {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of buildings) {
      const hw = b.w / 2, hd = b.d / 2;
      const dx = pos.x - b.x;
      const dz = pos.z - b.z;
      const cx = Math.max(-hw, Math.min(hw, dx));
      const cz = Math.max(-hd, Math.min(hd, dz));
      const ox = dx - cx;
      const oz = dz - cz;
      const d2 = ox * ox + oz * oz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-10) {
        const d = Math.sqrt(d2);
        const push = (r - d) / d;
        pos.x += ox * push;
        pos.z += oz * push;
      } else {
        // center inside the box: push out along the shallowest axis
        const px = hw - Math.abs(dx);
        const pz = hd - Math.abs(dz);
        if (px < pz) pos.x = b.x + Math.sign(dx || 1) * (hw + r);
        else pos.z = b.z + Math.sign(dz || 1) * (hd + r);
      }
    }
  }
  pos.x = Math.max(-LIM, Math.min(LIM, pos.x));
  pos.z = Math.max(-LIM, Math.min(LIM, pos.z));
}

export function raycastBuildings(
  origin: Vector3,
  dir: Vector3,
  max: number,
): { distance: number; point: Vector3; normal: Vector3 } | null {
  let best = max;
  let nx = 0, ny = 0, nz = 0;
  let found = false;

  // ground plane y = 0
  if (dir.y < -1e-8 && origin.y > 0) {
    const t = -origin.y / dir.y;
    if (t >= 0 && t < best) {
      best = t;
      nx = 0; ny = 1; nz = 0;
      found = true;
    }
  }

  const o = [origin.x, origin.y, origin.z];
  const d = [dir.x, dir.y, dir.z];
  for (const b of buildings) {
    const mn = [b.x - b.w / 2, 0, b.z - b.d / 2];
    const mx = [b.x + b.w / 2, b.h, b.z + b.d / 2];
    let tmin = 0;
    let tmax = best;
    let axis = -1;
    let sign = 0;
    let hit = true;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) {
        if (o[a] < mn[a] || o[a] > mx[a]) { hit = false; break; }
        continue;
      }
      let t1 = (mn[a] - o[a]) / d[a];
      let t2 = (mx[a] - o[a]) / d[a];
      let s = -1; // entering through min face -> normal points -axis
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; s = 1; }
      if (t1 > tmin) { tmin = t1; axis = a; sign = s; }
      if (t2 < tmax) tmax = t2;
      if (tmin > tmax) { hit = false; break; }
    }
    if (!hit || axis < 0 || tmin >= best) continue;
    best = tmin;
    nx = axis === 0 ? sign : 0;
    ny = axis === 1 ? sign : 0;
    nz = axis === 2 ? sign : 0;
    found = true;
  }

  if (!found) return null;
  return {
    distance: best,
    point: new Vector3(origin.x + dir.x * best, origin.y + dir.y * best, origin.z + dir.z * best),
    normal: new Vector3(nx, ny, nz),
  };
}

const _dir = new Vector3();
export function lineOfSight(a: Vector3, b: Vector3): boolean {
  _dir.subVectors(b, a);
  const len = _dir.length();
  if (len < 1e-6) return true;
  _dir.divideScalar(len);
  return raycastBuildings(a, _dir, len) === null;
}
