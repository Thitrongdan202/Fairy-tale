// episodes/ep8/scene.js
// Episode 8 ("Chú Rái Cá Nhỏ Và Ngọn Đèn Hải Đăng") — True 2.5D Motion Graphics Engine
// Supports deterministic capture.py WebCodecs streaming via window.__ep8Capture at both 1920x1080 (16:9) and 1080x1920 (9:16),
// real multi-layer parallax, depth-of-field blur, rack focus, hierarchical vector rigs, ElevenLabs + Rhubarb lip-sync,
// hard Anti-Moonwalk / Eye-Line / Ground Lock constraints, and live QA telemetry via window.__ep8.inspectAt(t).

import {
  PALETTE,
  clamp,
  lerp,
  invLerp,
  easeInOutCubic,
  easeOutCubic,
  easeInCubic,
  easeOutBack,
  dampedSpring,
  anticipationEase,
  fbm2D,
  getGroundY,
  resolveActorMotion,
} from './theme.js';

import {
  createCottonPaperCanvas,
  createCottonPattern,
  createCutoutCompositor,
  applyLayerPaperGrain,
} from './papercraft_fx.js';

import {
  RIG_META,
  drawContactShadow,
  drawOtterRig,
  drawSeagullRig,
  drawWhaleRig,
} from './rigs.js';

import {
  drawSky,
  drawDistantBay,
  drawOceanWaves,
  drawLighthouseAndCliff,
  drawFogLayers,
  drawWindRibbons,
  drawFireflies,
  drawSpiralStairCutaway,
  drawEcuMatchHands,
  drawLanternWindowFrame,
  drawBronzeGearScene,
  drawBreachSplash,
  drawHammockRoom,
  drawIntroTitleCard,
  drawOutroQuestionCard,
  drawIrisOut,
  drawSpiralTransitionWipe,
  drawLightBeamWipe,
} from './world.js';

const T_BUILD_START = performance.now();

const Q = new URLSearchParams(location.search);
const SIZE_PARAM = Q.get('size');
let CANVAS_W = window.innerWidth || 1920;
let CANVAS_H = window.innerHeight || 1080;
if (SIZE_PARAM && /^\d+x\d+$/i.test(SIZE_PARAM)) {
  const [sw, sh] = SIZE_PARAM.toLowerCase().split('x').map(Number);
  CANVAS_W = sw;
  CANVAS_H = sh;
}

const canvas = document.getElementById('stage');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d', { alpha: false });

// Per-layer Cold-Press Cotton Paper Texture & 300gsm Hand-Cut Paper Cutout Compositor
const cottonCanvas = createCottonPaperCanvas(384);
const paperPat = createCottonPattern(ctx, cottonCanvas);
const cutout = createCutoutCompositor(cottonCanvas);

// Quarter-resolution optical DoF offscreen buffer (16x faster than full-res ctx.filter blur + smoother optical bokeh!)
const DOF_SCALE = 0.25;
const dofCanvas = document.createElement('canvas');
dofCanvas.width = Math.max(64, Math.ceil(CANVAS_W * DOF_SCALE));
dofCanvas.height = Math.max(64, Math.ceil(CANVAS_H * DOF_SCALE));
const dofCtx = dofCanvas.getContext('2d');
const dofPaperPat = createCottonPattern(dofCtx, cottonCanvas);

// Helper: Draw any articulated character rig wrapped in physical 300gsm hand-cut cardstock
// (cream cutout border + thickness bevel + per-character cotton paper grain + Z-depth shadow + golden/cyan paper rim-light)
function drawPapercraftOtter(dstCtx, state, pcOpts = {}) {
  const sc = state.scale || 1.0;
  if (state.drawShadow !== false && state.pose !== 'hammock') {
    drawContactShadow(dstCtx, state.x, state.groundY ?? state.y, 44 * sc, 11 * sc, state.jumpHeight || 0, 0.40);
  }
  const box = {
    left: state.x - 95 * sc,
    top: state.y - 165 * sc,
    width: 190 * sc,
    height: 190 * sc,
  };
  cutout.drawCutout(
    dstCtx,
    box,
    {
      resScale: clamp(1.25 / Math.max(0.6, sc * 0.65), 0.9, 1.35),
      edgePx: clamp(2.6 + sc * 0.9, 2.5, 4.0),
      bevelPx: clamp(2.0 + sc * 0.6, 1.8, 3.2),
      lightDir: pcOpts.lightDir || [-0.65, -0.76],
      zDelta: pcOpts.zDelta ?? 0.34,
      rimColor: state.rimColor || PALETTE.honeyGold,
      rimAlpha: state.rimAlpha ?? 0.45,
      grainAlpha: 0.26,
      hingeY: pcOpts.hingeY ?? null,
      hingeX: state.x,
      hingeOpen: pcOpts.hingeOpen ?? 1.0,
    },
    (c) => drawOtterRig(c, { ...state, drawShadow: false }),
  );
}

function drawPapercraftSeagull(dstCtx, state, pcOpts = {}) {
  const sc = state.scale || 1.0;
  const jumpH = Math.max(0, (state.groundY ?? state.y) - state.y);
  if (state.drawShadow !== false && jumpH < 220) {
    drawContactShadow(dstCtx, state.x, state.groundY ?? state.y, 36 * sc, 8 * sc, jumpH, 0.36);
  }
  const box = {
    left: state.x - 135 * sc,
    top: state.y - 135 * sc,
    width: 270 * sc,
    height: 175 * sc,
  };
  cutout.drawCutout(
    dstCtx,
    box,
    {
      resScale: 1.05,
      edgePx: clamp(2.6 + sc * 0.7, 2.6, 3.8),
      bevelPx: 2.4,
      lightDir: pcOpts.lightDir || [-0.65, -0.76],
      zDelta: pcOpts.zDelta ?? 0.42,
      rimColor: state.rimColor || PALETTE.honeyGold,
      rimAlpha: state.rimAlpha ?? 0.38,
      grainAlpha: 0.24,
    },
    (c) => drawSeagullRig(c, { ...state, drawShadow: false }),
  );
}

function drawPapercraftWhale(dstCtx, state, pcOpts = {}) {
  const sc = state.scale || 1.0;
  const box = {
    left: state.x - 175 * sc,
    top: state.y - 135 * sc,
    width: 340 * sc,
    height: 215 * sc,
  };
  cutout.drawCutout(
    dstCtx,
    box,
    {
      resScale: 1.0,
      edgePx: clamp(2.8 + sc * 0.85, 2.8, 4.0),
      bevelPx: 2.6,
      lightDir: pcOpts.lightDir || [-0.75, -0.66],
      zDelta: pcOpts.zDelta ?? 0.38,
      rimColor: state.rimColor || PALETTE.honeyGold,
      rimAlpha: state.rimAlpha ?? 0.45,
      grainAlpha: 0.28,
    },
    (c) => drawWhaleRig(c, state),
  );
}

// Load timeline, storyboard, and Baloo font
const [timeline, storyboard] = await Promise.all([
  fetch('./voice_timeline.json').then((r) => r.json()),
  fetch('./storyboard.json').then((r) => r.json()),
  document.fonts.load('700 40px Baloo').catch(() => null),
]);

const DURATION = timeline.duration || 145.912;
const LINES_BY_ID = Object.fromEntries(timeline.lines.map((ln) => [ln.id, ln]));
const ENV30 = timeline.envelope_30fps || [];

// ---- Speech & Rhubarb Lip-Sync Lookup ----
function getSpeechState(t) {
  const fIdx = clamp(Math.floor(t * 30), 0, Math.max(0, ENV30.length - 1));
  const globalRms = ENV30[fIdx] || 0;
  let activeLine = null;
  for (const ln of timeline.lines) {
    if (t >= ln.start - 0.04 && t <= ln.end + 0.06) {
      activeLine = ln;
      break;
    }
  }
  const bySpeaker = {
    bo: { mouthCue: 'X', rms: 0, speaking: false },
    gio: { mouthCue: 'X', rms: 0, speaking: false },
    xanh: { mouthCue: 'X', rms: 0, speaking: false },
    narrator: { mouthCue: 'X', rms: 0, speaking: false },
  };
  if (activeLine) {
    const localT = t - activeLine.start;
    let cue = 'X';
    for (const mc of activeLine.mouthCues || []) {
      if (localT >= mc.start && localT <= mc.end) {
        cue = mc.value;
        break;
      }
    }
    const sp = activeLine.speaker;
    if (bySpeaker[sp]) {
      bySpeaker[sp] = {
        mouthCue: cue,
        rms: globalRms,
        speaking: true,
        lineId: activeLine.id,
        emotion: activeLine.emotion,
      };
    }
  }
  return { activeLine, globalRms, bySpeaker };
}

function shotAt(t) {
  for (const sh of storyboard.shots) {
    if (t >= sh.start && t < sh.end) return sh;
  }
  return storyboard.shots[storyboard.shots.length - 1];
}

