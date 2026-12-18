// Episode 3: "Củ Cải Trắng" — Dual-Aspect (16:9 Cinema & 9:16 Shorts) Nordic Winter Cutaway Storybook
import * as THREE from 'three';
import { createLife } from 'papercraft/lib/paper-life.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';
import { createHarness } from 'papercraft/harness.js';
import { createCameraDirector, placeFocalOverlayCard } from 'papercraft/storybook-helpers.js';
import {
  EP3_PALETTE as C,
  EP3_DAY_LIGHT,
  EP3_DAY_LENS,
  EP3_MOODS,
  HOUSE_SPOTS,
  applyEp3WinterLighting,
  paintWinterGround,
  buildWinterStage,
  createWinterIntroPlaque,
  createIceBubbleTag,
  createSnowOutroCard,
} from './theme.js';
import {
  loadEp3Cutouts,
  createBunnyRig,
  createGoatRig,
  createDeerRig,
  createRadishProp,
  createSnowRadishPatch,
  createCabbageProp,
} from './characters.js';

// Preload all extracted transparent PNG cutouts cleanly before scene build
const CUTS = await loadEp3Cutouts();

// ---- 1. Harness Setup (popup-3d, cool paper stock for snow, dual-aspect safe) -------------------------------------
const H = createHarness({
  ground: C.ground,
  stock: C.stock,
  bounds: { x0: -48, x1: 48, z0: -46, z1: 36 },
  view: { pitch: 38, dist: 34, target: [0.2, 1.4, -1.8], fov: 26, closer: 1.0 },
  subject: [0, 0],
  autoOpen: false,
  roam: true,
  crossTurn: 36,
  light: EP3_DAY_LIGHT,
  lens: EP3_DAY_LENS,
  moods: EP3_MOODS,
});

// ---- 2. Snowy Ground & 3 Open-Front Cutaway Cottages ----------------------------------------------------------------
paintWinterGround(H);
const stage = buildWinterStage(H);

// ---- 3. Cutout Heroes, Radishes, Cabbages & Winter UI Cards ---------------------------------------------------------
const bunny = createBunnyRig(H, CUTS, { x: -7.5, z: 0.4, yaw: 0.1 });
const goat = createGoatRig(H, CUTS, { x: 1.6, z: -3.2, yaw: 0.0 });
const deer = createDeerRig(H, CUTS, { x: 8.2, z: 0.4, yaw: -0.1 });

const snowPatch = createSnowRadishPatch(H, CUTS, { x: HOUSE_SPOTS.radishPatch[0], z: HOUSE_SPOTS.radishPatch[1] });
const heldRadish = createRadishProp(H, CUTS, { bitten: false, height: 0.96 });
const tableRadishGoat = createRadishProp(H, CUTS, { bitten: false, height: 0.92 });
const tableRadishDeer = createRadishProp(H, CUTS, { bitten: false, height: 0.92 });
const tableRadishBunny = createRadishProp(H, CUTS, { bitten: false, height: 0.92 });
const feastRadishBitten = createRadishProp(H, CUTS, { bitten: true, height: 0.62 });

const cabbageWhole = createCabbageProp(H, { bitten: false, height: 0.72 });
const cabbageHalf = createCabbageProp(H, { bitten: true, height: 0.66 });

// Ice-blue & cozy speech bubbles placed cleanly above speakers
const mkBubble = (text, bg, border, tailX, seed) => {
  const tg = createIceBubbleTag({ paper: H.paper, text, bgColor: bg, borderColor: border, tailOffsetX: tailX, seed });
  H.scene.add(tg.group);
  return tg;
};
const tagCold = mkBubble('Lạnh quá!', '#eaf4fc', '#5d86a8', 0, 2610);
const tagOh = mkBubble('Ôi!', '#fff7e6', '#d4823b', 0, 2620);
const tagYum = mkBubble('Ngon quá!', '#fff7e8', '#cf7a42', 0, 2630);
const tagSleep = mkBubble('Khò khò...', '#eef2fa', '#697eb3', 0, 2640);

const placeTag = (tg, wx, wy, wz, camPos, scale = 1) => {
  tg.group.position.set(wx, wy, wz);
  tg.group.scale.setScalar(scale);
  tg.group.lookAt(camPos.x, camPos.y, camPos.z);
};

