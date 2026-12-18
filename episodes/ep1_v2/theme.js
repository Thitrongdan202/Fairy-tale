// Episode 1 v2 Identity & Stage: "Nông trại ven ao ấm áp"
// Anti-clone signature palette, pond-farm stage geometry, layered lily pond, curved cedar fence,
// straw-thatch wooden duck house, hanging puppet sky props, and custom rustic/cloud card skins.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, platform } from 'papercraft/lib/paperkit-3d.js';

export const EP1_V2_PALETTE = {
  ground: '#e6d099',
  strawLight: '#f0dfaf',
  strawMid: '#dec483',
  strawDark: '#c5a45f',
  pondRim: '#efe0ba',
  pondShallow: '#63baa3',
  pondDeep: '#347d6f',
  cedarLight: '#c48d5a',
  cedarMid: '#a16b3f',
  cedarDark: '#6b4222',
  thatchGold: '#dfaa4b',
  thatchShadow: '#b87f2d',
  reedGreen: '#829c5c',
  lotusPink: '#f4a8b0',
  daisyCream: '#fff7e2',
  daisyGold: '#e99d32',
  roosterComb: '#d43c2c',
  roosterBody: '#f2dec2',
  roosterTail: '#3a5d66',
  pigPink: '#f4aeb8',
  pigSnout: '#e47a89',
  puppyCream: '#f5ebd4',
  puppySpot: '#6c4730',
  duckGold: '#f8cf48',
  duckBeak: '#e87d2e',
  mamaCream: '#fff6e4',
  windowGlow: '#ffd56e',
  skySun: '#ffcf5c',
  skyCloud: '#fff9eb',
  nightMoon: '#fff3be',
  nightCloud: '#c6d1ea',
  ink: '#3a2415',
};

const C = EP1_V2_PALETTE;

// Curved sandy-straw lane running from left farmyard past the egg nest & jade pond edge to Mama Duck's house
export const FARM_PATH = P2.pathLine([
  [-15.5, 7.2],
  [-6.8, 3.6],
  [0.0, 2.2],
  [5.4, 2.8],
  [10.2, 0.2],
  [13.6, -3.2],
], { step: 0.45 });

// Kidney-shaped jade pond outline sitting cleanly right-back behind the farm lane
export function pondPolygon() {
  const pts = [];
  const cx = 8.4, cz = -4.2;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const rx = 7.4 + 1.2 * Math.cos(a * 2 - 0.5) + 0.6 * Math.sin(a * 3);
    const rz = 4.2 + 0.85 * Math.sin(a * 2 + 0.4);
    pts.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
  }
  return pts;
}

export function paintFarmGround(H) {
  const pondPts = pondPolygon();
  let isWater = () => false;

  H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, drifts, water }) => {
    // Honey-straw paper base washes (warm golden farmyard, distinct from ep1 green meadow)
    washes([C.strawLight, C.strawMid, '#e9d399', '#d2b46e', '#ecd9a5']);

    // Soft straw nest pad at (0, 0) where the mystery egg sits
    const nestPad = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      const w = 1 + 0.08 * Math.sin(a * 3) + 0.05 * Math.cos(a * 5);
      return [Math.cos(a) * 3.8 * w, Math.sin(a) * 3.1 * w];
    });
    torn(nestPad, '#ecd9a0', 'rgba(255,248,225,0.65)');

    // Paper Jade Pond right-center back
    isWater = water(pondPts, {
      colors: [C.pondShallow, C.pondDeep],
      rim: C.pondRim,
      edge: 'torn',
      inset: 0.68,
      marks: 'ripples',
      markColor: 'rgba(244,250,242,0.65)',
      flow: 0.15,
      foam: 'rgba(252,248,232,0.55)',
      density: 1.3,
    });

    // Warm sandy farmyard path along the pond bank to Mama Duck's dock/porch
    torn(bandOf(FARM_PATH.pts, 1.5), '#d4b574', 'rgba(255,246,218,0.4)');
    torn(bandOf(FARM_PATH.pts, 1.15), '#f2e1b8', 'rgba(255,249,232,0.75)');

    // Courtyard clearing around Mama Duck's thatched wooden house
    const yard = Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      const w = 1 + 0.07 * Math.sin(a * 4);
      return [14.6 + Math.cos(a) * 4.4 * w, -4.4 + Math.sin(a) * 3.5 * w];
    });
    torn(yard, '#ebd9ab', 'rgba(255,248,228,0.6)');

    // Crisp straw flecks and tiny golden clover speckles outside water
    drifts((x, y) => {
      const wx = H.bounds ? 0 : 0; // canvas px spacing handled cleanly via path distance heuristics
      if (rnd() < 0.72) {
        g.strokeStyle = P2.rgba(rnd() < 0.5 ? '#b38f48' : '#cba964', 0.58);
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (rnd() - 0.5) * 4.5, y - 4 - rnd() * 5);
        g.stroke();
      } else {
        g.fillStyle = rnd() < 0.55 ? '#fff6dc' : '#f2c166';
        g.beginPath();
        g.arc(x, y, 1.8, 0, Math.PI * 2);
        g.fill();
      }
    }, { n: 8500 });
  });

  return isWater;
}

/**
 * Curved cedar wooden fence post + rail segment on its own hinge.
 */
