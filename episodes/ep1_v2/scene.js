// Episode 1 v2: "Quả trứng của ai?" — Dual-Aspect (16:9 Cinema & 9:16 Vertical) Bedtime Puppet Stage
import * as THREE from 'three';
import { createLife } from 'papercraft/lib/paper-life.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';
import { createHarness } from 'papercraft/harness.js';
import { BEDTIME_DAY_LIGHT, BEDTIME_DAY_LENS, BEDTIME_MOODS, applyBedtimeLighting } from 'papercraft/bedtime-lights.js';
import { createCameraDirector, placeFocalOverlayCard } from 'papercraft/storybook-helpers.js';
import {
  EP1_V2_PALETTE as C,
  paintFarmGround,
  buildPondFarmStage,
  createRusticPlaque,
  createSpeechBubbleTag,
  createMoonOutroCard,
} from './theme.js';
import {
  createEggAssembly,
  createRooster,
  createPig,
  createPuppy,
  createDuckling,
  createMamaDuck,
} from './characters.js';

// ---- 1. Harness Setup (popup-3d, film mode, dual-aspect compatible without distortion) ------------------------------
const H = createHarness({
  ground: C.ground,
  stock: '#f9f1de',
  bounds: { x0: -48, x1: 58, z0: -48, z1: 38 },
  view: { pitch: 43, dist: 34, target: [2.2, 1.4, -0.4], fov: 26, closer: 1.0 },
  subject: [0, 0],
  autoOpen: false,
  roam: true,
  crossTurn: 38,
  light: {
    ...BEDTIME_DAY_LIGHT,
    ground: '#c7aa6c',
    leak: '#9c6835',
  },
  lens: {
    ...BEDTIME_DAY_LENS,
    focusBand: 0.36,
    ramp: 0.34,
    haze: '#e5d4a6',
    shadowTint: '#3b2412',
    edgeLineColor: '#bfa278',
  },
  moods: BEDTIME_MOODS,
});

// ---- 2. Stage Ground & Pond Farm Architecture -----------------------------------------------------------------------
const isWater = paintFarmGround(H);
const stage = buildPondFarmStage(H, isWater);

// ---- 3. Layered Puppet Cast & Signature Speech Bubbles / Cards ------------------------------------------------------
const egg = createEggAssembly(H, { x: 0, z: 0 });
const rooster = createRooster(H, { x: -2.45, z: -0.25, yaw: 0.25 });
const pig = createPig(H, { x: 3.15, z: -0.85, yaw: -0.28 });
const puppy = createPuppy(H, { x: 1.55, z: 1.85, yaw: -0.34 });
const duckling = createDuckling(H, { x: 0.0, z: 0.25, yaw: 0.14 });
const mamaDuck = createMamaDuck(H, { x: 13.7, z: -2.95, yaw: -0.35 });

const makeBubble = (text, bgColor, borderColor, tailOffsetX, seed) => {
  const tag = createSpeechBubbleTag({
    paper: H.paper, text, bgColor, borderColor, textColor: C.ink, tailOffsetX, seed,
  });
  H.scene.add(tag.group);
  return tag;
};

const tagRooster = makeBubble('Ò ó o!', '#fff7e2', C.roosterComb, -0.25, 1610);
const tagPig = makeBubble('Ục ịch!', '#fff0f3', '#d46b7b', 0.25, 1620);
const tagPuppy = makeBubble('Gâu gâu!', '#fbf3e2', '#9e6238', 0.55, 1630);
const tagCrack = makeBubble('Tách!', '#fff8db', '#d48d33', 0.0, 1640);
const tagDuckling = makeBubble('Vít vít!', '#fff9dc', '#db8a2a', 0.0, 1650);

const placeBubbleWorld = (tag, wx, wy, wz, camPos, scale = 1) => {
  tag.group.position.set(wx, wy, wz);
  tag.group.scale.setScalar(scale);
  tag.group.lookAt(camPos.x, camPos.y, camPos.z);
};

const titleCard = createRusticPlaque(H);
H.scene.add(titleCard.group);

const moonCard = createMoonOutroCard(H);
H.scene.add(moonCard.group);