const introPlaque = createWinterIntroPlaque(H);
H.scene.add(introPlaque.group);

const outroPlaque = createSnowOutroCard(H);
H.scene.add(outroPlaque.group);

// ---- 4. Gentle Snowfall & Cozy Chimney Smoke Puffs ------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 55, wind: [0.55, 0.25] });
life.fallers({
  count: 72,
  cut: 'flake',
  colors: ['#ffffff', '#e6f1fa'],
  size: [0.08, 0.14],
  fall: [0.32, 0.62],
  sway: 0.45,
  land: 3.5,
});
life.puffs({
  at: [stage.bunnyHouse.chimneyWorld, stage.goatHouse.chimneyWorld, stage.deerHouse.chimneyWorld],
  rise: 0.42,
  life: 4.8,
});

// ---- 5. Dual-Aspect Camera Director (16:9 Cinema & 9:16 YouTube Shorts < 179.5s) -----------------------------------
const SHOT_TABLE = [
  // 0.0 - 11.8s: Establishing wide snowy village + 3 glowing cutaway cottages + Intro plaque
  { t: 0.0,   target: [0.2, 1.4, -2.0], dist: 33.5, pitchDeg: 38, azimDeg: -4,
              vTarget: [-0.2, 1.35, -1.6], vDist: 38.5, vPitch: 40, vAzim: -2 },
  { t: 5.5,   target: [0.2, 1.4, -2.0], dist: 32.0, pitchDeg: 37, azimDeg: 2,
              vTarget: [-0.2, 1.35, -1.6], vDist: 37.5, vPitch: 39, vAzim: 1 },
  { t: 10.8,  target: [-3.5, 1.3, -1.2], dist: 27.5, pitchDeg: 36, azimDeg: -4,
              vTarget: [-4.0, 1.25, -0.8], vDist: 31.0, vPitch: 38, vAzim: -2 },

  // 12.4 - 21.4s: Character roll-call (Bunny left -> Goat mid -> Deer right)
  { t: 13.0,  target: [-7.5, 1.25, 0.2], dist: 19.5, pitchDeg: 32, azimDeg: -8,
              vTarget: [-7.5, 1.25, 0.4], vDist: 23.0, vPitch: 34, vAzim: -4 },
  { t: 15.2,  target: [1.5, 1.25, -3.2], dist: 19.5, pitchDeg: 32, azimDeg: 0,
              vTarget: [1.5, 1.25, -2.8], vDist: 23.5, vPitch: 34, vAzim: 0 },
  { t: 17.5,  target: [8.2, 1.25, 0.2], dist: 19.8, pitchDeg: 32, azimDeg: 8,
              vTarget: [8.2, 1.25, 0.4], vDist: 23.5, vPitch: 34, vAzim: 4 },
  { t: 20.5,  target: [-3.2, 1.2, -0.2], dist: 23.0, pitchDeg: 35, azimDeg: -2,
              vTarget: [-3.2, 1.2, 0.2], vDist: 27.0, vPitch: 37, vAzim: 0 },

  // 21.4 - 35.4s: Bunny shivers outside cold house ("Lạnh quá!") -> hops to snow clearing
  { t: 23.8,  target: [-7.5, 1.25, 0.3], dist: 16.5, pitchDeg: 30, azimDeg: -10,
              vTarget: [-7.5, 1.25, 0.5], vDist: 21.5, vPitch: 33, vAzim: -5 },
  { t: 28.5,  target: [-6.5, 1.2, 0.8], dist: 18.5, pitchDeg: 32, azimDeg: -6,
              vTarget: [-6.5, 1.2, 1.0], vDist: 23.0, vPitch: 35, vAzim: -3 },
  { t: 34.8,  target: [-1.4, 1.15, 2.3], dist: 18.0, pitchDeg: 30, azimDeg: 2,
              vTarget: [-1.3, 1.15, 2.5], vDist: 23.0, vPitch: 34, vAzim: 1 },

  // 35.4 - 49.4s: Bunny spots & pulls 2 white radishes ("Ôi!"), heads toward home
  { t: 39.5,  target: [-1.1, 1.15, 2.5], dist: 16.0, pitchDeg: 28, azimDeg: 5,
              vTarget: [-1.0, 1.15, 2.7], vDist: 21.8, vPitch: 32, vAzim: 3 },
  { t: 45.8,  target: [-1.1, 1.20, 2.5], dist: 16.8, pitchDeg: 29, azimDeg: 4,
              vTarget: [-1.0, 1.20, 2.7], vDist: 22.5, vPitch: 33, vAzim: 2 },
  { t: 49.2,  target: [-5.4, 1.2, 1.2], dist: 20.5, pitchDeg: 34, azimDeg: -5,
              vTarget: [-5.2, 1.2, 1.4], vDist: 25.0, vPitch: 36, vAzim: -2 },

  // 49.4 - 69.4s: Bunny remembers Goat -> walks & enters Goat's empty cutaway room -> places radish
  { t: 54.0,  target: [-3.8, 1.25, -0.5], dist: 21.0, pitchDeg: 34, azimDeg: -4,
              vTarget: [-3.5, 1.25, -0.2], vDist: 26.0, vPitch: 36, vAzim: -2 },
  { t: 62.0,  target: [0.6, 1.35, -5.4], dist: 17.8, pitchDeg: 26, azimDeg: 2,
              vTarget: [0.6, 1.35, -4.8], vDist: 22.5, vPitch: 30, vAzim: 1 },
  { t: 66.8,  target: [-2.2, 1.3, -4.2], dist: 21.5, pitchDeg: 32, azimDeg: -4,
              vTarget: [-2.0, 1.3, -3.6], vDist: 26.0, vPitch: 35, vAzim: -2 },

  // 69.4 - 92.4s: Goat eats half cabbage outside -> returns & sees radish ("Ngon quá!")
  { t: 72.8,  target: [8.4, 1.15, 4.0], dist: 17.5, pitchDeg: 30, azimDeg: 8,
              vTarget: [8.4, 1.15, 4.2], vDist: 22.5, vPitch: 33, vAzim: 4 },
  { t: 78.2,  target: [3.2, 1.25, -2.2], dist: 21.0, pitchDeg: 32, azimDeg: 6,
              vTarget: [3.0, 1.25, -2.0], vDist: 25.5, vPitch: 34, vAzim: 3 },
  { t: 84.0,  target: [0.6, 1.38, -5.8], dist: 15.8, pitchDeg: 23, azimDeg: 0,
              vTarget: [0.6, 1.38, -5.3], vDist: 21.5, vPitch: 26, vAzim: 0 },
  { t: 91.5,  target: [0.6, 1.38, -5.8], dist: 16.4, pitchDeg: 24, azimDeg: 2,
              vTarget: [0.6, 1.38, -5.3], vDist: 22.0, vPitch: 27, vAzim: 1 },

  // 92.4 - 113.4s: Goat carries radish over to Deer's empty cutaway house
  { t: 99.0,  target: [5.2, 1.3, -2.8], dist: 21.5, pitchDeg: 33, azimDeg: 4,
              vTarget: [5.0, 1.3, -2.2], vDist: 26.5, vPitch: 35, vAzim: 2 },
  { t: 108.0, target: [9.4, 1.35, -1.8], dist: 16.5, pitchDeg: 25, azimDeg: -5,
              vTarget: [9.4, 1.35, -1.4], vDist: 22.0, vPitch: 28, vAzim: -3 },
  { t: 112.5, target: [9.8, 1.3, -1.5], dist: 19.5, pitchDeg: 30, azimDeg: -4,
              vTarget: [9.6, 1.3, -1.2], vDist: 24.5, vPitch: 33, vAzim: -2 },

  // 113.4 - 135.4s: Deer comes from pine woods -> amazed at table -> runs left to Bunny's house
  { t: 118.5, target: [9.4, 1.35, -1.8], dist: 16.2, pitchDeg: 24, azimDeg: -4,
              vTarget: [9.4, 1.35, -1.4], vDist: 22.0, vPitch: 27, vAzim: -2 },
  { t: 126.0, target: [8.8, 1.3, -1.8], dist: 18.0, pitchDeg: 27, azimDeg: -6,
              vTarget: [8.8, 1.3, -1.4], vDist: 23.0, vPitch: 30, vAzim: -3 },
  { t: 132.5, target: [-0.8, 1.3, -1.8], dist: 23.0, pitchDeg: 33, azimDeg: -6,
              vTarget: [-1.0, 1.3, -1.4], vDist: 28.0, vPitch: 36, vAzim: -3 },

  // 135.4 - 145.4s: Intimate Close-up inside Bunny's Cutaway Room (Bunny sleeping, Deer puts radish on table)
  { t: 137.0, target: [-8.8, 1.32, -2.0], dist: 14.8, pitchDeg: 22, azimDeg: 6,
              vTarget: [-8.8, 1.32, -1.7], vDist: 20.5, vPitch: 25, vAzim: 3 },
  { t: 143.0, target: [-8.8, 1.32, -2.0], dist: 14.6, pitchDeg: 21, azimDeg: 7,
              vTarget: [-8.8, 1.32, -1.7], vDist: 20.5, vPitch: 25, vAzim: 4 },

  // 145.4 - 170.4s: Bunny wakes up surprised & happy -> all 3 friends gather around warm table!
  { t: 151.0, target: [-8.8, 1.32, -2.0], dist: 15.2, pitchDeg: 23, azimDeg: 8,
              vTarget: [-8.8, 1.32, -1.7], vDist: 21.0, vPitch: 26, vAzim: 4 },
  { t: 162.0, target: [-8.6, 1.35, -2.0], dist: 16.5, pitchDeg: 25, azimDeg: 6,
              vTarget: [-8.6, 1.35, -1.7], vDist: 22.0, vPitch: 28, vAzim: 3 },
  { t: 169.0, target: [-8.6, 1.35, -2.0], dist: 17.5, pitchDeg: 26, azimDeg: 5,
              vTarget: [-8.6, 1.35, -1.6], vDist: 23.0, vPitch: 29, vAzim: 2 },

  // 170.4 - 179.0s: Pull-back to indigo winter night + cozy Bunny cottage + Hanging Outro Card
  { t: 173.8, target: [-8.3, 1.50, -1.5], dist: 28.0, pitchDeg: 33, azimDeg: 0,
              vTarget: [-8.3, 1.50, -1.1], vDist: 32.0, vPitch: 34, vAzim: 0 },
  { t: 179.0, target: [-8.3, 1.50, -1.5], dist: 28.4, pitchDeg: 33, azimDeg: 0,
              vTarget: [-8.3, 1.50, -1.1], vDist: 32.4, vPitch: 34, vAzim: 0 },
];

