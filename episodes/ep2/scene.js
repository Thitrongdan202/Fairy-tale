// Episode 2: "Cậu bé mũi dài" — 9:16 Bedtime Pop-Up Storybook
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { layeredCard, clusterLayout, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';
import { createHarness } from 'papercraft/harness.js';
import { BEDTIME_DAY_LIGHT, BEDTIME_DAY_LENS, BEDTIME_MOODS, applyBedtimeLighting } from 'papercraft/bedtime-lights.js';
import {
  createCameraDirector,
  placeFocalOverlayCard,
  createStoryCard,
  createSoundTag,
  buildMeadowTree,
  buildPastelBush,
  buildGrassTuft,
  buildFlowerClump,
} from 'papercraft/storybook-helpers.js';
import {
  EP2_PALETTE as C,
  createLongNoseBoy,
  createBee,
  createNightingale,
  createAppleTree,
  createSunflower,
  createRedFlowerBush,
  createGrumpCloud,
  createMusicNotes,
} from './characters.js';

// ---- 1. Harness setup (popup-3d, 9:16 film mode, no paper-music.js) ------------------------------------------------
const H = createHarness({
  ground: C.ground,
  stock: '#f8f3e6',
  bounds: { x0: -48, x1: 56, z0: -48, z1: 38 },
  view: { pitch: 46, dist: 42, target: [0.2, 1.4, 1.5], fov: 26, closer: 1.33 },
  subject: [0, 0],
  autoOpen: false,
  roam: true,
  crossTurn: 40,
  light: BEDTIME_DAY_LIGHT,
  lens: BEDTIME_DAY_LENS,
  moods: BEDTIME_MOODS,
});

// Winding garden path from left entrance -> flower garden -> apple tree clearing
const pathRoute = P2.pathLine([
  [-15, 6.5],
  [-6.5, 2.0],
  [0.2, 0.5],
  [7.0, -1.0],
  [14.5, -3.5],
], { step: 0.45 });

// ---- 2. Printed ground sheet (morning pastel meadow, torn cream path, flower drifts) -------------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts }) => {
  washes([C.washA, C.washA, C.washB, C.washB, '#d2dab4']);

  // Sunny flower-garden bed patch
  const gardenPts = Array.from({ length: 34 }, (_, i) => {
    const a = (i / 34) * Math.PI * 2;
    const wob = 1 + 0.08 * Math.sin(a * 3 + 0.7);
    return [1.2 + Math.cos(a) * 6.4 * wob, -0.5 + Math.sin(a) * 4.5 * wob];
  });
  torn(gardenPts, '#e2e5c1', 'rgba(255,249,232,0.55)');

  // Cozy orchard patch around the apple tree
  const treeYardPts = Array.from({ length: 30 }, (_, i) => {
    const a = (i / 30) * Math.PI * 2;
    const wob = 1 + 0.07 * Math.sin(a * 4 + 0.3);
    return [8.8 + Math.cos(a) * 4.5 * wob, -1.6 + Math.sin(a) * 3.8 * wob];
  });
  torn(treeYardPts, '#e3e2be', 'rgba(255,248,230,0.55)');

  // Winding torn-paper cream garden path
  torn(bandOf(pathRoute.pts, 1.55), C.pathEdge, 'rgba(255,248,232,0.35)');
  torn(bandOf(pathRoute.pts, 1.18), C.path, 'rgba(255,249,236,0.75)');

  for (let i = 0; i < pathRoute.pts.length; i += 2) {
    const [px, pz] = pathRoute.pts[i];
    for (let k = 0; k < 2; k++) {
      const rx = px + (rnd() - 0.5) * 1.7;
      const rz = pz + (rnd() - 0.5) * 1.5;
      const rad = (0.06 + rnd() * 0.07) * ppu;
      g.fillStyle = rnd() < 0.6 ? P2.rgba('#c9b793', 0.48) : P2.rgba('#faf2dc', 0.7);
      g.beginPath();
      g.ellipse(X(rx), Z(rz), rad * 1.3, rad, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  drifts((x, y) => {
    if (rnd() < 0.74) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#8ca26c' : '#a4b57e', 0.65);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 2.4, y - 4 - rnd() * 4);
      g.stroke();
    } else {
      g.fillStyle = rnd() < 0.5 ? '#f7e6a8' : '#ebb6b2';
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2;
        g.beginPath();
        g.arc(x + Math.cos(a) * 2.0, y + Math.sin(a) * 2.0, 1.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, { n: 8500 });
});

// ---- 3. Garden scenery, far hills, sunflowers, red roses/carnations, apple tree ------------------------------------
const rnd = P2.rng(707);
const sceneryHinges = [];
const flowerHinges = [];
const trackScenery = (h) => { sceneryHinges.push(h); return h; };
const trackFlower = (h) => { sceneryHinges.push(h); flowerHinges.push(h); return h; };

// Far pastel hills
for (const hc of [
  { x: -12, z: -17.5, w: 16, h: 6.4, col: '#95ae8d' },
  { x: 2.0, z: -18.5, w: 18, h: 7.0, col: '#8ca787' },
  { x: 16.5, z: -17.5, w: 17, h: 6.6, col: '#96ae8e' },
]) {
  const layers = [0, 1, 2].map((k) => {
    const col = P2.shade(hc.col, -0.08 + k * 0.11);
    const pts = P2.roughen(P2.shape.hill(rnd, { w: hc.w * (1 - k * 0.14), h: hc.h * (1 - k * 0.22), bumps: 3 }), rnd);
    const paint = (P) => {
      P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.1), 0.1);
      P.felt(0.5);
      P.marks('dot', { color: '#f3ebd0', alpha: 0.28, size: 0.03, density: 0.35 });
      P.innerShade(C.ink, { alpha: 0.18, blurPx: 8 });
    };
    return { pts, paint, d: k * 0.7 };
  });
  H.stack(hc.x, hc.z, layers, { yaw: 0, sway: 0.08 }).forEach(trackScenery);
}

// Perimeter meadow trees (leaving center flower garden & upper Outro sky completely open!)
for (const [tx, tz, leafCol, blosCol] of [
  [-9.8, -6.2, C.leafA, '#f7e6b2'],
  [-6.8, -10.5, C.leafB, '#f2b8b5'],
  [-1.0, -11.8, C.leafA, '#f7e6b2'],
  [5.2, -11.5, C.leafB, '#f2b8b5'],
  [14.2, -9.8, C.leafC, '#f7e6b2'],
  [16.8, -2.5, C.leafA, '#f2b8b5'],
  [-10.4, 2.5, C.leafB, '#f7e6b2'],
  [14.8, 4.8, C.leafB, '#f2b8b5'],
]) {
  const [pts, paint] = buildMeadowTree(rnd, { leafColor: leafCol, trunkColor: C.trunk, blossomColor: blosCol, inkColor: C.ink });
  trackScenery(H.popup(pts, paint, { x: tx, z: tz, cross: true, sway: 0.65, scale: 0.92 + rnd() * 0.18 }));
}

// Large Apple Tree laden with crimson apples
const appleTree = createAppleTree(H, { x: 9.4, z: -1.9 });
trackScenery(appleTree);

// Back row: Golden Sunflowers ("Hoa hướng dương thì vàng rực rỡ")
for (const [sx, sz, sc] of [
  [-4.2, -3.6, 0.96], [-2.2, -4.4, 1.05], [-0.2, -4.8, 1.08],
  [1.8, -4.3, 1.02], [3.6, -4.6, 1.05], [5.4, -4.1, 0.98],
]) {
  trackFlower(createSunflower(H, rnd, { x: sx, z: sz, scale: sc }));
}

// Front/mid row: Vibrant Red Roses & Carnations ("hoa hồng và hoa cẩm chướng thì đỏ tươi")
for (const [fx, fz, kind, sc] of [
  [-2.6, -1.7, 'rose', 0.95],
  [-0.7, -2.1, 'carnation', 1.0],
  [1.3, -1.6, 'rose', 1.02],
  [3.2, -2.2, 'carnation', 1.0],
  [4.8, -1.8, 'rose', 0.94],
  [-1.6, 2.9, 'carnation', 1.04],
  [0.9, 3.1, 'rose', 1.05],
  [3.3, 2.7, 'carnation', 0.98],
  [5.4, 2.5, 'rose', 0.92],
]) {
  trackFlower(createRedFlowerBush(H, rnd, { x: fx, z: fz, kind, scale: sc }));
}

// Soft bushes, grass tufts & small flowers around the perimeter and foreground
for (const [cx, cz] of [
  [-6.8, -3.6], [-5.2, 4.4], [11.6, -5.8], [12.4, 1.8], [-7.5, -0.8], [7.6, 3.8],
]) {
  const layout = clusterLayout(cx, cz, { n: 3, size: 1.4, seed: Math.floor(rnd() * 9999), spread: 0.6 });
  layout.forEach((slot, idx) => {
    if (pathRoute.dist(slot.x, slot.z) < 1.8) return;
    if (idx === 0) {
      const b = buildPastelBush(rnd, { leafColor: C.leafB, flowerColor: '#f7e6b2', inkColor: C.ink, w: 3.0 });
      const node = layeredCard([
        { pts: b.outer, paint: b.paintOuter, z: 0 },
        { pts: b.inner, paint: b.paintInner, z: 0.3 },
      ], H.cardOpts(slot.x, slot.z, slot.scale));
      trackScenery(H.popup(null, null, { node, height: b.h, x: slot.x, z: slot.z, yaw: slot.yaw, scale: slot.scale, sway: 0.5 }));
    } else {
      const [pts, paint] = buildGrassTuft(rnd, { inkColor: C.ink });
      trackScenery(H.popup(pts, paint, { x: slot.x, z: slot.z, yaw: slot.yaw, scale: slot.scale, sway: 0.9 }));
    }
  });
}

// Blurred foreground flowers & grass tufts along bottom edge for miniature tilt-shift scale
for (let x = -11; x <= 18; x += 3.0) {
  const fz = 8.8 + (rnd() - 0.5) * 2.0;
  const fx = x + (rnd() - 0.5) * 1.0;
  if (pathRoute.dist(fx, fz) < 1.5) continue;
  const [pts, paint] = rnd() < 0.45
    ? buildFlowerClump(rnd, { petalColor: '#f2b8b5', inkColor: C.ink, w: 3.0, h: 1.4 })
    : buildGrassTuft(rnd, { inkColor: C.ink, w: 2.8, h: 1.35 });
  trackScenery(H.popup(pts, paint, { x: fx, z: fz, scale: 1.05 + rnd() * 0.25, sway: 0.95 }));
}

// ---- 4. Characters, Speech Tags, Grump Cloud, Music Notes, Pollen & Story Cards ------------------------------------
const boy = createLongNoseBoy(H, { x: -4.5, z: 0.8, yaw: 0.42 });
const bee = createBee(H, { x: 1.5, z: 1.2 });
const nightingale = createNightingale(H, { x: -3.5, z: -0.8 });
const grumpCloud = createGrumpCloud(H);
const musicNotes = createMusicNotes(H);

// Delicate golden pollen motes rising from the flowers during Bee's nose explanation
const pollenGroup = new THREE.Group();
const pollenSeeds = [
  [-0.8, -1.6], [1.2, -1.5], [3.0, -2.0], [0.8, 2.7], [3.2, 2.4], [2.2, -3.5],
].map(([px, pz], idx) => {
  const dot = makeCard(P2.shape.ngon(8, 0.10), {
    paper: H.paper,
    paint: (P) => { P.fill('#ffe688'); },
    thickness: 0.03,
    edgeWidth: 0.02,
    seed: 640 + idx,
    folds: [],
    back: 'mirror',
  });
  pollenGroup.add(dot);
  return { dot, bx: px, bz: pz, ph: idx * 1.1 };
});
pollenGroup.visible = false;
H.scene.add(pollenGroup);

// Sound-effect paper tags (high above characters, zero face overlap)
const makeTag = (text, bgColor, borderColor, seed) => {
  const tag = createSoundTag({ paper: H.paper, text, bgColor, borderColor, textColor: C.ink, seed });
  H.scene.add(tag.group);
  return tag;
};
const tagChirp = makeTag('Véo von!', '#fff7e6', '#c97b4c', 811);
const tagHmph = makeTag('Hừm!', '#eef1f6', '#7b8494', 821);
const tagBuzz = makeTag('Vo ve!', '#fff9dd', '#d49a2a', 831);

const placeTag = (tag, wx, wy, wz, camPos) => {
  tag.group.position.set(wx, wy, wz);
  tag.group.lookAt(camPos.x, camPos.y, camPos.z);
};

// Intro Title Card (1 single line for "Cậu Bé Mũi Dài") & Outro Question Card
const titleCard = createStoryCard({
  paper: H.paper,
  width: 8.4,
  height: 2.65,
  backColor: '#dfaa7e',
  faceColor: '#fdf5e3',
  borderColor: '#d4755e',
  headerColor: '#b5563f',
  textColor: C.ink,
  accentColor: '#eab354',
  header: 'Chuyện Kể Cho Bé Mì',
  title: 'Cậu Bé Mũi Dài',
  headerSize: 0.34,
  titleSize: 0.62,
  seed: 915,
});
H.scene.add(titleCard.group);

const questionCard = createStoryCard({
  paper: H.paper,
  width: 7.4,
  height: 3.45,
  backColor: '#9b96c9',
  faceColor: '#fbf5ea',
  borderColor: '#7670ad',
  headerColor: '#3f3678',
  textColor: '#282142',
  accentColor: '#f2c96b',
  header: 'Câu hỏi cho Mì nè:',
  title: 'Vì sao cậu bé có tên là Mũi Dài?',
  headerSize: 0.37,
  titleSize: 0.56,
  seed: 925,
});
H.scene.add(questionCard.group);

// Small floating bedtime paper stars around the Outro card
const nightStarsGroup = new THREE.Group();
const starPts = P2.shape.radial(P2.rng(945), { cx: 0, cy: 0.35, rx: 0.36, ry: 0.36, lobes: 5, depth: 0.45, spiky: true, n: 50 });
const floatingStars = [
  [-4.35, 1.35, 0.35, 1.15], [4.35, 1.25, 0.35, 1.2], [-4.45, -1.25, 0.35, 1.0], [4.45, -1.25, 0.35, 1.05],
].map(([sx, sy, sz, sc], idx) => {
  const card = makeCard(starPts, {
    paper: H.paper,
    paint: (P) => { P.fill('#ffe694'); P.innerShade('#8f6d24', { alpha: 0.16, blurPx: 3 }); },
    seed: 955 + idx,
    edgeWidth: 0.04,
    folds: [],
    glowColor: '#ffe082',
  });
  card.scale.setScalar(sc);
  card.position.set(sx, sy, sz);
  nightStarsGroup.add(card);
  return { card, baseY: sy, phase: idx * 1.4 };
});
nightStarsGroup.visible = false;
questionCard.group.add(nightStarsGroup);

// ---- 5. Living World (morning petals, garden butterflies, bedtime fireflies) ----------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 37, wind: [0.92, 0.38] });
life.fallers({
  count: 68,
  cut: 'petal',
  colors: ['#f7e6b2', '#f2b8b5', '#fff4dc'],
  size: [0.13, 0.20],
  fall: [0.42, 0.78],
  sway: 0.55,
  land: 4.0,
});
life.flyers({
  count: 9,
  anchors: [[-1.5, 0.9, -2.5], [2.5, 1.0, -2.0], [5.5, 0.9, -2.5]],
  colors: ['#f7da8a', '#f2b8b5', '#e8dff5'],
  size: 0.22,
  night: 0.0,
});
life.flyers({
  count: 14,
  anchors: [[2.5, 1.1, -3.5], [5.8, 1.2, -3.5], [8.5, 1.3, -4.0]],
  colors: ['#ffe69a'],
  size: 0.08,
  glow: true,
  day: 0.0,
  night: 1.0,
});

// ---- 6. Camera Director (smooth 175.5s bedtime pacing, zero sudden cuts) ---------------------------------------------
const director = createCameraDirector([
  // 0.0 - 20.72s: Morning garden establishing shot + Intro plaque
  { t: 0.0,   target: [0.6, 1.4, 1.2],  dist: 42.5, pitchDeg: 49, azimDeg: -6 },
  { t: 10.0,  target: [0.6, 1.4, 1.2],  dist: 40.5, pitchDeg: 46, azimDeg: 0 },
  { t: 20.2,  target: [-2.8, 1.4, 1.6], dist: 38.5, pitchDeg: 45, azimDeg: -10 },

  // 20.72 - 32.72s: Meet Bé Mũi Dài — gentle arc rotation showing his 3D long paper nose
  { t: 24.5,  target: [-4.2, 1.4, 1.8], dist: 34.0, pitchDeg: 43, azimDeg: -18 },
  { t: 29.0,  target: [-4.2, 1.4, 1.8], dist: 34.0, pitchDeg: 43, azimDeg: 18 },
  { t: 32.7,  target: [-2.8, 1.4, 1.4], dist: 36.5, pitchDeg: 44, azimDeg: 10 },

  // 32.72 - 65.10s: Glide smoothly across flower garden (sunflowers, roses, carnations, nightingale) -> Apple tree
  { t: 42.0,  target: [1.0, 1.4, 0.8],  dist: 37.0, pitchDeg: 44, azimDeg: 2 },
  { t: 52.0,  target: [4.8, 1.4, 0.2],  dist: 36.5, pitchDeg: 44, azimDeg: -4 },
  { t: 60.0,  target: [7.4, 1.5, -0.3], dist: 34.0, pitchDeg: 43, azimDeg: -6 },
  { t: 65.0,  target: [7.6, 1.5, -0.3], dist: 31.5, pitchDeg: 42, azimDeg: -6 },

  // 65.10 - 74.10s: Push in gently on Boy trying to climb apple tree & bumping nose (close enough for phone clarity)
  { t: 70.0,  target: [7.7, 1.5, -0.2], dist: 30.5, pitchDeg: 42, azimDeg: -4 },
  { t: 74.1,  target: [7.2, 1.5, 0.0],  dist: 31.0, pitchDeg: 42, azimDeg: 0 },

  // 74.10 - 87.10s: Grumpy beat with grey cloud + "Hừm!"
  { t: 80.5,  target: [7.0, 1.5, 0.1],  dist: 32.0, pitchDeg: 42, azimDeg: 3 },
  { t: 87.1,  target: [6.2, 1.5, 0.2],  dist: 32.5, pitchDeg: 42, azimDeg: 3 },

  // 87.10 - 115.10s: Golden Bee flies in & explains about nose + pollen
  { t: 97.5,  target: [5.8, 1.5, 0.2],  dist: 31.5, pitchDeg: 42, azimDeg: -3 },
  { t: 114.8, target: [6.0, 1.5, 0.2],  dist: 31.8, pitchDeg: 42, azimDeg: 3 },

  // 115.10 - 126.10s: Nightingale perches on apple branch & explains about ears + music notes
  { t: 120.5, target: [6.3, 1.5, 0.1],  dist: 31.5, pitchDeg: 42, azimDeg: 6 },
  { t: 126.1, target: [5.4, 1.4, 0.3],  dist: 36.0, pitchDeg: 43, azimDeg: 3 },

  // 126.10 - 137.10s: Pull-back embracing entire flower garden swaying vibrantly
  { t: 132.0, target: [3.2, 1.4, 0.6],  dist: 43.0, pitchDeg: 45, azimDeg: 0 },
  { t: 137.1, target: [4.4, 1.4, 0.4],  dist: 38.0, pitchDeg: 44, azimDeg: 0 },

  // 137.10 - 162.02s: Startled -> happy smile with Bee & Nightingale in golden sunset
  { t: 145.0, target: [5.6, 1.5, 0.4],  dist: 33.5, pitchDeg: 42, azimDeg: -2 },
  { t: 155.0, target: [5.5, 1.5, 0.5],  dist: 34.5, pitchDeg: 43, azimDeg: 2 },
  { t: 162.0, target: [4.8, 1.5, 0.6],  dist: 43.5, pitchDeg: 43, azimDeg: 4 },

  // 162.02 - 175.5s: Hold gently in bedtime pastel night for Outro question & goodnight
  { t: 170.0, target: [4.7, 1.5, 0.6],  dist: 45.5, pitchDeg: 43, azimDeg: 1 },
  { t: 175.6, target: [4.7, 1.5, 0.6],  dist: 45.8, pitchDeg: 43, azimDeg: -1 },
], { duration: 175.6, fps: 30, drift: 0.08 });

// Current dynamic actor positions for placing speech tags cleanly above them
let birdX = -3.5, birdY = 3.1, birdZ = -0.8;
let beeX = 1.5, beeY = 2.0, beeZ = 1.2;
let boyX = -4.5, boyZ = 0.8;

H.setCameraController((t, dt, ctx) => {
  const c = director.evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);

  // Subject focal plane; widen focusBand cleanly in Intro & Outro so plaques stay razor-sharp
  const focusZ = t < 55 ? -0.4 : t < 162 ? -0.9 : -1.4;
  ctx.setFocus(c.tgt[0], 1.45, focusZ);
  const introSharp = 1 - smootherstep(19.5, 21.0, t);
  const outroSharp = smootherstep(161.5, 163.0, t);
  ctx.post.o.focusBand = 0.34 + 0.16 * introSharp + 0.22 * outroSharp;
  ctx.post.o.ramp = 0.32 + 0.08 * outroSharp;

  // Intro card centered in upper sky; Outro card shifted slightly left (-1.25) so it never touches the apple tree canopy at +9.4!
  placeFocalOverlayCard(titleCard.group, ctx.camera.position, ctx.target, { screenUp: 5.2, side: 0, towardCam: 4.5 });
  placeFocalOverlayCard(questionCard.group, ctx.camera.position, ctx.target, { screenUp: 6.45, side: -1.15, towardCam: 3.2 });

  // Place speech tags & grump cloud cleanly above speakers (adjusted for 1.25x boy / 1.18x friends)
  placeTag(tagChirp, birdX, birdY + 1.65, birdZ, ctx.camera.position);
  placeTag(tagHmph, boyX, 4.95, boyZ, ctx.camera.position);
  placeTag(tagBuzz, beeX, beeY + 1.55, beeZ, ctx.camera.position);

  grumpCloud.group.position.set(boyX, 3.85, boyZ);
  grumpCloud.group.lookAt(ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z);
});

// ---- 7. SRT-Synchronized Story Cues & Continuous Choreography ------------------------------------------------------
function resetActors() {
  titleCard.reset();
  questionCard.reset();
  tagChirp.reset();
  tagHmph.reset();
  tagBuzz.reset();
  nightStarsGroup.visible = false;
  pollenGroup.visible = false;

  boyX = -4.5; boyZ = 0.8;
  boy.group.position.set(boyX, 0.02, boyZ);
  boy.group.rotation.y = 0.42;
  boy.pivot.rotation.z = 0;
  boy.group.visible = false;
  boy.setPose('normal');

  bee.group.visible = false;
  nightingale.group.visible = false;
  grumpCloud.group.visible = false;
  musicNotes.forEach((n) => { n.visible = false; });
}
resetActors();
H.onRestart(() => {
  resetActors();
  life.reset(H.target);
});

H.cue(0.15, () => sceneryHinges.forEach((h, i) => H.fold(h, true, (i % 18) * 0.045)));
H.cue(0.85, () => titleCard.setOpen(true));
H.cue(19.90, () => titleCard.setOpen(false));

H.cue(20.72, () => { boy.group.visible = true; H.fold(boy, true); });

// Nightingale songbird flyby over the flowers (36s - 47s)
H.cue(38.50, () => tagChirp.setOpen(true));
H.cue(43.20, () => tagChirp.setOpen(false));

// Frustrated "Hừm!" tag (75.5s - 84.5s)
H.cue(75.50, () => tagHmph.setOpen(true));
H.cue(84.50, () => tagHmph.setOpen(false));

// Golden Bee "Vo ve!" tag (96.0s - 102.0s)
H.cue(96.00, () => tagBuzz.setOpen(true));
H.cue(102.00, () => tagBuzz.setOpen(false));

// Outro bedtime question card (162.2s)
H.cue(162.20, () => {
  questionCard.setOpen(true);
  nightStarsGroup.visible = true;
});

H.onStep((t, dt) => {
  titleCard.update(dt);
  questionCard.update(dt);
  tagChirp.update(dt);
  tagHmph.update(dt);
  tagBuzz.update(dt);

  applyBedtimeLighting(H, t, {
    goldenStart: 144.0, goldenEnd: 156.0,
    duskStart: 157.5,   duskEnd: 162.2,
    nightStart: 162.2,  nightEnd: 167.2,
    dimStart: 170.5,    dimEnd: 175.0,
  });
  life.setNight(smootherstep(158.0, 166.5, t));
  life.update(dt, H.target);

  // Extra lively garden sway when the flowers speak (126.1s - 137.1s)
  if (t >= 126.1 && t <= 137.5) {
    const boost = Math.sin(smootherstep(126.1, 137.5, t) * Math.PI);
    flowerHinges.forEach((h, idx) => {
      h.sway += boost * 0.055 * Math.sin(t * 3.6 + idx * 0.7);
    });
  }

  // ---- Boy choreography across all story beats ----
  if (t >= 20.72) {
    let targetX = -4.5, targetZ = 0.8, targetYaw = 0.42;
    let hopY = 0, leanZ = 0;

    if (t < 34.0) {
      // Intro pose on the left path (frontal 3D nose visible)
      boy.setPose('normal');
      targetX = -4.5; targetZ = 0.8;
      targetYaw = 0.36 + Math.sin(Math.max(0, t - 21) * 0.6) * 0.14;
    } else if (t < 64.5) {
      // Side-profile card broad-side to camera as Boy strolls right across the garden toward apple tree
      boy.setPose('profile');
      const u = smootherstep(34.0, 64.5, t);
      targetX = -4.5 + (7.30 - (-4.5)) * u;
      targetZ = 0.8 + (-1.40 - 0.8) * u;
      targetYaw = 0.14; // broad-side profile toward camera so never edge-on!
      const moving = Math.sin(u * Math.PI);
      const hp = (t - 34.0) * 5.4;
      hopY = moving * Math.abs(Math.sin(hp)) * 0.18;
      leanZ = moving * Math.sin(hp) * 0.05;
    } else if (t < 74.1) {
      // Side-profile trying to climb apple tree: long nose bumps right against trunk & recoils!
      boy.setPose('profile');
      targetYaw = 0.14;
      const u1 = smootherstep(65.2, 68.0, t) * (1 - smootherstep(68.0, 69.8, t));
      const u2 = smootherstep(69.8, 72.0, t) * (1 - smootherstep(72.0, 74.0, t));
      const bump = Math.max(u1, u2);
      const recoil = (t >= 68.0 && t <= 69.6) || (t >= 72.0 && t <= 73.8) ? 1 : 0;
      targetX = 7.30 + bump * 0.45 - recoil * 0.25;
      targetZ = -1.40;
      hopY = bump * 0.18;
      leanZ = recoil ? 0.16 : -bump * 0.12;
    } else if (t < 87.1) {
      // Frustrated beat: switch to front-facing grumpy pose + grey cloud
      targetX = 6.95; targetZ = -1.15;
      targetYaw = 0.18;
      boy.setPose('grumpy');
      grumpCloud.group.visible = t >= 74.6 && t <= 86.8;
      if (grumpCloud.group.visible) {
        const gPop = smootherstep(74.6, 75.3, t) * (1 - smootherstep(86.0, 86.8, t));
        grumpCloud.pivot.rotation.x = (-Math.PI * 0.5) * (1 - gPop);
      }
    } else if (t < 137.1) {
      // Listening to Bee, Nightingale & Flowers (frontal 3/4 view so expressions & 3D nose read cleanly)
      grumpCloud.group.visible = false;
      const stepBack = smootherstep(87.1, 90.0, t);
      targetX = 6.95 + (6.20 - 6.95) * stepBack;
      targetZ = -1.15 + (-0.85 - (-1.15)) * stepBack;
      targetYaw = t < 115.0 ? -0.24 : (t < 126.0 ? 0.28 : -0.10);
      boy.setPose('normal');
    } else if (t < 143.0) {
      // Startled realization ("hốt hoảng")
      targetX = 6.20; targetZ = -0.85; targetYaw = 0.08;
      boy.setPose('surprised');
      const j = Math.sin(smootherstep(137.2, 139.0, t) * Math.PI);
      hopY = j * 0.24;
    } else {
      // Happy realization & cozy bedtime grouping with Bee & Nightingale
      const u = smootherstep(143.0, 150.0, t);
      targetX = 6.20 + (5.75 - 6.20) * u;
      targetZ = -0.85 + (-0.65 - (-0.85)) * u;
      targetYaw = 0.08 + (-0.10 - 0.08) * u;
      boy.setPose('happy');
      if (t < 158.0) hopY = Math.abs(Math.sin(t * 2.8)) * 0.05;
    }

    boyX = targetX; boyZ = targetZ;
    boy.group.position.set(boyX, 0.02 + hopY, boyZ);
    boy.group.rotation.y = targetYaw;
    boy.pivot.rotation.z = leanZ;
  }

  // ---- Bee flight & pollen motes ----
  if (t >= 87.1) {
    bee.group.visible = true;
    bee.updateWings(t);
    const flyIn = smootherstep(87.1, 93.5, t);
    const toGroup = smootherstep(143.0, 150.0, t);
    const baseBx = 1.5 + (4.35 - 1.5) * flyIn + (3.80 - 4.35) * toGroup;
    const baseBz = 1.2 + (-0.25 - 1.2) * flyIn + (-0.10 - (-0.25)) * toGroup;
    const arcY = Math.sin(flyIn * Math.PI) * 0.65;
    beeX = baseBx + Math.sin(t * 1.4) * 0.14;
    beeY = 2.60 + arcY + Math.sin(t * 2.5) * 0.10;
    beeZ = baseBz;
    bee.group.position.set(beeX, beeY, beeZ);
    bee.group.rotation.y = 0.20;

    pollenGroup.visible = t >= 91.0 && t <= 115.5;
    if (pollenGroup.visible) {
      pollenSeeds.forEach((p) => {
        const cycle = ((t - 91.0) * 0.35 + p.ph) % 1;
        p.dot.position.set(p.bx + Math.sin(t * 1.8 + p.ph) * 0.22, 1.3 + cycle * 1.8, p.bz);
        const sc = Math.sin(cycle * Math.PI);
        p.dot.scale.setScalar(0.35 + sc * 0.65);
      });
    }
  }

  // ---- Nightingale flight & tree perch + music notes ----
  const showFlyby = t >= 34.5 && t <= 47.0;
  const showPerch = t >= 87.5;
  nightingale.group.visible = showFlyby || showPerch;
  if (nightingale.group.visible) {
    if (showFlyby) {
      const u = smootherstep(34.5, 47.0, t);
      birdX = -3.8 + (5.2 - (-3.8)) * u;
      birdY = 3.05 + Math.sin(u * Math.PI * 2) * 0.35;
      birdZ = -0.8 + Math.sin(u * Math.PI) * 0.5;
      nightingale.setFacingRight(true);
      nightingale.group.rotation.y = 0.15;
      nightingale.updateWing(t, 0.36, 18.0);
    } else {
      const glideIn = smootherstep(87.5, 92.5, t);
      const settleOutro = smootherstep(143.0, 150.0, t);
      // Stay cleanly in front of the apple tree's front-left bough (z = +0.55) with clear space right of Boy
      birdX = 10.6 + (8.05 - 10.6) * glideIn + (7.55 - 8.05) * settleOutro;
      birdY = 4.4 + (3.05 - 4.4) * glideIn + (2.75 - 3.05) * settleOutro + Math.sin(t * 2.0) * 0.05;
      birdZ = -1.5 + (0.55 - (-1.5)) * glideIn + (0.45 - 0.55) * settleOutro;
      nightingale.setFacingRight(false);
      nightingale.group.rotation.y = -0.18; // face left toward Boy
      const isTalking = t >= 115.1 && t <= 126.1;
      nightingale.updateWing(t, isTalking ? 0.30 : 0.10, isTalking ? 15.0 : 6.0);
    }
    nightingale.group.position.set(birdX, birdY, birdZ);
  }

  // Music notes rising cleanly in front of the canopy during 116s - 126s
  const showNotes = t >= 115.8 && t <= 126.0;
  musicNotes.forEach((note, idx) => {
    note.visible = showNotes;
    if (showNotes) {
      const cyc = ((t - 115.8) * 0.42 + idx * 0.33) % 1;
      note.position.set(birdX - 0.55 + idx * 0.55 + Math.sin(t * 2.2 + idx) * 0.15, birdY + 1.05 + cyc * 1.45, birdZ + 0.35);
      note.rotation.z = Math.sin(t * 2.5 + idx) * 0.18;
      note.scale.setScalar(0.65 + Math.sin(cyc * Math.PI) * 0.45);
    }
  });

  // Gentle floating stars around Outro card
  if (nightStarsGroup.visible) {
    for (const st of floatingStars) {
      st.card.position.y = st.baseY + Math.sin(t * 1.4 + st.phase) * 0.15;
      st.card.rotation.z = Math.sin(t * 0.9 + st.phase) * 0.12;
    }
  }
});

H.spots.garden = [1.5, -1.0];
H.spots.tree = [8.5, -1.5];

H.start();