function buildCurvedFenceSegment(rnd) {
  const pts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -2.0, 0.42, 4.0, 0.22, 0.04);
    P2.draw2.rect(g, -2.0, 1.02, 4.0, 0.22, 0.04);
    for (let i = -2; i <= 2; i++) {
      const px = i * 0.88 - 0.19;
      P2.draw2.rect(g, px, 0, 0.38, 1.48, 0.09);
    }
  }, { w: 4.5, h: 1.8, res: 70, name: 'cedar_fence' });

  const paint = (P) => {
    P.gradient(C.cedarLight, C.cedarMid, 0.16);
    P.felt(0.5);
    P.marks('hatch', { color: C.cedarDark, alpha: 0.28, size: 0.09, angle: 0 });
    P.layer((lg) => {
      lg.fillStyle = P2.shade(C.cedarDark, 0.15);
      for (let i = -2; i <= 2; i++) {
        lg.beginPath();
        lg.arc(i * 0.88, 1.13, 0.06, 0, Math.PI * 2);
        lg.arc(i * 0.88, 0.53, 0.06, 0, Math.PI * 2);
        lg.fill();
      }
    }, C.cedarDark, { shadow: 0.4, lip: 0.5 });
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 5 });
  };
  return [pts, paint];
}

/**
 * Rustic straw-roofed farm barn / duck cottage overlooking the jade pond.
 */
