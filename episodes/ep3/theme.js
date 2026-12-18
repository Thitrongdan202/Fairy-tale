// Episode 3 Identity & Stage: "Làng Tuyết Bắc Âu & 3 Ngôi Nhà Mặt Cắt"
// Anti-clone Nordic winter palette, open-front cutaway timber cottages with interior beds/tables/lamps,
// layered snowdrifts, frosty pine forest, hinged wooden door, and custom winter paper plaques.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard } from 'papercraft/lib/paperkit-3d.js';
import { smootherstep } from 'papercraft/lib/paper-motion.js';

export const EP3_PALETTE = {
  stock: '#f2f6fa',       // cool crisp paper stock so snow stays clean cream-white
  ground: '#d9e5f0',
  snowWhite: '#f4f7fa',
  snowShadow: '#b8d4e8',
  pineDeep: '#2d5358',
  pineMid: '#3d696d',
  skyEvening: '#4a647b',
  glowGold: '#ffd384',
  glowAmber: '#e08a3c',
  timberDark: '#5b402c',
  timberMid: '#8a6244',
  timberLight: '#b88a64',
  wallWarm: '#f4dec1',
  roofSlate: '#596e82',
  quiltBlue: '#84b0c9',
  ink: '#292c36',
};

const C = EP3_PALETTE;

export const EP3_DAY_LIGHT = {
  key: '#fff4e6',
  keyIntensity: 2.55,
  keyDir: [-0.75, 0.92, 0.58],
  fill: '#d6e6f5',
  fillIntensity: 1.05,
  fillDir: [0.45, 0.55, 1.0],
  sky: '#eef5fc',
  ground: '#b0c6db',
  skyIntensity: 0.62,
  leak: '#6d8aa8',
  softness: 0.28,
  maxPenumbra: 1.3,
  shadowExtent: 48,
  distance: 98,
  mapSize: 4096,
};

export const EP3_DAY_LENS = {
  focusBand: 0.36,
  ramp: 0.34,
  maxBlur: 14,
  nearGain: 1.4,
  farGain: 1.0,
  depthWeight: 0.8,
  taps: 36,
  highlightBoost: 0.26,
  falloff: 0.08,
  falloffTint: 0.06,
  edgeLine: 0.22,
  edgeLineColor: '#9fb4c8',
  edgeLinePx: 1.0,
  ao: 1.02,
  aoRadius: 1.45,
  aoBias: 0.08,
  aoTint: '#364d6b',
  exposure: 0.88,
  tint: [0.99, 1.0, 1.02],
  saturation: 0.96,
  contrast: 1.1,
  greenDesat: 0.14,
  shadowTint: '#2b4061',
  shadowLift: 0.05,
  haze: '#c4d8ea',
  hazeStart: 30,
  hazeEnd: 88,
  hazeAmount: 0.28,
  vignette: 0.04,
  vignetteColor: '#1f2d42',
  grain: 0.008,
  grainSize: 1.25,
  chroma: 0.4,
  sharpen: 0.26,
};

export const EP3_MOODS = {
  winterDusk: {
    key: '#e8d9e6',
    ki: 2.15,
    dir: [-0.8, 0.62, 0.54],
    fill: '#8fa9cc',
    fi: 1.08,
    sky: '#94acc9',
    skyG: '#4f647d',
    si: 0.78,
    leak: '#50678c',
    wrap: 0.38,
    glow: 1.35,
    lamp: 5.5,
    post: {
      exposure: 0.94,
      tint: [1.0, 0.99, 1.02],
      saturation: 0.96,
      contrast: 1.1,
      haze: '#7e97b8',
      hazeStart: 25,
      hazeEnd: 78,
      hazeAmount: 0.42,
      vignette: 0.08,
      vignetteColor: '#182438',
      shadowTint: '#27385c',
      shadowLift: 0.055,
    },
  },
  winterNight: {
    key: '#b9d1f7',
    ki: 1.55,
    dir: [-0.72, 0.78, 0.56],
    fill: '#7d98c9',
    fi: 0.98,
    sky: '#4a647b',
    skyG: '#28364a',
    si: 0.88,
    leak: '#31446e',
    wrap: 0.45,
    glow: 1.85,
    lamp: 8.2,
    post: {
      exposure: 0.98,
      tint: [0.98, 0.99, 1.04],
      saturation: 0.98,
      contrast: 1.08,
      haze: '#2b3e5c',
      hazeStart: 20,
      hazeEnd: 70,
      hazeAmount: 0.56,
      vignette: 0.11,
      vignetteColor: '#111a2b',
      shadowTint: '#1f2e52',
      shadowLift: 0.06,
    },
  },
  winterSleep: {
    key: '#9db6e2',
    ki: 1.05,
    dir: [-0.72, 0.78, 0.56],
    fill: '#6179ab',
    fi: 0.68,
    sky: '#324663',
    skyG: '#1c2538',
    si: 0.68,
    leak: '#233257',
    wrap: 0.46,
    glow: 1.55,
    lamp: 5.4,
    post: {
      exposure: 0.66,
      tint: [0.97, 0.98, 1.04],
      saturation: 0.9,
      contrast: 1.06,
      haze: '#1c2944',
      hazeStart: 18,
      hazeEnd: 62,
      hazeAmount: 0.68,
      vignette: 0.17,
      vignetteColor: '#0c1221',
      shadowTint: '#172240',
      shadowLift: 0.045,
    },
  },
};

