import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CLAIM_POS,
  CONTAINERS,
  MARKET_STALLS,
  SLAB_TOP,
} from '../../game/city';
import {
  getAwningTexture,
  getContainerTexture,
  getFlagTexture,
  getGateTexture,
  getGlowTexture,
  getSignTexture,
} from '../../game/textures';

const PI = Math.PI;

/* ------------------------------------------------------------------ */
/* Landmark gates                                                      */
/* ------------------------------------------------------------------ */

const Gate = ({
  x,
  z,
  rotY,
  span,
  text,
  color,
  sub,
}: {
  x: number;
  z: number;
  rotY: number;
  span: number;
  text: string;
  color: string;
  sub: string;
}) => {
  const signW = span - 0.8;
  const signH = signW / 4;
  const tex = useMemo(() => getGateTexture(text, color, sub), [text, color, sub]);
  return (
    <group position={[x, SLAB_TOP, z]} rotation-y={rotY}>
      {[-1, 1].map((side) => (
        <group key={side} position={[(side * span) / 2, 0, 0]}>
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.95, 0.7, 0.95]} />
            <meshStandardMaterial color="#2a2338" roughness={0.75} />
          </mesh>
          <mesh position={[0, 2.85, 0]} castShadow>
            <boxGeometry args={[0.52, 4.7, 0.52]} />
            <meshStandardMaterial color="#3a3150" roughness={0.7} metalness={0.15} />
          </mesh>
          {/* warm inset strip on each pillar */}
          <mesh position={[0, 2.8, 0.27]}>
            <boxGeometry args={[0.14, 3.4, 0.03]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <mesh position={[0, 5.25, 0]}>
            <boxGeometry args={[0.74, 0.18, 0.74]} />
            <meshStandardMaterial color="#221c30" roughness={0.6} metalness={0.2} />
          </mesh>
        </group>
      ))}
      {/* crossbeam */}
      <mesh position={[0, 5.05, 0]} castShadow>
        <boxGeometry args={[span + 0.5, 0.34, 0.5]} />
        <meshStandardMaterial color="#221c30" roughness={0.6} metalness={0.2} />
      </mesh>
      {/* large 3D lettering board readable from both sides */}
      <mesh position={[0, 5.1 + signH * 0.55, 0.04]}>
        <planeGeometry args={[signW, signH]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[0, 5.1 + signH * 0.55, -0.04]} rotation-y={PI}>
        <planeGeometry args={[signW, signH]} />
        <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Shaniwar Plaza                                                      */
/* ------------------------------------------------------------------ */

const PlazaRings = () => {
  const rings = [
    { r: 5.7, color: '#8f3b56', opacity: 0.85 },
    { r: 4.75, color: '#d9a35b', opacity: 0.78 },
    { r: 3.5, color: '#3d2f4c', opacity: 0.92 },
    { r: 2.15, color: '#d35b3f', opacity: 0.85 },
    { r: 0.95, color: '#ffd23f', opacity: 0.9 },
  ];
  return (
    <group position={[2, SLAB_TOP + 0.014, 0.4]}>
      {rings.map((ring, i) => (
        <mesh
          key={ring.r}
          rotation-x={-PI / 2}
          position={[0, i * 0.003, 0]}
          receiveShadow
        >
          <circleGeometry args={[ring.r, 56]} />
          <meshStandardMaterial
            color={ring.color}
            roughness={0.85}
            transparent
            opacity={ring.opacity}
            polygonOffset
            polygonOffsetFactor={-i}
          />
        </mesh>
      ))}
    </group>
  );
};

const Benches = ({
  positions,
}: {
  positions: { x: number; z: number; rotY: number }[];
}) => (
  <group>
    {positions.map((p, i) => (
      <group key={i} position={[p.x, SLAB_TOP, p.z]} rotation-y={p.rotY}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[2.2, 0.12, 0.62]} />
          <meshStandardMaterial color="#8a5b35" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.92, -0.28]} rotation-x={-0.15} castShadow>
          <boxGeometry args={[2.2, 0.5, 0.1]} />
          <meshStandardMaterial color="#7a4f2e" roughness={0.82} />
        </mesh>
        {[-0.85, 0.85].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.25, 0.2]}>
              <boxGeometry args={[0.1, 0.5, 0.1]} />
              <meshStandardMaterial color="#1e1e28" roughness={0.6} metalness={0.4} />
            </mesh>
            <mesh position={[x, 0.25, -0.2]}>
              <boxGeometry args={[0.1, 0.5, 0.1]} />
              <meshStandardMaterial color="#1e1e28" roughness={0.6} metalness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
    ))}
  </group>
);