export function createPondDuckHouse(H, { x = 15.2, z = -4.8, yaw = -0.36 } = {}) {
  const w = 5.2, d = 3.9, wallH = 3.2, roofH = 2.4;

  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient(C.cedarLight, C.cedarMid, 0.14);
    P.felt(0.55);
    // Horizontal rustic wood planks
    P.draw(() => {
      g.strokeStyle = P2.rgba(C.cedarDark, 0.42);
      g.lineWidth = 0.045;
      for (let py = 0.48; py < wallH; py += 0.46) {
        g.beginPath();
        g.moveTo(box.x0, py);
        g.lineTo(box.x1, py);
        g.stroke();
      }
    });
    // Timber plinth & eaves beam
    P.layer((lg) => {
      lg.fillStyle = C.cedarDark;
      lg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, 0.36);
      lg.fillRect(box.x0 - 0.1, box.y1 - 0.3, box.w + 0.2, 0.3);
    }, C.cedarDark, { shadow: 0.7, lip: 0.55 });

    // Arched stable-style cottage door on right
    P.layer((lg) => {
      const dx = 1.05, dw = 1.35, dh = 2.1;
      lg.fillStyle = C.cedarDark;
      lg.beginPath();
      lg.roundRect(dx - dw / 2, 0.04, dw, dh, [0.58, 0.58, 0.04, 0.04]);
      lg.fill();
      lg.fillStyle = P2.shade(C.cedarLight, 0.12);
      lg.beginPath();
      lg.roundRect(dx - dw / 2 + 0.16, 0.18, dw - 0.32, dh - 0.26, [0.46, 0.46, 0.04, 0.04]);
      lg.fill();
      lg.fillStyle = C.daisyGold;
      lg.beginPath();
      lg.arc(dx + 0.36, 1.0, 0.09, 0, Math.PI * 2);
      lg.fill();
    }, C.cedarDark, { shadow: 0.85, lip: 0.7 });

    // Glowing round porthole window on left with daisy windowbox
    const wx = -1.15, wy = 1.65;
    P.layer((lg) => {
      lg.fillStyle = C.cedarDark;
      lg.beginPath();
      lg.arc(wx, wy, 0.68, 0, Math.PI * 2);
      lg.fill();
    }, C.cedarDark, { shadow: 0.8, lip: 0.65 });
    P.draw(() => {
      g.fillStyle = C.windowGlow;
      g.beginPath();
      g.arc(wx, wy, 0.52, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = C.cedarDark;
      g.lineWidth = 0.07;
      g.beginPath();
      g.moveTo(wx - 0.52, wy); g.lineTo(wx + 0.52, wy);
      g.moveTo(wx, wy - 0.52); g.lineTo(wx, wy + 0.52);
      g.stroke();
    });
    P.glow((gg) => {
      gg.beginPath();
      gg.arc(wx, wy, 0.50, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 8 });
  };

  const paintGable = (P) => {
    const { box, g } = P;
    P.gradient(C.cedarMid, C.cedarDark, 0.18);
    P.felt(0.55);
    const wx = box.x0 + box.w * 0.5, wy = wallH * 0.56;
    P.layer((lg) => {
      lg.fillStyle = C.cedarDark;
      lg.beginPath();
      lg.arc(wx, wy, 0.55, 0, Math.PI * 2);
      lg.fill();
    }, C.cedarDark, { shadow: 0.75, lip: 0.6 });
    P.draw(() => {
      g.fillStyle = C.windowGlow;
      g.beginPath();
      g.arc(wx, wy, 0.42, 0, Math.PI * 2);
      g.fill();
    });
    P.glow((gg) => {
      gg.beginPath();
      gg.arc(wx, wy, 0.40, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(C.ink, { alpha: 0.24, blurPx: 8 });
  };

  // Golden straw thatched roof with vertical straw fringe rows
  const paintRoof = (P) => {
    const { box, g, r } = P;
    P.gradient(P2.shade(C.thatchGold, 0.12), C.thatchShadow, 0.16);
    P.felt(0.6);
    P2.scallopTiles(P, box, { color: C.thatchGold, rows: 5 });
    P.draw(() => {
      g.strokeStyle = P2.rgba(C.cedarDark, 0.35);
      g.lineWidth = 0.04;
      for (let i = 0; i < 42; i++) {
        const sx = box.x0 + r() * box.w;
        const sy = box.y0 + r() * box.h;
        g.beginPath();
        g.moveTo(sx, sy);
        g.lineTo(sx + (r() - 0.5) * 0.12, sy - 0.28);
        g.stroke();
      }
    });
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 7 });
  };

  const house = boxFold({
    w, d, wallH, roofH,
    overhang: 0.4,
    paper: H.paper,
    seed: 1212,
    paints: { front: paintFront, gable: paintGable, roof: paintRoof },
    print: H.cardOpts(x, z),
  });

  H.glowing(house);
  const lx = x + Math.sin(yaw) * (d * 0.35 + 1.4);
  const lz = z + Math.cos(yaw) * (d * 0.35 + 1.4);
  H.lamp(lx, 2.2, lz, 1.2, 13.5);

  const handle = H.popup(null, null, { node: house, height: wallH + roofH, x, z, yaw, solid: 2.6 });
  return { house, handle, lanternPos: [lx, 2.2, lz] };
}

/**
 * Builds the entire Pond-Farm stage: cedar fence arc, lily pads, layered lotus waves,
 * straw-thatch house, rustic timber trees & sunflowers, foreground straw tufts, and
 * hanging puppet-wire Sun, Clouds, and Night Moon/Stars.
 */
export function buildPondFarmStage(H, isWater) {
  const rnd = P2.rng(1902);
  const sceneryHinges = [];
  const track = (h) => { sceneryHinges.push(h); return h; };

  // 1. Far layered honey-wheat hills (no bare horizon)
  const hillConfigs = [
    { x: -12, z: -16.5, w: 16, h: 6.2, col: '#b8aa75' },
    { x: 2.0, z: -18.2, w: 19, h: 7.0, col: '#aeb07d' },
    { x: 16.5, z: -17.2, w: 17, h: 6.5, col: '#b5aa74' },
    { x: 28, z: -15.5, w: 14, h: 5.8, col: '#c0ae78' },
  ];
  for (const hc of hillConfigs) {
    const layers = [0, 1, 2].map((k) => {
      const col = P2.shade(hc.col, -0.07 + k * 0.1);
      const pts = P2.roughen(P2.shape.hill(rnd, { w: hc.w * (1 - k * 0.14), h: hc.h * (1 - k * 0.22), bumps: 3 }), rnd);
      const paint = (P) => {
        P.gradient(P2.shade(col, 0.1), P2.shade(col, -0.09), 0.1);
        P.felt(0.5);
        P.marks('hatch', { color: '#fff3d1', alpha: 0.22, size: 0.08, angle: 0.6 });
        P.innerShade(C.ink, { alpha: 0.16, blurPx: 8 });
      };
      return { pts, paint, d: k * 0.7 };
    });
    H.stack(hc.x, hc.z, layers, { yaw: 0, sway: 0.06 }).forEach(track);
  }

  // 2. Curved rustic cedar wooden fence along the pond/meadow arc
  const [fencePts, fencePaint] = buildCurvedFenceSegment(rnd);
  const fenceArc = [
    [-8.8, -5.8, 0.28],
    [-4.9, -6.9, 0.12],
    [-0.9, -7.2, -0.06],
    [19.2, -3.5, -0.58],
  ];
  for (const [fx, fz, fyaw] of fenceArc) {
    track(H.popup(fencePts, fencePaint, { x: fx, z: fz, yaw: fyaw, sway: 0.1 }));
  }

  // 3. Mama Duck's wooden thatched cottage beside the pond
  const cottage = createPondDuckHouse(H, { x: 15.6, z: -4.8, yaw: -0.36 });
  track(cottage.handle);

  // Small wooden pier jutting gently into the pond edge near house
  const pierDeckPaint = (P) => {
    P.gradient(C.cedarLight, C.cedarMid, 0.1);
    P.felt(0.5);
    P.marks('hatch', { color: C.cedarDark, alpha: 0.3, size: 0.1, angle: 0 });
  };
  const pierFacePaint = (P) => {
    P.gradient(C.cedarDark, C.ink, 0.1);
    P.felt(0.5);
  };
  const pierNode = platform({
    w: 2.3, d: 2.1, h: 0.42,
    paper: H.paper, seed: 1245,
    support: false,
    paints: { face: pierFacePaint, deck: pierDeckPaint },
    print: H.cardOpts(11.6, -3.2),
  });
  track(H.popup(null, null, { node: pierNode, height: 0.42, x: 11.7, z: -2.4, yaw: -0.35, level: true }));

  // 4. Jade pond 3D layered paper wave strips & floating lily pads + lotus blooms
  const waveCrests = [];
  const wavePaint = (P) => {
    P.gradient('#8cd6c1', C.pondShallow, 0.15);
    P.felt(0.45);
    P.draw((g) => {
      g.strokeStyle = 'rgba(255,252,240,0.78)';
      g.lineWidth = 0.06;
      g.beginPath();
      g.moveTo(-1.1, 0.25);
      g.quadraticCurveTo(-0.4, 0.42, 0.0, 0.28);
      g.quadraticCurveTo(0.45, 0.42, 1.1, 0.24);
      g.stroke();
    });
    P.innerShade(C.pondDeep, { alpha: 0.25, blurPx: 4 });
  };
  const waveSpots = [[4.2, -4.6, 0.15], [7.6, -5.8, -0.08], [10.4, -4.5, 0.1], [6.4, -2.5, -0.05]];
  for (let i = 0; i < waveSpots.length; i++) {
    const [wx, wz, wyaw] = waveSpots[i];
    const wPts = P2.shape.mound(rnd, { w: 2.6, h: 0.48, lobes: 3, depth: 0.35 });
    const hWave = H.popup(wPts, wavePaint, { x: wx, z: wz, yaw: wyaw, sway: 0.25, scale: 0.92 });
    track(hWave);
    waveCrests.push({ handle: hWave, phase: i * 1.4 });
  }

  // Flat-lying cut-paper lily pads + standing pink lotus blooms
  const lilyLocations = [[5.2, -3.6, true], [8.8, -3.2, false], [7.2, -5.1, true], [11.2, -5.6, false]];
  lilyLocations.forEach(([lx, lz, hasBloom], idx) => {
    const padRadius = 0.78 + (idx % 2) * 0.14;
    const padPts = P2.shape.fromDrawing((g) => {
      g.beginPath();
      g.moveTo(0, padRadius);
      for (let k = 1; k <= 20; k++) {
        const a = 0.32 + (k / 20) * (Math.PI * 2 - 0.64);
        g.lineTo(Math.cos(a) * padRadius, Math.sin(a) * padRadius + padRadius);
      }
      g.lineTo(0, padRadius);
      g.closePath();
      g.fill();
    }, { w: padRadius * 2.4, h: padRadius * 2.4, res: 65, name: 'lily_pad' });

    const padMesh = makeCard(padPts, {
      paper: H.paper,
      paint: (P) => {
        P.gradient('#789c54', '#5c7c3e', 0.2);
        P.felt(0.5);
        P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
      },
      thickness: 0.04,
      edgeWidth: 0.04,
      folds: [],
      seed: 1300 + idx,
    });
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.set(lx, 0.05, lz + padRadius * 0.85);
    padMesh.rotation.z = idx * 1.1;
    H.scene.add(padMesh);

    if (hasBloom) {
      const lotusPts = P2.shape.fromDrawing((g) => {
        P2.draw2.ell(g, 0, 0.24, 0.42, 0.24);
        P2.draw2.ell(g, -0.22, 0.32, 0.22, 0.28, 0.35);
        P2.draw2.ell(g, 0.22, 0.32, 0.22, 0.28, -0.35);
        P2.draw2.ell(g, 0, 0.40, 0.22, 0.34);
      }, { w: 1.2, h: 1.1, res: 70, name: 'lotus_bloom' });
      const lotusPaint = (P) => {
        P.gradient('#ffdbe0', C.lotusPink, 0.2);
        P.felt(0.45);
        P.layer((lg) => {
          lg.fillStyle = C.daisyGold;
          lg.beginPath();
          lg.arc(0, 0.32, 0.11, 0, Math.PI * 2);
          lg.fill();
        }, C.daisyGold, { shadow: 0.4, lip: 0.5 });
        P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
      };
      track(H.popup(lotusPts, lotusPaint, { x: lx, z: lz, yaw: 0.08 * idx, sway: 0.35 }));
    }
  });

  // 5. Farm trees & golden pondside cattails / reeds (slotted crosses & reed fan clusters)
  const farmTreePositions = [
    [-9.8, -7.8, '#93aa5c', C.daisyCream],
    [-4.2, -10.4, '#889e55', C.daisyGold],
    [1.8, -11.4, '#9ab065', C.daisyCream],
    [14.2, -9.8, '#8ba257', C.daisyCream],
    [21.4, -7.5, '#95aa5f', C.daisyGold],
    [-11.0, 0.8, '#8da459', C.daisyCream],
    [22.0, 2.2, '#92a85c', C.daisyCream],
  ];
  for (const [tx, tz, leafCol, blCol] of farmTreePositions) {
    const h = 5.6 + rnd() * 1.5;
    const w = h * 0.78;
    const pts = P2.roughen(P2.shape.radial(rnd, {
      cx: 0, cy: h * 0.62, rx: w * 0.48, ry: h * 0.35, lobes: 8, depth: 0.17, stalk: { w: w * 0.22, base: 0 },
    }), rnd).map(([px, py]) => [px, py < 0.02 ? 0 : py]);
    const paint = (P) => {
      P.gradient(P2.shade(leafCol, 0.15), P2.shade(leafCol, -0.15), 0.3);
      P.felt(0.6);
      P.layer((lg) => {
        lg.fillStyle = C.cedarDark;
        P2.fillLimb(lg, 0, 0, 0, h * 0.3, 0, h * 0.56, w * 0.17, w * 0.07);
      }, C.cedarDark, { shadow: 0.85, lip: 0.75 });
      P.layer((lg) => {
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + P.r() * 0.3;
          const rad = (0.14 + P.r() * 0.25) * w;
          lg.fillStyle = i % 3 === 0 ? P2.shade(leafCol, -0.18) : P2.mix(leafCol, C.daisyCream, 0.28);
          P2.fillLeaf(lg, Math.cos(ang) * rad, h * 0.62 + Math.sin(ang) * rad * 0.72, w * 0.14, ang + 0.4, 0.33);
        }
      }, leafCol, { shadow: 0.8, lip: 0.8 });
      P.layer((lg) => {
        for (let i = 0; i < 5; i++) {
          P2.motif.flower(lg, (P.r() - 0.5) * w * 0.5, h * (0.5 + P.r() * 0.28), w * 0.055, blCol, C.daisyGold);
        }
      }, blCol, { shadow: 0.6, lip: 0.7 });
      P.innerShade(C.ink, { alpha: 0.22, blurPx: 8 });
    };
    track(H.popup(pts, paint, { x: tx, z: tz, cross: true, sway: 0.6, scale: 0.92 + rnd() * 0.18 }));
  }

  // Reed/cattail clusters around pond bank & soft straw tufts framing foreground
  const [reedPts, reedPaint] = P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.reedGreen);
    P2.fillLeaf(g, -0.35, 0, 1.8, Math.PI * 0.58, 0.13);
    P2.fillLeaf(g, 0.05, 0, 2.1, Math.PI * 0.50, 0.12);
    P2.fillLeaf(g, 0.38, 0, 1.65, Math.PI * 0.42, 0.13);
    P2.draw2.rect(g, -0.75, 0, 1.5, 0.38, 0.16);
    g.fillStyle = ink(C.cedarDark);
    P2.draw2.rect(g, -0.1, 1.15, 0.22, 0.68, 0.11);
    P2.draw2.rect(g, 0.36, 0.92, 0.2, 0.56, 0.1);
  }, { w: 2.2, h: 2.5, res: 75, name: 'pond_reeds' });

  // Reed/cattail clusters strictly along pond bank (keep house porch clear!)
  const reedSpots = [[2.2, -3.5], [10.6, -6.2], [11.2, -6.8], [3.1, -6.8], [18.8, -1.6]];
  for (const [rx, rz] of reedSpots) {
    track(H.popup(reedPts, reedPaint, { x: rx, z: rz, scale: 0.95 + rnd() * 0.22, sway: 0.85 }));
  }

  // Daisy & straw clumps framing foreground & sides (never inside nest clearing or walking path)
  const buildStrawTuft = (withDaisy) => {
    const pts = P2.shape.mound(rnd, { w: 2.3, h: 1.05, lobes: 6, depth: 0.34 });
    const paint = (P) => {
      P.gradient('#c7ac64', '#9e8242', 0.22);
      P.felt(0.5);
      P.layer((lg) => {
        lg.fillStyle = '#ddc47d';
        for (let i = -1; i <= 1; i++) {
          P2.fillLeaf(lg, i * 0.32, 0.04, 0.85, Math.PI / 2 - i * 0.28, 0.22);
        }
      }, '#c7ac64', { shadow: 0.45, lip: 0.65 });
      if (withDaisy) {
        P.layer((lg) => {
          P2.motif.flower(lg, -0.38, 0.56, 0.18, C.daisyCream, C.daisyGold);
          P2.motif.flower(lg, 0.36, 0.46, 0.16, C.daisyCream, C.daisyGold);
        }, C.daisyCream, { shadow: 0.55, lip: 0.7 });
      }
      P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
    };
    return [pts, paint];
  };

  const clumpCoords = [
    [-5.8, -3.2, true], [-4.8, 2.2, true], [4.6, 5.2, true], [-2.5, 4.8, false],
    [8.2, 4.6, true], [12.2, 2.5, true], [18.4, 1.4, false], [-8.4, 4.2, true],
  ];
  for (const [cx, cz, hd] of clumpCoords) {
    if (isWater(cx, cz) || FARM_PATH.dist(cx, cz) < 1.7 || Math.hypot(cx, cz) < 3.6) continue;
    const [pts, paint] = buildStrawTuft(hd);
    track(H.popup(pts, paint, { x: cx, z: cz, scale: 0.95 + rnd() * 0.25, sway: 0.85 }));
  }

  // Soft foreground straw blades near bottom edge for miniature tilt-shift framing
  for (let fx = -10.5; fx <= 20.0; fx += 3.3) {
    const fz = 8.4 + (rnd() - 0.5) * 1.4;
    if (FARM_PATH.dist(fx, fz) < 1.45) continue;
    const [pts, paint] = buildStrawTuft(rnd() < 0.5);
    track(H.popup(pts, paint, { x: fx, z: fz, scale: 1.05 + rnd() * 0.2, sway: 0.9 }));
  }

  // 6. Puppet-wire hanging Sun & Clouds (daytime upper theater)
  const skyRig = createHangingSkyProps(H);
  H.scene.add(skyRig.group);

  return { sceneryHinges, cottage, waveCrests, skyRig };
}