export function applyEp3WinterLighting(H, t) {
  if (t < 82) {
    H.mixMood('day', 'day', 0);
  } else if (t < 152) {
    H.mixMood('day', 'winterDusk', smootherstep(82, 134, t));
  } else if (t < 174) {
    H.mixMood('winterDusk', 'winterNight', smootherstep(152, 169, t));
  } else {
    H.mixMood('winterNight', 'winterSleep', smootherstep(174, 178.9, t));
  }
}

// Village layout coordinates & connecting footpaths in snow
export const HOUSE_SPOTS = {
  bunny: [-8.8, -2.2],
  goat: [0.6, -6.4],
  deer: [9.4, -2.0],
  radishPatch: [-0.4, 2.8],
};

export const SNOW_PATH_LEFT = P2.pathLine([
  [-8.8, 0.4],
  [-4.8, 2.2],
  [-0.4, 2.8],
  [0.6, -2.8],
], { step: 0.45 });

export const SNOW_PATH_RIGHT = P2.pathLine([
  [0.6, -2.8],
  [5.2, -0.4],
  [9.4, 0.6],
], { step: 0.45 });

export function paintWinterGround(H) {
  H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts }) => {
    washes([C.snowWhite, C.snowWhite, '#e5eef6', '#cfdfed', C.snowShadow]);

    // Soft packed-snow paths winding between the 3 cutaway cottages and the radish snowdrift
    torn(bandOf(SNOW_PATH_LEFT.pts, 1.35), '#d0e0ee', 'rgba(255,255,255,0.65)');
    torn(bandOf(SNOW_PATH_LEFT.pts, 0.95), '#ecf3fa', 'rgba(255,255,255,0.85)');

    torn(bandOf(SNOW_PATH_RIGHT.pts, 1.35), '#d0e0ee', 'rgba(255,255,255,0.65)');
    torn(bandOf(SNOW_PATH_RIGHT.pts, 0.95), '#ecf3fa', 'rgba(255,255,255,0.85)');

    // Crisp radish snowdrift patch foreground-center
    const patch = Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const w = 1 + 0.08 * Math.sin(a * 3);
      return [-0.4 + Math.cos(a) * 3.1 * w, 2.8 + Math.sin(a) * 2.1 * w];
    });
    torn(patch, '#ffffff', 'rgba(184,212,232,0.55)');

    // Drifts of soft ice crystals and tiny snowy sparkles
    drifts((x, y) => {
      g.fillStyle = rnd() < 0.65 ? 'rgba(255,255,255,0.78)' : 'rgba(162,196,222,0.45)';
      g.beginPath();
      g.arc(x, y, 1.3 + rnd() * 1.1, 0, Math.PI * 2);
      g.fill();
    }, { n: 7000 });
  });
}

/**
 * Open-Front Cutaway Timber Cottage ("Nhà Mặt Cắt"):
 * Shows cozy warm-lit back wall wallpaper, round glowing window, wooden plank floor,
 * interior wooden table (with world coordinates for placing radish/cabbage props!),
 * side timber walls, steep snowy roof + smoking chimney, plus optional hinged door or quilt bed!
 */
