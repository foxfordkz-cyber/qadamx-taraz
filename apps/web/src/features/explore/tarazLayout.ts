import type { Vec3, VenueAsset } from "./types";

/**
 * Schematic layout of the 3D Taraz map. Nothing here is a survey: the street grid,
 * blocks, trees and the places of the venues are invented so the three venue models
 * can be shown side by side. The UI says so next to the map.
 */
export const MAP_HALF = 100;
/** Street centre lines, the same on both axes. */
export const STREETS = [-60, 0, 60] as const;
export const streetWidth = (c: number) => (c === 0 ? 10 : 7);
/** Venue models keep their relative size: one model unit becomes this many map units. */
export const MODEL_SCALE = 0.21;
export const PARK = { x: 30, z: -30 };
export const POND = { x: 33, z: -27, r: 10 };
const PLOT_PADDING = 3;
const SLAB = 0.6;

const KNOWN: Record<string, [number, number]> = {
  mart: [-30, -30],
  "auyl-bereke": [-30, 30],
  kaikarmet: [30, 30],
};
// A venue the manifest does not know yet gets a corner block, never the park.
const SPARE: [number, number][] = [
  [-80, -80],
  [80, 80],
  [-80, 80],
  [80, -80],
];

export interface Placement {
  slug: string;
  x: number;
  z: number;
  /** Footprint and height on the map, in map units. */
  w: number;
  d: number;
  h: number;
  /** Group transform of the model: scale and position of its origin. */
  scale: number;
  origin: Vec3;
  slab: number;
  /** Label anchor above the roof. */
  top: Vec3;
}

export function placeVenues(
  venues: { slug: string; asset?: VenueAsset }[],
): Placement[] {
  let spare = 0;
  return venues.map((v) => {
    const slot = KNOWN[v.slug] ?? SPARE[spare++ % SPARE.length];
    const [x, z] = slot;
    const a = v.asset;
    const s = MODEL_SCALE;
    const w = a ? (a.bounds_max[0] - a.bounds_min[0]) * s : 20;
    const d = a ? (a.bounds_max[2] - a.bounds_min[2]) * s : 20;
    const h = a ? (a.bounds_max[1] - a.bounds_min[1]) * s : 8;
    const cx = a ? ((a.bounds_max[0] + a.bounds_min[0]) / 2) * s : 0;
    const cz = a ? ((a.bounds_max[2] + a.bounds_min[2]) / 2) * s : 0;
    const floor = a ? a.bounds_min[1] * s : 0;
    return {
      slug: v.slug,
      x,
      z,
      w,
      d,
      h,
      scale: s,
      origin: [x - cx, SLAB - floor, z - cz],
      slab: SLAB,
      top: [x, h + SLAB + 5, z],
    };
  });
}

/** Deterministic pseudo-random numbers, so the city looks the same on every visit. */
export function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Block {
  x: number;
  z: number;
  w: number;
  d: number;
}

const EDGES = [-MAP_HALF, ...STREETS, MAP_HALF];
const span = (i: number) => {
  const lo = EDGES[i] + (i === 0 ? 4 : streetWidth(EDGES[i]) / 2 + 2);
  const hi =
    EDGES[i + 1] -
    (i === EDGES.length - 2 ? 4 : streetWidth(EDGES[i + 1]) / 2 + 2);
  return { c: (lo + hi) / 2, size: hi - lo };
};

export const BLOCKS: Block[] = EDGES.slice(0, -1).flatMap((_, i) =>
  EDGES.slice(0, -1).map((__, j) => {
    const a = span(i),
      b = span(j);
    return { x: a.c, z: b.c, w: a.size, d: b.size };
  }),
);

const inside = (b: Block, x: number, z: number) =>
  Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2;

export interface Box {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  lit?: boolean;
}