// ---- 2.5D Multi-Plane Camera Helper ----
// Converts world coordinates (design space 1920x1080) to screen pixels (CANVAS_W x CANVAS_H)
// with genuine parallax depth scaling z (0.1 sky -> 1.0 hero -> 1.3 foreground).
// NEVER stretches or distorts aspect ratio: scaleX === scaleY strictly!
function createCamera(W, H, { cx, cy, zoom, vCx, vCy, vZoom, roll = 0, shakeX = 0, shakeY = 0, time = 0, driftAmp = 4.0 }) {
  const isTall = H > W;
  // Smooth organic handheld micro-drift (Zero Dead Frames)
  const driftX = fbm2D(time * 0.24, 1.7) * driftAmp;
  const driftY = fbm2D(3.1, time * 0.26) * (driftAmp * 0.7);

  const effCx = (isTall && vCx !== undefined ? vCx : cx) + driftX + shakeX;
  const effCy = (isTall && vCy !== undefined ? vCy : cy) + driftY + shakeY;
  const effZoom = isTall && vZoom !== undefined ? vZoom : zoom;

  // Base uniform scale preserving true proportions on both 16:9 and 9:16
  // For 16:9 (1920x1080): baseScale = 1.0 (W/1920).
  // For 9:16 (1080x1920): baseScale = H/1080 * 0.62 = ~1.10 so vertical framing is crisp & zoomed naturally on subject!
  const baseScale = isTall ? (H / 1080) * 0.64 : W / 1920;

  return {
    W,
    H,
    isTall,
    cx: effCx,
    cy: effCy,
    zoom: effZoom,
    roll,
    baseScale,
    // Fast optical DoF layer wrapper: sharp layers draw directly to main ctx; blurred layers draw into quarter-res dofCanvas!
    renderLayer(z, blurPx, drawFn) {
      const layerZoom = 1 + (effZoom - 1) * (0.35 + 0.65 * z);
      const s = baseScale * layerZoom;
      const panX = lerp(960, effCx, z);
      const panY = lerp(540, effCy, z);
      if (blurPx > 0.35) {
        dofCtx.save();
        dofCtx.setTransform(1, 0, 0, 1, 0, 0);
        dofCtx.clearRect(0, 0, dofCanvas.width, dofCanvas.height);
        dofCtx.filter = `blur(${(blurPx * DOF_SCALE * 1.15).toFixed(2)}px)`;
        dofCtx.translate(dofCanvas.width * 0.5, dofCanvas.height * 0.5);
        if (roll) dofCtx.rotate(roll);
        dofCtx.scale(s * DOF_SCALE, s * DOF_SCALE);
        dofCtx.translate(-panX, -panY);
        drawFn(dofCtx);
        dofCtx.filter = 'none';
        dofCtx.restore();

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(dofCanvas, 0, 0, W, H);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        if (roll) ctx.rotate(roll);
        ctx.scale(s, s);
        ctx.translate(-panX, -panY);
        drawFn(ctx);
        ctx.restore();
      }
    },
    beginLayer(c, z = 1.0, blurPx = 0) {
      c.save();
      const layerZoom = 1 + (effZoom - 1) * (0.35 + 0.65 * z);
      const s = baseScale * layerZoom;
      const panX = lerp(960, effCx, z);
      const panY = lerp(540, effCy, z);
      c.translate(W * 0.5, H * 0.5);
      if (roll) c.rotate(roll);
      c.scale(s, s);
      c.translate(-panX, -panY);
    },
    endLayer(c) {
      c.restore();
    },
    project(wx, wy, z = 1.0) {
      const layerZoom = 1 + (effZoom - 1) * (0.35 + 0.65 * z);
      const s = baseScale * layerZoom;
      const panX = lerp(960, effCx, z);
      const panY = lerp(540, effCy, z);
      return {
        x: W * 0.5 + (wx - panX) * s,
        y: H * 0.5 + (wy - panY) * s,
        scale: s,
      };
    },
  };
}

