import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { groundYAt } from '../../game/city';
import { getGlowTexture } from '../../game/textures';
import { useGame } from '../../game/store';
import type { ThemeName } from '../../game/themes';
import {
  VEHICLES,
  VEHICLE_DIMS,
  sampleRoute,
  trafficObstacleAhead,
  vehicleRuntime,
} from '../../game/vehicles';
import type { VehicleDef, VehicleModel } from '../../game/vehicles';

const PI = Math.PI;

function approach(current: number, target: number, maxDelta: number) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return target;
}

function normAngle(a: number) {
  while (a > PI) a -= PI * 2;
  while (a < -PI) a += PI * 2;
  return a;
}

function dampAngle(current: number, target: number, lambda: number, dt: number) {
  return current + normAngle(target - current) * (1 - Math.exp(-lambda * dt));
}

/* ------------------------------------------------------------------ */
/* Shared bits                                                         */
/* ------------------------------------------------------------------ */

interface CallbackRef {
  (el: THREE.Group | null): void;
}

const Wheel = ({
  x,
  z,
  radius,
  width,
  register,
}: {
  x: number;
  z: number;
  radius: number;
  width: number;
  register: CallbackRef;
}) => (
  <group position={[x, radius, z]}>
    <group rotation-z={PI / 2}>
      <group ref={register}>
        <mesh castShadow>
          <cylinderGeometry args={[radius, radius, width, 18]} />
          <meshStandardMaterial color="#111218" roughness={0.88} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[radius * 0.58, radius * 0.58, width + 0.025, 14]} />
          <meshStandardMaterial color="#aeb2bf" metalness={0.85} roughness={0.32} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, width + 0.05, 10]} />
          <meshStandardMaterial color="#262833" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* spoke bar makes wheel rotation readable */}
        <mesh>
          <boxGeometry args={[radius * 1.04, width + 0.035, 0.07]} />
          <meshStandardMaterial color="#d7dae3" metalness={0.75} roughness={0.35} />
        </mesh>
      </group>
    </group>
  </group>
);

const HeadlightGlow = ({ x, y, z, color = '#ffd89a', scale = 1.25 }: { x: number; y: number; z: number; color?: string; scale?: number }) => (
  <sprite position={[x, y, z]} scale={[scale, scale, 1]}>
    <spriteMaterial
      map={getGlowTexture()}
      color={color}
      transparent
      opacity={0.8}
      blending={THREE.AdditiveBlending}
      depthWrite={false}
      toneMapped={false}
    />
  </sprite>
);

/* ------------------------------------------------------------------ */
/* Four-wheeled cars                                                   */
/* ------------------------------------------------------------------ */

interface CarShape {
  len: number;
  wid: number;
  clear: number;
  bodyH: number;
  cabinLen: number;
  cabinWid: number;
  cabinH: number;
  cabinZ: number;
  wheelR: number;
  wheelW: number;
  frontZ: number;
  rearZ: number;
  stripe?: boolean;
  spoiler?: boolean;
  roofRails?: boolean;
  scoop?: boolean;
}

const CAR_SHAPES: Record<Exclude<VehicleModel, 'auto'>, CarShape> = {
  sedan: {
    len: 4.4, wid: 1.84, clear: 0.32, bodyH: 0.6, cabinLen: 2.05, cabinWid: 1.56, cabinH: 0.52,
    cabinZ: -0.12, wheelR: 0.35, wheelW: 0.24, frontZ: 1.36, rearZ: -1.36,
  },
  hatch: {
    len: 3.8, wid: 1.74, clear: 0.3, bodyH: 0.6, cabinLen: 2.15, cabinWid: 1.5, cabinH: 0.58,
    cabinZ: -0.28, wheelR: 0.33, wheelW: 0.23, frontZ: 1.2, rearZ: -1.18,
  },
  muscle: {
    len: 4.6, wid: 1.92, clear: 0.3, bodyH: 0.54, cabinLen: 1.65, cabinWid: 1.55, cabinH: 0.46,
    cabinZ: -0.35, wheelR: 0.36, wheelW: 0.27, frontZ: 1.42, rearZ: -1.4, stripe: true, spoiler: true, scoop: true,
  },
  suv: {
    len: 4.7, wid: 1.94, clear: 0.38, bodyH: 0.78, cabinLen: 2.65, cabinWid: 1.72, cabinH: 0.62,
    cabinZ: -0.12, wheelR: 0.41, wheelW: 0.28, frontZ: 1.42, rearZ: -1.42, roofRails: true,
  },
};

