// Episode 2 v2 Identity & Stage: "Vườn Táo & Khu Vườn Hoa Bậc Thang Nắng Chiều"
// Anti-clone terracotta/apricot/sage palette, terraced stone garden step, layered apple tree with cutout fruit,
// wooden floral archway, hanging sun & leaf bunting, fragrance ribbons, magic sparkle bursts, and level botanical UI.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, imageCard } from 'papercraft/lib/paperkit-3d.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';

export const EP2_V2_PALETTE = {
  stock: '#f9f1e2',
  ground: '#ebd6b7',
  peachSky: '#f9e2c7',
  apricot: '#f3c49b',
  terracotta: '#c86d51',
  terracottaLight: '#dca083',
  oliveDeep: '#5c7a4a',
  sageGreen: '#8aa372',
  sunGold: '#f2b830',
  lavender: '#9b86bd',
  blushPink: '#e89eb0',
  woodMid: '#9a6b48',
  woodDark: '#694228',
  ink: '#362317',
};

const C = EP2_V2_PALETTE;

export const EP2_V2_DAY_LIGHT = {
  key: '#ffe5be',
  keyIntensity: 2.75,
  keyDir: [-0.78, 0.90, 0.56],
  fill: '#f5dec9',
  fillIntensity: 1.0,
  fillDir: [0.44, 0.54, 1.0],
  sky: '#fff1db',
  ground: '#c7a483',
  skyIntensity: 0.54,
  leak: '#a36544',
  softness: 0.28,
  maxPenumbra: 1.32,
  shadowExtent: 48,
  distance: 98,
  mapSize: 4096,
};

export const EP2_V2_DAY_LENS = {
  focusBand: 0.36,
  ramp: 0.34,
  maxBlur: 14,
  nearGain: 1.4,
  farGain: 1.0,
  depthWeight: 0.8,
  taps: 36,
  highlightBoost: 0.28,
  falloff: 0.09,
  falloffTint: 0.06,
  edgeLine: 0.24,
  edgeLineColor: '#bfa184',
  edgeLinePx: 1.0,
  ao: 1.02,
  aoRadius: 1.45,
  aoBias: 0.08,
  aoTint: '#5e351e',
  exposure: 0.87,
  tint: [1.02, 0.99, 0.97],
  saturation: 0.96,
  contrast: 1.1,
  greenDesat: 0.16,
  shadowTint: '#422618',
  shadowLift: 0.045,
  haze: '#ebd0b0',
  hazeStart: 30,
  hazeEnd: 88,
  hazeAmount: 0.28,
  vignette: 0.04,
  vignetteColor: '#382115',
  grain: 0.008,
  grainSize: 1.25,
  chroma: 0.42,
  sharpen: 0.26,
};

export const EP2_V2_MOODS = {
  goldenSunset: {
    key: '#ffc68c',
    ki: 2.85,
    dir: [-0.86, 0.54, 0.52],
    fill: '#d9c6db',
    fi: 0.95,
    sky: '#ffe2c2',
    skyG: '#9e7c6d',
    si: 0.54,
    leak: '#94563d',
    wrap: 0.34,
    glow: 0.8,
    lamp: 2.0,
    post: {
      exposure: 0.88,
      tint: [1.03, 0.985, 0.97],
      saturation: 0.98,
      contrast: 1.11,
      haze: '#e5bea0',
      hazeStart: 28,
      hazeEnd: 84,
      hazeAmount: 0.34,
      vignette: 0.06,
      vignetteColor: '#301c16',
    },
  },
  gardenDusk: {
    key: '#f5b39c',
    ki: 2.25,
    dir: [-0.82, 0.50, 0.54],
    fill: '#978bbd',
    fi: 1.08,
    sky: '#bdaed9',
    skyG: '#675882',
    si: 0.82,
    leak: '#695385',
    wrap: 0.38,
    glow: 1.25,
    lamp: 4.5,
    post: {
      exposure: 0.94,
      tint: [1.01, 0.98, 1.01],
      saturation: 0.94,
      contrast: 1.1,
      haze: '#bc99b0',
      hazeStart: 24,
      hazeEnd: 76,
      hazeAmount: 0.42,
      vignette: 0.1,
      vignetteColor: '#1f1833',
      shadowTint: '#2b2654',
      shadowLift: 0.05,
    },
  },
  bedtimeNight: {
    key: '#c4d4fb',
    ki: 1.65,
    dir: [-0.72, 0.76, 0.56],
    fill: '#8fa2d9',
    fi: 0.96,
    sky: '#5d71b5',
    skyG: '#363b5e',
    si: 0.88,
    leak: '#3a4a85',
    wrap: 0.44,
    glow: 1.5,
    lamp: 6.0,
    post: {
      exposure: 0.95,
      tint: [0.99, 0.99, 1.03],
      saturation: 0.94,
      contrast: 1.08,
      haze: '#2b386b',
      hazeStart: 20,
      hazeEnd: 68,
      hazeAmount: 0.56,
      vignette: 0.12,
      vignetteColor: '#151836',
      shadowTint: '#252f63',
      shadowLift: 0.055,
    },
  },
  goodnight: {
    key: '#9eb4e8',
    ki: 1.05,
    dir: [-0.72, 0.76, 0.56],
    fill: '#6e82bd',
    fi: 0.65,
    sky: '#41528c',
    skyG: '#242742',
    si: 0.65,
    leak: '#273466',
    wrap: 0.46,
    glow: 1.2,
    lamp: 3.5,
    post: {
      exposure: 0.64,
      tint: [0.98, 0.98, 1.04],
      saturation: 0.88,
      contrast: 1.06,
      haze: '#19224a',
      hazeStart: 18,
      hazeEnd: 62,
      hazeAmount: 0.68,
      vignette: 0.17,
      vignetteColor: '#0c1026',
      shadowTint: '#182047',
      shadowLift: 0.04,
    },
  },
};

