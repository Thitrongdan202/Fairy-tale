import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { smootherstep as ease } from 'papercraft/lib/paper-motion.js';
import { group, ink } from './paper.js';

// Nordic Pastel Papercraft palette — strictly fresh, airy, zero dark-brown woods or orange sunset!
export const PALETTE = {
  skyWall: '#e4f3fa',
  birch: '#ebd9be',
  birchLight: '#f4ead8',
  peachWall: '#fce9e6',
  peachStripe: '#f5d4ce',
  mintCab: '#cfece4',
  mintDeep: '#9ed7c7',
  ginghamBlue: '#b8dcf5',
  indigoDeep: '#2d2b52',
  lavenderNight: '#4e548c',
  moonSilver: '#dce8ff',
  creamRug: '#f5eedb',
  porcelain: '#f8fcfb',
  clinicMint: '#ceeee4',
  coralAccent: '#f4a698',
  cutawayCoral: '#f8c9d0',
  cutawayPlum: '#7b3d4e',
  aquaWall: '#d8f3f8',
  aquaTile: '#bfeaf2',
  lemon: '#f9e48e',
  lilac: '#cfc5f0',
};

export const light = {
  key: '#fffcf5',
  keyDir: [-0.55, 1.05, 0.82],
  keyIntensity: 2.38,
  fill: '#dff1fc',
  fillIntensity: 1.05,
  sky: '#eef8ff',
  ground: '#e7e4dc',
  skyIntensity: 0.85,
  leak: '#c7dce8',
  mapSize: 2048,
  shadowExtent: 20,
  distance: 58,
  softness: 0.36,
  maxPenumbra: 1.25,
};

export const lens = {
  focusBand: 0.56,
  ramp: 0.34,
  maxBlur: 12,
  depthWeight: 0.72,
  nearGain: 1.4,
  farGain: 0.78,
  taps: 20,
  exposure: 0.96,
  contrast: 1.04,
  tint: [1.0, 1.0, 1.0],
  greenDesat: 0.04,
  saturation: 1.05,
  ao: 0.62,
  aoRadius: 0.9,
  aoTint: '#7a8a99',
  edgeLine: 0.09,
  edgeLineColor: '#98a6b3',
  shadowTint: '#7f90a8',
  haze: '#e4f3fa',
  hazeStart: 18,
  hazeEnd: 46,
  hazeAmount: 0.16,
  vignette: 0.035,
  vignetteColor: '#54647a',
  grain: 0.006,
  sharpen: 0.16,
};

export const moods = {
  classroom: {
    key: '#fffdf7', ki: 2.42, fill: '#d6eefc', fi: 1.08,
    sky: '#ebf7ff', skyG: '#e8decb', si: 0.88, leak: '#c8e4f5',
    post: { haze: '#e4f3fa', hazeAmount: 0.14, shadowTint: '#7e96b0', aoTint: '#7a8ea3', vignette: 0.03, exposure: 0.97 },
  },
  kitchen: {
    key: '#fffaf2', ki: 2.38, fill: '#e0f4ee', fi: 1.05,
    sky: '#fff1ee', skyG: '#f0e2d5', si: 0.86, leak: '#f2d9d4',
    post: { haze: '#fce9e6', hazeAmount: 0.12, shadowTint: '#9a848c', aoTint: '#988188', vignette: 0.03, exposure: 0.96 },
  },
  bedroom: {
    key: '#bdd2ff', ki: 1.38, dir: [-0.72, 0.88, 0.64], fill: '#6c74b0', fi: 0.92,
    sky: '#4b508a', skyG: '#2a284d', si: 0.72, leak: '#474c82', lamp: 3.4, glow: 0.85,
    post: { haze: '#353463', hazeAmount: 0.20, shadowTint: '#25234a', aoTint: '#2d2b54', vignette: 0.11, exposure: 0.92 },
  },
  clinic: {
    key: '#ffffff', ki: 2.34, fill: '#d5f2ea', fi: 1.10,
    sky: '#f0fbf8', skyG: '#d8ece6', si: 0.90, leak: '#cbe9e0', lamp: 2.2, glow: 0.45,
    post: { haze: '#eef9f6', hazeAmount: 0.10, shadowTint: '#7b9994', aoTint: '#76948f', vignette: 0.03, exposure: 0.97 },
  },
  cutaway: {
    key: '#fff5f7', ki: 2.25, fill: '#ffdbe2', fi: 1.05,
    sky: '#fce0e5', skyG: '#e7a9b6', si: 0.85, leak: '#f4c0ca',
    post: { haze: '#f8c9d0', hazeAmount: 0.08, shadowTint: '#8e5563', aoTint: '#8e5563', vignette: 0.06, exposure: 0.96 },
  },
  morning: {
    key: '#fffef8', ki: 2.48, fill: '#ccf2fa', fi: 1.12,
    sky: '#e5f9fc', skyG: '#daf2f7', si: 0.92, leak: '#bfeaf2',
    post: { haze: '#d8f3f8', hazeAmount: 0.12, shadowTint: '#7098a8', aoTint: '#6e94a3', vignette: 0.025, exposure: 0.98 },
  },
};

function archHole(cx, bottomY, width, rectH, segments = 22) {
  const r = width * 0.5;
  const pts = [[cx - r, bottomY], [cx + r, bottomY], [cx + r, bottomY + rectH]];
  for (let i = 1; i < segments; i++) {
    const a = (i / segments) * Math.PI;
    pts.push([cx + Math.cos(a) * r, bottomY + rectH + Math.sin(a) * r]);
  }
  pts.push([cx - r, bottomY + rectH]);
  return pts;
}

function birchPaint(base = PALETTE.birchLight, grain = '#d7c19e') {
  return (A) => {
    ink(base, P.shade(base, -0.07), { edge: '#a69074', edgeAlpha: 0.09 })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.strokeStyle = grain;
      g.globalAlpha = 0.42;
      g.lineWidth = 0.022;
      for (let y = y0 + 0.45; y < y1; y += 0.55) {
        g.beginPath();
        g.moveTo(x0, y);
        g.lineTo(x1, y);
        g.stroke();
      }
      g.globalAlpha = 1;
    });
  };
}

function tilePaint(bg, lineCol, step = 0.72) {
  return (A) => {
    ink(bg, P.shade(bg, -0.05), { edge: '#7f99a3', edgeAlpha: 0.08 })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.strokeStyle = lineCol;
      g.lineWidth = 0.024;
      for (let x = Math.ceil(x0 / step) * step; x < x1; x += step) {
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
      }
      for (let y = Math.ceil(y0 / step) * step; y < y1; y += step) {
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      }
    });
  };
}

