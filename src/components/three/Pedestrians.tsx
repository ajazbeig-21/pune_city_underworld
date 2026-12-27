import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type RefObject,
} from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import {
  ENEMY_SPAWNS,
  KALE_POS,
  SLAB_TOP,
  groundYAt,
  isBlocked,
} from '../../game/city';
import { audio } from '../../game/audio';
import { view } from '../../game/input';
import { combat, playerRuntime } from '../../game/runtime';
import { useGame } from '../../game/store';
import { getLabelTexture } from '../../game/textures';
import type { EnemyHandle } from '../../game/runtime';

const PI = Math.PI;

function normAngle(a: number) {
  while (a > PI) a -= PI * 2;
  while (a < -PI) a += PI * 2;
  return a;
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  return current + normAngle(target - current) * (1 - Math.exp(-lambda * dt));
}

/* ------------------------------------------------------------------ */
/* Generic low-poly local                                             */
/* ------------------------------------------------------------------ */

export interface NpcRig {
  root: THREE.Group;
  body: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

interface NpcModelProps {
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  capColor?: string;
  scarf?: string;
  bulk?: boolean;
  kurta?: boolean;
  moustache?: boolean;
  holdsChai?: boolean;
}

const NpcModel = forwardRef<NpcRig, NpcModelProps>(function NpcModel(
  { shirt, pants, skin, hair, capColor, scarf, bulk, kurta, moustache, holdsChai },
  ref,
) {
  const rootRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Group>(null!);
  const leftArmRef = useRef<THREE.Group>(null!);
  const rightArmRef = useRef<THREE.Group>(null!);
  const leftLegRef = useRef<THREE.Group>(null!);
  const rightLegRef = useRef<THREE.Group>(null!);

  useImperativeHandle(
    ref,
    () => ({
      root: rootRef.current,
      body: bodyRef.current,
      leftArm: leftArmRef.current,
      rightArm: rightArmRef.current,
      leftLeg: leftLegRef.current,
      rightLeg: rightLegRef.current,
    }),
    [],
  );

  const torsoH = kurta ? 0.84 : 0.62;
  const torsoY = kurta ? 1.03 : 1.13;

  const leg = (side: -1 | 1, legRef: RefObject<THREE.Group | null>) => (
    <group key={`leg-${side}`} ref={legRef} position={[side * 0.12, 0.86, 0]}>
      <mesh position={[0, -0.37, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.075, 0.74, 8]} />
        <meshStandardMaterial color={pants} roughness={0.86} />
      </mesh>
      <mesh position={[0, -0.815, 0.045]} castShadow>
        <boxGeometry args={[0.165, 0.095, 0.29]} />
        <meshStandardMaterial color="#12131a" roughness={0.72} />
      </mesh>
      <mesh position={[0, -0.858, 0.045]}>
        <boxGeometry args={[0.172, 0.025, 0.3]} />
        <meshStandardMaterial color="#c9c5bc" roughness={0.7} />
      </mesh>
    </group>
  );

  const arm = (side: -1 | 1, armRef: RefObject<THREE.Group | null>) => (
    <group key={`arm-${side}`} ref={armRef} position={[side * 0.29, 1.4, 0]}>
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[0.088, 10, 8]} />
        <meshStandardMaterial color={shirt} roughness={0.82} />
      </mesh>
      <mesh position={[0, -0.27, 0]} castShadow>
        <cylinderGeometry args={[kurta ? 0.078 : 0.075, kurta ? 0.064 : 0.06, 0.54, 10]} />
        <meshStandardMaterial color={shirt} roughness={0.82} />
      </mesh>
      <mesh position={[0, -0.58, 0]} castShadow>
        <sphereGeometry args={[0.07, 10, 8]} />
        <meshStandardMaterial color={skin} roughness={0.72} />
      </mesh>
      {holdsChai && side === 1 && (
        <group position={[0, -0.64, 0.12]}>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.05, 0.04, 0.13, 10]} />
            <meshStandardMaterial color="#c3c8d0" roughness={0.3} metalness={0.75} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.043, 0.046, 0.02, 10]} />
            <meshStandardMaterial color="#b56b2e" roughness={0.4} />
          </mesh>
        </group>
      )}
    </group>
  );

  return (
    <group ref={rootRef} scale={bulk ? 1.1 : 1}>
      <group ref={bodyRef}>
        {leg(-1, leftLegRef)}
        {leg(1, rightLegRef)}
        {/* torso */}
        <mesh position={[0, torsoY, 0]} castShadow>
          <boxGeometry args={[bulk ? 0.52 : 0.45, torsoH, bulk ? 0.3 : 0.26]} />
          <meshStandardMaterial color={shirt} roughness={0.84} />
        </mesh>
        {kurta && (
          <>
            <mesh position={[0, 0.86, 0]}>
              <boxGeometry args={[0.47, 0.2, 0.275]} />
              <meshStandardMaterial color={shirt} roughness={0.84} />
            </mesh>
            <mesh position={[0, 1.43, 0.13]}>
              <boxGeometry args={[0.17, 0.05, 0.02]} />
              <meshStandardMaterial color="#d9d2c4" roughness={0.72} />
            </mesh>
            <mesh position={[0, 1.12, 0.135]}>
              <boxGeometry args={[0.02, 0.56, 0.012]} />
              <meshStandardMaterial color="#cfc8ba" roughness={0.72} />
            </mesh>
          </>
        )}
        {scarf && (
          <mesh position={[0, 1.43, 0]} castShadow>
            <boxGeometry args={[bulk ? 0.52 : 0.44, 0.1, bulk ? 0.36 : 0.32]} />
            <meshStandardMaterial color={scarf} roughness={0.8} />
          </mesh>
        )}
        {bulk && (
          <mesh position={[0.13, 1.2, 0.155]}>
            <boxGeometry args={[0.11, 0.11, 0.02]} />
            <meshStandardMaterial color="#ffd23f" roughness={0.55} />
          </mesh>
        )}

        {arm(-1, leftArmRef)}
        {arm(1, rightArmRef)}

        {/* neck + head */}
        <mesh position={[0, 1.5, 0]}>
          <cylinderGeometry args={[0.07, 0.085, 0.12, 10]} />
          <meshStandardMaterial color={skin} roughness={0.75} />
        </mesh>
        <group position={[0, 1.64, 0]}>
          <mesh scale={[0.93, 1.06, 0.96]} castShadow>
            <sphereGeometry args={[0.2, 16, 12]} />
            <meshStandardMaterial color={skin} roughness={0.74} />
          </mesh>
          {/* nose */}
          <mesh position={[0, -0.02, 0.195]}>
            <boxGeometry args={[0.045, 0.075, 0.055]} />
            <meshStandardMaterial color={skin} roughness={0.74} />
          </mesh>
          {/* eyes */}
          <mesh position={[-0.073, 0.032, 0.175]}>
            <boxGeometry args={[0.045, 0.026, 0.02]} />
            <meshStandardMaterial color="#1a1214" roughness={0.6} />
          </mesh>
          <mesh position={[0.073, 0.032, 0.175]}>
            <boxGeometry args={[0.045, 0.026, 0.02]} />
            <meshStandardMaterial color="#1a1214" roughness={0.6} />
          </mesh>
          {/* brows */}
          <mesh position={[-0.075, 0.075, 0.172]} rotation-z={-0.14}>
            <boxGeometry args={[0.085, 0.016, 0.02]} />
            <meshStandardMaterial color={hair} roughness={0.9} />
          </mesh>
          <mesh position={[0.075, 0.075, 0.172]} rotation-z={0.14}>
            <boxGeometry args={[0.085, 0.016, 0.02]} />
            <meshStandardMaterial color={hair} roughness={0.9} />
          </mesh>
          {/* mouth */}
          <mesh position={[0, -0.105, 0.162]}>
            <boxGeometry args={[0.08, 0.016, 0.02]} />
            <meshStandardMaterial color="#5b2c2b" roughness={0.7} />
          </mesh>
          {moustache && (
            <>
              <mesh position={[-0.048, -0.085, 0.184]} rotation-z={0.22}>
                <boxGeometry args={[0.09, 0.032, 0.035]} />
                <meshStandardMaterial color={hair} roughness={0.9} />
              </mesh>
              <mesh position={[0.048, -0.085, 0.184]} rotation-z={-0.22}>
                <boxGeometry args={[0.09, 0.032, 0.035]} />
                <meshStandardMaterial color={hair} roughness={0.9} />
              </mesh>
            </>
          )}
          {/* hair cap */}
          <mesh position={[0, 0.03, -0.02]} rotation-x={-0.1} castShadow>
            <sphereGeometry args={[0.208, 16, 12, 0, PI * 2, 0, PI * 0.54]} />
            <meshStandardMaterial color={hair} roughness={0.92} />
          </mesh>
          {capColor && (
            <>
              <mesh position={[0, 0.19, 0]} castShadow>
                <cylinderGeometry args={[0.2, 0.215, 0.14, 14]} />
                <meshStandardMaterial color={capColor} roughness={0.85} />
              </mesh>
              <mesh position={[0, 0.265, 0]}>
                <cylinderGeometry args={[0.17, 0.2, 0.03, 14]} />
                <meshStandardMaterial color={capColor} roughness={0.85} />
              </mesh>
            </>
          )}
        </group>
      </group>
    </group>
  );
});

