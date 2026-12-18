import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { smootherstep as ease } from 'papercraft/lib/paper-motion.js';
import { group, ink } from './paper.js';

// Meadow Sun -> Bathhouse Foam -> Moonlit Hide-and-Seek -> Fresh Morning Exercise
export const PALETTE = {
  meadowLight: '#d9ebb8',
  meadowMid: '#b5d48a',
  meadowDeep: '#7da865',
  pathCream: '#f6ebd2',
  fenceCream: '#fdf7e6',
  treeCanopy: '#699c62',
  treeCanopyLit: '#8dbf77',
  trunkWarm: '#a67652',
  cottageWall: '#fbe4c4',
  cottageRoof: '#e58e6b',
  skyDayTop: '#bae7f8',
  skyDayBot: '#eefaff',
  skyNightTop: '#1f2b52',
  skyNightBot: '#3c4e85',
  moonSilver: '#e3ecff',
  starGold: '#ffe994',
  bathTile: '#d5f1f5',
  flowerPink: '#f4a3ad',
  flowerButter: '#fde07e',
};

export const light = {
  key: '#fff6de',
  keyDir: [-0.62, 1.02, 0.78],
  keyIntensity: 2.48,
  fill: '#dff1fa',
  fillIntensity: 0.96,
  sky: '#f1f9ee',
  ground: '#c7da9e',
  skyIntensity: 0.82,
  leak: '#a7c69e',
  mapSize: 2048,
  shadowExtent: 22,
  distance: 62,
  softness: 0.35,
  maxPenumbra: 1.30,
};

export const lens = {
  focusBand: 0.56,
  ramp: 0.34,
  maxBlur: 12,
  depthWeight: 0.76,
  nearGain: 1.5,
  farGain: 0.8,
  taps: 20,
  exposure: 0.96,
  contrast: 1.04,
  tint: [1.0, 1.0, 1.0],
  greenDesat: 0.05,
  saturation: 1.06,
  ao: 0.65,
  aoRadius: 0.92,
  aoTint: '#5d7357',
  edgeLine: 0.10,
  edgeLineColor: '#7a8a6f',
  shadowTint: '#59705d',
  haze: '#dff2e4',
  hazeStart: 18,
  hazeEnd: 46,
  hazeAmount: 0.22,
  vignette: 0.035,
  vignetteColor: '#3a4b4a',
  grain: 0.006,
  sharpen: 0.16,
};

export const moods = {
  meadow: {
    key: '#fff5da', ki: 2.48, dir: [-0.62, 1.02, 0.78], fill: '#dcf1fc', fi: 0.98,
    sky: '#effae8', skyG: '#c5d99e', si: 0.84, leak: '#b4cfa8',
    post: { haze: '#e2f4ea', hazeAmount: 0.20, shadowTint: '#5e7861', aoTint: '#5d735a', vignette: 0.035, exposure: 0.97 },
  },
  interior: {
    key: '#ffeed2', ki: 2.15, dir: [-0.45, 0.95, 0.85], fill: '#e8eff7', fi: 0.95,
    sky: '#fff4e3', skyG: '#dec8ab', si: 0.82, leak: '#e2c9ad', lamp: 3.8, glow: 0.85,
    post: { haze: '#f7ead6', hazeAmount: 0.10, shadowTint: '#7a6354', aoTint: '#756051', vignette: 0.04, exposure: 0.95 },
  },
  moonlight: {
    key: '#c4d8ff', ki: 1.48, dir: [-0.72, 0.92, 0.64], fill: '#6c80b8', fi: 0.96,
    sky: '#4b6199', skyG: '#253257', si: 0.78, leak: '#47598a', lamp: 2.2, glow: 0.60,
    post: { haze: '#2d3b66', hazeAmount: 0.24, shadowTint: '#232f52', aoTint: '#2b385e', vignette: 0.10, exposure: 0.93 },
  },
  morning: {
    key: '#fff9e6', ki: 2.55, dir: [-0.55, 0.98, 0.82], fill: '#d6f2fc', fi: 1.06,
    sky: '#f3fcff', skyG: '#cde6b8', si: 0.90, leak: '#c8e8d4',
    post: { haze: '#e6f7f2', hazeAmount: 0.16, shadowTint: '#5b7c75', aoTint: '#5c786e', vignette: 0.03, exposure: 0.98 },
  },
};