/**
 * Puppet-theater sun & fluffy pastel clouds suspended from thin vertical paper/twine cords
 * running above the upper frame, gently swaying on pendulums!
 */
export function createHangingSkyProps(H) {
  const root = new THREE.Group();

  const wireMat = new THREE.MeshBasicMaterial({ color: '#6b4d32' });
  const makeCord = (len = 14) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.032, len, 0.02), wireMat);
    m.position.y = len * 0.5;
    return m;
  };

  // Warm scalloped sun card suspended on a long cord
  const sunPts = P2.shape.radial(P2.rng(1401), { cx: 0, cy: 1.25, rx: 1.22, ry: 1.22, lobes: 12, depth: 0.22, n: 64 });
  const sunMesh = makeCard(sunPts, {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#ffe388', C.skySun, 0.2);
      P.felt(0.45);
      P.layer((lg) => {
        lg.fillStyle = '#fff5c8';
        lg.beginPath();
        lg.arc(0, 1.25, 0.68, 0, Math.PI * 2);
        lg.fill();
      }, '#fff5c8', { shadow: 0.55, lip: 0.7 });
      P.draw((g) => {
        g.fillStyle = P2.rgba(C.ink, 0.72);
        g.beginPath();
        g.arc(-0.24, 1.34, 0.058, 0, Math.PI * 2);
        g.arc(0.24, 1.34, 0.058, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = P2.rgba('#ef7f65', 0.55);
        g.beginPath();
        g.arc(-0.36, 1.18, 0.085, 0, Math.PI * 2);
        g.arc(0.36, 1.18, 0.085, 0, Math.PI * 2);
        g.fill();
        // U-shaped happy smile in y-up coordinates (PI..2*PI draws bottom semi-circle!)
        g.strokeStyle = P2.rgba(C.ink, 0.72);
        g.lineWidth = 0.05;
        g.beginPath();
        g.arc(0, 1.24, 0.18, 1.15 * Math.PI, 1.85 * Math.PI);
        g.stroke();
      });
      P.innerShade(C.ink, { alpha: 0.14, blurPx: 5 });
    },
    thickness: 0.055, edgeWidth: 0.05, folds: [], back: 'mirror', seed: 1402,
  });
  sunMesh.position.y = -1.25;
  const sunPivot = new THREE.Group();
  sunPivot.add(sunMesh, makeCord(15));

  // Fluffy layered paper cloud
  const makeCloud = (scale, seed) => {
    const pts = P2.shape.fromDrawing((g) => {
      P2.draw2.ell(g, -0.75, 0.65, 0.58, 0.44);
      P2.draw2.ell(g, 0.75, 0.62, 0.56, 0.42);
      P2.draw2.ell(g, 0.0, 0.92, 0.78, 0.58);
      P2.draw2.rect(g, -1.0, 0.28, 2.0, 0.46, 0.22);
    }, { w: 3.1, h: 1.9, res: 65, name: 'puppet_cloud' });
    const c = makeCard(pts, {
      paper: H.paper,
      paint: (P) => {
        P.gradient('#ffffff', C.skyCloud, 0.12);
        P.felt(0.45);
        P.innerShade('#948671', { alpha: 0.14, blurPx: 5 });
      },
      thickness: 0.05, edgeWidth: 0.045, folds: [], back: 'mirror', seed,
    });
    c.scale.setScalar(scale);
    c.position.y = -0.8 * scale;
    const p = new THREE.Group();
    p.add(c, makeCord(15));
    return p;
  };
  const cloudL = makeCloud(0.95, 1410);
  const cloudR = makeCloud(0.82, 1420);
  root.add(sunPivot, cloudL, cloudR);

  const update = (camPos, target, t, isVertical, hideT = 0) => {
    // Place hanging props far up in the sky plane behind foreground focal subjects so cords run out of frame
    const fwd = new THREE.Vector3().subVectors(target, camPos).normalize();
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    const lift = 1 - hideT;
    const liftY = hideT * 10.0;
    const sunSide = isVertical ? 2.2 : 5.2;
    const sunUp = (isVertical ? 5.6 : 2.9) + liftY;
    const placeHanging = (obj, sideOff, upOff, distOff, swayPh) => {
      obj.position.copy(target)
        .addScaledVector(right, sideOff)
        .addScaledVector(up, upOff)
        .addScaledVector(fwd, distOff);
      obj.lookAt(camPos.x, obj.position.y + 0.5, camPos.z);
      obj.rotation.z = Math.sin(t * 0.85 + swayPh) * 0.045;
      obj.visible = lift > 0.04;
    };

    placeHanging(sunPivot, sunSide, sunUp, 2.2, 0.0);
    placeHanging(cloudL, isVertical ? -2.35 : -5.6, (isVertical ? 5.2 : 2.65) + liftY, 2.8, 1.8);
    placeHanging(cloudR, isVertical ? 0.45 : 1.8, (isVertical ? 6.2 : 3.25) + liftY, 3.4, 3.1);
  };

  return { group: root, update };
}

