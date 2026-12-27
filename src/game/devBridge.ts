import { devTeleportPlayer } from '../components/three/Player';
import { view } from './input';
import { combat, playerRuntime } from './runtime';
import { useGame } from './store';
import { vehicleRuntime } from './vehicles';

/**
 * Dev-only inspection bridge for automated smoke tests. It is only installed
 * by the Vite dev server and is completely absent from production builds.
 */
export function installDevBridge() {
  if (!import.meta.env.DEV) return;
  const bridge = {
    getState: () => useGame.getState(),
    setState: (partial: Record<string, unknown>) => useGame.setState(partial),
    teleport: (x: number, z: number) => devTeleportPlayer(x, z),
    teleportVehicle: (id: string, x: number, z: number, yaw?: number) => {
      const rt = vehicleRuntime[id];
      if (!rt) return;
      rt.x = x;
      rt.z = z;
      if (yaw !== undefined) rt.yaw = yaw;
      rt.speed = 0;
      rt.steer = 0;
    },
    player: playerRuntime,
    vehicles: vehicleRuntime,
    combat,
    view,
  };
  (window as unknown as { __PUNE_DEV__?: typeof bridge }).__PUNE_DEV__ = bridge;
}
