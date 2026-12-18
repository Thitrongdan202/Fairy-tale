// Episode 1: "Quả trứng của ai?" — 9:16 Bedtime Pop-Up Storybook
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
  createStoryCottage,
} from 'papercraft/storybook-helpers.js';
import {
  EP1_PALETTE as C,
  createEggAssembly,
  createRooster,
  createPig,
  createPuppy,
  createDuckling,
  createMamaDuck,
} from './characters.js';

// ---- 1. Harness setup (popup-3d, 9:16 film mode, no paper-music.js) ------------------------------------------------
const H = createHarness({
  ground: C.ground,
  stock: '#f8f2e4',
  bounds: { x0: -48, x1: 58, z0: -48, z1: 38 },
  view: { pitch: 45, dist: 42, target: [0, 1.4, 1.5], fov: 26, closer: 1.33 },
  subject: [0, 0],
  autoOpen: false,
  roam: true,
  crossTurn: 40,
  light: BEDTIME_DAY_LIGHT,
  lens: BEDTIME_DAY_LENS,
  moods: BEDTIME_MOODS,
});

// Curved garden path from left meadow -> egg clearing -> cozy cottage porch
const pathRoute = P2.pathLine([
  [-16, 10],
  [-7, 4.5],
  [0, 1.8],
  [6.5, -1.2],
  [12.6, -3.9],
  [14.8, -5.2],
], { step: 0.45 });