export function applyEp2V2Lighting(H, t) {
  if (t < 118) {
    H.mixMood('day', 'day', 0);
  } else if (t < 148) {
    H.mixMood('day', 'goldenSunset', smootherstep(118, 146, t));
  } else if (t < 162) {
    H.mixMood('goldenSunset', 'gardenDusk', smootherstep(148, 161, t));
  } else if (t < 170.5) {
    H.mixMood('gardenDusk', 'bedtimeNight', smootherstep(162, 168.5, t));
  } else {
    H.mixMood('bedtimeNight', 'goodnight', smootherstep(170.5, 175.0, t));
  }
}

export const ORCHARD_WALK = P2.pathLine([
  [-9.5, 2.2],
  [-4.4, 0.4],
  [-0.2, -0.5],
  [3.6, -0.5],
  [8.4, 0.8],
], { step: 0.45 });

export function paintTerracedGround(H) {
  H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts }) => {
    // Warm sunlit apricot-sandstone botanical base (distinct from Ep2 green meadow!)
    washes([C.peachSky, '#efd6b4', '#e3c094', C.apricot, '#ecd5b5']);

    // Lower Orchard Clearing (left side around Apple Tree)
    const orchardPts = Array.from({ length: 30 }, (_, i) => {
      const a = (i / 30) * Math.PI * 2;
      const w = 1 + 0.08 * Math.sin(a * 3);
      return [-5.2 + Math.cos(a) * 4.8 * w, -0.6 + Math.sin(a) * 3.8 * w];
    });
    torn(orchardPts, '#dfca9f', 'rgba(255,244,220,0.65)');

    // Elevated Botanical Flower Terrace on the Right (warm terracotta-rimmed soil & golden-sage bed)
    const flowerTerrace = [
      [1.2, -6.8], [13.5, -7.2], [15.5, 5.2], [1.4, 4.6],
      [0.4, 1.4], [0.5, -2.8],
    ];
    torn(flowerTerrace, '#dfc398', 'rgba(255,242,216,0.75)');

    // Terracotta-lined garden walkway running through wooden arch between orchard & flowers
    torn(bandOf(ORCHARD_WALK.pts, 1.45), '#d49879', 'rgba(255,238,214,0.4)');
    torn(bandOf(ORCHARD_WALK.pts, 1.05), '#f7e5c6', 'rgba(255,248,232,0.8)');

    // Stepping terracotta flagstones along the garden path
    for (let i = 1; i < ORCHARD_WALK.pts.length - 1; i += 2) {
      const [px, pz] = ORCHARD_WALK.pts[i];
      g.fillStyle = P2.rgba(C.terracotta, 0.34);
      g.beginPath();
      g.ellipse(X(px), Z(pz), 0.35 * ppu, 0.24 * ppu, 0.2, 0, Math.PI * 2);
      g.fill();
    }

    // Botanical terracotta dust & dry clover flecks
    drifts((x, y) => {
      g.fillStyle = rnd() < 0.6 ? P2.rgba('#b58958', 0.45) : P2.rgba(C.sunGold, 0.48);
      g.beginPath();
      g.arc(x, y, 1.5 + rnd() * 1.1, 0, Math.PI * 2);
      g.fill();
    }, { n: 7500 });
  });
}

/**
 * Large 3D Layered Botanical Apple Tree with Protruding Low Branch + Cutout Red Apples!
 */
