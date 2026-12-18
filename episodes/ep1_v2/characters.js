// Episode 1 v2 Multi-Layer Puppet Characters (zero Z-fighting, articulated eyes, beaks/mouths, wings/ears)
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { EP1_V2_PALETTE as C } from './theme.js';

/**
 * Helper: builds an ink-crisp paper cutout mesh with explicit thickness and clean back.
 */
function cutPart(drawFn, paintFn, { w = 2.0, h = 2.0, thickness = 0.04, edgeWidth = 0.04, res = 85, seed = 100, paper, name = 'part', back = 'mirror', folds = [] } = {}) {
  const pts = P2.shape.fromDrawing(drawFn, { w, h, res, name });
  return makeCard(pts, {
    paper,
    paint: paintFn,
    thickness,
    edgeWidth,
    pxPerUnit: 88,
    effects: 1,
    seed,
    folds,
    back,
  });
}

/**
 * Creates a layered paper eye set (open / blink / happy) mounted safely at Z above body.
 * Supports multi-eye placement ([x, y]) and clean expression switching without clipping.
 */
function buildEyeRig(paper, positions, { radius = 0.085, z = 0.068, seed = 200 } = {}) {
  const group = new THREE.Group();

  const makeEyeState = (kind) => {
    const stateGroup = new THREE.Group();
    positions.forEach(([ex, ey], idx) => {
      const box = radius * 3.4;
      const drawFn = (g) => {
        if (kind === 'open' || kind === 'wide') {
          const r = kind === 'wide' ? radius * 1.24 : radius * 1.1;
          P2.draw2.ell(g, 0, r + 0.02, r, r);
        } else {
          P2.draw2.rect(g, -radius * 1.25, 0.02, radius * 2.5, radius * 0.9, radius * 0.4);
        }
      };
      const paintFn = (P) => {
        const { g } = P;
        const cy = kind === 'open' || kind === 'wide' ? (kind === 'wide' ? radius * 1.24 : radius * 1.1) + 0.02 : radius * 0.47;
        P.fill(kind === 'open' || kind === 'wide' ? '#ffffff' : '#f4e0c0');
        P.draw(() => {
          if (kind === 'open' || kind === 'wide') {
            g.fillStyle = C.ink;
            const pr = kind === 'wide' ? radius * 0.62 : radius * 0.68;
            g.beginPath();
            g.arc(0.01, cy, pr, 0, Math.PI * 2);
            g.fill();
            g.fillStyle = '#ffffff';
            g.beginPath();
            g.arc(0.01 + pr * 0.35, cy + pr * 0.35, pr * 0.32, 0, Math.PI * 2);
            g.fill();
          } else if (kind === 'blink') {
            g.strokeStyle = C.ink;
            g.lineWidth = radius * 0.42;
            g.beginPath();
            g.arc(0, cy + radius * 0.2, radius * 0.8, 0.15 * Math.PI, 0.85 * Math.PI);
            g.stroke();
          } else {
            // happy upturned curved eye
            g.strokeStyle = C.ink;
            g.lineWidth = radius * 0.44;
            g.beginPath();
            g.arc(0, cy - radius * 0.3, radius * 0.82, 1.15 * Math.PI, 1.85 * Math.PI);
            g.stroke();
          }
        });
      };
      const card = cutPart(drawFn, paintFn, {
        w: box, h: box, thickness: 0.018, edgeWidth: 0.015, res: 90,
        seed: seed + idx + (kind === 'open' ? 0 : kind === 'wide' ? 10 : kind === 'blink' ? 20 : 30),
        paper, name: `eye_${kind}`,
      });
      const cyOff = kind === 'open' || kind === 'wide' ? radius * 1.1 : radius * 0.45;
      card.position.set(ex, ey - cyOff, z);
      stateGroup.add(card);
    });
    return stateGroup;
  };

  const openG = makeEyeState('open');
  const wideG = makeEyeState('wide');
  const blinkG = makeEyeState('blink');
  const happyG = makeEyeState('happy');
  wideG.visible = blinkG.visible = happyG.visible = false;
  group.add(openG, wideG, blinkG, happyG);

  const setMood = (mood, isBlinking) => {
    openG.visible = !isBlinking && mood === 'normal';
    wideG.visible = !isBlinking && mood === 'curious';
    happyG.visible = !isBlinking && mood === 'happy';
    blinkG.visible = isBlinking;
  };
  return { group, setMood };
}

/**
 * 1. Mystery Egg & Straw Nest Assembly
 * Strictly smooth uncracked oval cardstock from t=0..51.0s!
 * Transitions cleanly to crack line at t=51.0s..51.22s, then splits into 2 shell halves + sparkles!
 */
