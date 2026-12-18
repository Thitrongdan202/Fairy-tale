// Episode 2 v2: "Cậu Bé Mũi Dài" — Dual-Aspect (16:9 Cinema & 9:16 Shorts) Terraced Orchard & Garden Stage
import * as THREE from 'three';
import { createLife } from 'papercraft/lib/paper-life.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';
import { createHarness } from 'papercraft/harness.js';
import { createCameraDirector, placeFocalOverlayCard } from 'papercraft/storybook-helpers.js';
import {
  EP2_V2_PALETTE as C,
  EP2_V2_DAY_LIGHT,
  EP2_V2_DAY_LENS,
  EP2_V2_MOODS,
  applyEp2V2Lighting,
  paintTerracedGround,
  buildBotanicalGardenStage,
  createOrchardIntroPlaque,
  createPeachBubbleTag,
  createBotanicalOutroCard,
} from './theme.js';
import {
  loadEp2V2Cutouts,
  createBoyRig,
  createBeeRig,
  createNightingaleRig,
} from './characters.js';

const CUTS = await loadEp2V2Cutouts();

// ---- 1. Harness Setup (popup-3d, apricot sunlight stock, dual-aspect compatible) -----------------------------------
const H = createHarness({
  ground: C.ground,
  stock: C.stock,
  bounds: { x0: -48, x1: 48, z0: -46, z1: 36 },
  view: { pitch: 38, dist: 34, target: [-0.8, 1.35, -0.8], fov: 26, closer: 1.0 },
  subject: [0, 0],
  autoOpen: false,
  roam: true,
  crossTurn: 36,
  light: EP2_V2_DAY_LIGHT,
  lens: EP2_V2_DAY_LENS,
  moods: EP2_V2_MOODS,
});

// ---- 2. Terraced Orchard & Botanical Garden Stage ------------------------------------------------------------------
paintTerracedGround(H);
const stage = buildBotanicalGardenStage(H, CUTS);

// ---- 3. Multi-Layer Cutout Puppets & Botanical Peach Speech Bubbles ------------------------------------------------
const boy = createBoyRig(H, CUTS, { x: -4.0, z: 0.4, yaw: 0.05 });
const bee = createBeeRig(H, CUTS, { x: 6.2, y: 2.2, z: -2.0 });
const bird = createNightingaleRig(H, CUTS, { x: 2.2, y: 3.4, z: -0.6 });

const mkBubble = (text, bg, border, seed) => {
  const tg = createPeachBubbleTag({ paper: H.paper, text, bgColor: bg, borderColor: border, seed });
  H.scene.add(tg.group);
  return tg;
};
const tagBump = mkBubble('Vướng quá!', '#fff3e2', '#c86d51', 4810);
const tagShock = mkBubble('Biến mất rồi!', '#fff6e8', '#d48238', 4820);
const tagBuzz = mkBubble('Rè rè...', '#fff8dc', '#d49d28', 4830);
const tagSniff = mkBubble('Hít hà...', '#f7eff8', '#8d73ad', 4840);
const tagChirp = mkBubble('Líu lo...', '#f4f8eb', '#5c7a4a', 4850);
const tagFragrant = mkBubble('Thơm quá!', '#fff4eb', '#d97084', 4860);

const placeTag = (tg, wx, wy, wz, camPos, scale = 1) => {
  tg.group.position.set(wx, wy, wz);
  tg.group.scale.setScalar(scale);
  tg.group.lookAt(camPos.x, camPos.y, camPos.z);
};

const introPlaque = createOrchardIntroPlaque(H, CUTS);
H.scene.add(introPlaque.group);

const outroPlaque = createBotanicalOutroCard(H, CUTS);
H.scene.add(outroPlaque.group);