export function createAppleTreeStage(H, cuts, { x = -5.8, z = -2.6 } = {}) {
  const root = new THREE.Group();
  const rnd = P2.rng(4101);
  const fPts = H.cardOpts(x, z);

  // Back deep-olive canopy + gnarled trunk layer (z = -0.35)
  const backPts = P2.roughen(P2.shape.radial(rnd, {
    cx: 0, cy: 4.35, rx: 2.85, ry: 2.25, lobes: 9, depth: 0.16, stalk: { w: 1.05, base: 0 },
  }), rnd).map(([px, py]) => [px, py < 0.02 ? 0 : py]);

  const paintBack = (P) => {
    P.gradient('#4e6b3d', '#3a542d', 0.22);
    P.felt(0.55);
    P.layer((lg) => {
      lg.fillStyle = C.woodDark;
      P2.fillLimb(lg, 0, 0, 0.05, 1.6, 0, 3.6, 1.05, 0.45);
    }, C.woodDark, { shadow: 0.7, lip: 0.6 });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 8 });
  };
  const backCard = makeCard(backPts, { paper: H.paper, paint: paintBack, thickness: 0.08, edgeWidth: 0.06, seed: 4102, ...fPts });
  backCard.position.z = -0.26;

  // Front sage-olive canopy with explicit low climbable branch jutting right (toward x = +2.4, y = 1.65)!
  const frontPts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -0.45, 0, 0.9, 3.2, 0.12);
    // Low sturdy horizontal climb branch extending to x = +2.35 at y = 1.60!
    P2.draw2.rect(g, 0.2, 1.48, 2.2, 0.42, 0.18);
    // Chunky multi-lobe crown
    P2.draw2.ell(g, 0, 4.1, 2.45, 1.85);
    P2.draw2.ell(g, -1.65, 3.45, 1.15, 0.95);
    P2.draw2.ell(g, 1.65, 3.55, 1.25, 1.05);
    P2.draw2.ell(g, 0, 5.25, 1.45, 0.95);
  }, { w: 6.2, h: 6.8, res: 70, name: 'apple_tree_main' });

  const paintFront = (P) => {
    P.gradient(C.sageGreen, C.oliveDeep, 0.24);
    P.felt(0.55);
    P.layer((lg) => {
      lg.fillStyle = C.woodMid;
      P2.fillLimb(lg, 0, 0, -0.04, 1.5, 0, 3.25, 0.9, 0.36);
      // Warm sunlit bark on the low climbable branch!
      P2.fillLimb(lg, 0.15, 1.68, 1.2, 1.64, 2.28, 1.72, 0.42, 0.28);
      lg.fillStyle = C.sageGreen;
      P2.fillLeaf(lg, 2.25, 1.72, 0.55, 0.45, 0.32);
      P2.fillLeaf(lg, 1.95, 1.84, 0.48, 1.05, 0.3);
    }, C.woodMid, { shadow: 0.75, lip: 0.7 });
    P.layer((lg) => {
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + P.r() * 0.3;
        const rad = 0.5 + P.r() * 1.45;
        lg.fillStyle = i % 3 === 0 ? C.oliveDeep : '#a3bd88';
        P2.fillLeaf(lg, Math.cos(ang) * rad, 4.15 + Math.sin(ang) * rad * 0.72, 0.75, ang + 0.3, 0.34);
      }
    }, C.sageGreen, { shadow: 0.75, lip: 0.75 });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 7 });
  };
  const frontCard = makeCard(frontPts, { paper: H.paper, paint: paintFront, thickness: 0.08, edgeWidth: 0.06, folds: ['bottom'], back: 'mirror', seed: 4105, ...fPts });

  // Hanging red apples from ep2_sheet.png cutouts!
  const appleOffsets = [
    [-1.4, 3.85, 0.12], [-0.4, 4.75, 0.12], [0.85, 4.35, 0.12],
    [1.65, 3.45, 0.12], [1.95, 1.38, 0.12], [-0.85, 3.15, 0.12], [0.25, 3.35, 0.12],
  ];
  const apples = appleOffsets.map(([ax, ay, az], idx) => {
    const am = imageCard(cuts.apple, {
      height: 0.62, paper: H.paper, thickness: 0.03, back: 'mirror', contact: 0, tooth: 0.2, rim: 0, alphaTest: 0.4,
    });
    am.position.set(ax, ay - 0.58, az);
    const pv = new THREE.Group();
    pv.position.set(ax * 0, ay, 0); // pivot around top stem!
    pv.position.set(ax, ay, az);
    am.position.set(0, -0.56, 0);
    pv.add(am);
    return { pivot: pv, phase: idx * 0.9 };
  });

  root.add(backCard, frontCard, ...apples.map((a) => a.pivot));
  const handle = H.popup(null, null, { node: root, height: 6.2, x, z, yaw: 0.08, sway: 0.22 });

  const update = (t, shake = 0) => {
    root.rotation.z = shake;
    for (const a of apples) {
      a.pivot.rotation.z = Math.sin(t * 2.2 + a.phase) * 0.06 + shake * 1.4;
    }
  };
  return { handle, update, lowBranchWorld: [x + 2.35, 1.72, z] };
}

/**
 * Terracotta Retaining Edge & Wooden Botanical Garden Archway connecting orchard -> flower terrace.
 */
