// Reusable bedtime pastel lighting & mood progression for MiStorybook (9:16 pop-up books)
import { smootherstep } from 'papercraft/lib/paper-motion.js';

export const BEDTIME_DAY_LIGHT = {
  key: '#ffe2bd',
  keyIntensity: 2.85,
  keyDir: [-0.78, 0.96, 0.54],
  fill: '#f4e2ce',
  fillIntensity: 0.94,
  fillDir: [0.42, 0.52, 1.0],
  sky: '#fff2de',
  ground: '#c2b394',
  skyIntensity: 0.48,
  leak: '#a36c3e',
  softness: 0.28,
  maxPenumbra: 1.35,
  shadowExtent: 46,
  distance: 96,
  mapSize: 4096,
};

export const BEDTIME_DAY_LENS = {
  focusBand: 0.34,
  ramp: 0.32,
  maxBlur: 15,
  nearGain: 1.45,
  farGain: 1.0,
  depthWeight: 0.8,
  taps: 36,
  highlightBoost: 0.32,
  falloff: 0.10,
  falloffTint: 0.06,
  edgeLine: 0.26,
  edgeLineColor: '#bfa790',
  edgeLinePx: 1.05,
  ao: 1.05,
  aoRadius: 1.5,
  aoBias: 0.08,
  aoTint: '#663c1e',
  exposure: 0.85,
  tint: [1.02, 0.99, 0.98],
  saturation: 0.93,
  contrast: 1.11,
  greenDesat: 0.24,
  shadowTint: '#3d2412',
  shadowLift: 0.04,
  haze: '#dcd2b2',
  hazeStart: 32,
  hazeEnd: 90,
  hazeAmount: 0.26,
  vignette: 0.03,
  vignetteColor: '#362212',
  grain: 0.009,
  grainSize: 1.3,
  chroma: 0.45,
  sharpen: 0.28,
};

export const BEDTIME_MOODS = {
  golden: {
    key: '#ffcf96',
    ki: 2.95,
    dir: [-0.85, 0.56, 0.52],
    fill: '#cfd0e8',
    fi: 0.95,
    sky: '#ffe8cc',
    skyG: '#99877a',
    si: 0.52,
    leak: '#945e42',
    wrap: 0.32,
    glow: 0.72,
    lamp: 1.8,
    post: {
      exposure: 0.87,
      tint: [1.02, 0.985, 0.985],
      saturation: 0.96,
      contrast: 1.12,
      haze: '#e5c99f',
      hazeStart: 30,
      hazeEnd: 88,
      hazeAmount: 0.3,
      vignette: 0.05,
      vignetteColor: '#2d1c16',
    },
  },
  dusk: {
    key: '#ffbe9a',
    ki: 2.65,
    dir: [-0.84, 0.48, 0.52],
    fill: '#8e84bd',
    fi: 1.18,
    sky: '#bdb0dc',
    skyG: '#6e5e87',
    si: 0.88,
    leak: '#6d578c',
    wrap: 0.36,
    glow: 1.35,
    lamp: 5.2,
    post: {
      exposure: 0.97,
      tint: [1.01, 0.975, 1.01],
      saturation: 0.94,
      contrast: 1.12,
      haze: '#c49cb0',
      hazeStart: 25,
      hazeEnd: 78,
      hazeAmount: 0.38,
      vignette: 0.09,
      vignetteColor: '#1d1633',
      shadowTint: '#252452',
      shadowLift: 0.05,
    },
  },
  bedtimeNight: {
    key: '#cfe0ff',
    ki: 1.95,
    dir: [-0.72, 0.76, 0.56],
    fill: '#95a8e0',
    fi: 1.05,
    sky: '#667cc4',
    skyG: '#3d4166',
    si: 0.98,
    leak: '#3d4d8c',
    wrap: 0.44,
    glow: 1.75,
    lamp: 7.4,
    post: {
      exposure: 1.04,
      tint: [0.99, 0.99, 1.03],
      saturation: 0.98,
      contrast: 1.09,
      haze: '#2b3970',
      hazeStart: 22,
      hazeEnd: 74,
      hazeAmount: 0.58,
      vignette: 0.09,
      vignetteColor: '#171a38',
      shadowTint: '#283269',
      shadowLift: 0.065,
    },
  },
  goodnight: {
    key: '#afc3f5',
    ki: 1.25,
    dir: [-0.72, 0.76, 0.56],
    fill: '#7588c2',
    fi: 0.72,
    sky: '#4b5da0',
    skyG: '#2a2d4c',
    si: 0.72,
    leak: '#2c3970',
    wrap: 0.46,
    glow: 1.4,
    lamp: 4.4,
    post: {
      exposure: 0.64,
      tint: [0.98, 0.98, 1.04],
      saturation: 0.9,
      contrast: 1.06,
      haze: '#1c2652',
      hazeStart: 18,
      hazeEnd: 64,
      hazeAmount: 0.72,
      vignette: 0.16,
      vignetteColor: '#0e1129',
      shadowTint: '#1a224d',
      shadowLift: 0.045,
    },
  },
};

/**
 * Smoothly blends bedtime lighting across story phases:
 * day -> golden -> dusk -> bedtimeNight -> goodnight.
 */
export function applyBedtimeLighting(H, t, timing) {
  const {
    goldenStart = 46,
    goldenEnd = 55,
    duskStart = 57,
    duskEnd = 63.5,
    nightStart = 64.5,
    nightEnd = 69.5,
    dimStart = 73.0,
    dimEnd = 77.2,
  } = timing;

  if (t < goldenStart) {
    H.mixMood('day', 'day', 0);
  } else if (t < duskStart) {
    H.mixMood('day', 'golden', smootherstep(goldenStart, goldenEnd, t));
  } else if (t < nightStart) {
    H.mixMood('golden', 'dusk', smootherstep(duskStart, duskEnd, t));
  } else if (t < dimStart) {
    H.mixMood('dusk', 'bedtimeNight', smootherstep(nightStart, nightEnd, t));
  } else {
    H.mixMood('bedtimeNight', 'goodnight', smootherstep(dimStart, dimEnd, t));
  }
}