const CAR_PAINT = { metalness: 0.55, roughness: 0.32 };
const TRIM = '#14151d';
const CHROME = '#c9ccd8';
const GLASS = '#0d1726';

const CarModel = ({
  def,
  shape,
  registerWheel,
}: {
  def: VehicleDef;
  shape: CarShape;
  registerWheel: (i: number) => CallbackRef;
}) => {
  const { len, wid, clear, bodyH, cabinLen, cabinWid, cabinH, cabinZ, wheelR, wheelW, frontZ, rearZ } = shape;
  const bodyY = clear + bodyH / 2;
  const bodyTop = clear + bodyH;
  const bodyFront = len / 2;
  const bodyRear = -len / 2;
  const cabinY = bodyTop + cabinH / 2;
  const roofY = bodyTop + cabinH;
  const headY = bodyY + 0.08;
  const pillarX = cabinWid / 2 - 0.03;

  return (
    <group>
      {/* main body */}
      <mesh position={[0, bodyY, 0]} castShadow receiveShadow>
        <boxGeometry args={[wid, bodyH, len]} />
        <meshStandardMaterial color={def.color} {...CAR_PAINT} />
      </mesh>
      {/* rocker / lower skirt */}
      <mesh position={[0, clear + 0.06, 0]}>
        <boxGeometry args={[wid + 0.035, 0.16, len - 0.24]} />
        <meshStandardMaterial color={TRIM} roughness={0.7} metalness={0.25} />
      </mesh>
      {/* bonnet + boot character lines */}
      <mesh position={[0, bodyTop + 0.012, bodyFront - 0.62]}>
        <boxGeometry args={[wid - 0.3, 0.024, 0.9]} />
        <meshStandardMaterial color={def.color} {...CAR_PAINT} />
      </mesh>

      {/* glasshouse */}
      <mesh position={[0, cabinY, cabinZ]} castShadow>
        <boxGeometry args={[cabinWid, cabinH, cabinLen]} />
        <meshStandardMaterial color={GLASS} metalness={0.78} roughness={0.12} emissive="#0b1b2c" emissiveIntensity={0.25} />
      </mesh>
      {/* roof */}
      <mesh position={[0, roofY + 0.035, cabinZ]} castShadow>
        <boxGeometry args={[cabinWid - 0.02, 0.075, cabinLen - 0.26]} />
        <meshStandardMaterial color={def.color} {...CAR_PAINT} />
      </mesh>
      {/* pillars (A, B, C) */}
      {[-1, 1].map((side) => (
        <group key={side}>
          {[cabinLen / 2 - 0.05, -cabinLen / 2 + 0.06, cabinZ > -0.2 ? 0.12 : -0.02].map((zLocal, i) => (
            <mesh key={i} position={[side * pillarX, cabinY, cabinZ + zLocal]}>
              <boxGeometry args={[0.075, cabinH, i === 2 ? 0.075 : 0.11]} />
              <meshStandardMaterial color={i === 2 ? TRIM : def.color} {...(i === 2 ? { roughness: 0.6 } : CAR_PAINT)} />
            </mesh>
          ))}
          {/* side mirrors */}
          <mesh position={[side * (cabinWid / 2 + 0.09), bodyTop + cabinH * 0.48, cabinZ + cabinLen / 2 - 0.12]} castShadow>
            <boxGeometry args={[0.17, 0.09, 0.19]} />
            <meshStandardMaterial color={def.color} {...CAR_PAINT} />
          </mesh>
          {/* door handles */}
          <mesh position={[side * (wid / 2 + 0.018), bodyTop - 0.16, 0.22]}>
            <boxGeometry args={[0.028, 0.035, 0.2]} />
            <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[side * (wid / 2 + 0.018), bodyTop - 0.16, -0.78]}>
            <boxGeometry args={[0.028, 0.035, 0.2]} />
            <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* bumpers */}
      <mesh position={[0, clear + 0.12, bodyFront + 0.02]}>
        <boxGeometry args={[wid + 0.05, 0.22, 0.22]} />
        <meshStandardMaterial color={TRIM} roughness={0.55} metalness={0.4} />
      </mesh>
      <mesh position={[0, clear + 0.12, bodyRear - 0.02]}>
        <boxGeometry args={[wid + 0.05, 0.22, 0.22]} />
        <meshStandardMaterial color={TRIM} roughness={0.55} metalness={0.4} />
      </mesh>

      {/* grille */}
      <mesh position={[0, headY - 0.08, bodyFront + 0.015]}>
        <boxGeometry args={[wid * 0.42, 0.16, 0.05]} />
        <meshStandardMaterial color="#0b0c12" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* headlights */}
      {[-1, 1].map((side) => (
        <group key={`light-${side}`}>
          <mesh position={[side * (wid / 2 - 0.33), headY, bodyFront + 0.012]}>
            <boxGeometry args={[0.36, 0.13, 0.06]} />
            <meshBasicMaterial color="#fff2c8" toneMapped={false} />
          </mesh>
          <HeadlightGlow x={side * (wid / 2 - 0.33)} y={headY} z={bodyFront + 0.18} />
          {/* taillights */}
          <mesh position={[side * (wid / 2 - 0.31), headY + 0.03, bodyRear - 0.012]}>
            <boxGeometry args={[0.38, 0.12, 0.06]} />
            <meshBasicMaterial color="#ff3347" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* number plates */}
      <mesh position={[0, clear + 0.14, bodyFront + 0.14]}>
        <boxGeometry args={[0.46, 0.13, 0.025]} />
        <meshStandardMaterial color="#ece5d2" roughness={0.55} />
      </mesh>
      <mesh position={[0, clear + 0.2, bodyRear - 0.14]}>
        <boxGeometry args={[0.46, 0.13, 0.025]} />
        <meshStandardMaterial color="#ece5d2" roughness={0.55} />
      </mesh>

      {/* performance details */}
      {shape.stripe && (
        <group>
          {[-1, 1].map((side) => (
            <group key={side}>
              <mesh position={[side * 0.13, bodyTop + 0.028, (cabinZ + cabinLen / 2 + bodyFront) / 2]}>
                <boxGeometry args={[0.2, 0.015, bodyFront - (cabinZ + cabinLen / 2) - 0.12]} />
                <meshStandardMaterial color={def.accent} roughness={0.45} metalness={0.3} />
              </mesh>
              <mesh position={[side * 0.13, bodyTop + 0.028, (cabinZ - cabinLen / 2 + bodyRear) / 2]}>
                <boxGeometry args={[0.2, 0.015, cabinZ - cabinLen / 2 - bodyRear - 0.12]} />
                <meshStandardMaterial color={def.accent} roughness={0.45} metalness={0.3} />
              </mesh>
              <mesh position={[side * 0.13, roofY + 0.078, cabinZ]}>
                <boxGeometry args={[0.2, 0.015, cabinLen - 0.34]} />
                <meshStandardMaterial color={def.accent} roughness={0.45} metalness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      )}
      {shape.scoop && (
        <mesh position={[0, bodyTop + 0.075, bodyFront - 0.85]} castShadow>
          <boxGeometry args={[0.52, 0.11, 0.72]} />
          <meshStandardMaterial color={TRIM} roughness={0.5} metalness={0.4} />
        </mesh>
      )}
      {shape.spoiler && (
        <group position={[0, 0, bodyRear + 0.25]}>
          <mesh position={[0, bodyTop + 0.24, 0]} castShadow>
            <boxGeometry args={[wid - 0.16, 0.07, 0.36]} />
            <meshStandardMaterial color={def.color} {...CAR_PAINT} />
          </mesh>
          {[-0.6, 0.6].map((x) => (
            <mesh key={x} position={[x, bodyTop + 0.12, 0]}>
              <boxGeometry args={[0.08, 0.24, 0.2]} />
              <meshStandardMaterial color={TRIM} roughness={0.55} metalness={0.35} />
            </mesh>
          ))}
        </group>
      )}
      {shape.roofRails && (
        <group>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * (cabinWid / 2 - 0.18), roofY + 0.11, cabinZ]}>
              <boxGeometry args={[0.06, 0.055, cabinLen - 0.5]} />
              <meshStandardMaterial color={TRIM} roughness={0.5} metalness={0.5} />
            </mesh>
          ))}
        </group>
      )}

      {/* wheels */}
      <Wheel x={-(wid / 2 - 0.06)} z={frontZ} radius={wheelR} width={wheelW} register={registerWheel(0)} />
      <Wheel x={wid / 2 - 0.06} z={frontZ} radius={wheelR} width={wheelW} register={registerWheel(1)} />
      <Wheel x={-(wid / 2 - 0.06)} z={rearZ} radius={wheelR} width={wheelW} register={registerWheel(2)} />
      <Wheel x={wid / 2 - 0.06} z={rearZ} radius={wheelR} width={wheelW} register={registerWheel(3)} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Auto rickshaw                                                       */
/* ------------------------------------------------------------------ */

const AutoModel = ({
  def,
  registerWheel,
}: {
  def: VehicleDef;
  registerWheel: (i: number) => CallbackRef;
}) => {
  const yellow = def.color;
  const accent = def.accent;
  const paint = { metalness: 0.35, roughness: 0.42 };
  return (
    <group>
      {/* rear body */}
      <mesh position={[0, 0.66, -0.36]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 0.62, 1.8]} />
        <meshStandardMaterial color={yellow} {...paint} />
      </mesh>
      {/* green lower band */}
      <mesh position={[0, 0.43, -0.36]}>
        <boxGeometry args={[1.32, 0.18, 1.82]} />
        <meshStandardMaterial color={accent} {...paint} />
      </mesh>
      {/* nose */}
      <mesh position={[0, 0.58, 0.94]} castShadow>
        <boxGeometry args={[0.98, 0.46, 0.6]} />
        <meshStandardMaterial color={yellow} {...paint} />
      </mesh>
      <mesh position={[0, 0.36, 1.24]}>
        <boxGeometry args={[0.86, 0.16, 0.1]} />
        <meshStandardMaterial color={TRIM} roughness={0.55} metalness={0.4} />
      </mesh>
      {/* green roof canopy */}
      <mesh position={[0, 1.74, -0.14]} castShadow>
        <boxGeometry args={[1.38, 0.11, 2.34]} />
        <meshStandardMaterial color={accent} {...paint} />
      </mesh>
      {/* rear panel + side pillars */}
      <mesh position={[0, 1.3, -1.24]} castShadow>
        <boxGeometry args={[1.3, 0.76, 0.08]} />
        <meshStandardMaterial color={yellow} {...paint} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 0.63, 1.31, 0.86]} rotation-z={side * -0.05}>
            <boxGeometry args={[0.075, 0.8, 0.075]} />
            <meshStandardMaterial color={accent} {...paint} />
          </mesh>
          <mesh position={[side * 0.63, 1.31, -0.58]}>
            <boxGeometry args={[0.075, 0.8, 0.075]} />
            <meshStandardMaterial color={accent} {...paint} />
          </mesh>
          <mesh position={[side * 0.62, 0.87, -0.58]}>
            <boxGeometry args={[0.065, 0.065, 0.7]} />
            <meshStandardMaterial color={TRIM} roughness={0.55} metalness={0.4} />
          </mesh>
          {/* taillights */}
          <mesh position={[side * 0.44, 0.78, -1.29]}>
            <boxGeometry args={[0.22, 0.11, 0.04]} />
            <meshBasicMaterial color="#ff3347" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* windscreen */}
      <mesh position={[0, 1.35, 0.9]} rotation-x={-0.2} castShadow>
        <boxGeometry args={[1.12, 0.66, 0.06]} />
        <meshStandardMaterial color={GLASS} metalness={0.78} roughness={0.12} emissive="#0b1b2c" emissiveIntensity={0.25} />
      </mesh>
      {/* bench seats */}
      <mesh position={[0, 1.0, -0.42]} castShadow>
        <boxGeometry args={[1.08, 0.55, 0.56]} />
        <meshStandardMaterial color="#3a2a24" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.22, -0.66]}>
        <boxGeometry args={[1.08, 0.5, 0.12]} />
        <meshStandardMaterial color="#4a342b" roughness={0.85} />
      </mesh>
      {/* handlebar */}
      <mesh position={[0, 1.08, 0.82]} rotation-x={0.4}>
        <boxGeometry args={[0.62, 0.045, 0.045]} />
        <meshStandardMaterial color="#1c1d26" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* single headlamp */}
      <mesh position={[0, 0.78, 1.25]}>
        <sphereGeometry args={[0.13, 12, 10]} />
        <meshBasicMaterial color="#fff2c8" toneMapped={false} />
      </mesh>
      <HeadlightGlow x={0} y={0.78} z={1.45} scale={1.7} />
      {/* number plate */}
      <mesh position={[0, 0.46, 1.3]}>
        <boxGeometry args={[0.4, 0.12, 0.03]} />
        <meshStandardMaterial color="#ece5d2" roughness={0.55} />
      </mesh>

      <Wheel x={0} z={1.02} radius={0.28} width={0.2} register={registerWheel(0)} />
      <Wheel x={-0.62} z={-0.82} radius={0.28} width={0.2} register={registerWheel(1)} />
      <Wheel x={0.62} z={-0.82} radius={0.28} width={0.2} register={registerWheel(2)} />
    </group>
  );
};