// ---- 4. Living World (floating petals, daytime butterflies, bedtime fireflies) --------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 79, wind: [0.85, 0.38] });
life.fallers({
  count: 42,
  cut: 'petal',
  colors: [C.daisyCream, C.lotusPink, '#fae596'],
  size: [0.09, 0.13],
  fall: [0.42, 0.78],
  sway: 0.52,
  land: 3.5,
});
life.flyers({
  count: 8,
  anchors: [[4.5, 0.85, -3.5], [-3.2, 0.85, -2.5], [10.8, 0.9, -4.0]],
  colors: ['#f9e08e', C.lotusPink, '#fff7e6'],
  size: 0.21,
  night: 0.0,
});
life.flyers({
  count: 14,
  anchors: [[7.5, 1.0, -4.2], [13.5, 1.25, -4.8], [17.5, 1.1, -2.2]],
  colors: ['#ffe894'],
  size: 0.085,
  glow: true,
  day: 0.0,
  night: 1.0,
});

// ---- 5. Dual-Aspect Camera Choreography (16:9 Cinema & 9:16 Mobile Safe) --------------------------------------------
// Author both 16:9 shot sequence (wide establishing, close-ups, low POV, reaction, tracking) and 9:16 companion
// framing cleanly from one shared story beat list.
const SHOT_TABLE = [
  // 0.0 - 9.94s: Establishing wide view across straw yard + jade pond + hanging puppet sun/clouds
  { t: 0.0,  target: [2.2, 1.35, -0.4], dist: 33.0, pitchDeg: 43, azimDeg: -5,
             vTarget: [1.3, 1.35, 0.3], vDist: 37.5, vPitch: 44, vAzim: -3 },
  { t: 4.8,  target: [1.6, 1.30, -0.3], dist: 31.0, pitchDeg: 42, azimDeg: -2,
             vTarget: [0.9, 1.30, 0.3], vDist: 35.5, vPitch: 43, vAzim: -1 },
  { t: 9.8,  target: [0.6, 1.15, 0.0],  dist: 24.5, pitchDeg: 40, azimDeg: 2,
             vTarget: [0.4, 1.15, 0.35], vDist: 28.0, vPitch: 41, vAzim: 1 },

  // 9.94 - 14.94s: Slow curious push-in onto the spotless egg in its woven nest
  { t: 14.2, target: [0.0, 1.00, 0.15], dist: 17.5, pitchDeg: 36, azimDeg: 4,
             vTarget: [0.0, 1.00, 0.45], vDist: 21.0, vPitch: 39, vAzim: 2 },

  // 14.94 - 27.94s: Rooster pops up left — lower medium close-up showing crowing beak & flapping wing
  { t: 17.8, target: [-1.15, 1.25, -0.1], dist: 18.2, pitchDeg: 33, azimDeg: -14,
             vTarget: [-1.10, 1.25, 0.25], vDist: 24.5, vPitch: 36, vAzim: -8 },
  { t: 23.8, target: [-1.25, 1.30, -0.15], dist: 17.6, pitchDeg: 32, azimDeg: -15,
             vTarget: [-1.15, 1.25, 0.25], vDist: 24.0, vPitch: 35, vAzim: -9 },
  { t: 27.7, target: [-0.4, 1.20, -0.2], dist: 19.5, pitchDeg: 34, azimDeg: -6,
             vTarget: [-0.3, 1.20, 0.25], vDist: 25.5, vPitch: 37, vAzim: -3 },

  // 28.94 - 37.94s: Piglet rushes in right — arc right to close medium shot for snout wiggle & "Ục ịch!"
  { t: 31.8, target: [1.10, 1.15, -0.35], dist: 18.8, pitchDeg: 34, azimDeg: 15,
             vTarget: [1.05, 1.15, 0.10], vDist: 24.5, vPitch: 36, vAzim: 9 },
  { t: 36.8, target: [1.20, 1.15, -0.35], dist: 18.2, pitchDeg: 33, azimDeg: 16,
             vTarget: [1.10, 1.15, 0.10], vDist: 24.2, vPitch: 36, vAzim: 10 },

  // 37.94 - 47.94s: Puppy foreground grass-level POV sniff -> widen to 3-animal curious reaction around egg
  { t: 40.5, target: [0.80, 1.05, 0.85], dist: 19.0, pitchDeg: 28, azimDeg: 9,
             vTarget: [0.70, 1.05, 1.05], vDist: 25.5, vPitch: 32, vAzim: 5 },
  { t: 43.2, target: [0.65, 1.05, 0.70], dist: 19.4, pitchDeg: 29, azimDeg: 6,
             vTarget: [0.55, 1.05, 0.95], vDist: 26.0, vPitch: 33, vAzim: 4 },
  { t: 47.4, target: [0.10, 1.15, 0.25], dist: 23.5, pitchDeg: 36, azimDeg: 0,
             vTarget: [0.10, 1.15, 0.65], vDist: 29.8, vPitch: 39, vAzim: 0 },

  // 47.94 - 57.94s: Dramatic egg wobble & crack close-up -> Duckling hatches & cheers "Vít vít!"
  { t: 50.8, target: [0.0, 1.10, 0.12], dist: 17.2, pitchDeg: 34, azimDeg: 1,
             vTarget: [0.0, 1.10, 0.40], vDist: 23.5, vPitch: 37, vAzim: 0 },
  { t: 55.6, target: [0.0, 1.15, 0.15], dist: 18.2, pitchDeg: 35, azimDeg: 3,
             vTarget: [0.0, 1.15, 0.45], vDist: 24.5, vPitch: 38, vAzim: 2 },
  { t: 57.8, target: [0.6, 1.18, 0.10], dist: 21.0, pitchDeg: 37, azimDeg: 5,
             vTarget: [0.5, 1.18, 0.40], vDist: 27.0, vPitch: 39, vAzim: 3 },

  // 57.94 - 64.94s: Pull-back & smooth pan along pond bank to Mama Duck's thatched cottage
  { t: 61.5, target: [6.8, 1.35, -0.9], dist: 28.5, pitchDeg: 40, azimDeg: 7,
             vTarget: [6.5, 1.35, -0.3], vDist: 34.5, vPitch: 41, vAzim: 4 },
  { t: 64.8, target: [12.5, 1.45, -1.8], dist: 31.0, pitchDeg: 39, azimDeg: 4,
             vTarget: [12.2, 1.45, -0.8], vDist: 38.0, vPitch: 40, vAzim: 2 },

  // 64.94 - 78.0s: Hold gently on pond cottage + hanging moon/night cloud question card
  { t: 72.8, target: [12.5, 1.45, -1.8], dist: 31.2, pitchDeg: 39, azimDeg: 1,
             vTarget: [12.2, 1.45, -0.8], vDist: 38.2, vPitch: 40, vAzim: 0 },
  { t: 78.0, target: [12.5, 1.45, -1.8], dist: 31.5, pitchDeg: 39, azimDeg: -1,
             vTarget: [12.2, 1.45, -0.8], vDist: 38.5, vPitch: 40, vAzim: -1 },
];