function softBeamTexture(hexColor) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(hexColor);
  const r = Math.round(col.r * 255), gr = Math.round(col.g * 255), b = Math.round(col.b * 255);
  const gradX = g.createLinearGradient(0, 0, 128, 0);
  gradX.addColorStop(0.0, `rgba(${r},${gr},${b},0)`);
  gradX.addColorStop(0.28, `rgba(${r},${gr},${b},0.85)`);
  gradX.addColorStop(0.72, `rgba(${r},${gr},${b},0.85)`);
  gradX.addColorStop(1.0, `rgba(${r},${gr},${b},0)`);
  g.fillStyle = gradX;
  g.fillRect(0, 0, 128, 256);
  // Soft vertical fade at both top and bottom ends so beam edges never show hard rectangles
  g.globalCompositeOperation = 'destination-in';
  const gradY = g.createLinearGradient(0, 0, 0, 256);
  gradY.addColorStop(0.0, 'rgba(255,255,255,0)');
  gradY.addColorStop(0.22, 'rgba(255,255,255,1)');
  gradY.addColorStop(0.72, 'rgba(255,255,255,0.85)');
  gradY.addColorStop(1.0, 'rgba(255,255,255,0)');
  g.fillStyle = gradY;
  g.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSkyGardenOutside(S, parent, zBase = -6.8) {
  const out = group(parent, 0, 0, zBase);
  // Crisp pastel sky backdrop
  S.rect(out, 22, 13, [0, -0.2, -1.8], (A) => {
    A.gradient('#bce6fa', '#effaff', -0.05);
  }, { thickness: 0.04, pxPerUnit: 30 });

  // Soft layered puffy clouds
  const clouds = [[-3.8, 5.2, -1.2, 1.5], [0.6, 5.8, -1.0, 1.8], [4.2, 4.9, -1.1, 1.4]];
  const cloudNodes = clouds.map(([cx, cy, cz, sc], idx) => {
    const c = group(out, cx, cy, cz);
    S.oval(c, 1.15 * sc, 0.52 * sc, [0, 0, 0], '#ffffff', { thickness: 0.03, edgeWidth: 0.02 });
    S.oval(c, 0.65 * sc, 0.45 * sc, [-0.55 * sc, 0.16 * sc, 0.04], '#f7fcff', { thickness: 0.028 });
    S.oval(c, 0.58 * sc, 0.42 * sc, [0.52 * sc, 0.12 * sc, 0.05], '#ffffff', { thickness: 0.028 });
    c.userData.baseX = cx;
    c.userData.phase = idx * 1.7;
    return c;
  });

  // Distant pastel hills with lavender & white daisies
  const hillBack = P.shape.hill(P.rng(6201), { w: 20, h: 3.9, bumps: 4 });
  S.sheet(out, hillBack, [0, 0, -0.5], ink('#bde2cf', '#98cbb2', { edge: '#6d9984' }), { pxPerUnit: 32 });
  const hillFront = P.shape.hill(P.rng(6202), { w: 18, h: 2.75, bumps: 3 });
  S.sheet(out, hillFront, [0.4, 0, 0.3], (A) => {
    ink('#cde8c5', '#a9d3a0', { edge: '#759c6d' })(A);
    A.draw((g) => {
      for (let i = 0; i < 24; i++) {
        const fx = -7.5 + i * 0.68 + Math.sin(i * 3.1) * 0.18;
        const fy = 0.6 + (i % 3) * 0.48;
        g.fillStyle = i % 2 === 0 ? '#ffffff' : '#b7a6e8';
        g.beginPath(); g.arc(fx, fy, 0.13, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#fae178';
        g.beginPath(); g.arc(fx, fy, 0.05, 0, Math.PI * 2); g.fill();
      }
    });
  }, { pxPerUnit: 38 });

  return {
    out,
    update(t) {
      cloudNodes.forEach((c) => {
        c.position.x = c.userData.baseX + Math.sin(t * 0.35 + c.userData.phase) * 0.25;
      });
    },
  };
}

/**
 * STAGE A: Classroom — Cô giáo Sơn Dương (Sky Blue #E4F3FA + Light Birch #EBD9BE + Pastel Bunting)
 */
export function classroomStage(S, world) {
  const root = group(world);
  // Floor extended generously forward (z = +16) so 9:16 portrait never shows bare edge at bottom!
  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], birchPaint(PALETTE.birchLight, '#dec8a6'));
  floor.rotation.x = -Math.PI / 2;

  // Back wall with arched window hole (left-center)
  const winHole = archHole(-3.2, 2.05, 3.0, 2.05);
  S.rect(root, 20, 10.5, [0, 0, -3.4], (A) => {
    ink(PALETTE.skyWall, '#cde6f5', { edge: '#89adc2', edgeAlpha: 0.09 })(A);
  }, { holes: [winHole], pxPerUnit: 40 });

  // Lower birch wainscoting slats
  S.rect(root, 20, 1.95, [0, 0, -3.32], (A) => {
    ink(PALETTE.birch, '#dfcaa8', { edge: '#a69074', edgeAlpha: 0.11 })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.strokeStyle = 'rgba(166,144,116,0.34)';
      g.lineWidth = 0.028;
      for (let x = x0; x < x1; x += 0.56) {
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
      }
    });
  }, { thickness: 0.04 });
  // Crisp porcelain rail molding
  S.round(root, 20, 0.14, 0.04, [0, 1.92, -3.26], '#ffffff', { thickness: 0.07 });

  // Arched window trim & mullions
  const framePts = archHole(0, 0, 3.24, 2.06);
  const frameInner = archHole(0, 0.12, 2.94, 1.94);
  S.sheet(root, framePts, [-3.2, 1.96, -3.25], '#ffffff', { holes: [frameInner], thickness: 0.08 });
  S.round(root, 0.09, 3.45, 0.03, [-3.2, 2.04, -3.22], '#ffffff', { thickness: 0.05 });
  S.round(root, 3.0, 0.09, 0.03, [-3.2, 3.32, -3.22], '#ffffff', { thickness: 0.05 });
  S.round(root, 3.5, 0.16, 0.05, [-3.2, 1.92, -3.14], PALETTE.birch, { thickness: 0.24 });

  const outside = buildSkyGardenOutside(S, root, -6.4);

  // Classroom chalkboard cutout prop on right-center behind teacher
  const board = S.print(root, 'prop_chalkboard', 2.85, [2.7, 0.02, -1.75], { thickness: 0.065 });
  board.rotation.y = -0.14;

  // Two cute Nordic pastel student desks & stools
  const makeDesk = (dx, dz, tint) => {
    const d = group(root, dx, 0, dz);
    S.round(d, 1.48, 0.12, 0.04, [0, 1.05, 0], PALETTE.birch, { thickness: 0.72 });
    S.round(d, 1.32, 0.22, 0.05, [0, 0.86, 0], tint, { thickness: 0.62 });
    for (const sx of [-0.56, 0.56]) {
      S.round(d, 0.10, 1.05, 0.03, [sx, 0, 0.24], PALETTE.birch, { thickness: 0.10 });
      S.round(d, 0.10, 1.05, 0.03, [sx, 0, -0.24], PALETTE.birch, { thickness: 0.10 });
    }
    // Small paper notebook on desk
    const book = S.round(d, 0.44, 0.34, 0.03, [0.18, 1.15, 0.05], '#ffffff', { thickness: 0.04 });
    book.rotation.x = -Math.PI / 2;
    return d;
  };
  makeDesk(-2.95, 0.75, PALETTE.mintCab);
  makeDesk(3.25, 0.95, '#fbe0dc');

  // Foreground Depth Hook: Pastel Paper Triangle Bunting swinging gently across top
  const bunting = group(root, 0, 5.55, 1.65);
  const flagCols = [PALETTE.lemon, '#f8b9b2', '#b3e5d8', PALETTE.lilac];
  const flags = [];
  for (let i = 0; i < 11; i++) {
    const u = (i - 5) / 5;
    const fx = u * 6.4;
    const sag = -(1 - u * u) * 0.78;
    const tri = [[-0.27, 0], [0.27, 0], [0, -0.58]];
    const fl = S.sheet(bunting, tri, [fx, sag, 0], ink(flagCols[i % 4]), {
      thickness: 0.018, edgeWidth: 0.012, pxPerUnit: 80,
    });
    fl.castShadow = false;
    fl.userData.phase = i * 0.55;
    flags.push(fl);
  }
  // Thin cotton twine curve behind flags
  const twinePts = [];
  for (let i = 0; i <= 20; i++) {
    const u = (i / 20) * 2 - 1;
    twinePts.push([u * 6.8, -(1 - u * u) * 0.78 + 0.02]);
  }
  for (let i = 20; i >= 0; i--) {
    const u = (i / 20) * 2 - 1;
    twinePts.push([u * 6.8, -(1 - u * u) * 0.78 - 0.025]);
  }
  const twine = S.sheet(bunting, twinePts, [0, 0, -0.025], '#d9c5a8', { thickness: 0.01, edgeWidth: 0.005 });
  twine.castShadow = false;

  return {
    root,
    update(t) {
      outside.update(t);
      flags.forEach((f) => {
        f.rotation.x = 0.08 + Math.sin(t * 2.1 + f.userData.phase) * 0.08;
        f.rotation.z = Math.sin(t * 1.4 + f.userData.phase) * 0.04;
      });
    },
  };
}