export function createCutawayCottage(H, {
  x, z, yaw = 0,
  w = 5.4, d = 3.6, wallH = 3.3, roofH = 2.3,
  wallpaperColor = C.wallWarm,
  quiltColor = C.quiltBlue,
  hasDoor = false,
  hasBed = false,
  seed = 2001,
} = {}) {
  const root = new THREE.Group();
  const framePts = H.cardOpts(x, z);

  // 1. Interior plank floor card laying slightly proud of ground
  const floorMesh = makeCard(P2.shape.rect(w - 0.16, d), {
    paper: H.paper,
    paint: (P) => {
      P.gradient(C.timberLight, C.timberMid, 0.14);
      P.felt(0.5);
      P.marks('hatch', { color: C.timberDark, alpha: 0.35, size: 0.12, angle: 0 });
      P.innerShade(C.ink, { alpha: 0.18, blurPx: 5 });
    },
    thickness: 0.08, edgeWidth: 0.04, folds: [], seed: seed + 1, ...framePts,
  });
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.set(0, 0.04, 0);
  root.add(floorMesh);

  // 2. Interior back wall (visible straight inside the open front cross-section!)
  const backWallPts = [
    [-w / 2, 0], [w / 2, 0], [w / 2, wallH], [0, wallH + roofH * 0.85], [-w / 2, wallH],
  ];
  const backWall = makeCard(backWallPts, {
    paper: H.paper,
    paint: (P) => {
      const { box, g } = P;
      P.gradient(wallpaperColor, P2.shade(wallpaperColor, -0.14), 0.16);
      P.felt(0.5);
      // Warm timber wainscoting along lower third
      P.layer((lg) => {
        lg.fillStyle = C.timberMid;
        lg.fillRect(box.x0, 0, box.w, 1.05);
        lg.fillStyle = C.timberDark;
        lg.fillRect(box.x0, 1.02, box.w, 0.12);
      }, C.timberMid, { shadow: 0.65, lip: 0.6 });
      // Cozy glowing cottage window high on back wall
      const wx = -w * 0.2, wy = 2.05;
      P.layer((lg) => {
        lg.fillStyle = C.timberDark;
        lg.beginPath();
        lg.roundRect(wx - 0.62, wy - 0.54, 1.24, 1.08, 0.14);
        lg.fill();
      }, C.timberDark, { shadow: 0.7, lip: 0.6 });
      P.draw(() => {
        g.fillStyle = C.glowGold;
        g.beginPath();
        g.roundRect(wx - 0.5, wy - 0.42, 1.0, 0.84, 0.08);
        g.fill();
        g.strokeStyle = C.timberDark;
        g.lineWidth = 0.07;
        g.beginPath();
        g.moveTo(wx, wy - 0.42); g.lineTo(wx, wy + 0.42);
        g.moveTo(wx - 0.5, wy); g.lineTo(wx + 0.5, wy);
        g.stroke();
      });
      P.glow((gg) => {
        gg.beginPath();
        gg.roundRect(wx - 0.48, wy - 0.4, 0.96, 0.8, 0.07);
        gg.fill();
      });
      // Wall sconce warm lamp on right side of interior wall
      const lx = w * 0.28, ly = 2.25;
      P.draw(() => {
        g.fillStyle = C.timberDark;
        g.fillRect(lx - 0.06, ly - 0.2, 0.12, 0.25);
        g.fillStyle = C.glowGold;
        g.beginPath();
        g.arc(lx, ly + 0.14, 0.26, 0, Math.PI * 2);
        g.fill();
      });
      P.glow((gg) => {
        gg.beginPath();
        gg.arc(lx, ly + 0.14, 0.24, 0, Math.PI * 2);
        gg.fill();
      });
      P.innerShade(C.ink, { alpha: 0.2, blurPx: 8 });
    },
    thickness: 0.08, edgeWidth: 0.06, folds: ['bottom'], seed: seed + 5, ...framePts,
  });
  backWall.position.set(0, 0, -d * 0.48);
  H.glowing(backWall);
  root.add(backWall);

  // 3. Left & Right cutaway side walls angled nicely inward/back (never hiding the room!)
  const makeSideWall = (sx, flip) => {
    const sPts = [[0, 0], [d * 0.96, 0], [d * 0.96, wallH], [0, wallH]];
    const m = makeCard(sPts, {
      paper: H.paper,
      paint: (P) => {
        P.gradient(P2.shade(wallpaperColor, -0.05), P2.shade(C.timberLight, -0.05), 0.15);
        P.felt(0.5);
        P.layer((lg) => {
          lg.fillStyle = C.timberDark;
          lg.fillRect(0, 0, d * 0.96, 0.92);
        }, C.timberDark, { shadow: 0.6, lip: 0.5 });
        P.innerShade(C.ink, { alpha: 0.22, blurPx: 6 });
      },
      thickness: 0.08, edgeWidth: 0.05, folds: ['bottom'], back: 'mirror', seed: seed + (flip ? 9 : 11), ...framePts,
    });
    m.rotation.y = Math.PI / 2;
    m.position.set(sx, 0, d * 0.48);
    return m;
  };
  root.add(makeSideWall(-w / 2 + 0.06, false), makeSideWall(w / 2 - 0.06, true));

  // 4. Steep snowy slate roof canopy seated cleanly onto top wall/gable ridge (wide-open cutaway front!)
  const roofSlopeLen = Math.hypot(d * 0.62, roofH) + 0.45;
  const roofPitch = Math.atan2(roofH, d * 0.60);
  const paintSnowRoof = (P) => {
    const { box } = P;
    P.gradient(C.roofSlate, P2.shade(C.roofSlate, -0.18), 0.15);
    P.felt(0.55);
    P2.scallopTiles(P, box, { color: C.roofSlate, rows: 4 });
    // Thick scalloped snow cap resting over top edge
    P.layer((lg) => {
      lg.fillStyle = C.snowWhite;
      lg.beginPath();
      lg.moveTo(box.x0, box.y1);
      lg.lineTo(box.x1, box.y1);
      lg.lineTo(box.x1, box.y0 + box.h * 0.40);
      for (let i = 6; i >= 0; i--) {
        const px = box.x0 + (i / 6) * box.w;
        const py = box.y0 + box.h * (0.40 + (i % 2 === 0 ? 0.08 : -0.05));
        lg.lineTo(px, py);
      }
      lg.closePath();
      lg.fill();
    }, C.snowWhite, { shadow: 0.55, lip: 0.7 });
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 6 });
  };
  const roofOverFront = makeCard(P2.shape.rect(w + 0.75, roofSlopeLen * 0.86), {
    paper: H.paper, paint: paintSnowRoof, thickness: 0.08, edgeWidth: 0.06, folds: [], back: 'mirror', seed: seed + 15, ...framePts,
  });
  roofOverFront.position.set(0, wallH + 0.06, d * 0.08);
  roofOverFront.rotation.x = -(Math.PI / 2 - roofPitch);
  root.add(roofOverFront);

  // Brick/stone chimney anchored cleanly on the sloped roof crest
  const chim = makeCard(P2.shape.rect(0.85, 1.35), {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#7d6c64', '#5c4e48', 0.2);
      P.marks('brick', { color: '#3b302c', alpha: 0.4, size: 0.16 });
      P.layer((lg) => {
        lg.fillStyle = C.snowWhite;
        lg.fillRect(-0.46, 1.12, 0.92, 0.26);
      }, C.snowWhite, { shadow: 0.4, lip: 0.5 });
      P.innerShade(C.ink, { alpha: 0.2, blurPx: 4 });
    },
    thickness: 0.08, edgeWidth: 0.05, folds: [], back: 'mirror', seed: seed + 22, ...framePts,
  });
  chim.position.set(-w * 0.26, wallH + roofH * 0.35, -d * 0.22);
  root.add(chim);

  // 5. Interior Wooden Table placed comfortably toward room center-right
  const tableGroup = new THREE.Group();
  const tablePosLocal = new THREE.Vector3(hasBed ? 0.48 : 0.10, 0.05, -0.35);
  const tFront = makeCard(P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -0.78, 0.72, 1.56, 0.18, 0.04);
    P2.draw2.rect(g, -0.66, 0, 0.16, 0.78, 0.03);
    P2.draw2.rect(g, 0.50, 0, 0.16, 0.78, 0.03);
  }, { w: 2.0, h: 1.2, res: 75, name: `tbl_${seed}` }), {
    paper: H.paper,
    paint: (P) => {
      P.gradient(C.timberLight, C.timberDark, 0.18);
      P.felt(0.5);
      P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
    },
    thickness: 0.06, edgeWidth: 0.045, folds: ['bottom'], back: 'mirror', seed: seed + 25, ...framePts,
  });
  const tTop = makeCard(P2.shape.roundedRect(1.62, 0.85, 0.1), {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#d4a679', C.timberLight, 0.14);
      P.felt(0.45);
      P.innerShade(C.ink, { alpha: 0.15, blurPx: 4 });
    },
    thickness: 0.05, edgeWidth: 0.04, folds: [], back: 'mirror', seed: seed + 27, ...framePts,
  });
  tTop.rotation.x = -Math.PI / 2;
  tTop.position.set(0, 0.88, -0.15);
  tableGroup.add(tFront, tTop);
  tableGroup.position.copy(tablePosLocal);
  root.add(tableGroup);

  // 6. Optional Hinged Front Door (Goat's cottage!) positioned at front-right wall frame
  let doorPivot = null;
  if (hasDoor) {
    doorPivot = new THREE.Group();
    doorPivot.position.set(w * 0.42, 0.05, d * 0.46);
    const doorMesh = makeCard(P2.shape.roundedRect(1.25, 2.05, 0.12), {
      paper: H.paper,
      paint: (P) => {
        const { g } = P;
        P.gradient(C.timberMid, C.timberDark, 0.18);
        P.felt(0.5);
        P.draw(() => {
          g.fillStyle = C.glowGold;
          g.beginPath();
          g.arc(0.38, 1.0, 0.08, 0, Math.PI * 2);
          g.fill();
        });
        P.innerShade(C.ink, { alpha: 0.2, blurPx: 4 });
      },
      thickness: 0.05, edgeWidth: 0.045, folds: ['bottom'], back: 'mirror', seed: seed + 30, ...framePts,
    });
    doorMesh.position.set(-0.625, 0, 0);
    doorPivot.add(doorMesh);
    // Start slightly ajar toward outside right so room & table remain clear from front camera
    doorPivot.rotation.y = 0.25;
    root.add(doorPivot);
  }

  // 7. Optional Cozy Bed + Quilted Blanket tucked cleanly on left side of Bunny's room
  let quiltGroup = null;
  if (hasBed) {
    const bedGroup = new THREE.Group();
    bedGroup.position.set(-1.55, 0.05, -0.52);
    const bedFrame = makeCard(P2.shape.fromDrawing((g) => {
      P2.draw2.rect(g, -1.05, 0.22, 2.1, 0.34, 0.06);
      P2.draw2.rect(g, -1.05, 0, 0.22, 1.08, 0.05);
      P2.draw2.rect(g, 0.85, 0, 0.2, 0.72, 0.05);
    }, { w: 2.5, h: 1.5, res: 75, name: `bed_${seed}` }), {
      paper: H.paper,
      paint: (P) => {
        P.gradient(C.timberLight, C.timberMid, 0.15);
        P.felt(0.5);
        P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
      },
      thickness: 0.06, edgeWidth: 0.045, folds: ['bottom'], back: 'mirror', seed: seed + 33, ...framePts,
    });
    // Fluffy white pillow + blue patchwork blanket front cover (z = +0.16 so Bunny sits snugly between frame & quilt!)
    const pillow = makeCard(P2.shape.roundedRect(0.68, 0.42, 0.16), {
      paper: H.paper,
      paint: (P) => { P.gradient('#ffffff', '#e6edf5', 0.14); P.felt(0.4); P.innerShade(C.ink, { alpha: 0.14, blurPx: 3 }); },
      thickness: 0.04, edgeWidth: 0.035, folds: [], back: 'mirror', seed: seed + 35, ...framePts,
    });
    pillow.position.set(-0.56, 0.56, 0.05);

    quiltGroup = new THREE.Group();
    const quiltCard = makeCard(P2.shape.roundedRect(1.52, 0.62, 0.18), {
      paper: H.paper,
      paint: (P) => {
        const { g } = P;
        P.gradient('#a4c9de', quiltColor, 0.18);
        P.felt(0.48);
        P.layer((lg) => {
          lg.fillStyle = '#fff5d9';
          lg.fillRect(-0.76, 0.48, 1.52, 0.14);
        }, '#fff5d9', { shadow: 0.4, lip: 0.5 });
        P.draw(() => {
          g.strokeStyle = 'rgba(255,255,255,0.65)';
          g.lineWidth = 0.035;
          g.setLineDash([0.1, 0.08]);
          g.strokeRect(-0.68, 0.08, 1.36, 0.36);
          g.setLineDash([]);
        });
        P.innerShade(C.ink, { alpha: 0.15, blurPx: 4 });
      },
      thickness: 0.05, edgeWidth: 0.04, folds: ['bottom'], back: 'mirror', seed: seed + 37, ...framePts,
    });
    quiltCard.position.set(0.22, 0.20, 0.22);
    quiltGroup.add(quiltCard);

    bedGroup.add(bedFrame, pillow, quiltGroup);
    root.add(bedGroup);
  }

  // Interior warm golden point light inside cottage cutaway
  H.lamp(x, 2.0, z + 0.1, 1.4, 12.0);

  const handle = H.popup(null, null, { node: root, height: wallH + roofH, x, z, yaw, level: true, solid: 2.5 });

  // World-space anchor helpers computed cleanly from cottage origin & yaw
  const toWorld = (lx, ly, lz) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [x + lx * cy + lz * sy, ly, z - lx * sy + lz * cy];
  };

  return {
    handle,
    tableWorld: toWorld(tablePosLocal.x, 0.94, tablePosLocal.z - 0.1),
    bedWorld: toWorld(-1.55, 0.52, -0.52),
    chimneyWorld: toWorld(-w * 0.26, wallH + roofH * 0.35 + 1.5, -d * 0.22),
    frontSpotWorld: toWorld(0.0, 0.02, d * 0.65),
    doorOpenAmount(k) {
      if (doorPivot) doorPivot.rotation.y = 0.25 + k * 1.15;
    },
  };
}

