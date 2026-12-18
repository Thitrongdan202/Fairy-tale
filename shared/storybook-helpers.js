// Reusable 9:16 pop-up storybook helpers: camera director, layered paper cards/tags, nature & cottage builders
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard, boxFold, paperMaterial, edgeColorFor } from 'papercraft/lib/paperkit-3d.js';
import { polarCameraPos, checkContinuity, smootherstep } from 'papercraft/lib/paper-motion.js';

export const easeInOutSine = (u) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u)));

/**
 * Evaluates smooth camera keyframes with gentle holds & micro tripod drift.
 * Each keyframe: { t, target: [x,y,z], dist, pitchDeg, azimDeg, drift }
 */
export function createCameraDirector(keyframes, { duration = 78, fps = 30, drift = 0.08 } = {}) {
  const lerp = (a, b, k) => a + (b - a) * k;
  const evalCam = (t) => {
    const kf = keyframes;
    let i = 0;
    while (i < kf.length - 2 && t >= kf[i + 1].t) i++;
    const a = kf[i], b = kf[Math.min(kf.length - 1, i + 1)];
    const span = Math.max(1e-5, b.t - a.t);
    const u = Math.max(0, Math.min(1, (t - a.t) / span));
    const k = a.ease === 'smoother' ? smootherstep(0, 1, u) : easeInOutSine(u);

    const tgt = [
      lerp(a.target[0], b.target[0], k),
      lerp(a.target[1], b.target[1], k),
      lerp(a.target[2], b.target[2], k),
    ];
    const dist = lerp(a.dist, b.dist, k);
    const pitchDeg = lerp(a.pitchDeg, b.pitchDeg, k);
    const azimDeg = lerp(a.azimDeg, b.azimDeg, k);
    const azim = (azimDeg * Math.PI) / 180;
    const dAmt = lerp(a.drift ?? drift, b.drift ?? drift, k);
    const pos = polarCameraPos({ target: tgt, azim, pitchDeg, dist, time: t, drift: dAmt });
    return { tgt, pos, yaw: azim, azim, pitchDeg, dist };
  };

  const check = checkContinuity(evalCam, { duration, fps, maxPosStep: 0.45, maxDistStep: 0.45, maxPitchStep: 2.5 });
  if (!check.ok) console.warn('StoryDirector continuity issue:', check.issues.slice(0, 5));
  return { evalCam, check };
}

/**
 * Positions an upper-frame paper card (title banner or outro question card) at the exact focal depth
 * of the camera target so tilt-shift keeps every word crisp and distortion-free.
 */
