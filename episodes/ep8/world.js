// episodes/ep8/world.js
// Textured Editorial 2.5D Environment Renderers:
// Star Bay dusk-to-night sky, parallax islands, 4-phase animated ocean waves with dissolving foam,
// striped Star Bay Lighthouse, volumetric golden bloom beam, silky wind ribbons, spiral staircase cutaway,
// ECU wet-match & bioluminescent fireflies with Rack Focus, physically accurate meshing bronze gears,
// breach droplet fountain, cozy hammock room, editorial title & bedtime question cards, and circular iris-out.

import {
  PALETTE,
  clamp,
  lerp,
  mixHex,
  hexRgba,
  noise2D,
  fbm2D,
  easeOutCubic,
  easeOutBack,
  easeInOutCubic,
  dampedSpring,
} from './theme.js';

import {
  applyLayerPaperGrain,
  applyPopupHinge,
  depthShadowParams,
} from './papercraft_fx.js';

// Precomputed deterministic starfield (stable across frames, twinkling smoothly)
const STARS = Array.from({ length: 95 }, (_, i) => {
  const s1 = Math.sin(i * 91.7 + 13.3) * 43758.5453;
  const s2 = Math.sin(i * 47.3 + 29.1) * 43758.5453;
  const s3 = Math.sin(i * 19.9 + 5.7) * 43758.5453;
  return {
    x: (s1 - Math.floor(s1)) * 2200 - 140,
    y: (s2 - Math.floor(s2)) * 560 - 40,
    r: 1.0 + (s3 - Math.floor(s3)) * 2.2,
    phase: i * 1.37,
    speed: 1.3 + (i % 5) * 0.45,
    gold: i % 4 === 0,
  };
});

// Precomputed fireflies driven by continuous 2D Perlin-style noise
const FIREFLIES = Array.from({ length: 68 }, (_, i) => ({
  seedX: (i * 1.73) % 19.1,
  seedY: (i * 2.41 + 3.1) % 23.7,
  baseX: ((i * 197) % 1760) + 80,
  baseY: ((i * 113) % 720) + 120,
  r: 2.4 + (i % 4) * 1.15,
  pulseSpd: 2.2 + (i % 6) * 0.55,
  phase: i * 0.91,
}));

// ---- 1. SKY + STARS + HAND-CUT PAPER CRESCENT MOON (z = 0.05) ----
export function drawSky(ctx, time, { duskAmount = 0.0, stormAmount = 0.0, moonX = 1520, moonY = 195, paperPat = null } = {}) {
  const topCol = mixHex(mixHex('#071422', '#262956', duskAmount), '#07121E', stormAmount);
  const midCol = mixHex(mixHex(PALETTE.deepOcean, '#6E4C6D', duskAmount), '#0C2133', stormAmount);
  const botCol = mixHex(mixHex(PALETTE.nightTeal, '#E59B73', duskAmount), '#163547', stormAmount);

  const grad = ctx.createLinearGradient(0, -560, 0, 760);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.55, midCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(-520, -760, 2960, 2560);

  // Per-layer cold-press cotton paper texture moving with the sky sheet!
  applyLayerPaperGrain(ctx, paperPat, -520, -760, 2960, 2560, 0.24, 'soft-light');

  // Subtle horizon dusk glow
  if (duskAmount > 0.02) {
    const hg = ctx.createRadialGradient(1320, 690, 40, 1320, 690, 820);
    hg.addColorStop(0, hexRgba(PALETTE.duskGold, 0.55 * duskAmount));
    hg.addColorStop(0.45, hexRgba(PALETTE.duskCoral, 0.30 * duskAmount));
    hg.addColorStop(1, 'rgba(214,123,104,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(-360, -100, 2640, 1000);
  }

  // Twinkling Starfield (paper-punched gold & cream stars)
  const starVis = clamp((1 - duskAmount * 0.58) * (1 - stormAmount * 0.72), 0.12, 1.0);
  for (const st of STARS) {
    const tw = 0.45 + 0.55 * Math.sin(time * st.speed + st.phase);
    const a = starVis * tw;
    if (a < 0.05) continue;
    ctx.fillStyle = st.gold ? hexRgba(PALETTE.honeyGold, a) : hexRgba('#EBF7FF', a);
    ctx.beginPath();
    ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
    ctx.fill();
    if (st.r > 2.4 && tw > 0.75) {
      ctx.strokeStyle = hexRgba('#FFF8DC', a * 0.55);
      ctx.lineWidth = 1.0;
      const arm = st.r * 2.8;
      ctx.beginPath();
      ctx.moveTo(st.x - arm, st.y);
      ctx.lineTo(st.x + arm, st.y);
      ctx.moveTo(st.x, st.y - arm);
      ctx.lineTo(st.x, st.y + arm);
      ctx.stroke();
    }
  }

  // Hanging 300gsm Hand-Cut Paper Crescent Moon (delicate hanging thread + paper bevel & shadow!)
  const moonVis = clamp(1 - stormAmount * 0.78, 0.15, 1.0);
  const moonSway = Math.sin(time * 0.9) * 0.045;
  ctx.save();
  ctx.translate(moonX, moonY);
  // Subtle puppet-stage hanging silk thread from top
  ctx.strokeStyle = hexRgba('#E8E2D2', 0.24 * moonVis);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -480);
  ctx.lineTo(0, -28);
  ctx.stroke();

  ctx.rotate(moonSway);
  const mg = ctx.createRadialGradient(0, 0, 12, 0, 0, 138);
  mg.addColorStop(0, hexRgba('#FFF6D6', 0.44 * moonVis));
  mg.addColorStop(0.42, hexRgba('#B8DCFF', 0.16 * moonVis));
  mg.addColorStop(1, 'rgba(184,220,255,0)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(0, 0, 138, 0, Math.PI * 2);
  ctx.fill();

  const drawCrescentPath = () => {
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0.45 * Math.PI, 1.72 * Math.PI, false);
    ctx.quadraticCurveTo(-8, 4, Math.cos(0.45 * Math.PI) * 32, Math.sin(0.45 * Math.PI) * 32);
    ctx.closePath();
  };

  // Paper thickness drop-shadow onto sky sheet
  ctx.save();
  ctx.shadowColor = `rgba(4, 10, 20, ${(0.45 * moonVis).toFixed(2)})`;
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = hexRgba('#FFF7DB', 0.96 * moonVis);
  drawCrescentPath();
  ctx.fill();
  ctx.restore();

  // Crisp 300gsm cream cut border highlight
  ctx.strokeStyle = hexRgba('#FFFDF5', 0.85 * moonVis);
  ctx.lineWidth = 2.4;
  drawCrescentPath();
  ctx.stroke();
  ctx.restore();
}