const directorWide = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.target, dist: k.dist, pitchDeg: k.pitchDeg, azimDeg: k.azimDeg })),
  { duration: 179.0, fps: 30, drift: 0.05 }
);
const directorTall = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.vTarget, dist: k.vDist, pitchDeg: k.vPitch, azimDeg: k.vAzim })),
  { duration: 179.0, fps: 30, drift: 0.05 }
);

H.setCameraController((t, dt, ctx) => {
  const isVertical = ctx.frame.aspect < 1.0;
  const c = (isVertical ? directorTall : directorWide).evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);

  ctx.setFocus(c.tgt[0], 1.25, c.tgt[2]);
  const outroSharp = smootherstep(170.0, 171.5, t);
  ctx.post.o.focusBand = 0.36 + 0.24 * outroSharp;
  ctx.post.o.ramp = 0.34 + 0.08 * outroSharp;

  if (isVertical) {
    placeFocalOverlayCard(introPlaque.group, ctx.camera.position, ctx.target, { screenUp: 5.8, side: 0, towardCam: 3.6 });
    introPlaque.group.scale.setScalar(0.95);
    placeFocalOverlayCard(outroPlaque.group, ctx.camera.position, ctx.target, { screenUp: 6.05, side: 0, towardCam: 3.0 });
    outroPlaque.group.scale.setScalar(0.84);
  } else {
    placeFocalOverlayCard(introPlaque.group, ctx.camera.position, ctx.target, { screenUp: 3.05, side: 0, towardCam: 3.8 });
    introPlaque.group.scale.setScalar(0.76);
    placeFocalOverlayCard(outroPlaque.group, ctx.camera.position, ctx.target, { screenUp: 3.25, side: 0, towardCam: 3.0 });
    outroPlaque.group.scale.setScalar(0.68);
  }

  // Place speech bubbles dynamically above character positions
  const bp = bunny.handle.group.position;
  const gp = goat.handle.group.position;
  const sc = isVertical ? 0.92 : 0.78;
  placeTag(tagCold, bp.x, bp.y + 2.65, bp.z, ctx.camera.position, sc);
  placeTag(tagOh, bp.x + 0.15, bp.y + 2.68, bp.z, ctx.camera.position, sc);
  placeTag(tagYum, gp.x - 0.12, gp.y + 3.02, gp.z + 0.15, ctx.camera.position, sc);
  placeTag(tagSleep, bp.x - 0.15, bp.y + 2.38, bp.z + 0.2, ctx.camera.position, sc * 0.92);
});

