import { useState } from 'react';
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier';
import {
  BLOCKS,
  BOUNDARY,
  SLAB_TOP,
  STATIC_BOXES,
} from '../../game/city';
import { useGame } from '../../game/store';
import { THEME_PALETTES } from '../../game/themes';
import CameraRig from './CameraRig';
import City from './City';
import Landmarks from './Landmarks';
import MissionMarker from './MissionMarker';
import MissionSystem from './MissionSystem';
import Pedestrians from './Pedestrians';
import Pickups from './Pickups';
import Player from './Player';
import Sky from './Sky';
import Vehicles from './Vehicles';
import WorldLighting from './WorldLighting';

const WorldColliders = () => (
  <RigidBody type="fixed" colliders={false} name="world">
    {/* ground */}
    <CuboidCollider args={[140, 0.5, 140]} position={[0, -0.5, 0]} friction={0.8} />
    {/* raised footpath slabs */}
    {BLOCKS.map((b) => (
      <CuboidCollider
        key={`slab-${b.ix}-${b.iz}`}
        args={[b.w / 2, SLAB_TOP / 2, b.d / 2]}
        position={[b.cx, SLAB_TOP / 2, b.cz]}
        friction={0.7}
      />
    ))}
    {/* buildings, stalls, containers and gates */}
    {STATIC_BOXES.map((b) => (
      <CuboidCollider
        key={b.id}
        args={[b.w / 2, b.h / 2, b.d / 2]}
        position={[b.x, b.y0 + b.h / 2, b.z]}
        friction={0.25}
      />
    ))}
    {/* invisible city-limits walls */}
    <CuboidCollider args={[0.5, 7, 130]} position={[BOUNDARY + 0.5, 6, 0]} />
    <CuboidCollider args={[0.5, 7, 130]} position={[-(BOUNDARY + 0.5), 6, 0]} />
    <CuboidCollider args={[130, 7, 0.5]} position={[0, 6, BOUNDARY + 0.5]} />
    <CuboidCollider args={[130, 7, 0.5]} position={[0, 6, -(BOUNDARY + 0.5)]} />
  </RigidBody>
);

const Scene = () => {
  const theme = useGame((s) => s.theme);
  // Stable initial fog arguments; WorldLighting cross-fades fog & lights live.
  const [initialFog] = useState(() => {
    const pal = THEME_PALETTES[useGame.getState().theme];
    return { color: pal.fogColor, density: pal.fogDensity };
  });

  return (
    <>
      <fogExp2 attach="fog" args={[initialFog.color, initialFog.density]} />

      <Sky theme={theme} />
      <WorldLighting theme={theme} />

      <Physics gravity={[0, -22, 0]} timeStep="vary">
        <WorldColliders />
        <Player />
      </Physics>

      <City theme={theme} />
      <Landmarks />
      <Vehicles theme={theme} />
      <Pedestrians />
      <Pickups />
      <MissionMarker />
      <MissionSystem />
      <CameraRig />
    </>
  );
};

export default Scene;