/* Chai stall: Kale's Chai Tapri, at (-9, -2) on Shaniwar Plaza. */
const ChaiStall = () => {
  const steamRef = useRef<THREE.Group>(null);
  const canopyMap = useMemo(() => getAwningTexture('#e9b43a', '#a8332b', 5), []);

  useFrame(({ clock }) => {
    const g = steamRef.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.children.forEach((child, i) => {
      const phase = (t * 0.42 + i / g.children.length) % 1;
      child.position.y = 2.05 + phase * 1.25;
      child.position.x = -0.9 + Math.sin(t * 1.3 + i * 2.1) * 0.16;
      child.position.z = 0.72 + Math.cos(t * 0.9 + i * 1.7) * 0.1;
      const s = 0.55 + phase * 1.25;
      child.scale.set(s, s, s);
    });
  });

  const bulbs = [-2.15, -1.08, 0, 1.08, 2.15];

  return (
    <group position={[-9, SLAB_TOP, -2]}>
      {/* back wall */}
      <mesh position={[0, 1.15, -1.12]} castShadow>
        <boxGeometry args={[5.2, 2.3, 0.24]} />
        <meshStandardMaterial color="#3c2a24" roughness={0.9} />
      </mesh>
      {/* shelves */}
      {[1.55, 2.0].map((y) => (
        <mesh key={y} position={[0, y, -0.93]}>
          <boxGeometry args={[4.5, 0.06, 0.34]} />
          <meshStandardMaterial color="#8b5b36" roughness={0.8} />
        </mesh>
      ))}
      {/* jars on the shelves */}
      {[
        [-1.9, 1.72, '#d94f3a'],
        [-1.55, 1.72, '#e8b33a'],
        [-1.2, 1.72, '#5a9c57'],
        [-0.85, 1.72, '#d94f3a'],
        [-1.75, 2.17, '#e0c7a0'],
        [-1.4, 2.17, '#8b4b2c'],
        [-1.05, 2.17, '#e8b33a'],
      ].map(([x, y, color], i) => (
        <mesh key={i} position={[x as number, (y as number) + 0.1, -0.92]}>
          <cylinderGeometry args={[0.1, 0.1, 0.22, 10]} />
          <meshStandardMaterial
            color={color as string}
            roughness={0.3}
            metalness={0.1}
            emissive={color as string}
            emissiveIntensity={0.08}
          />
        </mesh>
      ))}
      {/* counter */}
      <mesh position={[0, 0.52, 0.82]} castShadow>
        <boxGeometry args={[5.25, 1.04, 0.92]} />
        <meshStandardMaterial color="#6b4328" roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.08, 0.82]} castShadow>
        <boxGeometry args={[5.45, 0.09, 1.08]} />
        <meshStandardMaterial color="#b07a44" roughness={0.68} />
      </mesh>
      {/* painted panel on the counter front */}
      <mesh position={[0, 0.58, 1.285]}>
        <boxGeometry args={[3.9, 0.5, 0.025]} />
        <meshStandardMaterial color="#b3322d" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.58, 1.3]}>
        <boxGeometry args={[3.5, 0.06, 0.02]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>

      {/* posts */}
      {[
        [-2.5, -1.2],
        [2.5, -1.2],
        [-2.5, 1.22],
        [2.5, 1.22],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.35, z]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 2.7, 8]} />
          <meshStandardMaterial color="#1b1c26" roughness={0.5} metalness={0.5} />
        </mesh>
      ))}

      {/* striped canopy */}
      <mesh position={[0, 2.74, 0]} rotation-x={0.1} castShadow>
        <boxGeometry args={[5.9, 0.1, 3.15]} />
        <meshStandardMaterial map={canopyMap} roughness={0.84} />
      </mesh>
      {/* canopy valance */}
      <mesh position={[0, 2.56, 1.56]}>
        <boxGeometry args={[5.9, 0.3, 0.05]} />
        <meshStandardMaterial color="#a8332b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.48, 1.59]}>
        <boxGeometry args={[5.9, 0.06, 0.02]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>

      {/* glowing bulbs strung along the front */}
      {bulbs.map((x, i) => (
        <group key={x} position={[x, 2.36, 1.5]}>
          <mesh>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshBasicMaterial color="#fff0bd" toneMapped={false} />
          </mesh>
          <sprite scale={[1.15, 1.15, 1]}>
            <spriteMaterial
              map={getGlowTexture()}
              color="#ffc15c"
              transparent
              opacity={0.8}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
          {i < bulbs.length - 1 && (
            <mesh position={[bulbs[i + 1] - x > 0 ? (bulbs[i + 1] - x) / 2 : 0, 0.09, 0]} rotation-z={0.08}>
              <boxGeometry args={[1.08, 0.018, 0.018]} />
              <meshStandardMaterial color="#1b1c26" roughness={0.6} />
            </mesh>
          )}
        </group>
      ))}

      {/* stove + kettle */}
      <mesh position={[-0.9, 1.19, 0.76]}>
        <cylinderGeometry args={[0.28, 0.32, 0.12, 14]} />
        <meshStandardMaterial color="#1c1e27" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[-0.9, 1.41, 0.76]} castShadow>
        <cylinderGeometry args={[0.2, 0.24, 0.3, 14]} />
        <meshStandardMaterial color="#c9cdd5" roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[-0.9, 1.58, 0.76]}>
        <cylinderGeometry args={[0.08, 0.17, 0.07, 14]} />
        <meshStandardMaterial color="#dfe3ea" roughness={0.25} metalness={0.9} />
      </mesh>
      <mesh position={[-0.9, 1.64, 0.76]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color="#1e1f28" roughness={0.5} />
      </mesh>
      <mesh position={[-0.6, 1.43, 0.76]} rotation-z={-0.9}>
        <cylinderGeometry args={[0.035, 0.055, 0.32, 8]} />
        <meshStandardMaterial color="#c9cdd5" roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[-0.9, 1.62, 0.76]} rotation-x={PI / 2}>
        <torusGeometry args={[0.15, 0.025, 6, 14, PI]} />
        <meshStandardMaterial color="#1c1e27" roughness={0.5} metalness={0.4} />
      </mesh>

      {/* cutting chai glasses */}
      {[
        [0.2, 0.88],
        [0.42, 0.98],
        [0.64, 0.86],
        [0.86, 1.0],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 1.13, z]}>
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.055, 0.042, 0.14, 10]} />
            <meshStandardMaterial color="#b8bec7" roughness={0.3} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.135, 0]}>
            <cylinderGeometry args={[0.047, 0.05, 0.02, 10]} />
            <meshStandardMaterial color="#b56b2e" roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* bun maska / vada pav tray */}
      <mesh position={[1.55, 1.155, 0.85]}>
        <boxGeometry args={[0.95, 0.05, 0.6]} />
        <meshStandardMaterial color="#4d5560" roughness={0.4} metalness={0.6} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[1.25 + i * 0.3, 1.23, 0.86]} castShadow>
          <sphereGeometry args={[0.13, 10, 8]} />
          <meshStandardMaterial color="#d79a4a" roughness={0.75} />
        </mesh>
      ))}

      {/* steam wisps */}
      <group ref={steamRef}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[-0.9, 2.05 + i * 0.35, 0.72]}>
            <sphereGeometry args={[0.14, 10, 8]} />
            <meshBasicMaterial color="#fff4e2" transparent opacity={0.13} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* sign above the canopy */}
      <group position={[0, 3.66, 1.35]}>
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[6.0, 1.72, 0.14]} />
          <meshStandardMaterial color="#0a0713" roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.035]}>
          <planeGeometry args={[5.75, 1.44]} />
          <meshBasicMaterial
            map={getSignTexture('KALE CHAI TAPRI', '#ffd23f', "PUNE'S CUTTING CHAI")}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* support struts for the sign */}
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 3.1, 1.22]}>
          <cylinderGeometry args={[0.035, 0.04, 1.2, 6]} />
          <meshStandardMaterial color="#1b1c26" roughness={0.5} metalness={0.5} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Sahyadri Garden                                                     */
