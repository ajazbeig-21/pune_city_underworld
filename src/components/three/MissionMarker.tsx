import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { groundYAt } from '../../game/city';
import type { ObjectiveKind } from '../../game/missions';
import { getGlowTexture } from '../../game/textures';
import { useGame } from '../../game/store';

export const OBJECTIVE_COLORS: Record<ObjectiveKind, string> = {
  main: '#ffd23f',
  vehicle: '#62ecff',
  drive: '#62ecff',
  return: '#8dffb0',
};

const MissionMarker = () => {
  const objective = useGame((s) => s.objective);
  const ringRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const gemRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Sprite>(null);

  const glow = useMemo(() => getGlowTexture(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (ringRef.current) {
      const s = 1 + Math.sin(t * 2.6) * 0.045;
      ringRef.current.scale.set(s, s, s);
      ringRef.current.rotation.z = t * 0.35;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.z = -t * 0.7;
    }
    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.1 + Math.sin(t * 2.2) * 0.035;
    }
    if (gemRef.current) {
      gemRef.current.rotation.y = t * 1.6;
      gemRef.current.position.y = 3.15 + Math.sin(t * 2.4) * 0.16;
    }
    if (glowRef.current) {
      glowRef.current.material.opacity = 0.42 + Math.sin(t * 2.4) * 0.1;
    }
  });

  if (!objective) return null;

  const color = OBJECTIVE_COLORS[objective.kind];
  const baseY = groundYAt(objective.x, objective.z) + 0.05;
  const radius = Math.max(2.4, objective.radius);
  const ringR = radius * 0.92;

  return (
    <group position={[objective.x, baseY, objective.z]}>
      {/* pulsing boundary ring */}
      <mesh ref={ringRef} rotation-x={-Math.PI / 2} position-y={0.015}>
        <ringGeometry args={[ringR - 0.26, ringR, 64]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.92}
          side={THREE.DoubleSide}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={innerRingRef} rotation-x={-Math.PI / 2} position-y={0.02}>
        <ringGeometry args={[ringR * 0.52 - 0.08, ringR * 0.52, 48, 1, 0, Math.PI * 0.5]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.65}
          side={THREE.DoubleSide}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
      {/* soft ground glow */}
      <mesh rotation-x={-Math.PI / 2} position-y={0.012}>
        <circleGeometry args={[ringR * 0.95, 40]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {/* beacon beam */}
      <mesh ref={beamRef} position-y={7.5}>
        <cylinderGeometry args={[0.85, 1.15, 15, 24, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      {/* floating objective gem */}
      <group ref={gemRef} position-y={3.15}>
        <mesh>
          <octahedronGeometry args={[0.42, 0]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh scale={0.55}>
          <octahedronGeometry args={[0.42, 0]} />
          <meshBasicMaterial color="#fff7e6" toneMapped={false} />
        </mesh>
      </group>
      <sprite ref={glowRef} position-y={3.15} scale={[3.4, 3.4, 1]}>
        <spriteMaterial
          map={glow}
          color={color}
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
};

export default MissionMarker;