const directorWide = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.target, dist: k.dist, pitchDeg: k.pitchDeg, azimDeg: k.azimDeg })),
  { duration: 78, fps: 30, drift: 0.06 }
);
const directorTall = createCameraDirector(
  SHOT_TABLE.map((k) => ({ t: k.t, target: k.vTarget, dist: k.vDist, pitchDeg: k.vPitch, azimDeg: k.vAzim })),
  { duration: 78, fps: 30, drift: 0.06 }
);

H.setCameraController((t, dt, ctx) => {
  const isVertical = ctx.frame.aspect < 1.0;
  const c = (isVertical ? directorTall : directorWide).evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);

  // Keep focal band tight on active story subject, subtly relaxed on Outro so house & Moon Cloud card both read sharply
  const focusZ = t < 58 ? c.tgt[2] * 0.65 : -2.1 * smootherstep(58.0, 64.8, t);
  ctx.setFocus(c.tgt[0], 1.25, focusZ);
  const outroSharp = smootherstep(64.6, 66.0, t);
  ctx.post.o.focusBand = 0.36 + 0.24 * outroSharp;
  ctx.post.o.ramp = 0.34 + 0.08 * outroSharp;

  // Position daytime sky & clouds gently behind/above scene (and glide out as dusk approaches)
  const skyHide = smootherstep(58.0, 64.5, t);
  stage.skyRig.update(ctx.camera.position, ctx.target, t, isVertical, skyHide);

  // Focal overlay plaques tuned cleanly per aspect ratio (clear of thatched roof & centered nicely)
  if (isVertical) {
    placeFocalOverlayCard(titleCard.group, ctx.camera.position, ctx.target, { screenUp: 5.5, side: 0, towardCam: 3.6 });
    titleCard.group.scale.setScalar(0.95);
    placeFocalOverlayCard(moonCard.group, ctx.camera.position, ctx.target, { screenUp: 6.1, side: -1.45, towardCam: 3.2 });
    moonCard.group.scale.setScalar(0.92);
  } else {
    placeFocalOverlayCard(titleCard.group, ctx.camera.position, ctx.target, { screenUp: 2.55, side: 0, towardCam: 3.8 });
    titleCard.group.scale.setScalar(0.76);
    placeFocalOverlayCard(moonCard.group, ctx.camera.position, ctx.target, { screenUp: 2.45, side: -3.25, towardCam: 3.5 });
    moonCard.group.scale.setScalar(0.74);
  }

  // Place pointed speech bubbles high above speakers' heads (zero overlap with Pig behind Puppy)
  const bScale = isVertical ? 0.96 : 0.86;
  placeBubbleWorld(tagRooster, -2.25, 3.25, -0.25, ctx.camera.position, bScale);
  placeBubbleWorld(tagPig, 3.05, 2.75, -0.85, ctx.camera.position, bScale);
  placeBubbleWorld(tagPuppy, 0.75, 2.85, 1.85, ctx.camera.position, bScale);
  placeBubbleWorld(tagCrack, -1.05, 2.45, -0.2, ctx.camera.position, bScale);
  placeBubbleWorld(tagDuckling, 0.05, 2.55, 0.25, ctx.camera.position, bScale);
});