// ---- 4. Living World (sunlit petals, morning butterflies, sunset golden sparkles) -----------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 64, wind: [0.75, 0.32] });
life.fallers({
  count: 48,
  cut: 'petal',
  colors: ['#f9d4db', '#fce6a6', '#e4d8f2'],
  size: [0.09, 0.14],
  fall: [0.35, 0.65],
  sway: 0.5,
  land: 3.5,
});
life.flyers({
  count: 8,
  anchors: [[4.5, 0.9, -2.0], [8.5, 0.9, 0.5], [-4.0, 0.9, 1.0]],
  colors: [C.sunGold, C.blushPink, '#e2d0f5'],
  size: 0.2,
  night: 0.0,
});
life.flyers({
  count: 14,
  anchors: [[5.2, 1.1, -1.6], [3.8, 1.2, -0.4], [7.5, 1.0, 1.0]],
  colors: ['#ffe894'],
  size: 0.08,
  glow: true,
  day: 0.0,
  night: 1.0,
});

// ---- 5. Dual-Aspect Camera Director (16:9 Cinema & 9:16 Vertical < 179.5s Shorts lock) -------------------------------
const SHOT_TABLE = [
  // 0.0 - 20.72s (Intro): Establishing terraced orchard + flower garden + Intro plaque
  { t: 0.0,   target: [-0.8, 1.35, -0.8], dist: 34.5, pitchDeg: 38, azimDeg: -4,
              vTarget: [-1.4, 1.35, -0.6], vDist: 38.5, vPitch: 40, vAzim: -2 },
  { t: 10.0,  target: [-1.2, 1.35, -0.8], dist: 32.5, pitchDeg: 37, azimDeg: 1,
              vTarget: [-1.6, 1.35, -0.5], vDist: 36.5, vPitch: 39, vAzim: 0 },
  { t: 19.5,  target: [-3.8, 1.30, 0.2],  dist: 24.5, pitchDeg: 35, azimDeg: -4,
              vTarget: [-3.8, 1.30, 0.4],  vDist: 28.0, vPitch: 37, vAzim: -2 },

  // 20.72 - 32.72s (Meet Bé Mũi Dài): Medium close-up near terracotta path & apple tree
  { t: 25.0,  target: [-4.0, 1.30, 0.3],  dist: 17.5, pitchDeg: 30, azimDeg: -8,
              vTarget: [-4.0, 1.30, 0.5],  vDist: 22.0, vPitch: 33, vAzim: -4 },
  { t: 32.0,  target: [-3.6, 1.30, 0.1],  dist: 18.5, pitchDeg: 31, azimDeg: -4,
              vTarget: [-3.6, 1.30, 0.3],  vDist: 23.0, vPitch: 34, vAzim: -2 },

  // 32.72 - 65.10s (Morning wind, Singing Bird, Flower terrace -> Loaded Apple Tree):
  { t: 40.5,  target: [2.2, 1.55, -0.8],  dist: 22.0, pitchDeg: 32, azimDeg: 5,
              vTarget: [2.2, 1.55, -0.5],  vDist: 26.5, vPitch: 34, vAzim: 2 },
  { t: 51.0,  target: [5.5, 1.35, -1.4],  dist: 20.0, pitchDeg: 31, azimDeg: 8,
              vTarget: [5.5, 1.35, -1.0],  vDist: 25.0, vPitch: 34, vAzim: 4 },
  { t: 62.5,  target: [-4.8, 1.85, -2.0], dist: 21.0, pitchDeg: 29, azimDeg: -6,
              vTarget: [-4.6, 1.80, -1.6], vDist: 26.0, vPitch: 32, vAzim: -3 },

  // 65.10 - 74.10s (Trying to climb low apple branch -> nose bumps! "Vướng quá!")
  { t: 69.5,  target: [-3.8, 1.45, -1.6], dist: 15.8, pitchDeg: 25, azimDeg: -4,
              vTarget: [-3.8, 1.45, -1.2], vDist: 21.0, vPitch: 29, vAzim: -2 },
  { t: 73.8,  target: [-3.8, 1.45, -1.5], dist: 16.0, pitchDeg: 25, azimDeg: -2,
              vTarget: [-3.8, 1.45, -1.2], vDist: 21.2, vPitch: 29, vAzim: 0 },

  // 74.10 - 87.10s (Pouting -> wishing nose gone -> Sparkle vanish -> Shocked NO-NOSE!)
  { t: 79.0,  target: [-3.5, 1.38, -1.2], dist: 15.5, pitchDeg: 26, azimDeg: 0,
              vTarget: [-3.5, 1.38, -0.9], vDist: 21.0, vPitch: 29, vAzim: 0 },
  { t: 86.2,  target: [-3.4, 1.40, -1.1], dist: 15.2, pitchDeg: 26, azimDeg: 2,
              vTarget: [-3.4, 1.40, -0.8], vDist: 20.8, vPitch: 29, vAzim: 1 },

  // 87.10 - 115.10s (Walk to Sunflower Terrace -> Bee talks about nose & scent waves)
  { t: 94.0,  target: [2.2, 1.35, -0.6],  dist: 20.5, pitchDeg: 31, azimDeg: 4,
              vTarget: [2.2, 1.35, -0.3],  vDist: 25.5, vPitch: 34, vAzim: 2 },
  { t: 103.5, target: [4.8, 1.40, -1.1],  dist: 16.5, pitchDeg: 26, azimDeg: 6,
              vTarget: [4.8, 1.40, -0.8],  vDist: 22.0, vPitch: 29, vAzim: 3 },
  { t: 113.5, target: [4.8, 1.40, -1.1],  dist: 16.8, pitchDeg: 26, azimDeg: 4,
              vTarget: [4.8, 1.40, -0.8],  vDist: 22.2, vPitch: 29, vAzim: 2 },

  // 115.10 - 126.10s (Nightingale sings about ears & wonder of garden)
  { t: 120.5, target: [5.4, 1.55, -1.1],  dist: 16.5, pitchDeg: 25, azimDeg: 8,
              vTarget: [5.4, 1.55, -0.8],  vDist: 22.0, vPitch: 28, vAzim: 4 },

  // 126.10 - 137.10s (Swaying sunlit flowers explain sight/eyes)
  { t: 131.5, target: [5.6, 1.35, -0.6],  dist: 21.5, pitchDeg: 32, azimDeg: 6,
              vTarget: [5.4, 1.35, -0.3],  vDist: 26.5, vPitch: 35, vAzim: 3 },

  // 137.10 - 162.02s (Realizes mistake -> nose returns happily! Joyful sunset celebration)
  { t: 142.0, target: [4.8, 1.40, -1.0],  dist: 16.2, pitchDeg: 26, azimDeg: 3,
              vTarget: [4.8, 1.40, -0.7],  vDist: 21.8, vPitch: 29, vAzim: 2 },
  { t: 152.5, target: [4.8, 1.42, -1.0],  dist: 16.8, pitchDeg: 27, azimDeg: 2,
              vTarget: [4.8, 1.42, -0.7],  vDist: 22.5, vPitch: 30, vAzim: 1 },
  { t: 161.0, target: [4.8, 1.45, -1.0],  dist: 19.5, pitchDeg: 30, azimDeg: 0,
              vTarget: [4.8, 1.45, -0.6],  vDist: 24.5, vPitch: 33, vAzim: 0 },

  // 162.02 - 175.10s (Outro Question & Bedtime Goodnight — strictly < 179.5s Shorts cap!)
  { t: 168.5, target: [5.0, 1.50, -0.9],  dist: 25.5, pitchDeg: 33, azimDeg: 0,
              vTarget: [5.0, 1.50, -0.6],  vDist: 30.5, vPitch: 35, vAzim: 0 },
  { t: 175.1, target: [5.0, 1.50, -0.9],  dist: 26.0, pitchDeg: 33, azimDeg: 0,
              vTarget: [5.0, 1.50, -0.6],  vDist: 31.0, vPitch: 35, vAzim: 0 },
];