export function placeFocalOverlayCard(group, camPos, target, { screenUp = 4.9, side = 0, towardCam = 0.15 } = {}) {
  const fwd = new THREE.Vector3().subVectors(target, camPos).normalize();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(fwd, worldUp).normalize();
  const camUp = new THREE.Vector3().crossVectors(right, fwd).normalize();

  group.position.copy(target)
    .addScaledVector(camUp, screenUp)
    .addScaledVector(right, side)
    .addScaledVector(fwd, -towardCam);
  // Face the camera squarely so there is zero perspective skew
  group.lookAt(camPos.x, camPos.y, camPos.z);
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

/**
 * Layered cut-paper title plaque or bedtime question card.
 * Returns { group, pivot, setOpen(open, delay), update(dt) } with springy hinge rotation about bottom edge.
 */
export function createStoryCard({
  paper,
  width = 8.4,
  height = 3.6,
  backColor = '#e8c49a',
  faceColor = '#fdf5e3',
  borderColor = '#d6825c',
  headerColor = null,
  textColor = '#3f2b1e',
  accentColor = '#e69b56',
  header = '',
  title = '',
  titleSize = 0.72,
  headerSize = 0.34,
  stars = true,
  seed = 501,
} = {}) {
  const backPts = P2.shape.roundedRect(width + 0.42, height + 0.42, 0.52);
  const frontPts = P2.shape.roundedRect(width, height, 0.44);

  const paintBack = (P) => {
    P.gradient(P2.shade(backColor, 0.08), P2.shade(backColor, -0.06), 0.15);
    P.felt(0.55);
    P.innerShade('#4a2b16', { alpha: 0.22, blurPx: 8 });
  };

  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient(faceColor, P2.shade(faceColor, -0.06), 0.1);
    P.felt(0.45);
    // Inset stitched paper border
    P.draw(() => {
      const m = 0.22;
      g.strokeStyle = P2.rgba(borderColor, 0.68);
      g.lineWidth = 0.065;
      g.setLineDash([0.18, 0.12]);
      g.beginPath();
      g.roundRect(box.x0 + m, box.y0 + m, box.w - m * 2, box.h - m * 2, 0.32);
      g.stroke();
      g.setLineDash([]);

      if (stars) {
        const starPts = [[box.x0 + 0.62, box.y1 - 0.56, 0.2], [box.x1 - 0.62, box.y1 - 0.56, 0.18], [box.x0 + 0.58, box.y0 + 0.55, 0.14], [box.x1 - 0.58, box.y0 + 0.55, 0.16]];
        g.fillStyle = accentColor;
        for (const [sx, sy, sr] of starPts) {
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = (k * Math.PI) / 4;
            const rr = k % 2 === 0 ? sr : sr * 0.42;
            const px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr;
            if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.fill();
        }
      }

      // Canvas Y is flipped (-ppu in printCard), so flip locally for upright crisp text
      g.save();
      g.scale(1, -1);
      const cy = -(box.y0 + box.h * 0.5);
      const cx = (box.x0 + box.x1) * 0.5;
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      if (header) {
        g.font = `700 ${headerSize}px "Quicksand", "Nunito", "Segoe UI", sans-serif`;
        g.fillStyle = headerColor || borderColor;
        g.fillText(header, cx, cy - height * 0.25);
      }

      g.font = `800 ${titleSize}px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const lines = wrapLines(g, title, width * 0.82);
      const lineH = titleSize * 1.24;
      const startY = cy + (header ? height * 0.08 : 0) - ((lines.length - 1) * lineH) * 0.5;
      lines.forEach((ln, idx) => {
        const ly = startY + idx * lineH;
        g.fillStyle = P2.rgba(borderColor, 0.28);
        g.fillText(ln, cx + 0.025, ly + 0.03);
        g.fillStyle = textColor;
        g.fillText(ln, cx, ly);
      });
      g.restore();
    });
    P.innerShade('#4a2e18', { alpha: 0.16, blurPx: 6 });
  };

  const node = layeredCard([
    { pts: backPts.map(([x, y]) => [x, y - 0.21]), paint: paintBack, z: 0 },
    { pts: frontPts, paint: paintFront, z: 0.22 },
  ], { paper, thickness: 0.08, edgeWidth: 0.07, pxPerUnit: 76, effects: 1, seed, folds: [] });

  // Center card vertically around its own mid-axis so fold rotation looks like an opening pop-up plaque
  node.position.y = -height * 0.5;
  const pivot = new THREE.Group();
  pivot.add(node);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0;
  let targetOpen = 0;
  let waitT = 0;
  let vel = 0;
  const setOpen = (isOpen, delay = 0) => {
    targetOpen = isOpen ? 1 : 0;
    waitT = delay;
  };
  const update = (dt) => {
    if (waitT > 0) {
      waitT -= dt;
      return;
    }
    const w = 2 * Math.PI * 1.45, z = 0.68;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = w * w * (targetOpen - openVal) - 2 * z * w * vel;
      vel += a * h;
      openVal += vel * h;
    }
    const p = Math.max(0, Math.min(1.12, openVal));
    // Fold flat backward (-PI/2) when closed, upright (0) when open
    pivot.rotation.x = (-Math.PI * 0.52) * (1 - p);
    root.visible = p > 0.02;
  };
  const reset = () => {
    openVal = 0;
    targetOpen = 0;
    waitT = 0;
    vel = 0;
    pivot.rotation.x = -Math.PI * 0.52;
    root.visible = false;
  };
  reset();
  return { group: root, pivot, setOpen, update, reset };
}

/**
 * Small die-cut sound-effect paper tag ("Ò ó o!", "Ục ịch!", "Gâu gâu!", "Tách!", "Vít vít!").
 * Built as a clean scalloped/cloud paper badge (no long vertical stick) so it hovers cleanly above
 * or beside a character on its own hinge without piercing through characters below.
 */
export function createSoundTag({
  paper,
  text = 'Ò ó o!',
  bgColor = '#fff7e6',
  borderColor = '#d96b4d',
  textColor = '#4a2e1d',
  width = 2.65,
  height = 1.18,
  seed = 801,
} = {}) {
  const cardPts = P2.shape.roundedRect(width, height, 0.42);

  const paint = (P) => {
    const { box, g } = P;
    P.fill('#ead9b8');
    P.layer((lg) => {
      lg.fillStyle = bgColor;
      lg.beginPath();
      lg.roundRect(box.x0 + 0.08, box.y0 + 0.08, box.w - 0.16, box.h - 0.16, 0.34);
      lg.fill();
    }, bgColor, { lip: 1.0, shadow: 0.9, rim: 0.5 });

    P.draw(() => {
      g.strokeStyle = borderColor;
      g.lineWidth = 0.065;
      g.beginPath();
      g.roundRect(box.x0 + 0.14, box.y0 + 0.14, box.w - 0.28, box.h - 0.28, 0.28);
      g.stroke();

      g.save();
      g.scale(1, -1);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const fontPx = text.length > 7 ? 0.38 : 0.45;
      g.font = `800 ${fontPx}px "Baloo 2", "Quicksand", "Nunito", "Segoe UI", sans-serif`;
      const ty = -(box.y0 + box.h * 0.5);
      g.fillStyle = P2.rgba(borderColor, 0.25);
      g.fillText(text, 0.02, ty + 0.025);
      g.fillStyle = textColor;
      g.fillText(text, 0, ty);
      g.restore();
    });
  };

  const mesh = makeCard(cardPts, {
    paper,
    paint,
    thickness: 0.07,
    edgeWidth: 0.065,
    pxPerUnit: 76,
    effects: 1,
    seed,
    folds: [],
    back: 'mirror',
  });
  mesh.position.y = -height * 0.5;
  const pivot = new THREE.Group();
  pivot.add(mesh);
  const root = new THREE.Group();
  root.add(pivot);

  let openVal = 0, targetOpen = 0, waitT = 0, vel = 0;
  const setOpen = (isOpen, delay = 0) => { targetOpen = isOpen ? 1 : 0; waitT = delay; };
  const update = (dt) => {
    if (waitT > 0) { waitT -= dt; return; }
    const w = 2 * Math.PI * 1.85, z = 0.62;
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = w * w * (targetOpen - openVal) - 2 * z * w * vel;
      vel += a * h;
      openVal += vel * h;
    }
    const p = Math.max(0, Math.min(1.12, openVal));
    pivot.rotation.x = (-Math.PI * 0.52) * (1 - p);
    root.visible = p > 0.03;
  };
  const reset = () => {
    openVal = 0; targetOpen = 0; waitT = 0; vel = 0;
    pivot.rotation.x = -Math.PI * 0.52;
    root.visible = false;
  };
  reset();
  return { group: root, pivot, setOpen, update, reset };
}

// ---- Reusable storybook meadow & cottage piece builders ------------------------------------------------------------

export function buildMeadowTree(rnd, { leafColor, trunkColor, blossomColor, inkColor }) {
  const h = 6.2 + rnd() * 2.0;
  const w = h * (0.76 + rnd() * 0.1);
  const pts = P2.roughen(
    P2.shape.radial(rnd, {
      cx: 0,
      cy: h * 0.62,
      rx: w * 0.48,
      ry: h * 0.36,
      lobes: 7 + Math.floor(rnd() * 3),
      depth: 0.16,
      stalk: { w: w * 0.22, base: 0 },
    }),
    rnd
  ).map(([x, y]) => [x, y < 0.02 ? 0 : y]);

  const paint = (P) => {
    const { box, r } = P;
    P.gradient(P2.shade(leafColor, 0.14), P2.shade(leafColor, -0.14), 0.35);
    P.felt(0.7);
    // Fat tapered trunk & limbs
    P.layer((g) => {
      g.fillStyle = trunkColor;
      P2.fillLimb(g, 0, 0, 0, h * 0.28, 0, h * 0.56, w * 0.18, w * 0.07);
      P2.fillLimb(g, 0, h * 0.36, -w * 0.14, h * 0.48, -w * 0.22, h * 0.62, w * 0.07, w * 0.025);
      P2.fillLimb(g, 0, h * 0.4, w * 0.14, h * 0.52, w * 0.22, h * 0.65, w * 0.065, w * 0.025);
    }, trunkColor, { shadow: 0.9, lip: 0.8 });
    // Contrasting layered leaves + blossoms
    P.layer((g) => {
      const darkLeaf = P2.shade(leafColor, -0.2);
      const lightLeaf = P2.mix(leafColor, '#f7ecc8', 0.35);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 + r() * 0.35;
        const rad = (0.14 + r() * 0.26) * w;
        const lx = Math.cos(ang) * rad;
        const ly = h * 0.63 + Math.sin(ang) * rad * 0.72;
        g.fillStyle = i % 3 === 0 ? darkLeaf : lightLeaf;
        P2.fillLeaf(g, lx, ly, w * 0.14, ang + 0.4, 0.34);
      }
    }, leafColor, { shadow: 0.85, lip: 0.85 });
    P.layer((g) => {
      for (let i = 0; i < 6; i++) {
        const fx = (r() - 0.5) * w * 0.52;
        const fy = h * (0.48 + r() * 0.32);
        P2.motif.flower(g, fx, fy, w * 0.055, blossomColor, '#f5d27a');
      }
    }, blossomColor, { shadow: 0.6, lip: 0.7 });
    P.innerShade(inkColor, { alpha: 0.24, blurPx: 8 });
  };
  return [pts, paint];
}

export function buildPastelBush(rnd, { leafColor, flowerColor, inkColor, w = 4.2 }) {
  const h = w * 0.52;
  const outer = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 6, depth: 0.18 }), rnd);
  const inner = P2.roughen(P2.shape.mound(rnd, { w: w * 0.76, h: h * 0.74, lobes: 5, depth: 0.14 }), rnd);
  const paintOuter = (P) => {
    P.gradient(P2.shade(leafColor, 0.08), P2.shade(leafColor, -0.16), 0.25);
    P.felt(0.6);
    P.innerShade(inkColor, { alpha: 0.26, blurPx: 6 });
  };
  const paintInner = (P) => {
    const innerCol = P2.mix(leafColor, '#efe8bd', 0.38);
    P.gradient(P2.shade(innerCol, 0.1), P2.shade(innerCol, -0.08), 0.2);
    P.felt(0.55);
    P.layer((g) => {
      for (let i = 0; i < 4; i++) {
        const fx = (i - 1.5) * w * 0.14 + (P.r() - 0.5) * 0.15;
        const fy = h * (0.24 + P.r() * 0.24);
        P2.motif.flower(g, fx, fy, w * 0.055, flowerColor, '#f7d57c');
      }
    }, flowerColor, { shadow: 0.65, lip: 0.75 });
    P.innerShade(inkColor, { alpha: 0.18, blurPx: 5 });
  };
  return { outer, inner, paintOuter, paintInner, h };
}

export function buildGrassTuft(rnd, { color = '#94ad6b', inkColor = '#3f2b1e', w = 2.2, h = 1.15 } = {}) {
  const pts = P2.shape.mound(rnd, { w, h, lobes: 6, depth: 0.38 });
  const paint = (P) => {
    P.gradient(P2.shade(color, 0.14), P2.shade(color, -0.14), 0.2);
    P.felt(0.5);
    P.layer((g) => {
      g.fillStyle = P2.shade(color, 0.24);
      for (let i = -1; i <= 1; i++) {
        P2.fillLeaf(g, i * w * 0.14, 0.05, h * 0.78, Math.PI / 2 - i * 0.28, 0.22);
      }
    }, color, { shadow: 0.5, lip: 0.7 });
    P.innerShade(inkColor, { alpha: 0.18, blurPx: 4 });
  };
  return [pts, paint];
}

export function buildFlowerClump(rnd, { leafColor = '#8aa869', petalColor = '#f4c0bd', inkColor = '#3f2b1e', w = 2.6, h = 1.25 } = {}) {
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 7, depth: 0.22 }), rnd);
  const paint = (P) => {
    P.gradient(P2.shade(leafColor, 0.12), P2.shade(leafColor, -0.12), 0.2);
    P.felt(0.5);
    P.layer((g) => {
      for (let i = 0; i < 4; i++) {
        const fx = (i - 1.5) * w * 0.18;
        const fy = h * (0.38 + (i % 2) * 0.2);
        P2.motif.flower(g, fx, fy, w * 0.085, petalColor, '#f7d378');
      }
    }, petalColor, { shadow: 0.65, lip: 0.8 });
    P.innerShade(inkColor, { alpha: 0.2, blurPx: 4 });
  };
  return [pts, paint];
}

/**
 * Cozy storybook paper cottage (boxFold) with warm cream walls, terracotta scalloped roof,
 * arched timber door, glowing bedtime windows (`P.glow`), and doorway lantern hook.
 */
export function createStoryCottage(H, { x = 14.5, z = -6.0, yaw = -0.34, w = 5.4, d = 4.0, wallH = 3.4, roofH = 2.3, colors } = {}) {
  const { wall = '#f2e4cc', roof = '#d4755e', wood = '#7c563c', windowGlow = '#ffd073', ink = '#3f2b1e' } = colors || {};
  const paintFront = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(wall, 0.08), P2.shade(wall, -0.08), 0.15);
    P.felt(0.55);
    // Timber beam & stone plinth
    P.layer((lg) => {
      lg.fillStyle = wood;
      lg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, 0.45);
      lg.fillRect(box.x0 - 0.1, box.y1 - 0.34, box.w + 0.2, 0.34);
    }, wood, { shadow: 0.7, lip: 0.6 });
    // Arched cozy wooden door on right-center
    P.layer((lg) => {
      const dx = 0.95, dw = 1.25, dh = 2.05;
      lg.fillStyle = wood;
      lg.beginPath();
      lg.roundRect(dx - dw / 2, 0.05, dw, dh, [0.55, 0.55, 0.04, 0.04]);
      lg.fill();
      lg.fillStyle = P2.shade(wood, 0.2);
      lg.fillRect(dx - 0.04, 0.1, 0.08, dh - 0.12);
      lg.fillStyle = '#f2c977';
      lg.beginPath();
      lg.arc(dx + 0.35, 0.95, 0.08, 0, Math.PI * 2);
      lg.fill();
    }, wood, { shadow: 0.85, lip: 0.75 });
    // Warm glowing storybook window on left
    const wx = -1.15, wy = 1.65, ww = 1.28, wh = 1.15;
    P.layer((lg) => {
      lg.fillStyle = wood;
      lg.beginPath();
      lg.roundRect(wx - ww / 2 - 0.14, wy - wh / 2 - 0.14, ww + 0.28, wh + 0.28, 0.14);
      lg.fill();
    }, wood, { shadow: 0.8, lip: 0.7 });
    P.draw(() => {
      g.fillStyle = windowGlow;
      g.beginPath();
      g.roundRect(wx - ww / 2, wy - wh / 2, ww, wh, 0.08);
      g.fill();
      g.strokeStyle = wood;
      g.lineWidth = 0.08;
      g.beginPath();
      g.moveTo(wx, wy - wh / 2); g.lineTo(wx, wy + wh / 2);
      g.moveTo(wx - ww / 2, wy); g.lineTo(wx + ww / 2, wy);
      g.stroke();
    });
    P.glow((gg) => {
      gg.beginPath();
      gg.roundRect(wx - ww / 2 + 0.05, wy - wh / 2 + 0.05, ww - 0.1, wh - 0.1, 0.06);
      gg.fill();
    });
    P.innerShade(ink, { alpha: 0.2, blurPx: 8 });
  };

  const paintGable = (P) => {
    const { box, g } = P;
    P.gradient(P2.shade(wall, 0.03), P2.shade(wall, -0.12), 0.2);
    P.felt(0.55);
    const wx = box.x0 + box.w * 0.5, wy = wallH * 0.56;
    P.layer((lg) => {
      lg.fillStyle = wood;
      lg.beginPath();
      lg.arc(wx, wy, 0.58, 0, Math.PI * 2);
      lg.fill();
    }, wood, { shadow: 0.7, lip: 0.65 });
    P.draw(() => {
      g.fillStyle = windowGlow;
      g.beginPath();
      g.arc(wx, wy, 0.44, 0, Math.PI * 2);
      g.fill();
    });
    P.glow((gg) => {
      gg.beginPath();
      gg.arc(wx, wy, 0.42, 0, Math.PI * 2);
      gg.fill();
    });
    P.innerShade(ink, { alpha: 0.24, blurPx: 8 });
  };

  const paintRoof = (P) => {
    const { box } = P;
    P.gradient(P2.shade(roof, 0.12), P2.shade(roof, -0.1), 0.1);
    P.felt(0.6);
    P2.scallopTiles(P, box, { color: roof, rows: 5 });
    P.innerShade(ink, { alpha: 0.22, blurPx: 7 });
  };

  const house = boxFold({
    w,
    d,
    wallH,
    roofH,
    overhang: 0.34,
    paper: H.paper,
    seed: 612,
    paints: { front: paintFront, gable: paintGable, roof: paintRoof },
    print: H.cardOpts(x, z),
  });
  // Add small chimney on the roof ridge
  const chimPts = P2.shape.rect(0.9, 1.3);
  const chimPaint = (P) => {
    P.gradient('#c48b78', '#9e6656', 0.2);
    P.marks('brick', { color: '#6b4236', alpha: 0.4, size: 0.16 });
    P.innerShade(ink, { alpha: 0.22, blurPx: 5 });
  };
  const chim = makeCard(chimPts, { ...H.cardOpts(x, z), paint: chimPaint, seed: 619 });
  chim.position.set(-1.35, -0.05, -0.15);
  house.userData.ridge.add(chim);

  H.glowing(house);
  // Warm lantern light right in front of the cottage porch
  const lx = x + Math.sin(yaw) * (d * 0.35 + 1.2);
  const lz = z + Math.cos(yaw) * (d * 0.35 + 1.2);
  H.lamp(lx, 2.3, lz, 1.15, 13);

  const handle = H.popup(null, null, { node: house, height: wallH + roofH, x, z, yaw, solid: 2.6 });
  return { house, handle, chimneyWorld: [x - 1.35 * Math.cos(yaw), wallH + roofH + 0.9, z + 1.35 * Math.sin(yaw)] };
}
