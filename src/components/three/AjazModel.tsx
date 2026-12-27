import { forwardRef, useImperativeHandle, useRef, type RefObject } from 'react';
import * as THREE from 'three';

/**
 * Ajaz — 28, Pune.
 * Procedural low-poly hero: rectangular spectacles, black jacket, white sleeves
 * with a yellow stripe, black trousers, black sneakers with pale soles.
 *
 * Model faces +Z, stands on y = 0, and is ~1.79 m tall after the 0.94 scale.
 */
export interface AzazRig {
  root: THREE.Group;
  body: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
}

const INK = '#0e0f16';
const JACKET = '#15161f';
const JACKET_EDGE = '#22242f';
const SLEEVE = '#f3efe4';
const STRIPE = '#ffd23f';
const TROUSER = '#111219';
const SKIN = '#b9794f';
const SKIN_LIGHT = '#c98a5e';
const SKIN_DARK = '#9c6240';
const HAIR = '#121016';
const FRAME = '#0a0a0f';

const AjazModel = forwardRef<AzazRig>(function AjazModel(_props, ref) {
  const rootRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Group>(null!);
  const torsoRef = useRef<THREE.Group>(null!);
  const headRef = useRef<THREE.Group>(null!);
  const leftArmRef = useRef<THREE.Group>(null!);
  const rightArmRef = useRef<THREE.Group>(null!);
  const leftLegRef = useRef<THREE.Group>(null!);
  const rightLegRef = useRef<THREE.Group>(null!);

  useImperativeHandle(
    ref,
    () => ({
      root: rootRef.current,
      body: bodyRef.current,
      torso: torsoRef.current,
      head: headRef.current,
      leftArm: leftArmRef.current,
      rightArm: rightArmRef.current,
      leftLeg: leftLegRef.current,
      rightLeg: rightLegRef.current,
    }),
    [],
  );

  const leg = (side: -1 | 1, legRef: RefObject<THREE.Group | null>) => (
    <group key={side} ref={legRef} position={[side * 0.135, 0.93, 0]}>
      {/* black trouser leg */}
      <mesh position={[0, -0.41, 0]} castShadow>
        <boxGeometry args={[0.205, 0.74, 0.245]} />
        <meshStandardMaterial color={TROUSER} roughness={0.86} />
      </mesh>
      {/* pressed crease / thigh seam */}
      <mesh position={[0, -0.34, 0.124]}>
        <boxGeometry args={[0.016, 0.58, 0.006]} />
        <meshStandardMaterial color="#2a2c38" roughness={0.7} />
      </mesh>
      {/* trouser cuff */}
      <mesh position={[0, -0.775, 0]}>
        <boxGeometry args={[0.215, 0.065, 0.255]} />
        <meshStandardMaterial color="#0b0c12" roughness={0.9} />
      </mesh>
      {/* black sneaker: pale sole, dark upper, laces */}
      <mesh position={[0, -0.885, 0.055]} castShadow>
        <boxGeometry args={[0.21, 0.07, 0.375]} />
        <meshStandardMaterial color="#d9d5cc" roughness={0.65} />
      </mesh>
      <mesh position={[0, -0.838, 0.06]} castShadow>
        <boxGeometry args={[0.196, 0.085, 0.35]} />
        <meshStandardMaterial color="#0d0e14" roughness={0.55} />
      </mesh>
      <mesh position={[0, -0.846, -0.082]}>
        <boxGeometry args={[0.198, 0.06, 0.13]} />
        <meshStandardMaterial color={INK} roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.82, 0.04]}>
        <boxGeometry args={[0.13, 0.055, 0.12]} />
        <meshStandardMaterial color="#181a22" roughness={0.8} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, -0.793, 0.075 + i * 0.052]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.105, 0.012, 0.018]} />
          <meshStandardMaterial color="#c7c3b9" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, -0.872, 0.238]}>
        <boxGeometry args={[0.17, 0.045, 0.02]} />
        <meshStandardMaterial color="#2a2c36" roughness={0.5} />
      </mesh>
    </group>
  );

  const arm = (side: -1 | 1, armRef: RefObject<THREE.Group | null>) => (
    <group key={side} ref={armRef} position={[side * 0.365, 0.525, 0]}>
      {/* black jacket shoulder cap */}
      <mesh position={[0, 0.01, 0]} castShadow>
        <sphereGeometry args={[0.128, 12, 10]} />
        <meshStandardMaterial color={JACKET} roughness={0.78} />
      </mesh>
      <mesh position={[0, -0.075, 0]} castShadow>
        <cylinderGeometry args={[0.112, 0.102, 0.17, 12]} />
        <meshStandardMaterial color={JACKET} roughness={0.78} />
      </mesh>
      {/* white sleeve, upper */}
      <mesh position={[0, -0.25, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.09, 0.26, 12]} />
        <meshStandardMaterial color={SLEEVE} roughness={0.72} />
      </mesh>
      {/* yellow stripe wrapping the bicep */}
      <mesh position={[0, -0.245, 0]}>
        <cylinderGeometry args={[0.104, 0.101, 0.075, 12]} />
        <meshStandardMaterial color={STRIPE} roughness={0.5} emissive="#4a3300" emissiveIntensity={0.25} />
      </mesh>
      {/* white sleeve, forearm */}
      <mesh position={[0, -0.42, 0]} castShadow>
        <cylinderGeometry args={[0.088, 0.074, 0.24, 12]} />
        <meshStandardMaterial color={SLEEVE} roughness={0.72} />
      </mesh>
      {/* second, thinner yellow band above the cuff */}
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.079, 0.078, 0.04, 12]} />
        <meshStandardMaterial color={STRIPE} roughness={0.5} emissive="#4a3300" emissiveIntensity={0.25} />
      </mesh>
      {/* black cuff */}
      <mesh position={[0, -0.57, 0]} castShadow>
        <cylinderGeometry args={[0.077, 0.072, 0.1, 12]} />
        <meshStandardMaterial color={INK} roughness={0.8} />
      </mesh>
      {/* hand */}
      <mesh position={[0, -0.665, 0.01]} castShadow>
        <sphereGeometry args={[0.086, 12, 10]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
      <mesh position={[side * -0.05, -0.65, 0.055]} rotation={[0.3, 0, side * 0.5]}>
        <boxGeometry args={[0.04, 0.09, 0.055]} />
        <meshStandardMaterial color={SKIN_LIGHT} roughness={0.7} />
      </mesh>
    </group>
  );

  return (
    <group ref={rootRef}>
      <group ref={bodyRef} scale={0.94}>
        {/* pelvis / belt line */}
        <mesh position={[0, 0.94, 0]} castShadow>
          <boxGeometry args={[0.46, 0.17, 0.275]} />
          <meshStandardMaterial color={INK} roughness={0.84} />
        </mesh>
        <mesh position={[0, 1.005, 0.14]}>
          <boxGeometry args={[0.09, 0.045, 0.02]} />
          <meshStandardMaterial color="#c9c5bb" metalness={0.75} roughness={0.3} />
        </mesh>

        {leg(-1, leftLegRef)}
        {leg(1, rightLegRef)}

        {/* upper body */}
        <group ref={torsoRef} position={[0, 0.94, 0]}>
          {/* black jacket body */}
          <mesh position={[0, 0.315, 0]} castShadow>
            <boxGeometry args={[0.575, 0.6, 0.35]} />
            <meshStandardMaterial color={JACKET} roughness={0.78} />
          </mesh>
          {/* shoulder yoke */}
          <mesh position={[0, 0.55, 0]} castShadow>
            <boxGeometry args={[0.665, 0.13, 0.345]} />
            <meshStandardMaterial color={JACKET_EDGE} roughness={0.72} />
          </mesh>
          {/* hem */}
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.595, 0.075, 0.365]} />
            <meshStandardMaterial color="#0a0b11" roughness={0.86} />
          </mesh>
          {/* zip placket */}
          <mesh position={[0, 0.315, 0.179]}>
            <boxGeometry args={[0.036, 0.5, 0.02]} />
            <meshStandardMaterial color="#4a4d5c" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.5, 0.192]}>
            <boxGeometry args={[0.05, 0.036, 0.018]} />
            <meshStandardMaterial color="#c7c3bb" metalness={0.7} roughness={0.3} />
          </mesh>
          {/* white tee at the collar */}
          <mesh position={[0, 0.555, 0.165]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.095, 0.095, 0.03]} />
            <meshStandardMaterial color="#f1ede3" roughness={0.8} />
          </mesh>
          {/* lapels */}
          <mesh position={[-0.085, 0.52, 0.186]} rotation={[0.05, 0, -0.36]}>
            <boxGeometry args={[0.075, 0.19, 0.024]} />
            <meshStandardMaterial color={JACKET_EDGE} roughness={0.7} />
          </mesh>
          <mesh position={[0.085, 0.52, 0.186]} rotation={[0.05, 0, 0.36]}>
            <boxGeometry args={[0.075, 0.19, 0.024]} />
            <meshStandardMaterial color={JACKET_EDGE} roughness={0.7} />
          </mesh>
          {/* chest pocket + hip pockets */}
          <mesh position={[0.155, 0.43, 0.18]}>
            <boxGeometry args={[0.115, 0.022, 0.018]} />
            <meshStandardMaterial color="#2b2e3a" roughness={0.7} />
          </mesh>
          <mesh position={[-0.17, 0.16, 0.182]} rotation={[0, 0, 0.18]}>
            <boxGeometry args={[0.12, 0.026, 0.018]} />
            <meshStandardMaterial color="#2b2e3a" roughness={0.7} />
          </mesh>
          <mesh position={[0.17, 0.16, 0.182]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[0.12, 0.026, 0.018]} />
            <meshStandardMaterial color="#2b2e3a" roughness={0.7} />
          </mesh>

          {arm(-1, leftArmRef)}
          {arm(1, rightArmRef)}
        </group>

        {/* neck */}
        <mesh position={[0, 1.585, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.1, 0.14, 12]} />
          <meshStandardMaterial color={SKIN_DARK} roughness={0.75} />
        </mesh>

        {/* head */}
        <group ref={headRef} position={[0, 1.7, 0]}>
          {/* skull */}
          <mesh scale={[0.93, 1.06, 0.96]} castShadow>
            <sphereGeometry args={[0.22, 20, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.72} />
          </mesh>
          {/* jaw and chin */}
          <mesh position={[0, -0.085, 0.032]} castShadow>
            <boxGeometry args={[0.285, 0.18, 0.275]} />
            <meshStandardMaterial color={SKIN} roughness={0.76} />
          </mesh>
          <mesh position={[0, -0.165, 0.1]}>
            <boxGeometry args={[0.13, 0.06, 0.12]} />
            <meshStandardMaterial color={SKIN_DARK} roughness={0.78} />
          </mesh>
          {/* ears */}
          <mesh position={[-0.205, -0.005, -0.005]} scale={[0.45, 1, 0.8]} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={SKIN_DARK} roughness={0.78} />
          </mesh>
          <mesh position={[0.205, -0.005, -0.005]} scale={[0.45, 1, 0.8]} castShadow>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={SKIN_DARK} roughness={0.78} />
          </mesh>
          {/* hair cap with a swept quiff */}
          <mesh position={[0, 0.035, -0.022]} rotation={[-0.12, 0, 0]} scale={[0.965, 1.02, 0.985]} castShadow>
            <sphereGeometry args={[0.228, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
            <meshStandardMaterial color={HAIR} roughness={0.92} />
          </mesh>
          <mesh position={[0.02, 0.178, 0.1]} rotation={[-0.28, 0, 0.06]} castShadow>
            <boxGeometry args={[0.29, 0.09, 0.2]} />
            <meshStandardMaterial color={HAIR} roughness={0.92} />
          </mesh>
          <mesh position={[0.085, 0.205, 0.145]} rotation={[-0.36, 0, 0.18]} castShadow>
            <boxGeometry args={[0.15, 0.07, 0.16]} />
            <meshStandardMaterial color="#17131c" roughness={0.92} />
          </mesh>
          {/* sideburns */}
          <mesh position={[-0.203, 0.03, 0.035]}>
            <boxGeometry args={[0.03, 0.14, 0.07]} />
            <meshStandardMaterial color={HAIR} roughness={0.92} />
          </mesh>
          <mesh position={[0.203, 0.03, 0.035]}>
            <boxGeometry args={[0.03, 0.14, 0.07]} />
            <meshStandardMaterial color={HAIR} roughness={0.92} />
          </mesh>
          {/* brows */}
          <mesh position={[-0.088, 0.072, 0.2]} rotation={[0, 0, -0.14]}>
            <boxGeometry args={[0.095, 0.018, 0.02]} />
            <meshStandardMaterial color={HAIR} roughness={0.9} />
          </mesh>
          <mesh position={[0.088, 0.072, 0.2]} rotation={[0, 0, 0.14]}>
            <boxGeometry args={[0.095, 0.018, 0.02]} />
            <meshStandardMaterial color={HAIR} roughness={0.9} />
          </mesh>
          {/* eyes behind the lenses */}
          <mesh position={[-0.088, 0.02, 0.202]} scale={[1, 0.75, 0.4]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial color="#f2eadf" roughness={0.5} />
          </mesh>
          <mesh position={[0.088, 0.02, 0.202]} scale={[1, 0.75, 0.4]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial color="#f2eadf" roughness={0.5} />
          </mesh>
          <mesh position={[-0.088, 0.02, 0.216]}>
            <sphereGeometry args={[0.014, 8, 6]} />
            <meshStandardMaterial color="#2a170f" roughness={0.4} />
          </mesh>
          <mesh position={[0.088, 0.02, 0.216]}>
            <sphereGeometry args={[0.014, 8, 6]} />
            <meshStandardMaterial color="#2a170f" roughness={0.4} />
          </mesh>
          {/* nose */}
          <mesh position={[0, -0.022, 0.222]} rotation={[0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.05, 0.115, 0.085]} />
            <meshStandardMaterial color={SKIN_LIGHT} roughness={0.74} />
          </mesh>
          {/* mouth — a confident half-smile */}
          <mesh position={[0.006, -0.108, 0.176]} rotation={[0, 0, 0.07]}>
            <boxGeometry args={[0.095, 0.016, 0.018]} />
            <meshStandardMaterial color="#5b2c2b" roughness={0.7} />
          </mesh>

          {/* RECTANGULAR SPECTACLES */}
          <group position={[0, 0.03, 0.232]}>
            {([-1, 1] as const).map((side) => (
              <group key={side} position={[side * 0.093, 0, 0]}>
                {/* tinted rectangular lenses */}
                <mesh position={[0, 0, -0.008]}>
                  <boxGeometry args={[0.158, 0.094, 0.008]} />
                  <meshStandardMaterial
                    color="#16354a"
                    roughness={0.08}
                    metalness={0.45}
                    transparent
                    opacity={0.5}
                  />
                </mesh>
                {/* frame bars */}
                <mesh position={[0, 0.055, 0]}>
                  <boxGeometry args={[0.19, 0.022, 0.026]} />
                  <meshStandardMaterial color={FRAME} roughness={0.28} metalness={0.55} />
                </mesh>
                <mesh position={[0, -0.055, 0]}>
                  <boxGeometry args={[0.19, 0.022, 0.026]} />
                  <meshStandardMaterial color={FRAME} roughness={0.28} metalness={0.55} />
                </mesh>
                <mesh position={[-0.084, 0, 0]}>
                  <boxGeometry args={[0.022, 0.132, 0.026]} />
                  <meshStandardMaterial color={FRAME} roughness={0.28} metalness={0.55} />
                </mesh>
                <mesh position={[0.084, 0, 0]}>
                  <boxGeometry args={[0.022, 0.132, 0.026]} />
                  <meshStandardMaterial color={FRAME} roughness={0.28} metalness={0.55} />
                </mesh>
                {/* lens glint */}
                <mesh position={[-0.035, 0.022, 0.004]} rotation={[0, 0, -0.5]}>
                  <planeGeometry args={[0.085, 0.014]} />
                  <meshBasicMaterial color="#d8f4ff" transparent opacity={0.4} toneMapped={false} />
                </mesh>
                {/* temple arm running back to the ear */}
                <mesh position={[side * 0.092, 0.028, -0.112]} rotation={[0, side * -0.18, 0]}>
                  <boxGeometry args={[0.018, 0.02, 0.235]} />
                  <meshStandardMaterial color={FRAME} roughness={0.3} metalness={0.5} />
                </mesh>
              </group>
            ))}
            {/* bridge */}
            <mesh position={[0, 0.025, 0]}>
              <boxGeometry args={[0.04, 0.02, 0.024]} />
              <meshStandardMaterial color={FRAME} roughness={0.3} metalness={0.55} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
});

export default AjazModel;