/**
 * STAGE B: Sweet Kitchen — Soft Peach Striped Wall (#FCE9E6) + Mint Cabinets (#CFECE4) + Blue Gingham Curtains
 */
export function kitchenStage(S, world) {
  const root = group(world);
  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], birchPaint('#f6ede1', '#e0cdb4'));
  floor.rotation.x = -Math.PI / 2;

  // Soft peach vertically striped wallpaper with window cutout on right
  const winHole = [[1.55, 2.35], [4.45, 2.35], [4.45, 5.15], [1.55, 5.15]];
  S.rect(root, 20, 10.5, [0, 0, -3.4], (A) => {
    ink(PALETTE.peachWall, '#f7dad5', { edge: '#c79c95', edgeAlpha: 0.08 })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.fillStyle = PALETTE.peachStripe;
      g.globalAlpha = 0.55;
      for (let x = x0; x < x1; x += 0.58) {
        g.fillRect(x, y0, 0.22, y1 - y0);
      }
      g.globalAlpha = 1;
    });
  }, { holes: [winHole], pxPerUnit: 42 });

  // Clean cream baseboard
  S.round(root, 20, 0.36, 0.04, [0, 0, -3.32], '#fff9f2', { thickness: 0.06 });

  // Outside bright pastel sky & garden seen through kitchen window
  const outside = buildSkyGardenOutside(S, root, -6.5);

  // Window frame + Bright Blue Gingham Check Curtains (#B8DCF5 / #FFFFFF)
  const ginghamPaint = (A) => {
    ink('#ffffff', '#f0f7fc', { edge: '#89b3d1', edgeAlpha: 0.12 })(A);
    const { x0, x1, y0, y1 } = A.box;
    A.draw((g) => {
      g.fillStyle = PALETTE.ginghamBlue;
      g.globalAlpha = 0.58;
      for (let x = x0; x < x1; x += 0.28) g.fillRect(x, y0, 0.14, y1 - y0);
      for (let y = y0; y < y1; y += 0.28) g.fillRect(x0, y, x1 - x0, 0.14);
      g.globalAlpha = 1;
    });
  };
  S.round(root, 3.16, 0.12, 0.03, [3.0, 2.28, -3.24], '#ffffff', { thickness: 0.16 });
  S.round(root, 3.16, 0.12, 0.03, [3.0, 5.14, -3.24], '#ffffff', { thickness: 0.12 });
  S.round(root, 0.10, 2.90, 0.03, [3.0, 2.34, -3.26], '#ffffff', { thickness: 0.06 });
  S.round(root, 3.00, 0.08, 0.03, [3.0, 3.74, -3.26], '#ffffff', { thickness: 0.06 });
  for (const side of [-1, 1]) {
    const curPts = side < 0
      ? [[-0.44, 0], [-0.46, 2.86], [0.46, 2.86], [0.22, 1.38], [0.42, 0]]
      : [[-0.42, 0], [-0.22, 1.38], [-0.46, 2.86], [0.46, 2.86], [0.44, 0]];
    S.sheet(root, curPts, [3.0 + side * 1.24, 2.30, -3.08], ginghamPaint, { thickness: 0.04, pxPerUnit: 68 });
    // Peach ribbon tieback
    S.round(root, 0.52, 0.14, 0.05, [3.0 + side * 1.32, 3.45, -3.00], PALETTE.coralAccent, { thickness: 0.04 });
  }
  S.round(root, 3.9, 0.10, 0.04, [3.0, 5.26, -3.02], PALETTE.birch, { thickness: 0.10 });

  // Mint pastel kitchen cabinet unit on the left-back
  const cab = group(root, -3.15, 0, -2.55);
  S.round(cab, 4.35, 2.05, 0.08, [0, 0.02, 0], ink(PALETTE.mintCab, '#b3dfd3'), { thickness: 0.72 });
  // Birch countertop
  S.round(cab, 4.55, 0.16, 0.05, [0, 2.04, 0.04], PALETTE.birch, { thickness: 0.82 });
  // 3 cabinet doors with wooden knobs
  for (let i = -1; i <= 1; i++) {
    S.round(cab, 1.22, 1.56, 0.06, [i * 1.38, 0.24, 0.39], ink('#daf2eb', PALETTE.mintCab), { thickness: 0.05 });
    S.oval(cab, 0.07, 0.07, [i * 1.38 + 0.42, 1.02, 0.44], PALETTE.birch, { thickness: 0.04 });
  }
  // Upper floating mint wall shelves with pastel jars
  for (const sy of [3.35, 4.45]) {
    S.round(cab, 3.8, 0.14, 0.04, [0, sy, -0.18], PALETTE.birch, { thickness: 0.36 });
  }
  const jars = [[-1.15, 3.49, '#ffdca8'], [-0.35, 3.49, '#fbc7cf'], [0.45, 3.49, '#c2e8f7'], [1.18, 3.49, '#e0d4f7']];
  for (const [jx, jy, jc] of jars) {
    S.round(cab, 0.46, 0.62, 0.12, [jx, jy, -0.12], jc, { thickness: 0.06 });
    S.round(cab, 0.36, 0.11, 0.04, [jx, jy + 0.60, -0.10], PALETTE.birch, { thickness: 0.06 });
  }
  // Pastel teacup & plate on top shelf
  S.round(cab, 0.72, 0.12, 0.05, [-0.55, 4.58, -0.10], '#ffffff', { thickness: 0.06 });
  S.round(cab, 0.42, 0.40, 0.10, [-0.55, 4.68, -0.10], '#ffd5ce', { thickness: 0.06 });
  S.round(cab, 0.56, 0.52, 0.14, [0.55, 4.58, -0.10], PALETTE.mintCab, { thickness: 0.06 });

  // Center round breakfast table with crisp white scalloped tablecloth + prop_honey_sweets
  const table = group(root, 1.35, 0, -0.35);
  S.round(table, 0.34, 1.42, 0.08, [0, 0, 0], PALETTE.birch, { thickness: 0.34 });
  S.round(table, 1.48, 0.14, 0.06, [0, 0.02, 0], PALETTE.birch, { thickness: 0.58 });
  const topDisc = S.oval(table, 1.45, 0.82, [0, 1.45, 0], '#ffffff', { thickness: 0.08 });
  topDisc.rotation.x = -Math.PI / 2;
  // White scalloped apron draping down around front of table
  const apronPts = P.shape.fromDrawing((g) => {
    P.draw2.rect(g, -1.42, 0.18, 2.84, 0.48, 0.04);
    for (let i = -3; i <= 3; i++) P.draw2.ell(g, i * 0.40, 0.18, 0.22, 0.16);
  }, { w: 3.3, h: 0.9, res: 64, name: 'tablecloth_apron' });
  S.sheet(table, apronPts, [0, 0.85, 0.38], ink('#ffffff', '#eef4f7', { edge: '#b5c2cc' }), { thickness: 0.03 });
  // Cutout honey & cupcakes on top of the round table!
  S.print(table, 'prop_honey_sweets', 1.42, [0.02, 1.42, 0.06], { thickness: 0.055, contact: 0.06 });

  // Soft pastel cream oval floor rug under table & bear
  const rug = S.oval(root, 3.4, 1.85, [0.15, 0.025, 0.15], (A) => {
    ink('#fff9ef', '#f2e8d8')(A);
    A.draw((g) => {
      g.strokeStyle = PALETTE.mintDeep;
      g.lineWidth = 0.05;
      g.setLineDash([0.12, 0.10]);
      g.beginPath(); g.ellipse(0, 0, 3.05, 1.58, 0, 0, Math.PI * 2); g.stroke();
    });
  }, { thickness: 0.018 });
  rug.rotation.x = -Math.PI / 2;

  return {
    root,
    update(t) {
      outside.update(t);
    },
  };
}