/* ------------------------------------------------------------------ */

const GardenFountain = () => {
  const jetRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Sprite>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (jetRef.current) {
      const s = 0.94 + Math.sin(t * 2.4) * 0.06;
      jetRef.current.scale.set(1, s, 1);
    }
    if (glowRef.current) {
      glowRef.current.material.opacity = 0.35 + Math.sin(t * 1.7) * 0.08;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.15, 3.3, 0.24, 32]} />
        <meshStandardMaterial color="#b09c84" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[2.62, 2.72, 0.62, 32]} />
        <meshStandardMaterial color="#8c7d72" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.82, 0]} rotation-x={-PI / 2}>
        <circleGeometry args={[2.38, 32]} />
        <meshStandardMaterial
          color="#2f93b3"
          emissive="#155f7d"
          emissiveIntensity={0.65}
          roughness={0.18}
          metalness={0.35}
        />
      </mesh>
      {/* glowing rim lights */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 2.62, 0.84, Math.sin(a) * 2.62]}>
            <sphereGeometry args={[0.095, 10, 8]} />
            <meshBasicMaterial color="#a6ecff" toneMapped={false} />
          </mesh>
        );
      })}
      {/* centre column and bowl */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.52, 1.55, 16]} />
        <meshStandardMaterial color="#b09c84" roughness={0.78} />
      </mesh>
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[1.05, 0.68, 0.2, 20]} />
        <meshStandardMaterial color="#a3917f" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.01, 0]} rotation-x={-PI / 2}>
        <circleGeometry args={[0.92, 20]} />
        <meshStandardMaterial
          color="#46b6d6"
          emissive="#207896"
          emissiveIntensity={0.8}
          roughness={0.15}
          metalness={0.3}
        />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <cylinderGeometry args={[0.12, 0.2, 0.3, 12]} />
        <meshStandardMaterial color="#b09c84" roughness={0.78} />
      </mesh>
      {/* water jet */}
      <mesh ref={jetRef} position={[0, 2.95, 0]}>
        <cylinderGeometry args={[0.05, 0.24, 1.25, 12, 1, true]} />
        <meshBasicMaterial
          color="#b6f0ff"
          transparent
          opacity={0.3}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <sprite ref={glowRef} position={[0, 3.35, 0]} scale={[3.2, 3.2, 1]}>
        <spriteMaterial
          map={getGlowTexture()}
          color="#78dfff"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>
    </group>
  );
};