export function createEggAssembly(H, { x = 0, z = 0 } = {}) {
  const root = new THREE.Group();
  root.position.set(x, 0.02, z);

  // Back & front woven straw nest arcs cradling the base (different Z layers to avoid clipping)
  const nestBackPts = P2.shape.mound(P2.rng(301), { w: 2.3, h: 0.72, lobes: 7, depth: 0.25 });
  const nestBack = makeCard(nestBackPts, {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#c49f50', '#96722d', 0.22);
      P.felt(0.5);
      P.marks('hatch', { color: C.cedarDark, alpha: 0.35, size: 0.1, angle: 0.3 });
      P.innerShade(C.ink, { alpha: 0.2, blurPx: 4 });
    },
    thickness: 0.055, edgeWidth: 0.045, folds: ['bottom'], seed: 302,
  });
  nestBack.position.set(0, 0, -0.09);

  const nestFrontPts = P2.shape.mound(P2.rng(303), { w: 2.05, h: 0.56, lobes: 6, depth: 0.22 });
  const nestFront = makeCard(nestFrontPts, {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#e6c97a', '#b89445', 0.18);
      P.felt(0.5);
      P.marks('hatch', { color: C.cedarDark, alpha: 0.26, size: 0.09, angle: -0.35 });
      P.innerShade(C.ink, { alpha: 0.16, blurPx: 4 });
    },
    thickness: 0.055, edgeWidth: 0.045, folds: ['bottom'], seed: 304,
  });
  nestFront.position.set(0, 0, 0.09);

  // Egg hinge pivot inside nest (center z = 0, total span [-0.03, +0.03])
  const eggRig = new THREE.Group();

  // Smooth spotless oval cardstock egg (ZERO crack texture on it!)
  const eggPts = [];
  for (let i = 0; i < 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    const rx = 0.64 * Math.sin(th) * (1 - 0.14 * Math.cos(th));
    const ry = 0.82 * (1 - Math.cos(th)) + 0.12;
    eggPts.push([rx, ry]);
  }
  const paintSmoothEgg = (P) => {
    const { g } = P;
    P.gradient('#fffdf7', '#f1e4c9', 0.22);
    P.felt(0.32);
    P.draw(() => {
      // Soft matte specular highlight oval (printed cardstock shade, zero gloss)
      g.fillStyle = 'rgba(255,255,252,0.55)';
      g.beginPath();
      g.ellipse(-0.18, 1.15, 0.13, 0.26, 0.22, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade('#8f7450', { alpha: 0.14, blurPx: 5 });
  };
  const wholeEgg = makeCard(eggPts, {
    paper: H.paper, paint: paintSmoothEgg, thickness: 0.06, edgeWidth: 0.05, pxPerUnit: 96, seed: 310, folds: [], back: 'mirror',
  });

  // Flash crack line overlay card (strictly invisible until t=51.00s!)
  const crackStrip = cutPart((g) => {
    P2.draw2.poly(g, [[-0.45, 0.88], [-0.15, 1.02], [0.1, 0.82], [0.35, 1.0], [0.45, 0.86], [0.1, 0.72], [-0.15, 0.90]]);
  }, (P) => { P.fill(C.ink); }, { w: 1.2, h: 1.2, thickness: 0.02, edgeWidth: 0.01, res: 85, seed: 315, paper: H.paper, name: 'egg_crack' });
  crackStrip.position.set(0, 0, 0.052);
  crackStrip.visible = false;

  // Split shell halves (shown once t >= 51.22s!)
  const paintHalf = (P) => {
    P.gradient('#fffdf6', '#efe0c0', 0.2);
    P.felt(0.35);
    P.innerShade('#826846', { alpha: 0.16, blurPx: 4 });
  };
  const leftHalfPts = P2.shape.fromDrawing((g) => {
    P2.draw2.poly(g, [[-0.64, 0.72], [-0.52, 1.38], [-0.08, 1.62], [0.02, 1.18], [-0.18, 0.96], [0.0, 0.65], [-0.12, 0.22], [-0.55, 0.34]]);
  }, { w: 1.4, h: 1.9, res: 85, name: 'egg_left' });
  const rightHalfPts = P2.shape.fromDrawing((g) => {
    P2.draw2.poly(g, [[0.64, 0.72], [0.52, 1.38], [0.08, 1.62], [-0.02, 1.18], [0.18, 0.96], [0.0, 0.65], [0.12, 0.22], [0.55, 0.34]]);
  }, { w: 1.4, h: 1.9, res: 85, name: 'egg_right' });

  const leftHalf = makeCard(leftHalfPts, { paper: H.paper, paint: paintHalf, thickness: 0.055, edgeWidth: 0.045, pxPerUnit: 88, seed: 320, folds: [], back: 'mirror' });
  const rightHalf = makeCard(rightHalfPts, { paper: H.paper, paint: paintHalf, thickness: 0.055, edgeWidth: 0.045, pxPerUnit: 88, seed: 321, folds: [], back: 'mirror' });
  const leftPivot = new THREE.Group();
  leftPivot.position.set(-0.18, 0.12, 0.01);
  leftPivot.add(leftHalf);
  const rightPivot = new THREE.Group();
  rightPivot.position.set(0.18, 0.12, -0.045);
  rightPivot.add(rightHalf);
  leftPivot.visible = rightPivot.visible = false;

  // Sparkle pop stars when hatching
  const sparkGroup = new THREE.Group();
  const sPts = P2.shape.radial(P2.rng(330), { cx: 0, cy: 0.18, rx: 0.18, ry: 0.18, lobes: 5, depth: 0.45, spiky: true, n: 40 });
  const sparks = [[-0.85, 1.85, 0.06], [0.85, 1.9, 0.06], [-0.35, 2.25, 0.06], [0.42, 2.2, 0.06]].map(([sx, sy, sz], i) => {
    const sm = makeCard(sPts, {
      paper: H.paper, paint: (P) => P.fill('#ffe670'), thickness: 0.025, edgeWidth: 0.02, folds: [], seed: 332 + i,
    });
    sm.position.set(sx, sy, sz);
    sparkGroup.add(sm);
    return { sm, bx: sx, by: sy };
  });
  sparkGroup.visible = false;

  eggRig.add(wholeEgg, crackStrip, leftPivot, rightPivot, sparkGroup);
  root.add(nestBack, eggRig, nestFront);

  const handle = H.popup(null, null, { node: root, height: 1.8, x, z, yaw: 0, sway: 0.12 });

  const setState = ({ wobble = 0, crackLine = 0, split = 0, spark = 0 }) => {
    eggRig.rotation.z = wobble;
    const isSplit = split > 0.01;
    wholeEgg.visible = !isSplit;
    crackStrip.visible = !isSplit && crackLine > 0.05;
    leftPivot.visible = rightPivot.visible = isSplit;
    if (isSplit) {
      leftPivot.position.x = -0.18 - split * 0.52;
      leftPivot.rotation.z = split * 0.58;
      rightPivot.position.x = 0.18 + split * 0.52;
      rightPivot.rotation.z = -split * 0.58;
    }
    sparkGroup.visible = spark > 0.02;
    if (sparkGroup.visible) {
      sparks.forEach((sp, i) => {
        sp.sm.position.set(sp.bx * (0.7 + spark * 0.8), sp.by + spark * 0.55, 0.07);
        sp.sm.rotation.z = spark * (i % 2 ? 0.6 : -0.6);
        sp.sm.scale.setScalar(0.6 + 0.55 * spark);
      });
    }
  };

  return { handle, setState, group: root };
}

/**
 * 2. Rooster Puppet (facing 3/4 right toward the egg/pond):
 * Separate layers: tail feathers behind, red comb/body, articulated wing flap, articulated beak open/close, blinkable eyes!
 */
export function createRooster(H, { x = -2.6, z = -0.35, yaw = 0.28 } = {}) {
  const puppet = new THREE.Group();

  // Body + Head + Comb + Legs cutout (centered z = 0, thickness = 0.06 -> [-0.03, +0.03])
  const body = cutPart((g) => {
    // Feet & sturdy legs
    P2.draw2.rect(g, -0.36, 0, 0.12, 0.62, 0.05);
    P2.draw2.rect(g, 0.12, 0, 0.12, 0.62, 0.05);
    P2.draw2.rect(g, -0.42, 0, 0.34, 0.11, 0.04);
    P2.draw2.rect(g, 0.06, 0, 0.34, 0.11, 0.04);
    // Plumage body + proud chest
    P2.draw2.ell(g, -0.06, 1.02, 0.72, 0.58, -0.15);
    // Arching tail base + neck + head
    P2.draw2.ell(g, -0.78, 1.48, 0.44, 0.62, 0.35);
    P2.draw2.ell(g, 0.42, 1.56, 0.34, 0.42, 0.15);
    // Comb crown scalloped
    P2.draw2.ell(g, 0.36, 2.04, 0.24, 0.22);
    P2.draw2.ell(g, 0.56, 1.98, 0.16, 0.18);
  }, (P) => {
    P.gradient('#f7e8cc', C.roosterBody, 0.2);
    P.felt(0.5);
    // Tail teal plumage
    P.layer((lg) => {
      lg.fillStyle = C.roosterTail;
      P2.fillLeaf(lg, -0.58, 1.12, 0.96, 2.22, 0.34);
      lg.fillStyle = '#537e85';
      P2.fillLeaf(lg, -0.46, 1.15, 0.84, 1.88, 0.3);
    }, C.roosterTail, { shadow: 0.7, lip: 0.7 });
    // Bright red comb & wattle collar
    P.layer((lg) => {
      lg.fillStyle = C.roosterComb;
      P2.draw2.ell(lg, 0.36, 2.04, 0.22, 0.19);
      P2.draw2.ell(lg, 0.55, 1.97, 0.15, 0.16);
      P2.draw2.ell(lg, 0.58, 1.38, 0.14, 0.20);
    }, C.roosterComb, { shadow: 0.65, lip: 0.7 });
    // Legs golden-amber
    P.layer((lg) => {
      lg.fillStyle = C.duckBeak;
      P2.draw2.rect(lg, -0.36, 0, 0.12, 0.58, 0.04);
      P2.draw2.rect(lg, 0.12, 0, 0.12, 0.58, 0.04);
      P2.draw2.rect(lg, -0.42, 0, 0.34, 0.11, 0.04);
      P2.draw2.rect(lg, 0.06, 0, 0.34, 0.11, 0.04);
    }, C.duckBeak, { shadow: 0.5, lip: 0.6 });
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 5 });
  }, { w: 2.8, h: 2.7, thickness: 0.06, res: 85, seed: 401, paper: H.paper, name: 'rooster_body', folds: ['bottom'] });

  // Articulated Front Wing layer (z = +0.06, thickness = 0.032 -> back z=+0.044, clear of body +0.03!)
  const wing = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.36, 0.44, 0.32, 0.2);
  }, (P) => {
    P.gradient('#e6b67c', '#c88848', 0.2);
    P.felt(0.5);
    P.marks('hatch', { color: C.cedarDark, alpha: 0.28, size: 0.08, angle: 0.4 });
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
  }, { w: 1.2, h: 1.1, thickness: 0.03, edgeWidth: 0.03, res: 85, seed: 405, paper: H.paper, name: 'rooster_wing' });
  wing.position.y = -0.36;
  const wingPivot = new THREE.Group();
  wingPivot.position.set(-0.08, 1.08, 0.056);
  wingPivot.add(wing);

  // Separate Beak (closed + open mouth states, centered cleanly inside fromDrawing bounds)
  const beakGroup = new THREE.Group();
  const beakClosed = cutPart((g) => {
    P2.draw2.poly(g, [[-0.22, 0.06], [0.24, 0.16], [-0.22, 0.28]]);
  }, (P) => P.fill(C.duckBeak), { w: 1.0, h: 0.7, thickness: 0.02, edgeWidth: 0.02, res: 90, seed: 410, paper: H.paper, name: 'rooster_beak_c' });
  beakClosed.position.set(0.86, 1.44, 0.068);

  const beakOpen = cutPart((g) => {
    P2.draw2.poly(g, [[-0.22, 0.16], [0.24, 0.36], [-0.14, 0.36]]);
    P2.draw2.poly(g, [[-0.22, 0.20], [0.20, 0.04], [-0.14, 0.12]]);
  }, (P) => {
    P.fill('#cf4436');
    P.layer((lg) => {
      lg.fillStyle = C.duckBeak;
      P2.draw2.poly(lg, [[-0.22, 0.16], [0.24, 0.36], [-0.14, 0.36]]);
      P2.draw2.poly(lg, [[-0.22, 0.20], [0.20, 0.04], [-0.14, 0.12]]);
    }, C.duckBeak, { shadow: 0.4, lip: 0.5 });
  }, { w: 1.0, h: 0.8, thickness: 0.02, edgeWidth: 0.02, res: 90, seed: 411, paper: H.paper, name: 'rooster_beak_o' });
  beakOpen.position.set(0.86, 1.38, 0.068);
  beakOpen.visible = false;
  beakGroup.add(beakClosed, beakOpen);

  const eyes = buildEyeRig(H.paper, [[0.52, 1.68]], { radius: 0.075, z: 0.068, seed: 420 });

  puppet.add(body, wingPivot, beakGroup, eyes.group);
  puppet.scale.setScalar(1.08);

  const handle = H.popup(null, null, { node: puppet, height: 2.35, x, z, yaw, sway: 0.28 });

  const setExpr = ({ mouthOpen = false, mood = 'normal', blink = false, wingFlap = 0 } = {}) => {
    beakClosed.visible = !mouthOpen;
    beakOpen.visible = mouthOpen;
    eyes.setMood(mood, blink);
    wingPivot.rotation.z = wingFlap;
  };
  return { handle, puppet, setExpr };
}

