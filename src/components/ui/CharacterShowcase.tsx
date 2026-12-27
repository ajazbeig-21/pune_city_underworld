import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import AjazModel from '../three/AjazModel';

const PI = Math.PI;

const ShowcaseRig = () => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = groupRef.current;
    if (!g) return;
    const t = clock.elapsedTime;
    g.rotation.y = -0.12 + Math.sin(t * 0.42) * 0.55;
    g.position.y = -0.93 + Math.sin(t * 1.15) * 0.015;
  });
  return (
    <group ref={groupRef} position={[0, -0.93, 0]}>
      <AjazModel />
    </group>
  );
};

/**
 * Small separate WebGL canvas on the title screen where Ajaz turns slowly on a
 * lit podium. Unmounts when the run starts so only one WebGL context remains.
 */
const CharacterShowcase = () => (
  <div className="relative h-[345px] w-full overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(ellipse_at_50%_34%,rgba(255,138,47,0.3),transparent_58%),linear-gradient(160deg,#211334_0%,#0c0717_100%)]">
    {/* faint spotlight beams behind the character */}
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-70"
      style={{
        background:
          'conic-gradient(from 200deg at 50% 110%, transparent 0deg, rgba(255,180,90,0.16) 22deg, transparent 44deg, transparent 70deg, rgba(255,60,140,0.14) 92deg, transparent 116deg)',
      }}
    />
    <Canvas
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true }}
      camera={{ fov: 30, near: 0.1, far: 30, position: [1.3, 0.18, 3.95] }}
      style={{ position: 'absolute', inset: 0 }}
    >
      <ambientLight intensity={0.72} color="#ffe9d8" />
      <directionalLight position={[-2.6, 2.2, 2.8]} intensity={2.3} color="#ffe0bc" />
      <directionalLight position={[2.8, 1.5, 1.2]} intensity={1.35} color="#ff6aa8" />
      <directionalLight position={[-1.3, 1.0, -2.5]} intensity={1.7} color="#6fe9ff" />
      <ShowcaseRig />
      {/* podium */}
      <mesh rotation-x={-PI / 2} position={[0, -0.935, 0]}>
        <circleGeometry args={[0.72, 48]} />
        <meshStandardMaterial color="#1b1129" roughness={0.55} metalness={0.45} />
      </mesh>
      <mesh rotation-x={-PI / 2} position={[0, -0.93, 0]}>
        <ringGeometry args={[0.72, 0.765, 64]} />
        <meshBasicMaterial color="#ffd23f" toneMapped={false} />
      </mesh>
    </Canvas>
    {/* vignette + name plate */}
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a0614] via-[#0a0614]/65 to-transparent" />
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between p-3.5">
      <div>
        <div className="font-display text-[34px] leading-none tracking-[0.05em] text-white">AJAJ</div>
        <div className="mt-0.5 text-[10.5px] font-bold uppercase tracking-[0.24em] text-[#ffd23f]">
          Age 28 • Pune
        </div>
      </div>
      <div className="pb-0.5 text-right text-[9.5px] font-semibold uppercase leading-relaxed tracking-[0.2em] text-white/50">
        The man behind
        <br />
        the mayhem
      </div>
    </div>
    {/* corner brackets */}
    <div className="pointer-events-none absolute left-3 top-3 h-5 w-5 border-l-2 border-t-2 border-[#ffd23f]/60" />
    <div className="pointer-events-none absolute right-3 top-3 h-5 w-5 border-r-2 border-t-2 border-[#ffd23f]/60" />
  </div>
);

export default CharacterShowcase;