/**
 * Nordic Snow-Topped Pine Tree (slotted crossCard):
 */
function buildSnowPine(rnd, height = 6.2) {
  const w = height * 0.56;
  const pts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -w * 0.11, 0, w * 0.22, height * 0.26, 0.04);
    P2.draw2.poly(g, [[-w * 0.5, height * 0.20], [w * 0.5, height * 0.20], [0, height * 0.60]]);
    P2.draw2.poly(g, [[-w * 0.42, height * 0.44], [w * 0.42, height * 0.44], [0, height * 0.80]]);
    P2.draw2.poly(g, [[-w * 0.30, height * 0.66], [w * 0.30, height * 0.66], [0, height]]);
  }, { w: w + 0.5, h: height + 0.5, res: 70, name: 'snow_pine' });

  const paint = (P) => {
    P.gradient(C.pineMid, C.pineDeep, 0.24);
    P.felt(0.55);
    P.layer((lg) => {
      lg.fillStyle = C.timberDark;
      P2.draw2.rect(lg, -w * 0.11, 0, w * 0.22, height * 0.24, 0.03);
    }, C.timberDark, { shadow: 0.7, lip: 0.6 });
    // Snow caps resting cleanly over upper edge of each pine tier
    P.layer((lg) => {
      lg.fillStyle = C.snowWhite;
      P2.draw2.poly(lg, [[-w * 0.22, height * 0.76], [w * 0.22, height * 0.76], [0, height]]);
      P2.draw2.poly(lg, [[-w * 0.30, height * 0.54], [w * 0.30, height * 0.54], [0, height * 0.78]]);
    }, C.snowWhite, { shadow: 0.6, lip: 0.75 });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 7 });
  };
  return [pts, paint];
}

