import { HERO_CAR_START, WORLD_BOUND, isBlocked, isInsideCity } from './city';
import { playerRuntime } from './runtime';

export type VehicleModel = 'sedan' | 'hatch' | 'muscle' | 'suv' | 'auto';
export type TrafficRouteId = 'inner' | 'outer';

export interface VehicleDef {
  id: string;
  name: string;
  model: VehicleModel;
  color: string;
  accent: string;
  kind: 'parked' | 'traffic';
  x: number;
  z: number;
  yaw: number;
  route?: TrafficRouteId;
  routeOffset?: number;
  cruise?: number;
}

export interface VehicleRT {
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steer: number;
  wheelSpin: number;
  s: number;
  isPlayer: boolean;
}

export const VEHICLE_DIMS: Record<VehicleModel, { halfLen: number; halfWid: number; wheelR: number }> = {
  sedan: { halfLen: 2.15, halfWid: 0.93, wheelR: 0.35 },
  hatch: { halfLen: 1.9, halfWid: 0.87, wheelR: 0.33 },
  muscle: { halfLen: 2.25, halfWid: 0.97, wheelR: 0.36 },
  suv: { halfLen: 2.3, halfWid: 0.98, wheelR: 0.41 },
  auto: { halfLen: 1.35, halfWid: 0.68, wheelR: 0.28 },
};

const PI = Math.PI;

/** Parked cars scattered around the city. The red muscle car is the hero car. */
export const PARKED_VEHICLES: VehicleDef[] = [
  {
    id: 'baler',
    name: 'Baler GT',
    model: 'muscle',
    color: '#d93a2b',
    accent: '#f4efe4',
    kind: 'parked',
    x: HERO_CAR_START.x,
    z: HERO_CAR_START.z,
    yaw: HERO_CAR_START.yaw,
  },
  { id: 'p-hatch-teal', name: 'Kite 5', model: 'hatch', color: '#2b9aa0', accent: '#e8f4f2', kind: 'parked', x: 22, z: 25.8, yaw: 0.5 * PI },
  { id: 'p-sedan-cream', name: 'Peshwa 300', model: 'sedan', color: '#d8c39a', accent: '#4a3b2a', kind: 'parked', x: 25.7, z: -8, yaw: 0 },
  { id: 'p-suv-graphite', name: 'Sahyadri XL', model: 'suv', color: '#343946', accent: '#c9ced8', kind: 'parked', x: 34.4, z: 12, yaw: 0 },
  { id: 'p-auto-green', name: 'Rickshaw No. 7', model: 'auto', color: '#e0b52c', accent: '#1f6b43', kind: 'parked', x: -25.7, z: 14, yaw: PI },
  { id: 'p-muscle-plum', name: 'Deccan Demon', model: 'muscle', color: '#6d3aa0', accent: '#ffd23f', kind: 'parked', x: 40, z: 85.7, yaw: -0.5 * PI },
  { id: 'p-sedan-gold', name: 'Peshwa 300', model: 'sedan', color: '#d49b2f', accent: '#2c2418', kind: 'parked', x: -94.4, z: -45, yaw: PI },
  { id: 'p-hatch-coral', name: 'Kite 5', model: 'hatch', color: '#e0604a', accent: '#fff1df', kind: 'parked', x: -94.4, z: 12, yaw: PI },
  { id: 'p-suv-white', name: 'Sahyadri XL', model: 'suv', color: '#d9d6cc', accent: '#2f323b', kind: 'parked', x: 40, z: 94.4, yaw: -0.5 * PI },
  { id: 'p-auto-yellow', name: 'Rickshaw No. 12', model: 'auto', color: '#e8c235', accent: '#1c1c1c', kind: 'parked', x: -40, z: 85.6, yaw: 0.5 * PI },
  { id: 'p-sedan-blue', name: 'Peshwa 300', model: 'sedan', color: '#3b5f9e', accent: '#d8e6ff', kind: 'parked', x: 85.6, z: -40, yaw: PI },
  { id: 'p-muscle-ink', name: 'Deccan Demon', model: 'muscle', color: '#1f2430', accent: '#e5417a', kind: 'parked', x: -40, z: -94.4, yaw: 0.5 * PI },
];

