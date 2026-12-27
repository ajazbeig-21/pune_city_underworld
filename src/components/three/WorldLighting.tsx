import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { playerRuntime } from '../../game/runtime';
import { THEME_PALETTES, type ThemeName } from '../../game/themes';

const tmpColor = new THREE.Color();
const tmpVec = new THREE.Vector3();

/**
 * Owns every light in the world plus fog, background and exposure. All values
 * smoothly cross-fade when the player switches between Day and Night.
 */
const WorldLighting = ({ theme }: { theme: ThemeName }) => {
  const [initialTheme] = useState<ThemeName>(theme);
  const init = THEME_PALETTES[initialTheme];
  const { camera, scene, gl } = useThree();

  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const fillRef = useRef<THREE.PointLight>(null);
  const chaiRef = useRef<THREE.PointLight>(null);
  const fountainRef = useRef<THREE.PointLight>(null);
  const turfRef = useRef<THREE.PointLight>(null);
  const targetObj = useRef(new THREE.Object3D());

  const current = useRef({
    hemiSky: new THREE.Color(init.hemisphereSky),
    hemiGround: new THREE.Color(init.hemisphereGround),
    ambientColor: new THREE.Color(init.ambientColor),
    sunColor: new THREE.Color(init.sunLightColor),
    fogColor: new THREE.Color(init.fogColor),
    practical: init.practicalLights,
  });
  const offset = useRef(new THREE.Vector3(...init.lightOffset));

  useEffect(() => {
    const previous = scene.background;
    const bg = new THREE.Color(init.fogColor);
    scene.background = bg;
    return () => {
      scene.background = previous;
    };
  }, [scene, init]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const pal = THEME_PALETTES[theme];
    const k = 1 - Math.exp(-2.4 * dt);
    const c = current.current;

    c.hemiSky.lerp(tmpColor.set(pal.hemisphereSky), k);
    c.hemiGround.lerp(tmpColor.set(pal.hemisphereGround), k);
    c.ambientColor.lerp(tmpColor.set(pal.ambientColor), k);
    c.sunColor.lerp(tmpColor.set(pal.sunLightColor), k);
    c.fogColor.lerp(tmpColor.set(pal.fogColor), k);
    c.practical = THREE.MathUtils.damp(c.practical, pal.practicalLights, 2.4, dt);
    offset.current.lerp(tmpVec.set(...pal.lightOffset), k);

    const hemi = hemiRef.current;
    if (hemi) {
      hemi.color.copy(c.hemiSky);
      hemi.groundColor.copy(c.hemiGround);
      hemi.intensity = THREE.MathUtils.damp(hemi.intensity, pal.hemisphereIntensity, 2.4, dt);
    }

    const ambient = ambientRef.current;
    if (ambient) {
      ambient.color.copy(c.ambientColor);
      ambient.intensity = THREE.MathUtils.damp(ambient.intensity, pal.ambientIntensity, 2.4, dt);
    }

    const sun = sunRef.current;
    if (sun) {
      const tx = playerRuntime.x;
      const tz = playerRuntime.z;
      targetObj.current.position.set(tx, 0, tz);
      targetObj.current.updateMatrixWorld();
      sun.position.set(tx + offset.current.x, offset.current.y, tz + offset.current.z);
      sun.target = targetObj.current;
      sun.color.copy(c.sunColor);
      sun.intensity = THREE.MathUtils.damp(sun.intensity, pal.sunLightIntensity, 2.4, dt);
      sun.updateMatrixWorld();
    }

    const fill = fillRef.current;
    if (fill) {
      fill.position.set(camera.position.x, camera.position.y + 1.4, camera.position.z);
      fill.intensity = THREE.MathUtils.damp(fill.intensity, pal.fillIntensity, 2.4, dt);
    }

    if (chaiRef.current) chaiRef.current.intensity = 16 * c.practical;
    if (fountainRef.current) fountainRef.current.intensity = 15 * c.practical;
    if (turfRef.current) turfRef.current.intensity = 26 * c.practical;

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(c.fogColor);
      scene.fog.density = THREE.MathUtils.damp(scene.fog.density, pal.fogDensity, 2.4, dt);
    }
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(c.fogColor);
    }
    gl.toneMappingExposure = THREE.MathUtils.damp(gl.toneMappingExposure, pal.exposure, 2.2, dt);
  });

  return (
    <>
      <primitive object={targetObj.current} />
      <hemisphereLight
        ref={hemiRef}
        args={[init.hemisphereSky, init.hemisphereGround, init.hemisphereIntensity]}
      />
      <ambientLight ref={ambientRef} color={init.ambientColor} intensity={init.ambientIntensity} />
      <pointLight
        ref={fillRef}
        intensity={init.fillIntensity}
        distance={26}
        decay={2}
        color="#ffe9d8"
      />
      <directionalLight
        ref={sunRef}
        color={init.sunLightColor}
        intensity={init.sunLightIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-42}
        shadow-camera-right={42}
        shadow-camera-top={42}
        shadow-camera-bottom={-42}
        shadow-camera-near={1}
        shadow-camera-far={190}
        shadow-bias={-0.00035}
        shadow-normalBias={0.035}
      />
      <pointLight
        ref={chaiRef}
        position={[-8, 3.0, 1.6]}
        intensity={16 * init.practicalLights}
        distance={13}
        decay={2}
        color="#ffae5c"
      />
      <pointLight
        ref={fountainRef}
        position={[60, 3.4, -60]}
        intensity={15 * init.practicalLights}
        distance={14}
        decay={2}
        color="#6fd8ff"
      />
      <pointLight
        ref={turfRef}
        position={[-60, 6.5, 60]}
        intensity={26 * init.practicalLights}
        distance={30}
        decay={2}
        color="#ff9a5c"
      />
    </>
  );
};

export default WorldLighting;