/**
 * 3. Piglet Puppet (pre-built left-facing & right-facing multi-layer rigs, NO negative scale!):
 */
function buildPigSide(paper, dir) {
  const s = dir; // -1 = facing left (toward egg), +1 = facing right (walking home)
  const rig = new THREE.Group();

  const body = cutPart((g) => {
    // Trotter legs overlapped smoothly into belly
    P2.draw2.rect(g, -0.62, 0, 0.22, 0.48, 0.08);
    P2.draw2.rect(g, -0.22, 0, 0.22, 0.48, 0.08);
    P2.draw2.rect(g, 0.18, 0, 0.22, 0.48, 0.08);
    P2.draw2.rect(g, 0.52, 0, 0.22, 0.48, 0.08);
    // Chubby barrel body
    P2.draw2.ell(g, -0.05 * s, 0.85, 0.86, 0.64);
    // Round head overlapping body
    P2.draw2.ell(g, 0.58 * s, 1.06, 0.52, 0.48);
    // Floppy ears overlapping head
    P2.draw2.ell(g, 0.34 * s, 1.52, 0.16, 0.24, -0.45 * s);
    P2.draw2.ell(g, 0.72 * s, 1.50, 0.15, 0.22, 0.25 * s);
  }, (P) => {
    P.gradient('#fbd0d6', C.pigPink, 0.22);
    P.felt(0.5);
    P.layer((lg) => {
      lg.fillStyle = C.pigSnout;
      P2.draw2.ell(lg, 0.52 * s, 0.94, 0.18, 0.14); // rosy cheek
      // Hooves
      lg.fillStyle = C.cedarDark;
      for (const lx of [-0.62, -0.22, 0.18, 0.52]) {
        P2.draw2.rect(lg, lx, 0, 0.22, 0.13, 0.04);
      }
    }, C.pigSnout, { shadow: 0.55, lip: 0.6 });
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 5 });
  }, { w: 2.6, h: 2.0, thickness: 0.06, res: 85, seed: dir < 0 ? 501 : 502, paper, name: `pig_body_${dir}`, folds: ['bottom'] });

  // Snout card layer cleanly offset at z = +0.058
  const snout = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.22, 0.24, 0.19);
  }, (P) => {
    P.gradient('#f798a6', C.pigSnout, 0.16);
    P.felt(0.45);
    P.draw((g) => {
      g.fillStyle = C.ink;
      g.beginPath();
      g.ellipse(-0.07, 0.22, 0.038, 0.052, 0, 0, Math.PI * 2);
      g.ellipse(0.07, 0.22, 0.038, 0.052, 0, 0, Math.PI * 2);
      g.fill();
    });
    P.innerShade(C.ink, { alpha: 0.14, blurPx: 3 });
  }, { w: 0.75, h: 0.7, thickness: 0.025, edgeWidth: 0.025, res: 90, seed: 510, paper, name: 'pig_snout' });
  snout.position.set(0.95 * s, 0.78, 0.058);

  // Articulated mouth (closed smile vs open oink!)
  const mouthClosed = cutPart((g) => {
    P2.draw2.rect(g, -0.14, 0.04, 0.28, 0.10, 0.04);
  }, (P) => {
    P.fill(C.pigPink);
    P.draw((g) => {
      g.strokeStyle = C.ink;
      g.lineWidth = 0.035;
      g.beginPath();
      g.arc(0, 0.11, 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    });
  }, { w: 0.5, h: 0.4, thickness: 0.018, edgeWidth: 0.015, res: 90, seed: 515, paper, name: 'pig_mc' });
  mouthClosed.position.set(0.76 * s, 0.72, 0.062);

  const mouthOpen = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.14, 0.14, 0.11);
  }, (P) => { P.fill('#a83a47'); }, { w: 0.5, h: 0.5, thickness: 0.018, edgeWidth: 0.018, res: 90, seed: 516, paper, name: 'pig_mo' });
  mouthOpen.position.set(0.76 * s, 0.68, 0.062);
  mouthOpen.visible = false;

  // Curly tail pivot behind rump (generous box so no clipping)
  const tail = cutPart((g) => {
    P2.draw2.ell(g, -0.06 * s, 0.24, 0.16, 0.16);
    P2.draw2.rect(g, -0.14 * s - (s > 0 ? 0.18 : 0), 0.06, 0.20, 0.14, 0.05);
  }, (P) => P.fill(C.pigSnout), { w: 1.0, h: 0.9, thickness: 0.024, edgeWidth: 0.02, res: 85, seed: 520, paper, name: 'pig_tail' });
  tail.position.set(-0.88 * s, 0.96, 0.045);

  const eyes = buildEyeRig(paper, [[0.46 * s, 1.21], [0.76 * s, 1.20]], { radius: 0.068, z: 0.068, seed: 530 });

  rig.add(body, snout, mouthClosed, mouthOpen, tail, eyes.group);
  return { rig, snout, mouthClosed, mouthOpen, tail, eyes, s };
}

