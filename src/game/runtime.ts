import { SPAWN, SLAB_TOP } from './city';

/**
 * High-frequency gameplay state shared between physics components.
 * Anything that changes every frame lives here (or in vehicleRuntime) so React
 * never has to re-render for it.
 */
export const playerRuntime = {
  x: SPAWN.x,
  z: SPAWN.z,
  feetY: SLAB_TOP,
  yaw: SPAWN.yaw,
  speed: 0,
  moving: false,
  sprinting: false,
};

export interface EnemyHandle {
  id: string;
  getPos: () => { x: number; z: number };
  isAlive: () => boolean;
  isHostile: () => boolean;
  hit: (damage: number, fromX: number, fromZ: number) => boolean;
}

export const combat = {
  enemies: [] as EnemyHandle[],
};
