/**
 * Day / Night art direction. Every value is original and tuned for the
 * stylised Pune skyline — no external assets, no image textures.
 */
export type ThemeName = 'day' | 'night';

export interface ThemePalette {
  label: string;
  /** Sky shader stops, low → high. */
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  skyBelow: string;
  sunColor: string;
  sunDir: [number, number, number];
  sunGlow: number;
  horizonBand: number;
  cloudColor: string;
  cloudiness: number;
  stars: number;
  /** Atmosphere. */
  fogColor: string;
  fogDensity: number;
  hemisphereSky: string;
  hemisphereGround: string;
  hemisphereIntensity: number;
  ambientColor: string;
  ambientIntensity: number;
  /** Key light that follows the player and casts shadows. */
  sunLightColor: string;
  sunLightIntensity: number;
  lightOffset: [number, number, number];
  /** Soft camera-side fill so Ajaz stays readable in shade. */
  fillIntensity: number;
  /** Multiplier for street / stall / fountain point lights. */
  practicalLights: number;
  exposure: number;
}

export const THEME_PALETTES: Record<ThemeName, ThemePalette> = {
  day: {
    label: 'Day',
    skyTop: '#0f52cf',
    skyMid: '#3f8fea',
    skyHorizon: '#c6e8ff',
    skyBelow: '#7aaad8',
    sunColor: '#fff7e2',
    // High in the south-eastern sky so it front-lights the skyline the player
    // sees when stepping out onto Shaniwar Plaza.
    sunDir: [0.34, 0.5, 0.5],
    sunGlow: 0.34,
    horizonBand: 0.05,
    cloudColor: '#ffffff',
    cloudiness: 0.95,
    stars: 0,
    fogColor: '#add4f2',
    fogDensity: 0.0021,
    hemisphereSky: '#d6ecff',
    hemisphereGround: '#927f69',
    hemisphereIntensity: 1.06,
    ambientColor: '#fff6e8',
    ambientIntensity: 0.43,
    sunLightColor: '#fff4e0',
    sunLightIntensity: 3.35,
    lightOffset: [48, 72, 54],
    fillIntensity: 3.2,
    practicalLights: 0.12,
    exposure: 1.05,
  },
  night: {
    label: 'Night',
    skyTop: '#0b0a2c',
    skyMid: '#471c63',
    skyHorizon: '#ff7a45',
    skyBelow: '#120b1e',
    sunColor: '#ffb347',
    sunDir: [-0.56, 0.075, -0.82],
    sunGlow: 0.42,
    horizonBand: 0.22,
    cloudColor: '#5f3a6e',
    cloudiness: 0.22,
    stars: 1,
    fogColor: '#39214a',
    fogDensity: 0.0046,
    hemisphereSky: '#9b8cff',
    hemisphereGround: '#2a1b2a',
    hemisphereIntensity: 1.0,
    ambientColor: '#ffd9c2',
    ambientIntensity: 0.3,
    sunLightColor: '#ffb477',
    sunLightIntensity: 2.55,
    lightOffset: [-48, 56, -68],
    fillIntensity: 15,
    practicalLights: 1,
    exposure: 1.08,
  },
};

export const THEME_STORAGE_KEY = 'pune-city-underworld-theme';

export function readStoredTheme(): ThemeName {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'night' ? 'night' : 'day';
  } catch {
    return 'day';
  }
}

export function storeTheme(theme: ThemeName) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* private mode / storage disabled — theme simply won't persist */
  }
}