export function createPig(H, { x = 2.75, z = -1.15, yaw = -0.28 } = {}) {
  const root = new THREE.Group();
  const leftSide = buildPigSide(H.paper, -1);
  const rightSide = buildPigSide(H.paper, 1);
  rightSide.rig.visible = false;
  root.add(leftSide.rig, rightSide.rig);
  root.scale.setScalar(1.06);

  const handle = H.popup(null, null, { node: root, height: 1.75, x, z, yaw, sway: 0.24 });

  let facingRight = false;
  const setFacingRight = (r) => {
    facingRight = !!r;
    leftSide.rig.visible = !facingRight;
    rightSide.rig.visible = facingRight;
  };
  const setExpr = ({ mouthOpen = false, mood = 'normal', blink = false, snoutWiggle = 0 } = {}) => {
    const cur = facingRight ? rightSide : leftSide;
    cur.mouthClosed.visible = !mouthOpen;
    cur.mouthOpen.visible = mouthOpen;
    cur.eyes.setMood(mood, blink);
    cur.snout.position.y = 0.78 + snoutWiggle;
  };
  return { handle, root, setFacingRight, setExpr };
}

/**
 * 4. Spotted Puppy Puppet (with left-facing sniff & right-facing walk-home rig):
 */
function buildPuppySide(paper, dir) {
  const s = dir;
  const rig = new THREE.Group();

  const body = cutPart((g) => {
    // 4 chunky puppy paws
    P2.draw2.rect(g, -0.52, 0, 0.2, 0.56, 0.07);
    P2.draw2.rect(g, -0.22, 0, 0.2, 0.56, 0.07);
    P2.draw2.rect(g, 0.16, 0, 0.2, 0.56, 0.07);
    P2.draw2.rect(g, 0.44, 0, 0.2, 0.56, 0.07);
    // Torso
    P2.draw2.ell(g, -0.06 * s, 0.78, 0.66, 0.46, 0.1 * s);
    // Cute puppy head + cheeks + snout bump
    P2.draw2.ell(g, 0.46 * s, 1.18, 0.46, 0.42);
    P2.draw2.ell(g, 0.80 * s, 1.06, 0.24, 0.18);
  }, (P) => {
    P.gradient('#fffbf2', C.puppyCream, 0.22);
    P.felt(0.48);
    // Chocolate spots & red cozy ribbon collar
    P.layer((lg) => {
      lg.fillStyle = C.puppySpot;
      P2.draw2.ell(lg, -0.24 * s, 0.88, 0.22, 0.16, 0.4);
      P2.draw2.ell(lg, 0.08 * s, 0.68, 0.14, 0.12);
      P2.draw2.ell(lg, 0.34 * s, 1.24, 0.19, 0.17);
      // Black puppy nose button
      lg.fillStyle = C.ink;
      P2.draw2.ell(lg, 0.96 * s, 1.11, 0.09, 0.07);
    }, C.puppySpot, { shadow: 0.6, lip: 0.7 });
    P.layer((lg) => {
      lg.fillStyle = C.roosterComb;
      P2.draw2.rect(lg, 0.18 * s - 0.22, 0.9, 0.44, 0.11, 0.05);
    }, C.roosterComb, { shadow: 0.55, lip: 0.65 });
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 5 });
  }, { w: 2.6, h: 1.9, thickness: 0.06, res: 85, seed: dir < 0 ? 601 : 602, paper, name: `puppy_body_${dir}`, folds: ['bottom'] });

  // Articulated floppy ear card (spaced >= 0.032 clear of body front face +0.030)
  const ear = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.34, 0.17, 0.28, -0.18 * s);
  }, (P) => {
    P.gradient('#7d5439', C.puppySpot, 0.15);
    P.felt(0.5);
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 3 });
  }, { w: 0.95, h: 1.1, thickness: 0.024, edgeWidth: 0.025, res: 85, seed: 610, paper, name: 'puppy_ear' });
  ear.position.y = -0.47;
  const earPivot = new THREE.Group();
  earPivot.position.set(0.22 * s, 1.38, 0.068);
  earPivot.add(ear);

  // Articulated wagging tail behind (clear behind body back face -0.030)
  const tail = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.24, 0.11, 0.26, -0.3 * s);
  }, (P) => P.fill(C.puppySpot), { w: 0.6, h: 0.7, thickness: 0.024, edgeWidth: 0.02, res: 85, seed: 615, paper, name: 'puppy_tail' });
  tail.position.y = -0.06;
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.72 * s, 0.88, -0.062);
  tailPivot.add(tail);

  // Articulated bark/pant mouth card (spaced >= 0.03 clear of body front)
  const mouthOpen = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.12, 0.12, 0.10);
  }, (P) => {
    P.fill('#8f2e2e');
    P.layer((lg) => {
      lg.fillStyle = '#f28b98';
      P2.draw2.ell(lg, 0, 0.08, 0.07, 0.06);
    }, '#f28b98', { shadow: 0.3, lip: 0.4 });
  }, { w: 0.5, h: 0.45, thickness: 0.018, edgeWidth: 0.015, res: 90, seed: 620, paper, name: 'puppy_mo' });
  mouthOpen.position.set(0.76 * s, 0.90, 0.072);
  mouthOpen.visible = false;

  // Eye cutouts spaced >= 0.03 above ear & head cards (body +0.030, ear front +0.080, eye center +0.105)
  const eyes = buildEyeRig(H_PAPER_PROXY(paper), [[0.34 * s, 1.24], [0.64 * s, 1.24]], { radius: 0.072, z: 0.105, seed: 630 });

  rig.add(body, earPivot, tailPivot, mouthOpen, eyes.group);
  return { rig, earPivot, tailPivot, mouthOpen, eyes };
}