/**
 * Intro Plaque: Rustic rounded timber sign pinned with cut-paper white/gold daisies,
 * guaranteeing "Quả Trứng Của Ai?" stays cleanly on 1 single crisp line!
 */
export function createRusticPlaque(H) {
  const width = 9.0, height = 2.75;
  const backPts = P2.shape.roundedRect(width + 0.46, height + 0.46, 0.55);
  const frontPts = P2.shape.roundedRect(width, height, 0.46);

  const paintBack = (P) => {
    P.gradient(C.cedarMid, C.cedarDark, 0.14);
    P.felt(0.5);
    P.innerShade(C.ink, { alpha: 0.25, blurPx: 8 });
  };

  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient('#fdf4dc', '#f5e4bd', 0.12);
    P.felt(0.45);
    // Double rustic cedar & gold-stitch border
    P.draw(() => {
      const m = 0.2;
      g.strokeStyle = C.cedarMid;
      g.lineWidth = 0.09;
      g.beginPath();
      g.roundRect(box.x0 + m, box.y0 + m, box.w - m * 2, box.h - m * 2, 0.34);
      g.stroke();

      g.strokeStyle = P2.rgba(C.daisyGold, 0.8);
      g.lineWidth = 0.04;
      g.setLineDash([0.16, 0.1]);
      g.beginPath();
      g.roundRect(box.x0 + 0.33, box.y0 + 0.33, box.w - 0.66, box.h - 0.66, 0.24);
      g.stroke();
      g.setLineDash([]);
    });
    // Paper daisies pinned at top-left & bottom-right corners (plus tiny cream egg emblem top-right!)
    P.layer((lg) => {
      P2.motif.flower(lg, box.x0 + 0.68, box.y1 - 0.64, 0.34, C.daisyCream, C.daisyGold);
      P2.motif.flower(lg, box.x1 - 0.68, box.y0 + 0.64, 0.32, C.daisyCream, C.daisyGold);
      // Small oval paper egg pin at bottom-left
      lg.fillStyle = '#fff9eb';
      lg.beginPath();
      lg.ellipse(box.x0 + 0.68, box.y0 + 0.66, 0.18, 0.24, -0.18, 0, Math.PI * 2);
      lg.fill();
    }, C.daisyCream, { shadow: 0.7, lip: 0.75 });

    // Single crisp title line + warm header
    P.draw(() => {
      g.save();
      g.scale(1, -1);
      const cy = -(box.y0 + box.h * 0.5);
      const cx = (box.x0 + box.x1) * 0.5;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = `700 0.35px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      g.fillStyle = C.cedarDark;
      g.fillText('Chuyện Kể Cho Bé Mì', cx, cy - height * 0.24);

      // Guaranteed 1-line title fit
      g.font = `800 0.68px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const title = 'Quả Trứng Của Ai?';
      g.fillStyle = P2.rgba(C.cedarMid, 0.24);
      g.fillText(title, cx + 0.025, cy + height * 0.12 + 0.03);
      g.fillStyle = C.ink;
      g.fillText(title, cx, cy + height * 0.12);
      g.restore();
    });
    P.innerShade(C.ink, { alpha: 0.14, blurPx: 6 });
  };

  const node = layeredCard([
    { pts: backPts.map(([x, y]) => [x, y - 0.23]), paint: paintBack, z: 0 },
    { pts: frontPts, paint: paintFront, z: 0.22 },
  ], { paper: H.paper, thickness: 0.08, edgeWidth: 0.07, pxPerUnit: 80, effects: 1, seed: 1501, folds: [] });

  node.position.y = -height * 0.5;
  const pivot = new THREE.Group();
  pivot.add(node);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0, targetOpen = 0, waitT = 0, vel = 0;
  const setOpen = (isOpen, delay = 0) => { targetOpen = isOpen ? 1 : 0; waitT = delay; };
  const update = (dt) => {
    if (waitT > 0) { waitT -= dt; return; }
    const w = 2 * Math.PI * 1.45, z = 0.68;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (w * w * (targetOpen - openVal) - 2 * z * w * vel) * h;
      openVal += vel * h;
    }
    const p = Math.max(0, Math.min(1.12, openVal));
    pivot.rotation.x = (-Math.PI * 0.52) * (1 - p);
    root.visible = p > 0.02;
  };
  const reset = () => {
    openVal = 0; targetOpen = 0; waitT = 0; vel = 0;
    pivot.rotation.x = -Math.PI * 0.52;
    root.visible = false;
  };
  reset();
  return { group: root, pivot, setOpen, update, reset };
}