/** Background traffic that loops around the inner and outer road rings. */
export const TRAFFIC_VEHICLES: VehicleDef[] = [
  { id: 't-sedan-aqua', name: 'Traffic', model: 'sedan', color: '#3f93a8', accent: '#dcecf1', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'inner', routeOffset: 0, cruise: 8.6 },
  { id: 't-hatch-sun', name: 'Traffic', model: 'hatch', color: '#e0b22e', accent: '#2f2a22', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'inner', routeOffset: 78, cruise: 7.8 },
  { id: 't-auto-green', name: 'Traffic', model: 'auto', color: '#e2b72d', accent: '#1e6c44', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'inner', routeOffset: 156, cruise: 6.8 },
  { id: 't-suv-ink', name: 'Traffic', model: 'suv', color: '#2b2f3a', accent: '#c9ced8', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'outer', routeOffset: 0, cruise: 11.2 },
  { id: 't-sedan-pearl', name: 'Traffic', model: 'sedan', color: '#d7d2c6', accent: '#3a3a44', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'outer', routeOffset: 178, cruise: 10.4 },
  { id: 't-hatch-rose', name: 'Traffic', model: 'hatch', color: '#d3547b', accent: '#fbe6ee', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'outer', routeOffset: 356, cruise: 10.9 },
  { id: 't-auto-saffron', name: 'Traffic', model: 'auto', color: '#e8c235', accent: '#1c1c1c', kind: 'traffic', x: 0, z: 0, yaw: 0, route: 'outer', routeOffset: 534, cruise: 8.2 },
];

export const VEHICLES: VehicleDef[] = [...PARKED_VEHICLES, ...TRAFFIC_VEHICLES];
export const VEHICLE_BY_ID: Record<string, VehicleDef> = Object.fromEntries(
  VEHICLES.map((v) => [v.id, v]),
);

/* ------------------------------------------------------------------ */
/* Traffic routes                                                      */
/* ------------------------------------------------------------------ */

type Route = { x: number; z: number }[];

function buildLoop(half: number, lane: number, chamfer: number): Route {
  const o = half + lane;
  const c = half - chamfer;
  return [
    { x: o, z: -c },
    { x: o, z: c },
    { x: c, z: o },
    { x: -c, z: o },
    { x: -o, z: c },
    { x: -o, z: -c },
    { x: -c, z: -o },
    { x: c, z: -o },
  ];
}

const ROUTES: Record<TrafficRouteId, Route> = {
  inner: buildLoop(30, 1.8, 2.6),
  outer: buildLoop(90, 1.8, 3.0),
};

interface RouteData {
  points: Route;
  segLen: number[];
  cum: number[];
  total: number;
}

const ROUTE_DATA: Record<TrafficRouteId, RouteData> = (() => {
  const result = {} as Record<TrafficRouteId, RouteData>;
  (Object.keys(ROUTES) as TrafficRouteId[]).forEach((id) => {
    const pts = ROUTES[id];
    const segLen: number[] = [];
    const cum: number[] = [0];
    let total = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      segLen.push(len);
      total += len;
      cum.push(total);
    }
    result[id] = { points: pts, segLen, cum, total };
  });
  return result;
})();

export function routeLength(id: TrafficRouteId): number {
  return ROUTE_DATA[id].total;
}

export function sampleRoute(id: TrafficRouteId, s: number): { x: number; z: number; dx: number; dz: number } {
  const data = ROUTE_DATA[id];
  let d = s % data.total;
  if (d < 0) d += data.total;
  let i = 0;
  while (i < data.segLen.length - 1 && d > data.cum[i + 1]) i++;
  const a = data.points[i];
  const b = data.points[(i + 1) % data.points.length];
  const t = (d - data.cum[i]) / data.segLen[i];
  const dx = (b.x - a.x) / data.segLen[i];
  const dz = (b.z - a.z) / data.segLen[i];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx, dz };
}

/* ------------------------------------------------------------------ */
/* Runtime registry                                                    */
/* ------------------------------------------------------------------ */

export const vehicleRuntime: Record<string, VehicleRT> = {};