export function buildWinterStage(H) {
  const rnd = P2.rng(3003);
  const sceneryHinges = [];
  const track = (h) => { sceneryHinges.push(h); return h; };

  // 1. Far snowy Nordic hills stacked cleanly across back edge
  const hillRows = [
    { x: -13, z: -16.8, w: 17, h: 6.4, col: '#b6cee2' },
    { x: 1.0, z: -18.5, w: 20, h: 7.4, col: '#adc6dc' },
    { x: 15.0, z: -17.2, w: 18, h: 6.8, col: '#b8cfe3' },
  ];
  for (const hc of hillRows) {
    const layers = [0, 1, 2].map((k) => {
      const col = P2.shade(hc.col, -0.06 + k * 0.09);
      const pts = P2.roughen(P2.shape.hill(rnd, { w: hc.w * (1 - k * 0.14), h: hc.h * (1 - k * 0.2), bumps: 3 }), rnd);
      const paint = (P) => {
        P.gradient(P2.shade(col, 0.08), P2.shade(col, -0.1), 0.1);
        P.felt(0.5);
        P.innerShade('#3b516e', { alpha: 0.16, blurPx: 8 });
      };
      return { pts, paint, d: k * 0.7 };
    });
    H.stack(hc.x, hc.z, layers, { yaw: 0, sway: 0.05 }).forEach(track);
  }

  // 2. Snowy Pine Forest framing village & right forest edge behind Deer's cottage
  const pineSpots = [
    [-14.5, -7.8, 6.4], [-11.5, -10.4, 7.0], [-5.2, -11.5, 6.8],
    [1.8, -12.6, 7.2], [7.8, -11.2, 6.6], [13.5, -9.8, 7.0],
    [15.6, -4.5, 6.6], [16.8, 1.5, 6.2], [-14.2, 1.4, 6.0],
  ];
  for (const [tx, tz, ph] of pineSpots) {
    const [pts, paint] = buildSnowPine(rnd, ph);
    track(H.popup(pts, paint, { x: tx, z: tz, cross: true, sway: 0.45 }));
  }

  // 3. Three Open-Front Cutaway Cottages
  const bunnyHouse = createCutawayCottage(H, {
    x: HOUSE_SPOTS.bunny[0], z: HOUSE_SPOTS.bunny[1], yaw: 0.24,
    wallpaperColor: '#f5e2c6', quiltColor: C.quiltBlue, hasBed: true, seed: 2100,
  });
  const goatHouse = createCutawayCottage(H, {
    x: HOUSE_SPOTS.goat[0], z: HOUSE_SPOTS.goat[1], yaw: 0.0,
    wallpaperColor: '#f6e7c4', hasDoor: true, seed: 2200,
  });
  const deerHouse = createCutawayCottage(H, {
    x: HOUSE_SPOTS.deer[0], z: HOUSE_SPOTS.deer[1], yaw: -0.24,
    wallpaperColor: '#f2dcc0', seed: 2300,
  });
  track(bunnyHouse.handle);
  track(goatHouse.handle);
  track(deerHouse.handle);

  // 4. Low snowdrift mounds framing foreground border for tilt-shift depth
  for (let fx = -12; fx <= 13; fx += 3.4) {
    const fz = 8.4 + (rnd() - 0.5) * 1.4;
    if (Math.abs(fx) < 2.5 && fz < 6) continue;
    const pts = P2.shape.mound(rnd, { w: 2.8, h: 0.85, lobes: 4, depth: 0.28 });
    const paint = (P) => {
      P.gradient('#ffffff', '#cfe0ee', 0.16);
      P.felt(0.45);
      P.innerShade('#6d89a8', { alpha: 0.16, blurPx: 4 });
    };
    track(H.popup(pts, paint, { x: fx, z: fz, scale: 1.0 + rnd() * 0.2, sway: 0.2 }));
  }

  return { sceneryHinges, bunnyHouse, goatHouse, deerHouse };
}