/* ------------------------------------------------------------------ */
/* Kale Bhau — the fixer at the chai stall                             */
/* ------------------------------------------------------------------ */

export const KaleBhau = () => {
  const rigRef = useRef<NpcRig>(null);
  const label = useMemo(() => getLabelTexture('KALE BHAU', '#ffd23f'), []);

  useFrame(({ clock }) => {
    const rig = rigRef.current;
    if (!rig) return;
    const t = clock.elapsedTime;
    rig.body.position.y = Math.sin(t * 1.5) * 0.012;
    rig.rightArm.rotation.x = -0.62 + Math.sin(t * 1.2) * 0.055;
    rig.rightArm.rotation.z = -0.28;
    rig.leftArm.rotation.x = 0.06;
    rig.leftArm.rotation.z = 0.07;
    rig.body.rotation.y = Math.sin(t * 0.45) * 0.04;
  });

  return (
    <group position={[KALE_POS.x, SLAB_TOP, KALE_POS.z]}>
      <NpcModel
        ref={rigRef}
        shirt="#f2eee3"
        pants="#e8e2d6"
        skin="#a86b45"
        hair="#17141a"
        capColor="#f5f0e5"
        moustache
        kurta
        holdsChai
      />
      <sprite position={[0, 2.42, 0]} scale={[1.9, 0.475, 1]}>
        <spriteMaterial map={label} transparent depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Pedestrians walking loops around the neighbourhoods                 */
/* ------------------------------------------------------------------ */

interface PathDef {
  points: { x: number; z: number }[];
  total: number;
  lengths: number[];
}

function buildPath(points: { x: number; z: number }[]): PathDef {
  const lengths: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    lengths.push(len);
    total += len;
  }
  return { points, lengths, total };
}

function samplePath(path: PathDef, dist: number) {
  let d = dist % path.total;
  if (d < 0) d += path.total;
  let i = 0;
  while (i < path.lengths.length - 1 && d > path.lengths[i]) {
    d -= path.lengths[i];
    i++;
  }
  const a = path.points[i];
  const b = path.points[(i + 1) % path.points.length];
  const t = d / path.lengths[i];
  const dx = (b.x - a.x) / path.lengths[i];
  const dz = (b.z - a.z) / path.lengths[i];
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx, dz };
}