const directorWide = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.target, dist: k.dist, pitchDeg: k.pitchDeg, azimDeg: k.azimDeg })),
  { duration: 175.1, fps: 30, drift: 0.05 }
);
const directorTall = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.vTarget, dist: k.vDist, pitchDeg: k.vPitch, azimDeg: k.vAzim })),
  { duration: 175.1, fps: 30, drift: 0.05 }
);

H.setCameraController((t, dt, ctx) => {
  const isVertical = ctx.frame.aspect < 1.0;
  const c = (isVertical ? directorTall : directorWide).evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);

  ctx.setFocus(c.tgt[0], 1.35, c.tgt[2]);
  const outroSharp = smootherstep(161.5, 163.0, t);
  ctx.post.o.focusBand = 0.36 + 0.24 * outroSharp;
  ctx.post.o.ramp = 0.34 + 0.08 * outroSharp;

  // Center Intro & Outro plaques dead-level squarely facing camera above characters/trees
  if (isVertical) {
    placeFocalOverlayCard(introPlaque.group, ctx.camera.position, ctx.target, { screenUp: 5.8, side: 0, towardCam: 3.6 });
    introPlaque.group.scale.setScalar(0.95);
    placeFocalOverlayCard(outroPlaque.group, ctx.camera.position, ctx.target, { screenUp: 5.75, side: 0, towardCam: 3.0 });
    outroPlaque.group.scale.setScalar(0.84);
  } else {
    placeFocalOverlayCard(introPlaque.group, ctx.camera.position, ctx.target, { screenUp: 3.45, side: 0, towardCam: 3.8 });
    introPlaque.group.scale.setScalar(0.72);
    placeFocalOverlayCard(outroPlaque.group, ctx.camera.position, ctx.target, { screenUp: 3.1, side: 0, towardCam: 3.2 });
    outroPlaque.group.scale.setScalar(0.72);
  }

  // Place speech bubbles >= 0.45 units ABOVE character hair/crowns (never touching heads!)
  const bp = boy.handle.group.position;
  const sc = isVertical ? 0.90 : 0.78;
  placeTag(tagBump, bp.x + 0.2, bp.y + 3.32, bp.z, ctx.camera.position, sc);
  placeTag(tagShock, bp.x, bp.y + 3.12, bp.z, ctx.camera.position, sc);
  placeTag(tagSniff, bp.x - 0.15, bp.y + 3.08, bp.z, ctx.camera.position, sc);
  placeTag(tagFragrant, bp.x, bp.y + 3.10, bp.z, ctx.camera.position, sc);
  placeTag(tagBuzz, bee.group.position.x + 0.2, bee.group.position.y + 1.54, bee.group.position.z, ctx.camera.position, sc * 0.92);
  placeTag(tagChirp, bird.group.position.x + 0.25, bird.group.position.y + 1.32, bird.group.position.z, ctx.camera.position, sc * 0.92);
});