function H_PAPER_PROXY(paper) { return paper; }

export function createPuppy(H, { x = 1.85, z = 1.9, yaw = -0.36 } = {}) {
  const root = new THREE.Group();
  const leftSide = buildPuppySide(H.paper, -1);
  const rightSide = buildPuppySide(H.paper, 1);
  rightSide.rig.visible = false;
  root.add(leftSide.rig, rightSide.rig);
  root.scale.setScalar(1.06);

  const handle = H.popup(null, null, { node: root, height: 1.75, x, z, yaw, sway: 0.25 });

  let facingRight = false;
  const setFacingRight = (r) => {
    facingRight = !!r;
    leftSide.rig.visible = !facingRight;
    rightSide.rig.visible = facingRight;
  };
  const setExpr = ({ mouthOpen = false, mood = 'normal', blink = false, wag = 0, earLift = 0 } = {}) => {
    const cur = facingRight ? rightSide : leftSide;
    cur.mouthOpen.visible = mouthOpen;
    cur.eyes.setMood(mood, blink);
    cur.tailPivot.rotation.z = wag;
    cur.earPivot.rotation.z = earLift;
  };
  return { handle, root, setFacingRight, setExpr };
}

/**
 * 5. Baby Duckling Puppet (multi-layer eyes + hinged wing + open/closed orange beak):
 */