/**
 * Intro Plaque: Snowy Nordic Wooden Board pinned with paper snowflakes, 1 crisp line "Củ Cải Trắng".
 */
export function createWinterIntroPlaque(H) {
  const w = 8.8, h = 2.7;
  const backPts = P2.shape.roundedRect(w + 0.44, h + 0.44, 0.5);
  const frontPts = P2.shape.roundedRect(w, h, 0.42);

  const paintBack = (P) => {
    P.gradient(C.timberMid, C.timberDark, 0.15);
    P.felt(0.5);
    P.innerShade(C.ink, { alpha: 0.25, blurPx: 7 });
  };
  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient('#f6f9fc', '#e1ecf6', 0.14);
    P.felt(0.4);
    P.layer((lg) => {
      // Soft snow frost crest along top frame edge
      lg.fillStyle = '#ffffff';
      lg.fillRect(box.x0, box.y1 - 0.38, box.w, 0.38);
    }, '#ffffff', { shadow: 0.45, lip: 0.6 });
    P.draw(() => {
      g.strokeStyle = C.snowShadow;
      g.lineWidth = 0.08;
      g.beginPath();
      g.roundRect(box.x0 + 0.22, box.y0 + 0.22, box.w - 0.44, box.h - 0.44, 0.3);
      g.stroke();

      // Draw crisp 6-branch paper snowflakes on left & right corners
      const drawFlake = (fx, fy, fr) => {
        g.strokeStyle = '#7ea6c9';
        g.lineWidth = 0.045;
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI) / 3;
          g.beginPath();
          g.moveTo(fx - Math.cos(a) * fr, fy - Math.sin(a) * fr);
          g.lineTo(fx + Math.cos(a) * fr, fy + Math.sin(a) * fr);
          g.stroke();
        }
      };
      drawFlake(box.x0 + 0.72, box.y0 + box.h * 0.46, 0.28);
      drawFlake(box.x1 - 0.72, box.y0 + box.h * 0.46, 0.28);

      g.save();
      g.scale(1, -1);
      const cy = -(box.y0 + box.h * 0.5);
      const cx = (box.x0 + box.x1) * 0.5;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = `700 0.34px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      g.fillStyle = C.pineDeep;
      g.fillText('Chuyện Kể Cho Bé Mì', cx, cy - h * 0.23);

      g.font = `800 0.72px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const title = 'Củ Cải Trắng';
      g.fillStyle = 'rgba(74, 100, 123, 0.25)';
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
  ], { paper: H.paper, thickness: 0.08, edgeWidth: 0.065, pxPerUnit: 82, effects: 1, seed: 2501, folds: [] });
  node.position.y = -h * 0.5;

  // Twin thin white paper cords suspending plaque cleanly from above
  const cordMat = new THREE.MeshBasicMaterial({ color: '#e6eff7' });
  const cordL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 15, 0.02), cordMat);
  cordL.position.set(-w * 0.32, 8.2, -0.04);
  const cordR = new THREE.Mesh(new THREE.BoxGeometry(0.028, 15, 0.02), cordMat);
  cordR.position.set(w * 0.32, 8.2, -0.04);

  const pivot = new THREE.Group();
  pivot.add(node, cordL, cordR);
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
 * Ice-Blue / Warm Cream Speech Bubble Tag ("Lạnh quá!", "Ôi!", "Ngon quá!", "Khò khò..."):
 */