// ---- 6. Helper Utilities & Story Choreography -----------------------------------------------------------------------
const lerp = (a, b, u) => a + (b - a) * u;
const segU = (t, t0, t1) => smootherstep(t0, t1, t);

function resetAll() {
  introPlaque.reset();
  outroPlaque.reset();
  tagCold.reset();
  tagOh.reset();
  tagYum.reset();
  tagSleep.reset();

  snowPatch.setPull(0, 0, true, true);
  heldRadish.group.visible = false;
  tableRadishGoat.group.visible = false;
  tableRadishDeer.group.visible = false;
  tableRadishBunny.group.visible = false;
  feastRadishBitten.group.visible = false;
  cabbageWhole.group.visible = false;
  cabbageHalf.group.visible = false;

  stage.goatHouse.doorOpenAmount(0);
  bunny.handle.group.position.set(-7.5, 0.02, 0.4);
  bunny.setPose({ mode: 'express', expr: 'normal' });
  goat.handle.group.position.set(1.6, 0.02, -3.2);
  goat.setPose({ mode: 'walkL' });
  deer.handle.group.position.set(8.2, 0.02, 0.4);
  deer.setPose({ facingRight: false });
}

resetAll();
H.onRestart(() => {
  resetAll();
  life.reset(H.target);
});