export function buildBotanicalGardenStage(H, cuts) {
  const rnd = P2.rng(4202);
  const sceneryHinges = [];
  const track = (h) => { sceneryHinges.push(h); return h; };

  // 1. Soft apricot-terracotta rolling terraced hills in background (never bare horizon)
  const hillConfigs = [
    { x: -13, z: -16.8, w: 17, h: 6.4, col: '#95ab7e' },
    { x: 1.0, z: -18.4, w: 20, h: 7.2, col: '#8aa372' },
    { x: 15.0, z: -17.0, w: 18, h: 6.6, col: '#94ab7d' },
  ];
  for (const hc of hillConfigs) {
    const layers = [0, 1, 2].map((k) => {
      const col = P2.shade(hc.col, -0.07 + k * 0.1);
      const pts = P2.roughen(P2.shape.hill(rnd, { w: hc.w * (1 - k * 0.14), h: hc.h * (1 - k * 0.2), bumps: 3 }), rnd);
      const paint = (P) => {
        P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.1), 0.1);
        P.felt(0.5);
        P.innerShade(C.ink, { alpha: 0.16, blurPx: 8 });
      };
      return { pts, paint, d: k * 0.7 };
    });
    H.stack(hc.x, hc.z, layers, { yaw: 0, sway: 0.05 }).forEach(track);
  }

  // 2. Monumental Layered Apple Tree on left-center
  const appleTree = createAppleTreeStage(H, cuts, { x: -5.8, z: -2.6 });
  track(appleTree.handle);

  // 3. Wooden Floral Archway Gate (2 pillars + top floral lintel, zero floor bar across path)
  const archOpts = H.cardOpts(0.2, -0.6);
  const archRoot = new THREE.Group();
  const pillarPts = P2.shape.roundedRect(0.38, 3.65, 0.06);
  const pillarPaint = (P) => {
    P.gradient(C.woodMid, C.woodDark, 0.16);
    P.felt(0.55);
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 5 });
  };
  const pillarL = makeCard(pillarPts, { paper: H.paper, paint: pillarPaint, thickness: 0.06, edgeWidth: 0.05, back: 'mirror', seed: 4210, ...archOpts });
  pillarL.position.set(-1.56, 0, 0);
  const pillarR = makeCard(pillarPts, { paper: H.paper, paint: pillarPaint, thickness: 0.06, edgeWidth: 0.05, back: 'mirror', seed: 4211, ...archOpts });
  pillarR.position.set(1.56, 0, 0);

  const lintelPts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -2.05, 0, 4.1, 0.44, 0.14);
    P2.draw2.ell(g, 0, 0.55, 1.65, 0.55);
  }, { w: 4.8, h: 1.5, res: 70, name: 'floral_arch_lintel' });
  const lintelPaint = (P) => {
    P.gradient(C.woodMid, C.woodDark, 0.16);
    P.felt(0.55);
    P.layer((lg) => {
      lg.fillStyle = C.sageGreen;
      P2.fillLeaf(lg, -1.45, 0.16, 0.75, 0.32, 0.32);
      P2.fillLeaf(lg, 1.45, 0.16, 0.75, Math.PI - 0.32, 0.32);
      lg.fillStyle = C.blushPink;
      P2.motif.flower(lg, -1.35, 0.25, 0.24, C.blushPink, C.sunGold);
      P2.motif.flower(lg, 0.0, 0.52, 0.26, C.lavender, C.sunGold);
      P2.motif.flower(lg, 1.35, 0.25, 0.24, C.blushPink, C.sunGold);
    }, C.sageGreen, { shadow: 0.65, lip: 0.7 });
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 6 });
  };
  const lintelCard = makeCard(lintelPts, { paper: H.paper, paint: lintelPaint, thickness: 0.06, edgeWidth: 0.05, back: 'mirror', seed: 4212, ...archOpts });
  lintelCard.position.set(0, 3.45, 0.032);
  archRoot.add(pillarL, pillarR, lintelCard);
  track(H.popup(null, null, { node: archRoot, height: 4.5, x: 0.2, z: -0.6, yaw: 0.12, sway: 0.12 }));

  // 4. Cutout Sunflowers & Pink-Purple Botanical Flowers blooming across right terrace!
  const sunflowers = [
    [2.35, -2.5, 1.95, 0.08], [5.35, -3.2, 2.15, -0.1], [8.8, -2.3, 2.0, 0.12],
    [11.0, -1.0, 1.9, -0.08], [7.8, 2.4, 1.75, 0.05],
  ];
  for (const [fx, fz, fh, fyaw] of sunflowers) {
    const sm = imageCard(cuts.sunflower, {
      height: fh, paper: H.paper, thickness: 0.04, back: 'mirror', contact: 0.12, tooth: 0.22, rim: 0, alphaTest: 0.4,
    });
    track(H.popup(null, null, { node: sm, height: fh, x: fx, z: fz, yaw: fyaw, sway: 0.65 }));
  }

  const clusters = [
    [2.6, -1.6, 1.35, 0.12], [5.1, -1.2, 1.45, -0.1], [7.2, 0.6, 1.4, 0.06],
    [9.6, 1.6, 1.5, -0.08], [4.4, 2.5, 1.35, 0.15], [11.6, 2.0, 1.38, -0.12],
    [-8.8, 1.6, 1.3, 0.1], [-10.2, -3.5, 1.35, 0.08],
  ];
  for (const [cx, cz, ch, cyaw] of clusters) {
    const cm = imageCard(cuts.flower_cluster, {
      height: ch, paper: H.paper, thickness: 0.04, back: 'mirror', contact: 0.12, tooth: 0.22, rim: 0, alphaTest: 0.4,
    });
    track(H.popup(null, null, { node: cm, height: ch, x: cx, z: cz, yaw: cyaw, sway: 0.72 }));
  }

  // Backdrop botanical olive garden trees framing far border
  const bgTrees = [[-11.8, -8.5], [-2.5, -10.4], [5.8, -10.8], [13.2, -8.2], [14.2, -1.8]];
  for (const [tx, tz] of bgTrees) {
    const h = 5.4 + rnd() * 1.4, w = h * 0.75;
    const pts = P2.roughen(P2.shape.radial(rnd, { cx: 0, cy: h * 0.62, rx: w * 0.45, ry: h * 0.34, lobes: 8, depth: 0.16, stalk: { w: w * 0.2, base: 0 } }), rnd)
      .map(([px, py]) => [px, py < 0.02 ? 0 : py]);
    const paint = (P) => {
      P.gradient(C.sageGreen, C.oliveDeep, 0.25);
      P.felt(0.55);
      P.layer((lg) => { lg.fillStyle = C.woodDark; P2.fillLimb(lg, 0, 0, 0, h * 0.3, 0, h * 0.54, w * 0.16, w * 0.06); }, C.woodDark, { shadow: 0.7, lip: 0.6 });
      P.layer((lg) => {
        for (let i = 0; i < 4; i++) P2.motif.flower(lg, (P.r() - 0.5) * w * 0.45, h * (0.52 + P.r() * 0.26), w * 0.055, C.blushPink, C.sunGold);
      }, C.blushPink, { shadow: 0.5, lip: 0.6 });
      P.innerShade(C.ink, { alpha: 0.2, blurPx: 7 });
    };
    track(H.popup(pts, paint, { x: tx, z: tz, cross: true, sway: 0.5 }));
  }

  // Foreground sage/terracotta botanical tufts along bottom edge for miniature tilt-shift framing
  for (let fx = -11; fx <= 13; fx += 3.2) {
    const fz = 7.8 + (rnd() - 0.5) * 1.2;
    const pts = P2.shape.mound(rnd, { w: 2.5, h: 0.95, lobes: 5, depth: 0.3 });
    const paint = (P) => {
      P.gradient('#a4b888', C.oliveDeep, 0.2);
      P.felt(0.45);
      P.layer((lg) => { P2.motif.flower(lg, -0.35, 0.48, 0.16, C.blushPink, C.sunGold); P2.motif.flower(lg, 0.35, 0.44, 0.16, C.lavender, C.sunGold); }, C.blushPink, { shadow: 0.5, lip: 0.6 });
      P.innerShade(C.ink, { alpha: 0.16, blurPx: 4 });
    };
    track(H.popup(pts, paint, { x: fx, z: fz, scale: 1.0 + rnd() * 0.2, sway: 0.6 }));
  }

  // 5. Magic Sparkle Starburst, Scent Fragrance Waves & Music Notes
  const magicSpark = createMagicSparkle(H);
  H.scene.add(magicSpark.group);

  const scentWaves = createScentWaves(H);
  H.scene.add(scentWaves.group);

  const musicNotes = createMusicNotes(H);
  H.scene.add(musicNotes.group);

  return { sceneryHinges, appleTree, magicSpark, scentWaves, musicNotes };
}