export function createDuckling(H, { x = 0, z = 0.22, yaw = 0.14 } = {}) {
  const puppet = new THREE.Group();

  const body = cutPart((g) => {
    P2.draw2.rect(g, -0.22, 0, 0.11, 0.34, 0.04);
    P2.draw2.rect(g, 0.08, 0, 0.11, 0.34, 0.04);
    P2.draw2.rect(g, -0.26, 0, 0.24, 0.09, 0.03);
    P2.draw2.rect(g, 0.04, 0, 0.24, 0.09, 0.03);
    P2.draw2.ell(g, -0.02, 0.62, 0.46, 0.38);
    P2.draw2.ell(g, 0.14, 1.06, 0.34, 0.32);
    // Cute tuft of down feathers on top
    P2.draw2.ell(g, 0.05, 1.38, 0.12, 0.14, -0.4);
  }, (P) => {
    P.gradient('#fff08a', C.duckGold, 0.22);
    P.felt(0.45);
    P.layer((lg) => {
      lg.fillStyle = C.duckBeak;
      P2.draw2.rect(lg, -0.22, 0, 0.11, 0.32, 0.04);
      P2.draw2.rect(lg, 0.08, 0, 0.11, 0.32, 0.04);
      P2.draw2.rect(lg, -0.26, 0, 0.24, 0.09, 0.03);
      P2.draw2.rect(lg, 0.04, 0, 0.24, 0.09, 0.03);
      lg.fillStyle = '#f28c74';
      P2.draw2.ell(lg, 0.28, 0.98, 0.11, 0.08);
    }, C.duckBeak, { shadow: 0.45, lip: 0.6 });
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
  }, { w: 1.6, h: 1.8, thickness: 0.055, res: 90, seed: 701, paper: H.paper, name: 'duckling_body', folds: ['bottom'] });

  // Little flapping wing layer at z = +0.054
  const wing = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.16, 0.24, 0.16, 0.25);
  }, (P) => {
    P.gradient('#ffe36e', '#e5b232', 0.18);
    P.felt(0.45);
    P.innerShade(C.ink, { alpha: 0.15, blurPx: 3 });
  }, { w: 0.7, h: 0.6, thickness: 0.024, edgeWidth: 0.025, res: 90, seed: 705, paper: H.paper, name: 'duckling_wing' });
  wing.position.y = -0.16;
  const wingPivot = new THREE.Group();
  wingPivot.position.set(-0.08, 0.66, 0.054);
  wingPivot.add(wing);

  // Open vs closed tiny orange duckling beak (one connected overlapping die-cut)
  const beakClosed = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.14, 0.18, 0.08);
  }, (P) => P.fill(C.duckBeak), { w: 0.95, h: 0.65, thickness: 0.018, edgeWidth: 0.015, res: 95, seed: 710, paper: H.paper, name: 'duckling_bc' });
  beakClosed.position.set(0.48, 0.90, 0.064);

  const beakOpen = cutPart((g) => {
    P2.draw2.ell(g, -0.12, 0.18, 0.09, 0.09);
    P2.draw2.poly(g, [[-0.16, 0.15], [0.18, 0.28], [-0.10, 0.28]]);
    P2.draw2.poly(g, [[-0.16, 0.21], [0.15, 0.06], [-0.10, 0.08]]);
  }, (P) => {
    P.fill('#bf4234');
    P.layer((lg) => {
      lg.fillStyle = C.duckBeak;
      P2.draw2.poly(lg, [[-0.16, 0.15], [0.18, 0.28], [-0.10, 0.28]]);
      P2.draw2.poly(lg, [[-0.16, 0.21], [0.15, 0.06], [-0.10, 0.08]]);
    }, C.duckBeak, { shadow: 0.3, lip: 0.4 });
  }, { w: 0.95, h: 0.7, thickness: 0.018, edgeWidth: 0.015, res: 95, seed: 711, paper: H.paper, name: 'duckling_bo' });
  beakOpen.position.set(0.48, 0.86, 0.064);
  beakOpen.visible = false;

  const eyes = buildEyeRig(H.paper, [[0.24, 1.12]], { radius: 0.064, z: 0.066, seed: 720 });

  puppet.add(body, wingPivot, beakClosed, beakOpen, eyes.group);
  puppet.scale.setScalar(1.08);

  const handle = H.popup(null, null, { node: puppet, height: 1.5, x, z, yaw, sway: 0.26 });

  const setExpr = ({ mouthOpen = false, mood = 'happy', blink = false, wingFlap = 0 } = {}) => {
    beakClosed.visible = !mouthOpen;
    beakOpen.visible = mouthOpen;
    eyes.setMood(mood, blink);
    wingPivot.rotation.z = wingFlap;
  };
  return { handle, puppet, setExpr };
}