// ---- 2. Printed ground sheet (soft pastel meadow washes, torn pebble path, flower drifts) ---------------------------
H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts }) => {
  washes([C.washA, C.washA, C.washB, C.washB, '#d0d7af']);

  // Warm meadow clearing halo around the mystery egg
  const clearingPts = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const wob = 1 + 0.08 * Math.sin(a * 3 + 0.5) + 0.05 * Math.cos(a * 5);
    return [Math.cos(a) * 4.5 * wob, Math.sin(a) * 3.5 * wob];
  });
  torn(clearingPts, '#e2e1be', 'rgba(255,248,230,0.55)');

  // Cozy courtyard clearing in front of Mama Duck's cottage
  const yardPts = Array.from({ length: 32 }, (_, i) => {
    const a = (i / 32) * Math.PI * 2;
    const wob = 1 + 0.07 * Math.sin(a * 4 + 1.1);
    return [13.2 + Math.cos(a) * 5.0 * wob, -4.4 + Math.sin(a) * 3.8 * wob];
  });
  torn(yardPts, '#e4e0be', 'rgba(255,248,230,0.55)');

  // Winding torn-paper cream garden path
  torn(bandOf(pathRoute.pts, 1.55), C.pathEdge, 'rgba(255,248,232,0.35)');
  torn(bandOf(pathRoute.pts, 1.2), C.path, 'rgba(255,249,236,0.75)');

  // Gentle scattered pebble dots along the path
  for (let i = 0; i < pathRoute.pts.length; i += 2) {
    const [px, pz] = pathRoute.pts[i];
    for (let k = 0; k < 2; k++) {
      const rx = px + (rnd() - 0.5) * 1.8;
      const rz = pz + (rnd() - 0.5) * 1.6;
      const rad = (0.06 + rnd() * 0.08) * ppu;
      g.fillStyle = rnd() < 0.6 ? P2.rgba('#c9b591', 0.5) : P2.rgba('#faf2dc', 0.72);
      g.beginPath();
      g.ellipse(X(rx), Z(rz), rad * 1.3, rad, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }

  // Drifts of soft meadow grass ticks & tiny pastel flowers
  drifts((x, y) => {
    if (rnd() < 0.76) {
      g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#8ca06b' : '#a3b37d', 0.65);
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 2.5, y - 4 - rnd() * 4);
      g.stroke();
    } else {
      g.fillStyle = rnd() < 0.5 ? '#f5e8c8' : '#ebb8b6';
      for (let q = 0; q < 5; q++) {
        const a = (q / 5) * Math.PI * 2;
        g.beginPath();
        g.arc(x + Math.cos(a) * 2.0, y + Math.sin(a) * 2.0, 1.5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }, { n: 8500 });
});

// ---- 3. Meadow scenery, cottage, hills & foreground tufts -----------------------------------------------------------
const rnd = P2.rng(404);
const sceneryHinges = [];
const trackScenery = (h) => { sceneryHinges.push(h); return h; };

// Far layered pastel hill sails (background depth without ever exposing a bare horizon)
const hillConfigs = [
  { x: -11, z: -16.5, w: 15, h: 6.4, col: '#95ad8c' },
  { x: 2.5, z: -18.0, w: 18, h: 7.2, col: '#8ca687' },
  { x: 17, z: -17.0, w: 17, h: 6.8, col: '#95ad8c' },
  { x: 28, z: -15.5, w: 14, h: 6.0, col: '#9db392' },
];
for (const hc of hillConfigs) {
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

// Cozy cottage & garden fence on the right side of the meadow
const cottage = createStoryCottage(H, { x: 15.0, z: -6.4, yaw: -0.34, colors: C });
trackScenery(cottage.handle);

const fencePts = P2.shape.fromDrawing((g) => {
  P2.draw2.rect(g, -2.1, 0.45, 4.2, 0.22, 0.05);
  P2.draw2.rect(g, -2.1, 1.05, 4.2, 0.22, 0.05);
  for (let i = -2; i <= 2; i++) {
    P2.draw2.rect(g, i * 0.9 - 0.18, 0, 0.36, 1.45, 0.08);
  }
}, { w: 4.5, h: 1.7, res: 65, name: 'fence' });
const fencePaint = (P) => {
  P.gradient('#efe2c8', '#d4c09e', 0.15);
  P.felt(0.5);
  P.marks('hatch', { color: '#9c7d58', alpha: 0.25, size: 0.08, angle: 0 });
  P.innerShade(C.ink, { alpha: 0.2, blurPx: 5 });
};
trackScenery(H.popup(fencePts, fencePaint, { x: 9.8, z: -6.5, yaw: 0.18, sway: 0.15 }));
trackScenery(H.popup(fencePts, fencePaint, { x: 19.6, z: -4.2, yaw: -0.55, sway: 0.15 }));

// Slotted cross trees framing the meadow clearing and cottage
const treePositions = [
  [-8.6, -7.2, C.leafA, C.blossomPink],
  [-5.2, -10.4, C.leafB, C.blossomCream],
  [0.8, -11.2, C.leafC, C.blossomCream],
  [6.4, -9.6, C.leafA, C.blossomPink],
  [20.2, -9.4, C.leafB, C.blossomPink],
  [22.4, -2.0, C.leafA, C.blossomCream],
  [-9.5, 0.2, C.leafB, C.blossomCream],
  [4.8, 7.6, C.leafC, C.blossomPink],
  [-7.5, 7.6, C.leafA, C.blossomPink],
  [21.4, 4.4, C.leafB, C.blossomCream],
];
for (const [tx, tz, leafColor, blossomColor] of treePositions) {
  const [pts, paint] = buildMeadowTree(rnd, { leafColor, trunkColor: C.trunk, blossomColor, inkColor: C.ink });
  trackScenery(H.popup(pts, paint, { x: tx, z: tz, cross: true, sway: 0.72, scale: 0.92 + rnd() * 0.22 }));
}

// Clustered pastel bushes, flowers, and grass tufts keeping clearing (0,0) and path clear
const clusterSpots = [
  [-5.4, -4.6], [-3.8, -6.2], [4.5, -5.8], [7.2, -4.2],
  [11.4, -7.2], [18.0, -7.8], [18.8, -1.2], [-6.2, 2.8],
  [4.8, 3.6], [8.5, 1.5], [14.6, 1.4], [-1.8, -7.8],
];
for (const [cx, cz] of clusterSpots) {
  const layout = clusterLayout(cx, cz, { n: 4, size: 1.5, seed: Math.floor(rnd() * 9999), spread: 0.65 });
  layout.forEach((slot, idx) => {
    if (pathRoute.dist(slot.x, slot.z) < 1.9) return;
    if (Math.hypot(slot.x, slot.z) < 3.8) return;
    if (idx === 0) {
      const b = buildPastelBush(rnd, {
        leafColor: rnd() < 0.5 ? C.leafA : C.leafB,
        flowerColor: rnd() < 0.5 ? C.blossomPink : C.blossomCream,
        inkColor: C.ink,
        w: 3.2 + rnd() * 0.9,
      });
      const node = layeredCard([
        { pts: b.outer, paint: b.paintOuter, z: 0 },
        { pts: b.inner, paint: b.paintInner, z: 0.32 },
      ], H.cardOpts(slot.x, slot.z, slot.scale));
      trackScenery(H.popup(null, null, { node, height: b.h, x: slot.x, z: slot.z, yaw: slot.yaw, scale: slot.scale, sway: 0.5 }));
    } else if (idx % 2 === 1) {
      const [pts, paint] = buildFlowerClump(rnd, { petalColor: idx === 1 ? C.blossomPink : C.blossomCream, inkColor: C.ink });
      trackScenery(H.popup(pts, paint, { x: slot.x, z: slot.z, yaw: slot.yaw, scale: slot.scale * 0.9, sway: 0.85 }));
    } else {
      const [pts, paint] = buildGrassTuft(rnd, { inkColor: C.ink });
      trackScenery(H.popup(pts, paint, { x: slot.x, z: slot.z, yaw: slot.yaw, scale: slot.scale * 0.95, sway: 0.95 }));
    }
  });
}

// Foreground blurred grass & flowers along the lower meadow border (sells miniature tilt-shift scale without cluttering subtitles)
for (let x = -11; x <= 21; x += 3.1) {
  const fz = 9.2 + (rnd() - 0.5) * 2.2;
  const fx = x + (rnd() - 0.5) * 1.1;
  if (pathRoute.dist(fx, fz) < 1.5) continue;
  const useFlower = rnd() < 0.45;
  const [pts, paint] = useFlower
    ? buildFlowerClump(rnd, { petalColor: rnd() < 0.5 ? C.blossomPink : C.blossomCream, inkColor: C.ink, w: 3.1, h: 1.45 })
    : buildGrassTuft(rnd, { inkColor: C.ink, w: 2.8, h: 1.4 });
  trackScenery(H.popup(pts, paint, { x: fx, z: fz, scale: 1.05 + rnd() * 0.25, sway: 0.95 }));
}

// ---- 4. Episode 1 Characters, Egg Assembly & Die-Cut Paper UI --------------------------------------------------------
const egg = createEggAssembly(H, { x: 0, z: 0 });
const rooster = createRooster(H, { x: -2.55, z: -0.35, yaw: 0.28 });
const pig = createPig(H, { x: 2.85, z: -1.25, yaw: -0.3 });
const puppy = createPuppy(H, { x: 1.75, z: 2.20, yaw: -0.42 });
const duckling = createDuckling(H, { x: 0, z: 0.28, yaw: 0 });
const mamaDuck = createMamaDuck(H, { x: 13.0, z: -3.7, yaw: -0.45 });

// Sound-effect paper tags mounted cleanly in 3D space above/beside each speaker (no sticks, hidden until cue)
const makeTag = (text, bgColor, borderColor, seed) => {
  const tag = createSoundTag({ paper: H.paper, text, bgColor, borderColor, textColor: C.ink, seed });
  H.scene.add(tag.group);
  return tag;
};
const tagRooster = makeTag('Ò ó o!', '#fff6e4', '#d44d3a', 810);
const tagPig = makeTag('Ục ịch!', '#fff1f3', '#d97a86', 820);
const tagPuppy = makeTag('Gâu gâu!', '#fbf3e2', '#b06b42', 830);
const tagCrack = makeTag('Tách!', '#fff8dc', '#d9913b', 840);
const tagDuckling = makeTag('Vít vít!', '#fff9df', '#e09534', 850);

const placeTagWorld = (tag, wx, wy, wz, camPos) => {
  tag.group.position.set(wx, wy, wz);
  tag.group.lookAt(camPos.x, camPos.y, camPos.z);
};

// Upper-frame layered Title Card ("Quả Trứng Của Ai?") & Outro Question Card
const titleCard = createStoryCard({
  paper: H.paper,
  width: 8.2,
  height: 2.65,
  backColor: '#dfaa7e',
  faceColor: '#fdf5e3',
  borderColor: '#d4755e',
  headerColor: '#b5563f',
  textColor: C.ink,
  accentColor: '#eab354',
  header: 'Chuyện Kể Cho Bé Mì',
  title: 'Quả Trứng Của Ai?',
  headerSize: 0.34,
  titleSize: 0.61,
  seed: 910,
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
  title: 'Ai đã nhìn thấy quả trứng đầu tiên?',
  headerSize: 0.37,
  titleSize: 0.56,
  seed: 920,
});
H.scene.add(questionCard.group);

// Small floating bedtime paper stars around the outro card
const nightStarsGroup = new THREE.Group();
const starPts = P2.shape.radial(P2.rng(940), { cx: 0, cy: 0.26, rx: 0.28, ry: 0.28, lobes: 5, depth: 0.45, spiky: true, n: 50 });
const floatingStars = [
  [-4.45, 1.35, 0.45, 1.35], [4.45, 1.25, 0.45, 1.4], [-4.55, -1.25, 0.45, 1.15], [4.55, -1.3, 0.45, 1.2],
].map(([sx, sy, sz, sc], idx) => {
  const card = makeCard(starPts, {
    paper: H.paper,
    paint: (P) => { P.fill('#ffe694'); P.innerShade('#8f6d24', { alpha: 0.16, blurPx: 3 }); },
    seed: 950 + idx,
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

// ---- 5. Living World (paper petals, daytime butterflies, chimney puffs, bedtime fireflies) ------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 23, wind: [0.88, 0.42] });
life.fallers({
  count: 70,
  cut: 'petal',
  colors: ['#f7e6b2', '#f2b8b5', '#fff5de'],
  size: [0.14, 0.21],
  fall: [0.45, 0.8],
  sway: 0.55,
  land: 4.0,
});
life.flyers({
  count: 8,
  anchors: [[-3.5, 0.8, -3.5], [3.5, 0.9, -3.5], [10.5, 0.9, -4.5]],
  colors: ['#f7da8a', '#f2b8b5', '#e8dff5'],
  size: 0.22,
  night: 0.0,
});
life.flyers({
  count: 14,
  anchors: [[8.5, 1.1, -6.5], [17.8, 1.3, -5.8], [19.4, 1.1, -1.8]],
  colors: ['#ffe69a'],
  size: 0.08,
  glow: true,
  day: 0.0,
  night: 1.0,
});
life.puffs({ at: [cottage.chimneyWorld], rise: 0.42, life: 4.6 });

// ---- 6. Camera Director (9:16 bedtime pacing, smooth easeInOutSine + 1.5-3s holds) -----------------------------------
const director = createCameraDirector([
  // 0.0 - 9.94s: Establishing shot looking gently down at intro meadow + title card
  { t: 0.0, target: [0.0, 1.5, 1.6], dist: 42.0, pitchDeg: 49, azimDeg: -5 },
  { t: 4.5, target: [0.0, 1.45, 1.55], dist: 40.5, pitchDeg: 46, azimDeg: -2 },
  { t: 9.8, target: [0.0, 1.4, 1.4], dist: 38.5, pitchDeg: 45, azimDeg: 0 },

  // 9.94 - 14.94s: Slow curious push-in on the lone egg
  { t: 14.8, target: [0.0, 1.35, 1.25], dist: 34.5, pitchDeg: 43, azimDeg: 2 },

  // 14.94 - 27.94s: Rooster pops up left; gentle arc-pan left + hold for "Ò ó o!"
  { t: 18.2, target: [-0.8, 1.4, 1.2], dist: 35.5, pitchDeg: 44, azimDeg: -13 },
  { t: 22.5, target: [-0.9, 1.4, 1.2], dist: 35.5, pitchDeg: 44, azimDeg: -14 },
  { t: 27.8, target: [-0.4, 1.4, 1.2], dist: 36.2, pitchDeg: 44, azimDeg: -8 },

  // 28.94 - 37.94s: Piglet pops up right; gentle arc-pan right + hold for "Ục ịch!"
  { t: 32.0, target: [0.7, 1.4, 1.2], dist: 36.5, pitchDeg: 44, azimDeg: 13 },
  { t: 37.6, target: [0.5, 1.4, 1.3], dist: 37.2, pitchDeg: 44, azimDeg: 10 },

  // 37.94 - 47.94s: Spotted puppy joins foreground; balanced 3-animal circle around egg
  { t: 41.2, target: [0.15, 1.4, 1.55], dist: 38.5, pitchDeg: 44, azimDeg: 2 },
  { t: 47.6, target: [0.05, 1.4, 1.45], dist: 37.5, pitchDeg: 44, azimDeg: -1 },

  // 47.94 - 57.94s: Egg wobbles 2x, cracks open, golden duckling pops up (subtle push-in)
  { t: 51.0, target: [0.0, 1.4, 1.3], dist: 34.8, pitchDeg: 43, azimDeg: 0 },
  { t: 57.6, target: [0.0, 1.4, 1.3], dist: 35.2, pitchDeg: 43, azimDeg: 2 },

  // 57.94 - 64.94s: Pull-back & smooth pan right following group home to Mama Duck's cottage
  { t: 61.5, target: [6.4, 1.5, -0.4], dist: 43.5, pitchDeg: 44, azimDeg: 6 },
  { t: 64.8, target: [12.3, 1.5, -0.35], dist: 48.0, pitchDeg: 43, azimDeg: 4 },

  // 64.94 - 78.0s: Hold calmly on cottage + Mama Duck + friends in pastel bedtime night
  { t: 73.0, target: [12.3, 1.5, -0.35], dist: 48.2, pitchDeg: 43, azimDeg: 1 },
  { t: 78.0, target: [12.3, 1.5, -0.35], dist: 48.5, pitchDeg: 43, azimDeg: -1 },
], { duration: 78, fps: 30, drift: 0.08 });

H.setCameraController((t, dt, ctx) => {
  const c = director.evalCam(t);
  ctx.target.set(...c.tgt);
  ctx.camera.position.set(...c.pos);
  ctx.camera.lookAt(ctx.target);
  ctx.fitShadow(ctx.lights, ctx.target);
  // Focus on the main story subject plane; widen band subtly in Outro so both card and cottage stay razor-sharp
  const focusZ = t < 58 ? 0.0 : t < 64.8 ? -2.6 * smootherstep(58, 64.8, t) : -2.6;
  const focusX = c.tgt[0];
  ctx.setFocus(focusX, 1.45, focusZ);
  const outroSharp = smootherstep(64.8, 66.0, t);
  ctx.post.o.focusBand = 0.34 + 0.22 * outroSharp;
  ctx.post.o.ramp = 0.32 + 0.08 * outroSharp;

  // Keep upper-frame Title Card & Question Card positioned cleanly in front of trees/roof while staying sharp in tilt-shift
  placeFocalOverlayCard(titleCard.group, ctx.camera.position, ctx.target, { screenUp: 5.2, side: 0, towardCam: 4.5 });
  placeFocalOverlayCard(questionCard.group, ctx.camera.position, ctx.target, { screenUp: 6.75, side: -1.15, towardCam: 3.4 });

  // Place sound tags cleanly above/beside their speakers (zero overlap with characters or egg)
  placeTagWorld(tagRooster, -2.55, 3.65, -0.35, ctx.camera.position);
  placeTagWorld(tagPig, 2.85, 3.15, -1.25, ctx.camera.position);
  placeTagWorld(tagPuppy, 2.30, 2.65, 2.20, ctx.camera.position);
  placeTagWorld(tagCrack, -1.35, 2.75, -0.25, ctx.camera.position);
  placeTagWorld(tagDuckling, 0.0, 2.75, 0.28, ctx.camera.position);
});

// ---- 7. SRT-Synchronized Story Cues & Continuous Character Choreography ----------------------------------------------
// Helper to move a popup hinge smoothly along ground during the walk-home beat
const FRIENDS_AT = {
  rooster:  { from: [-2.55, -0.35], to: [8.8, -4.1],  yawFrom: 0.28,  yawTo: 0.42 },
  pig:      { from: [2.85, -1.25],  to: [10.0, -2.0], yawFrom: -0.30, yawTo: 0.26 },
  puppy:    { from: [1.75, 2.20],   to: [12.1, -1.6], yawFrom: -0.42, yawTo: 0.25 },
  duckling: { from: [0.0, 0.28],    to: [11.2, -3.3], yawFrom: 0.0,   yawTo: 0.35 },
};

function resetActors() {
  egg.setState({ wobble: 0, crack: 0, spark: 0 });
  titleCard.reset();
  questionCard.reset();
  tagRooster.reset();
  tagPig.reset();
  tagPuppy.reset();
  tagCrack.reset();
  tagDuckling.reset();
  nightStarsGroup.visible = false;

  rooster.group.position.set(FRIENDS_AT.rooster.from[0], 0.02, FRIENDS_AT.rooster.from[1]);
  rooster.group.rotation.y = FRIENDS_AT.rooster.yawFrom;
  pig.group.position.set(FRIENDS_AT.pig.from[0], 0.02, FRIENDS_AT.pig.from[1]);
  pig.group.rotation.y = FRIENDS_AT.pig.yawFrom;
  pig.setFacingRight(false);
  puppy.group.position.set(FRIENDS_AT.puppy.from[0], 0.02, FRIENDS_AT.puppy.from[1]);
  puppy.group.rotation.y = FRIENDS_AT.puppy.yawFrom;
  puppy.setFacingRight(false);
  duckling.group.position.set(FRIENDS_AT.duckling.from[0], 0.02, FRIENDS_AT.duckling.from[1]);
  duckling.group.rotation.y = FRIENDS_AT.duckling.yawFrom;

  // Hide late-entering actors while lying flat before their entrance cue so they don't read as ground stickers
  rooster.group.visible = false;
  pig.group.visible = false;
  puppy.group.visible = false;
  duckling.group.visible = false;

  for (const h of [rooster, pig, puppy, duckling, mamaDuck]) {
    h.pivot.rotation.z = 0;
  }
}
resetActors();
H.onRestart(() => {
  resetActors();
  life.reset(H.target);
});

// Rise cues matched to input/ep1_qua_trung.srt
H.cue(0.12, () => {
  sceneryHinges.forEach((h, i) => H.fold(h, true, (i % 16) * 0.045));
  H.fold(mamaDuck, true, 0.35);
});
H.cue(0.65, () => H.fold(egg.handle, true));
H.cue(0.90, () => titleCard.setOpen(true));
H.cue(9.35, () => titleCard.setOpen(false));

H.cue(14.90, () => { rooster.group.visible = true; H.fold(rooster, true); });
H.cue(22.85, () => tagRooster.setOpen(true));
H.cue(25.25, () => tagRooster.setOpen(false));

H.cue(28.90, () => { pig.group.visible = true; H.fold(pig, true); });
H.cue(34.35, () => tagPig.setOpen(true));
H.cue(37.15, () => tagPig.setOpen(false));

H.cue(37.95, () => { puppy.group.visible = true; H.fold(puppy, true); });
H.cue(41.80, () => tagPuppy.setOpen(true));
H.cue(44.50, () => tagPuppy.setOpen(false));

H.cue(51.05, () => tagCrack.setOpen(true));
H.cue(52.75, () => tagCrack.setOpen(false));

H.cue(52.95, () => { duckling.group.visible = true; H.fold(duckling, true); });
H.cue(54.80, () => tagDuckling.setOpen(true));
H.cue(57.50, () => tagDuckling.setOpen(false));

H.cue(65.10, () => {
  questionCard.setOpen(true);
  nightStarsGroup.visible = true;
});

// Per-step expressive animations, egg crack physics, walk-home hop, and bedtime lighting
H.onStep((t, dt) => {
  titleCard.update(dt);
  questionCard.update(dt);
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

  // Rooster gentle crowing tilt (18.9s - 27.5s)
  if (t >= 18.9 && t <= 27.5) {
    const crowAmp = (t >= 22.8 && t <= 25.0) ? 0.14 : 0.06;
    rooster.pivot.rotation.z = -Math.abs(Math.sin((t - 18.9) * 5.2)) * crowAmp;
  } else if (t < 58.0) {
    rooster.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Piglet gentle curious peek tilt (30.5s - 37.5s)
  if (t >= 30.5 && t <= 37.5) {
    pig.pivot.rotation.z = Math.sin((t - 30.5) * 3.4) * 0.09;
  } else if (t < 58.0) {
    pig.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Puppy gentle sniffing tilt (39.5s - 44.5s)
  if (t >= 39.5 && t <= 44.5) {
    puppy.pivot.rotation.z = Math.sin((t - 39.5) * 6.2) * 0.11;
  } else if (t < 58.0) {
    puppy.pivot.rotation.z *= Math.exp(-dt * 8);
  }

  // Egg 2 wobbles ("lúc lắc, lúc lắc" at 48.6s..50.8s) -> crack ("vỡ tanh tách" at 51.05s)
  let wobble = 0;
  if (t >= 48.6 && t <= 50.8) {
    const u = (t - 48.6) / 2.2;
    const env = Math.sin(u * Math.PI);
    wobble = Math.sin(u * Math.PI * 4) * 0.17 * env;
  }
  const crack = smootherstep(51.05, 51.65, t);
  const spark = (t >= 51.05 && t <= 52.7) ? smootherstep(51.05, 51.45, t) * (1 - smootherstep(52.1, 52.7, t)) : 0;
  egg.setState({ wobble, crack, spark });

  // Duckling happy bob (53.6s - 57.6s)
  if (t >= 53.6 && t <= 57.6) {
    duckling.pivot.rotation.z = Math.sin((t - 53.6) * 6.5) * 0.10;
  }

  // Group walks/hops together along the curved garden path to Mama Duck's cottage (58.0s - 64.3s)
  if (t >= 58.0) {
    const walkU = smootherstep(58.0, 64.3, t);
    const moving = t >= 58.0 && t <= 64.3 ? Math.sin(walkU * Math.PI) : 0;
    const actors = [
      [rooster, FRIENDS_AT.rooster, 0.0],
      [pig, FRIENDS_AT.pig, 1.1],
      [puppy, FRIENDS_AT.puppy, 2.2],
      [duckling, FRIENDS_AT.duckling, 0.6],
    ];
    for (const [h, cfg, phOff] of actors) {
      const cx = cfg.from[0] + (cfg.to[0] - cfg.from[0]) * walkU;
      const cz = cfg.from[1] + (cfg.to[1] - cfg.from[1]) * walkU;
      const hopPhase = (t - 58.0) * 7.2 + phOff;
      const hopY = moving * Math.abs(Math.sin(hopPhase)) * 0.22;
      h.group.position.set(cx, 0.02 + hopY, cz);
      if (h === pig || h === puppy) {
        h.setFacingRight(t >= 58.15);
      }
      h.group.rotation.y = cfg.yawFrom + (cfg.yawTo - cfg.yawFrom) * walkU;
      h.pivot.rotation.z = moving * Math.sin(hopPhase) * 0.06;
    }
  }

  // Gentle floating bedtime stars around the outro question card
  if (nightStarsGroup.visible) {
    for (const st of floatingStars) {
      st.card.position.y = st.baseY + Math.sin(t * 1.4 + st.phase) * 0.16;
      st.card.rotation.z = Math.sin(t * 0.9 + st.phase) * 0.12;
    }
  }
});

// Named inspection spots
H.spots.egg = [0, 0];
H.spots.cottage = [13.5, -4.5];

H.start();