// ---- 6. SRT-Synchronized Puppet Choreography & Vocal Lip/Beak Sync ---------------------------------------------------
const FRIENDS_AT = {
  rooster:  { from: [-2.45, -0.25], to: [9.3, -2.5],  yawFrom: 0.25,  yawTo: 0.36 },
  pig:      { from: [3.15, -0.85],  to: [10.8, -0.8], yawFrom: -0.28, yawTo: 0.22 },
  puppy:    { from: [1.55, 1.85],   to: [12.3, -0.5], yawFrom: -0.34, yawTo: 0.20 },
  duckling: { from: [0.0, 0.25],    to: [11.6, -2.1], yawFrom: 0.14,  yawTo: 0.30 },
};

function resetActors() {
  egg.setState({ wobble: 0, crackLine: 0, split: 0, spark: 0 });
  titleCard.reset();
  moonCard.reset();
  tagRooster.reset();
  tagPig.reset();
  tagPuppy.reset();
  tagCrack.reset();
  tagDuckling.reset();

  rooster.handle.group.position.set(FRIENDS_AT.rooster.from[0], 0.02, FRIENDS_AT.rooster.from[1]);
  rooster.handle.group.rotation.y = FRIENDS_AT.rooster.yawFrom;
  rooster.handle.group.visible = false;
  rooster.setExpr({ mouthOpen: false, mood: 'normal', blink: false, wingFlap: 0 });

  pig.handle.group.position.set(FRIENDS_AT.pig.from[0], 0.02, FRIENDS_AT.pig.from[1]);
  pig.handle.group.rotation.y = FRIENDS_AT.pig.yawFrom;
  pig.setFacingRight(false);
  pig.handle.group.visible = false;
  pig.setExpr({ mouthOpen: false, mood: 'normal', blink: false, snoutWiggle: 0 });

  puppy.handle.group.position.set(FRIENDS_AT.puppy.from[0], 0.02, FRIENDS_AT.puppy.from[1]);
  puppy.handle.group.rotation.y = FRIENDS_AT.puppy.yawFrom;
  puppy.setFacingRight(false);
  puppy.handle.group.visible = false;
  puppy.setExpr({ mouthOpen: false, mood: 'normal', blink: false, wag: 0, earLift: 0 });

  duckling.handle.group.position.set(FRIENDS_AT.duckling.from[0], 0.02, FRIENDS_AT.duckling.from[1]);
  duckling.handle.group.rotation.y = FRIENDS_AT.duckling.yawFrom;
  duckling.handle.group.visible = false;
  duckling.setExpr({ mouthOpen: false, mood: 'happy', blink: false, wingFlap: 0 });

  mamaDuck.handle.group.visible = false;
  mamaDuck.setExpr({ mood: 'happy', blink: false, wingWave: 0 });

  for (const h of [rooster.handle, pig.handle, puppy.handle, duckling.handle, mamaDuck.handle]) {
    h.pivot.rotation.z = 0;
  }
}

resetActors();
H.onRestart(() => {
  resetActors();
  life.reset(H.target);
});