const PLAZA_LOOP = buildPath([
  { x: 20, z: 20 },
  { x: -20, z: 20 },
  { x: -20, z: -20 },
  { x: 20, z: -20 },
]);
const GARDEN_LOOP = buildPath([
  { x: 40, z: -80 },
  { x: 80, z: -80 },
  { x: 80, z: -40 },
  { x: 40, z: -40 },
]);
const MARKET_LOOP = buildPath([
  { x: -80, z: -40 },
  { x: -40, z: -40 },
  { x: -40, z: -80 },
  { x: -80, z: -80 },
]);
const TURF_LOOP = buildPath([
  { x: -80, z: 40 },
  { x: -40, z: 40 },
  { x: -40, z: 80 },
  { x: -80, z: 80 },
]);
const BLOCK_A = buildPath([
  { x: 37.4, z: -22.6 },
  { x: 82.6, z: -22.6 },
  { x: 82.6, z: 22.6 },
  { x: 37.4, z: 22.6 },
]);
const BLOCK_B = buildPath([
  { x: -22.6, z: 37.4 },
  { x: 22.6, z: 37.4 },
  { x: 22.6, z: 82.6 },
  { x: -22.6, z: 82.6 },
]);
const BLOCK_C = buildPath([
  { x: -82.6, z: -22.6 },
  { x: -37.4, z: -22.6 },
  { x: -37.4, z: 22.6 },
  { x: -82.6, z: 22.6 },
]);