function createMagicSparkle(H) {
  const root = new THREE.Group();
  const sPts = P2.shape.radial(P2.rng(4401), { cx: 0, cy: 0.25, rx: 0.25, ry: 0.25, lobes: 6, depth: 0.48, spiky: true, n: 48 });
  const stars = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * Math.PI * 2;
    const card = makeCard(sPts, {
      paper: H.paper, paint: (P) => P.fill(i % 2 ? '#ffe57a' : '#fff7d4'),
      thickness: 0.025, edgeWidth: 0.02, folds: [], back: 'mirror', seed: 4410 + i,
    });
    root.add(card);
    return { card, ang: a };
  });
  root.visible = false;
  const setBurst = (pos, strength = 0) => {
    root.visible = strength > 0.02;
    if (!root.visible) return;
    root.position.set(pos[0], pos[1], pos[2]);
    stars.forEach((st, i) => {
      const rad = 0.35 + strength * 0.95;
      st.card.position.set(Math.cos(st.ang + strength * 1.4) * rad, Math.sin(st.ang + strength * 1.4) * rad, (i % 3) * 0.04);
      st.card.scale.setScalar((0.5 + 0.85 * Math.sin(strength * Math.PI)) * (i % 2 ? 1.0 : 0.75));
      st.card.rotation.z = strength * 2.5 + i;
    });
  };
  return { group: root, setBurst };
}