/**
 * Signature SFX Speech Bubble Tag: scalloped/rounded speech bubble with a pointed tail
 * pointing downward toward the character's head, mounted cleanly above each speaker.
 */
export function createSpeechBubbleTag({
  paper,
  text = 'Ò ó o!',
  bgColor = '#fff8e8',
  borderColor = '#d44d3a',
  textColor = '#3a2415',
  tailOffsetX = 0,
  width = 2.65,
  height = 1.15,
  seed = 1601,
} = {}) {
  const hw = width * 0.5;
  const tailH = 0.36;
  const pts = P2.shape.fromDrawing((g) => {
    // Bubble body sits at y = [tailH .. tailH + height]
    P2.draw2.rect(g, -hw, tailH, width, height, 0.42);
    // Pointed speech tail connected smoothly down to y = 0
    P2.draw2.poly(g, [
      [tailOffsetX - 0.24, tailH + 0.12],
      [tailOffsetX + 0.24, tailH + 0.12],
      [tailOffsetX, 0.0],
    ]);
  }, { w: width + 0.6, h: height + tailH + 0.5, res: 80, name: `bubble_${seed}` });

  const paint = (P) => {
    const { box, g } = P;
    P.fill(bgColor);
    P.felt(0.4);
    P.draw(() => {
      g.strokeStyle = borderColor;
      g.lineWidth = 0.068;
      g.beginPath();
      g.roundRect(-hw + 0.14, tailH + 0.14, width - 0.28, height - 0.28, 0.3);
      g.stroke();

      g.save();
      g.scale(1, -1);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const fontPx = text.length > 7 ? 0.39 : 0.46;
      g.font = `800 ${fontPx}px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const ty = -(tailH + height * 0.5);
      g.fillStyle = P2.rgba(borderColor, 0.22);
      g.fillText(text, 0.02, ty + 0.025);
      g.fillStyle = textColor;
      g.fillText(text, 0, ty);
      g.restore();
    });
    P.innerShade(C.ink, { alpha: 0.12, blurPx: 4 });
  };

  const mesh = makeCard(pts, {
    paper, paint, thickness: 0.06, edgeWidth: 0.06, pxPerUnit: 82, effects: 1, seed, folds: [], back: 'mirror',
  });
  mesh.position.y = -(tailH + height * 0.5);
  const pivot = new THREE.Group();
  pivot.add(mesh);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0, targetOpen = 0, waitT = 0, vel = 0;
  const setOpen = (isOpen, delay = 0) => { targetOpen = isOpen ? 1 : 0; waitT = delay; };
  const update = (dt) => {
    if (waitT > 0) { waitT -= dt; return; }
    const w = 2 * Math.PI * 1.9, z = 0.62;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (w * w * (targetOpen - openVal) - 2 * z * w * vel) * h;
      openVal += vel * h;
    }
    const p = Math.max(0, Math.min(1.12, openVal));
    pivot.rotation.x = (-Math.PI * 0.5) * (1 - p);
    root.visible = p > 0.03;
  };
  const reset = () => {
    openVal = 0; targetOpen = 0; waitT = 0; vel = 0;
    pivot.rotation.x = -Math.PI * 0.5;
    root.visible = false;
  };
  reset();
  return { group: root, pivot, setOpen, update, reset };
}

/**
 * Outro Question Card: Pastel Cloud Plaque with Crescent Moon & Hanging Twine Cords,
 * lowering gently into the upper focal plane at bedtime!
 */
export function createMoonOutroCard(H) {
  const w = 7.4, h = 3.2;
  const cloudPts = P2.shape.fromDrawing((g) => {
    P2.draw2.rect(g, -w * 0.44, 0.25, w * 0.88, h - 0.5, 0.55);
    P2.draw2.ell(g, -w * 0.32, h * 0.52, 1.35, 1.25);
    P2.draw2.ell(g, w * 0.32, h * 0.52, 1.35, 1.25);
    P2.draw2.ell(g, 0, h * 0.58, 2.25, 1.35);
    P2.draw2.ell(g, -w * 0.18, h * 0.36, 1.85, 1.12);
    P2.draw2.ell(g, w * 0.18, h * 0.36, 1.85, 1.12);
  }, { w: w + 1.2, h: h + 1.1, res: 75, name: 'outro_cloud' });

  const paintCloud = (P) => {
    const { box, g } = P;
    P.gradient('#fdf7ea', '#eaeef9', 0.15);
    P.felt(0.45);
    P.draw(() => {
      g.strokeStyle = P2.rgba('#6c7bb5', 0.65);
      g.lineWidth = 0.055;
      g.setLineDash([0.16, 0.1]);
      g.beginPath();
      g.roundRect(-w * 0.4, 0.42, w * 0.8, h - 0.84, 0.42);
      g.stroke();
      g.setLineDash([]);

      g.save();
      g.scale(1, -1);
      const cy = -(box.y0 + box.h * 0.5);
      const cx = (box.x0 + box.x1) * 0.5;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      g.font = `700 0.36px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      g.fillStyle = '#3b376e';
      g.fillText('Câu hỏi cho Mì nè:', cx + 0.18, cy - 0.62);

      g.font = `800 0.53px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const lines = ['Ai đã nhìn thấy', 'quả trứng đầu tiên?'];
      lines.forEach((ln, idx) => {
        const ly = cy + 0.12 + idx * 0.64;
        g.fillStyle = 'rgba(72,78,136,0.22)';
        g.fillText(ln, cx + 0.18 + 0.02, ly + 0.03);
        g.fillStyle = '#25214a';
        g.fillText(ln, cx + 0.18, ly);
      });
      g.restore();
    });
    P.innerShade('#3b376e', { alpha: 0.14, blurPx: 6 });
  };

  const cloudMesh = makeCard(cloudPts, {
    paper: H.paper, paint: paintCloud, thickness: 0.075, edgeWidth: 0.06, pxPerUnit: 82, effects: 1, seed: 1701, folds: [], back: 'mirror',
  });
  cloudMesh.position.y = -h * 0.5;

  // Crescent Moon cut-paper medallion overlapping upper-left corner cleanly (single closed smooth crescent)
  const moonPts = P2.shape.fromDrawing((g) => {
    const pts = [];
    const cy = 1.05, rOut = 0.72, rIn = 0.58;
    for (let i = 0; i <= 24; i++) {
      const a = 0.38 * Math.PI + (i / 24) * 1.24 * Math.PI;
      pts.push([Math.cos(a) * rOut, cy + Math.sin(a) * rOut]);
    }
    for (let i = 24; i >= 0; i--) {
      const a = 0.42 * Math.PI + (i / 24) * 1.16 * Math.PI;
      pts.push([0.34 + Math.cos(a) * rIn, cy + Math.sin(a) * rIn]);
    }
    P2.draw2.poly(g, pts);
  }, { w: 2.4, h: 2.2, res: 85, name: 'crescent_moon' });

  const moonMesh = makeCard(moonPts, {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#fff9cf', C.nightMoon, 0.16);
      P.felt(0.4);
      P.innerShade('#947422', { alpha: 0.16, blurPx: 4 });
    },
    thickness: 0.048, edgeWidth: 0.048, pxPerUnit: 85, effects: 1, seed: 1705, folds: [], back: 'mirror', glowColor: '#ffe994',
  });
  moonMesh.position.set(-w * 0.36, -0.45, 0.09);

  // Two thin paper cords suspending the outro plaque from above
  const cordMat = new THREE.MeshBasicMaterial({ color: '#c4b8d8' });
  const cordL = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordL.position.set(-w * 0.25, 8.2, -0.02);
  const cordR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 14, 0.02), cordMat);
  cordR.position.set(w * 0.25, 8.2, -0.02);

  // Small dangling bedtime stars beside the plaque
  const starPts = P2.shape.radial(P2.rng(1710), { cx: 0, cy: 0.28, rx: 0.28, ry: 0.28, lobes: 5, depth: 0.45, spiky: true, n: 48 });
  const stars = [[-w * 0.56, 0.72, 0.08, 1.55], [w * 0.55, 0.52, 0.08, 1.65], [w * 0.50, -0.95, 0.08, 1.35]].map(([sx, sy, sz, sc], idx) => {
    const sm = makeCard(starPts, {
      paper: H.paper,
      paint: (P) => { P.fill('#ffea9f'); P.innerShade('#8c6b21', { alpha: 0.16, blurPx: 3 }); },
      thickness: 0.03, edgeWidth: 0.035, folds: [], back: 'mirror', seed: 1720 + idx,
    });
    sm.scale.setScalar(sc);
    sm.position.set(sx, sy, sz);
    return { card: sm, baseY: sy, phase: idx * 1.4 };
  });

  const holder = new THREE.Group();
  holder.add(cloudMesh, moonMesh, cordL, cordR, ...stars.map((s) => s.card));
  const root = new THREE.Group();
  root.add(holder);

  let dropVal = 0, targetDrop = 0, vel = 0;
  const setOpen = (isOpen) => { targetDrop = isOpen ? 1 : 0; };
  const update = (dt, t) => {
    const wFreq = 2 * Math.PI * 1.15, damp = 0.72;
    const n = Math.max(1, Math.ceil(dt * 120)), hStep = dt / n;
    for (let i = 0; i < n; i++) {
      vel += (wFreq * wFreq * (targetDrop - dropVal) - 2 * damp * wFreq * vel) * hStep;
      dropVal += vel * hStep;
    }
    const p = Math.max(0, Math.min(1.08, dropVal));
    // Descends smoothly on strings from upper frame
    holder.position.y = (1 - p) * 11.5;
    holder.rotation.z = Math.sin(t * 0.95) * 0.025 * p;
    root.visible = p > 0.03;
    if (root.visible) {
      for (const st of stars) {
        st.card.position.y = st.baseY + Math.sin(t * 1.5 + st.phase) * 0.14;
      }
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