// ---- 6. SRT-Synced Choreography & Emotional State Transitions ------------------------------------------------------
const lerp = (a, b, u) => a + (b - a) * u;
const segU = (t, t0, t1) => smootherstep(t0, t1, t);

function resetAll() {
  introPlaque.reset();
  outroPlaque.reset();
  tagBump.reset();
  tagShock.reset();
  tagBuzz.reset();
  tagSniff.reset();
  tagChirp.reset();
  tagFragrant.reset();

  stage.appleTree.update(0, 0);
  stage.magicSpark.setBurst([0, 2, 0], 0);
  stage.scentWaves.update([5.5, 1.2, -1.5], 0, 0);
  stage.musicNotes.update([6.0, 2.2, -1.2], 0, H.camera.position, false);

  boy.handle.group.position.set(-4.0, 0.02, 0.4);
  boy.setPose({ mode: 'walkR' });
  bee.group.position.set(6.2, 2.2, -2.0);
  bird.group.position.set(1.8, 3.65, -0.6);
}

resetAll();
H.onRestart(() => {
  resetAll();
  life.reset(H.target);
});

H.cue(0.10, () => {
  stage.sceneryHinges.forEach((h, i) => H.fold(h, true, (i % 16) * 0.035));
  H.fold(boy.handle, true, 0.25);
});
H.cue(0.75, () => introPlaque.setOpen(true));
H.cue(19.60, () => introPlaque.setOpen(false));

H.cue(37.50, () => tagChirp.setOpen(true));
H.cue(42.50, () => tagChirp.setOpen(false));

H.cue(68.50, () => tagBump.setOpen(true));
H.cue(73.80, () => tagBump.setOpen(false));

H.cue(84.80, () => tagShock.setOpen(true));
H.cue(88.20, () => tagShock.setOpen(false));

H.cue(96.50, () => tagBuzz.setOpen(true));
H.cue(101.20, () => tagBuzz.setOpen(false));

H.cue(105.50, () => tagSniff.setOpen(true));
H.cue(111.00, () => tagSniff.setOpen(false));

