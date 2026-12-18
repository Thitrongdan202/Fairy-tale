// Custom 3D papercraft characters & egg-hatching assembly for Episode 1: "Quả trứng của ai?"
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

export const EP1_PALETTE = {
  ground: '#d9ddb8',
  washA: '#c4cca2',
  washB: '#e3e0bc',
  path: '#efe2c4',
  pathEdge: '#b8be8f',
  leafA: '#789e70',
  leafB: '#92b278',
  leafC: '#c9a66b',
  blossomPink: '#f2b8b5',
  blossomCream: '#f7e6b2',
  trunk: '#7a5338',
  ink: '#3f2b1e',

  eggShell: '#f6ebd4',
  eggSpot: '#d8b78b',
  nestGrass: '#8fa96c',
  nestStraw: '#d9bc7a',

  roosterBody: '#e89b48',
  roosterComb: '#d44d3a',
  roosterTail: '#3d5f5c',
  roosterWing: '#f3da98',

  pigBody: '#f0b3b8',
  pigSnout: '#e08b94',
  pigEar: '#db939b',

  dogBody: '#f3e6cf',
  dogSpot: '#7a4d34',
  dogCollar: '#d96b4d',

  ducklingBody: '#f5ca5c',
  ducklingBeak: '#e8863a',
  ducklingCheek: '#f0a399',

  mamaBody: '#f6eedc',
  mamaScarf: '#b49ec7',
  mamaBeak: '#e68c42',

  wall: '#f2e4cc',
  roof: '#d4755e',
  wood: '#7c563c',
  windowGlow: '#ffd073',
};

/**
 * Mystery egg assembly with two split bottom shell halves, upper cap, grassy nest,
 * and 3 star-burst paper sparks for the "vỡ tanh tách" cue.
 */