// Exact SRT rise/speech cues
H.cue(0.10, () => {
  stage.sceneryHinges.forEach((h, i) => H.fold(h, true, (i % 16) * 0.04));
});
H.cue(0.65, () => H.fold(egg.handle, true));
H.cue(0.90, () => titleCard.setOpen(true));
H.cue(9.35, () => titleCard.setOpen(false));

H.cue(14.90, () => { rooster.handle.group.visible = true; H.fold(rooster.handle, true); });
H.cue(22.85, () => tagRooster.setOpen(true));
H.cue(25.25, () => tagRooster.setOpen(false));

H.cue(28.90, () => { pig.handle.group.visible = true; H.fold(pig.handle, true); });
H.cue(34.35, () => tagPig.setOpen(true));
H.cue(37.15, () => tagPig.setOpen(false));

H.cue(37.95, () => { puppy.handle.group.visible = true; H.fold(puppy.handle, true); });
H.cue(41.80, () => tagPuppy.setOpen(true));
H.cue(44.50, () => tagPuppy.setOpen(false));

H.cue(51.05, () => tagCrack.setOpen(true));
H.cue(52.75, () => tagCrack.setOpen(false));

H.cue(52.95, () => { duckling.handle.group.visible = true; H.fold(duckling.handle, true); });
H.cue(54.80, () => tagDuckling.setOpen(true));
H.cue(56.50, () => { mamaDuck.handle.group.visible = true; H.fold(mamaDuck.handle, true); });
H.cue(57.50, () => tagDuckling.setOpen(false));

H.cue(65.05, () => moonCard.setOpen(true));

// Natural blink helper
const shouldBlink = (t, period, phase) => ((t + phase) % period) < 0.14;