H.cue(116.50, () => tagChirp.setOpen(true));
H.cue(122.00, () => tagChirp.setOpen(false));

H.cue(150.50, () => tagFragrant.setOpen(true));
H.cue(156.50, () => tagFragrant.setOpen(false));

H.cue(162.40, () => outroPlaque.setOpen(true));

H.onStep((t, dt) => {
  introPlaque.update(dt);
  outroPlaque.update(dt, t);
  tagBump.update(dt);
  tagShock.update(dt);
  tagBuzz.update(dt);
  tagSniff.update(dt);
  tagChirp.update(dt);
  tagFragrant.update(dt);

  applyEp2V2Lighting(H, t);
  life.setNight(smootherstep(155.0, 168.0, t));
  life.update(dt, H.target);

  // ---- BOY choreography & multi-head switching ------------------------------
  let bx = -4.0, by = 0.02, bz = 0.4;
  let bMode = 'walkR', bExpr = 'happy', armL = 0, armR = 0, stomp = 0, headTilt = 0;
  let treeShake = 0;

  if (t < 64.5) {
    bx = -4.0; bz = 0.4; bMode = 'walkR';
  } else if (t < 74.1) {
    // Steps to right of apple tree facing LEFT so long nose bumps right against the protruding low apple branch!
    const u = segU(t, 64.5, 67.5);
    bx = lerp(-4.0, -3.15, u);
    bz = lerp(0.4, -2.05, u);
    if (t < 67.5) {
      bMode = 'walkL';
      by = 0.02 + Math.abs(Math.sin(t * 7.5)) * 0.14;
    } else {
      bMode = 'express';
      bExpr = 'pout';
      // Reach arm left toward branch + springy recoil bump at ~68.6s!
      const bump = Math.sin(Math.max(0, t - 68.5) * 8.0) * Math.exp(-Math.max(0, t - 68.5) * 1.4);
      bx = -3.15 + Math.max(0, bump) * 0.25;
      armL = 0.55;
      armR = -0.25;
      treeShake = bump * 0.035;
    }
  } else if (t < 84.5) {
    // Angry pouting & stomping feet wishing nose away!
    bx = -3.15; bz = -1.6; bMode = 'express'; bExpr = 'pout';
    stomp = Math.sin(t * 14.0) * 0.11;
    armL = 0.25 + Math.sin(t * 12) * 0.18;
    armR = -0.25 - Math.sin(t * 12) * 0.18;
  } else if (t < 88.8) {
    // Nose vanishes on magic sparkle flash -> SHOCKED NO-NOSE!
    bx = -3.15; bz = -1.6; bMode = 'express'; bExpr = 'shock';
    armL = 1.65; // both hands up toward face in shock!
    armR = -1.65;
  } else if (t < 96.5) {
    // Walks sad through wooden floral arch to right sunflower terrace
    const u = segU(t, 88.8, 95.5);
    bx = lerp(-3.15, 3.85, u);
    bz = lerp(-1.6, -0.75, u);
    by = 0.02 + Math.abs(Math.sin(t * 7.2)) * 0.12;
    bMode = 'express';
    bExpr = 'sad';
    armL = Math.sin(t * 7.2) * 0.25;
    armR = -Math.sin(t * 7.2) * 0.25;
  } else if (t < 115.1) {
    // Sad no-nose dialogue with Bee beside sunflowers (sniffing try around 105..111s -> can't smell!)
    bx = 3.85; bz = -0.75; bMode = 'express'; bExpr = 'sad';
    if (t >= 105.0 && t <= 111.5) headTilt = Math.sin(t * 5.0) * 0.1;
  } else if (t < 137.1) {
    // Listening thoughtfully to Nightingale & swaying flowers (sad without nose)
    bx = 3.85; bz = -0.75; bMode = 'express'; bExpr = 'sad';
    headTilt = 0.06 * Math.sin(t * 2.2);
  } else if (t < 148.0) {
    // Panic realization -> sees how essential nose, ears, eyes are!
    bx = 3.85; bz = -0.75; bMode = 'express'; bExpr = 'shock';
    armL = 1.35; armR = -1.35;
  } else {
    // Magic sparkle restores nose -> Happy smiling face beside Bee & Nightingale!
    bx = 3.85; bz = -0.75; bMode = 'express'; bExpr = 'happy';
    armL = Math.sin(t * 5.0) * 0.22;
    armR = -Math.sin(t * 5.0) * 0.22;
  }

  boy.handle.group.position.set(bx, by, bz);
  boy.setPose({ mode: bMode, expr: bExpr, armLAngle: armL, armRAngle: armR, legStomp: stomp, headTilt });
  stage.appleTree.update(t, treeShake);

  // ---- MAGIC SPARKLE BURSTS (Nose vanishes ~83.8..85.5s, Nose returns ~147.5..149.5s) ----
  let sparkAmt = 0;
  if (t >= 83.6 && t <= 85.4) sparkAmt = smootherstep(83.6, 84.5, t) * (1 - smootherstep(84.7, 85.4, t));
  else if (t >= 147.4 && t <= 149.4) sparkAmt = smootherstep(147.4, 148.3, t) * (1 - smootherstep(148.5, 149.4, t));
  stage.magicSpark.setBurst([bx, by + 1.9, bz + 0.35], sparkAmt);

  // ---- YELLOW BEE flight & continuous fluttering wings ---------------------
  let beX = 6.0, beY = 2.1, beZ = -2.0, beRight = false;
  if (t < 87.5) {
    beX = 6.2 + Math.sin(t * 1.1) * 1.4;
    beY = 2.1 + Math.sin(t * 2.4) * 0.25;
    beZ = -2.2 + Math.cos(t * 0.9) * 0.6;
    beRight = Math.cos(t * 1.1) > 0;
  } else {
    // Swoops in smoothly near Boy & Sunflowers for dialogue & happy finale!
    const u = segU(t, 87.5, 95.0);
    beX = lerp(6.2, 5.75, u) + Math.sin(t * 2.0) * 0.28;
    beY = lerp(2.1, 2.05, u) + Math.sin(t * 3.8) * 0.16;
    beZ = lerp(-2.2, -1.25, u);
    beRight = false;
  }
  bee.group.position.set(beX, beY, beZ);
  bee.update(beRight, Math.sin(t * 28.0) * 0.42);

  // ---- NIGHTINGALE perched/flying/singing on floral arch & flower boughs -----
  let biX = 0.2, biY = 3.85, biZ = -0.5, biRight = true, biSing = false;
  if (t < 90.0) {
    biX = 0.2 + Math.sin(t * 0.7) * 0.15;
    biY = 3.92 + Math.sin(t * 2.1) * 0.06;
    biZ = -0.5;
    biRight = t >= 34 && t <= 46 ? true : false;
    biSing = (t >= 37.5 && t <= 43.0);
  } else {
    // Flies smoothly over to perch in open space beside Bee & Sunflowers!
    const u = segU(t, 90.0, 96.0);
    biX = lerp(0.2, 7.45, u);
    biY = lerp(3.92, 2.25, u) + (u > 0.05 && u < 0.95 ? Math.sin(u * Math.PI) * 0.8 : Math.sin(t * 2.0) * 0.05);
    biZ = lerp(-0.5, -1.05, u);
    biRight = false;
    biSing = (t >= 115.5 && t <= 125.0) || (t >= 153.0 && t <= 162.0);
  }
  bird.group.position.set(biX, biY, biZ);
  bird.update({
    facingRight: biRight,
    singing: biSing,
    wingFlap: (biSing || (t > 90 && t < 96)) ? Math.sin(t * 16.0) * 0.35 : Math.sin(t * 3.0) * 0.06,
  });

  // ---- SCENT WAVES & MUSIC NOTES -------------------------------------------
  const scentAmt = (t >= 100.0 && t <= 114.0) ? Math.sin(segU(t, 100.0, 114.0) * Math.PI)
    : (t >= 150.0 && t <= 165.0) ? 0.95 : 0;
  stage.scentWaves.update([5.6, 1.35, -1.6], t, scentAmt);
  stage.musicNotes.update([biX, biY, biZ], t, H.camera.position, biSing);
});

H.spots.appleTree = [-4.2, -2.0];
H.spots.sunflowers = [5.2, -1.2];

H.start();