export function createEggAssembly(H, { x = 0, z = 0 } = {}) {
  const C = EP1_PALETTE;
  const opts = H.cardOpts(x, z, 1);

  // Grassy nest card right behind the egg base
  const nestPts = P2.shape.mound(P2.rng(301), { w: 2.9, h: 0.92, lobes: 7, depth: 0.3 });
  const nestPaint = (P) => {
    P.gradient(C.nestGrass, P2.shade(C.nestGrass, -0.18), 0.15);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = C.nestStraw;
      for (let i = -3; i <= 3; i++) {
        P2.fillLeaf(g, i * 0.32, 0.06, 0.72, Math.PI / 2 - i * 0.19, 0.2);
      }
    }, C.nestStraw, { shadow: 0.65, lip: 0.75 });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 5 });
  };
  const nestCard = makeCard(nestPts, { ...opts, paint: nestPaint, seed: 302 });
  nestCard.position.set(0, 0, -0.18);

  // Intact smooth cream-white eggshell shown from 0s until the "vỡ tanh tách" crack cue (51.05s)
  const wholeEggPts = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const rx = 0.88 * (1 - 0.14 * Math.max(0, Math.sin(a)));
    const px = Math.cos(a) * rx;
    const py = 1.12 + Math.sin(a) * 1.12;
    wholeEggPts.push([px, Math.max(0, py)]);
  }
  const wholeEggPaint = (P) => {
    const { g } = P;
    P.gradient('#fffcf3', '#efe4cc', 0.3);
    P.felt(0.32);
    P.draw(() => {
      g.fillStyle = 'rgba(255,255,250,0.62)';
      g.beginPath();
      g.ellipse(-0.28, 1.48, 0.22, 0.48, 0.25, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade('#8b7152', { alpha: 0.16, blurPx: 8 });
  };
  const wholeEggMesh = makeCard(wholeEggPts, { ...opts, paint: wholeEggPaint, seed: 303, back: 'mirror', folds: [] });

  const eggPaint = (P) => {
    const { g } = P;
    P.gradient('#fffcf3', '#eee1c7', 0.3);
    P.felt(0.36);
    P.draw(() => {
      g.fillStyle = 'rgba(255,255,250,0.55)';
      g.beginPath();
      g.ellipse(-0.32, 1.45, 0.2, 0.42, 0.26, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade('#75583a', { alpha: 0.2, blurPx: 8 });
  };

  // Left half bottom shell (x: -0.92..0.04) with zigzag crack top
  const leftPts = [
    [-0.58, 0], [0.02, 0], [0.02, 1.04], [-0.38, 1.25], [-0.88, 1.06],
    [-0.94, 0.72], [-0.86, 0.34],
  ];
  const shellLeftMesh = makeCard(leftPts, { ...opts, paint: eggPaint, seed: 305, back: 'mirror' });
  const pivotLeft = new THREE.Group();
  pivotLeft.position.set(-0.36, 0.04, 0.02);
  shellLeftMesh.position.set(0.36, -0.04, 0);
  pivotLeft.add(shellLeftMesh);

  // Right half bottom shell (x: -0.02..0.92) slightly behind on Z to avoid z-fighting
  const rightPts = [
    [-0.02, 0], [0.58, 0], [0.86, 0.34], [0.94, 0.72], [0.88, 1.06],
    [0.42, 1.26], [-0.02, 1.04],
  ];
  const shellRightMesh = makeCard(rightPts, { ...opts, paint: eggPaint, seed: 307, back: 'mirror' });
  const pivotRight = new THREE.Group();
  pivotRight.position.set(0.36, 0.04, -0.02);
  shellRightMesh.position.set(-0.36, -0.04, 0);
  pivotRight.add(shellRightMesh);

  // Top dome cap (z = +0.045 when intact, tilts & hides behind on crack)
  const capPts = [];
  capPts.push([-0.88, 1.06], [-0.38, 1.25], [0.0, 1.04], [0.42, 1.26], [0.88, 1.06]);
  for (let i = 1; i < 16; i++) {
    const a = (i / 16) * Math.PI;
    const x2 = Math.cos(a) * 0.88;
    const y2 = 1.06 + Math.sin(a) * 1.18;
    capPts.push([x2, y2]);
  }
  const shellCapMesh = makeCard(capPts, { ...opts, paint: eggPaint, seed: 309, back: 'mirror', folds: [] });
  const pivotCap = new THREE.Group();
  pivotCap.position.set(0, 1.06, 0.05);
  shellCapMesh.position.set(0, -1.06, 0);
  pivotCap.add(shellCapMesh);

  // Paper star sparks for the crack moment
  const sparkGroup = new THREE.Group();
  sparkGroup.position.set(0, 2.05, 0.16);
  const sparkStarPts = P2.shape.radial(P2.rng(311), { cx: 0, cy: 0.32, rx: 0.32, ry: 0.32, lobes: 5, depth: 0.45, spiky: true, n: 60 });
  const sparks = [-1, 0, 1].map((sd, idx) => {
    const m = makeCard(sparkStarPts, {
      ...opts,
      paint: (P) => { P.fill(idx === 1 ? '#ffe48a' : '#fff4cc'); P.innerShade('#a67528', { alpha: 0.18, blurPx: 3 }); },
      seed: 315 + idx,
      edgeWidth: 0.04,
      folds: [],
    });
    m.position.set(sd * 0.85, idx === 1 ? 0.35 : 0.1, 0);
    m.rotation.z = -sd * 0.35;
    sparkGroup.add(m);
    return m;
  });
  sparkGroup.visible = false;

  const wobbleGroup = new THREE.Group();
  wobbleGroup.add(wholeEggMesh, pivotLeft, pivotRight, pivotCap);

  const root = new THREE.Group();
  root.add(nestCard, wobbleGroup, sparkGroup);

  const setState = ({ wobble = 0, crack = 0, spark = 0 } = {}) => {
    wobbleGroup.rotation.z = wobble;
    const isCracked = crack > 0.005;
    wholeEggMesh.visible = !isCracked;
    pivotLeft.visible = isCracked;
    pivotRight.visible = isCracked;

    // Open shell halves cleanly left & right
    pivotLeft.rotation.z = crack * 0.68;
    pivotRight.rotation.z = -crack * 0.68;
    // Top cap flips gently back behind and tucks away once open
    pivotCap.rotation.x = -crack * 1.75;
    pivotCap.position.y = 1.06 - crack * 0.65;
    pivotCap.position.z = 0.05 - crack * 0.45;
    pivotCap.visible = isCracked && crack < 0.85;

    sparkGroup.visible = spark > 0.02;
    if (sparkGroup.visible) {
      sparkGroup.position.y = 1.9 + spark * 0.85;
      sparks.forEach((s, idx) => {
        const dir = idx - 1;
        s.position.x = dir * (0.45 + spark * 0.75);
        s.position.y = (idx === 1 ? 0.35 : 0.05) + Math.sin(spark * Math.PI) * 0.45;
        s.rotation.z = -dir * (0.25 + spark * 0.45);
      });
    }
  };
  setState({ wobble: 0, crack: 0, spark: 0 });

  const handle = H.popup(null, null, { node: root, height: 2.3, x, z, yaw: 0, level: true, solid: 1.0 });
  return { handle, root, setState };
}

/**
 * Bác gà trống (Rooster with bright red comb, marigold chest, deep teal tail, facing right toward egg).
 */
export function createRooster(H, { x = -2.55, z = -0.35, yaw = 0.28 } = {}) {
  const C = EP1_PALETTE;
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // Legs (overlap body)
    g.fillStyle = ink('#d98034');
    P2.draw2.rect(g, -0.26, 0, 0.16, 0.72, 0.05);
    P2.draw2.rect(g, 0.1, 0, 0.16, 0.72, 0.05);
    P2.draw2.rect(g, -0.34, 0, 0.34, 0.12, 0.05);
    P2.draw2.rect(g, 0.02, 0, 0.34, 0.12, 0.05);

    // Tail plumage (back left)
    g.fillStyle = ink(C.roosterTail);
    P2.fillLeaf(g, -0.45, 1.35, 1.35, 2.32, 0.32);
    P2.fillLeaf(g, -0.48, 1.2, 1.15, 2.68, 0.3);
    g.fillStyle = ink('#5d857e');
    P2.fillLeaf(g, -0.42, 1.25, 1.1, 2.12, 0.26);

    // Chunky body & neck
    g.fillStyle = ink(C.roosterBody);
    P2.draw2.ell(g, -0.05, 1.18, 0.82, 0.62, -0.12);
    P2.draw2.ell(g, 0.45, 1.65, 0.4, 0.56, -0.22);

    // Layered wing
    g.fillStyle = ink(C.roosterWing);
    P2.draw2.ell(g, -0.14, 1.16, 0.52, 0.34, -0.16);

    // Crimson comb (3 chunky lobes) & wattle
    g.fillStyle = ink(C.roosterComb);
    P2.draw2.ell(g, 0.28, 2.28, 0.18, 0.24, -0.2);
    P2.draw2.ell(g, 0.46, 2.36, 0.19, 0.28, 0.0);
    P2.draw2.ell(g, 0.64, 2.26, 0.17, 0.22, 0.22);
    P2.draw2.ell(g, 0.64, 1.72, 0.13, 0.2, 0.1);

    // Beak
    g.fillStyle = ink('#ef9c38');
    P2.draw2.poly(g, [[0.76, 2.02], [1.14, 1.9], [0.76, 1.78]]);

    // Printed eye & cheek
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(0.58, 1.98, 0.075, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff6e4', 'print');
    g.beginPath(); g.arc(0.6, 2.0, 0.025, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#e87862', 'print');
    g.beginPath(); g.ellipse(0.46, 1.85, 0.11, 0.07, 0, 0, Math.PI * 2); g.fill();
  }, { w: 3.1, h: 2.9, res: 78, name: 'rooster' });

  const node = makeCard(pts, { ...H.cardOpts(x, z), paint, back: 'mirror', seed: 410 });
  return H.popup(null, null, { node, height: 2.9, x, z, yaw, solid: 0.75 });
}

function makeMirroredPair(drawFn, opts, H, { x, z, yaw, height, solid, seed }) {
  const [ptsL, paintL] = P2.drawnPiece(drawFn, opts);
  const [ptsR, paintR] = P2.drawnPiece((g, ink) => {
    g.save();
    g.scale(-1, 1);
    drawFn(g, ink);
    g.restore();
  }, { ...opts, name: `${opts.name}-r` });
  const cardL = makeCard(ptsL, { ...H.cardOpts(x, z), paint: paintL, seed });
  const cardR = makeCard(ptsR, { ...H.cardOpts(x, z), paint: paintR, seed: seed + 1 });
  cardR.visible = false;
  const wrap = new THREE.Group();
  wrap.add(cardL, cardR);
  const handle = H.popup(null, null, { node: wrap, height, x, z, yaw, solid });
  handle.setFacingRight = (isRight) => {
    cardL.visible = !isRight;
    cardR.visible = !!isRight;
  };
  return handle;
}

/**
 * Bác lợn éc (Chubby pastel-rose piglet, supports facing left or right cleanly).
 */
export function createPig(H, { x = 2.85, z = -0.55, yaw = -0.3 } = {}) {
  const C = EP1_PALETTE;
  const drawPig = (g, ink) => {
    // Stub legs
    g.fillStyle = ink('#d9939b');
    P2.draw2.rect(g, -0.58, 0, 0.24, 0.62, 0.08);
    P2.draw2.rect(g, 0.34, 0, 0.24, 0.62, 0.08);

    // Curly tail on right
    g.fillStyle = ink(C.pigEar);
    P2.draw2.ell(g, 1.0, 1.06, 0.18, 0.14, 0.4);

    // Chubby round body
    g.fillStyle = ink(C.pigBody);
    P2.draw2.ell(g, 0.06, 0.98, 0.96, 0.68, 0.04);

    // Front legs slightly overlapping body bottom
    g.fillStyle = ink('#e8a3aa');
    P2.draw2.rect(g, -0.44, 0, 0.24, 0.56, 0.08);
    P2.draw2.rect(g, 0.48, 0, 0.24, 0.56, 0.08);

    // Floppy ears
    g.fillStyle = ink(C.pigEar);
    P2.draw2.ell(g, -0.34, 1.66, 0.2, 0.28, 0.45);
    P2.draw2.ell(g, -0.62, 1.62, 0.18, 0.25, 0.65);

    // Big cute head
    g.fillStyle = ink(C.pigBody);
    P2.draw2.ell(g, -0.54, 1.24, 0.56, 0.5, 0);

    // Snout
    g.fillStyle = ink(C.pigSnout);
    P2.draw2.ell(g, -1.04, 1.15, 0.22, 0.17, 0);

    // Printed nostrils, eye, rosy cheek, hooves
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(-1.1, 1.16, 0.036, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-0.98, 1.16, 0.036, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-0.68, 1.36, 0.068, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff7e8', 'print');
    g.beginPath(); g.arc(-0.7, 1.38, 0.022, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#e58b95', 'print');
    g.beginPath(); g.ellipse(-0.5, 1.14, 0.13, 0.08, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#7d5646', 'print');
    g.fillRect(-0.44, 0, 0.24, 0.12);
    g.fillRect(0.48, 0, 0.24, 0.12);
  };
  return makeMirroredPair(drawPig, { w: 2.8, h: 2.3, res: 78, name: 'pig' }, H, { x, z, yaw, height: 2.3, solid: 0.8, seed: 420 });
}

/**
 * Chú chó đốm (Spotted puppy in cream & cocoa, supports facing left or right cleanly).
 */
export function createPuppy(H, { x = 1.55, z = 1.9, yaw = -0.42 } = {}) {
  const C = EP1_PALETTE;
  const drawPuppy = (g, ink) => {
    // Tail (upward curved on right)
    g.fillStyle = ink(C.dogSpot);
    P2.fillLeaf(g, 0.62, 0.88, 0.68, 0.85, 0.26);

    // Legs
    g.fillStyle = ink('#e8d8be');
    P2.draw2.rect(g, -0.44, 0, 0.2, 0.54, 0.07);
    P2.draw2.rect(g, 0.34, 0, 0.2, 0.54, 0.07);

    // Body
    g.fillStyle = ink(C.dogBody);
    P2.draw2.ell(g, 0.08, 0.72, 0.68, 0.44, 0.08);

    // Front legs
    g.fillStyle = ink(C.dogBody);
    P2.draw2.rect(g, -0.34, 0, 0.21, 0.58, 0.08);
    P2.draw2.rect(g, 0.42, 0, 0.21, 0.52, 0.08);

    // Collar
    g.fillStyle = ink(C.dogCollar);
    P2.draw2.rect(g, -0.52, 0.94, 0.46, 0.18, 0.07);

    // Head
    g.fillStyle = ink(C.dogBody);
    P2.draw2.ell(g, -0.42, 1.28, 0.46, 0.42, 0.06);
    P2.draw2.ell(g, -0.78, 1.18, 0.22, 0.17, 0);

    // Floppy cocoa ear
    g.fillStyle = ink(C.dogSpot);
    P2.draw2.ell(g, -0.18, 1.24, 0.18, 0.34, -0.25);

    // Printed spots, nose, eye
    g.fillStyle = ink(C.dogSpot, 'print');
    g.beginPath(); g.ellipse(0.18, 0.78, 0.22, 0.15, 0.2, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(-0.08, 0.65, 0.13, 0.1, -0.3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-0.56, 1.38, 0.16, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.ellipse(-0.94, 1.23, 0.085, 0.065, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(-0.56, 1.38, 0.06, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(-0.58, 1.4, 0.02, 0, Math.PI * 2); g.fill();
  };
  return makeMirroredPair(drawPuppy, { w: 2.35, h: 2.0, res: 80, name: 'puppy' }, H, { x, z, yaw, height: 2.0, solid: 0.65, seed: 430 });
}

/**
 * Chú vịt con (Buttercup yellow fluffy duckling hatching inside the nest).
 */
export function createDuckling(H, { x = 0, z = 0.25, yaw = 0 } = {}) {
  const C = EP1_PALETTE;
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // Feet
    g.fillStyle = ink(C.ducklingBeak);
    P2.draw2.rect(g, -0.24, 0, 0.2, 0.22, 0.06);
    P2.draw2.rect(g, 0.04, 0, 0.2, 0.22, 0.06);

    // Plump oval body
    g.fillStyle = ink(C.ducklingBody);
    P2.draw2.ell(g, 0, 0.62, 0.56, 0.46, 0);

    // Fluffy head & top tuft
    P2.draw2.ell(g, 0.04, 1.24, 0.44, 0.4, 0);
    P2.fillLeaf(g, -0.02, 1.56, 0.28, 1.85, 0.36);

    // Little wings raised happily
    g.fillStyle = ink('#fae084');
    P2.draw2.ell(g, -0.48, 0.72, 0.24, 0.16, 0.55);
    P2.draw2.ell(g, 0.48, 0.72, 0.24, 0.16, -0.55);

    // Apricot beak
    g.fillStyle = ink(C.ducklingBeak);
    P2.draw2.ell(g, 0.2, 1.18, 0.24, 0.12, -0.06);

    // Printed eyes & rosy cheeks
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(-0.08, 1.32, 0.062, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0.24, 1.32, 0.062, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(-0.06, 1.34, 0.02, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0.26, 1.34, 0.02, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink(C.ducklingCheek, 'print');
    g.beginPath(); g.ellipse(-0.18, 1.18, 0.1, 0.065, 0, 0, Math.PI * 2); g.fill();
  }, { w: 1.7, h: 2.0, res: 84, name: 'duckling' });

  const node = makeCard(pts, { ...H.cardOpts(x, z), paint, back: 'mirror', seed: 440 });
  return H.popup(null, null, { node, height: 2.0, x, z, yaw, level: true });
}

/**
 * Vịt mẹ (Warm cream-white Mama Duck with pastel lavender scarf welcoming her baby at the cottage).
 */
export function createMamaDuck(H, { x = 13.0, z = -3.7, yaw = -0.45 } = {}) {
  const C = EP1_PALETTE;
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // Feet
    g.fillStyle = ink(C.mamaBeak);
    P2.draw2.rect(g, -0.34, 0, 0.26, 0.34, 0.08);
    P2.draw2.rect(g, 0.12, 0, 0.26, 0.34, 0.08);

    // Plump body & curved tail
    g.fillStyle = ink(C.mamaBody);
    P2.draw2.ell(g, 0.12, 0.92, 0.88, 0.62, -0.06);
    P2.fillLeaf(g, 0.78, 1.05, 0.6, 0.68, 0.32);

    // Neck & head (facing left toward approaching duckling)
    P2.draw2.ell(g, -0.44, 1.56, 0.32, 0.54, 0.12);
    P2.draw2.ell(g, -0.52, 2.06, 0.42, 0.38, 0);

    // Wing
    g.fillStyle = ink('#eae0c8');
    P2.draw2.ell(g, 0.18, 0.96, 0.56, 0.34, -0.1);

    // Pastel lavender scarf
    g.fillStyle = ink(C.mamaScarf);
    P2.draw2.rect(g, -0.74, 1.56, 0.62, 0.24, 0.1);
    P2.fillLeaf(g, -0.2, 1.62, 0.52, -0.95, 0.26);

    // Beak
    g.fillStyle = ink(C.mamaBeak);
    P2.draw2.ell(g, -0.98, 1.98, 0.28, 0.13, 0.06);

    // Gentle eye & blush
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(-0.62, 2.15, 0.065, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(-0.64, 2.17, 0.022, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#f0a8a4', 'print');
    g.beginPath(); g.ellipse(-0.46, 1.98, 0.12, 0.07, 0, 0, Math.PI * 2); g.fill();
  }, { w: 2.5, h: 2.7, res: 80, name: 'mama-duck' });

  return H.popup(pts, paint, { x, z, yaw, solid: 0.75 });
}