interface PedDef {
  path: PathDef;
  offset: number;
  speed: number;
  shirt: string;
  pants: string;
  skin: string;
  hair: string;
  bulk?: boolean;
  kurta?: boolean;
  capColor?: string;
}

const PEDESTRIANS: PedDef[] = [
  { path: PLAZA_LOOP, offset: 8, speed: 1.35, shirt: '#e2a03a', pants: '#2a3147', skin: '#b97a50', hair: '#1a1318' },
  { path: PLAZA_LOOP, offset: 92, speed: 1.2, shirt: '#3e9a9c', pants: '#3a2a24', skin: '#a66a44', hair: '#151218', kurta: true },
  { path: GARDEN_LOOP, offset: 15, speed: 1.25, shirt: '#d95a7a', pants: '#e8e0d2', skin: '#c08a60', hair: '#241a1c' },
  { path: GARDEN_LOOP, offset: 105, speed: 1.1, shirt: '#6c8f4e', pants: '#2b2e3c', skin: '#9c6240', hair: '#141116' },
  { path: MARKET_LOOP, offset: 22, speed: 1.3, shirt: '#f0c14b', pants: '#4a2f2a', skin: '#b97a50', hair: '#1a1318' },
  { path: MARKET_LOOP, offset: 112, speed: 1.15, shirt: '#a65bb0', pants: '#d8cdbb', skin: '#a66a44', hair: '#1a1318', kurta: true },
  { path: TURF_LOOP, offset: 55, speed: 1.45, shirt: '#d9d6cc', pants: '#252836', skin: '#b97a50', hair: '#151218', capColor: '#7a2a2a' },
  { path: BLOCK_A, offset: 10, speed: 1.35, shirt: '#4f7fb5', pants: '#2b2e3c', skin: '#9c6240', hair: '#141116' },
  { path: BLOCK_B, offset: 75, speed: 1.25, shirt: '#c75a44', pants: '#1e2230', skin: '#c08a60', hair: '#241a1c' },
  { path: BLOCK_C, offset: 130, speed: 1.3, shirt: '#e0b22e', pants: '#30354a', skin: '#a66a44', hair: '#151218' },
];