for (const def of VEHICLES) {
  const rt: VehicleRT = {
    x: def.x,
    z: def.z,
    yaw: def.yaw,
    speed: 0,
    steer: 0,
    wheelSpin: 0,
    s: def.routeOffset ?? 0,
    isPlayer: false,
  };
  if (def.kind === 'traffic' && def.route) {
    const sample = sampleRoute(def.route, def.routeOffset ?? 0);
    rt.x = sample.x;
    rt.z = sample.z;
    rt.yaw = Math.atan2(sample.dx, sample.dz);
    rt.speed = (def.cruise ?? 9) * 0.85;
  }
  vehicleRuntime[def.id] = rt;
}

export function nearestParkedVehicle(
  x: number,
  z: number,
  maxDist = 3.7,
): { def: VehicleDef; rt: VehicleRT; dist: number } | null {
  let best: { def: VehicleDef; rt: VehicleRT; dist: number } | null = null;
  for (const def of PARKED_VEHICLES) {
    const rt = vehicleRuntime[def.id];
    const d = Math.hypot(rt.x - x, rt.z - z);
    const reach = def.model === 'auto' ? 2.9 : maxDist;
    if (d < reach && (!best || d < best.dist)) best = { def, rt, dist: d };
  }
  return best;
}

export function nearestVehicleTo(x: number, z: number, excludeId?: string, maxDist = 3): string | null {
  let bestId: string | null = null;
  let bestD = maxDist;
  for (const def of VEHICLES) {
    if (def.id === excludeId) continue;
    const rt = vehicleRuntime[def.id];
    const d = Math.hypot(rt.x - x, rt.z - z);
    if (d < bestD) {
      bestD = d;
      bestId = def.id;
    }
  }
  return bestId;
}

/** Test the four corners of a vehicle footprint against city colliders. */
export function vehicleHitsWorld(id: string, x: number, z: number, yaw: number): boolean {
  const def = VEHICLE_BY_ID[id];
  const dims = VEHICLE_DIMS[def.model];
  const pad = 0.02;
  const cos = Math.cos(yaw);
  const sin = Math.sin(yaw);
  for (const lx of [-dims.halfWid + pad, dims.halfWid - pad]) {
    for (const lz of [-dims.halfLen + pad, dims.halfLen - pad]) {
      const wx = x + lx * cos + lz * sin;
      const wz = z - lx * sin + lz * cos;
      if (!isInsideCity(wx, wz, 0.6)) return true;
      if (isBlocked(wx, wz, 0.02)) return true;
    }
  }
  return false;
}

/** Finds a safe spot to place Ajaz when he leaves a vehicle. */
export function findExitSpot(id: string): { x: number; z: number } {
  const def = VEHICLE_BY_ID[id];
  const dims = VEHICLE_DIMS[def.model];
  const rt = vehicleRuntime[id];
  const cos = Math.cos(rt.yaw);
  const sin = Math.sin(rt.yaw);
  // local +X is the left side of the car (driver's side).
  const leftX = cos;
  const leftZ = -sin;
  const fwdX = sin;
  const fwdZ = cos;
  const side = dims.halfWid + 1.15;
  const front = dims.halfLen + 1.0;
  const candidates = [
    { x: rt.x + leftX * side, z: rt.z + leftZ * side },
    { x: rt.x - leftX * side, z: rt.z - leftZ * side },
    { x: rt.x - fwdX * front, z: rt.z - fwdZ * front },
    { x: rt.x + fwdX * front, z: rt.z + fwdZ * front },
  ];
  for (const c of candidates) {
    if (isInsideCity(c.x, c.z, 2) && !isBlocked(c.x, c.z, 0.45)) return c;
  }
  return { x: rt.x, z: rt.z };
}

export function isNearBounds(x: number, z: number, margin = 2): boolean {
  return Math.abs(x) > WORLD_BOUND - margin || Math.abs(z) > WORLD_BOUND - margin;
}

/** Auto drivers slow down if the player is standing in front of them. */
export function trafficObstacleAhead(x: number, z: number, dx: number, dz: number): boolean {
  const px = playerRuntime.x - x;
  const pz = playerRuntime.z - z;
  const dist = Math.hypot(px, pz);
  if (dist > 6.2) return false;
  const ahead = px * dx + pz * dz;
  return ahead > 0.4 && ahead < 6.2 && Math.abs(px * dz - pz * dx) < 1.7;
}