function woodPaint(base = '#dfa977', grain = '#9c683d') {
  return (A) => {
    ink(base, P.shade(base, -0.12), { edge: '#6d472c' })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.strokeStyle = grain;
      g.globalAlpha = 0.32;
      g.lineWidth = 0.022;
      for (let y = y0 + 0.32; y < y1; y += 0.42) {
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      }
      g.globalAlpha = 1;
    });
  };
}

/**
 * Outdoor Meadow Forest Stage (Multi-depth hills, sunny/moonlit sky, Piglet Cottage with hinged door & open window,
 * ancient Oak Tree, white picket fence, flower bushes, and blurred foreground foliage hook).
 */
export function buildForestWorld(S, H, world) {
  const root = group(world);
  const rnd = P.rng(7205);

  // 1. Wide multi-tone cut-paper meadow floor extending far past 9:16 edges
  const floor = S.rect(root, 34, 34, [0, 0.005, 16.0], (A) => {
    ink(PALETTE.meadowLight, PALETTE.meadowMid, { edge: '#6b8f55' })(A);
    A.draw((g) => {
      // Curved sandy-cream garden footpath linking Piglet's cottage to central oak clearing
      g.fillStyle = PALETTE.pathCream;
      g.beginPath();
      g.moveTo(-6.0, 14.5);
      g.bezierCurveTo(-3.2, 14.0, -1.0, 15.2, 2.2, 15.4);
      g.bezierCurveTo(5.0, 15.6, 8.0, 14.8, 12.0, 14.5);
      g.lineTo(12.0, 16.5);
      g.bezierCurveTo(7.5, 17.0, 4.5, 17.4, 1.8, 17.2);
      g.bezierCurveTo(-1.5, 17.0, -3.6, 15.6, -6.2, 16.2);
      g.closePath();
      g.fill();

      // Tiny meadow clover & daisy dots
      for (let i = 0; i < 64; i++) {
        const px = -12 + ((i * 2.13) % 24);
        const py = 7.0 + ((i * 1.47) % 16);
        g.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? PALETTE.flowerButter : '#90bd72';
        g.beginPath(); g.arc(px, py, 0.08 + (i % 2) * 0.04, 0, Math.PI * 2); g.fill();
      }
    });
  }, { pxPerUnit: 30, thickness: 0.05 });
  floor.rotation.x = -Math.PI / 2;

  // 2. Sky Paper Backdrop (day gradient + removable night overlay layer that cross-fades cleanly!)
  const skyDay = S.rect(root, 36, 15, [0, -0.5, -10.5], (A) => {
    A.gradient(PALETTE.skyDayBot, PALETTE.skyDayTop, 0.05);
  }, { thickness: 0.04, pxPerUnit: 24 });
  skyDay.castShadow = false;

  const skyNight = S.rect(root, 36, 15, [0, -0.5, -10.35], (A) => {
    A.gradient(PALETTE.skyNightBot, PALETTE.skyNightTop, 0.05);
    A.draw((g) => {
      for (let i = 0; i < 42; i++) {
        const sx = -14 + ((i * 3.17) % 28);
        const sy = 3.2 + ((i * 1.63) % 9.5);
        g.fillStyle = i % 3 === 0 ? PALETTE.starGold : PALETTE.moonSilver;
        g.beginPath(); g.arc(sx, sy, 0.055 + (i % 3) * 0.025, 0, Math.PI * 2); g.fill();
      }
    });
  }, { thickness: 0.04, pxPerUnit: 24 });
  skyNight.castShadow = false;
  skyNight.visible = false;

  // Hanging paper sun (day) + hanging silver crescent moon & stars (night)
  const sunGroup = group(root, -4.6, 5.8, -8.8);
  S.rect(sunGroup, 0.03, 5.0, [0, 0.4, -0.04], '#e8d7aa', { thickness: 0.015 }).castShadow = false;
  S.oval(sunGroup, 0.85, 0.85, [0, 0, 0], '#ffe378', { thickness: 0.04 }).castShadow = false;

  const moonGroup = group(root, -1.35, 5.15, -7.2);
  S.rect(moonGroup, 0.03, 5.4, [0, 0.65, -0.04], '#b9c8e8', { thickness: 0.015 }).castShadow = false;
  const moonPts = P.shape.fromDrawing((g) => { P.draw2.ell(g, 0, 1.0, 0.98, 0.98); }, { w: 2.2, h: 2.2, res: 48, name: 'ep7_moon' });
  const moonDisk = S.sheet(moonGroup, moonPts, [0, -0.85, 0], (A) => {
    A.gradient('#f4f8ff', PALETTE.moonSilver, 0.2);
    A.draw((g) => {
      g.fillStyle = '#26345c';
      g.beginPath(); g.arc(0.36, 1.15, 0.72, 0, Math.PI * 2); g.fill();
    });
  }, { thickness: 0.04 });
  moonDisk.castShadow = false;
  moonGroup.visible = false;

  // Fluffy layered paper clouds drifting gently in background sky
  const clouds = [[-6.5, 5.4, -8.4, 1.3], [2.8, 6.2, -8.7, 1.5], [7.2, 5.1, -8.3, 1.2]].map(([cx, cy, cz, sc], idx) => {
    const cg = group(root, cx, cy, cz);
    S.oval(cg, 1.1 * sc, 0.48 * sc, [0, 0, 0], '#ffffff', { thickness: 0.03 }).castShadow = false;
    S.oval(cg, 0.62 * sc, 0.42 * sc, [-0.5 * sc, 0.14 * sc, 0.04], '#f7fcff', { thickness: 0.025 }).castShadow = false;
    S.oval(cg, 0.58 * sc, 0.38 * sc, [0.48 * sc, 0.10 * sc, 0.05], '#ffffff', { thickness: 0.025 }).castShadow = false;
    cg.userData = { baseX: cx, phase: idx * 1.4 };
    return cg;
  });

  // 3. Layered Z-depth Distant Hills + Curved Pastel Picket Fence
  const hillConfigs = [
    [0, -7.8, 28, 4.4, '#92bc86'],
    [-3.5, -5.8, 22, 3.2, '#a7cd8f'],
    [5.0, -5.2, 20, 2.9, '#b5d694'],
  ];
  for (const [hx, hz, hw, hh, col] of hillConfigs) {
    const pts = P.roughen(P.shape.hill(rnd, { w: hw, h: hh, bumps: 4 }), rnd);
    S.sheet(root, pts, [hx, 0, hz], ink(col, P.shade(col, -0.12)), { pxPerUnit: 28, thickness: 0.06 });
  }

  // Curved cream wooden fence behind meadow
  for (let i = 0; i < 13; i++) {
    const fx = -1.2 + i * 0.72;
    const fz = -3.6 - Math.sin(i * 0.35) * 0.5;
    S.round(root, 0.24, 1.18, 0.04, [fx, 0, fz], PALETTE.fenceCream, { thickness: 0.04 });
  }
  S.round(root, 9.2, 0.12, 0.03, [3.1, 0.42, -3.82], PALETTE.fenceCream, { thickness: 0.04 });
  S.round(root, 9.2, 0.12, 0.03, [3.1, 0.85, -3.82], PALETTE.fenceCream, { thickness: 0.04 });

  // 4. Piglet's Cozy Papercraft Cottage (Left side, x = -4.2, z = -1.8) with open window + hinged door!
  const cottage = group(root, -4.2, 0, -1.8);
  // Warm cream wall with rectangular cutout hole on right for prop_window_open
  const houseW = 4.4, houseH = 3.45;
  const winHole = [[0.42, 1.15], [1.68, 1.15], [1.68, 2.25], [0.42, 2.25]];
  const doorHole = [[-1.58, 0.0], [-0.42, 0.0], [-0.42, 2.08], [-1.58, 2.08]];
  S.rect(cottage, houseW, houseH, [0, 0, 0.25], ink(PALETTE.cottageWall, '#edd1aa'), {
    holes: [winHole, doorHole], thickness: 0.12, pxPerUnit: 44,
  });
  // Soft warm peach-cream interior wall behind door/window so looking inside feels cozy!
  S.rect(cottage, houseW - 0.15, houseH - 0.15, [0, 0.02, -0.85], ink('#f4dec2', '#e0c29c'), { thickness: 0.05 });

  // Pitched coral-terracotta roof overhanging cottage + chimney
  const roofPts = [[-2.58, 0], [2.58, 0], [0, 1.92]];
  S.sheet(cottage, roofPts, [0, houseH - 0.12, 0.34], (A) => {
    ink(PALETTE.cottageRoof, '#cf7553')(A);
    A.draw((g) => {
      g.strokeStyle = 'rgba(255,235,215,0.45)';
      g.lineWidth = 0.04;
      for (let y = 0.35; y < 1.65; y += 0.36) {
        const span = 2.4 * (1 - y / 1.92);
        g.beginPath(); g.moveTo(-span, y); g.lineTo(span, y); g.stroke();
      }
    });
  }, { thickness: 0.14 });
  S.round(cottage, 0.54, 1.12, 0.04, [1.25, houseH + 0.55, -0.05], '#d9846a', { thickness: 0.28 });

  // Cutout prop_window_open mounted cleanly over window opening!
  S.print(cottage, 'prop_window_open', 1.48, [1.05, 0.96, 0.34], { thickness: 0.04, contact: null });

  // Hinged Wooden Door beside window so Piglet opens it & runs out at L7!
  const doorHinge = group(cottage, -1.58, 0, 0.32);
  S.round(doorHinge, 1.14, 2.06, 0.06, [0.57, 0.0, 0], woodPaint('#d69e66', '#9b6738'), { thickness: 0.065 });
  S.oval(doorHinge, 0.08, 0.08, [0.95, 1.02, 0.045], '#f5d27a', { thickness: 0.03 }).castShadow = false;

  // 5. Monumental Multi-Layered Ancient Oak Tree (Right-Center, x = 2.5, z = -1.6) where Chị Sơn Ca & Hide-and-Seek play!
  const oak = group(root, 2.6, 0, -1.55);
  const trunkPts = [
    [-1.4, 0], [-0.72, 0.55], [-0.52, 2.4], [-1.95, 3.65], [-1.85, 4.05], [-0.45, 3.15],
    [-0.25, 5.1], [0.28, 5.1], [0.42, 3.35], [1.85, 4.15], [2.05, 3.85], [0.58, 2.65],
    [0.62, 0.6], [1.45, 0],
  ];
  S.sheet(oak, trunkPts, [0, 0, 0], woodPaint(PALETTE.trunkWarm, '#734a2d'), { thickness: 0.14, pxPerUnit: 42 });
  // Soft layered bark depth card slightly offset behind trunk (never edge-on cross sliver!)
  S.sheet(oak, trunkPts, [0.06, 0, -0.14], woodPaint('#8a5d3b', '#694328'), { thickness: 0.08, pxPerUnit: 38 });

  // 3 stacked die-cut leafy foliage canopies with sunlit leaf accents & blossoms
  const canopies = [
    [0, 3.35, -0.18, 3.15, 1.95, '#598a55', 7301],
    [-1.45, 3.05, 0.12, 1.85, 1.35, PALETTE.treeCanopy, 7302],
    [1.35, 3.15, 0.15, 1.95, 1.40, PALETTE.treeCanopyLit, 7303],
    [0.05, 4.35, 0.22, 2.25, 1.45, '#89bc74', 7304],
  ];
  for (const [cx, cy, cz, rx, ry, col, seed] of canopies) {
    const cPts = P.shape.radial(P.rng(seed), { rx, ry, lobes: 10, depth: 0.14, wobble: 0.03, n: 80 });
    S.sheet(oak, cPts, [cx, cy, cz], (A) => {
      ink(col, P.shade(col, -0.14))(A);
      A.layer((g) => {
        for (let k = 0; k < 28; k++) {
          const lx = -rx * 0.72 + ((k * 0.67) % (rx * 1.44));
          const ly = cy * 0 + ((k * 0.43) % (ry * 1.15)) - ry * 0.55;
          g.fillStyle = P.shade(col, (k % 3 - 1) * 0.14);
          P.fillLeaf(g, lx, ly, 0.34, k * 0.9, 0.42);
        }
      }, col, { depth: 0.35 });
    }, { thickness: 0.08, pxPerUnit: 44 });
  }

  // 6. Background & Midground Cutout Flower Bushes (`prop_flower_bush`) — friends hide behind these!
  const bushes = [
    [-1.45, -2.85, 1.35, 0.08],
    [0.65, -2.65, 1.45, -0.06],
    [4.45, -2.55, 1.40, 0.10],
    [5.85, -0.85, 1.35, -0.12],
    [-6.65, -1.25, 1.45, 0.12],
  ];
  for (const [bx, bz, bh, yaw] of bushes) {
    const bm = S.print(root, 'prop_flower_bush', bh, [bx, 0.01, bz], { thickness: 0.055, contact: 0.08 });
    bm.rotation.y = yaw;
  }

  // 7. Foreground Depth Hook: Blurred pastel flower bushes & tufted grass leaves along very front edge (z = +3.1..+4.2)
  const fgGroup = group(root, 0, 0, 0);
  const fgProps = [
    [-4.2, 3.25, 1.18, 0.12],
    [-1.8, 3.55, 1.05, -0.08],
    [1.9, 3.45, 1.12, 0.06],
    [4.5, 3.20, 1.22, -0.10],
  ];
  for (const [fx, fz, fh, yaw] of fgProps) {
    const fg = S.print(fgGroup, 'prop_flower_bush', fh, [fx, -0.08, fz], { thickness: 0.04, contact: null });
    fg.rotation.y = yaw;
    fg.castShadow = false;
  }

  // Glowing golden paper fireflies floating around the oak tree at night!
  const fireflyGeom = new THREE.CircleGeometry(0.085, 16);
  const fireflies = Array.from({ length: 16 }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({
      color: '#fff19a',
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const m = new THREE.Mesh(fireflyGeom, mat);
    m.position.set(1.2 + Math.sin(i * 1.9) * 3.4, 0.7 + (i % 5) * 0.65, -1.2 + Math.cos(i * 2.3) * 1.4);
    root.add(m);
    return { mesh: m, mat, base: m.position.clone(), phase: i * 0.92 };
  });

  return {
    root,
    doorHinge,
    oakPerchWorld: [2.6 - 0.85, 3.45, -1.25], // Branch on ancient oak where Chị Sơn Ca perches before swooping!
    update(t, { nightAmt = 0, doorOpen = 0 } = {}) {
      skyNight.visible = nightAmt > 0.05;
      skyDay.visible = nightAmt <= 0.95;
      moonGroup.visible = nightAmt > 0.25;
      sunGroup.visible = nightAmt <= 0.50;
      sunGroup.position.y = 5.8 - nightAmt * 2.5;
      moonGroup.position.y = 4.1 + nightAmt * 0.65 + Math.sin(t * 1.1) * 0.06;

      clouds.forEach((c) => {
        c.position.x = c.userData.baseX + Math.sin(t * 0.22 + c.userData.phase) * 0.45;
      });
      doorHinge.rotation.y = -1.45 * doorOpen;

      fireflies.forEach((ff) => {
        ff.mesh.visible = nightAmt > 0.1;
        if (!ff.mesh.visible) return;
        ff.mesh.position.set(
          ff.base.x + Math.sin(t * 1.2 + ff.phase) * 0.45,
          ff.base.y + Math.cos(t * 1.6 + ff.phase) * 0.28,
          ff.base.z + Math.sin(t * 0.9 + ff.phase) * 0.35,
        );
        ff.mat.opacity = nightAmt * (0.45 + 0.55 * Math.abs(Math.sin(t * 2.8 + ff.phase)));
      });
    },
  };
}

/**
 * Cozy Piglet Cottage Interior Room (for Sleeping at L4, Window Look-out at L6, and Soap Bubble Bath at L13)
 */
export function buildCottageInterior(S, H, world) {
  const root = group(world);
  // Warm cream wood plank floor extended generously forward for 9:16 framing
  const floor = S.rect(root, 26, 26, [0, 0.005, 14.0], woodPaint('#f0d8b6', '#cfa97a'));
  floor.rotation.x = -Math.PI / 2;

  // Back wall with square window cutout on right showing sunny meadow sky outside
  const winHole = [[1.15, 1.85], [3.55, 1.85], [3.55, 3.65], [1.15, 3.65]];
  S.rect(root, 24, 10.5, [0, 0, -3.2], ink('#fdf0db', '#eed4b1'), { holes: [winHole], pxPerUnit: 42 });
  S.round(root, 24, 0.36, 0.04, [0, 0, -3.12], '#e5c195', { thickness: 0.06 });

  // Outside sunny garden glimpse behind open interior window
  const skyOut = S.rect(root, 9, 8, [2.35, 0.5, -5.6], (A) => {
    A.gradient('#c5ecfc', '#f5fcff', -0.05);
  }, { thickness: 0.04 });
  skyOut.castShadow = false;
  S.print(root, 'prop_flower_bush', 1.75, [2.45, 0.9, -4.6], { thickness: 0.04, contact: null });
  S.print(root, 'prop_window_open', 2.45, [2.35, 1.52, -3.08], { thickness: 0.055, contact: null });

  // Cozy round cream bedroom/bath rug
  const rug = S.oval(root, 3.1, 1.75, [-0.55, 0.025, -0.25], (A) => {
    ink('#fff9ee', '#eedfc4')(A);
    A.draw((g) => {
      g.strokeStyle = '#8ac4d0';
      g.lineWidth = 0.065;
      g.setLineDash([0.14, 0.09]);
      g.beginPath(); g.ellipse(0, 0, 2.75, 1.48, 0, 0, Math.PI * 2); g.stroke();
    });
  }, { thickness: 0.02 });
  rug.rotation.x = -Math.PI / 2;

  // Bath props: shelf + prop_soap_sponge on left + warm porcelain stool (only prominent in bath scene)
  const shelf = group(root, -2.55, 0, -2.35);
  S.round(shelf, 2.4, 1.45, 0.08, [0, 0.02, 0], '#d5f0f2', { thickness: 0.65 });
  S.round(shelf, 2.55, 0.14, 0.04, [0, 1.45, 0.02], '#ffffff', { thickness: 0.72 });
  const soapProp = S.print(root, 'prop_soap_sponge', 1.15, [-2.45, 1.48, -2.15], { thickness: 0.045, contact: 0.05 });

  // 20 Floating iridescent paper bath bubbles (framed left/right behind Piglet's face so never blocking eyes!)
  const bCols = ['#ffffff', '#e2f7ff', '#ffe6f2', '#fff9d6', '#e6e3ff'];
  const bubbles = Array.from({ length: 20 }, (_, i) => {
    const r = 0.080 + (i % 4) * 0.036;
    const b = S.oval(root, r, r, [0, -6, -0.35 + (i % 3) * 0.06], (A) => {
      A.gradient(bCols[i % bCols.length], '#ffffff', 0.25);
      A.draw((g) => {
        g.strokeStyle = '#9dd9ea';
        g.lineWidth = 0.02;
        g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.beginPath(); g.arc(-r * 0.3, r * 0.3, r * 0.22, 0, Math.PI * 2); g.fill();
      });
    }, { thickness: 0.015, edgeWidth: 0.008, pxPerUnit: 120 });
    b.castShadow = false;
    const lane = ((i % 6) - 2.5) * 0.52;
    const sideShift = Math.abs(lane) < 0.48 ? (i % 2 ? 0.72 : -0.72) : lane;
    b.userData = { phase: i * 0.39, spreadX: sideShift, speed: 0.52 + (i % 4) * 0.13 };
    return b;
  });

  H.lamp(-2.4, 2.6, -1.8, 0.9, 4.8);

  return {
    root,
    update(t, { bathActive = false } = {}) {
      soapProp.visible = bathActive;
      bubbles.forEach((b) => {
        b.visible = bathActive;
        if (!bathActive) return;
        const u = (t * b.userData.speed + b.userData.phase) % 1;
        b.position.set(
          -0.45 + b.userData.spreadX * (0.72 + u * 0.80) + Math.sin(t * 2.4 + b.userData.phase) * 0.12,
          1.65 + u * 2.55,
          -0.42 + Math.cos(t * 1.9 + b.userData.phase) * 0.08,
        );
        b.scale.setScalar(Math.max(0.02, Math.sin(u * Math.PI) ** 0.45));
      });
    },
  };
}