const Pedestrian = ({ def, index }: { def: PedDef; index: number }) => {
  const outerRef = useRef<THREE.Group>(null);
  const rigRef = useRef<NpcRig>(null);
  const stateRef = useRef({ dist: def.offset, yaw: 0, phase: index * 1.3 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const phase = useGame.getState().phase;
    const outer = outerRef.current;
    const rig = rigRef.current;
    if (!outer || !rig) return;
    if (phase === 'paused' || phase === 'wasted' || phase === 'victory') return;

    const s = stateRef.current;
    s.dist += def.speed * dt;
    const p = samplePath(def.path, s.dist);
    const targetYaw = Math.atan2(p.dx, p.dz);
    s.yaw = dampAngle(s.yaw, targetYaw, 7, dt);
    s.phase += dt * def.speed * 5.4;
    outer.position.set(p.x, groundYAt(p.x, p.z), p.z);
    outer.rotation.y = s.yaw;

    const swing = Math.sin(s.phase) * 0.5;
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.75;
    rig.rightArm.rotation.x = swing * 0.75;
    rig.body.position.y = Math.abs(Math.sin(s.phase)) * 0.03;
  });

  return (
    <group ref={outerRef}>
      <NpcModel
        ref={rigRef}
        shirt={def.shirt}
        pants={def.pants}
        skin={def.skin}
        hair={def.hair}
        capColor={def.capColor}
        bulk={def.bulk}
        kurta={def.kurta}
      />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Ravan's crew — the four goons holding Janta Maidan                  */
/* ------------------------------------------------------------------ */

const GOON_LOOKS = [
  { shirt: '#1f2029', pants: '#15161d', skin: '#a66a44', hair: '#111016', scarf: '#d9382b' },
  { shirt: '#8c1f2a', pants: '#17181f', skin: '#b97a50', hair: '#151218', scarf: '#1c1d26' },
  { shirt: '#262a38', pants: '#1a1b24', skin: '#9c6240', hair: '#0f0e13', scarf: '#ff8a1f' },
  { shirt: '#5c1f2e', pants: '#13141b', skin: '#b97a50', hair: '#141116', scarf: '#ffd23f' },
];

const TURF_MIN_X = -82.5;
const TURF_MAX_X = -37.5;
const TURF_MIN_Z = 37.5;
const TURF_MAX_Z = 82.5;

const Goon = ({ index }: { index: number }) => {
  const spawn = ENEMY_SPAWNS[index];
  const look = GOON_LOOKS[index % GOON_LOOKS.length];
  const outerRef = useRef<THREE.Group>(null);
  const visualRef = useRef<THREE.Group>(null);
  const rigRef = useRef<NpcRig>(null);
  const barRef = useRef<THREE.Group>(null);
  const fillRef = useRef<THREE.Mesh>(null);
  const markerRef = useRef<THREE.Mesh>(null);

  const st = useRef({
    x: spawn.x,
    z: spawn.z,
    yaw: spawn.yaw,
    homeYaw: spawn.yaw,
    hp: 100,
    maxHp: 100,
    alive: true,
    stun: 0,
    attackCooldown: 1.15 + index * 0.3,
    attackAnim: 0,
    walkPhase: index * 1.7,
    hitFlash: 0,
    deathT: 0,
  });

  useEffect(() => {
    const handle: EnemyHandle = {
      id: `goon-${index}`,
      getPos: () => ({ x: st.current.x, z: st.current.z }),
      isAlive: () => st.current.alive,
      isHostile: () => {
        const g = useGame.getState();
        return st.current.alive && g.phase === 'playing' && g.mission.index === 2 && g.mission.step === 1;
      },
      hit: (damage, fromX, fromZ) => {
        const s = st.current;
        const g = useGame.getState();
        const hostile = g.phase === 'playing' && g.mission.index === 2 && g.mission.step === 1;
        if (!s.alive || !hostile) return false;
        s.hp = Math.max(0, s.hp - damage);
        s.stun = 0.42;
        s.hitFlash = 1;
        const dx = s.x - fromX;
        const dz = s.z - fromZ;
        const len = Math.hypot(dx, dz) || 1;
        const nx = THREE.MathUtils.clamp(s.x + (dx / len) * 1.2, TURF_MIN_X, TURF_MAX_X);
        const nz = THREE.MathUtils.clamp(s.z + (dz / len) * 1.2, TURF_MIN_Z, TURF_MAX_Z);
        if (!isBlocked(nx, nz, 0.42)) {
          s.x = nx;
          s.z = nz;
        }
        if (s.hp <= 0) {
          s.alive = false;
          s.deathT = 0;
          useGame.getState().registerKill();
        }
        return true;
      },
    };
    combat.enemies.push(handle);
    return () => {
      const i = combat.enemies.indexOf(handle);
      if (i >= 0) combat.enemies.splice(i, 1);
    };
  }, [index]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = st.current;
    const g = useGame.getState();
    const outer = outerRef.current;
    const visual = visualRef.current;
    const rig = rigRef.current;
    if (!outer || !visual || !rig) return;

    s.hitFlash = Math.max(0, s.hitFlash - dt * 5.5);

    if (!s.alive) {
      // topple backwards and stay down
      s.deathT = Math.min(1, s.deathT + dt * 2.2);
      const e = 1 - Math.pow(1 - s.deathT, 3);
      visual.rotation.x = -e * (PI / 2 - 0.06);
      outer.position.set(s.x, groundYAt(s.x, s.z) - 0.1 * e, s.z);
      visual.rotation.y = s.yaw;
      visual.scale.setScalar(1);
      if (barRef.current) barRef.current.visible = false;
      if (markerRef.current) markerRef.current.visible = false;
      return;
    }

    if (g.phase === 'paused') return;

    const hostile =
      g.phase === 'playing' && g.mission.index === 2 && g.mission.step === 1;
    const px = playerRuntime.x;
    const pz = playerRuntime.z;
    const dx = px - s.x;
    const dz = pz - s.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    let walking = false;
    s.attackCooldown = Math.max(0, s.attackCooldown - dt);
    s.attackAnim = Math.max(0, s.attackAnim - dt);

    if (g.phase === 'playing') {
      if (hostile) {
        if (s.stun > 0) {
          s.stun -= dt;
        } else if (dist > 2.15) {
          const speed = 3.25;
          const vx = (dx / dist) * speed * dt;
          const vz = (dz / dist) * speed * dt;
          let nx = THREE.MathUtils.clamp(s.x + vx, TURF_MIN_X, TURF_MAX_X);
          let nz = THREE.MathUtils.clamp(s.z + vz, TURF_MIN_Z, TURF_MAX_Z);
          if (!isBlocked(nx, nz, 0.42)) {
            s.x = nx;
            s.z = nz;
          } else if (!isBlocked(nx, s.z, 0.42)) {
            s.x = nx;
          } else if (!isBlocked(s.x, nz, 0.42)) {
            s.z = nz;
          }
          s.yaw = dampAngle(s.yaw, Math.atan2(dx, dz), 9, dt);
          s.walkPhase += dt * 9.6;
          walking = true;
        } else {
          s.yaw = dampAngle(s.yaw, Math.atan2(dx, dz), 10, dt);
          if (s.attackCooldown <= 0) {
            s.attackCooldown = 1.34;
            s.attackAnim = 0.34;
            const now = useGame.getState();
            const d2 = Math.hypot(playerRuntime.x - s.x, playerRuntime.z - s.z);
            if (d2 < 2.5 && now.phase === 'playing') {
              now.damage(6);
              audio.play('hurt');
              view.shake = Math.max(view.shake, 0.36);
            }
          }
        }
      } else {
        // Loitering at the maidan before the turf war starts.
        s.yaw = dampAngle(s.yaw, s.homeYaw, 2.2, dt);
      }
    }

    /* animation */
    const swing = Math.sin(s.walkPhase) * 0.55 * (walking ? 1 : 0.15);
    rig.leftLeg.rotation.x = swing;
    rig.rightLeg.rotation.x = -swing;
    rig.leftArm.rotation.x = -swing * 0.8;
    rig.rightArm.rotation.x = swing * 0.8;
    rig.leftArm.rotation.z = 0.09;
    rig.rightArm.rotation.z = -0.09;
    if (s.attackAnim > 0) {
      const p = Math.sin((1 - s.attackAnim / 0.34) * PI);
      rig.rightArm.rotation.x = -1.95 * p;
      rig.body.rotation.y = -0.25 * p;
    } else {
      rig.body.rotation.y = THREE.MathUtils.damp(rig.body.rotation.y, 0, 10, dt);
    }
    rig.body.rotation.x = THREE.MathUtils.damp(
      rig.body.rotation.x,
      s.stun > 0 ? -0.22 : hostile ? 0.09 : 0,
      10,
      dt,
    );
    rig.body.position.y = Math.abs(Math.sin(s.walkPhase)) * 0.035 * (walking ? 1 : 0);

    visual.rotation.y = s.yaw;
    visual.rotation.x = 0;
    visual.scale.setScalar(1 + s.hitFlash * 0.065);
    outer.position.set(s.x, groundYAt(s.x, s.z), s.z);

    /* health bar + hostile marker */
    const bar = barRef.current;
    const fill = fillRef.current;
    if (bar) {
      bar.visible = hostile && dist < 22;
      bar.quaternion.copy(state.camera.quaternion);
    }
    if (fill) {
      const ratio = Math.max(0, s.hp / s.maxHp);
      fill.scale.x = ratio;
      fill.position.x = -(1 - ratio) * 0.29;
      const mat = fill.material as THREE.MeshBasicMaterial;
      mat.color.set(ratio > 0.55 ? '#7dff9a' : ratio > 0.28 ? '#ffd23f' : '#ff4d5e');
    }
    const marker = markerRef.current;
    if (marker) {
      marker.visible = hostile && dist < 42;
      marker.rotation.y += dt * 2.8;
      marker.position.y = 2.95 + Math.sin(state.clock.elapsedTime * 4 + index) * 0.07;
    }
  });

  return (
    <group ref={outerRef} position={[spawn.x, SLAB_TOP, spawn.z]}>
      <group ref={visualRef} position={[0, 0, 0]} rotation-y={spawn.yaw}>
        <NpcModel
          ref={rigRef}
          shirt={look.shirt}
          pants={look.pants}
          skin={look.skin}
          hair={look.hair}
          scarf={look.scarf}
          bulk
        />
      </group>
      {/* health bar (billboarded in useFrame) */}
      <group ref={barRef} position={[0, 2.62, 0]} visible={false}>
        <mesh>
          <planeGeometry args={[0.66, 0.1]} />
          <meshBasicMaterial color="#0b0714" transparent opacity={0.82} depthWrite={false} />
        </mesh>
        <mesh ref={fillRef} position={[0, 0, 0.01]}>
          <planeGeometry args={[0.58, 0.055]} />
          <meshBasicMaterial color="#7dff9a" toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
      {/* hostile marker */}
      <mesh ref={markerRef} position={[0, 2.98, 0]} visible={false}>
        <octahedronGeometry args={[0.095, 0]} />
        <meshBasicMaterial color="#ff3b4e" toneMapped={false} />
      </mesh>
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Group export                                                        */
/* ------------------------------------------------------------------ */

const Pedestrians = () => (
  <group>
    <KaleBhau />
    {PEDESTRIANS.map((def, i) => (
      <Pedestrian key={i} def={def} index={i} />
    ))}
    {ENEMY_SPAWNS.map((_, i) => (
      <Goon key={i} index={i} />
    ))}
  </group>
);

export default Pedestrians;
