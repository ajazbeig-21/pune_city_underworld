import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  BLOCKS,
  BUILDINGS,
  LAMPS,
  ROAD_CENTERS,
  SLAB_TOP,
  TREES,
  WINDOW_INSTANCES,
} from '../../game/city';
import type { Building, Side } from '../../game/city';
import type { ThemeName } from '../../game/themes';
import {
  getAwningTexture,
  getGlowTexture,
  getSignTexture,
} from '../../game/textures';

const PI = Math.PI;

const AWNING_COLORS: [string, string][] = [
  ['#e54b3a', '#f8efe0'],
  ['#f2b632', '#35261e'],
  ['#2b9aa0', '#f4efe4'],
  ['#d3547b', '#ffe9d6'],
];

const SLAB_COLORS: Record<string, string> = {
  city: '#3a3b49',
  plaza: '#5b4a54',
  garden: '#264838',
  turf: '#4b3a2f',
  market: '#493b55',
};

/* ------------------------------------------------------------------ */
/* Roads, footpath slabs and road markings                             */
/* ------------------------------------------------------------------ */

const RoadNetwork = () => {
  const dashRef = useRef<THREE.InstancedMesh>(null);
  const zebraRef = useRef<THREE.InstancedMesh>(null);

  const { dashes, zebras } = useMemo(() => {
    const dashList: { x: number; z: number; alongX: boolean }[] = [];
    for (const rc of ROAD_CENTERS) {
      for (let p = -116; p <= 116; p += 8) {
        // Leave intersections clear.
        if (ROAD_CENTERS.some((cross) => Math.abs(p - cross) < 9.4)) continue;
        dashList.push({ x: p, z: rc, alongX: true });
        dashList.push({ x: rc, z: p, alongX: false });
      }
    }
    const zebraList: { x: number; z: number; alongX: boolean }[] = [];
    for (const rx of ROAD_CENTERS) {
      for (const rz of ROAD_CENTERS) {
        for (const side of [-1, 1] as const) {
          for (let k = -4; k <= 4; k++) {
            const offset = k * 0.98;
            // Crossings on the east and west approaches (traffic runs along X).
            zebraList.push({ x: rx + side * 9.3, z: rz + offset, alongX: true });
            // Crossings on the north and south approaches (traffic runs along Z).
            zebraList.push({ x: rx + offset, z: rz + side * 9.3, alongX: false });
          }
        }
      }
    }
    return { dashes: dashList, zebras: zebraList };
  }, []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const dashMesh = dashRef.current;
    if (dashMesh) {
      dashes.forEach((d, i) => {
        dummy.position.set(d.x, 0.028, d.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(d.alongX ? 2.8 : 0.16, 0.03, d.alongX ? 0.16 : 2.8);
        dummy.updateMatrix();
        dashMesh.setMatrixAt(i, dummy.matrix);
      });
      dashMesh.instanceMatrix.needsUpdate = true;
      dashMesh.computeBoundingSphere();
    }
    const zebraMesh = zebraRef.current;
    if (zebraMesh) {
      zebras.forEach((z, i) => {
        dummy.position.set(z.x, 0.024, z.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(z.alongX ? 3.3 : 0.42, 0.02, z.alongX ? 0.42 : 3.3);
        dummy.updateMatrix();
        zebraMesh.setMatrixAt(i, dummy.matrix);
      });
      zebraMesh.instanceMatrix.needsUpdate = true;
      zebraMesh.computeBoundingSphere();
    }
  }, [dashes, zebras]);

  return (
    <group>
      {/* ground far below the streets */}
      <mesh rotation-x={-PI / 2} position={[0, -0.04, 0]} receiveShadow>
        <planeGeometry args={[460, 460]} />
        <meshStandardMaterial color="#0d0e17" roughness={0.96} />
      </mesh>

      {/* asphalt */}
      {ROAD_CENTERS.map((rc) => (
        <group key={rc}>
          <mesh rotation-x={-PI / 2} position={[0, 0.006, rc]} receiveShadow>
            <planeGeometry args={[238, 12]} />
            <meshStandardMaterial color="#1b1d28" roughness={0.82} metalness={0.16} />
          </mesh>
          <mesh rotation-x={-PI / 2} position={[rc, 0.007, 0]} receiveShadow>
            <planeGeometry args={[12, 238]} />
            <meshStandardMaterial color="#1b1d28" roughness={0.82} metalness={0.16} />
          </mesh>
        </group>
      ))}

      {/* warm dashed lane dividers */}
      <instancedMesh ref={dashRef} args={[undefined, undefined, dashes.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#f2c14e" toneMapped={false} transparent opacity={0.85} />
      </instancedMesh>

      {/* zebra crossings */}
      <instancedMesh ref={zebraRef} args={[undefined, undefined, zebras.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#d9d5cd" toneMapped={false} transparent opacity={0.55} />
      </instancedMesh>

      {/* raised footpath slabs */}
      {BLOCKS.map((b) => (
        <mesh
          key={`${b.ix}-${b.iz}`}
          position={[b.cx, SLAB_TOP / 2, b.cz]}
          receiveShadow
        >
          <boxGeometry args={[b.w, SLAB_TOP, b.d]} />
          <meshStandardMaterial color={SLAB_COLORS[b.kind]} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

function sideTransform(
  b: Building,
  side: Side,
  y: number,
): { position: [number, number, number]; rotY: number; faceLen: number } {
  if (side === 'south') {
    return { position: [b.x, y, b.z + b.d / 2], rotY: 0, faceLen: b.w };
  }
  if (side === 'north') {
    return { position: [b.x, y, b.z - b.d / 2], rotY: PI, faceLen: b.w };
  }
  if (side === 'east') {
    return { position: [b.x + b.w / 2, y, b.z], rotY: PI / 2, faceLen: b.d };
  }
  return { position: [b.x - b.w / 2, y, b.z], rotY: -PI / 2, faceLen: b.d };
}

const ShopFront = ({ b }: { b: Building }) => {
  const side = b.signSide ?? b.shopSide ?? 'south';
  const xf = sideTransform(b, side, SLAB_TOP + 1.55);
  const width = Math.min(xf.faceLen - 2.2, xf.faceLen * 0.64);
  const [colorA, colorB] = AWNING_COLORS[b.style % AWNING_COLORS.length];
  const awningMap = useMemo(
    () => getAwningTexture(colorA, colorB, Math.max(3, Math.round(width / 1.15))),
    [colorA, colorB, width],
  );
  return (
    <group position={xf.position} rotation-y={xf.rotY}>
      {/* shuttered shopfront */}
      <mesh position={[0, 0, 0.16]}>
        <boxGeometry args={[width, 2.55, 0.08]} />
        <meshStandardMaterial color="#171c2b" roughness={0.55} metalness={0.35} />
      </mesh>
      {/* warm strip light over the shutter */}
      <mesh position={[0, 1.34, 0.23]}>
        <boxGeometry args={[width, 0.1, 0.06]} />
        <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.92 - i * 0.56, 0.205]}>
          <boxGeometry args={[width - 0.12, 0.035, 0.015]} />
          <meshStandardMaterial color="#262d42" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
      {/* striped awning */}
      <mesh position={[0, 0.98, 1.06]} rotation-x={0.27}>
        <boxGeometry args={[width + 0.55, 0.07, 1.95]} />
        <meshStandardMaterial map={awningMap} roughness={0.82} />
      </mesh>
      {/* valance */}
      <mesh position={[0, 0.7, 2.0]}>
        <boxGeometry args={[width + 0.55, 0.3, 0.06]} />
        <meshStandardMaterial color={colorA} roughness={0.8} />
      </mesh>
    </group>
  );
};

const BuildingMesh = ({ b }: { b: Building }) => {
  const frontSide = b.signSide ?? b.shopSide ?? 'south';
  const xf = sideTransform(b, frontSide, SLAB_TOP + 4.95);
  const signW = b.sign
    ? Math.min(xf.faceLen - 1.4, Math.max(4.8, Math.min(8.6, 3.7 + b.sign.length * 0.34)))
    : 0;
  const signH = signW / 4;
  const signTex = useMemo(
    () => (b.sign ? getSignTexture(b.sign, b.signColor ?? '#ffd23f') : null),
    [b.sign, b.signColor],
  );
  const tower = b.floors > 10;
  const tankX = b.x - b.w * 0.22;
  const tankZ = b.z + b.d * 0.2;

  return (
    <group>
      {/* ground-floor plinth */}
      <mesh position={[b.x, SLAB_TOP + 1.95, b.z]} castShadow receiveShadow>
        <boxGeometry args={[b.w + 0.24, 3.9, b.d + 0.24]} />
        <meshStandardMaterial color={b.trim} roughness={0.86} />
      </mesh>
      {/* main tower block */}
      <mesh position={[b.x, SLAB_TOP + b.h / 2, b.z]} castShadow receiveShadow>
        <boxGeometry args={[b.w, b.h, b.d]} />
        <meshStandardMaterial color={b.wall} roughness={0.86} />
      </mesh>
      {/* parapet */}
      <mesh position={[b.x, SLAB_TOP + b.h + 0.24, b.z]} castShadow>
        <boxGeometry args={[b.w + 0.42, 0.52, b.d + 0.42]} />
        <meshStandardMaterial color={b.trim} roughness={0.8} />
      </mesh>
      {/* rooftop stairwell */}
      <mesh
        position={[b.x + b.w * 0.2, SLAB_TOP + b.h + 1.2, b.z - b.d * 0.18]}
        castShadow
      >
        <boxGeometry args={[Math.min(3.8, b.w * 0.3), 1.9, Math.min(3.2, b.d * 0.3)]} />
        <meshStandardMaterial color={b.roof} roughness={0.82} />
      </mesh>
      {/* water tank */}
      {b.tank && (
        <group position={[tankX, SLAB_TOP + b.h + 0.52, tankZ]}>
          <mesh position={[0, 0.62, 0]} castShadow>
            <cylinderGeometry args={[0.85, 0.85, 1.25, 12]} />
            <meshStandardMaterial color="#1b1b24" roughness={0.55} metalness={0.3} />
          </mesh>
          <mesh position={[0, 1.28, 0]}>
            <cylinderGeometry args={[0.9, 0.9, 0.1, 12]} />
            <meshStandardMaterial color="#2e2e3b" roughness={0.6} />
          </mesh>
        </group>
      )}
      {/* beacon mast on the two towers */}
      {tower && (
        <group position={[b.x - b.w * 0.18, SLAB_TOP + b.h + 0.5, b.z + b.d * 0.15]}>
          <mesh position={[0, 3.2, 0]}>
            <cylinderGeometry args={[0.06, 0.1, 6.4, 6]} />
            <meshStandardMaterial color="#2a2d3a" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 6.5, 0]}>
            <sphereGeometry args={[0.2, 10, 8]} />
            <meshBasicMaterial color="#ff4d6d" toneMapped={false} />
          </mesh>
          <sprite position={[0, 6.5, 0]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial
              map={getGlowTexture()}
              color="#ff4d6d"
              transparent
              opacity={0.7}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </group>
      )}
      {/* shopfront + awning */}
      {b.awning && <ShopFront b={b} />}
      {/* neon sign */}
      {b.sign && signTex && (
        <group position={xf.position} rotation-y={xf.rotY}>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[signW + 0.34, signH + 0.28, 0.16]} />
            <meshStandardMaterial color="#0a0713" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.13]}>
            <planeGeometry args={[signW, signH]} />
            <meshBasicMaterial map={signTex} toneMapped={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const Buildings = () => (
  <group>
    {BUILDINGS.map((b) => (
      <BuildingMesh key={b.id} b={b} />
    ))}
  </group>
);

const DAY_GLASS_COLORS = ['#3b5f80', '#4a7698', '#2f4d6c', '#5a89ab', '#416d8f'];

const WindowGrid = ({ theme }: { theme: ThemeName }) => {
  const litRef = useRef<THREE.InstancedMesh>(null);
  const darkRef = useRef<THREE.InstancedMesh>(null);
  const dayRef = useRef<THREE.InstancedMesh>(null);
  const lit = useMemo(() => WINDOW_INSTANCES.filter((w) => w.lit), []);
  const dark = useMemo(() => WINDOW_INSTANCES.filter((w) => !w.lit), []);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const write = (
      mesh: THREE.InstancedMesh | null,
      list: typeof WINDOW_INSTANCES,
      dayGlass: boolean,
    ) => {
      if (!mesh) return;
      list.forEach((w, i) => {
        dummy.position.set(w.x, w.y, w.z);
        dummy.rotation.set(0, w.rotY, 0);
        dummy.scale.set(w.w, w.h, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        if (dayGlass) {
          // Daylight: cool reflective glass that stays constant under the sun.
          const c = DAY_GLASS_COLORS[(i * 5 + Math.round(w.y * 3)) % DAY_GLASS_COLORS.length];
          mesh.setColorAt(i, color.set(c));
        } else if (w.lit) {
          mesh.setColorAt(i, color.set(w.color));
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    };

    if (theme === 'day') {
      write(dayRef.current, WINDOW_INSTANCES, true);
    } else {
      write(litRef.current, lit, false);
      write(darkRef.current, dark, false);
    }
  }, [theme, lit, dark]);

  return (
    <group>
      {theme === 'night' ? (
        <>
          <instancedMesh ref={litRef} args={[undefined, undefined, lit.length]} frustumCulled={false}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </instancedMesh>
          <instancedMesh ref={darkRef} args={[undefined, undefined, dark.length]} frustumCulled={false}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#17253d" toneMapped={false} />
          </instancedMesh>
        </>
      ) : (
        <instancedMesh ref={dayRef} args={[undefined, undefined, WINDOW_INSTANCES.length]} frustumCulled={false}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#ffffff" toneMapped={false} />
        </instancedMesh>
      )}
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Trees (instanced), street lamps and distant Sahyadri hills          */
/* ------------------------------------------------------------------ */

const FOLIAGE_COLORS = ['#1f4d3f', '#2a5c45', '#366b4f'];

const Trees = () => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const leafRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const trunks = trunkRef.current;
    const leaves = leafRef.current;
    if (!trunks || !leaves) return;
    TREES.forEach((t, i) => {
      const s = t.scale;
      const base = SLAB_TOP;
      dummy.position.set(t.x, base + 1.15 * s, t.z);
      dummy.rotation.set(0, i * 1.7, 0);
      dummy.scale.set(0.2 * s, 2.35 * s, 0.2 * s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(t.x, base + 3.05 * s, t.z);
      dummy.rotation.set(0.3, i * 0.9, 0.2);
      dummy.scale.set(1.55 * s, 1.38 * s, 1.55 * s);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 2, dummy.matrix);
      leaves.setColorAt(i * 2, color.set(FOLIAGE_COLORS[t.tone]));

      dummy.position.set(t.x + 0.42 * s, base + 3.85 * s, t.z - 0.28 * s);
      dummy.rotation.set(0.8, i * 1.3, 0.4);
      dummy.scale.set(1.02 * s, 0.92 * s, 1.02 * s);
      dummy.updateMatrix();
      leaves.setMatrixAt(i * 2 + 1, dummy.matrix);
      leaves.setColorAt(i * 2 + 1, color.set(FOLIAGE_COLORS[(t.tone + 1) % 3]));
    });
    trunks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    leaves.computeBoundingSphere();
  }, []);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, TREES.length]} castShadow>
        <cylinderGeometry args={[1, 1.25, 1, 7]} />
        <meshStandardMaterial color="#3a2b24" roughness={0.92} />
      </instancedMesh>
      <instancedMesh ref={leafRef} args={[undefined, undefined, TREES.length * 2]} castShadow>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#ffffff" roughness={0.88} flatShading />
      </instancedMesh>
    </group>
  );
};

const StreetLamps = ({ theme }: { theme: ThemeName }) => (
  <group>
    {LAMPS.map((lamp, i) => (
      <group key={i} position={[lamp.x, SLAB_TOP, lamp.z]}>
        <mesh position={[0, 2.75, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.1, 5.5, 8]} />
          <meshStandardMaterial color="#1b1d28" roughness={0.5} metalness={0.55} />
        </mesh>
        {lamp.armX !== 0 ? (
          <mesh position={[lamp.armX * 0.46, 5.42, 0]}>
            <boxGeometry args={[Math.abs(lamp.armX), 0.075, 0.075]} />
            <meshStandardMaterial color="#1b1d28" roughness={0.5} metalness={0.55} />
          </mesh>
        ) : (
          <mesh position={[0, 5.42, lamp.armZ * 0.46]}>
            <boxGeometry args={[0.075, 0.075, Math.abs(lamp.armZ)]} />
            <meshStandardMaterial color="#1b1d28" roughness={0.5} metalness={0.55} />
          </mesh>
        )}
        <mesh position={[lamp.armX, 5.35, lamp.armZ]}>
          <boxGeometry args={[0.42, 0.11, 0.26]} />
          <meshBasicMaterial
            color={theme === 'night' ? '#fff0c2' : '#cfd6de'}
            toneMapped={false}
          />
        </mesh>
        {theme === 'night' && (
          <sprite position={[lamp.armX, 5.18, lamp.armZ]} scale={[3.0, 3.0, 1]}>
            <spriteMaterial
              map={getGlowTexture()}
              color="#ffb057"
              transparent
              opacity={0.75}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        )}
      </group>
    ))}
  </group>
);

const HILLS: { x: number; z: number; rx: number; rz: number; h: number; color: string }[] = [
  { x: -185, z: -125, rx: 58, rz: 48, h: 38, color: '#241a3f' },
  { x: -105, z: -205, rx: 66, rz: 52, h: 46, color: '#1c1534' },
  { x: 18, z: -224, rx: 62, rz: 48, h: 36, color: '#291d45' },
  { x: 138, z: -178, rx: 58, rz: 50, h: 34, color: '#1e1738' },
  { x: 214, z: -48, rx: 62, rz: 60, h: 32, color: '#261b42' },
  { x: 196, z: 108, rx: 68, rz: 58, h: 40, color: '#1c1534' },
  { x: 92, z: 212, rx: 62, rz: 50, h: 34, color: '#281c44' },
  { x: -68, z: 208, rx: 56, rz: 46, h: 31, color: '#22183c' },
  { x: -196, z: 108, rx: 66, rz: 56, h: 42, color: '#1e1638' },
];

const Hills = () => (
  <group>
    {HILLS.map((h, i) => (
      <mesh key={i} position={[h.x, -h.h * 0.3, h.z]} scale={[h.rx, h.h, h.rz]} rotation-y={i * 0.9}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial color={h.color} roughness={1} flatShading />
      </mesh>
    ))}
  </group>
);

const City = ({ theme }: { theme: ThemeName }) => (
  <group>
    <RoadNetwork />
    <Buildings />
    <WindowGrid theme={theme} />
    <Trees />
    <StreetLamps theme={theme} />
    <Hills />
  </group>
);

export default City;