const Garden = () => {
  const pathMat = <meshStandardMaterial color="#9a8972" roughness={0.9} />;
  return (
    <group position={[60, SLAB_TOP, -60]}>
      {/* cross paths meeting at the fountain */}
      <mesh position={[-11, 0.012, 0]} receiveShadow>
        <boxGeometry args={[36, 0.024, 3.2]} />
        {pathMat}
      </mesh>
      <mesh position={[11, 0.012, 0]} receiveShadow>
        <boxGeometry args={[36, 0.024, 3.2]} />
        {pathMat}
      </mesh>
      <mesh position={[0, 0.012, -11]} receiveShadow>
        <boxGeometry args={[3.2, 0.024, 36]} />
        {pathMat}
      </mesh>
      <mesh position={[0, 0.012, 11]} receiveShadow>
        <boxGeometry args={[3.2, 0.024, 36]} />
        {pathMat}
      </mesh>
      <GardenFountain />
      <Benches
        positions={[
          { x: 7.6, z: 0, rotY: -PI / 2 },
          { x: -7.6, z: 0, rotY: PI / 2 },
          { x: 0, z: 7.6, rotY: PI },
          { x: 0, z: -7.6, rotY: 0 },
        ]}
      />
      {/* flower beds */}
      {[
        [-9.5, -9.5],
        [9.5, -9.5],
        [-9.5, 9.5],
        [9.5, 9.5],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.14, 0]} receiveShadow>
            <cylinderGeometry args={[1.75, 1.85, 0.28, 16]} />
            <meshStandardMaterial color="#5f4a3d" roughness={0.95} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => {
            const a = (k / 6) * PI * 2 + i;
            return (
              <mesh key={k} position={[Math.cos(a) * 0.95, 0.42, Math.sin(a) * 0.95]}>
                <sphereGeometry args={[0.24, 8, 6]} />
                <meshStandardMaterial
                  color={k % 2 === 0 ? '#e1567f' : '#f2b632'}
                  emissive={k % 2 === 0 ? '#5a1830' : '#5a3d10'}
                  emissiveIntensity={0.3}
                  roughness={0.7}
                />
              </mesh>
            );
          })}
          <mesh position={[0, 0.55, 0]}>
            <icosahedronGeometry args={[0.85, 0]} />
            <meshStandardMaterial color="#2c6448" roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Deccan Market                                                       */