/* ------------------------------------------------------------------ */
/* Vehicle wrapper: renders model + drives background traffic          */
/* ------------------------------------------------------------------ */

const Vehicle = ({ def, theme }: { def: VehicleDef; theme: ThemeName }) => {
  const rt = vehicleRuntime[def.id];
  const groupRef = useRef<THREE.Group>(null);
  const tiltRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<(THREE.Group | null)[]>([null, null, null, null]);
  const active = useGame((s) => s.inVehicle === def.id);
  const dims = VEHICLE_DIMS[def.model];
  const shape = def.model !== 'auto' ? CAR_SHAPES[def.model] : null;

  const registerWheel = useMemo(
    () => (i: number): CallbackRef =>
      (el) => {
        wheelRefs.current[i] = el;
      },
    [],
  );

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const g = useGame.getState();
    const frozen = g.phase === 'paused' || g.phase === 'wasted' || g.phase === 'victory';

    if (!frozen) {
      if (def.kind === 'traffic' && def.route) {
        const route = def.route;
        const here = sampleRoute(route, rt.s);
        const blocked = trafficObstacleAhead(here.x, here.z, here.dx, here.dz);
        const cruise = def.cruise ?? 9;
        const target = blocked ? 0 : cruise;
        rt.speed = approach(rt.speed, target, (blocked ? 17 : 4.2) * dt);
        rt.s += rt.speed * dt;
        const p = sampleRoute(route, rt.s);
        rt.x = p.x;
        rt.z = p.z;
        rt.yaw = dampAngle(rt.yaw, Math.atan2(p.dx, p.dz), 4.6, dt);
        rt.steer = 0;
        rt.wheelSpin += (rt.speed * dt) / dims.wheelR;
      } else if (!rt.isPlayer) {
        // Parked car (or one just vacated by the player) coasts to a stop.
        rt.speed = approach(rt.speed, 0, 9 * dt);
        rt.steer = approach(rt.steer, 0, 3.5 * dt);
        rt.wheelSpin += (rt.speed * dt) / dims.wheelR;
      } else {
        rt.wheelSpin += (rt.speed * dt) / dims.wheelR;
      }
    }

    const group = groupRef.current;
    if (!group) return;
    group.position.set(rt.x, groundYAt(rt.x, rt.z), rt.z);
    group.rotation.y = rt.yaw;

    if (tiltRef.current) {
      const speedFrac = Math.min(1, Math.abs(rt.speed) / 26);
      const roll = -rt.steer * 0.075 * speedFrac * Math.sign(rt.speed || 0);
      tiltRef.current.rotation.z = THREE.MathUtils.damp(tiltRef.current.rotation.z, roll, 6, dt);
      tiltRef.current.rotation.x = THREE.MathUtils.damp(
        tiltRef.current.rotation.x,
        rt.isPlayer ? -0.012 * speedFrac : 0,
        5,
        dt,
      );
      tiltRef.current.position.y = rt.isPlayer
        ? Math.sin(state.clock.elapsedTime * 21) * 0.006 * speedFrac
        : 0;
    }
    wheelRefs.current.forEach((w) => {
      if (w) w.rotation.y = rt.wheelSpin;
    });
  });

  return (
    <group ref={groupRef} position={[rt.x, 0, rt.z]} rotation-y={rt.yaw}>
      <group ref={tiltRef}>
        {shape ? (
          <CarModel def={def} shape={shape} registerWheel={registerWheel} />
        ) : (
          <AutoModel def={def} registerWheel={registerWheel} />
        )}
      </group>
      {active && (
        <pointLight
          position={[0, 1.15, dims.halfLen + 1.5]}
          intensity={theme === 'night' ? 22 : 3}
          distance={15}
          decay={2}
          color="#ffe0aa"
        />
      )}
    </group>
  );
};

const Vehicles = ({ theme }: { theme: ThemeName }) => (
  <group>
    {VEHICLES.map((def) => (
      <Vehicle key={def.id} def={def} theme={theme} />
    ))}
  </group>
);

export default Vehicles;
