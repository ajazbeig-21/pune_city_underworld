/**
 * PUNE CITY : Underworld — city layout, buildings, props and collision data.
 * Everything in the world is original and generated procedurally in code.
 */

export type Vec2 = { x: number; z: number };
export type Side = 'north' | 'south' | 'east' | 'west';

export const SLAB_TOP = 0.16;
export const WORLD_BOUND = 117.5;
export const ROAD_HALF = 6;
export const ROAD_CENTERS = [-90, -30, 30, 90] as const;
export const BLOCK_RANGES = [
  [-118, -96],
  [-84, -36],
  [-24, 24],
  [36, 84],
  [96, 118],
] as const;

/** Capsule centre height when Ajaz is standing on a footpath slab. */
export const SPAWN = { x: 2, y: SLAB_TOP + 0.86, z: 11, yaw: Math.PI };
export const HERO_CAR_START = { x: 6, z: 25.65, yaw: -Math.PI / 2 };
export const KALE_POS = { x: -5.2, z: 0.6 };
export const CLAIM_POS = { x: -45, z: 52 };

export type BlockKind = 'plaza' | 'garden' | 'turf' | 'market' | 'city';

export interface Block {
  ix: number;
  iz: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
  w: number;
  d: number;
  kind: BlockKind;
  name: string;
}

const SPECIALS: Record<string, { kind: BlockKind; name: string }> = {
  '2,2': { kind: 'plaza', name: 'Shaniwar Plaza' },
  '3,1': { kind: 'garden', name: 'Sahyadri Garden' },
  '1,3': { kind: 'turf', name: 'Janta Maidan' },
  '1,1': { kind: 'market', name: 'Deccan Market' },
};

export const BLOCKS: Block[] = [];
for (let ix = 0; ix < 5; ix++) {
  for (let iz = 0; iz < 5; iz++) {
    const [minX, maxX] = BLOCK_RANGES[ix];
    const [minZ, maxZ] = BLOCK_RANGES[iz];
    const special = SPECIALS[`${ix},${iz}`];
    BLOCKS.push({
      ix,
      iz,
      minX,
      maxX,
      minZ,
      maxZ,
      cx: (minX + maxX) / 2,
      cz: (minZ + maxZ) / 2,
      w: maxX - minX,
      d: maxZ - minZ,
      kind: special?.kind ?? 'city',
      name: special?.name ?? 'City Block',
    });
  }
}

