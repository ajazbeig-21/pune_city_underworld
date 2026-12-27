import { useMemo, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { THEME_PALETTES, type ThemeName } from '../../game/themes';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uBelow;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform vec3 uCloudColor;
  uniform float uSunGlow;
  uniform float uHorizonBand;
  uniform float uCloudiness;
  uniform float uStars;
  uniform float uTime;
  varying vec3 vDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(13.7, 7.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, 0.0, 1.0);

    // three-stop gradient + ground haze below the horizon
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.27, h));
    col = mix(col, uTop, smoothstep(0.15, 0.82, h));
    col = mix(uBelow, col, smoothstep(-0.16, 0.02, d.y));

    // warm band hugging the horizon (strong at dusk, faint at noon)
    float band = exp(-pow((d.y - 0.035) * 9.0, 2.0));
    col += uSunColor * band * uHorizonBand;

    // sun halo + crisp disc
    vec3 sdir = normalize(uSunDir);
    float sd = max(dot(d, sdir), 0.0);
    col += uSunColor * pow(sd, 8.0) * uSunGlow;
    col += uSunColor * pow(sd, 64.0) * uSunGlow * 1.6;
    float disc = smoothstep(0.9992, 0.99972, sd);
    col = mix(col, vec3(1.0, 0.97, 0.9), disc * clamp(uSunGlow * 3.4, 0.0, 1.0));

    // stars (only visible in the night palette, masked by clouds)
    vec2 sp = d.xz / (abs(d.y) + 0.35);
    vec2 cell = floor(sp * 120.0);
    float star = step(0.9965, hash(cell));
    float twinkle = 0.55 + 0.45 * sin(hash(cell + 3.1) * 30.0 + uTime * 1.5);
    col += vec3(0.8, 0.85, 1.0) * star * twinkle * smoothstep(0.3, 0.72, d.y) * uStars * 0.85;

    // stylised cloud layer on a virtual dome
    if (d.y > 0.0 && uCloudiness > 0.005) {
      vec2 cuv = d.xz / (d.y + 0.27) * 0.74 + vec2(uTime * 0.0055, 0.0);
      float f = fbm(cuv * 1.55);
      float f2 = fbm(cuv * 3.2 + 11.0);
      float cloud = smoothstep(0.53, 0.83, f + f2 * 0.14);
      cloud *= smoothstep(0.015, 0.16, d.y) * uCloudiness;
      cloud *= 1.0 - smoothstep(0.6, 0.98, d.y) * 0.5;
      // subtle shading inside the thicker parts of each cloud
      vec3 cloudShade = mix(uCloudColor, uCloudColor * 0.82 + uHorizon * 0.18, smoothstep(0.62, 0.95, f));
      col = mix(col, cloudShade, clamp(cloud, 0.0, 1.0) * 0.93);
    }

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const tmpColor = new THREE.Color();
const tmpVec = new THREE.Vector3();

/**
 * Procedural sky dome that smoothly cross-fades between the day and night
 * palettes whenever the theme is toggled.
 */
const Sky = ({ theme }: { theme: ThemeName }) => {
  const [initialTheme] = useState<ThemeName>(theme);
  const initial = THEME_PALETTES[initialTheme];

  const uniforms = useMemo(
    () => ({
      uTop: { value: new THREE.Color(initial.skyTop) },
      uMid: { value: new THREE.Color(initial.skyMid) },
      uHorizon: { value: new THREE.Color(initial.skyHorizon) },
      uBelow: { value: new THREE.Color(initial.skyBelow) },
      uSunColor: { value: new THREE.Color(initial.sunColor) },
      uSunDir: { value: new THREE.Vector3(...initial.sunDir).normalize() },
      uCloudColor: { value: new THREE.Color(initial.cloudColor) },
      uSunGlow: { value: initial.sunGlow },
      uHorizonBand: { value: initial.horizonBand },
      uCloudiness: { value: initial.cloudiness },
      uStars: { value: initial.stars },
      uTime: { value: 0 },
    }),
    [initial],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const pal = THEME_PALETTES[theme];
    const k = 1 - Math.exp(-2.4 * dt);
    const u = uniforms;
    u.uTime.value += dt;

    u.uTop.value.lerp(tmpColor.set(pal.skyTop), k);
    u.uMid.value.lerp(tmpColor.set(pal.skyMid), k);
    u.uHorizon.value.lerp(tmpColor.set(pal.skyHorizon), k);
    u.uBelow.value.lerp(tmpColor.set(pal.skyBelow), k);
    u.uSunColor.value.lerp(tmpColor.set(pal.sunColor), k);
    u.uCloudColor.value.lerp(tmpColor.set(pal.cloudColor), k);
    u.uSunDir.value.lerp(tmpVec.set(pal.sunDir[0], pal.sunDir[1], pal.sunDir[2]), k).normalize();
    u.uSunGlow.value = THREE.MathUtils.damp(u.uSunGlow.value, pal.sunGlow, 2.4, dt);
    u.uHorizonBand.value = THREE.MathUtils.damp(u.uHorizonBand.value, pal.horizonBand, 2.4, dt);
    u.uCloudiness.value = THREE.MathUtils.damp(u.uCloudiness.value, pal.cloudiness, 2.4, dt);
    u.uStars.value = THREE.MathUtils.damp(u.uStars.value, pal.stars, 2.4, dt);
  });

  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <sphereGeometry args={[340, 40, 24]} />
      <shaderMaterial
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
      />
    </mesh>
  );
};

export default Sky;