H.onStep((t, dt) => {
  titleCard.update(dt);
  moonCard.update(dt, t);
  tagRooster.update(dt);
  tagPig.update(dt);
  tagPuppy.update(dt);
  tagCrack.update(dt);
  tagDuckling.update(dt);

  applyBedtimeLighting(H, t, {
    goldenStart: 46.5, goldenEnd: 54.5,
    duskStart: 57.5, duskEnd: 63.8,
    nightStart: 64.8, nightEnd: 69.5,
    dimStart: 73.0, dimEnd: 77.2,
  });

  life.setNight(smootherstep(58.0, 67.5, t));
  life.update(dt, H.target);

  // Subtle pond wave crest rocking
  for (const wc of stage.waveCrests) {
    wc.handle.pivot.rotation.z = Math.sin(t * 1.4 + wc.phase) * 0.04;
  }

  // Rooster animation & articulated beak/wing/eye rig
  const roosterSpeak = (t >= 22.8 && t <= 25.0) || (t >= 25.2 && t <= 27.6);
  const roosterMouth = roosterSpeak && Math.sin(t * 14.0) > -0.15;
  const roosterMood = t >= 53.0 ? 'happy' : (t >= 44.5 && t <= 51.0 ? 'curious' : 'normal');
  const roosterFlap = (t >= 22.8 && t <= 25.1) ? Math.sin(t * 18.0) * 0.28 : Math.sin(t * 3.0) * 0.03;
  rooster.setExpr({ mouthOpen: roosterMouth, mood: roosterMood, blink: shouldBlink(t, 3.4, 0.5), wingFlap: roosterFlap });
  if (t >= 18.8 && t <= 27.6) {
    rooster.handle.pivot.rotation.z = -Math.abs(Math.sin((t - 18.8) * 5.0)) * (t >= 22.8 && t <= 25.0 ? 0.14 : 0.06);
  } else if (t < 58.0) {
    rooster.handle.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Piglet animation & articulated snout/mouth/eye rig
  const pigSpeak = t >= 34.4 && t <= 37.5;
  const pigMouth = pigSpeak && Math.sin(t * 13.0) > -0.2;
  const pigMood = t >= 53.0 ? 'happy' : (t >= 31.0 && t <= 51.0 ? 'curious' : 'normal');
  const pigSnout = (t >= 30.5 && t <= 37.5) ? Math.sin(t * 12.0) * 0.035 : 0;
  pig.setExpr({ mouthOpen: pigMouth, mood: pigMood, blink: shouldBlink(t, 3.7, 1.8), snoutWiggle: pigSnout });
  if (t >= 30.5 && t <= 37.5) {
    pig.handle.pivot.rotation.z = Math.sin((t - 30.5) * 3.6) * 0.085;
  } else if (t < 58.0) {
    pig.handle.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Puppy animation & articulated sniff/bark/ear/tail rig
  const puppySpeak = (t >= 41.8 && t <= 44.6) || (t >= 44.8 && t <= 47.4);
  const puppyMouth = puppySpeak && Math.sin(t * 15.0) > -0.15;
  const puppyMood = t >= 53.0 ? 'happy' : (t >= 39.0 && t <= 51.0 ? 'curious' : 'normal');
  const puppyWag = Math.sin(t * 11.0) * (puppySpeak || t >= 53.0 ? 0.32 : 0.14);
  const puppyEar = (t >= 39.2 && t <= 44.5) ? Math.sin(t * 7.5) * 0.14 : 0.04 * Math.sin(t * 3.0);
  puppy.setExpr({ mouthOpen: puppyMouth, mood: puppyMood, blink: shouldBlink(t, 3.1, 2.4), wag: puppyWag, earLift: puppyEar });
  if (t >= 39.4 && t <= 44.4) {
    puppy.handle.pivot.rotation.z = Math.sin((t - 39.4) * 6.2) * 0.10;
  } else if (t < 58.0) {
    puppy.handle.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Mystery Egg strictly intact 0..51.00s, wobbles 48.6..50.8s, cracks 51.00..51.22s, splits 51.22s+
  let wobble = 0;
  if (t >= 48.6 && t <= 50.8) {
    const u = (t - 48.6) / 2.2;
    wobble = Math.sin(u * Math.PI * 4) * 0.18 * Math.sin(u * Math.PI);
  }
  const crackLine = (t >= 51.00 && t < 51.22) ? 1.0 : 0.0;
  const split = smootherstep(51.22, 51.72, t);
  const spark = (t >= 51.22 && t <= 52.8) ? smootherstep(51.22, 51.55, t) * (1 - smootherstep(52.1, 52.8, t)) : 0;
  egg.setState({ wobble, crackLine, split, spark });

  // Baby Duckling hatches happily & peeps "Vít vít!"
  const duckSpeak = t >= 54.6 && t <= 57.5;
  const duckMouth = duckSpeak && Math.sin(t * 16.0) > -0.2;
  const duckFlap = (t >= 53.2 && t <= 57.6) ? Math.sin(t * 15.0) * 0.25 : Math.sin(t * 4.5) * 0.08;
  duckling.setExpr({ mouthOpen: duckMouth, mood: 'happy', blink: shouldBlink(t, 2.9, 1.1), wingFlap: duckFlap });
  if (t >= 53.3 && t <= 57.6) {
    duckling.handle.pivot.rotation.z = Math.sin((t - 53.3) * 6.5) * 0.10;
  }

  // Mama Duck welcoming wave at pond house
  mamaDuck.setExpr({
    mood: 'happy',
    blink: shouldBlink(t, 3.5, 0.9),
    wingWave: t >= 58.0 ? Math.sin(t * 6.0) * 0.24 : Math.sin(t * 1.8) * 0.05,
  });

  // Group happily hops home along pond path toward Mama Duck's house (58.0s - 64.3s)
  if (t >= 58.0) {
    const walkU = smootherstep(58.0, 64.3, t);
    const moving = t >= 58.0 && t <= 64.3 ? Math.sin(walkU * Math.PI) : 0;
    const walkers = [
      [rooster.handle, FRIENDS_AT.rooster, 0.0],
      [pig.handle, FRIENDS_AT.pig, 1.0],
      [puppy.handle, FRIENDS_AT.puppy, 2.1],
      [duckling.handle, FRIENDS_AT.duckling, 0.6],
    ];
    for (const [h, cfg, ph] of walkers) {
      const cx = cfg.from[0] + (cfg.to[0] - cfg.from[0]) * walkU;
      const cz = cfg.from[1] + (cfg.to[1] - cfg.from[1]) * walkU;
      const hopPh = (t - 58.0) * 7.4 + ph;
      const hopY = moving * Math.abs(Math.sin(hopPh)) * 0.22;
      h.group.position.set(cx, 0.02 + hopY, cz);
      if (h === pig.handle) pig.setFacingRight(t >= 58.15);
      if (h === puppy.handle) puppy.setFacingRight(t >= 58.15);
      h.group.rotation.y = cfg.yawFrom + (cfg.yawTo - cfg.yawFrom) * walkU;
      h.pivot.rotation.z = moving * Math.sin(hopPh) * 0.06;
    }
  }
});

H.spots.egg = [0, 0];
H.spots.cottage = [13.7, -3.5];

H.start();