/**
 * STAGE C: Nighttime Bedroom — Soft Indigo/Lavender (#2D2B52 -> #4E548C), Silver Moonbeams & Paper Star Lights
 */
export function bedroomStage(S, H, world) {
  const root = group(world);
  // Deep lavender-indigo wooden floor extended forward for 9:16 framing
  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], birchPaint('#383a66', '#282a4f'));
  floor.rotation.x = -Math.PI / 2;

  // Back wall gradient indigo -> lavender with arched window
  const winHole = archHole(2.75, 2.25, 2.75, 1.85);
  S.rect(root, 20, 10.5, [0, 0, -3.4], (A) => {
    A.gradient(PALETTE.indigoDeep, PALETTE.lavenderNight, -0.05);
    A.marks('dab', { color: '#7d85c4', size: 0.10, alpha: 0.09, density: 0.25 });
  }, { holes: [winHole], pxPerUnit: 38 });
  S.round(root, 20, 0.32, 0.04, [0, 0, -3.32], '#4b4d82', { thickness: 0.06 });

  // Night sky outside window + silver crescent moon + twinkling stars
  S.rect(root, 8, 8, [2.75, 1.0, -5.8], (A) => {
    A.gradient('#1b1a3d', '#333870', -0.05);
    A.draw((g) => {
      for (let i = 0; i < 28; i++) {
        const sx = -3.4 + ((i * 1.37) % 6.8);
        const sy = 1.6 + ((i * 0.91) % 5.2);
        g.fillStyle = i % 3 === 0 ? '#fff5c4' : PALETTE.moonSilver;
        g.beginPath(); g.arc(sx, sy, 0.045 + (i % 2) * 0.025, 0, Math.PI * 2); g.fill();
      }
    });
  }, { thickness: 0.04 });

  // Silver crescent moon cutout hanging in window
  const moonPts = P.shape.fromDrawing((g) => {
    P.draw2.ell(g, 0, 0.65, 0.58, 0.58);
  }, { w: 1.4, h: 1.4, res: 48, name: 'silver_moon' });
  const moon = S.sheet(root, moonPts, [3.15, 3.65, -4.45], (A) => {
    A.gradient('#f2f7ff', PALETTE.moonSilver, 0.2);
    A.draw((g) => {
      g.fillStyle = '#252959';
      g.beginPath(); g.arc(0.24, 0.78, 0.44, 0, Math.PI * 2); g.fill();
    });
  }, { thickness: 0.03 });
  moon.castShadow = false;

  // Arched window trim
  const framePts = archHole(0, 0, 2.98, 1.88);
  const frameInner = archHole(0, 0.11, 2.70, 1.78);
  S.sheet(root, framePts, [2.75, 2.16, -3.26], '#9aa5d6', { holes: [frameInner], thickness: 0.07 });
  S.round(root, 0.08, 3.15, 0.03, [2.75, 2.25, -3.23], '#9aa5d6', { thickness: 0.05 });
  S.round(root, 2.75, 0.08, 0.03, [2.75, 3.45, -3.23], '#9aa5d6', { thickness: 0.05 });

  // Soft feathered diagonal silver moonbeam shafts streaming gently across room
  const beamMat = new THREE.MeshBasicMaterial({
    map: softBeamTexture(PALETTE.moonSilver),
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beams = [];
  for (let i = 0; i < 2; i++) {
    const geom = new THREE.PlaneGeometry(2.35 - i * 0.45, 8.8);
    const mesh = new THREE.Mesh(geom, beamMat);
    mesh.position.set(1.45 - i * 0.65, 2.75, -1.85 + i * 0.30);
    mesh.rotation.z = -0.48;
    mesh.rotation.y = -0.10;
    root.add(mesh);
    beams.push(mesh);
  }

  // Soft cream round rug where bear_bed_candy sits
  const rug = S.oval(root, 3.35, 1.95, [-0.45, 0.028, -0.35], (A) => {
    ink(PALETTE.creamRug, '#e3d9c3', { edge: '#8b8aa8' })(A);
    A.draw((g) => {
      g.strokeStyle = '#b4b8e0';
      g.lineWidth = 0.06;
      g.beginPath(); g.ellipse(0, 0, 2.95, 1.65, 0, 0, Math.PI * 2); g.stroke();
    });
  }, { thickness: 0.02 });
  rug.rotation.x = -Math.PI / 2;

  // Small pastel lavender nightstand + warm glowing bedside lamp on left
  const stand = group(root, -3.75, 0, -1.65);
  S.round(stand, 1.15, 1.18, 0.08, [0, 0.02, 0], '#6c71ad', { thickness: 0.65 });
  S.round(stand, 1.25, 0.12, 0.04, [0, 1.18, 0.02], '#d6daf5', { thickness: 0.72 });
  S.round(stand, 0.16, 0.36, 0.05, [0, 1.30, 0], '#f0e2c6', { thickness: 0.16 });
  const shade = S.sheet(stand, [[-0.36, 0], [0.36, 0], [0.22, 0.42], [-0.22, 0.42]], [0, 1.62, 0], '#fff3c4', { thickness: 0.06 });
  shade.castShadow = false;

  // Glowing pale-yellow paper star fairy light garland
  const starPts = (rOut, rIn) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const r = i % 2 === 0 ? rOut : rIn;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return pts;
  };
  const stars = [];
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4;
    const sx = u * 5.2;
    const sy = 5.35 - (1 - u * u) * 0.75;
    const st = S.sheet(root, starPts(0.24, 0.11), [sx, sy, -3.12], '#fff3b8', { thickness: 0.022, edgeWidth: 0.01 });
    st.castShadow = false;
    st.userData.phase = i * 0.85;
    stars.push(st);
  }

  // Soft coral concentric pain waves pulsing neatly around Bear's sore cheek
  const painGroup = group(root, -0.35, 1.52, 0.12);
  const painRings = [0, 1, 2].map((i) => {
    const r = 0.24 + i * 0.15;
    const ringGeom = new THREE.RingGeometry(r - 0.028, r, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f48c82',
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(ringGeom, ringMat);
    painGroup.add(m);
    return { mesh: m, mat: ringMat, idx: i };
  });

  // Bedtime lamp light registered with harness
  H.lamp(-3.6, 2.0, -1.2, 0.9, 5.2);

  return {
    root,
    painGroup,
    update(t, painPos, painStrength) {
      stars.forEach((st) => {
        const s = 0.92 + 0.14 * Math.sin(t * 2.6 + st.userData.phase);
        st.scale.setScalar(s);
      });
      beams.forEach((b, i) => {
        b.material.opacity = 0.22 + 0.04 * Math.sin(t * 0.9 + i);
      });
      painGroup.visible = painStrength > 0.02;
      if (painGroup.visible && painPos) {
        painGroup.position.set(painPos[0] + 0.16, painPos[1] - 0.18, painPos[2]);
        painRings.forEach(({ mesh, mat, idx }) => {
          const ph = (t * 1.45 + idx * 0.33) % 1;
          mesh.scale.setScalar(0.45 + ph * 1.15);
          mat.opacity = painStrength * (1 - ph) * 0.65;
        });
      }
    },
  };
}