/* ------------------------------------------------------------------ */

const PRODUCE_PALETTES = [
  ['#d94b3a', '#f2b632', '#5a9c57'],
  ['#f2b632', '#7fb24a', '#d94b3a'],
  ['#8e4bb0', '#d94b3a', '#f2b632'],
];

const STALL_AWNING: [string, string][] = [
  ['#e54b3a', '#f8efe0'],
  ['#2b9aa0', '#f4efe4'],
  ['#f2b632', '#3a2a20'],
];

const MarketStall = ({
  dx,
  dz,
  w,
  d,
  palette,
  flip,
}: {
  dx: number;
  dz: number;
  w: number;
  d: number;
  palette: number;
  flip: boolean;
}) => {
  const [colorA, colorB] = STALL_AWNING[palette];
  const awningMap = useMemo(
    () => getAwningTexture(colorA, colorB, 4),
    [colorA, colorB],
  );
  const produce = PRODUCE_PALETTES[palette];
  const crateX = [-w * 0.31, 0, w * 0.31];

  return (
    <group position={[dx, 0, dz]} rotation-y={flip ? PI : 0}>
      {/* counter */}
      <mesh position={[0, 0.45, 0.55]} castShadow>
        <boxGeometry args={[w - 0.3, 0.9, 1.5]} />
        <meshStandardMaterial color="#5a3e2c" roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.93, 0.55]} castShadow>
        <boxGeometry args={[w - 0.1, 0.07, 1.65]} />
        <meshStandardMaterial color="#9b6c3f" roughness={0.8} />
      </mesh>
      {/* cloth fascia */}
      <mesh position={[0, 0.52, 1.315]}>
        <boxGeometry args={[w - 0.6, 0.55, 0.025]} />
        <meshStandardMaterial color={colorA} roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.3, 1.33]}>
        <boxGeometry args={[w - 0.6, 0.05, 0.02]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>

      {/* posts */}
      {[
        [-w / 2 + 0.15, -d / 2 + 0.15],
        [w / 2 - 0.15, -d / 2 + 0.15],
        [-w / 2 + 0.15, d / 2 - 0.15],
        [w / 2 - 0.15, d / 2 - 0.15],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.3, z]} castShadow>
          <cylinderGeometry args={[0.045, 0.055, 2.6, 8]} />
          <meshStandardMaterial color="#22232e" roughness={0.55} metalness={0.4} />
        </mesh>
      ))}

      {/* canopy */}
      <mesh position={[0, 2.64, 0]} rotation-x={0.13} castShadow>
        <boxGeometry args={[w + 0.2, 0.09, d + 0.35]} />
        <meshStandardMaterial map={awningMap} roughness={0.84} />
      </mesh>
      <mesh position={[0, 2.42, d / 2 + 0.16]}>
        <boxGeometry args={[w + 0.2, 0.26, 0.04]} />
        <meshStandardMaterial color={colorA} roughness={0.82} />
      </mesh>

      {/* hanging bulbs */}
      {[-w * 0.32, 0, w * 0.32].map((x) => (
        <group key={x} position={[x, 2.15, d / 2 - 0.1]}>
          <mesh>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshBasicMaterial color="#fff0bd" toneMapped={false} />
          </mesh>
          <sprite scale={[1.0, 1.0, 1]}>
            <spriteMaterial
              map={getGlowTexture()}
              color="#ffbf5e"
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </group>
      ))}

      {/* produce crates */}
      {crateX.map((cx, ci) => (
        <group key={ci} position={[cx, 1.0, 0.6]}>
          <mesh castShadow>
            <boxGeometry args={[w * 0.27, 0.28, 0.95]} />
            <meshStandardMaterial color="#a67c52" roughness={0.9} />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh
              key={k}
              position={[(k - 1) * w * 0.075, 0.22, (k % 2 === 0 ? 0.16 : -0.16)]}
              castShadow
            >
              <sphereGeometry args={[0.13, 8, 6]} />
              <meshStandardMaterial color={produce[(ci + k) % produce.length]} roughness={0.65} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

const Market = () => (
  <group position={[-60, SLAB_TOP, -60]}>
    {MARKET_STALLS.map((s, i) => (
      <MarketStall
        key={i}
        dx={s.x + 60}
        dz={s.z + 60}
        w={s.w}
        d={s.d}
        palette={s.palette}
        flip={s.z > -60}
      />
    ))}
    {/* a couple of crates and pots around the aisles */}
    {[
      [-18.6, 7.2, '#8a5b37'],
      [-18.9, 8.0, '#9e6d43'],
      [17.8, -7.4, '#8a5b37'],
    ].map(([x, z, color], i) => (
      <mesh key={i} position={[x as number, 0.35, z as number]} castShadow>
        <boxGeometry args={[0.85, 0.7, 0.85]} />
        <meshStandardMaterial color={color as string} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

/* ------------------------------------------------------------------ */
/* Janta Maidan (turf)                                                 */
/* ------------------------------------------------------------------ */

const Flag = () => {
  const flagRef = useRef<THREE.Mesh>(null);
  const map = useMemo(() => getFlagTexture(), []);
  useFrame(({ clock }) => {
    if (!flagRef.current) return;
    const t = clock.elapsedTime;
    flagRef.current.rotation.y = Math.sin(t * 1.9) * 0.14;
    flagRef.current.scale.x = 1 + Math.sin(t * 2.8) * 0.035;
  });
  return (
    <group position={[CLAIM_POS.x + 60, 0, CLAIM_POS.z - 60]}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.52, 0.4, 12]} />
        <meshStandardMaterial color="#3b3030" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.7, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 7.0, 8]} />
        <meshStandardMaterial color="#b9bec8" roughness={0.35} metalness={0.75} />
      </mesh>
      <mesh position={[0, 7.25, 0]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh ref={flagRef} position={[1.32, 6.35, 0]} castShadow>
        <planeGeometry args={[2.5, 1.55]} />
        <meshStandardMaterial
          map={map}
          side={THREE.DoubleSide}
          roughness={0.78}
          transparent
          alphaTest={0.05}
        />
      </mesh>
    </group>
  );
};

const Turf = () => {
  const containers = useMemo(
    () =>
      CONTAINERS.map((c) => ({
        ...c,
        dx: c.x + 60,
        dz: c.z - 60,
        map: getContainerTexture(c.color),
      })),
    [],
  );
  const chalk = '#e9dfca';
  return (
    <group position={[-60, SLAB_TOP, 60]}>
      {/* chalked maidan markings */}
      <group position={[0, 0.014, 0]}>
        <mesh position={[0, 0, 20]} rotation-x={-PI / 2}>
          <planeGeometry args={[40, 0.14]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.32} />
        </mesh>
        <mesh position={[0, 0, -20]} rotation-x={-PI / 2}>
          <planeGeometry args={[40, 0.14]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.32} />
        </mesh>
        <mesh position={[-20, 0, 0]} rotation-x={-PI / 2}>
          <planeGeometry args={[0.14, 40]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.32} />
        </mesh>
        <mesh position={[20, 0, 0]} rotation-x={-PI / 2}>
          <planeGeometry args={[0.14, 40]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.32} />
        </mesh>
        <mesh position={[0, 0, 2]} rotation-x={-PI / 2}>
          <planeGeometry args={[40, 0.14]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.28} />
        </mesh>
        <mesh position={[0, 0.002, 2]} rotation-x={-PI / 2}>
          <ringGeometry args={[4.82, 5.0, 56]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.003, 2]} rotation-x={-PI / 2}>
          <circleGeometry args={[0.22, 16]} />
          <meshBasicMaterial color={chalk} transparent opacity={0.4} />
        </mesh>
      </group>

      {/* shipping containers used as cover */}
      {containers.map((c) => (
        <group key={c.id} position={[c.dx, 0, c.dz]}>
          <mesh position={[0, c.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[c.w, c.h, c.d]} />
            <meshStandardMaterial map={c.map} roughness={0.78} metalness={0.25} />
          </mesh>
          {/* roof rim */}
          <mesh position={[0, c.h + 0.05, 0]}>
            <boxGeometry args={[c.w + 0.08, 0.12, c.d + 0.08]} />
            <meshStandardMaterial color="#1c1b22" roughness={0.6} metalness={0.35} />
          </mesh>
        </group>
      ))}

      {/* oil drums */}
      {[
        [-5.2, 9.6, '#a53a2c'],
        [-4.4, 10.4, '#2e6e7a'],
        [-7.3, 11.6, '#b78b2c'],
      ].map(([x, z, color], i) => (
        <group key={i} position={[x as number, 0, z as number]}>
          <mesh position={[0, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.96, 12]} />
            <meshStandardMaterial color={color as string} roughness={0.7} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.37, 0.37, 0.06, 12]} />
            <meshStandardMaterial color="#1d1c22" roughness={0.6} metalness={0.4} />
          </mesh>
        </group>
      ))}

      <Flag />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* All landmarks together                                              */
/* ------------------------------------------------------------------ */

const Landmarks = () => (
  <group>
    {/* Shaniwar Plaza */}
    <PlazaRings />
    <ChaiStall />
    <Benches
      positions={[
        { x: 12.5, z: 6, rotY: -PI / 2 },
        { x: -15, z: 11, rotY: 0.45 },
        { x: 15, z: -10, rotY: -2.2 },
      ]}
    />

    {/* Gates */}
    <Gate x={0} z={23.2} rotY={0} span={12.4} text="SHANIWAR PLAZA" color="#ffd23f" sub="HEART OF THE CITY" />
    <Gate x={-60} z={-37.6} rotY={0} span={13} text="DECCAN MARKET" color="#ff7fae" sub="FRESH • FAST • FIERCE" />
    <Gate x={60} z={-37.6} rotY={0} span={12} text="SAHYADRI GARDEN" color="#8dffc0" sub="BREATHE EASY" />
    <Gate x={-60} z={37.6} rotY={PI} span={13} text="JANTA MAIDAN" color="#ff8a3c" sub="NO KINGS. ONLY RULES." />

    <Garden />
    <Market />
    <Turf />
  </group>
);

export default Landmarks;
