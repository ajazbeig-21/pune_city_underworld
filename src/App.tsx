import { useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import Scene from './components/three/Scene';
import { audio } from './game/audio';
import { clearInput } from './game/input';
import { useGame } from './game/store';
import { HUD } from './components/ui/HUD';
import { Overlays } from './components/ui/Overlays';
import StartScreen from './components/ui/StartScreen';

const App = () => {
  const phase = useGame((s) => s.phase);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyT') {
        e.preventDefault();
        audio.play('click');
        useGame.getState().toggleTheme();
        return;
      }
      if (e.code !== 'Escape' && e.code !== 'KeyP') return;
      const g = useGame.getState();
      if (g.phase === 'playing') {
        e.preventDefault();
        clearInput();
        g.pause();
      } else if (g.phase === 'paused') {
        e.preventDefault();
        clearInput();
        g.resume();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#08050f] text-[#f8f2e6]">
      <Canvas
        shadows="percentage"
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          alpha: false,
          stencil: false,
        }}
        camera={{ fov: 55, near: 0.1, far: 560, position: [30, 33, 46] }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.08;
          gl.outputColorSpace = THREE.SRGBColorSpace;
        }}
      >
        <Scene />
      </Canvas>

      {/* cinematic film grain over everything, never intercepts input */}
      <div className="noise-overlay pointer-events-none fixed inset-0 z-50" />

      {(phase === 'playing' || phase === 'paused') && <HUD />}
      {phase === 'menu' && <StartScreen />}
      {phase !== 'menu' && phase !== 'playing' && <Overlays />}
    </div>
  );
};

export default App;