function createScentWaves(H) {
  const root = new THREE.Group();
  const puffPts = P2.shape.fromDrawing((g) => {
    P2.draw2.ell(g, 0, 0.2, 0.28, 0.16);
    P2.draw2.ell(g, 0.22, 0.28, 0.2, 0.13);
  }, { w: 1.0, h: 0.8, res: 70, name: 'scent_ribbon' });
  const motes = Array.from({ length: 8 }, (_, i) => {
    const m = makeCard(puffPts, {
      paper: H.paper,
      paint: (P) => P.fill(i % 2 ? '#fff4c7' : '#f7d8df'),
      thickness: 0.02, edgeWidth: 0.015, folds: [], back: 'mirror', seed: 4510 + i,
    });
    root.add(m);
    return { m, phase: i * 0.8 };
  });
  root.visible = false;
  const update = (center, t, amt = 0) => {
    root.visible = amt > 0.03;
    if (!root.visible) return;
    motes.forEach((o, i) => {
      const cyc = ((t * 0.55 + o.phase) % 1);
      o.m.position.set(center[0] + Math.sin(cyc * Math.PI * 2 + i) * 0.85, center[1] + cyc * 1.9, center[2] + (i % 2 ? 0.2 : -0.1));
      o.m.scale.setScalar(amt * (0.45 + 0.55 * Math.sin(cyc * Math.PI)));
    });
  };
  return { group: root, update };
}

function createMusicNotes(H) {
  const root = new THREE.Group();
  const notePts = P2.shape.fromDrawing((g) => {
    P2.draw2.ell(g, -0.08, 0.14, 0.14, 0.11);
    P2.draw2.rect(g, 0.01, 0.12, 0.08, 0.44, 0.02);
    P2.draw2.poly(g, [[0.03, 0.54], [0.28, 0.44], [0.26, 0.34], [0.03, 0.44]]);
  }, { w: 0.9, h: 0.9, res: 75, name: 'music_note' });
  const notes = Array.from({ length: 4 }, (_, i) => {
    const m = makeCard(notePts, {
      paper: H.paper, paint: (P) => P.fill(i % 2 ? C.sunGold : C.blushPink),
      thickness: 0.022, edgeWidth: 0.02, folds: [], back: 'mirror', seed: 4610 + i,
    });
    root.add(m);
    return { m, phase: i * 0.25 };
  });
  root.visible = false;
  const update = (origin, t, camPos, active) => {
    root.visible = active;
    if (!active) return;
    notes.forEach((n, i) => {
      const u = (t * 0.75 + n.phase) % 1;
      n.m.position.set(origin[0] + Math.sin(u * 6 + i) * 0.45, origin[1] + 0.6 + u * 1.6, origin[2] + 0.15);
      n.m.lookAt(camPos.x, camPos.y, camPos.z);
      n.m.scale.setScalar(0.65 * Math.sin(u * Math.PI));
    });
  };
  return { group: root, update };
}

/**
 * Botanical Intro Plaque: Cream-wood arched frame pinned with olive leaves & tiny red apple,
 * guaranteed 1 crisp line "Cậu Bé Mũi Dài".
 */