// Pop-up village rise
H.cue(0.10, () => {
  stage.sceneryHinges.forEach((h, i) => H.fold(h, true, (i % 14) * 0.035));
  H.fold(snowPatch.handle, true, 0.2);
  H.fold(bunny.handle, true, 0.35);
  H.fold(goat.handle, true, 0.42);
  H.fold(deer.handle, true, 0.48);
});

H.cue(0.50, () => introPlaque.setOpen(true));
H.cue(11.40, () => introPlaque.setOpen(false));

H.cue(22.40, () => tagCold.setOpen(true));
H.cue(27.80, () => tagCold.setOpen(false));

H.cue(38.20, () => tagOh.setOpen(true));
H.cue(41.50, () => tagOh.setOpen(false));

H.cue(86.20, () => tagYum.setOpen(true));
H.cue(90.60, () => tagYum.setOpen(false));

H.cue(136.40, () => tagSleep.setOpen(true));
H.cue(144.80, () => tagSleep.setOpen(false));

H.cue(154.20, () => tagOh.setOpen(true));
H.cue(157.50, () => tagOh.setOpen(false));

H.cue(170.60, () => outroPlaque.setOpen(true));

H.onStep((t, dt) => {
  introPlaque.update(dt);
  outroPlaque.update(dt, t);
  tagCold.update(dt);
  tagOh.update(dt);
  tagYum.update(dt);
  tagSleep.update(dt);

  applyEp3WinterLighting(H, t);
  life.setNight(smootherstep(155.0, 172.0, t));
  life.update(dt, H.target);

  // ---- Track BUNNY timeline -------------------------------------------------
  let bx = -7.5, by = 0.02, bz = 0.4;
  let bMode = 'express', bExpr = 'normal', bShiver = 0, bWave = 0;

  if (t < 21.4) {
    bx = -7.5; bz = 0.4; bMode = 'express'; bExpr = 'normal';
    bWave = Math.sin(t * 2.8) * 0.08;
  } else if (t < 28.5) {
    // Cold outside home shivering
    bx = -7.5; bz = 0.4; bMode = 'express'; bExpr = 'cold';
    bShiver = Math.sin(t * 28.0) * 0.045;
  } else if (t < 35.4) {
    // Walk out along path to foreground snow radish clearing
    const u = segU(t, 28.5, 34.8);
    bx = lerp(-7.5, -1.9, u); bz = lerp(0.4, 2.7, u);
    by = 0.02 + Math.sin(u * Math.PI) * Math.abs(Math.sin(t * 8.0)) * 0.16;
    bMode = 'walkR';
  } else if (t < 46.6) {
    // Surprise ("Ôi!") & joyful expression next to 2 snow radishes -> pull!
    bx = -1.9; bz = 2.7; bMode = 'express';
    bExpr = t < 41.2 ? 'surprised' : 'happy';
    bWave = t >= 41.2 ? Math.sin(t * 8.0) * 0.18 : 0;
  } else if (t < 53.5) {
    // Hop left toward Bunny house, pause remembering Goat
    const u = segU(t, 46.6, 51.0);
    bx = lerp(-1.9, -6.0, u); bz = lerp(2.7, 1.0, u);
    by = 0.02 + (t < 51.0 ? Math.abs(Math.sin(t * 8.0)) * 0.14 : 0);
    bMode = t < 51.2 ? 'walkL' : 'express';
    bExpr = 'normal';
  } else if (t < 64.2) {
    // Hop right across snow carrying 1 radish to Goat's cottage
    const u1 = segU(t, 53.5, 61.5);
    const u2 = segU(t, 61.5, 64.2);
    bx = lerp(-6.0, 0.2, u1) + lerp(0, 0.5, u2);
    bz = lerp(1.0, -3.2, u1) + lerp(0, -2.7, u2);
    by = 0.02 + Math.abs(Math.sin(t * 8.2)) * 0.14;
    bMode = 'walkR';
  } else if (t < 69.4) {
    // Return home left to Bunny's cottage
    const u = segU(t, 65.5, 69.2);
    bx = lerp(0.7, -8.5, u); bz = lerp(-5.9, -2.0, u);
    by = 0.02 + (u < 0.98 ? Math.abs(Math.sin(t * 8.0)) * 0.14 : 0);
    bMode = 'walkL';
  } else if (t < 130.0) {
    // Safely inside Bunny's house eating/resting offscreen until sleep scene
    bx = stage.bunnyHouse.bedWorld[0]; by = 0.05; bz = stage.bunnyHouse.bedWorld[2] - 0.15;
    bMode = 'express'; bExpr = 'normal';
  } else if (t < 146.5) {
    // Tucked snugly centered under bed quilt in cutaway bedroom ("Khò khò...")
    bx = stage.bunnyHouse.bedWorld[0] - 0.12;
    by = 0.16 + Math.sin(t * 1.8) * 0.025;
    bz = stage.bunnyHouse.bedWorld[2] + 0.06;
    bMode = 'express'; bExpr = 'sleep';
  } else if (t < 163.5) {
    // Jumps out of bed amazed seeing radish on table -> happy realization
    const u = segU(t, 146.5, 148.2);
    bx = lerp(stage.bunnyHouse.bedWorld[0] - 0.12, -9.15, u);
    by = lerp(0.16, 0.05, u);
    bz = lerp(stage.bunnyHouse.bedWorld[2] + 0.06, -1.65, u);
    bMode = 'express';
    bExpr = t < 157.4 ? 'surprised' : (t < 160.2 ? 'normal' : 'happy');
    bWave = t >= 160.2 ? Math.sin(t * 7.0) * 0.15 : 0;
  } else {
    // Feast round warm table with friends (well spaced left of table!)
    bx = -9.55; by = 0.05; bz = -1.35;
    bMode = 'express'; bExpr = 'happy';
    bWave = Math.sin(t * 5.2) * 0.12;
  }
  bunny.handle.group.position.set(bx, by, bz);
  bunny.setPose({ mode: bMode, expr: bExpr, shiver: bShiver, waveArm: bWave });

  // ---- Track GOAT timeline --------------------------------------------------
  let gx = 1.6, gy = 0.02, gz = -3.2, gMode = 'walkL', gNod = 0;
  if (t < 24.0) {
    gx = 1.6; gz = -3.2; gMode = 'walkL';
  } else if (t < 68.5) {
    // Leaves home early to go forage deeper on far-right winter slope (completely clear of 16x9_radish_find!)
    const u = segU(t, 24.0, 32.0);
    gx = lerp(1.6, 8.8, u); gz = lerp(-3.2, 4.4, u);
    gMode = 'walkR';
  } else if (t < 75.5) {
    // Nibbles green cabbage happily!
    gx = 8.8; gz = 4.4; gMode = 'walkL';
    gy = 0.02 + Math.abs(Math.sin(t * 6.0)) * 0.06;
  } else if (t < 82.8) {
    // Returns across snow & enters Goat cutaway house via hinged door
    const u1 = segU(t, 75.5, 79.8);
    const u2 = segU(t, 79.8, 82.6);
    gx = lerp(8.8, 1.5, u1) + lerp(0, 0.18, u2);
    gz = lerp(4.4, -3.5, u1) + lerp(0, -2.25, u2);
    gy = 0.02 + Math.abs(Math.sin(t * 7.8)) * 0.12;
    gMode = 'walkL';
  } else if (t < 95.0) {
    // Surprised & admiring radish inside Goat cutaway house (stood to right of table so radish shows cleanly left!)
    gx = 1.68; gy = 0.05; gz = -5.75;
    gMode = 'express';
    gNod = Math.sin(t * 3.5) * 0.08;
  } else if (t < 108.5) {
    // Steps out & carries radish across snow to Deer's empty cutaway house
    const u = segU(t, 95.0, 107.0);
    gx = lerp(1.68, 8.6, u); gz = lerp(-5.75, -2.1, u);
    gy = 0.02 + (u < 0.96 ? Math.abs(Math.sin(t * 7.5)) * 0.12 : 0);
    gMode = 'walkR';
  } else if (t < 162.5) {
    // Walks back to Goat's cozy cottage
    const u = segU(t, 110.2, 114.5);
    gx = lerp(8.6, 1.3, u); gz = lerp(-2.1, -6.0, u);
    gy = 0.02 + (u < 0.96 ? Math.abs(Math.sin(t * 7.5)) * 0.12 : 0);
    gMode = 'walkL';
  } else {
    // Invites over to Bunny's cottage for happy feast (center-front of table, clear of Deer & Bunny!)
    const u = segU(t, 162.5, 166.8);
    gx = lerp(1.3, -8.35, u); gz = lerp(-6.0, -1.10, u);
    gy = 0.05 + (u < 0.98 ? Math.abs(Math.sin(t * 8.0)) * 0.12 : 0);
    gMode = 'walkL';
  }
  goat.handle.group.position.set(gx, gy, gz);
  goat.setPose({ mode: gMode, headNod: gNod });

  // Goat House wooden hinged door animation
  let doorOpen = 0;
  if (t >= 60.5 && t <= 67.5) doorOpen = Math.sin(segU(t, 60.5, 67.5) * Math.PI);
  else if (t >= 78.5 && t <= 84.5) doorOpen = Math.sin(segU(t, 78.5, 84.5) * Math.PI);
  else if (t >= 94.0 && t <= 99.0) doorOpen = Math.sin(segU(t, 94.0, 99.0) * Math.PI);
  stage.goatHouse.doorOpenAmount(doorOpen);

  // ---- Track DEER timeline --------------------------------------------------
  let dx = 8.2, dy = 0.02, dz = 0.4, dRight = false;
  if (t < 26.0) {
    dx = 8.2; dz = 0.4; dRight = false;
  } else if (t < 113.4) {
    // Out foraging deeper in right pine woods (house empty when Goat arrives!)
    const u = segU(t, 26.0, 34.0);
    dx = lerp(8.2, 14.5, u); dz = lerp(0.4, -1.4, u);
    dRight = true;
  } else if (t < 120.5) {
    // Returns home from pine forest edge to Deer's cutaway house
    const u = segU(t, 113.4, 117.5);
    dx = lerp(14.5, 9.8, u); dz = lerp(-1.4, -2.0, u);
    dy = 0.02 + (u < 0.98 ? Math.abs(Math.sin(t * 7.8)) * 0.12 : 0);
    dRight = false;
  } else if (t < 127.5) {
    // Notices radish on table, pauses kindly thinking of Bunny
    dx = 9.8; dy = 0.05; dz = -2.0; dRight = false;
  } else if (t < 142.8) {
    // Carries radish quickly across village into Bunny's sleeping cutaway room (stands right beside table so radish stays clear!)
    const u1 = segU(t, 127.5, 135.2);
    const u2 = segU(t, 135.2, 141.5);
    dx = lerp(9.8, -6.2, u1) + lerp(0, -1.05, u2);
    dz = lerp(-2.0, -0.6, u1) + lerp(0, -1.35, u2);
    dy = 0.04 + (u2 < 0.96 ? Math.abs(Math.sin(t * 7.6)) * 0.10 : 0);
    dRight = false;
  } else if (t < 163.0) {
    // Tiptoes quietly home so Bunny sleeps undisturbed
    const u = segU(t, 143.5, 149.0);
    dx = lerp(-7.25, 9.5, u); dz = lerp(-1.95, -1.8, u);
    dy = 0.04 + (u < 0.96 ? Math.abs(Math.sin(t * 7.5)) * 0.10 : 0);
    dRight = true;
  } else {
    // Joins joyful feast at Bunny's cutaway cottage (standing right of table!)
    const u = segU(t, 163.0, 167.2);
    dx = lerp(9.5, -6.85, u); dz = lerp(-1.8, -2.1, u);
    dy = 0.05 + (u < 0.98 ? Math.abs(Math.sin(t * 7.8)) * 0.10 : 0);
    dRight = false;
  }
  deer.handle.group.position.set(dx, dy, dz);
  deer.setPose({ facingRight: dRight });

  // ---- Track RADISHES & CABBAGE Props ---------------------------------------
  // 2 snow radishes pulled smoothly at 44.2..46.4s
  const pullA = segU(t, 44.2, 45.4);
  const pullB = segU(t, 45.2, 46.4);
  snowPatch.setPull(pullA, pullB, t < 46.6, t < 46.6);

  // Carried whole radish visible when Bunny / Goat / Deer carry it outdoors/indoors
  const bunnyCarries = t >= 46.6 && t < 65.2;
  const goatCarries = t >= 95.0 && t < 108.4;
  const deerCarries = t >= 127.5 && t < 142.4;
  heldRadish.group.visible = bunnyCarries || goatCarries || deerCarries;
  if (bunnyCarries) heldRadish.group.position.set(bx + 0.52, by + 0.48, bz + 0.18);
  else if (goatCarries) heldRadish.group.position.set(gx + 0.58, gy + 0.62, gz + 0.18);
  else if (deerCarries) heldRadish.group.position.set(dx - 0.56, dy + 0.65, dz + 0.18);

  // Tabletop radishes cleanly positioned on each cottage wooden table!
  const setAt = (prop, pos, vis, ox = 0, oy = 0, oz = 0) => {
    prop.group.visible = vis;
    if (vis) prop.group.position.set(pos[0] + ox, pos[1] + oy, pos[2] + oz);
  };
  setAt(tableRadishGoat, stage.goatHouse.tableWorld, t >= 65.2 && t < 95.0, -0.34, 0.0, 0.04);
  setAt(tableRadishDeer, stage.deerHouse.tableWorld, t >= 108.4 && t < 127.5);
  setAt(tableRadishBunny, stage.bunnyHouse.tableWorld, t >= 142.4 && t < 166.5, -0.18, 0.02, 0.08);
  setAt(feastRadishBitten, stage.bunnyHouse.tableWorld, t >= 166.5, -0.22, 0.02, 0.06);

  // Green cabbage: whole (68..74s), nibbled to half (74..82s on forage path -> Goat's table corner -> Bunny's feast table!)
  setAt(cabbageWhole, [8.0, 0.02, 4.45], t >= 68.5 && t < 74.0);
  if (t >= 74.0 && t < 75.5) {
    cabbageHalf.group.visible = true;
    cabbageHalf.group.position.set(8.0, 0.02, 4.45);
  } else if (t >= 75.5 && t < 82.6) {
    cabbageHalf.group.visible = true;
    cabbageHalf.group.position.set(gx - 0.52, gy + 0.58, gz + 0.16);
  } else if (t >= 82.6 && t < 162.5) {
    setAt(cabbageHalf, stage.goatHouse.tableWorld, true, 0.45, 0, 0.08);
  } else if (t >= 162.5 && t < 166.8) {
    cabbageHalf.group.visible = true;
    cabbageHalf.group.position.set(gx - 0.45, gy + 0.56, gz + 0.16);
  } else {
    setAt(cabbageHalf, stage.bunnyHouse.tableWorld, t >= 166.8, 0.34, 0, 0.06);
  }
});

H.spots.radish = HOUSE_SPOTS.radishPatch;
H.spots.bunnyHouse = HOUSE_SPOTS.bunny;
H.spots.goatHouse = HOUSE_SPOTS.goat;
H.spots.deerHouse = HOUSE_SPOTS.deer;

H.start();
