import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PICKUPS, SLAB_TOP } from '../../game/city';
import type { PickupDef } from '../../game/city';
import { getGlowTexture } from '../../game/textures';
import { useGame } from '../../game/store';

const PI = Math.PI;

const Pickup = ({ pickup, index }: { pickup: PickupDef; index: number }) => {
  const collected = useGame((s) => s.pickups.includes(pickup.id));
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.position.y = SLAB_TOP + 1.0 + Math.sin(t * 2.1 + index * 1.4) * 0.13;
    g.rotation.y = t * 1.25 + index;
    g.rotation.z = Math.sin(t * 1.7 + index) * 0.12;
  });

  if (collected) return null;

  return (
    <group ref={groupRef} position={[pickup.x, SLAB_TOP + 1.0, pickup.z]}>
      {/* rolled bundle of notes */}
      <mesh rotation-z={PI / 2} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.46, 14]} />
        <meshStandardMaterial
          color="#3fae6a"
          roughness={0.5}
          metalness={0.1}
          emissive="#124a28"
          emissiveIntensity={0.55}
        />
      </mesh>
      <mesh rotation-z={PI / 2}>
        <cylinderGeometry args={[0.205, 0.205, 0.11, 14]} />
        <meshStandardMaterial color="#ffe08a" roughness={0.35} metalness={0.35} />
      </mesh>
      <mesh rotation-z={PI / 2} position-x={-0.14}>
        <cylinderGeometry args={[0.198, 0.198, 0.035, 14]} />
        <meshStandardMaterial color="#1d6f45" roughness={0.55} />
      </mesh>
      <mesh rotation-z={PI / 2} position-x={0.14}>
        <cylinderGeometry args={[0.198, 0.198, 0.035, 14]} />
        <meshStandardMaterial color="#1d6f45" roughness={0.55} />
      </mesh>
      {/* soft pickup glow */}
      <sprite scale={[1.7, 1.7, 1]}>
        <spriteMaterial
          map={getGlowTexture()}
          color="#8dffb0"
          transparent
          opacity={0.48}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
};

const Pickups = () => (
  <group>
    {PICKUPS.map((p, i) => (
      <Pickup key={p.id} pickup={p} index={i} />
    ))}
  </group>
);

export default Pickups;