/**
 * STAGE D: Dental Clinic — Porcelain White (#F8FCFB) + Mint Tile (#CEEEE4) + Coral Trim (#F4A698)
 */
export function clinicStage(S, world) {
  const root = group(world);
  // Crisp mint-porcelain tiled floor extended forward for 9:16 portrait
  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], tilePaint('#edf7f4', 'rgba(148,194,183,0.42)', 0.92));
  floor.rotation.x = -Math.PI / 2;

  // Back wall: upper porcelain white (#F8FCFB), lower square mint tiles (#CEEEE4), coral accent stripe (#F4A698)
  S.rect(root, 20, 10.5, [0, 0, -3.4], (A) => {
    ink(PALETTE.porcelain, '#eef7f5', { edge: '#9eb8b2', edgeAlpha: 0.08 })(A);
    const { x0, x1 } = A.box;
    A.draw((g) => {
      // Lower mint tile wainscot (0 .. 2.35)
      g.fillStyle = PALETTE.clinicMint;
      g.fillRect(x0, 0, x1 - x0, 2.35);
      g.strokeStyle = 'rgba(255,255,255,0.78)';
      g.lineWidth = 0.032;
      for (let x = Math.ceil(x0 / 0.58) * 0.58; x < x1; x += 0.58) {
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 2.35); g.stroke();
      }
      for (let y = 0.58; y < 2.35; y += 0.58) {
        g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke();
      }
    });
  }, { pxPerUnit: 44 });

  // Raised coral accent trim rail across clinic wall
  S.round(root, 20, 0.14, 0.04, [0, 2.30, -3.30], PALETTE.coralAccent, { thickness: 0.07 });
  S.round(root, 20, 0.24, 0.03, [0, 0, -3.32], '#ffffff', { thickness: 0.06 });

  // Framed happy-tooth clinic poster on wall
  const poster = group(root, -2.55, 3.35, -3.26);
  S.round(poster, 1.55, 1.85, 0.10, [0, 0, 0], PALETTE.coralAccent, { thickness: 0.06 });
  S.round(poster, 1.36, 1.66, 0.06, [0, 0.095, 0.04], '#ffffff', { thickness: 0.03 });
  S.print(poster, 'tooth_clean', 1.15, [0, 0.34, 0.08], { thickness: 0.025, contact: null });

  // Sleek white-and-mint dental supply cabinet on right-back
  const cab = group(root, 3.85, 0, -2.45);
  S.round(cab, 2.55, 2.02, 0.08, [0, 0.02, 0], '#ffffff', { thickness: 0.65 });
  S.round(cab, 2.70, 0.14, 0.05, [0, 2.02, 0.02], PALETTE.clinicMint, { thickness: 0.72 });
  for (let i = 0; i < 3; i++) {
    S.round(cab, 2.25, 0.48, 0.05, [0, 0.24 + i * 0.56, 0.35], PALETTE.porcelain, { thickness: 0.04 });
    S.round(cab, 0.52, 0.07, 0.03, [0, 0.45 + i * 0.56, 0.40], PALETTE.coralAccent, { thickness: 0.04 });
  }

  // Nordic round-leaf potted plant in left corner (multi-layered cut paper)
  const plant = group(root, -4.35, 0, -2.05);
  S.sheet(plant, [[-0.42, 0], [0.42, 0], [0.54, 0.92], [-0.54, 0.92]], [0, 0, 0], PALETTE.coralAccent, { thickness: 0.14 });
  S.round(plant, 1.16, 0.16, 0.06, [0, 0.86, 0.02], '#f8beb2', { thickness: 0.16 });
  const leafAngles = [-0.52, -0.22, 0.05, 0.32, 0.58];
  leafAngles.forEach((ang, i) => {
    const stem = group(plant, Math.sin(ang) * 0.18, 0.95, (i - 2) * 0.06);
    stem.rotation.z = ang;
    S.round(stem, 0.06, 0.95 + (i % 2) * 0.25, 0.02, [0, 0, 0], '#6ea88b', { thickness: 0.025 });
    S.oval(stem, 0.30, 0.34, [0, 1.05 + (i % 2) * 0.25, 0.02], i % 2 ? '#8bc4a6' : '#74b394', { thickness: 0.03 });
  });

  // Cutout dental chair in center-back
  S.print(root, 'prop_dental_chair', 2.48, [0.05, 0.02, -1.25], { thickness: 0.065 });

  // Gooseneck dental exam lamp curving overhead with warm circular light cone
  const lampGrp = group(root, 0.15, 0, -0.95);
  const armPts = P.shape.fromDrawing((g) => {
    P.draw2.rect(g, -0.07, 4.45, 0.14, 1.95, 0.06);
    P.draw2.rect(g, -0.07, 4.35, 1.35, 0.14, 0.06);
  }, { w: 2.2, h: 6.8, res: 56, name: 'dental_lamp_arm' });
  S.sheet(lampGrp, armPts, [-1.15, 0.0, 0], '#d8e6e4', { thickness: 0.06 });
  // Lamp head dome
  const head = S.sheet(lampGrp, [[-0.52, 0], [0.52, 0], [0.28, 0.38], [-0.28, 0.38]], [0.05, 4.12, 0.08], PALETTE.mintDeep, { thickness: 0.08 });
  head.rotation.z = -0.14;
  // Soft warm circular exam light beam cone
  const coneGeom = new THREE.ConeGeometry(1.65, 3.6, 32, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fff6d8',
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(coneGeom, coneMat);
  cone.position.set(0.05, 2.38, 0.08);
  lampGrp.add(cone);

  // Subtle floor pool under lamp
  const poolGeom = new THREE.CircleGeometry(1.45, 32);
  const poolMat = new THREE.MeshBasicMaterial({
    color: '#fff7de',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(poolGeom, poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0.05, 0.03, 0.08);
  lampGrp.add(pool);

  return {
    root,
    update(t, examFocus = 0) {
      coneMat.opacity = 0.13 + 0.07 * examFocus + 0.015 * Math.sin(t * 3.1);
      poolMat.opacity = 0.20 + 0.08 * examFocus;
    },
  };
}

/**
 * STAGE E1: Inside-Tooth Cutaway — Soft Coral (#F8C9D0) + Organic Paper Vignette Cutaway + Visual-Only Thought Bubble
 */
export function cutawayStage(S, world) {
  const root = group(world);
  // Soft coral backdrop wall & curved pink-coral gum terrace
  S.rect(root, 20, 13, [0, -0.5, -3.5], (A) => {
    A.gradient('#f2b2be', PALETTE.cutawayCoral, -0.05);
    A.marks('dab', { color: '#ffffff', size: 0.12, alpha: 0.11, density: 0.28 });
  }, { thickness: 0.05, pxPerUnit: 38 });

  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], ink('#f0a2b2', '#e0899c'));
  floor.rotation.x = -Math.PI / 2;

  // Multi-layer scalloped coral gum mounds behind the decaying tooth
  const gum1 = P.shape.hill(P.rng(6401), { w: 13, h: 1.55, bumps: 4 });
  S.sheet(root, gum1, [0, 0, -2.1], ink('#ee99ac', '#dc7e93'), { thickness: 0.08 });
  const gum2 = P.shape.hill(P.rng(6402), { w: 12, h: 1.05, bumps: 3 });
  S.sheet(root, gum2, [0.4, 0, -1.2], ink('#f6b2c0', '#e592a4'), { thickness: 0.07 });

  // Center actors inside cutaway: decaying crying tooth + happy mischievous cavity bug!
  const toothDecay = S.print(root, 'tooth_decay', 2.45, [-0.55, 0.12, -0.25], { thickness: 0.065 });
  const bugHappy = S.print(root, 'cavity_bug_happy', 1.85, [1.05, 0.42, 0.15], { thickness: 0.055, contact: 0.06 });

  // Visual-ONLY Paper Thought Bubble (ZERO TEXT!) comparing tooth_clean vs tooth_decay!
  const bubble = group(root, 2.35, 3.15, -0.55);
  const cloudPts = P.shape.radial(P.rng(6415), { rx: 1.65, ry: 0.88, lobes: 10, depth: 0.11, wobble: 0.015, n: 80 });
  S.sheet(bubble, cloudPts, [0, 0, -0.04], PALETTE.coralAccent, { thickness: 0.045, edgeWidth: 0.02 });
  S.sheet(bubble, cloudPts, [0, 0, 0.01], '#ffffff', { thickness: 0.04, edgeWidth: 0.015 }).scale.setScalar(0.94);
  // Two trailing thought-bubble dots
  S.oval(bubble, 0.19, 0.16, [-1.25, -0.82, 0.02], '#ffffff', { thickness: 0.03 });
  S.oval(bubble, 0.12, 0.10, [-1.52, -1.08, 0.02], '#ffffff', { thickness: 0.03 });
  // Inside bubble: clean tooth -> arrow -> decayed tooth (pure visual storytelling, NO text!)
  S.print(bubble, 'tooth_clean', 0.92, [-0.66, -0.42, 0.065], { thickness: 0.02, contact: null });
  const arrowPts = [[-0.22, -0.05], [0.06, -0.05], [0.06, -0.15], [0.24, 0], [0.06, 0.15], [0.06, 0.05], [-0.22, 0.05]];
  S.sheet(bubble, arrowPts, [0.0, 0.0, 0.068], PALETTE.coralAccent, { thickness: 0.016, edgeWidth: 0.008 });
  S.print(bubble, 'tooth_decay', 0.86, [0.68, -0.40, 0.065], { thickness: 0.02, contact: null });

  // Organic Paper Vignette Cutaway Mask (two layered textured dark-plum paper mats with organic wavy hole!)
  const organicRing = (outerW, outerH, rx, ry, seed) => {
    const hole = P.shape.radial(P.rng(seed), { rx, ry, lobes: 9, depth: 0.065, wobble: 0.014, n: 72 });
    const shifted = hole.map(([hx, hy]) => [hx, hy + outerH * 0.5]);
    return { outer: P.shape.rect(outerW, outerH), holes: [shifted] };
  };
  const maskGroup = group(root, 0, -2.15, 2.35);
  const mBack = organicRing(16, 10, 3.85, 2.75, 6431);
  const mFront = organicRing(16, 10, 3.65, 2.58, 6432);
  const layer1 = S.sheet(maskGroup, mBack.outer, [0, 0, -0.08], ink('#b8687c', '#8f475b'), {
    holes: mBack.holes, thickness: 0.05, pxPerUnit: 34,
  });
  const layer2 = S.sheet(maskGroup, mFront.outer, [0, 0, 0.06], ink(PALETTE.cutawayPlum, '#5c2838'), {
    holes: mFront.holes, thickness: 0.055, pxPerUnit: 34,
  });
  layer1.castShadow = false;
  layer2.castShadow = false;

  return {
    root,
    update(t, camera, target, tall) {
      // Tooth shivers gently while bug hops and pokes it playfully
      toothDecay.rotation.z = Math.sin(t * 14.0) * 0.045;
      toothDecay.position.y = 0.12 + Math.abs(Math.sin(t * 7.0)) * 0.04;
      const hop = Math.abs(Math.sin(t * 5.2));
      bugHappy.position.x = 0.98 - hop * 0.34;
      bugHappy.position.y = 0.38 + hop * 0.42;
      bugHappy.rotation.z = 0.14 - hop * 0.26;
      // Keep visual comparison thought bubble centered inside organic mask in both 16:9 and 9:16!
      bubble.position.set(tall ? 0.58 : 2.15, (tall ? 3.72 : 3.10) + Math.sin(t * 2.2) * 0.08, -0.55);
      bubble.scale.setScalar(tall ? 0.86 : 1.0);
      // Keep organic paper mask aligned around frame edges for both 16:9 and 9:16
      maskGroup.position.set(target.x, target.y - 5.0, 2.15);
      maskGroup.scale.set(tall ? 0.74 : 1.12, tall ? 1.14 : 0.96, 1);
    },
  };
}