export function createIceBubbleTag({ paper, text, bgColor = '#f4f8fc', borderColor = '#5d86a8', width = 2.6, height = 1.12, tailOffsetX = 0, seed = 2601 } = {}) {
  const hw = width * 0.5, tailH = 0.34;
  const pts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -hw, tailH, width, height, 0.4);
    P2.draw2.poly(g, [[tailOffsetX - 0.22, tailH + 0.1], [tailOffsetX + 0.22, tailH + 0.1], [tailOffsetX, 0]]);
  }, { w: width + 0.6, h: height + tailH + 0.5, res: 82, name: `ice_tag_${seed}` });

  const mesh = makeCard(pts, {
    paper,
    paint: (P) => {
      const { g } = P;
      P.fill(bgColor);
      P.felt(0.35);
      P.draw(() => {
        g.strokeStyle = borderColor;
        g.lineWidth = 0.065;
        g.beginPath();
        g.roundRect(-hw + 0.14, tailH + 0.14, width - 0.28, height - 0.28, 0.28);
        g.stroke();
        g.save();
        g.scale(1, -1);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const fpx = text.length > 8 ? 0.38 : 0.45;
        g.font = `800 ${fpx}px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        const ty = -(tailH + height * 0.5);
        g.fillStyle = P2.rgba(borderColor, 0.2);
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
 * Bedtime Snowy Night Outro Plaque: Indigo-frosted hanging board with golden stars & snowflakes.
 */
export function createSnowOutroCard(H) {
  const w = 7.7, h = 3.25;
  const pts = P2.shape.roundedRect(w, h, 0.5);

  const board = makeCard(pts, {
    paper: H.paper,
    paint: (P) => {
      const { box, g } = P;
      P.gradient('#edf3fa', '#d8e5f5', 0.14);
      P.felt(0.4);
      P.draw(() => {
        g.strokeStyle = '#536d91';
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
        g.fillStyle = '#2d476b';
        g.fillText('Câu hỏi cho Mì nè:', cx, cy - 0.68);

        g.font = `800 0.51px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        ['Thỏ con đã tìm được', 'mấy củ cải trắng?'].forEach((ln, idx) => {
          const ly = cy + 0.08 + idx * 0.64;
          g.fillStyle = 'rgba(45, 71, 107, 0.22)';
          g.fillText(ln, cx + 0.02, ly + 0.03);
          g.fillStyle = '#1b2840';
          g.fillText(ln, cx, ly);
        });
        g.restore();
      });
      P.innerShade('#293d5e', { alpha: 0.14, blurPx: 6 });
    },
    thickness: 0.075, edgeWidth: 0.06, pxPerUnit: 84, effects: 1, seed: 2701, folds: [], back: 'mirror',
  });
  board.position.y = -h * 0.5;

  const cordMat = new THREE.MeshBasicMaterial({ color: '#c4d5eb' });
  const cordL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordL.position.set(-w * 0.28, 8.2, -0.02);
  const cordR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordR.position.set(w * 0.28, 8.2, -0.02);

  // Golden star cutouts on corners
  const starPts = P2.shape.radial(P2.rng(2710), { cx: 0, cy: 0.28, rx: 0.28, ry: 0.28, lobes: 5, depth: 0.45, spiky: true, n: 48 });
  const stars = [[-w * 0.48, 0.9, 0.08, 1.45], [w * 0.48, 0.85, 0.08, 1.5], [w * 0.44, -0.95, 0.08, 1.2]].map(([sx, sy, sz, sc], idx) => {
    const sm = makeCard(starPts, {
      paper: H.paper, paint: (P) => { P.fill('#ffe282'); P.innerShade('#87631b', { alpha: 0.15, blurPx: 3 }); },
      thickness: 0.03, edgeWidth: 0.03, folds: [], back: 'mirror', seed: 2720 + idx,
    });
    sm.scale.setScalar(sc);
    sm.position.set(sx, sy, sz);
    return { card: sm, baseY: sy, phase: idx * 1.4 };
  });

  const holder = new THREE.Group();
  holder.add(board, cordL, cordR, ...stars.map((s) => s.card));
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
    holder.rotation.z = 0;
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