// ---- 2. DISTANT BAY ISLANDS — LAYERED HAND-CUT CARDSTOCK SILHOUETTES (z = 0.25) ----
export function drawDistantBay(ctx, time, { stormAmount = 0.0, paperPat = null, popupOpen = 1.0 } = {}) {
  const cFar = mixHex('#13304A', '#0D1E2E', stormAmount);
  const cMid = mixHex('#183E5C', '#112839', stormAmount);
  const shFar = depthShadowParams(0.28, [0.6, -0.8]);
  const shMid = depthShadowParams(0.42, [0.6, -0.8]);

  ctx.save();
  if (popupOpen < 0.999) applyPopupHinge(ctx, 960, 730, popupOpen, { skewAmt: 0.08, drawCrease: false });

  // Far headland cardstock sheet with depth-scaled shadow + cream hand-cut ridge lip + cotton paper grain
  const farPath = () => {
    ctx.beginPath();
    ctx.moveTo(-420, 725);
    ctx.quadraticCurveTo(220, 560, 680, 635);
    ctx.quadraticCurveTo(1080, 700, 1440, 585);
    ctx.quadraticCurveTo(1760, 520, 2340, 650);
    ctx.lineTo(2340, 920);
    ctx.lineTo(-420, 920);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = `rgba(4, 12, 22, ${shFar.alpha.toFixed(2)})`;
  ctx.shadowBlur = shFar.blur;
  ctx.shadowOffsetX = shFar.dx;
  ctx.shadowOffsetY = -4;
  ctx.fillStyle = cFar;
  farPath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  farPath();
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, -420, 500, 2760, 420, 0.26, 'soft-light');
  ctx.restore();

  // Crisp torn/cut 300gsm cream ridge edge along far headland
  ctx.strokeStyle = hexRgba('#E6DEC8', 0.42 * (1 - stormAmount * 0.4));
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-420, 725);
  ctx.quadraticCurveTo(220, 560, 680, 635);
  ctx.quadraticCurveTo(1080, 700, 1440, 585);
  ctx.quadraticCurveTo(1760, 520, 2340, 650);
  ctx.stroke();

  // Mid silhouetted sea stacks / rocks on right reef (bãi đá ngầm) — foreground cardstock fold
  const midPath = () => {
    ctx.beginPath();
    ctx.moveTo(1540, 730);
    ctx.quadraticCurveTo(1610, 610, 1710, 650);
    ctx.quadraticCurveTo(1790, 565, 1900, 635);
    ctx.quadraticCurveTo(2010, 670, 2320, 735);
    ctx.lineTo(2320, 880);
    ctx.lineTo(1500, 880);
    ctx.closePath();
  };
  ctx.save();
  ctx.shadowColor = `rgba(4, 12, 22, ${shMid.alpha.toFixed(2)})`;
  ctx.shadowBlur = shMid.blur;
  ctx.shadowOffsetX = shMid.dx;
  ctx.shadowOffsetY = -5;
  ctx.fillStyle = cMid;
  midPath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  midPath();
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, 1500, 550, 840, 340, 0.28, 'soft-light');
  ctx.restore();

  ctx.strokeStyle = hexRgba('#EFE7D4', 0.48 * (1 - stormAmount * 0.4));
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(1540, 730);
  ctx.quadraticCurveTo(1610, 610, 1710, 650);
  ctx.quadraticCurveTo(1790, 565, 1900, 635);
  ctx.quadraticCurveTo(2010, 670, 2320, 735);
  ctx.stroke();

  // Tiny hand-cut paper origami sailboat gently bobbing on horizon
  const shipX = 1280 + Math.sin(time * 0.14) * 35;
  const shipY = 678 + Math.sin(time * 1.4) * 3.5;
  ctx.save();
  ctx.translate(shipX, shipY);
  ctx.rotate(Math.sin(time * 1.2) * 0.04);
  ctx.strokeStyle = hexRgba('#F6EFE0', 0.85);
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#0D2235';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(24, 0);
  ctx.lineTo(17, 9);
  ctx.lineTo(-18, 9);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = '#EAE2D2';
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(16, -14, 14, -2);
  ctx.lineTo(0, -2);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.fillStyle = hexRgba(PALETTE.honeyGold, 0.90 * (1 - stormAmount * 0.6));
  ctx.beginPath();
  ctx.arc(-5, 3, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

// ---- 3. 4-LAYER HAND-CUT PAPERCRAFT OCEAN WAVES (CUT CARDSTOCK EDGES + DEPTH SHADOWS + PER-LAYER GRAIN + RIM LIGHT!) ----
export function drawOceanWaves(ctx, time, {
  baseY = 685,
  beamReflect = 0.5,
  beamX = 1150,
  stormAmount = 0.0,
  layers = [0, 1, 2, 3],
  paperPat = null,
  lightDir = [-0.65, -0.76],
  popupOpen = 1.0,
} = {}) {
  const waveDefs = [
    { yOff: 0,   amp: 9,  freq: 0.0062, spd: 0.95, phase: 0.0, colTop: '#194561', colBot: '#0F2A40', foam: 0.55, zDelta: 0.25 },
    { yOff: 48,  amp: 13, freq: 0.0078, spd: 1.35, phase: 1.7, colTop: '#1E5472', colBot: '#113048', foam: 0.68, zDelta: 0.42 },
    { yOff: 108, amp: 16, freq: 0.0092, spd: 1.70, phase: 3.2, colTop: '#16425C', colBot: '#0B2134', foam: 0.78, zDelta: 0.60 },
    { yOff: 185, amp: 20, freq: 0.0108, spd: 2.10, phase: 4.8, colTop: '#103048', colBot: '#071725', foam: 0.86, zDelta: 0.80 },
  ];

  for (const li of layers) {
    const w = waveDefs[li];
    const amp = w.amp * (1 + stormAmount * 0.55);
    const y0 = baseY + w.yOff;
    const sh = depthShadowParams(w.zDelta, lightDir);
    // Staggered pop-up book rise per wave sheet!
    const layerOpen = popupOpen >= 0.999 ? 1.0 : clamp((popupOpen - li * 0.14) / 0.58, 0, 1);

    ctx.save();
    if (layerOpen < 0.999) {
      applyPopupHinge(ctx, 960, y0 + 220, layerOpen, { skewAmt: (li % 2 === 0 ? 0.09 : -0.09), drawCrease: false });
    }

    const waveYAt = (x) =>
      y0
      + Math.sin(x * w.freq - time * w.spd + w.phase) * amp
      + Math.cos(x * (w.freq * 1.9) + time * (w.spd * 0.65) + li) * (amp * 0.35);

    const buildWavePoly = () => {
      ctx.beginPath();
      ctx.moveTo(-520, 1850);
      for (let x = -520; x <= 2480; x += 28) ctx.lineTo(x, waveYAt(x));
      ctx.lineTo(2480, 1850);
      ctx.closePath();
    };

    const g = ctx.createLinearGradient(0, y0 - amp, 0, y0 + 260);
    g.addColorStop(0, mixHex(w.colTop, '#0F2A3A', stormAmount * 0.55));
    g.addColorStop(1, mixHex(w.colBot, '#06121D', stormAmount * 0.55));

    // Depth-scaled cast shadow onto the wave layer behind this sheet!
    ctx.save();
    ctx.shadowColor = `rgba(3, 10, 18, ${(sh.alpha * 1.15).toFixed(2)})`;
    ctx.shadowBlur = sh.blur;
    ctx.shadowOffsetX = sh.dx * 0.5;
    ctx.shadowOffsetY = -6 - li * 2.5;
    ctx.fillStyle = g;
    buildWavePoly();
    ctx.fill();
    ctx.restore();

    // Per-layer cold-press cotton paper grain clipped strictly inside THIS wave cardstock sheet!
    ctx.save();
    buildWavePoly();
    ctx.clip();
    applyLayerPaperGrain(ctx, paperPat, -520, y0 - amp - 20, 3000, 420, 0.28, 'soft-light');
    ctx.restore();

    // Dark shaded 300gsm cardstock thickness lip directly beneath the top cut edge
    ctx.strokeStyle = 'rgba(6, 18, 30, 0.52)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    for (let x = -520; x <= 2480; x += 28) {
      if (x === -520) ctx.moveTo(x, waveYAt(x) + 3.8);
      else ctx.lineTo(x, waveYAt(x) + 3.8);
    }
    ctx.stroke();

    // Crisp 3.2px hand-cut cream cardstock top edge (paper_cutout_edge) with golden paper rim-light under beam!
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2 + li * 0.45;
    const edgeGrad = ctx.createLinearGradient(beamX - 420, 0, beamX + 420, 0);
    const rimGold = hexRgba(PALETTE.honeyGold, clamp(0.28 + beamReflect * 0.72, 0.25, 0.98));
    const creamEdge = hexRgba('#F3ECDC', 0.55 + li * 0.08);
    edgeGrad.addColorStop(0, creamEdge);
    edgeGrad.addColorStop(0.5, beamReflect > 0.08 ? rimGold : creamEdge);
    edgeGrad.addColorStop(1, creamEdge);
    ctx.strokeStyle = edgeGrad;
    ctx.beginPath();
    for (let x = -520; x <= 2480; x += 28) {
      if (x === -520) ctx.moveTo(x, waveYAt(x));
      else ctx.lineTo(x, waveYAt(x));
    }
    ctx.stroke();

    // Scalloped hand-cut paper foam tufts popping along wave crests with spring rhythm
    for (let seg = -240; seg <= 2160; seg += 235) {
      const drift = ((seg + time * (22 + li * 10)) % 2400) - 240;
      const life = 0.5 + 0.5 * Math.sin(time * 1.6 + seg * 0.03 + li);
      if (life < 0.34) continue;
      const sc = easeOutBack(clamp((life - 0.34) / 0.5, 0, 1), 1.15);
      const fy = waveYAt(drift);
      ctx.save();
      ctx.translate(drift, fy + 1);
      ctx.scale(sc, sc);
      ctx.fillStyle = hexRgba('#F6F1E5', 0.78 * w.foam);
      ctx.strokeStyle = 'rgba(12, 32, 50, 0.32)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-14, 0, 7 + li * 1.1, Math.PI, 0);
      ctx.arc(0, -3, 10 + li * 1.4, Math.PI, 0);
      ctx.arc(15, 0, 6.5 + li * 1.0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Shimmering golden lighthouse reflection strips across cardstock waves!
    if (beamReflect > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = -4; k <= 4; k++) {
        const rx = beamX + k * (46 + li * 16) + Math.sin(time * 2.6 + k + li) * 18;
        const ry = waveYAt(rx) + 20 + li * 7;
        const rw = (75 - Math.abs(k) * 10) * (0.7 + li * 0.25);
        const ra = beamReflect * (1 - Math.abs(k) * 0.16) * 0.34;
        if (ra <= 0.01) continue;
        ctx.fillStyle = hexRgba(PALETTE.honeyGold, ra);
        ctx.beginPath();
        ctx.ellipse(rx, ry, Math.max(12, rw), 3.4 + li * 0.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }
}

// ---- 4. STAR BAY CLIFF & ICONIC STRIPED PAPERCRAFT POP-UP LIGHTHOUSE (LEFT SIDE, x ~ 520) ----
export function drawLighthouseAndCliff(ctx, time, {
  baseX = 520,
  baseY = 760,
  scale = 1.0,
  lampOn = 1.0,
  beamAngleRad = 0.08,
  beamIntensity = 1.0,
  fireflyCore = 0.0,
  stormAmount = 0.0,
  drawBeam = true,
  paperPat = null,
  popupOpen = 1.0,
} = {}) {
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(scale, scale);

  // Pop-up book hinge fold-up from the cliff base spine!
  if (popupOpen < 0.999) {
    applyPopupHinge(ctx, 0, 0, popupOpen, { skewAmt: 0.15, drawCrease: true });
  }

  // Rocky Star Bay promontory cliff (300gsm hand-cut cardstock with Z-depth shadow + cream ridge + cotton grain)
  const cliffPath = () => {
    ctx.beginPath();
    ctx.moveTo(-420, 220);
    ctx.quadraticCurveTo(-300, -10, -145, -24);
    ctx.quadraticCurveTo(-15, -44, 130, -14);
    ctx.quadraticCurveTo(240, 12, 330, 150);
    ctx.lineTo(360, 320);
    ctx.lineTo(-420, 320);
    ctx.closePath();
  };
  const rockGrad = ctx.createLinearGradient(-340, -60, 260, 260);
  rockGrad.addColorStop(0, '#324B61');
  rockGrad.addColorStop(0.5, '#1D3143');
  rockGrad.addColorStop(1, '#0C1824');
  ctx.save();
  ctx.shadowColor = 'rgba(4, 12, 22, 0.52)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = -8;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = rockGrad;
  cliffPath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  cliffPath();
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, -420, -60, 780, 380, 0.30, 'soft-light');
  ctx.restore();

  // Crisp 300gsm hand-cut cream cliff ridge edge with golden rim-light when lamp shines!
  ctx.strokeStyle = lampOn > 0.2 ? mixHex('#EDE4D1', PALETTE.honeyGold, 0.35 * lampOn) : '#D9D0BE';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-420, 220);
  ctx.quadraticCurveTo(-300, -10, -145, -24);
  ctx.quadraticCurveTo(-15, -44, 130, -14);
  ctx.quadraticCurveTo(240, 12, 330, 150);
  ctx.stroke();

  // Warm illuminated rock facets on top of cliff
  ctx.fillStyle = hexRgba(PALETTE.honeyGold, 0.12 * lampOn);
  ctx.beginPath();
  ctx.moveTo(-140, -22);
  ctx.quadraticCurveTo(-10, -40, 120, -12);
  ctx.quadraticCurveTo(40, 16, -90, 8);
  ctx.closePath();
  ctx.fill();

  // Cozy little papercraft otter cottage tucked at lighthouse base (with 300gsm cream cut outline & depth shadow!)
  ctx.save();
  ctx.translate(-145, -18);
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 20, 0.48)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetX = -5;
  ctx.shadowOffsetY = 6;
  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 6.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(-62, -64, 118, 66, 5);
  ctx.moveTo(-74, -60);
  ctx.lineTo(-4, -102);
  ctx.lineTo(66, -60);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#E8DFCF';
  ctx.beginPath();
  ctx.roundRect(-62, -64, 118, 66, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.moveTo(-74, -60);
  ctx.lineTo(-4, -102);
  ctx.lineTo(66, -60);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.beginPath();
  ctx.roundRect(-24, -46, 30, 26, 5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-9, -46);
  ctx.lineTo(-9, -20);
  ctx.moveTo(-24, -33);
  ctx.lineTo(6, -33);
  ctx.stroke();
  ctx.restore();

  // ---- LIGHTHOUSE TOWER (300gsm Cream Cutout Border + Cast Shadow + Textured Masonry) ----
  const towerBottomW = 84;
  const towerTopW = 54;
  const towerH = 248;

  // Outer 300gsm cream paper border & cast shadow around the whole lighthouse silhouette!
  ctx.save();
  ctx.shadowColor = 'rgba(4, 12, 22, 0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = -8;
  ctx.shadowOffsetY = 8;
  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 7.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-towerBottomW, -10);
  ctx.lineTo(-towerTopW, -towerH);
  ctx.lineTo(-84, -250);
  ctx.lineTo(-84, -258);
  ctx.lineTo(-44, -258);
  ctx.lineTo(-44, -336);
  ctx.lineTo(-52, -336);
  ctx.quadraticCurveTo(0, -396, 52, -336);
  ctx.lineTo(44, -336);
  ctx.lineTo(44, -258);
  ctx.lineTo(84, -258);
  ctx.lineTo(84, -250);
  ctx.lineTo(towerTopW, -towerH);
  ctx.lineTo(towerBottomW, -10);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-towerBottomW, -10);
  ctx.lineTo(-towerTopW, -towerH);
  ctx.lineTo(towerTopW, -towerH);
  ctx.lineTo(towerBottomW, -10);
  ctx.closePath();
  ctx.clip();

  // Base ivory masonry
  ctx.fillStyle = PALETTE.ivory;
  ctx.fillRect(-95, -towerH - 5, 190, towerH + 15);

  // Iconic Coral-Red horizontal bands
  ctx.fillStyle = PALETTE.coralRed;
  ctx.fillRect(-95, -248, 190, 48);
  ctx.fillRect(-95, -152, 190, 52);
  ctx.fillRect(-95, -52, 190, 46);

  // Per-layer cotton paper grain right on the lighthouse tower masonry!
  applyLayerPaperGrain(ctx, paperPat, -95, -towerH - 5, 190, towerH + 15, 0.32, 'multiply');

  // Directional cylindrical shading (warm highlight on right, cool shadow on left)
  const cyl = ctx.createLinearGradient(-towerBottomW, 0, towerBottomW, 0);
  cyl.addColorStop(0, 'rgba(12, 28, 46, 0.42)');
  cyl.addColorStop(0.32, 'rgba(12, 28, 46, 0.10)');
  cyl.addColorStop(0.68, 'rgba(255, 245, 220, 0.08)');
  cyl.addColorStop(1, 'rgba(14, 36, 57, 0.24)');
  ctx.fillStyle = cyl;
  ctx.fillRect(-95, -towerH - 5, 190, towerH + 15);

  // Subtle horizontal masonry mortar lines
  ctx.strokeStyle = 'rgba(40, 32, 28, 0.12)';
  ctx.lineWidth = 1.2;
  for (let my = -230; my <= -24; my += 22) {
    ctx.beginPath();
    ctx.moveTo(-90, my);
    ctx.lineTo(90, my);
    ctx.stroke();
  }
  ctx.restore();

  // Arched glowing tower staircase windows
  for (const [wx, wy] of [[-14, -76], [16, -130], [-10, -184]]) {
    ctx.fillStyle = lampOn > 0.2 ? PALETTE.honeyGold : '#28455A';
    ctx.beginPath();
    ctx.roundRect(wx - 9, wy - 14, 18, 26, [9, 9, 2, 2]);
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // ---- BALCONY DECK & ORNATE IRON RAILING (at y = -254) ----
  // Stone corbel ledge
  ctx.fillStyle = '#3B4D5E';
  ctx.beginPath();
  ctx.roundRect(-84, -258, 168, 16, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.ivoryShade;
  ctx.fillRect(-74, -242, 148, 8);

  // Railing posts & top bar
  ctx.strokeStyle = '#1E3142';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-80, -286);
  ctx.lineTo(80, -286);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  for (let rx = -76; rx <= 76; rx += 19) {
    ctx.beginPath();
    ctx.moveTo(rx, -286);
    ctx.lineTo(rx, -256);
    ctx.stroke();
  }

  // ---- LANTERN GLASS CHAMBER (y = -258 to -336) ----
  const lampCenterY = -298;
  // Back glass glow
  const glassGrad = ctx.createRadialGradient(0, lampCenterY, 4, 0, lampCenterY, 54);
  if (lampOn > 0.05) {
    const coreC = fireflyCore > 0.4 ? mixHex(PALETTE.fireflyCyan, PALETTE.honeyGold, lampOn) : PALETTE.honeyGold;
    glassGrad.addColorStop(0, '#FFFDF0');
    glassGrad.addColorStop(0.35, hexRgba(coreC, 0.95 * lampOn));
    glassGrad.addColorStop(1, hexRgba(PALETTE.warmAmber, 0.15 * lampOn));
  } else {
    glassGrad.addColorStop(0, '#2B4C63');
    glassGrad.addColorStop(1, '#152A3B');
  }
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.roundRect(-42, -336, 84, 78, 6);
  ctx.fill();

  // Internal Fresnel glass prisms
  ctx.strokeStyle = lampOn > 0.2 ? 'rgba(255, 250, 224, 0.65)' : 'rgba(140, 180, 200, 0.25)';
  ctx.lineWidth = 1.6;
  for (let py = -322; py <= -274; py += 12) {
    ctx.beginPath();
    ctx.moveTo(-34, py);
    ctx.lineTo(34, py);
    ctx.stroke();
  }

  // Brass lantern mullions
  ctx.strokeStyle = '#25394A';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(-42, -336, 84, 78);
  for (const mx of [-16, 16]) {
    ctx.beginPath();
    ctx.moveTo(mx, -336);
    ctx.lineTo(mx, -258);
    ctx.stroke();
  }

  // ---- CORAL CUPOLA ROOF & FINIAL ----
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.moveTo(-52, -336);
  ctx.quadraticCurveTo(0, -396, 52, -336);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coralDark;
  ctx.beginPath();
  ctx.moveTo(-52, -336);
  ctx.quadraticCurveTo(-18, -384, -2, -368);
  ctx.lineTo(-14, -336);
  ctx.closePath();
  ctx.fill();

  // Golden weathervane finial
  ctx.strokeStyle = PALETTE.bronzeLight;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(0, -368);
  ctx.lineTo(0, -404);
  ctx.stroke();
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.beginPath();
  ctx.arc(0, -406, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // ---- VOLUMETRIC GOLDEN LIGHT CONE & BLOOM ----
  if (drawBeam && lampOn > 0.04 && beamIntensity > 0.02) {
    drawVolumetricBeam(ctx, 0, lampCenterY, beamAngleRad, lampOn * beamIntensity, time);
  }

  // Swirling wisps of grey smoke right after blackout!
  if (lampOn < 0.1 && stormAmount > 0.2) {
    ctx.save();
    for (let s = 0; s < 4; s++) {
      const p = ((time * 0.7 + s * 0.25) % 1);
      ctx.fillStyle = hexRgba('#C8DCE8', (1 - p) * 0.28);
      ctx.beginPath();
      ctx.arc(-p * 75 - Math.sin(time * 3 + s) * 14, lampCenterY - 20 - p * 95, 10 + p * 22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

export function drawVolumetricBeam(ctx, ox, oy, angleRad, power, time) {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.globalCompositeOperation = 'lighter';

  // Warm central bloom halo
  const haloR = 140 + Math.sin(time * 3.1) * 10;
  const hGrad = ctx.createRadialGradient(0, 0, 8, 0, 0, haloR * (0.7 + power * 0.6));
  hGrad.addColorStop(0, hexRgba('#FFFBE6', 0.85 * power));
  hGrad.addColorStop(0.35, hexRgba(PALETTE.honeyGold, 0.45 * power));
  hGrad.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = hGrad;
  ctx.beginPath();
  ctx.arc(0, 0, haloR * (0.7 + power * 0.6), 0, Math.PI * 2);
  ctx.fill();

  // Dual opposing sweeping cones (main right cone stronger toward sea, subtle back cone)
  for (const [dirAngle, len, spread, alphaMul] of [
    [angleRad, 1750, 0.22, 0.44],
    [angleRad, 1750, 0.11, 0.34],
    [angleRad + Math.PI, 820, 0.18, 0.16],
  ]) {
    ctx.save();
    ctx.rotate(dirAngle);
    const cg = ctx.createLinearGradient(0, 0, len, 0);
    cg.addColorStop(0, hexRgba('#FFF8D4', alphaMul * power));
    cg.addColorStop(0.35, hexRgba(PALETTE.honeyGold, alphaMul * 0.65 * power));
    cg.addColorStop(0.75, hexRgba(PALETTE.warmAmber, alphaMul * 0.20 * power));
    cg.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(len, -Math.tan(spread) * len);
    ctx.lineTo(len, Math.tan(spread) * len);
    ctx.lineTo(0, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

// ---- 5. ROLLING SEA FOG RIBBONS (drifting with wind) ----
export function drawFogLayers(ctx, time, density = 0.5, windSpeed = 48) {
  if (density <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 8; i++) {
    const xRaw = ((i * 340 - time * windSpeed * (0.65 + (i % 3) * 0.25)) % 2560 + 2560) % 2560 - 340;
    const y = 360 + (i % 4) * 145 + Math.sin(time * 0.6 + i) * 24;
    const rx = 380 + (i % 3) * 140;
    const ry = 88 + (i % 2) * 42;
    const g = ctx.createRadialGradient(xRaw, y, 20, xRaw, y, rx);
    g.addColorStop(0, hexRgba(PALETTE.fogTint, 0.30 * density));
    g.addColorStop(0.6, hexRgba('#8EB2C6', 0.15 * density));
    g.addColorStop(1, 'rgba(142, 178, 198, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(xRaw, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ---- 6. SILKY MOTION GRAPHIC WIND RIBBONS (Shot 2) ----
export function drawWindRibbons(ctx, time, progress) {
  if (progress <= 0 || progress >= 1) return;
  const env = Math.sin(progress * Math.PI);
  ctx.save();
  ctx.lineCap = 'round';
  for (let r = 0; r < 6; r++) {
    const startX = 2200 - progress * 2700 + r * 140;
    const baseY = 180 + r * 92;
    const len = 540 + (r % 3) * 140;

    const grad = ctx.createLinearGradient(startX - len, baseY, startX, baseY);
    grad.addColorStop(0, 'rgba(205, 240, 255, 0)');
    grad.addColorStop(0.5, hexRgba('#C8EEF9', 0.52 * env));
    grad.addColorStop(0.85, hexRgba('#FFFFFF', 0.72 * env));
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 4.5 + (r % 3) * 2.5;
    ctx.beginPath();
    for (let s = 0; s <= 24; s++) {
      const u = s / 24;
      const px = startX - u * len;
      const curl = u > 0.72 ? Math.sin((u - 0.72) * Math.PI * 6) * 26 * (u - 0.72) * 3 : 0;
      const py = baseY + Math.sin(px * 0.008 + time * 4 + r) * 34 + curl;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ---- 7. PERLIN-NOISE BIOLUMINESCENT SEA FIREFLIES ----
export function drawFireflies(ctx, time, {
  alpha = 1.0,
  count = 48,
  targetX = null,
  targetY = null,
  pull = 0.0,
  goldBlend = 0.0,
  bounds = { x0: 80, x1: 1840, y0: 100, y1: 860 },
} = {}) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const n = Math.min(FIREFLIES.length, count);
  for (let i = 0; i < n; i++) {
    const f = FIREFLIES[i];
    const nx = fbm2D(f.seedX + time * 0.32, f.seedY);
    const ny = fbm2D(f.seedX, f.seedY + time * 0.34);
    let px = lerp(bounds.x0, bounds.x1, ((f.baseX - 80) / 1760)) + nx * 135;
    let py = lerp(bounds.y0, bounds.y1, ((f.baseY - 120) / 720)) + ny * 95;

    // Optional vortex swarm into lantern chamber
    if (targetX !== null && pull > 0.01) {
      const swirl = (1 - pull) * 165 * Math.sin(time * 3.8 + f.phase);
      const swirlY = (1 - pull) * 90 * Math.cos(time * 3.8 + f.phase);
      px = lerp(px, targetX + swirl * 0.5, pull);
      py = lerp(py, targetY + swirlY * 0.5, pull);
    }

    const pulse = 0.55 + 0.45 * Math.sin(time * f.pulseSpd + f.phase);
    const col = mixHex(PALETTE.fireflyCyan, PALETTE.honeyGold, goldBlend);
    const rad = f.r * (2.8 + pulse * 2.2);

    const g = ctx.createRadialGradient(px, py, 0.5, px, py, rad * 2.6);
    g.addColorStop(0, hexRgba('#FFFFFF', 0.95 * alpha * pulse));
    g.addColorStop(0.32, hexRgba(col, 0.65 * alpha * pulse));
    g.addColorStop(1, 'rgba(124, 232, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, rad * 2.6, 0, Math.PI * 2);
    ctx.fill();

    // Delicate glowing wings on larger close fireflies
    if (f.r > 3.5 && alpha > 0.4) {
      const flap = Math.sin(time * 24 + f.phase) * 0.45;
      ctx.fillStyle = hexRgba('#E8FCFF', 0.55 * alpha);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.4 + flap);
      ctx.beginPath();
      ctx.ellipse(-f.r * 1.4, -f.r * 0.7, f.r * 1.2, f.r * 0.5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(0.8 - flap * 2);
      ctx.beginPath();
      ctx.ellipse(f.r * 1.4, -f.r * 0.7, f.r * 1.2, f.r * 0.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---- 8. SHOT 6 SPIRAL STAIRCASE ARCHITECTURAL CUTAWAY ----
export function drawSpiralStairCutaway(ctx, time, boX, boY, paperPat = null) {
  // Deep cozy lighthouse interior stone cylinder
  const bg = ctx.createLinearGradient(0, 0, 1920, 1080);
  bg.addColorStop(0, '#102234');
  bg.addColorStop(0.5, '#1B3449');
  bg.addColorStop(1, '#0B1928');
  ctx.fillStyle = bg;
  ctx.fillRect(-200, -200, 2320, 1480);

  // Inner curved lighthouse stone tower cutaway wall
  const wallGrad = ctx.createLinearGradient(360, 0, 1560, 0);
  wallGrad.addColorStop(0, '#17283A');
  wallGrad.addColorStop(0.22, '#2B4257');
  wallGrad.addColorStop(0.55, '#375166');
  wallGrad.addColorStop(0.82, '#23384C');
  wallGrad.addColorStop(1, '#122030');
  ctx.fillStyle = wallGrad;
  ctx.fillRect(360, -100, 1200, 1280);
  applyLayerPaperGrain(ctx, paperPat, 360, -100, 1200, 1280, 0.26, 'soft-light');

  // Subtle curved masonry courses
  ctx.strokeStyle = 'rgba(246, 241, 231, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 40; y <= 1040; y += 54) {
    ctx.beginPath();
    ctx.moveTo(380, y);
    ctx.quadraticCurveTo(960, y + 18, 1540, y);
    ctx.stroke();
  }

  // Narrow arched stone lancet windows with diagonal silver moonbeams!
  for (const [wx, wy] of [[580, 320], [1310, 210], [1340, 620]]) {
    ctx.fillStyle = '#0B1E31';
    ctx.beginPath();
    ctx.roundRect(wx - 28, wy - 76, 56, 136, [28, 28, 4, 4]);
    ctx.fill();
    ctx.strokeStyle = '#4E6B80';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Diagonal moonlight shaft
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const mg = ctx.createLinearGradient(wx, wy, wx - 220, wy + 280);
    mg.addColorStop(0, 'rgba(184, 224, 255, 0.22)');
    mg.addColorStop(1, 'rgba(184, 224, 255, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(wx - 22, wy - 45);
    ctx.lineTo(wx + 22, wy + 45);
    ctx.lineTo(wx - 210, wy + 310);
    ctx.lineTo(wx - 290, wy + 220);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Central brass vertical column of the spiral stair
  const poleGrad = ctx.createLinearGradient(935, 0, 985, 0);
  poleGrad.addColorStop(0, PALETTE.bronzeDark);
  poleGrad.addColorStop(0.45, PALETTE.bronzeLight);
  poleGrad.addColorStop(1, PALETTE.bronzeDark);
  ctx.fillStyle = poleGrad;
  ctx.fillRect(942, -100, 36, 1280);

  // Back ascending helical curve (upper continuation for 2.5D depth)
  ctx.strokeStyle = '#3C271C';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(1260, 390);
  ctx.bezierCurveTo(1480, 320, 1360, 210, 960, 165);
  ctx.bezierCurveTo(600, 125, 480, 60, 680, -30);
  ctx.stroke();

  // Main wooden ramp / stepped spiral stair from (620, 825) to (1300, 390)
  // Matches getGroundY(x, 'spiral_stairs') EXACTLY so Bơ's feet land squarely on treads!
  ctx.save();
  ctx.fillStyle = PALETTE.woodDark;
  ctx.beginPath();
  ctx.moveTo(560, 865);
  ctx.lineTo(1360, 355);
  ctx.lineTo(1360, 415);
  ctx.lineTo(560, 925);
  ctx.closePath();
  ctx.fill();

  // Individual 300gsm papercraft wooden stair treads with cream top cut edge & depth shadow
  const steps = 15;
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const sx = lerp(600, 1310, u);
    const sy = lerp(838, 384, u);
    ctx.save();
    ctx.shadowColor = 'rgba(4, 10, 20, 0.45)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = i % 2 === 0 ? PALETTE.woodWarm : '#7B533A';
    ctx.beginPath();
    ctx.roundRect(sx - 34, sy - 6, 74, 16, 4);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(246, 239, 224, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy - 6);
    ctx.lineTo(sx + 38, sy - 6);
    ctx.stroke();
  }

  // Brass handrail posts along the back edge
  ctx.strokeStyle = PALETTE.bronzeMid;
  ctx.lineWidth = 4;
  for (let i = 0; i <= 7; i++) {
    const u = i / 7;
    const sx = lerp(620, 1300, u);
    const sy = lerp(825, 390, u);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 4);
    ctx.lineTo(sx, sy - 92);
    ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.bronzeLight;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(590, 750);
  ctx.lineTo(1330, 278);
  ctx.stroke();

  // Warm ambient lantern bounce light around Bơ on the stone wall
  const lg = ctx.createRadialGradient(boX + 36, boY - 70, 14, boX + 36, boY - 70, 290);
  lg.addColorStop(0, 'rgba(255, 212, 118, 0.34)');
  lg.addColorStop(0.55, 'rgba(255, 178, 72, 0.10)');
  lg.addColorStop(1, 'rgba(255, 178, 72, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.arc(boX + 36, boY - 70, 290, 0, Math.PI * 2);
  ctx.fill();

  // Outer tower cutaway architectural frame edges (red/ivory shell slices!)
  ctx.fillStyle = PALETTE.coralDark;
  ctx.fillRect(280, -100, 82, 1280);
  ctx.fillRect(1558, -100, 82, 1280);
  ctx.fillStyle = PALETTE.ivoryShade;
  ctx.fillRect(280, 180, 82, 240);
  ctx.fillRect(1558, 180, 82, 240);
  ctx.fillRect(280, 680, 82, 240);
  ctx.fillRect(1558, 680, 82, 240);
  ctx.restore();
}

// ---- 9. SHOT 7 EXTREME CLOSE-UP: WET MATCHSTRIKE + WINDOW + RACK FOCUS ----
export function drawEcuMatchHands(ctx, time, strikeProgress, dimAlpha = 1.0) {
  ctx.save();
  ctx.globalAlpha = dimAlpha;

  // Left otter forearm entering naturally from offscreen bottom-left holding damp matchbox
  ctx.save();
  ctx.translate(770, 725);
  ctx.rotate(-0.28);
  const lFurGrad = ctx.createLinearGradient(-560, -70, 40, 80);
  lFurGrad.addColorStop(0, '#4E2C1B');
  lFurGrad.addColorStop(0.65, PALETTE.otterDark);
  lFurGrad.addColorStop(1, PALETTE.otterFur);
  ctx.fillStyle = lFurGrad;
  ctx.beginPath();
  ctx.roundRect(-1180, -64, 1220, 142, 66);
  ctx.fill();
  // Peek of Bơ's mustard scarf cuff at lower-left arm entry
  ctx.fillStyle = PALETTE.mustardScarf;
  ctx.beginPath();
  ctx.roundRect(-420, -76, 118, 164, 24);
  ctx.fill();
  ctx.strokeStyle = PALETTE.mustardDark;
  ctx.lineWidth = 4;
  ctx.stroke();

  // Damp red cardboard matchbox with dark water stain & highlight rim
  ctx.fillStyle = '#C94E48';
  ctx.beginPath();
  ctx.roundRect(-24, -76, 218, 128, 14);
  ctx.fill();
  ctx.strokeStyle = '#8B2C28';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Damp water stain & glistening moisture drops
  ctx.fillStyle = 'rgba(18, 42, 64, 0.42)';
  ctx.beginPath();
  ctx.ellipse(95, 16, 78, 44, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190, 236, 255, 0.55)';
  ctx.beginPath();
  ctx.arc(146, -18, 5, 0, Math.PI * 2);
  ctx.arc(162, 6, 3.8, 0, Math.PI * 2);
  ctx.arc(44, 28, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Brown phosphorus striker strip
  ctx.fillStyle = '#4B2E22';
  ctx.fillRect(-14, -76, 198, 24);
  // Lighthouse star emblem label
  ctx.fillStyle = PALETTE.ivory;
  ctx.beginPath();
  ctx.roundRect(14, -34, 142, 68, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.beginPath();
  ctx.arc(85, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.moveTo(76, 18);
  ctx.lineTo(80, -8);
  ctx.lineTo(90, -8);
  ctx.lineTo(94, 18);
  ctx.closePath();
  ctx.fill();
  // Expressive otter paw digits curling underneath box
  ctx.fillStyle = PALETTE.otterFur;
  for (let f = 0; f < 3; f++) {
    ctx.beginPath();
    ctx.ellipse(26 + f * 40, 50, 24, 19, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.otterDark;
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  ctx.restore();

  // Right otter forearm entering naturally from bottom-right corner striking damp matchstick twice!
  const s1 = clamp((strikeProgress - 0.10) / 0.30, 0, 1);
  const s2 = clamp((strikeProgress - 0.50) / 0.30, 0, 1);
  const active = s2 > 0 ? s2 : s1;
  const flickX = Math.sin(easeOutCubic(active) * Math.PI) * 145;
  const flickY = -Math.sin(active * Math.PI) * 26;

  ctx.save();
  ctx.translate(960 + flickX, 610 + flickY);
  ctx.rotate(0.32 - flickX * 0.0011);
  // Wooden matchstick
  ctx.fillStyle = '#DFC494';
  ctx.beginPath();
  ctx.roundRect(-150, -7.5, 182, 15, 5);
  ctx.fill();
  ctx.strokeStyle = '#A68757';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // Damp crimson match head
  ctx.fillStyle = '#9C2D2B';
  ctx.beginPath();
  ctx.ellipse(-152, 0, 19, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 238, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(-156, -4, 6, 3.2, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Right forearm extending all the way cleanly off bottom-right edge (no floating endcap!)
  const rFurGrad = ctx.createLinearGradient(-20, -60, 720, 80);
  rFurGrad.addColorStop(0, '#A56D4C');
  rFurGrad.addColorStop(0.45, PALETTE.otterFur);
  rFurGrad.addColorStop(1, '#52301E');
  ctx.fillStyle = rFurGrad;
  ctx.beginPath();
  ctx.roundRect(-12, -56, 1280, 136, 62);
  ctx.fill();
  // Thumb & fingers pinching matchstick
  ctx.fillStyle = '#6B422A';
  ctx.beginPath();
  ctx.ellipse(-10, 14, 36, 25, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.otterFur;
  ctx.beginPath();
  ctx.ellipse(24, -18, 30, 20, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Sputtering tiny damp orange sparks that fizzle immediately!
  const sparkPeak = Math.sin(clamp((active - 0.14) / 0.55, 0, 1) * Math.PI);
  if (sparkPeak > 0.05) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 9; k++) {
      const ang = -2.5 + k * 0.42 + Math.sin(time * 22 + k) * 0.2;
      const dist = (14 + k * 10) * sparkPeak;
      ctx.fillStyle = hexRgba(k % 2 === 0 ? PALETTE.honeyGold : '#FF8243', sparkPeak * 0.92);
      ctx.beginPath();
      ctx.arc(-152 + Math.cos(ang) * dist, Math.sin(ang) * dist, 3.8 * sparkPeak, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Damp pale grey smoke wisp curling upward after failed strike
  if (active > 0.30) {
    const sm = clamp((active - 0.30) / 0.68, 0, 1);
    ctx.strokeStyle = hexRgba('#D2E4EE', (1 - sm) * 0.62);
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-152, -12);
    ctx.bezierCurveTo(-180, -60 * sm, -125, -115 * sm, -162, -165 * sm);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

export function drawLanternWindowFrame(ctx, time) {
  // Architectural brass window mullion framing the starry night sea outside
  ctx.strokeStyle = '#243A4D';
  ctx.lineWidth = 28;
  ctx.strokeRect(40, 40, 1840, 1000);

  // Arched brass dividers
  ctx.strokeStyle = '#385268';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(640, 40);
  ctx.lineTo(640, 1040);
  ctx.moveTo(1280, 40);
  ctx.lineTo(1280, 1040);
  ctx.moveTo(40, 540);
  ctx.lineTo(1880, 540);
  ctx.stroke();

  // Subtle condensation water droplets on glass
  ctx.fillStyle = 'rgba(206, 236, 250, 0.24)';
  for (let i = 0; i < 24; i++) {
    const dx = ((i * 211 + 85) % 1760) + 80;
    const dy = ((i * 157 + 70) % 880) + 90 + Math.sin(time * 0.4 + i) * 2;
    ctx.beginPath();
    ctx.ellipse(dx, dy, 4 + (i % 3) * 2, 6 + (i % 3) * 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ---- 10. SHOT 8A ECU PHYSICALLY ACCURATE MESHING PAPERCRAFT BRONZE GEARS ----
function drawSpurGear(ctx, cx, cy, pitchR, teeth, angleRad, fillLight, fillDark, paperPat = null) {
  const outerR = pitchR + 18;
  const rootR = pitchR - 14;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  const grad = ctx.createRadialGradient(-pitchR * 0.25, -pitchR * 0.25, 10, 0, 0, outerR);
  grad.addColorStop(0, fillLight);
  grad.addColorStop(0.7, PALETTE.bronzeMid);
  grad.addColorStop(1, fillDark);

  const gearPath = () => {
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const step = (Math.PI * 2) / teeth;
      const p1 = a0;
      const p2 = a0 + step * 0.18;
      const p3 = a0 + step * 0.46;
      const p4 = a0 + step * 0.64;
      if (i === 0) ctx.moveTo(Math.cos(p1) * rootR, Math.sin(p1) * rootR);
      else ctx.lineTo(Math.cos(p1) * rootR, Math.sin(p1) * rootR);
      ctx.lineTo(Math.cos(p2) * outerR, Math.sin(p2) * outerR);
      ctx.lineTo(Math.cos(p3) * outerR, Math.sin(p3) * outerR);
      ctx.lineTo(Math.cos(p4) * rootR, Math.sin(p4) * rootR);
    }
    ctx.closePath();
  };

  // Z-depth cast shadow + 300gsm hand-cut cream cardstock border around gear teeth!
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 18, 0.56)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetX = -6;
  ctx.shadowOffsetY = 10;
  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 6.5;
  ctx.lineJoin = 'round';
  gearPath();
  ctx.stroke();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  // Per-gear cotton paper grain (rotates WITH the gear!)
  ctx.save();
  gearPath();
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, -outerR, -outerR, outerR * 2, outerR * 2, 0.28, 'soft-light');
  ctx.restore();

  ctx.strokeStyle = 'rgba(54, 30, 8, 0.45)';
  ctx.lineWidth = 2.4;
  gearPath();
  ctx.stroke();

  // Machined inner cutout spokes (4 spokes with cardstock highlight lip)
  ctx.fillStyle = '#142636';
  for (let s = 0; s < 4; s++) {
    const sa = (s * Math.PI) / 2 + 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, rootR * 0.78, sa, sa + 1.15);
    ctx.arc(0, 0, rootR * 0.34, sa + 1.15, sa, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(246, 239, 224, 0.42)';
    ctx.lineWidth = 2.0;
    ctx.stroke();
  }

  // Center bronze hub & axle bolt
  ctx.fillStyle = fillLight;
  ctx.beginPath();
  ctx.arc(0, 0, rootR * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = fillDark;
  ctx.beginPath();
  ctx.arc(0, 0, rootR * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBronzeGearScene(ctx, time, crankProgress, fireflyCharge, paperPat = null) {
  // Deep lantern chamber background glowing progressively cyan -> honey gold
  const bg = ctx.createRadialGradient(1320, 420, 60, 1200, 460, 1180);
  const coreCol = mixHex(PALETTE.fireflyCyan, PALETTE.honeyGold, clamp((fireflyCharge - 0.45) / 0.55, 0, 1));
  bg.addColorStop(0, hexRgba(coreCol, 0.30 + fireflyCharge * 0.55));
  bg.addColorStop(0.55, '#132B40');
  bg.addColorStop(1, '#081523');
  ctx.fillStyle = bg;
  ctx.fillRect(-200, -200, 2320, 1480);
  applyLayerPaperGrain(ctx, paperPat, -200, -200, 2320, 1480, 0.24, 'soft-light');

  // Physically accurate gear train with subtle paper ratchet click micro-spring!
  const ratchetPulse = Math.sin(crankProgress * Math.PI * 16) * 0.014 * clamp(crankProgress * 4, 0, 1);
  const thetaA = easeInOutCubic(crankProgress) * Math.PI * 2.2 + ratchetPulse;
  const ax = 660, ay = 610, rA = 138, zA = 12;

  const angleAB = -0.32;
  const bx = ax + Math.cos(angleAB) * (rA + 207);
  const by = ay + Math.sin(angleAB) * (rA + 207);
  const rB = 207, zB = 18;
  const thetaB = angleAB + Math.PI - (thetaA - angleAB) * (zA / zB) + Math.PI / zB;

  const angleBC = -0.58;
  const cx = bx + Math.cos(angleBC) * (rB + 115);
  const cy = by + Math.sin(angleBC) * (rB + 115);
  const rC = 115, zC = 10;
  const thetaC = angleBC + Math.PI - (thetaB - angleBC) * (zB / zC) + Math.PI / zC;

  // Cast iron lantern clockwork backplate & rivets behind gear train (with cardstock border + shadow!)
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 18, 0.52)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = 'rgba(14, 30, 46, 0.88)';
  ctx.beginPath();
  ctx.roundRect(450, 145, 1080, 720, 42);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(246, 239, 224, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(450, 145, 1080, 720, 42);
  ctx.stroke();
  for (const [rx, ry] of [[490, 185], [1490, 185], [490, 825], [1490, 825], [990, 185], [990, 825]]) {
    ctx.fillStyle = PALETTE.bronzeDark;
    ctx.beginPath();
    ctx.arc(rx, ry, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.bronzeLight;
    ctx.beginPath();
    ctx.arc(rx - 2, ry - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cast iron gear housing bracket behind gears
  ctx.strokeStyle = '#1E3448';
  ctx.lineWidth = 44;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx, by);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  // Draw meshing papercraft bronze gears (exact tooth interlock + rotating per-gear cotton grain!)
  drawSpurGear(ctx, bx, by, rB, zB, thetaB, PALETTE.bronzeLight, PALETTE.bronzeDark, paperPat);
  drawSpurGear(ctx, cx, cy, rC, zC, thetaC, '#F6D58D', PALETTE.bronzeDark, paperPat);
  drawSpurGear(ctx, ax, ay, rA, zA, thetaA, PALETTE.bronzeLight, PALETTE.bronzeDark, paperPat);

  // Parabolic Fresnel Reflector Mirror mounted on Gear C (tilting smoothly into alignment!)
  ctx.save();
  ctx.translate(cx + 88, cy - 34);
  ctx.rotate(-0.42 + easeInOutCubic(crankProgress) * 0.42);
  ctx.fillStyle = PALETTE.bronzeDark;
  ctx.beginPath();
  ctx.arc(0, 0, 175, -1.15, 1.15);
  ctx.arc(-28, 0, 165, 1.15, -1.15, true);
  ctx.closePath();
  ctx.fill();

  const mirGrad = ctx.createLinearGradient(-40, -160, 120, 160);
  mirGrad.addColorStop(0, '#FFFFFF');
  mirGrad.addColorStop(0.5, coreCol);
  mirGrad.addColorStop(1, '#FFF6D4');
  ctx.strokeStyle = mirGrad;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 162, -1.08, 1.08);
  ctx.stroke();
  ctx.restore();

  // Brass crank lever attached to Gear A + Bơ's determined paw gripping the handle!
  const handleX = ax + Math.cos(thetaA - 0.6) * 188;
  const handleY = ay + Math.sin(thetaA - 0.6) * 188;
  ctx.strokeStyle = PALETTE.bronzeLight;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(handleX, handleY);
  ctx.stroke();

  // Wooden lever knob
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.arc(handleX, handleY, 24, 0, Math.PI * 2);
  ctx.fill();

  // Bơ's shoulder + mustard scarf entering naturally from bottom-left edge pushing the crank lever!
  ctx.save();
  const shX = 270, shY = 980;
  // Grounded otter shoulder & scarf peeking cleanly from bottom-left frame
  ctx.fillStyle = PALETTE.otterDark;
  ctx.beginPath();
  ctx.ellipse(215, 1020, 175, 145, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.mustardScarf;
  ctx.beginPath();
  ctx.roundRect(85, 865, 225, 62, 26);
  ctx.fill();
  ctx.strokeStyle = PALETTE.mustardDark;
  ctx.lineWidth = 4;
  ctx.stroke();

  const ang = Math.atan2(handleY - shY, handleX - shX);
  const armLen = Math.hypot(handleX - shX, handleY - shY);
  ctx.translate(shX, shY);
  ctx.rotate(ang);
  const armG = ctx.createLinearGradient(0, -36, armLen, 36);
  armG.addColorStop(0, PALETTE.otterDark);
  armG.addColorStop(0.7, PALETTE.otterFur);
  armG.addColorStop(1, '#A56D4C');
  ctx.fillStyle = armG;
  ctx.beginPath();
  ctx.roundRect(-24, -36, armLen + 14, 72, 34);
  ctx.fill();
  ctx.fillStyle = PALETTE.otterDark;
  ctx.beginPath();
  ctx.ellipse(armLen, 0, 35, 29, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Swirling luminous fireflies converging into Fresnel crystal chamber!
  drawFireflies(ctx, time, {
    alpha: 0.95,
    count: 68,
    targetX: cx + 115,
    targetY: cy - 28,
    pull: clamp(0.32 + fireflyCharge * 0.66, 0, 0.97),
    goldBlend: clamp((fireflyCharge - 0.45) / 0.50, 0, 1),
  });

  // Building blinding warm golden flash at the very end of Shot 8A before Match-Cut!
  if (fireflyCharge > 0.80) {
    const fl = easeInOutCubic((fireflyCharge - 0.80) / 0.20);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg = ctx.createRadialGradient(cx + 110, cy - 25, 20, cx + 110, cy - 25, 1100 * fl + 120);
    fg.addColorStop(0, hexRgba('#FFFFFF', fl * 0.95));
    fg.addColorStop(0.45, hexRgba(PALETTE.honeyGold, fl * 0.82));
    fg.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = fg;
    ctx.fillRect(-200, -200, 2320, 1480);
    ctx.restore();
  }
}

// ---- 11. SHOT 9 PHYSICAL GRAVITY WATER SPLASH FOUNTAIN ----
export function drawBreachSplash(ctx, cx, surfaceY, elapsed) {
  if (elapsed < 0 || elapsed > 2.8) return;
  const g = 540; // gravity px/s^2
  ctx.save();
  for (let i = 0; i < 34; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const spread = 0.25 + ((i * 37) % 100) / 100;
    const vx = side * (65 + spread * 240);
    const vy = -(240 + ((i * 53) % 100) * 2.8);
    const t = Math.max(0, elapsed - (i % 5) * 0.045);
    const px = cx + vx * t;
    const py = surfaceY + vy * t + 0.5 * g * t * t;
    if (py > surfaceY + 45) continue;
    const fade = clamp(1 - t / 1.8, 0, 1);
    ctx.fillStyle = i % 3 === 0 ? hexRgba(PALETTE.honeyGold, fade * 0.9) : hexRgba('#E4F8FF', fade * 0.88);
    ctx.beginPath();
    ctx.arc(px, py, (3.2 + (i % 4) * 1.4) * (0.5 + fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  // Expanding foam rings on surface
  const ringR = 45 + elapsed * 140;
  const ringA = clamp(1 - elapsed / 2.2, 0, 1) * 0.55;
  ctx.strokeStyle = hexRgba('#DDF6FF', ringA);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx, surfaceY + 6, ringR, ringR * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// ---- 12. SHOT 10 COZY STARLIT WINDOW ROOM & SWAYING HAMMOCK ----
export function drawHammockRoom(ctx, time, drawBoInHammock, paperPat = null) {
  // Warm midnight-indigo paneled lighthouse cottage bedroom (full vertical bleed + per-layer cotton paper tooth!)
  const wallG = ctx.createLinearGradient(0, -650, 0, 1080);
  wallG.addColorStop(0, '#102033');
  wallG.addColorStop(0.35, '#16283D');
  wallG.addColorStop(0.75, '#213952');
  wallG.addColorStop(1, '#122234');
  ctx.fillStyle = wallG;
  ctx.fillRect(-400, -760, 2720, 2600);
  applyLayerPaperGrain(ctx, paperPat, -400, -760, 2720, 2600, 0.25, 'soft-light');

  // Subtle vertical cozy wainscoting wood slats
  ctx.strokeStyle = 'rgba(8, 18, 30, 0.26)';
  ctx.lineWidth = 3;
  for (let x = -200; x <= 2120; x += 88) {
    ctx.beginPath();
    ctx.moveTo(x, 620);
    ctx.lineTo(x, 1800);
    ctx.stroke();
  }
  ctx.fillStyle = '#2B4258';
  ctx.fillRect(-400, 610, 2720, 18);

  // Large round brass-trimmed porthole window centered behind hammock!
  const winX = 960, winY = 470, winR = 235;
  ctx.save();
  ctx.beginPath();
  ctx.arc(winX, winY, winR, 0, Math.PI * 2);
  ctx.clip();

  // Tranquil Star Bay night vista through window
  const skyG = ctx.createLinearGradient(winX, winY - winR, winX, winY + winR);
  skyG.addColorStop(0, '#071525');
  skyG.addColorStop(0.6, PALETTE.deepOcean);
  skyG.addColorStop(1, PALETTE.nightTeal);
  ctx.fillStyle = skyG;
  ctx.fillRect(winX - winR, winY - winR, winR * 2, winR * 2);

  // Twinkling stars inside window
  for (let i = 0; i < 34; i++) {
    const st = STARS[i];
    const sx = winX - winR + ((st.x + 200) % (winR * 2));
    const sy = winY - winR + ((st.y + 80) % (winR * 1.35));
    const tw = 0.5 + 0.5 * Math.sin(time * st.speed + st.phase);
    ctx.fillStyle = st.gold ? hexRgba(PALETTE.honeyGold, tw) : hexRgba('#EBF7FF', tw);
    ctx.beginPath();
    ctx.arc(sx, sy, st.r * 0.9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Peaceful gentle sweeping golden lighthouse reflection on bay outside
  const sweepX = winX + Math.sin(time * 0.55) * 160;
  const beamG = ctx.createRadialGradient(sweepX, winY + 125, 8, sweepX, winY + 125, 160);
  beamG.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
  beamG.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = beamG;
  ctx.fillRect(winX - winR, winY, winR * 2, winR);

  // Gentle sea waves inside porthole
  ctx.fillStyle = '#0D263C';
  ctx.beginPath();
  ctx.moveTo(winX - winR, winY + 115);
  for (let px = winX - winR; px <= winX + winR; px += 16) {
    ctx.lineTo(px, winY + 115 + Math.sin(px * 0.025 - time * 1.4) * 6);
  }
  ctx.lineTo(winX + winR, winY + winR);
  ctx.lineTo(winX - winR, winY + winR);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Warm wooden porthole ring frame (3D cut-paper circular aperture casting depth shadow inside!)
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 20, 0.58)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetX = -6;
  ctx.shadowOffsetY = 8;
  ctx.strokeStyle = PALETTE.woodWarm;
  ctx.lineWidth = 24;
  ctx.beginPath();
  ctx.arc(winX, winY, winR + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // Crisp 300gsm cream cut outer lip on porthole ring
  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(winX, winY, winR + 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.bronzeLight;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(winX, winY, winR - 7, 0, Math.PI * 2);
  ctx.stroke();

  // Warm bedside lantern glow from bottom-left table
  const warmGlow = ctx.createRadialGradient(540, 820, 20, 740, 740, 560);
  warmGlow.addColorStop(0, 'rgba(255, 204, 110, 0.34)');
  warmGlow.addColorStop(0.55, 'rgba(255, 178, 78, 0.10)');
  warmGlow.addColorStop(1, 'rgba(255, 178, 78, 0)');
  ctx.fillStyle = warmGlow;
  ctx.fillRect(-200, 0, 2320, 1180);

  // Wooden plank floor (full vertical bleed to bottom of 9:16!)
  ctx.fillStyle = '#2B1F19';
  ctx.fillRect(-400, 845, 2720, 1050);

  // ---- SWAYING WOVEN HAMMOCK WITH PENDULUM PHYSICS ----
  const sway = Math.sin(time * 1.25) * 0.055;
  const anchorL = { x: 645, y: 600 };
  const anchorR = { x: 1275, y: 600 };
  const midX = 960 + Math.sin(sway) * 140;
  const midY = 742 + Math.cos(sway) * 8;

  // Suspension ropes
  ctx.strokeStyle = '#D9C5A0';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(anchorL.x, anchorL.y);
  ctx.lineTo(midX - 185, midY - 38);
  ctx.moveTo(anchorR.x, anchorR.y);
  ctx.lineTo(midX + 185, midY - 38);
  ctx.stroke();

  // Back hammock cloth sling
  ctx.save();
  ctx.translate(midX, midY);
  ctx.rotate(sway * 0.85);
  ctx.fillStyle = '#D8C8AE';
  ctx.beginPath();
  ctx.moveTo(-190, -38);
  ctx.quadraticCurveTo(0, 72, 190, -38);
  ctx.quadraticCurveTo(0, 12, -190, -38);
  ctx.closePath();
  ctx.fill();

  // Draw Bơ curled happily inside hammock!
  drawBoInHammock(ctx);

  // Front knitted blanket & hammock lip tucking Bơ warmly
  const frontGrad = ctx.createLinearGradient(-185, -30, 185, 55);
  frontGrad.addColorStop(0, PALETTE.ivory);
  frontGrad.addColorStop(0.5, '#EFE5D1');
  frontGrad.addColorStop(1, '#D6C4A8');
  ctx.fillStyle = frontGrad;
  ctx.beginPath();
  ctx.moveTo(-190, -38);
  ctx.quadraticCurveTo(-40, 22, 190, -38);
  ctx.quadraticCurveTo(10, 82, -190, -38);
  ctx.closePath();
  ctx.fill();
  // Coral & mustard cozy woven stripe along hammock edge
  ctx.strokeStyle = PALETTE.coralRed;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-178, -28);
  ctx.quadraticCurveTo(0, 34, 178, -28);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.mustardScarf;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-164, -18);
  ctx.quadraticCurveTo(0, 44, 164, -18);
  ctx.stroke();
  ctx.restore();
}

// ---- 13. 3D PAPERCRAFT HANGING STORYBOOK CARDS (300GSM STACKED CARDSTOCK + COTTON STRINGS + SAFE ZONE!) ----
export function drawIntroTitleCard(ctx, W, H, time, paperPat = null) {
  const enter = dampedSpring(time - 0.55, 9.5, 0.68);
  const exit = 1 - easeInOutCubic(clamp((time - 6.6) / 0.85, 0, 1));
  const vis = clamp(enter, 0, 1.08) * exit;
  if (vis <= 0.01) return null;

  const isTall = H > W;
  const cx = W * 0.5;
  const cy = isTall ? H * 0.21 : H * 0.20;
  const cardW = isTall ? W * 0.86 : Math.min(980, W * 0.58);
  const cardH = isTall ? 236 : 196;
  const gentleSwing = Math.sin(time * 1.4) * 0.012;

  ctx.save();
  ctx.translate(cx, cy - (1 - vis) * 44);
  ctx.rotate(gentleSwing);
  ctx.scale(lerp(0.88, 1.0, clamp(vis, 0, 1)), lerp(0.88, 1.0, clamp(vis, 0, 1)));
  ctx.globalAlpha = clamp(vis, 0, 1);

  // Twin hanging cream cotton puppet-stage threads
  ctx.strokeStyle = 'rgba(246, 239, 224, 0.62)';
  ctx.lineWidth = 2.6;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * (cardW * 0.34), -cardH / 2 + 8);
    ctx.lineTo(side * (cardW * 0.34), -cardH / 2 - 420);
    ctx.stroke();
  }

  // Stacked 300gsm coral-red offset paper backing card + deep Z-shadow
  ctx.save();
  ctx.shadowColor = 'rgba(4, 12, 22, 0.58)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = -8;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 - 8, -cardH / 2 + 8, cardW + 16, cardH + 6, 30);
  ctx.fill();
  ctx.restore();

  // Front deep starry-navy 300gsm cardstock layer with crisp 4px ivory cut-paper border!
  const g = ctx.createLinearGradient(0, -cardH / 2, 0, cardH / 2);
  g.addColorStop(0, '#14324D');
  g.addColorStop(1, '#0C2136');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 26);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 26);
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, -cardW / 2, -cardH / 2, cardW, cardH, 0.28, 'soft-light');
  ctx.restore();

  // Crisp 4px cream cardstock cut border + golden stitched inner border
  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 26);
  ctx.stroke();

  ctx.strokeStyle = hexRgba(PALETTE.honeyGold, 0.78);
  ctx.lineWidth = 2.0;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 + 13, -cardH / 2 + 13, cardW - 26, cardH - 26, 18);
  ctx.stroke();
  ctx.setLineDash([]);

  // Punched paper brass eyelet pins at thread attachments
  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.honeyGold;
    ctx.beginPath();
    ctx.arc(side * (cardW * 0.34), -cardH / 2 + 18, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const maxTextW = cardW - 84;

  ctx.font = `700 ${isTall ? 28 : 24}px Baloo, sans-serif`;
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.fillText('CHUYỆN KỂ CHO BÉ TRƯỚC GIỜ NGỦ', 0, -cardH * 0.22, maxTextW);

  const titleLines = isTall
    ? ['Chú Rái Cá Nhỏ', 'Và Ngọn Đèn Hải Đăng']
    : ['Chú Rái Cá Nhỏ Và Ngọn Đèn Hải Đăng'];
  let fontPx = isTall ? 52 : 50;
  ctx.font = `700 ${fontPx}px Baloo, sans-serif`;
  while (fontPx > 28 && titleLines.some((ln) => ctx.measureText(ln).width > maxTextW)) {
    fontPx -= 2;
    ctx.font = `700 ${fontPx}px Baloo, sans-serif`;
  }
  ctx.fillStyle = PALETTE.ivory;
  if (titleLines.length === 1) {
    ctx.fillText(titleLines[0], 0, cardH * 0.14, maxTextW);
  } else {
    ctx.fillText(titleLines[0], 0, cardH * 0.05, maxTextW);
    ctx.fillText(titleLines[1], 0, cardH * 0.30, maxTextW);
  }
  ctx.restore();

  return {
    type: 'intro_card',
    left: cx - cardW / 2,
    right: cx + cardW / 2,
    top: cy - cardH / 2,
    bottom: cy + cardH / 2,
  };
}

export function drawOutroQuestionCard(ctx, W, H, time, startSec, endSec, paperPat = null) {
  if (time < startSec || time > endSec + 0.8) return null;
  const enter = dampedSpring(time - startSec, 8.8, 0.72);
  const exit = 1 - easeInOutCubic(clamp((time - (endSec - 0.55)) / 0.75, 0, 1));
  const vis = clamp(enter, 0, 1.05) * exit;
  if (vis <= 0.01) return null;

  const isTall = H > W;
  const cx = W * 0.5;
  const cy = isTall ? H * 0.165 : H * 0.155;
  const cardW = isTall ? W * 0.88 : Math.min(1040, W * 0.62);
  const cardH = isTall ? 295 : 206;
  const padX = isTall ? 46 : 56;
  const maxTextW = cardW - padX * 2;
  const gentleSwing = Math.sin(time * 1.1) * 0.009;

  ctx.save();
  ctx.translate(cx, cy - (1 - clamp(vis, 0, 1)) * 36);
  ctx.rotate(gentleSwing);
  ctx.scale(lerp(0.92, 1.0, clamp(vis, 0, 1)), lerp(0.92, 1.0, clamp(vis, 0, 1)));
  ctx.globalAlpha = clamp(vis, 0, 1);

  // Twin hanging cream cotton puppet-stage threads
  ctx.strokeStyle = 'rgba(246, 239, 224, 0.58)';
  ctx.lineWidth = 2.4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * (cardW * 0.36), -cardH / 2 + 8);
    ctx.lineTo(side * (cardW * 0.36), -cardH / 2 - 420);
    ctx.stroke();
  }

  // Stacked golden-mustard back cardstock with depth shadow
  ctx.save();
  ctx.shadowColor = 'rgba(4, 10, 20, 0.58)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetX = -6;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#C99635';
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 - 7, -cardH / 2 + 7, cardW + 14, cardH + 6, 30);
  ctx.fill();
  ctx.restore();

  // Main starry-navy 300gsm front cardstock with cotton paper grain & crisp cream cut border!
  const g = ctx.createLinearGradient(0, -cardH / 2, 0, cardH / 2);
  g.addColorStop(0, '#143451');
  g.addColorStop(1, '#0C2136');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
  ctx.clip();
  applyLayerPaperGrain(ctx, paperPat, -cardW / 2, -cardH / 2, cardW, cardH, 0.28, 'soft-light');
  ctx.restore();

  ctx.strokeStyle = '#F6EFE0';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.roundRect(-cardW / 2, -cardH / 2, cardW, cardH, 28);
  ctx.stroke();

  ctx.strokeStyle = hexRgba(PALETTE.honeyGold, 0.65);
  ctx.lineWidth = 1.8;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.roundRect(-cardW / 2 + 14, -cardH / 2 + 14, cardW - 28, cardH - 28, 20);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const side of [-1, 1]) {
    ctx.fillStyle = PALETTE.honeyGold;
    ctx.beginPath();
    ctx.arc(side * (cardW * 0.36), -cardH / 2 + 18, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${isTall ? 34 : 30}px Baloo, sans-serif`;
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.fillText('Câu hỏi cho bé nè:', 0, -cardH * 0.27, maxTextW);

  const qLines = isTall
    ? ['Khi diêm bị ướt, Bơ đã nghĩ ra', 'cách gì để thắp sáng lại', 'ngọn hải đăng?']
    : ['Khi diêm bị ướt, Bơ đã nghĩ ra cách gì', 'để thắp sáng lại ngọn hải đăng?'];

  let qFont = isTall ? 40 : 38;
  ctx.font = `700 ${qFont}px Baloo, sans-serif`;
  while (qFont > 24 && qLines.some((ln) => ctx.measureText(ln).width > maxTextW)) {
    qFont -= 2;
    ctx.font = `700 ${qFont}px Baloo, sans-serif`;
  }
  ctx.fillStyle = PALETTE.ivory;
  const lineStep = qFont * 1.32;
  const startY = isTall ? -8 : 16;
  qLines.forEach((ln, idx) => {
    ctx.fillText(ln, 0, startY + idx * lineStep, maxTextW);
  });

  ctx.restore();

  return {
    type: 'outro_question_card',
    left: cx - cardW / 2,
    right: cx + cardW / 2,
    top: cy - cardH / 2,
    bottom: cy + cardH / 2,
    maxTextW,
    overflow: qLines.some((ln) => {
      ctx.font = `700 ${qFont}px Baloo, sans-serif`;
      return ctx.measureText(ln).width > maxTextW + 2;
    }),
  };
}

// ---- 14. CIRCULAR IRIS-OUT CLOSING CURTAIN (SCREEN SPACE) ----
export function drawIrisOut(ctx, W, H, progress, focusScreenX, focusScreenY) {
  const p = clamp(progress, 0, 1);
  if (p <= 0.001) return;
  const maxR = Math.hypot(W, H) * 0.72;
  const r = lerp(maxR, 0, easeInOutCubic(p));

  ctx.save();
  ctx.fillStyle = '#040A13';
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  if (r > 1.5) {
    ctx.arc(focusScreenX, focusScreenY, r, 0, Math.PI * 2, true);
  }
  ctx.fill('evenodd');

  // Subtle soft golden rim around closing iris
  if (r > 8 && p < 0.94) {
    ctx.strokeStyle = hexRgba(PALETTE.honeyGold, 0.35 * (1 - p));
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(focusScreenX, focusScreenY, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// ---- 15. MOTION GRAPHIC TRANSITION WIPES (SPIRAL & LIGHT-BEAM WIPE) ----
export function drawSpiralTransitionWipe(ctx, W, H, progress) {
  if (progress <= 0 || progress >= 1) return;
  const env = Math.sin(progress * Math.PI);
  ctx.save();
  ctx.translate(W * 0.5, H * 0.5);
  ctx.rotate(progress * Math.PI * 1.6);
  const maxR = Math.hypot(W, H) * 0.8;
  ctx.strokeStyle = hexRgba(PALETTE.honeyGold, 0.75 * env);
  ctx.lineWidth = 22 * env;
  ctx.beginPath();
  for (let a = 0; a < Math.PI * 4; a += 0.15) {
    const r = (a / (Math.PI * 4)) * maxR * (0.4 + env * 0.7);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLightBeamWipe(ctx, W, H, progress) {
  if (progress <= 0 || progress >= 1) return;
  const env = Math.sin(progress * Math.PI);
  const sweepX = lerp(-W * 0.4, W * 1.4, easeOutCubic(progress));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(sweepX - W * 0.38, 0, sweepX + W * 0.38, 0);
  g.addColorStop(0, 'rgba(255, 209, 102, 0)');
  g.addColorStop(0.45, hexRgba(PALETTE.honeyGold, 0.72 * env));
  g.addColorStop(0.55, hexRgba('#FFFDF2', 0.92 * env));
  g.addColorStop(1, 'rgba(255, 209, 102, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