// Helper to draw subtle foreground depth-hook 300gsm cut-paper framing foliage (z = 1.28)
function drawForegroundDepthHook(ctx, time, mode = 'bay') {
  ctx.save();
  if (mode === 'bay') {
    ctx.shadowColor = 'rgba(2, 8, 16, 0.62)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 6;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#081826';
    ctx.strokeStyle = 'rgba(235, 227, 208, 0.36)';
    ctx.lineWidth = 3.2;
    for (let i = 0; i < 6; i++) {
      const sway = Math.sin(time * 1.8 + i * 0.9) * 14;
      const bx = -40 + i * 44;
      ctx.beginPath();
      ctx.moveTo(bx - 8, 1140);
      ctx.quadraticCurveTo(bx + sway, 980, bx + 18 + sway * 1.4, 900 + (i % 3) * 35);
      ctx.quadraticCurveTo(bx + 10, 990, bx + 14, 1140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    for (let i = 0; i < 5; i++) {
      const sway = Math.sin(time * 1.6 + i * 1.2 + 2) * 16;
      const bx = 1760 + i * 42;
      ctx.beginPath();
      ctx.moveTo(bx - 10, 1140);
      ctx.quadraticCurveTo(bx + sway, 990, bx - 16 + sway * 1.3, 920 + (i % 2) * 40);
      ctx.quadraticCurveTo(bx + 6, 1000, bx + 12, 1140);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ============================================================================
// MAIN DETERMINISTIC FRAME RENDERER (10 Shots + Telemetry for QA)
// ============================================================================
let lastTelemetry = null;

function renderFrame(t) {
  const time = clamp(t, 0, DURATION);
  const dt = 1 / 30;
  const shot = shotAt(time);
  const localT = time - shot.start;
  const shotDur = Math.max(0.01, shot.end - shot.start);
  const u = clamp(localT / shotDur);
  const sp = getSpeechState(time);

  const telemetry = {
    time: +time.toFixed(3),
    shotId: shot.id,
    shotIndex: shot.index,
    width: CANVAS_W,
    height: CANVAS_H,
    aspect: CANVAS_H > CANVAS_W ? '9:16' : '16:9',
    actors: [],
    dialoguePairs: [],
    cards: [],
    rule180: null,
    papercraft: {
      paper_cutout_edge: true,
      per_layer_paper_grain: true,
      depth_scaled_shadow: true,
      popup_hinge: true,
      paper_rim_light: true,
    },
  };

  ctx.save();
  ctx.fillStyle = PALETTE.midnightInk;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  let irisProgress = 0;
  let irisFocus = { x: CANVAS_W * 0.5, y: CANVAS_H * 0.55 };

  // ==========================================================================
  // SHOT 1: Establishing Aerial -> Crane Down (dynamically synced to L01–L02)
  // ==========================================================================
  if (shot.id === 'shot_01_establishing') {
    const l02s = LINES_BY_ID.L02 ? LINES_BY_ID.L02.start : shot.end * 0.50;
    const craneU = easeInOutCubic(invLerp(0.0, l02s, time));
    const pushU = easeInOutCubic(invLerp(l02s, shot.end - 0.3, time));
    const dusk = lerp(0.88, 0.12, easeInOutCubic(invLerp(0.5, shot.end - 0.8, time)));
    const lampOn = easeInOutCubic(invLerp(l02s + 0.3, l02s + 2.8, time));
    const beamAng = lerp(-0.18, 0.16, Math.sin(time * 0.55) * 0.5 + 0.5);

    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(960, 740, craneU * 0.55 + pushU * 0.45),
      cy: lerp(340, 520, craneU) + lerp(0, -18, pushU),
      zoom: lerp(0.92, 1.06, craneU) + lerp(0, 0.24, pushU),
      // 9:16 centers nicely on lighthouse & bay
      vCx: lerp(620, 560, craneU * 0.5 + pushU * 0.5),
      vCy: lerp(420, 520, craneU),
      vZoom: lerp(0.95, 1.18, craneU * 0.5 + pushU * 0.5),
      time,
      driftAmp: 3.5,
    });

    // Pop-up storybook unfolding progression at opening of the film (0.0 -> 1.85s)!
    const bayPop = invLerp(0.0, 1.25, time);
    const wavePop = invLerp(0.08, 1.55, time);
    const towerPop = invLerp(0.25, 1.85, time);

    // Sky & Stars (Per-layer cotton paper sheet)
    cam.beginLayer(ctx, 0.10);
    drawSky(ctx, time, { duskAmount: dusk, stormAmount: 0, paperPat });
    cam.endLayer(ctx);

    // Distant Islands & Origami Sailboat (Pop-up cardstock sheet)
    cam.beginLayer(ctx, 0.30);
    drawDistantBay(ctx, time, { stormAmount: 0, paperPat, popupOpen: bayPop });
    cam.endLayer(ctx);

    // Back layered cardstock ocean waves
    cam.beginLayer(ctx, 0.58);
    drawOceanWaves(ctx, time, { baseY: 685, beamReflect: lampOn * 0.9, beamX: 1180, layers: [0, 1], paperPat, popupOpen: wavePop });
    cam.endLayer(ctx);

    // Hero plane: Star Bay Pop-Up Lighthouse on LEFT (x = 520) + Bơ paper cutout walking on balcony!
    const walkEnd = l02s;
    const walkStart = Math.min(3.8, walkEnd * 0.42);
    const walkU = easeInOutCubic(invLerp(walkStart, walkEnd, time));
    const prevWalkU = easeInOutCubic(invLerp(walkStart, walkEnd, Math.max(0, time - dt)));
    const boX = lerp(476, 562, walkU);
    const prevBoX = lerp(476, 562, prevWalkU);
    const boMotion = resolveActorMotion({
      id: 'bo', x: boX, prevX: prevBoX, dt, surface: 'balcony',
      desiredFacing: 'right', grounded: true, time,
    });

    cam.beginLayer(ctx, 1.0);
    drawLighthouseAndCliff(ctx, time, {
      baseX: 520, baseY: 760, scale: 1.0, lampOn, beamAngleRad: beamAng, beamIntensity: 1.0,
      paperPat, popupOpen: towerPop,
    });
    if (towerPop > 0.45) {
      drawPapercraftOtter(ctx, {
        x: boMotion.x, y: boMotion.y, groundY: boMotion.groundY,
        scale: 0.52, facing: boMotion.facing, time,
        walkDist: Math.max(0, boX - 476), speed: boMotion.vx,
        emotion: lampOn > 0.5 ? 'joy' : 'calm',
        pose: Math.abs(boMotion.vx) > 3 ? 'walk' : 'hold_lantern',
        lanternGlow: 0.7 + lampOn * 0.3,
        rimColor: PALETTE.honeyGold, rimAlpha: 0.32 + lampOn * 0.55,
        windStrength: 0.2,
      }, { lightDir: [-0.4, -0.9], zDelta: 0.26, hingeY: boMotion.groundY, hingeOpen: invLerp(0.45, 1.0, towerPop) });
    }
    cam.endLayer(ctx);

    // Front cardstock ocean waves & Foreground Depth Hook
    cam.beginLayer(ctx, 1.12);
    drawOceanWaves(ctx, time, { baseY: 685, beamReflect: lampOn * 0.85, beamX: 1260, layers: [2, 3], paperPat, popupOpen: wavePop });
    cam.endLayer(ctx);

    cam.renderLayer(1.28, 3.2, (c) => {
      drawForegroundDepthHook(c, time, 'bay');
    });

    // Record telemetry
    const pBo = cam.project(boMotion.x, boMotion.y - 35, 1.0);
    telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
    telemetry.rule180 = { lighthouseX: 520, oceanCenterX: 1320, valid: 520 < 1320 };

    // Screen-space Hanging 3D Papercraft Intro Card
    const card = drawIntroTitleCard(ctx, CANVAS_W, CANVAS_H, time, paperPat);
    if (card) telemetry.cards.push(card);
  }

  // ==========================================================================
  // SHOT 2: Medium Shot -> Whip-Tilt & Camera Shake (dynamically synced to L03)
  // ==========================================================================
  else if (shot.id === 'shot_02_gust_blackout') {
    const gustProg = invLerp(shot.start + shotDur * 0.18, shot.start + shotDur * 0.84, time);
    const blackoutT = shot.start + shotDur * 0.54;
    const lampOn = time < blackoutT
      ? clamp(1 - invLerp(shot.start + shotDur * 0.35, blackoutT, time) * 0.65 + Math.sin(time * 42) * 0.22 * invLerp(shot.start + shotDur * 0.32, blackoutT, time), 0.15, 1)
      : 0.0;
    const storm = easeInOutCubic(invLerp(shot.start + 0.4, shot.start + shotDur * 0.80, time));
    const shakeElapsed = time - (blackoutT - 0.3);
    const shakeDecay = shakeElapsed > 0 ? Math.exp(-shakeElapsed * 2.8) * 16 : 0;
    const shakeX = Math.sin(time * 54) * shakeDecay;
    const shakeY = Math.cos(time * 47) * shakeDecay * 0.7;
    const whipTilt = Math.sin(clamp(gustProg, 0, 1) * Math.PI) * -0.028;

    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(590, 520, easeOutCubic(u)),
      cy: lerp(475, 455, easeOutCubic(u)),
      zoom: lerp(1.52, 1.72, easeInOutCubic(u)),
      vCx: 545,
      vCy: 465,
      vZoom: lerp(1.38, 1.56, easeInOutCubic(u)),
      roll: whipTilt,
      shakeX,
      shakeY,
      time,
      driftAmp: 5.5,
    });

    cam.beginLayer(ctx, 0.15);
    drawSky(ctx, time, { duskAmount: 0.06, stormAmount: storm, paperPat });
    cam.endLayer(ctx);

    cam.beginLayer(ctx, 0.45);
    drawDistantBay(ctx, time, { stormAmount: storm, paperPat });
    drawOceanWaves(ctx, time, { baseY: 690, beamReflect: lampOn * 0.7, beamX: 1120, stormAmount: storm, layers: [0, 1], paperPat });
    cam.endLayer(ctx);

    const boMotion = resolveActorMotion({
      id: 'bo', x: 562, prevX: 562, dt, surface: 'balcony',
      desiredFacing: 'right', grounded: true, time,
    });

    cam.beginLayer(ctx, 1.0);
    drawLighthouseAndCliff(ctx, time, {
      baseX: 520, baseY: 760, scale: 1.0, lampOn,
      beamAngleRad: 0.06, beamIntensity: lampOn, stormAmount: storm, paperPat,
    });
    drawPapercraftOtter(ctx, {
      x: boMotion.x, y: boMotion.y, groundY: boMotion.groundY,
      scale: 0.56, facing: boMotion.facing, time,
      emotion: time > blackoutT - 0.2 ? 'shock' : 'worried',
      pose: time > blackoutT - 0.2 ? 'panicked' : 'idle',
      leanRad: -0.14 * storm,
      windStrength: 0.35 + storm * 0.95,
      rimColor: lampOn > 0.1 ? PALETTE.honeyGold : PALETTE.fireflyCyan,
      rimAlpha: lampOn > 0.1 ? 0.65 : 0.32,
    }, { lightDir: [-0.3, -0.95], zDelta: 0.25 });
    cam.endLayer(ctx);

    // Sweeping silky wind ribbons + rolling dense sea fog
    cam.beginLayer(ctx, 1.15);
    drawWindRibbons(ctx, time, gustProg);
    drawFogLayers(ctx, time, 0.25 + storm * 0.65, 115);
    cam.endLayer(ctx);

    const pBo = cam.project(boMotion.x, boMotion.y - 35, 1.0);
    telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
    telemetry.rule180 = { lighthouseX: 520, oceanCenterX: 1320, valid: true };
  }

  // ==========================================================================
  // SHOT 3: Close-Up Reaction on Bơ with Shallow DoF (28.20s -> 33.75s)
  // ==========================================================================
  else if (shot.id === 'shot_03_bo_reaction') {
    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(880, 935, easeInOutCubic(u)),
      cy: lerp(615, 600, easeInOutCubic(u)),
      zoom: lerp(1.18, 1.32, easeOutCubic(u)),
      vCx: 910,
      vCy: 590,
      vZoom: lerp(1.25, 1.38, easeOutCubic(u)),
      time,
      driftAmp: 4.0,
    });

    // Heavily blurred misty night ocean & lighthouse background (Fast Quarter-Res Optical DoF!)
    cam.renderLayer(0.25, 8.0, (c) => {
      drawSky(c, time, { duskAmount: 0.0, stormAmount: 0.85, paperPat: dofPaperPat });
      drawOceanWaves(c, time, { baseY: 660, beamReflect: 0, stormAmount: 0.9, layers: [0, 1, 2], paperPat: dofPaperPat });
      drawFogLayers(c, time, 0.85, 65);
    });

    // Blurred architectural lighthouse pillar on far left edge
    cam.renderLayer(0.72, 4.5, (c) => {
      c.fillStyle = '#253C4E';
      c.fillRect(180, -100, 320, 1280);
      c.fillStyle = PALETTE.coralDark;
      c.fillRect(180, 220, 320, 210);
      c.strokeStyle = '#192A3A';
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(420, 745);
      c.lineTo(1880, 745);
      c.stroke();
      for (let rx = 480; rx <= 1840; rx += 110) {
        c.beginPath();
        c.moveTo(rx, 745);
        c.lineTo(rx, 920);
        c.stroke();
      }
      c.fillStyle = '#243748';
      c.fillRect(160, 845, 1780, 300);
    });

    // Bơ close-up! Startled backstep (allowBackstep: true) at shot entry, looking RIGHT toward the sea!
    const stepU = easeOutCubic(invLerp(0.05, 0.75, localT));
    const prevStepU = easeOutCubic(invLerp(0.05, 0.75, Math.max(0, localT - dt)));
    const boX = lerp(940, 892, stepU);
    const prevBoX = lerp(940, 892, prevStepU);
    const boMotion = resolveActorMotion({
      id: 'bo', x: boX, prevX: prevBoX, dt, surface: 'hammock_room', // floor at y=845 matching closeup deck!
      desiredFacing: 'right', allowBackstep: true, grounded: true, time,
    });

    cam.beginLayer(ctx, 1.0);
    const spBo = sp.bySpeaker.bo;
    drawPapercraftOtter(ctx, {
      x: boMotion.x, y: boMotion.y, groundY: boMotion.groundY,
      scale: 2.65, facing: boMotion.facing, time,
      walkDist: Math.abs(940 - boX), speed: Math.abs(boMotion.vx) > 2 ? boMotion.vx : 0,
      emotion: u < 0.48 ? 'shock' : 'worried',
      pose: u < 0.55 ? 'panicked' : 'idle',
      mouthCue: spBo.mouthCue, rms: spBo.rms,
      lookX: 0.65, lookY: -0.05,
      windStrength: 0.72,
      rimColor: PALETTE.fireflyCyan, rimAlpha: 0.52,
    }, { lightDir: [0.65, -0.76], zDelta: 0.50 });
    cam.endLayer(ctx);

    // Drifting translucent foreground mist wisps
    cam.renderLayer(1.25, 3.0, (c) => {
      drawFogLayers(c, time, 0.42, 80);
    });

    const pBo = cam.project(boMotion.x, boMotion.y - 180, 1.0);
    telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
    telemetry.rule180 = { lighthouseX: 340, oceanCenterX: 1480, valid: true };
  }

  // ==========================================================================
  // SHOT 4: Wide Ocean -> Slow Dolly-In on Cá Voi Con in Fog (33.75s -> 43.25s)
  // ==========================================================================
  else if (shot.id === 'shot_04_whale_fog') {
    // Cá Voi Con swims smoothly along curved path left-to-right (vx >= 0 -> facing 'right', ZERO moonwalk!)
    const swimU = easeInOutCubic(invLerp(0.2, 6.2, localT));
    const prevSwimU = easeInOutCubic(invLerp(0.2, 6.2, Math.max(0, localT - dt)));
    const wx = lerp(930, 1260, swimU);
    const prevWx = lerp(930, 1260, prevSwimU);
    const waveY = getGroundY(wx, 'ocean_surface', time);
    const swimBob = Math.sin(time * 1.9) * 14;
    const wy = waveY - 12 + swimBob;
    const prevWy = getGroundY(prevWx, 'ocean_surface', time - dt) - 12 + Math.sin((time - dt) * 1.9) * 14;
    const vx = (wx - prevWx) / dt;
    const vy = (wy - prevWy) / dt;
    const pitch = clamp(Math.atan2(vy, Math.max(60, Math.abs(vx) + 90)), -0.22, 0.22);

    const xanhMotion = resolveActorMotion({
      id: 'xanh', x: wx, prevX: prevWx, dt, surface: 'ocean_surface',
      jumpHeight: Math.max(0, waveY - wy), desiredFacing: 'right', grounded: false, time,
    });

    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(1080, 1230, easeInOutCubic(u)),
      cy: lerp(620, 660, easeInOutCubic(u)),
      zoom: lerp(0.96, 1.24, easeInOutCubic(u)),
      vCx: lerp(1080, 1255, easeInOutCubic(u)),
      vCy: lerp(635, 665, easeInOutCubic(u)),
      vZoom: lerp(1.12, 1.38, easeInOutCubic(u)),
      time,
      driftAmp: 4.5,
    });

    cam.beginLayer(ctx, 0.12);
    drawSky(ctx, time, { duskAmount: 0.0, stormAmount: 0.88, paperPat });
    cam.endLayer(ctx);

    // Distant darkened lighthouse silhouette on far LEFT (preserves 180-degree spatial map!)
    cam.renderLayer(0.32, 2.2, (c) => {
      drawDistantBay(c, time, { stormAmount: 0.85, paperPat: dofPaperPat });
      drawLighthouseAndCliff(c, time, {
        baseX: 250, baseY: 700, scale: 0.44, lampOn: 0.0, stormAmount: 0.9, drawBeam: false, paperPat: dofPaperPat,
      });
    });

    cam.beginLayer(ctx, 0.65);
    drawOceanWaves(ctx, time, { baseY: 675, beamReflect: 0, stormAmount: 0.72, layers: [0, 1], paperPat });
    drawFogLayers(ctx, time, 0.55, 42);
    cam.endLayer(ctx);

    // Hero plane: Cá Voi Con (Xanh) 300gsm paper cutout + expanding cyan sonar call rings!
    cam.beginLayer(ctx, 1.0);
    const spXanh = sp.bySpeaker.xanh;
    if (spXanh.speaking || localT > 0.25) {
      ctx.save();
      for (let r = 0; r < 3; r++) {
        const rp = ((time * 0.65 + r * 0.33) % 1);
        const rad = 52 + rp * 260;
        const ra = (1 - rp) * (0.22 + spXanh.rms * 0.35);
        ctx.strokeStyle = `rgba(124, 232, 255, ${ra.toFixed(3)})`;
        ctx.lineWidth = 3.2 * (1 - rp * 0.5);
        ctx.beginPath();
        ctx.ellipse(wx + 75, wy - 10, rad, rad * 0.55, -0.1, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.restore();
    }
    drawPapercraftWhale(ctx, {
      x: wx, y: wy, scale: 1.25, facing: xanhMotion.facing,
      pitchRad: pitch, time, isMother: false, emotion: 'worried',
      mouthCue: spXanh.mouthCue, rms: spXanh.rms, swimSpeed: 0.85,
      rimColor: PALETTE.fireflyCyan, rimAlpha: 0.42,
    }, { lightDir: [0.55, -0.82], zDelta: 0.38 });
    cam.endLayer(ctx);

    // Foreground cardstock waves & mist partially cradling the little whale
    cam.beginLayer(ctx, 1.15);
    drawOceanWaves(ctx, time, { baseY: 675, beamReflect: 0, stormAmount: 0.65, layers: [2, 3], paperPat });
    drawFogLayers(ctx, time, 0.58, 56);
    cam.endLayer(ctx);

    const pX = cam.project(wx, wy, 1.0);
    telemetry.actors.push({ ...xanhMotion, baseFacing: RIG_META.xanh.baseFacing, screenX: pX.x, screenY: pX.y });
    telemetry.rule180 = { lighthouseX: 250, whaleX: wx, valid: 250 < wx };
  }

  // ==========================================================================
  // SHOT 5: Over-the-Shoulder / Two-Shot Balcony Dialogue (dynamically synced to L06–L08)
  // ==========================================================================
  else if (shot.id === 'shot_05_gull_ots') {
    const l06 = LINES_BY_ID.L06;
    const l07 = LINES_BY_ID.L07;
    const l08 = LINES_BY_ID.L08;
    const landStart = shot.start + 0.15;
    const landEnd = l06 ? Math.min(l06.end - 0.25, landStart + 3.6) : shot.start + 3.5;
    const flyU = easeOutCubic(invLerp(landStart, landEnd, time));
    const prevFlyU = easeOutCubic(invLerp(landStart, landEnd, Math.max(landStart, time - dt)));
    const isFlying = time < landEnd;

    // Bác Hải Âu swoops in from far RIGHT (1860 -> 1175) onto balcony rail (strictly vx <= 0 => facing 'left'!)
    const gioX = isFlying ? lerp(1880, 1175, flyU) : 1175;
    const prevGioX = isFlying ? lerp(1880, 1175, prevFlyU) : 1175;
    const railY = getGroundY(1175, 'balcony_rail', time); // 456 (scaled balcony plane below -> mapped at y=690)
    // Dedicated enlarged balcony coordinate system for crisp Two-Shot:
    // Balcony deck at y = 760 ('lantern_room' height), Balcony rail top at y = 665!
    const deckY = getGroundY(740, 'lantern_room'); // 760
    const railTopY = 665;
    const arcHeight = isFlying ? Math.pow(1 - flyU, 1.65) * 340 + Math.sin(flyU * Math.PI) * 55 : 0;
    const gioY = railTopY - arcHeight;
    const landingElapsed = Math.max(0, time - landEnd);
    const landingSquash = !isFlying && landingElapsed < 0.75
      ? Math.exp(-landingElapsed * 7.0) * Math.sin(landingElapsed * 14.0) * 0.75
      : 0;
    const wingFold = isFlying
      ? clamp(invLerp(0.84, 1.0, flyU) * 0.35, 0, 0.35)
      : clamp(0.35 + easeOutCubic(invLerp(0, 0.55, landingElapsed)) * 0.65, 0, 1);

    // Bơ stands on LEFT at x = 740, facing RIGHT toward Bác Hải Âu (Eye-Line Match!)
    // On L08, Bơ dips slightly in anticipation then pumps fist with determination!
    const detStart = l08 ? l08.start - 0.22 : shot.end - 4.0;
    const detT = time - detStart;
    let boJump = 0;
    let boSqX = 1, boSqY = 1;
    if (detT > 0 && detT < 0.85) {
      const ant = anticipationEase(detT / 0.85, 0.16);
      if (ant < 0) {
        boSqY = 1 + ant;
        boSqX = 1 - ant * 0.6;
      } else {
        boJump = Math.sin(clamp((detT - 0.16) / 0.45, 0, 1) * Math.PI) * 26;
        boSqY = 1 + Math.sin(clamp((detT - 0.16) / 0.45, 0, 1) * Math.PI) * 0.08;
        boSqX = 1 / Math.sqrt(boSqY);
      }
    }

    const boMotion = resolveActorMotion({
      id: 'bo', x: 740, prevX: 740, dt, surface: 'lantern_room',
      jumpHeight: boJump, desiredFacing: 'right', eyePartnerX: gioX, grounded: true, time,
    });
    const gioMotion = {
      id: 'gio',
      x: gioX,
      y: gioY,
      groundY: railTopY,
      vx: (gioX - prevGioX) / dt,
      facing: 'left', // strictly facing left while flying left AND while conversing with Bơ on left!
      allowBackstep: false,
      eyePartnerX: 740,
      grounded: !isFlying,
      jumpHeight: arcHeight,
      footGapPx: !isFlying ? Math.abs(gioY - railTopY) : 0,
    };

    // Smart camera focus: pans smoothly to follow speaking character while keeping BOTH Bơ & Bác Hải Âu cleanly inside 9:16!
    const gullStart = l07 ? l07.start - 0.45 : landEnd + 0.5;
    const gullEnd = l07 ? l07.end - 0.15 : detStart - 0.4;
    const focusGull = easeInOutCubic(invLerp(gullStart, gullStart + 0.9, time)) * (1 - easeInOutCubic(invLerp(gullEnd, gullEnd + 0.85, time)));
    const focusBo = easeInOutCubic(invLerp(gullEnd, gullEnd + 0.95, time));
    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: 960 + focusGull * 75 - focusBo * 70,
      cy: 590 - focusBo * 10,
      zoom: lerp(1.04, 1.14, focusGull * 0.6 + focusBo * 0.8),
      // On 9:16, frame both Bo (740) and Gull (1175) comfortably with zero edge clipping!
      vCx: 955 + focusGull * 55 - focusBo * 65,
      vCy: 595,
      vZoom: lerp(0.92, 0.98, Math.max(focusGull, focusBo)),
      time,
      driftAmp: 3.8,
    });

    // Background foggy Star Bay night sky & waves (Fast Quarter-Res Optical DoF)
    cam.renderLayer(0.22, 4.5, (c) => {
      drawSky(c, time, { duskAmount: 0.0, stormAmount: 0.78, paperPat: dofPaperPat });
      drawDistantBay(c, time, { stormAmount: 0.8, paperPat: dofPaperPat });
      drawOceanWaves(c, time, { baseY: 690, beamReflect: 0, stormAmount: 0.75, layers: [0, 1, 2], paperPat: dofPaperPat });
      drawFogLayers(c, time, 0.65, 50);
    });

    // Enlarged Lighthouse Balcony Architecture (300gsm Textured Cardstock Wall & Cantilevered Deck)
    cam.beginLayer(ctx, 1.0);
    const twGrad = ctx.createLinearGradient(120, 0, 530, 0);
    twGrad.addColorStop(0, '#BFB6A6');
    twGrad.addColorStop(0.55, PALETTE.ivory);
    twGrad.addColorStop(1, '#CFC5B3');
    ctx.fillStyle = twGrad;
    ctx.fillRect(100, -100, 430, 1280);
    ctx.fillStyle = PALETTE.coralRed;
    ctx.fillRect(100, 505, 430, 265);
    applyLayerPaperGrain(ctx, paperPat, 100, -100, 430, 1280, 0.26, 'multiply');
    // Crisp 300gsm cream cardstock vertical edge along right face of tower wall
    ctx.strokeStyle = '#F6EFE0';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(530, -100);
    ctx.lineTo(530, 1180);
    ctx.stroke();
    // Subtle masonry lines
    ctx.strokeStyle = 'rgba(26, 36, 48, 0.14)';
    ctx.lineWidth = 2;
    for (let my = 40; my < 1050; my += 48) {
      ctx.beginPath();
      ctx.moveTo(100, my);
      ctx.lineTo(530, my);
      ctx.stroke();
    }
    // Arched brass-framed lantern room glass door on left wall
    ctx.fillStyle = '#183044';
    ctx.beginPath();
    ctx.roundRect(200, 155, 250, 320, [125, 125, 6, 6]);
    ctx.fill();
    ctx.strokeStyle = PALETTE.bronzeMid;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(180, 220, 240, 0.18)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(325, 155);
    ctx.lineTo(325, 475);
    ctx.moveTo(200, 325);
    ctx.lineTo(450, 325);
    ctx.stroke();

    // Cantilevered Balcony Deck with warm wood planks + stone corbel brackets (full 9:16 bottom bleed!)
    const deckGrad = ctx.createLinearGradient(0, deckY, 0, deckY + 620);
    deckGrad.addColorStop(0, '#3D5264');
    deckGrad.addColorStop(0.14, '#283B4C');
    deckGrad.addColorStop(1, '#0F1C28');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(460, deckY, 1520, 1180);
    // Warm timber balcony top decking at EXACT deckY = 760
    ctx.fillStyle = '#5D4433';
    ctx.fillRect(460, deckY, 1520, 18);
    ctx.fillStyle = 'rgba(255, 224, 175, 0.14)';
    ctx.fillRect(460, deckY, 1520, 4);
    // Decorative stone corbel brackets under balcony slab
    ctx.fillStyle = '#1D2F3F';
    for (let cx = 560; cx <= 1780; cx += 240) {
      ctx.beginPath();
      ctx.moveTo(cx - 26, deckY + 46);
      ctx.lineTo(cx + 26, deckY + 46);
      ctx.quadraticCurveTo(cx + 12, deckY + 125, cx - 18, deckY + 140);
      ctx.closePath();
      ctx.fill();
    }

    // Ornate iron railing at EXACT railTopY = 665 (continuous to right edge!)
    ctx.strokeStyle = '#152635';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(490, railTopY);
    ctx.lineTo(1960, railTopY);
    ctx.stroke();
    ctx.strokeStyle = '#2B4459';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(490, railTopY - 3);
    ctx.lineTo(1960, railTopY - 3);
    ctx.stroke();
    ctx.strokeStyle = '#192C3D';
    ctx.lineWidth = 6;
    for (let rx = 540; rx <= 1920; rx += 92) {
      ctx.beginPath();
      ctx.moveTo(rx, railTopY);
      ctx.lineTo(rx, deckY);
      ctx.stroke();
      ctx.fillStyle = PALETTE.bronzeMid;
      ctx.beginPath();
      ctx.arc(rx, railTopY - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Bơ on LEFT (facing RIGHT) — 300gsm hand-cut papercraft character!
    const spBo = sp.bySpeaker.bo;
    drawPapercraftOtter(ctx, {
      x: boMotion.x, y: boMotion.y, groundY: boMotion.groundY,
      scale: 1.72, facing: boMotion.facing, time,
      jumpHeight: boMotion.jumpHeight, squashX: boSqX, squashY: boSqY,
      emotion: time > detStart - 0.1 ? 'determined' : 'worried',
      pose: time > detStart ? 'determined' : 'idle',
      mouthCue: spBo.mouthCue, rms: spBo.rms,
      lookX: 0.75, lookY: isFlying ? -0.45 : -0.1,
      windStrength: 0.45,
      rimColor: PALETTE.fireflyCyan, rimAlpha: 0.36,
    }, { lightDir: [0.65, -0.76], zDelta: 0.40 });

    // Draw Bác Hải Âu on RIGHT (facing LEFT) — 300gsm hand-cut papercraft character!
    const spGio = sp.bySpeaker.gio;
    drawPapercraftSeagull(ctx, {
      x: gioMotion.x, y: gioMotion.y, groundY: gioMotion.groundY,
      scale: 1.65, facing: gioMotion.facing, time,
      flying: isFlying,
      wingPhase: time * (isFlying ? 11.5 : 4.0),
      wingFold,
      landingSquash: Math.max(0, landingSquash),
      pitchRad: isFlying ? lerp(-0.18, 0.24, flyU) : 0,
      mouthCue: spGio.mouthCue, rms: spGio.rms,
      emotion: spGio.speaking ? 'urgent' : 'warm',
      rimColor: PALETTE.fireflyCyan, rimAlpha: 0.34,
    }, { lightDir: [0.65, -0.76], zDelta: isFlying ? 0.65 : 0.40 });
    cam.endLayer(ctx);

    const pBo = cam.project(boMotion.x, boMotion.y - 105, 1.0);
    const pGio = cam.project(gioMotion.x, gioMotion.y - 60, 1.0);
    telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
    telemetry.actors.push({ ...gioMotion, baseFacing: RIG_META.gio.baseFacing, screenX: pGio.x, screenY: pGio.y });
    telemetry.dialoguePairs.push({
      leftId: 'bo', leftX: boMotion.x, leftFacing: boMotion.facing,
      rightId: 'gio', rightX: gioMotion.x, rightFacing: gioMotion.facing,
    });
    telemetry.rule180 = { lighthouseX: 330, oceanCenterX: 1550, valid: true };
  }

  // ==========================================================================
  // SHOT 6: Dynamic Tracking Shot + Spiral Staircase Cutaway (60.30s -> 70.00s)
  // ==========================================================================
  else if (shot.id === 'shot_06_spiral_climb') {
    // Bơ sprints briskly up the wooden spiral ramp with ZERO foot sliding!
    const climbU = easeInOutCubic(invLerp(0.15, shotDur - 0.35, localT));
    const prevClimbU = easeInOutCubic(invLerp(0.15, shotDur - 0.35, Math.max(0, localT - dt)));
    const boX = lerp(635, 1245, climbU);
    const prevBoX = lerp(635, 1245, prevClimbU);
    const boMotion = resolveActorMotion({
      id: 'bo', x: boX, prevX: prevBoX, dt, surface: 'spiral_stairs',
      desiredFacing: 'right', grounded: true, time,
    });
    // Exact distance walked along the angled stair slope (dx^2 + dy^2) so planted foot NEVER slides!
    const startY = getGroundY(635, 'spiral_stairs');
    const walkSlopeDist = Math.hypot(boMotion.x - 635, boMotion.y - startY);
    const slopeSpeed = Math.hypot(boMotion.vx, (boMotion.y - getGroundY(prevBoX, 'spiral_stairs')) / dt);

    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(830, 1100, climbU),
      cy: lerp(690, 415, climbU),
      zoom: lerp(1.16, 1.32, climbU),
      vCx: clamp(boMotion.x + 25, 680, 1240),
      vCy: boMotion.y - 75,
      vZoom: 1.48,
      time,
      driftAmp: 3.0,
    });

    cam.beginLayer(ctx, 1.0);
    drawSpiralStairCutaway(ctx, time, boMotion.x, boMotion.y, paperPat);
    drawPapercraftOtter(ctx, {
      x: boMotion.x, y: boMotion.y, groundY: boMotion.groundY,
      scale: 1.42, facing: boMotion.facing, time,
      walkDist: walkSlopeDist, speed: slopeSpeed,
      leanRad: 0.16,
      emotion: 'determined',
      pose: 'hold_lantern',
      lanternGlow: 0.95,
      windStrength: 0.35,
      rimColor: PALETTE.honeyGold, rimAlpha: 0.65,
    }, { lightDir: [0.5, -0.86], zDelta: 0.35 });
    cam.endLayer(ctx);

    // Motion Graphic Spiral Wipe at entry of Shot 6!
    if (localT < 0.72) {
      drawSpiralTransitionWipe(ctx, CANVAS_W, CANVAS_H, localT / 0.72);
    }

    const pBo = cam.project(boMotion.x, boMotion.y - 80, 1.0);
    telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
  }

  // ==========================================================================
  // SHOT 7: Extreme Close-Up Insert (Wet Match) + True Rack Focus -> Fireflies (synced to L09b–L11)
  // ==========================================================================
  else if (shot.id === 'shot_07_ecu_match_fireflies') {
    const l10 = LINES_BY_ID.L10;
    const l11 = LINES_BY_ID.L11;
    const rackStart = l10 ? l10.start + l10.duration * 0.22 : shot.start + shotDur * 0.30;
    const rackEnd = l10 ? l10.start + l10.duration * 0.68 : shot.start + shotDur * 0.54;
    const revealStart = l11 ? l11.start - 0.85 : shot.end - 4.0;
    const revealEnd = l11 ? l11.start + 0.15 : shot.end - 3.0;
    const rackU = easeInOutCubic(invLerp(rackStart, rackEnd, time));
    const revealBoU = easeInOutCubic(invLerp(revealStart, revealEnd, time));
    const strikeProg = invLerp(shot.start + 0.2, rackStart, time);

    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: lerp(960, 990, rackU),
      cy: lerp(560, 500, rackU),
      zoom: lerp(1.06, 1.15, rackU),
      vCx: lerp(930, 960, rackU),
      vCy: lerp(580, 535, rackU),
      vZoom: lerp(1.16, 1.24, revealBoU),
      time,
      driftAmp: 2.8,
    });

    const bgBlur = lerp(9.0, 0.0, rackU);
    cam.renderLayer(0.55, bgBlur, (c) => {
      const pUse = bgBlur > 0.35 ? dofPaperPat : paperPat;
      drawSky(c, time, { duskAmount: 0.0, stormAmount: 0.25, paperPat: pUse });
      drawOceanWaves(c, time, { baseY: 750, beamReflect: 0, stormAmount: 0.3, layers: [0, 1], paperPat: pUse });
      drawFireflies(c, time, {
        alpha: lerp(0.55, 1.0, rackU),
        count: 52,
        targetX: revealBoU > 0.2 ? 960 : null,
        targetY: revealBoU > 0.2 ? 520 : null,
        pull: easeInOutCubic(invLerp(revealEnd + 0.6, shot.end, time)) * 0.55,
      });
    });

    // Midground: Brass lantern window frame with moisture droplets
    cam.renderLayer(0.88, lerp(3.5, 0.0, rackU), (c) => {
      drawLanternWindowFrame(c, time);
    });

    // Foreground Beat 7A-7B: ECU Paws striking wet matchbox (blur racks from 0px -> 8.5px!)
    if (revealBoU < 0.98) {
      const fgBlur = lerp(0.0, 8.5, rackU);
      cam.renderLayer(1.05, fgBlur, (c) => {
        drawEcuMatchHands(c, time, strikeProg, 1 - revealBoU);
      });
    }

    // Beat 7C (80.2s -> 85.4s): Bơ rises cleanly as a 300gsm papercraft cutout lit by cyan firefly rim-light!
    if (revealBoU > 0.02) {
      const boX = 820;
      const boMotion = resolveActorMotion({
        id: 'bo', x: boX, prevX: boX, dt, surface: 'hammock_room',
        desiredFacing: 'right', grounded: true, time,
      });
      const spBo = sp.bySpeaker.bo;
      cam.beginLayer(ctx, 1.0);
      ctx.save();
      ctx.globalAlpha = revealBoU;
      drawPapercraftOtter(ctx, {
        x: boMotion.x, y: boMotion.y + (1 - revealBoU) * 140, groundY: boMotion.groundY,
        scale: 2.35, facing: boMotion.facing, time,
        emotion: time > revealEnd - 0.1 ? 'joy' : 'wonder',
        pose: time > revealEnd - 0.1 ? 'determined' : 'idle',
        mouthCue: spBo.mouthCue, rms: spBo.rms,
        lookX: 0.65, lookY: -0.35,
        windStrength: 0.2,
        rimColor: PALETTE.fireflyCyan, rimAlpha: 0.85,
        drawShadow: false,
      }, { lightDir: [0.75, -0.66], zDelta: 0.45 });
      ctx.restore();
      // Foreground swirling fireflies crossing right in front of Bơ
      drawFireflies(ctx, time, { alpha: 0.9 * revealBoU, count: 18, bounds: { x0: 680, x1: 1620, y0: 220, y1: 680 } });
      cam.endLayer(ctx);

      if (revealBoU > 0.85) {
        const pBo = cam.project(boMotion.x, boMotion.y - 160, 1.0);
        telemetry.actors.push({ ...boMotion, baseFacing: RIG_META.bo.baseFacing, screenX: pBo.x, screenY: pBo.y });
      }
    }
  }

  // ==========================================================================
  // SHOT 8: ECU Meshing Bronze Gears -> Match-Cut Low-Angle Hero Beam Explosion (synced to L12–L13)
  // ==========================================================================
  else if (shot.id === 'shot_08_gears_hero') {
    const l13 = LINES_BY_ID.L13;
    const matchCutTime = l13 ? l13.start - 0.12 : shot.start + shotDur * 0.55;

    if (time < matchCutTime) {
      // Beat 8A: ECU Meshing Bronze Gear Train + Swirling Fireflies igniting golden mirror!
      const gearDur = Math.max(1.0, matchCutTime - shot.start);
      const gearU = invLerp(shot.start, matchCutTime, time);
      const crankProg = invLerp(shot.start + gearDur * 0.25, matchCutTime, time);
      const fireflyCharge = invLerp(shot.start + 0.35, matchCutTime, time);

      const cam = createCamera(CANVAS_W, CANVAS_H, {
        cx: lerp(940, 1010, easeInOutCubic(gearU)),
        cy: lerp(550, 520, easeInOutCubic(gearU)),
        zoom: lerp(1.02, 1.18, easeInOutCubic(gearU)),
        vCx: lerp(880, 1020, easeInOutCubic(gearU)),
        vCy: 550,
        vZoom: lerp(1.05, 1.20, easeInOutCubic(gearU)),
        time,
        driftAmp: 3.0,
      });

      cam.beginLayer(ctx, 1.0);
      drawBronzeGearScene(ctx, time, crankProg, fireflyCharge, paperPat);
      cam.endLayer(ctx);
    } else {
      // Beat 8B: Match-Cut Dramatic Low-Angle Pop-Up Hero Shot + Golden Beam Explosion + Light-Beam Wipe!
      const heroT = time - matchCutTime;
      const heroU = clamp(heroT / (shot.end - matchCutTime), 0, 1);
      const beamPower = easeOutBack(clamp(heroT / 0.65, 0, 1), 1.35);
      const fogClear = 1 - easeOutCubic(clamp((heroT - 0.35) / 3.4, 0, 1));
      const beamSweepAngle = lerp(-0.36, 0.22, easeInOutCubic(heroU));
      const boomShake = Math.exp(-heroT * 3.8) * 14;

      const cam = createCamera(CANVAS_W, CANVAS_H, {
        cx: lerp(780, 960, easeOutCubic(heroU)),
        cy: lerp(560, 535, easeOutCubic(heroU)),
        zoom: lerp(1.18, 0.98, easeOutCubic(heroU)),
        vCx: lerp(650, 740, easeOutCubic(heroU)),
        vCy: 555,
        vZoom: lerp(1.18, 1.02, easeOutCubic(heroU)),
        shakeX: Math.sin(time * 58) * boomShake,
        shakeY: Math.cos(time * 51) * boomShake * 0.7,
        time,
        driftAmp: 3.2,
      });

      cam.beginLayer(ctx, 0.14);
      drawSky(ctx, time, { duskAmount: 0.0, stormAmount: fogClear * 0.6, paperPat });
      cam.endLayer(ctx);

      cam.beginLayer(ctx, 0.42);
      drawDistantBay(ctx, time, { stormAmount: fogClear * 0.5, paperPat });
      drawOceanWaves(ctx, time, { baseY: 775, beamReflect: clamp(beamPower, 0, 1), beamX: 1320, stormAmount: fogClear * 0.4, layers: [0, 1, 2], paperPat });
      cam.endLayer(ctx);

      // Towering Hero Papercraft Lighthouse at Low Angle!
      cam.beginLayer(ctx, 1.0);
      drawLighthouseAndCliff(ctx, time, {
        baseX: 600, baseY: 980, scale: 1.44,
        lampOn: 1.0, beamAngleRad: beamSweepAngle,
        beamIntensity: clamp(beamPower * 1.25, 0, 1.35),
        fireflyCore: 1.0, paperPat,
      });
      // Golden shimmer firefly sparkles radiating from lantern dome!
      drawFireflies(ctx, time, {
        alpha: 0.85, count: 36, goldBlend: 0.75,
        bounds: { x0: 460, x1: 1750, y0: 180, y1: 680 },
      });
      cam.endLayer(ctx);

      // Dissolving fog parting before the golden beam!
      if (fogClear > 0.02) {
        cam.beginLayer(ctx, 1.15);
        drawFogLayers(ctx, time, fogClear * 0.85, 95);
        cam.endLayer(ctx);
      }

      // Dramatic Light-Beam Wipe right across frame at Boom!
      if (heroT < 1.15) {
        drawLightBeamWipe(ctx, CANVAS_W, CANVAS_H, heroT / 1.15);
      }

      telemetry.rule180 = { lighthouseX: 600, oceanCenterX: 1450, valid: true };
    }
  }

  // ==========================================================================
  // SHOT 9: Wide Cinematic Ocean Reunion & Twin Parabolic Whale Breach (synced to L14–L15)
  // ==========================================================================
  else if (shot.id === 'shot_09_whale_reunion') {
    const l15 = LINES_BY_ID.L15;
    const meetTime = l15 ? l15.start + l15.duration * 0.30 : shot.start + shotDur * 0.45;
    const breachStart = l15 ? l15.start + l15.duration * 0.48 : shot.start + shotDur * 0.58;
    const breachDur = Math.min(4.6, Math.max(3.2, (shot.end - breachStart) * 0.72));

    // --- Cá Voi Con (Xanh) & Cá Voi Mẹ Trajectory (Strict Anti-Moonwalk & Eye-Line Match!) ---
    let xanhX, xanhY, xanhPrevX, xanhPrevY, xanhFacing, xanhPitch, xanhSpout = 0;
    let momX, momY, momPrevX, momPrevY, momFacing, momPitch, momSpout = 0;
    let breachSplashElapsed = -1;

    if (time < breachStart) {
      const swimU = easeInOutCubic(invLerp(shot.start + 0.1, meetTime, time));
      const prevSwimU = easeInOutCubic(invLerp(shot.start + 0.1, meetTime, Math.max(shot.start + 0.1, time - dt)));
      xanhX = lerp(700, 1145, swimU);
      xanhPrevX = lerp(700, 1145, prevSwimU);
      xanhY = getGroundY(xanhX, 'ocean_surface', time) - 10 + Math.sin(time * 2.4) * 12;
      xanhPrevY = getGroundY(xanhPrevX, 'ocean_surface', time - dt) - 10 + Math.sin((time - dt) * 2.4) * 12;
      xanhFacing = 'right';
      xanhPitch = clamp(Math.atan2(xanhY - xanhPrevY, Math.max(45, Math.abs(xanhX - xanhPrevX) + 55)), -0.22, 0.22);

      // Mother Whale waits gently at x = 1435 facing LEFT toward Xanh (Eye-Line Match!), then dives smoothly before breach
      const prepDive = easeInOutCubic(invLerp(meetTime + 0.6, breachStart, time));
      momX = 1435;
      momPrevX = 1435;
      momY = getGroundY(momX, 'ocean_surface', time) + 12 + prepDive * 95 + Math.sin(time * 1.5 + 1) * 8;
      momPrevY = momY;
      // Stationary while facing Xanh on left until dive finishes!
      momFacing = time < breachStart - 0.2 ? 'left' : 'right';
      momPitch = prepDive * 0.28;
      // Xanh also dips smoothly just before launching
      xanhY += prepDive * 85;
    } else {
      // Phase B (114.6 -> 121.6s): Twin Gravity-Governed Parabolic Whale Breach!
      const bt = clamp((time - breachStart) / breachDur, 0, 1.35);
      const prevBt = clamp((time - dt - breachStart) / breachDur, 0, 1.35);
      const g = 295; // gravity px/s^2
      const vy0 = 445;

      const evalParabola = (tau, x0, vx, yBase) => {
        const s = clamp(tau, 0, 1.0) * 3.0; // 3.0 seconds airborne arc
        const px = x0 + vx * s;
        const py = yBase - vy0 * s + 0.5 * g * s * s;
        const dy = -vy0 + g * s;
        return { x: px, y: py, pitch: clamp(Math.atan2(dy, vx), -0.68, 0.68) };
      };

      if (bt <= 1.0) {
        const mNow = evalParabola(bt, 1080, 175, 765);
        const mPrev = evalParabola(prevBt, 1080, 175, 765);
        momX = mNow.x; momY = mNow.y; momPrevX = mPrev.x; momPrevY = mPrev.y;
        momFacing = 'right'; momPitch = mNow.pitch;
        momSpout = Math.sin(bt * Math.PI) * 1.15;

        const xNow = evalParabola(clamp((bt - 0.05) / 0.95, 0, 1), 980, 185, 785);
        const xPrev = evalParabola(clamp((prevBt - 0.05) / 0.95, 0, 1), 980, 185, 785);
        xanhX = xNow.x; xanhY = xNow.y; xanhPrevX = xPrev.x; xanhPrevY = xPrev.y;
        xanhFacing = 'right'; xanhPitch = xNow.pitch;
        xanhSpout = Math.sin(clamp((bt - 0.05) / 0.95, 0, 1) * Math.PI) * 1.05;
        breachSplashElapsed = time - breachStart;
      } else {
        // Post-splash joyful side-by-side swimming right
        const postT = time - (breachStart + breachDur);
        momX = 1605 + postT * 36; momPrevX = momX - 36 * dt;
        momY = getGroundY(momX, 'ocean_surface', time) + 8; momPrevY = momY;
        momFacing = 'right'; momPitch = 0.02; momSpout = 0.55;

        xanhX = 1535 + postT * 36; xanhPrevX = xanhX - 36 * dt;
        xanhY = getGroundY(xanhX, 'ocean_surface', time) + 14; xanhPrevY = xanhY;
        xanhFacing = 'right'; xanhPitch = -0.02; xanhSpout = 0.45;
        breachSplashElapsed = time - (breachStart + breachDur);
      }
    }

    const focusX = lerp(xanhX + 120, (xanhX + momX) * 0.5, easeInOutCubic(invLerp(shot.start + 2.5, breachStart, time)));
    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: clamp(focusX * 0.5 + 520, 920, 1280),
      cy: lerp(615, 530, Math.sin(clamp((time - breachStart) / breachDur, 0, 1) * Math.PI)),
      zoom: lerp(1.02, 1.08, easeInOutCubic(u)),
      vCx: clamp(focusX, 740, 1480),
      vCy: lerp(620, 520, Math.sin(clamp((time - breachStart) / breachDur, 0, 1) * Math.PI)),
      vZoom: lerp(1.06, 0.96, Math.sin(clamp((time - breachStart) / breachDur, 0, 1) * Math.PI)),
      time,
      driftAmp: 3.6,
    });

    cam.beginLayer(ctx, 0.14);
    drawSky(ctx, time, { duskAmount: 0.0, stormAmount: 0.0, paperPat });
    cam.endLayer(ctx);

    // Distant radiant Star Bay Papercraft Lighthouse on LEFT shining its warm golden beacon right across the bay!
    cam.beginLayer(ctx, 0.36);
    drawDistantBay(ctx, time, { stormAmount: 0.0, paperPat });
    drawLighthouseAndCliff(ctx, time, {
      baseX: 250, baseY: 710, scale: 0.48, lampOn: 1.0,
      beamAngleRad: 0.14, beamIntensity: 1.25, fireflyCore: 1.0, paperPat,
    });
    cam.endLayer(ctx);

    cam.beginLayer(ctx, 0.72);
    drawOceanWaves(ctx, time, { baseY: 690, beamReflect: 1.0, beamX: focusX, stormAmount: 0.0, layers: [0, 1], paperPat });
    cam.endLayer(ctx);

    // Hero plane: 300gsm Hand-Cut Papercraft Mother Whale + Baby Whale Xanh with warm golden paper rim-light!
    cam.beginLayer(ctx, 1.0);
    const spXanh = sp.bySpeaker.xanh;
    drawPapercraftWhale(ctx, {
      x: momX, y: momY, scale: 1.34, facing: momFacing, pitchRad: momPitch,
      time, isMother: true, emotion: 'joy', swimSpeed: 1.25,
      rimColor: PALETTE.honeyGold, rimAlpha: 0.85, spoutStrength: momSpout,
    }, { lightDir: [-0.82, -0.57], zDelta: 0.44 });
    drawPapercraftWhale(ctx, {
      x: xanhX, y: xanhY, scale: 0.88, facing: xanhFacing, pitchRad: xanhPitch,
      time, isMother: false, emotion: 'joy',
      mouthCue: spXanh.mouthCue, rms: spXanh.rms, swimSpeed: 1.45,
      rimColor: PALETTE.honeyGold, rimAlpha: 0.90, spoutStrength: xanhSpout,
    }, { lightDir: [-0.82, -0.57], zDelta: 0.34 });
    if (breachSplashElapsed >= 0) {
      drawBreachSplash(ctx, 1060, 735, breachSplashElapsed);
      if (time >= breachStart + breachDur - 0.15) {
        drawBreachSplash(ctx, 1560, 735, time - (breachStart + breachDur - 0.15));
      }
    }
    cam.endLayer(ctx);

    cam.beginLayer(ctx, 1.15);
    drawOceanWaves(ctx, time, { baseY: 690, beamReflect: 0.95, beamX: focusX, stormAmount: 0.0, layers: [2, 3], paperPat });
    cam.endLayer(ctx);

    const pX = cam.project(xanhX, xanhY, 1.0);
    const pM = cam.project(momX, momY, 1.0);
    telemetry.actors.push({
      id: 'xanh', x: xanhX, y: xanhY, groundY: getGroundY(xanhX, 'ocean_surface', time),
      vx: (xanhX - xanhPrevX) / dt, facing: xanhFacing, baseFacing: RIG_META.xanh.baseFacing,
      allowBackstep: false, grounded: false, footGapPx: 0, screenX: pX.x, screenY: pX.y,
    });
    telemetry.actors.push({
      id: 'whale_mom', x: momX, y: momY, groundY: getGroundY(momX, 'ocean_surface', time),
      vx: (momX - momPrevX) / dt, facing: momFacing, baseFacing: RIG_META.whale_mom.baseFacing,
      allowBackstep: false, grounded: false, footGapPx: 0, screenX: pM.x, screenY: pM.y,
    });
    if (time < meetTime + 0.5) {
      telemetry.dialoguePairs.push({
        leftId: 'xanh', leftX: xanhX, leftFacing: xanhFacing,
        rightId: 'whale_mom', rightX: momX, rightFacing: momFacing,
      });
    }
    telemetry.rule180 = { lighthouseX: 250, whaleX: xanhX, valid: 250 < xanhX };
  }

  // ==========================================================================
  // SHOT 10: Cozy Hammock Bedtime Ending + Question Card + Iris-Out (synced to L16–L17)
  // ==========================================================================
  else {
    const l17 = LINES_BY_ID.L17;
    const pullU = easeInOutCubic(invLerp(shot.start, l17 ? l17.start + 1.0 : shot.start + shotDur * 0.5, time));
    const cam = createCamera(CANVAS_W, CANVAS_H, {
      cx: 960,
      cy: lerp(630, 500, pullU),
      zoom: lerp(1.28, 0.92, pullU),
      vCx: 960,
      vCy: lerp(640, 480, pullU),
      vZoom: lerp(1.32, 0.98, pullU),
      time,
      driftAmp: 2.2,
    });

    cam.beginLayer(ctx, 1.0);
    drawHammockRoom(ctx, time, (c) => {
      c.save();
      c.translate(-12, 30);
      c.rotate(-0.18);
      drawPapercraftOtter(c, {
        x: 0, y: 0, groundY: 0, scale: 1.35, facing: 'right', time,
        emotion: 'sleep', pose: 'hammock',
        windStrength: 0.04,
        rimColor: PALETTE.honeyGold, rimAlpha: 0.48,
        drawShadow: false,
      }, { lightDir: [-0.55, -0.83], zDelta: 0.25 });
      c.restore();
    }, paperPat);
    // Gentle sleepy floating fireflies outside/around window
    drawFireflies(ctx, time, { alpha: 0.55, count: 16, goldBlend: 0.5, bounds: { x0: 700, x1: 1220, y0: 260, y1: 680 } });
    cam.endLayer(ctx);

    const pBo = cam.project(960, 720, 1.0);
    irisFocus = { x: pBo.x, y: pBo.y };
    telemetry.actors.push({
      id: 'bo', x: 960, y: 742, groundY: 742, vx: 0, facing: 'right',
      baseFacing: RIG_META.bo.baseFacing, allowBackstep: false, grounded: false, footGapPx: 0,
      screenX: pBo.x, screenY: pBo.y,
    });

    // Hanging 3D Papercraft Bedtime Question Card ("Câu hỏi cho bé nè") — strictly safe-zone padded!
    const qStart = (l17 ? l17.start : shot.start + shotDur * 0.45) - 0.35;
    const qEnd = (l17 ? l17.end : DURATION - 4.0) + 0.65;
    const qCard = drawOutroQuestionCard(ctx, CANVAS_W, CANVAS_H, time, qStart, qEnd, paperPat);
    if (qCard) telemetry.cards.push(qCard);

    // Smooth circular Iris-Out around Bơ sleeping in the hammock!
    irisProgress = invLerp(qEnd + 0.25, DURATION - 0.55, time);
  }

  // ---- SOFT CINEMATIC VIGNETTE (Per-layer paper grain already bound inside every parallax sheet & cutout!) ----
  const vig = ctx.createRadialGradient(
    CANVAS_W * 0.5, CANVAS_H * 0.48, Math.min(CANVAS_W, CANVAS_H) * 0.36,
    CANVAS_W * 0.5, CANVAS_H * 0.5, Math.hypot(CANVAS_W, CANVAS_H) * 0.62,
  );
  vig.addColorStop(0, 'rgba(4, 12, 22, 0)');
  vig.addColorStop(1, 'rgba(4, 10, 18, 0.36)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // ---- FINAL IRIS-OUT CURTAIN ----
  if (irisProgress > 0) {
    drawIrisOut(ctx, CANVAS_W, CANVAS_H, irisProgress, irisFocus.x, irisFocus.y);
  }

  ctx.restore();
  lastTelemetry = telemetry;
  return telemetry;
}