export function createOrchardIntroPlaque(H, cuts) {
  const w = 9.0, h = 2.75;
  const backPts = P2.shape.roundedRect(w + 0.44, h + 0.44, 0.52);
  const frontPts = P2.shape.roundedRect(w, h, 0.44);

  const paintBack = (P) => { P.gradient(C.terracotta, '#8f4732', 0.14); P.felt(0.5); P.innerShade(C.ink, { alpha: 0.22, blurPx: 7 }); };
  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient('#fdf4e2', '#f7e4c4', 0.14);
    P.felt(0.42);
    P.draw(() => {
      g.strokeStyle = C.oliveDeep;
      g.lineWidth = 0.08;
      g.beginPath();
      g.roundRect(box.x0 + 0.2, box.y0 + 0.2, box.w - 0.4, box.h - 0.4, 0.32);
      g.stroke();

      g.save();
      g.scale(1, -1);
      const cy = -(box.y0 + box.h * 0.5);
      const cx = (box.x0 + box.x1) * 0.5;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = `700 0.34px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      g.fillStyle = C.terracotta;
      g.fillText('Chuyện Kể Cho Bé Mì', cx, cy - h * 0.24);

      g.font = `800 0.70px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const title = 'Cậu Bé Mũi Dài';
      g.fillStyle = P2.rgba(C.terracotta, 0.22);
      g.fillText(title, cx + 0.025, cy + h * 0.13 + 0.03);
      g.fillStyle = C.ink;
      g.fillText(title, cx, cy + h * 0.13);
      g.restore();
    });
    P.innerShade(C.ink, { alpha: 0.14, blurPx: 5 });
  };

  const node = layeredCard([
    { pts: backPts.map(([x, y]) => [x, y - 0.22]), paint: paintBack, z: 0 },
    { pts: frontPts, paint: paintFront, z: 0.22 },
  ], { paper: H.paper, thickness: 0.08, edgeWidth: 0.065, pxPerUnit: 82, effects: 1, seed: 4701, folds: [] });
  node.position.y = -h * 0.5;

  // Mini apple & sunflower pins at top corners (spaced clean +0.34 above front!)
  const miniApple = imageCard(cuts.apple, { height: 0.72, paper: H.paper, thickness: 0.03, back: 'mirror', contact: 0, rim: 0 });
  miniApple.position.set(-w * 0.41, -0.45, 0.32);
  const miniSun = imageCard(cuts.sunflower, { height: 0.85, paper: H.paper, thickness: 0.03, back: 'mirror', contact: 0, rim: 0 });
  miniSun.position.set(w * 0.41, -0.52, 0.32);

  const cordMat = new THREE.MeshBasicMaterial({ color: '#c4a682' });
  const cordL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordL.position.set(-w * 0.30, 8.2, -0.02);
  const cordR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordR.position.set(w * 0.30, 8.2, -0.02);

  const pivot = new THREE.Group();
  pivot.add(node, miniApple, miniSun, cordL, cordR);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0, targetOpen = 0, vel = 0;
  const setOpen = (b) => { targetOpen = b ? 1 : 0; };
  const update = (dt) => {
    const wf = 2 * Math.PI * 1.4, z = 0.68;
    const n = Math.max(1, Math.ceil(dt * 120)), hs = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (wf * wf * (targetOpen - openVal) - 2 * z * wf * vel) * hs;
      openVal += vel * hs;
    }
    const p = Math.max(0, Math.min(1.1, openVal));
    pivot.rotation.x = (-Math.PI * 0.5) * (1 - p);
    root.visible = p > 0.02;
  };
  const reset = () => {
    openVal = 0; targetOpen = 0; vel = 0;
    pivot.rotation.x = -Math.PI * 0.5;
    root.visible = false;
  };
  reset();
  return { group: root, setOpen, update, reset };
}

/**
 * Peach-Cream Speech Bubble framed in olive green / honey gold, floating well above characters.
 */