/**
 * STAGE E2: Bright Morning Aqua Bathroom (#D8F3F8) — Round White Mirror, 3D Rainbow Bubbles, Fleeing Bug & Sparkling Tooth
 */
export function bathroomStage(S, world) {
  const root = group(world);
  // Bright aqua-white tile floor extended forward for 9:16 portrait
  const floor = S.rect(root, 28, 28, [0, 0.005, 16.0], tilePaint('#ebf9fc', 'rgba(154,214,228,0.42)', 0.85));
  floor.rotation.x = -Math.PI / 2;

  // Back wall: crisp morning aqua pastel tiles (#D8F3F8) with white grout
  S.rect(root, 20, 10.5, [0, 0, -3.4], tilePaint(PALETTE.aquaWall, 'rgba(255,255,255,0.82)', 0.62), { pxPerUnit: 46 });
  S.round(root, 20, 0.26, 0.04, [0, 0, -3.32], '#ffffff', { thickness: 0.06 });

  // Crisp bright white-framed round bathroom mirror in center-back
  const mirror = group(root, 0.0, 3.25, -3.22);
  S.oval(mirror, 1.48, 1.48, [0, 0, 0], '#ffffff', { thickness: 0.09, edgeWidth: 0.03 });
  S.oval(mirror, 1.28, 1.28, [0, 0, 0.055], (A) => {
    A.gradient('#c8f0fa', '#f3fcff', 0.35);
    A.draw((g) => {
      // Diagonal morning sunlight specular streaks across mirror glass
      g.fillStyle = 'rgba(255,255,255,0.68)';
      g.beginPath(); g.moveTo(-0.85, 0.72); g.lineTo(-0.52, 0.92); g.lineTo(0.65, -0.78); g.lineTo(0.32, -0.96); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-0.25, 0.96); g.lineTo(-0.08, 1.02); g.lineTo(0.88, -0.35); g.lineTo(0.72, -0.45); g.closePath(); g.fill();
    });
  }, { thickness: 0.03, pxPerUnit: 72 });

  // Light birch sink vanity & shelf below mirror
  const vanity = group(root, 0.0, 0, -2.55);
  S.round(vanity, 3.45, 1.62, 0.08, [0, 0.02, 0], PALETTE.birchLight, { thickness: 0.72 });
  S.round(vanity, 3.62, 0.15, 0.05, [0, 1.62, 0.03], '#ffffff', { thickness: 0.80 });
  // Pastel toothbrush cup + soap dispenser on vanity
  S.round(vanity, 0.36, 0.44, 0.08, [-1.15, 1.76, 0.14], PALETTE.coralAccent, { thickness: 0.06 });
  S.round(vanity, 0.07, 0.56, 0.02, [-1.22, 1.98, 0.16], '#7cd3c4', { thickness: 0.025 }).rotation.z = 0.22;
  S.round(vanity, 0.38, 0.48, 0.10, [1.18, 1.76, 0.14], '#ffffff', { thickness: 0.06 });
  S.round(vanity, 0.14, 0.18, 0.04, [1.18, 2.22, 0.14], PALETTE.aquaTile, { thickness: 0.05 });

  // Soft feathered golden-white morning sunlight rays from right side (fresh morning, zero orange sunset!)
  const sunMat = new THREE.MeshBasicMaterial({
    map: softBeamTexture('#fffef0'),
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 2; i++) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 9.2), sunMat);
    ray.position.set(2.8 - i * 1.4, 3.6, -1.6 + i * 0.4);
    ray.rotation.z = 0.48;
    root.add(ray);
  }

  // 22 floating iridescent rainbow pastel paper soap bubbles (kept behind/above Bear's face so never covering eyes!)
  const bubbleCols = ['#ffffff', '#ffe0ee', '#dff8ff', '#fff7cc', '#e5ddff', '#d4f7eb'];
  const bubbles = Array.from({ length: 22 }, (_, i) => {
    const r = 0.075 + (i % 4) * 0.036;
    const b = S.oval(root, r, r, [0, -5, -0.08 + (i % 3) * 0.06], (A) => {
      A.gradient(bubbleCols[i % bubbleCols.length], '#ffffff', 0.25);
      A.draw((g) => {
        g.strokeStyle = bubbleCols[(i + 2) % bubbleCols.length];
        g.lineWidth = 0.022;
        g.beginPath(); g.arc(0, 0, r * 0.86, 0, Math.PI * 2); g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.92)';
        g.beginPath(); g.arc(-r * 0.30, r * 0.30, r * 0.22, 0, Math.PI * 2); g.fill();
      });
    }, { thickness: 0.015, edgeWidth: 0.008, pxPerUnit: 120 });
    b.castShadow = false;
    // Spread around left/right and above Bear's head so bubbles frame him cleanly
    const lane = ((i % 7) - 3) * 0.48;
    const sideShift = Math.abs(lane) < 0.42 ? (i % 2 ? 0.65 : -0.65) : lane;
    b.userData = { phase: i * 0.37, spreadX: sideShift, speed: 0.52 + (i % 4) * 0.14 };
    return b;
  });

  // Fleeing cavity bug & sparkling clean tooth reveal
  const bugFlee = S.print(root, 'cavity_bug_flee', 1.48, [1.5, 1.35, 0.32], { thickness: 0.045, contact: null });
  const cleanTooth = S.print(root, 'tooth_clean', 1.55, [2.15, 2.25, -0.35], { thickness: 0.045, contact: null });
  bugFlee.visible = false;
  cleanTooth.visible = false;

  // Sparkle stars around cleanTooth
  const starPts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 0.22 : 0.07;
    starPts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const sparkles = [[-0.85, 0.65], [0.85, 0.55], [0.0, 1.05], [-0.72, -0.45], [0.78, -0.35]].map(([sx, sy], i) => {
    const st = S.sheet(cleanTooth, starPts, [sx, sy + 0.72, 0.06], i % 2 ? '#ffe985' : '#9ce8f5', {
      thickness: 0.016, edgeWidth: 0.008,
    });
    st.castShadow = false;
    st.userData.phase = i * 1.1;
    return st;
  });

  return {
    root,
    update(t, { bubblePower = 0, bubbleOrigin = [-0.4, 1.85, -0.05], fleeProgress = 0, toothReveal = 0, toothPos = [2.15, 1.72, -0.35] } = {}) {
      bubbles.forEach((b) => {
        const active = bubblePower > 0.02;
        b.visible = active;
        if (!active) return;
        const u = (t * b.userData.speed + b.userData.phase) % 1;
        b.position.set(
          bubbleOrigin[0] + b.userData.spreadX * (0.65 + u * 0.85) + Math.sin(t * 2.5 + b.userData.phase) * 0.14,
          bubbleOrigin[1] + u * 2.65,
          bubbleOrigin[2] + Math.cos(t * 2.1 + b.userData.phase) * 0.10,
        );
        const popScale = Math.sin(u * Math.PI) ** 0.45 * bubblePower;
        b.scale.setScalar(Math.max(0.01, popScale));
      });

      // Cavity bug flees frantically left -> right out of frame!
      bugFlee.visible = fleeProgress > 0.01 && fleeProgress < 0.99;
      if (bugFlee.visible) {
        bugFlee.position.set(
          THREE.MathUtils.lerp(0.85, 6.20, ease(0, 1, fleeProgress)),
          1.25 + Math.abs(Math.sin(t * 14.0)) * 0.32 + fleeProgress * 0.55,
          0.35,
        );
        bugFlee.rotation.z = -0.16 + Math.sin(t * 22.0) * 0.10;
      }

      // Clean tooth pops up & sparkles cleanly below hanging question plaque!
      cleanTooth.visible = toothReveal > 0.02;
      if (cleanTooth.visible) {
        cleanTooth.scale.setScalar(0.2 + 0.72 * toothReveal);
        cleanTooth.position.set(toothPos[0], toothPos[1] + Math.sin(t * 2.8) * 0.08, toothPos[2]);
        sparkles.forEach((st) => {
          st.scale.setScalar(0.65 + 0.45 * Math.abs(Math.sin(t * 4.2 + st.userData.phase)));
          st.rotation.z = t * 1.1 + st.userData.phase;
        });
      }
    },
  };
}