// Wait fix small typo variable `paper` -> `H.paper` inside duckling beakClosed above (let's pass `H.paper`!)

/**
 * 6. Mama Duck Puppet waiting at the wooden house porch overlooking the pond:
 */
export function createMamaDuck(H, { x = 13.6, z = -3.0, yaw = -0.35 } = {}) {
  const puppet = new THREE.Group();

  const body = cutPart((g) => {
    P2.draw2.rect(g, -0.32, 0, 0.14, 0.45, 0.05);
    P2.draw2.rect(g, 0.14, 0, 0.14, 0.45, 0.05);
    P2.draw2.ell(g, 0.05, 0.86, 0.72, 0.55);
    P2.draw2.ell(g, -0.26, 1.56, 0.36, 0.36);
    P2.draw2.rect(g, -0.24, 1.18, 0.3, 0.38, 0.12);
  }, (P) => {
    P.gradient('#fffdf7', C.mamaCream, 0.18);
    P.felt(0.5);
    // Warm apron/kerchief scarf in terracotta-gold
    P.layer((lg) => {
      lg.fillStyle = '#e89068';
      P2.draw2.ell(lg, -0.05, 0.94, 0.48, 0.36);
      P2.draw2.poly(lg, [[-0.45, 1.32], [-0.08, 1.28], [-0.26, 1.06]]);
      // Beak
      lg.fillStyle = C.duckBeak;
      P2.draw2.ell(lg, -0.62, 1.50, 0.24, 0.10);
      // Feet
      P2.draw2.rect(lg, -0.32, 0, 0.14, 0.42, 0.04);
      P2.draw2.rect(lg, 0.14, 0, 0.14, 0.42, 0.04);
    }, '#e89068', { shadow: 0.6, lip: 0.65 });
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 5 });
  }, { w: 2.3, h: 2.3, thickness: 0.06, res: 85, seed: 801, paper: H.paper, name: 'mama_body', folds: ['bottom'] });

  const wing = cutPart((g) => {
    P2.draw2.ell(g, 0, 0.26, 0.38, 0.24, -0.22);
  }, (P) => {
    P.gradient('#fdf2da', '#e5d3b0', 0.16);
    P.felt(0.48);
    P.innerShade(C.ink, { alpha: 0.16, blurPx: 4 });
  }, { w: 1.0, h: 0.85, thickness: 0.028, edgeWidth: 0.025, res: 85, seed: 805, paper: H.paper, name: 'mama_wing' });
  wing.position.y = -0.26;
  const wingPivot = new THREE.Group();
  wingPivot.position.set(0.08, 0.96, 0.056);
  wingPivot.add(wing);

  const eyes = buildEyeRig(H.paper, [[-0.36, 1.62]], { radius: 0.068, z: 0.068, seed: 810 });

  puppet.add(body, wingPivot, eyes.group);
  puppet.scale.setScalar(1.06);

  const handle = H.popup(null, null, { node: puppet, height: 2.1, x, z, yaw, sway: 0.2 });

  const setExpr = ({ mood = 'happy', blink = false, wingWave = 0 } = {}) => {
    eyes.setMood(mood, blink);
    wingPivot.rotation.z = wingWave;
  };
  return { handle, puppet, setExpr };
}