/** Filler houses in every block that holds no venue and is not the park. */
export function cityBuildings(placements: Placement[]): Box[] {
  const rnd = random(11);
  const out: Box[] = [];
  for (const b of BLOCKS) {
    if (inside(b, PARK.x, PARK.z)) continue;
    if (placements.some((p) => inside(b, p.x, p.z))) continue;
    const nx = Math.max(1, Math.floor((b.w + 3) / 15));
    const nz = Math.max(1, Math.floor((b.d + 3) / 15));
    const cw = b.w / nx,
      cd = b.d / nz;
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        if (rnd() < 0.12) continue; // a gap now and then: courtyards
        const x = b.x - b.w / 2 + cw * (i + 0.5);
        const z = b.z - b.d / 2 + cd * (j + 0.5);
        const near = 1 - Math.min(1, Math.hypot(x, z) / 140);
        const h = 4 + rnd() * 9 + near * 12;
        out.push({
          x,
          y: h / 2,
          z,
          sx: cw - 3 - rnd() * 2,
          sy: h,
          sz: cd - 3 - rnd() * 2,
          lit: rnd() < 0.55,
        });
      }
  }
  return out;
}

export interface Tree {
  x: number;
  z: number;
  s: number;
}

const nearCrossing = (t: number) =>
  STREETS.some((c) => Math.abs(t - c) < streetWidth(c) / 2 + 4);

export function cityTrees(placements: Placement[]): Tree[] {
  const rnd = random(23);
  const out: Tree[] = [];
  const blocked = (x: number, z: number) =>
    placements.some(
      (p) =>
        Math.abs(x - p.x) < p.w / 2 + PLOT_PADDING + 2 &&
        Math.abs(z - p.z) < p.d / 2 + PLOT_PADDING + 2,
    ) || Math.hypot(x - POND.x, z - POND.z) < POND.r + 2;
  // Rows along both sides of every street.
  for (const c of STREETS)
    for (let t = -94; t <= 94; t += 9) {
      if (nearCrossing(t)) continue;
      for (const side of [-1, 1]) {
        const off = c + side * (streetWidth(c) / 2 + 1.4);
        for (const [x, z] of [
          [off, t],
          [t, off],
        ] as const)
          if (!blocked(x, z)) out.push({ x, z, s: 0.8 + rnd() * 0.45 });
      }
    }
  // The park: a loose grove around the pond.
  const park = BLOCKS.find((b) => inside(b, PARK.x, PARK.z));
  if (park)
    for (let i = 0; i < 40 && out.length < 400; i++) {
      const x = park.x + (rnd() - 0.5) * (park.w - 4);
      const z = park.z + (rnd() - 0.5) * (park.d - 4);
      if (!blocked(x, z)) out.push({ x, z, s: 0.9 + rnd() * 0.7 });
    }
  return out;
}

export interface Car {
  axis: "x" | "z";
  street: number;
  lane: number;
  dir: 1 | -1;
  speed: number;
  phase: number;
}

export function cityCars(count = 12): Car[] {
  const rnd = random(5);
  return Array.from({ length: count }, (_, i) => {
    const street = STREETS[i % STREETS.length];
    const dir = rnd() < 0.5 ? 1 : -1;
    return {
      axis: i % 2 ? "x" : "z",
      street,
      lane: dir * (streetWidth(street) / 4),
      dir,
      speed: 7 + rnd() * 7,
      phase: rnd() * MAP_HALF * 2,
    } as Car;
  });
}

/** Position and heading of a car after `t` seconds; it loops along its street. */
export function carAt(car: Car, t: number) {
  const len = MAP_HALF * 2 - 6;
  const u = (((car.phase + car.dir * car.speed * t) % len) + len) % len;
  const along = -len / 2 + u;
  const across = car.street + car.lane;
  return car.axis === "x"
    ? { x: along, z: across, ry: car.dir > 0 ? 0 : Math.PI }
    : { x: across, z: along, ry: car.dir > 0 ? -Math.PI / 2 : Math.PI / 2 };
}

export interface Lamp {
  x: number;
  z: number;
}

export function cityLamps(): Lamp[] {
  const out: Lamp[] = [];
  for (const c of STREETS)
    for (let t = -90; t <= 90; t += 15) {
      if (nearCrossing(t)) continue;
      const side = (t / 15) % 2 === 0 ? 1 : -1;
      const off = c + side * (streetWidth(c) / 2 + 0.6);
      out.push({ x: off, z: t }, { x: t, z: off });
    }
  return out;
}