export function createPeachBubbleTag({ paper, text, bgColor = '#fff5e6', borderColor = '#5c7a4a', width = 2.7, height = 1.14, tailOffsetX = 0, seed = 4801 } = {}) {
  const hw = width * 0.5, tailH = 0.34;
  const pts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -hw, tailH, width, height, 0.4);
    P2.draw2.poly(g, [[tailOffsetX - 0.22, tailH + 0.1], [tailOffsetX + 0.22, tailH + 0.1], [tailOffsetX, 0]]);
  }, { w: width + 0.7, h: height + tailH + 0.5, res: 82, name: `peach_tag_${seed}` });

  const mesh = makeCard(pts, {
    paper,
    paint: (P) => {
      const { g } = P;
      P.fill(bgColor);
      P.felt(0.35);
      P.draw(() => {
        g.strokeStyle = borderColor;
        g.lineWidth = 0.068;
        g.beginPath();
        g.roundRect(-hw + 0.14, tailH + 0.14, width - 0.28, height - 0.28, 0.28);
        g.stroke();
        g.save();
        g.scale(1, -1);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const fpx = text.length > 9 ? 0.35 : 0.44;
        g.font = `800 ${fpx}px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        const ty = -(tailH + height * 0.5);
        g.fillStyle = P2.rgba(borderColor, 0.22);
        g.fillText(text, 0.02, ty + 0.025);
        g.fillStyle = C.ink;
        g.fillText(text, 0, ty);
        g.restore();
      });
      P.innerShade(C.ink, { alpha: 0.12, blurPx: 4 });
    },
    thickness: 0.055, edgeWidth: 0.055, pxPerUnit: 84, effects: 1, seed, folds: [], back: 'mirror',
  });
  mesh.position.y = -(tailH + height * 0.5);
  const pivot = new THREE.Group();
  pivot.add(mesh);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0, targetOpen = 0, vel = 0;
  const setOpen = (b) => { targetOpen = b ? 1 : 0; };
  const update = (dt) => {
    const wf = 2 * Math.PI * 1.9, z = 0.62;
    const n = Math.max(1, Math.ceil(dt * 120)), hs = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (wf * wf * (targetOpen - openVal) - 2 * z * wf * vel) * hs;
      openVal += vel * hs;
    }
    const p = Math.max(0, Math.min(1.12, openVal));
    pivot.rotation.x = (-Math.PI * 0.5) * (1 - p);
    root.visible = p > 0.03;
  };
  const reset = () => {
    openVal = 0; targetOpen = 0; vel = 0;
    pivot.rotation.x = -Math.PI * 0.5;
    root.visible = false;
  };
  reset();
  return { group: root, setOpen, update, reset };
}

/**
 * Sunset Botanical Outro Card: faces squarely toward camera (level rotation.z = 0),
 * descending cleanly on twin cords over open evening sky.
 */
export function createBotanicalOutroCard(H, cuts) {
  const w = 7.7, h = 3.25;
  const board = makeCard(P2.shape.roundedRect(w, h, 0.5), {
    paper: H.paper,
    paint: (P) => {
      const { box, g } = P;
      P.gradient('#fdf5e8', '#f0e2ec', 0.14);
      P.felt(0.4);
      P.draw(() => {
        g.strokeStyle = C.lavender;
        g.lineWidth = 0.07;
        g.setLineDash([0.16, 0.1]);
        g.beginPath();
        g.roundRect(box.x0 + 0.22, box.y0 + 0.22, box.w - 0.44, box.h - 0.44, 0.36);
        g.stroke();
        g.setLineDash([]);

        g.save();
        g.scale(1, -1);
        const cy = -(box.y0 + box.h * 0.5);
        const cx = (box.x0 + box.x1) * 0.5;
        g.textAlign = 'center';
        g.textBaseline = 'middle';

        g.font = `700 0.36px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        g.fillStyle = '#4f3b6e';
        g.fillText('Câu hỏi cho Mì nè:', cx, cy - 0.68);

        g.font = `800 0.51px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        ['Vì sao cậu bé có tên', 'là Mũi Dài?'].forEach((ln, idx) => {
          const ly = cy + 0.08 + idx * 0.64;
          g.fillStyle = 'rgba(79, 59, 110, 0.22)';
          g.fillText(ln, cx + 0.02, ly + 0.03);
          g.fillStyle = '#241b36';
          g.fillText(ln, cx, ly);
        });
        g.restore();
      });
      P.innerShade('#42305c', { alpha: 0.14, blurPx: 6 });
    },
    thickness: 0.075, edgeWidth: 0.06, pxPerUnit: 84, effects: 1, seed: 4901, folds: [], back: 'mirror',
  });
  board.position.y = -h * 0.5;

  const cornerCluster = imageCard(cuts.flower_cluster, { height: 0.85, paper: H.paper, thickness: 0.03, back: 'mirror', contact: 0, rim: 0 });
  cornerCluster.position.set(-w * 0.41, -0.58, 0.08);

  const starPts = P2.shape.radial(P2.rng(4910), { cx: 0, cy: 0.28, rx: 0.28, ry: 0.28, lobes: 5, depth: 0.45, spiky: true, n: 48 });
  const stars = [[w * 0.48, 0.85, 0.08, 1.45], [-w * 0.48, 0.88, 0.08, 1.35], [w * 0.44, -0.95, 0.08, 1.2]].map(([sx, sy, sz, sc], idx) => {
    const sm = makeCard(starPts, {
      paper: H.paper, paint: (P) => { P.fill('#ffe282'); P.innerShade('#87631b', { alpha: 0.15, blurPx: 3 }); },
      thickness: 0.03, edgeWidth: 0.03, folds: [], back: 'mirror', seed: 4920 + idx,
    });
    sm.scale.setScalar(sc);
    sm.position.set(sx, sy, sz);
    return { card: sm, baseY: sy, phase: idx * 1.4 };
  });

  const cordMat = new THREE.MeshBasicMaterial({ color: '#d4c3e0' });
  const cordL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordL.position.set(-w * 0.28, 8.2, -0.02);
  const cordR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordR.position.set(w * 0.28, 8.2, -0.02);

  const holder = new THREE.Group();
  holder.add(board, cornerCluster, cordL, cordR, ...stars.map((s) => s.card));
  const root = new THREE.Group();
  root.add(holder);

  let dropVal = 0, targetDrop = 0, vel = 0;
  const setOpen = (b) => { targetDrop = b ? 1 : 0; };
  const update = (dt, t) => {
    const wf = 2 * Math.PI * 1.2, z = 0.72;
    const n = Math.max(1, Math.ceil(dt * 120)), hs = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (wf * wf * (targetDrop - dropVal) - 2 * z * wf * vel) * hs;
      dropVal += vel * hs;
    }
    const p = Math.max(0, Math.min(1.08, dropVal));
    holder.position.y = (1 - p) * 11.5;
    holder.rotation.z = 0; // dead-level horizontal alignment facing camera squarely
    root.visible = p > 0.03;
    if (root.visible) {
      stars.forEach((st) => { st.card.position.y = st.baseY + Math.sin(t * 1.5 + st.phase) * 0.12; });
    }
  };
  const reset = () => {
    dropVal = 0; targetDrop = 0; vel = 0;
    holder.position.y = 11.5;
    root.visible = false;
  };
  reset();
  return { group: root, setOpen, update, reset };
}