export function blockAt(x: number, z: number): Block | undefined {
  return BLOCKS.find((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
}

export function groundYAt(x: number, z: number): number {
  return blockAt(x, z) ? SLAB_TOP : 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(0x50_55_4e_45); // "PUNE"

const PALETTE = [
  { wall: '#b88a68', trim: '#7c5a44', name: 'sandstone' },
  { wall: '#cdbb9f', trim: '#8d7c66', name: 'cream' },
  { wall: '#7b6a90', trim: '#4d3f62', name: 'dusk violet' },
  { wall: '#5e807c', trim: '#3a5452', name: 'teal' },
  { wall: '#985f4c', trim: '#623528', name: 'terracotta' },
  { wall: '#727888', trim: '#424957', name: 'concrete' },
  { wall: '#b17e4f', trim: '#6f4c2c', name: 'ochre' },
  { wall: '#8d6e63', trim: '#5a4038', name: 'latte' },
];

export interface Building {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  floors: number;
  wall: string;
  trim: string;
  roof: string;
  style: number;
  sign?: string;
  signColor?: string;
  signSide?: Side;
  awning?: boolean;
  tank?: boolean;
  shopSide?: Side;
  seed: number;
}

function nearestRoadSide(b: { x: number; z: number }): Side {
  let rx: number = ROAD_CENTERS[0];
  let rz: number = ROAD_CENTERS[0];
  for (const rc of ROAD_CENTERS) {
    if (Math.abs(rc - b.x) < Math.abs(rx - b.x)) rx = rc;
    if (Math.abs(rc - b.z) < Math.abs(rz - b.z)) rz = rc;
  }
  const dx = Math.abs(rx - b.x);
  const dz = Math.abs(rz - b.z);
  if (dx < dz) return rx > b.x ? 'east' : 'west';
  return rz > b.z ? 'south' : 'north';
}

export const BUILDINGS: Building[] = [];

for (const block of BLOCKS) {
  if (block.kind !== 'city') continue;
  const isOuterX = block.ix === 0 || block.ix === 4;
  const isOuterZ = block.iz === 0 || block.iz === 4;
  const cols = isOuterX ? 1 : 2;
  const rows = isOuterZ ? 1 : 2;
  const lotW = block.w / cols;
  const lotD = block.d / rows;

  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const lotCx = block.minX + lotW * (c + 0.5);
      const lotCz = block.minZ + lotD * (r + 0.5);
      const marginX = isOuterX && !isOuterZ ? 3.0 : 2.7;
      const marginZ = isOuterZ && !isOuterX ? 3.0 : 2.7;
      const w = lotW - marginX * 2 - rng() * 0.5;
      const d = lotD - marginZ * 2 - rng() * 0.5;
      const x = lotCx + (rng() - 0.5) * 0.5;
      const z = lotCz + (rng() - 0.5) * 0.5;

      let floors: number;
      const isTower = block.ix === 2 && block.iz === 1 && c === 1 && r === 1;
      const isSecondTower = block.ix === 3 && block.iz === 3 && c === 0 && r === 0;
      if (isTower) floors = 15;
      else if (isSecondTower) floors = 12;
      else if (isOuterX || isOuterZ) floors = 3 + Math.floor(rng() * 4);
      else floors = 4 + Math.floor(rng() * 5);

      const h = floors * 3.15;
      const pal = PALETTE[Math.floor(rng() * PALETTE.length)];
      const roof = rng() > 0.5 ? '#2d2a38' : '#3a3342';
      const trim = rng() > 0.45 ? pal.trim : roof;

      const b: Building = {
        id: `b-${block.ix}-${block.iz}-${c}-${r}`,
        x,
        z,
        w,
        d,
        h,
        floors,
        wall: pal.wall,
        trim,
        roof,
        style: Math.floor(rng() * 3),
        seed: Math.floor(rng() * 1e9),
        tank: rng() > 0.45,
      };
      b.shopSide = nearestRoadSide(b);
      BUILDINGS.push(b);
    }
  }
}

// Give the skyline a couple of recognisable, original landmarks.
for (const b of BUILDINGS) {
  if (b.id === 'b-2-1-1-1') {
    b.wall = '#5e7f8f';
    b.trim = '#2d4450';
    b.roof = '#1e2c36';
    b.sign = 'PUNE TIMES';
    b.signColor = '#6fe9ff';
    b.signSide = 'south';
    b.awning = false;
    b.tank = false;
  }
  if (b.id === 'b-3-3-0-0') {
    b.wall = '#c9a15d';
    b.trim = '#6e5127';
    b.roof = '#3d2d1c';
    b.sign = 'SAHYADRI BANK';
    b.signColor = '#ffd23f';
    b.signSide = 'north';
    b.awning = true;
  }
}

const SIGN_TEXTS: { text: string; color: string }[] = [
  { text: 'HOTEL SHIVNERI', color: '#ff6fae' },
  { text: 'VADA PAV POINT', color: '#ffd23f' },
  { text: 'CYBER GARAGE', color: '#6fe9ff' },
  { text: 'MISAL HOUSE', color: '#ff9f43' },
  { text: 'LAKSHMI STORES', color: '#ffe27a' },
  { text: 'RAJDHANI TAILORS', color: '#ff6fae' },
  { text: 'SWARGATE TRAVELS', color: '#6fe9ff' },
  { text: 'DECCAN BOOKS', color: '#ffd23f' },
  { text: 'KATTA COFFEE', color: '#ff9f43' },
  { text: 'APNA BAZAAR', color: '#8dffb0' },
  { text: 'SHREE CINEMA', color: '#ff6fae' },
  { text: 'GURUJI ELECTRONICS', color: '#6fe9ff' },
  { text: 'PUNE MITRA', color: '#ffd23f' },
  { text: 'MORYA AUTO PARTS', color: '#ff9f43' },
];

// Spread neon signs across the city.
const signCandidates = BUILDINGS.filter((b) => !b.sign && BUILDINGS.indexOf(b) % 3 === 1);
signCandidates.forEach((b, i) => {
  const sign = SIGN_TEXTS[i % SIGN_TEXTS.length];
  b.sign = sign.text;
  b.signColor = sign.color;
  b.signSide = nearestRoadSide(b);
  b.awning = i % 4 !== 3;
});

/* ------------------------------------------------------------------ */
/* Collision                                                           */
/* ------------------------------------------------------------------ */

export interface StaticBox {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  y0: number;
  kind: 'building' | 'prop' | 'pillar';
}

export const MARKET_STALLS: { x: number; z: number; w: number; d: number; palette: number }[] = [];
const STALL_PALETTES = [0, 1, 2, 0, 2, 1];
[-68, -52].forEach((z, row) => {
  [-73, -62, -51].forEach((x, col) => {
    MARKET_STALLS.push({ x, z, w: 6, d: 3.4, palette: STALL_PALETTES[row * 3 + col] });
  });
});

export const CONTAINERS = [
  { id: 'c1', x: -70, z: 70, w: 7, d: 3, h: 2.9, color: '#8f3b2f' },
  { id: 'c2', x: -48, z: 74, w: 3, d: 7, h: 2.9, color: '#2f6c73' },
  { id: 'c3', x: -74, z: 53, w: 6, d: 3, h: 2.9, color: '#b88b2e' },
];

const EXTRA_BOXES: StaticBox[] = [
  { id: 'chai-stall', x: -9, z: -2, w: 5.4, d: 2.8, h: 3.2, y0: SLAB_TOP, kind: 'prop' },
  { id: 'fountain', x: 60, z: -60, w: 5.2, d: 5.2, h: 2.0, y0: SLAB_TOP, kind: 'prop' },
  ...MARKET_STALLS.map((s, i) => ({
    id: `stall-${i}`,
    x: s.x,
    z: s.z,
    w: s.w,
    d: s.d,
    h: 2.6,
    y0: SLAB_TOP,
    kind: 'prop' as const,
  })),
  ...CONTAINERS.map((c) => ({
    id: c.id,
    x: c.x,
    z: c.z,
    w: c.w,
    d: c.d,
    h: c.h,
    y0: SLAB_TOP,
    kind: 'prop' as const,
  })),
  // Gate pillars (plaza, market, garden, turf entrances).
  { id: 'gate-p1a', x: -6.2, z: 23.2, w: 0.6, d: 0.6, h: 5.0, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p1b', x: 6.2, z: 23.2, w: 0.6, d: 0.6, h: 5.0, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p2a', x: -66.5, z: -37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p2b', x: -53.5, z: -37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p3a', x: 54, z: -37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p3b', x: 66, z: -37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p4a', x: -66.5, z: 37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
  { id: 'gate-p4b', x: -53.5, z: 37.6, w: 0.6, d: 0.6, h: 5.2, y0: SLAB_TOP, kind: 'pillar' },
];

export const STATIC_BOXES: StaticBox[] = [
  ...BUILDINGS.map((b) => ({
    id: b.id,
    x: b.x,
    z: b.z,
    w: b.w,
    d: b.d,
    h: b.h,
    y0: SLAB_TOP,
    kind: 'building' as const,
  })),
  ...EXTRA_BOXES,
];

/** True when a point (with optional radius padding) lies inside a solid world box. */
export function isBlocked(x: number, z: number, margin = 0): boolean {
  for (const b of STATIC_BOXES) {
    if (
      x > b.x - b.w / 2 - margin &&
      x < b.x + b.w / 2 + margin &&
      z > b.z - b.d / 2 - margin &&
      z < b.z + b.d / 2 + margin
    ) {
      return true;
    }
  }
  return false;
}

/** True when a solid box would intersect a point at a given height. */
export function isBlockedAt(x: number, y: number, z: number, margin = 0): boolean {
  for (const b of STATIC_BOXES) {
    if (y > b.y0 + b.h + 0.15) continue;
    if (
      x > b.x - b.w / 2 - margin &&
      x < b.x + b.w / 2 + margin &&
      z > b.z - b.d / 2 - margin &&
      z < b.z + b.d / 2 + margin
    ) {
      return true;
    }
  }
  return false;
}

export function isInsideCity(x: number, z: number, margin = 0): boolean {
  return Math.abs(x) <= WORLD_BOUND - margin && Math.abs(z) <= WORLD_BOUND - margin;
}

/* ------------------------------------------------------------------ */
/* Windows                                                             */
/* ------------------------------------------------------------------ */

export interface WindowInst {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rotY: number;
  lit: boolean;
  color: string;
}

const WARM_WINDOW_COLORS = ['#ffd27a', '#ffbe5c', '#ffe7ad', '#ffc978'];
const COOL_WINDOW_COLORS = ['#8be9ff', '#9df2df', '#ff9fc7'];

export const WINDOW_INSTANCES: WindowInst[] = [];
const winRng = mulberry32(0x1234abcd);

for (const b of BUILDINGS) {
  const base = SLAB_TOP;
  const rowStart = base + 5.0;
  const rowEnd = base + b.h - 1.15;
  const faces: { side: Side; len: number }[] = [
    { side: 'south', len: b.w },
    { side: 'north', len: b.w },
    { side: 'east', len: b.d },
    { side: 'west', len: b.d },
  ];
  for (const face of faces) {
    const cols = Math.max(2, Math.floor(face.len / 2.75));
    const span = face.len - 2.6;
    const spacing = span / cols;
    const winW = Math.min(1.3, spacing * 0.56);
    const winH = 1.6;
    for (let y = rowStart; y <= rowEnd; y += 3.15) {
      for (let c = 0; c < cols; c++) {
        if (winRng() < 0.08) continue;
        const off = (c - (cols - 1) / 2) * spacing;
        let x = b.x;
        let z = b.z;
        let rotY = 0;
        if (face.side === 'south') {
          x += off;
          z += b.d / 2 + 0.035;
        } else if (face.side === 'north') {
          x += off;
          z -= b.d / 2 + 0.035;
          rotY = Math.PI;
        } else if (face.side === 'east') {
          x += b.w / 2 + 0.035;
          z += off;
          rotY = Math.PI / 2;
        } else {
          x -= b.w / 2 + 0.035;
          z += off;
          rotY = -Math.PI / 2;
        }
        const lit = winRng() < 0.52;
        const cool = winRng() < 0.14;
        const color = cool
          ? COOL_WINDOW_COLORS[Math.floor(winRng() * COOL_WINDOW_COLORS.length)]
          : WARM_WINDOW_COLORS[Math.floor(winRng() * WARM_WINDOW_COLORS.length)];
        WINDOW_INSTANCES.push({ x, y, z, w: winW, h: winH, rotY, lit, color });
      }
    }
  }
}

/* ------------------------------------------------------------------ */
/* Trees, lamps, pickups and mission props                             */
/* ------------------------------------------------------------------ */

export interface TreeDef {
  x: number;
  z: number;
  scale: number;
  tone: number;
}

export const TREES: TreeDef[] = [];
const treeRng = mulberry32(0x7ee5);

// Special places get hand-placed trees so they never sit on paths or stalls.
const SPECIAL_TREES: [number, number][] = [
  // Shaniwar Plaza
  [18.5, 17.5],
  [-17.5, 18],
  [18.5, -17.5],
  [-18.5, -18],
  // Sahyadri Garden
  [44, -76],
  [76, -44],
  [44, -46],
  [77, -77],
  [50, -78],
  [78, -64],
  [46, -58],
  [70, -76],
  // Deccan Market
  [-80.5, -42],
  [-40, -80.5],
  [-40, -42],
  // Janta Maidan
  [-80, 80],
  [-41.5, 60],
];
for (const [x, z] of SPECIAL_TREES) {
  TREES.push({ x, z, scale: 0.95 + treeRng() * 0.25, tone: Math.floor(treeRng() * 3) });
}

// One street tree per regular block, tucked into the pavement margin.
for (const block of BLOCKS) {
  if (block.kind !== 'city') continue;
  const edge = block.ix % 2 === 0 ? block.minX + 1.9 : block.maxX - 1.9;
  const along = block.cz + (treeRng() - 0.5) * (block.d - 14);
  const x = block.w > 30 ? edge : block.cx + (treeRng() - 0.5) * (block.w - 10);
  const z = block.d > 30 ? block.minZ + 1.9 : along;
  TREES.push({ x, z, scale: 0.85 + treeRng() * 0.25, tone: Math.floor(treeRng() * 3) });
}

export interface LampDef {
  x: number;
  z: number;
  armX: number;
  armZ: number;
}

export const LAMPS: LampDef[] = [];
for (const rx of ROAD_CENTERS) {
  for (const rz of ROAD_CENTERS) {
    // Two opposite corners of every intersection.
    for (const [sx, sz] of [
      [1, 1],
      [-1, -1],
    ] as const) {
      LAMPS.push({
        x: rx + sx * 7.15,
        z: rz + sz * 7.15,
        armX: -sx * 0.95,
        armZ: -sz * 0.95,
      });
    }
  }
}

export interface PickupDef {
  id: string;
  x: number;
  z: number;
  amount: number;
}

export const PICKUPS: PickupDef[] = [
  { id: 'p-plaza-1', x: 16.5, z: 16.5, amount: 500 },
  { id: 'p-plaza-2', x: -17, z: 18, amount: 500 },
  { id: 'p-plaza-3', x: -17, z: -17, amount: 500 },
  { id: 'p-garden-1', x: 55, z: -52, amount: 500 },
  { id: 'p-garden-2', x: 66.5, z: -68, amount: 500 },
  { id: 'p-garden-3', x: 48, z: -72, amount: 500 },
  { id: 'p-market-1', x: -79, z: -60, amount: 500 },
  { id: 'p-market-2', x: -60, z: -60, amount: 1000 },
  { id: 'p-market-3', x: -41, z: -60, amount: 500 },
  { id: 'p-turf-1', x: -80, z: 48, amount: 500 },
  { id: 'p-turf-2', x: -42, z: 80, amount: 500 },
  { id: 'p-turf-3', x: -80, z: 80, amount: 500 },
];

export const ENEMY_SPAWNS: { x: number; z: number; yaw: number }[] = [
  { x: -65, z: 59, yaw: 0.4 },
  { x: -54, z: 59, yaw: -0.4 },
  { x: -62, z: 67, yaw: 0.2 },
  { x: -53, z: 66, yaw: -0.2 },
];

/** Invisible perimeter walls; kept here so minimap/vehicle code can share them. */
export const BOUNDARY = 119.2;

export function districtAt(x: number, z: number): string {
  const block = blockAt(x, z);
  if (block && block.kind !== 'city') return block.name;

  let nearRoad: string | null = null;
  let best = 7.2;
  for (const rc of ROAD_CENTERS) {
    if (Math.abs(z - rc) < best) {
      best = Math.abs(z - rc);
      nearRoad =
        rc === -90
          ? 'Old Mumbai–Pune Road'
          : rc === -30
            ? 'Tilak Road'
            : rc === 30
              ? 'Laxmi Road'
              : 'Solapur Road';
    }
  }
  for (const rc of ROAD_CENTERS) {
    if (Math.abs(x - rc) < best) {
      best = Math.abs(x - rc);
      nearRoad =
        rc === -90 ? 'Karve Road' : rc === -30 ? 'FC Road' : rc === 30 ? 'JM Road' : 'Nagar Road';
    }
  }
  if (nearRoad) return nearRoad;

  if (x > 24 && z < -24) return 'Koregaon Park';
  if (x > 24 && z > 24) return 'Swargate';
  if (x < -24 && z < -24) return 'Deccan Gymkhana';
  if (x < -24 && z > 24) return 'Budhwar Peth';
  return 'Shaniwar Peth';
}

/** Road names used on the HUD when the player is standing on a road. */
export const CITY_TAGLINE = 'Rule the streets, Own the city';