// ---- DETERMINISTIC PLAYBACK & CAPTURE.PY HOOK (window.__ep8Capture) ----
let simTime = 0;
let liveLoop = !Q.has('capture');
let firstStep = true;
let lastRaf = performance.now();

renderFrame(0);

function rafLoop(now) {
  if (!liveLoop) return;
  const dt = Math.min(0.05, (now - lastRaf) / 1000);
  lastRaf = now;
  simTime = (simTime + dt) % DURATION;
  renderFrame(simTime);
  requestAnimationFrame(rafLoop);
}
if (liveLoop) requestAnimationFrame(rafLoop);

const buildMs = Math.round(performance.now() - T_BUILD_START);

window.__ep8Capture = {
  ready: true,
  buildMs,
  pieces: 10,
  hasHero: false,
  frame: { w: CANVAS_W, h: CANVAS_H, aspect: CANVAS_W / CANVAS_H },
  restart() {
    liveLoop = false;
    simTime = 0;
    firstStep = true;
    renderFrame(0);
  },
  step(seconds = 0, fps = 30) {
    liveLoop = false;
    if (firstStep && fps && seconds > 0 && seconds <= 1 / fps + 1e-9) {
      firstStep = false;
      renderFrame(simTime);
      return simTime;
    }
    firstStep = false;
    simTime = clamp(simTime + seconds, 0, DURATION);
    renderFrame(simTime);
    return simTime;
  },
  seek(t) {
    liveLoop = false;
    simTime = clamp(t, 0, DURATION);
    return renderFrame(simTime);
  },
};

window.__ep8 = {
  duration: DURATION,
  storyboard,
  timeline,
  inspectAt(t) {
    liveLoop = false;
    simTime = clamp(t, 0, DURATION);
    return renderFrame(simTime);
  },
  getTelemetry() {
    return lastTelemetry;
  },
};
