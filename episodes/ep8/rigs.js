// episodes/ep8/rigs.js
// Hierarchical Multi-Part Articulated Vector Rigs (12 Principles of Animation)
// All rigs share baseFacing = 'right' (native orientation facing +X) and mirror cleanly around root when facing === 'left'.

import { PALETTE, clamp, lerp, blinkAmount, hexRgba } from './theme.js';

export const RIG_META = {
  bo: { baseFacing: 'right', stridePx: 62 },
  gio: { baseFacing: 'right', stridePx: 44 },
  xanh: { baseFacing: 'right', stridePx: 100 },
  whale_mom: { baseFacing: 'right', stridePx: 140 },
};

// Map Rhubarb mouth shapes (X, A, B, C, D, E, F, G, H) + RMS envelope -> continuous mouth params
export function mouthParams(cue = 'X', rms = 0) {
  const boost = clamp(rms * 0.45, 0, 0.35);
  switch (cue) {
    case 'A': return { openY: 0.08 + boost * 0.2, openX: 0.55, round: 0 };
    case 'B': return { openY: 0.28 + boost * 0.3, openX: 0.72, round: 0.1 };
    case 'C': return { openY: 0.58 + boost * 0.35, openX: 0.85, round: 0.15 };
    case 'D': return { openY: 0.88 + boost * 0.2, openX: 0.95, round: 0.2 };
    case 'E': return { openY: 0.52 + boost * 0.25, openX: 0.62, round: 0.65 };
    case 'F': return { openY: 0.42 + boost * 0.25, openX: 0.42, round: 0.95 };
    case 'G': return { openY: 0.25 + boost * 0.2, openX: 0.68, round: 0.15 };
    case 'H': return { openY: 0.45 + boost * 0.25, openX: 0.78, round: 0.2 };
    default:  return { openY: rms > 0.08 ? 0.15 + boost * 0.4 : 0.0, openX: 0.5, round: 0 };
  }
}

// Shared contact shadow strictly anchored at (x, groundY)
export function drawContactShadow(ctx, x, groundY, baseRx, baseRy, jumpHeight = 0, opacity = 0.36) {
  const hFactor = clamp(1 - jumpHeight / 190, 0.22, 1.0);
  const rx = baseRx * lerp(0.55, 1.0, hFactor);
  const ry = baseRy * lerp(0.50, 1.0, hFactor);
  const a = opacity * hFactor;
  ctx.save();
  const grad = ctx.createRadialGradient(x, groundY, 2, x, groundY, rx);
  grad.addColorStop(0, `rgba(6, 16, 28, ${a.toFixed(3)})`);
  grad.addColorStop(0.65, `rgba(6, 16, 28, ${(a * 0.5).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(6, 16, 28, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, groundY, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Helper: Zero foot-sliding walk foot offsets relative to hip
// During stance half-cycle [0..0.5], foot moves backward smoothly at ground level y=0 matching forward travel;
// during swing half-cycle [0.5..1], foot lifts in an arc and plants forward cleanly.
function footKinematics(phase, strideAmp, liftAmp, movingBlend) {
  const p = ((phase % 1) + 1) % 1;
  if (movingBlend < 0.01) return { dx: 0, dy: 0, rot: 0 };
  let dx, dy, rot;
  if (p < 0.5) {
    // Stance phase: foot planted strictly on groundY (dy = 0), sweeping from +strideAmp to -strideAmp
    const u = p / 0.5;
    dx = lerp(strideAmp, -strideAmp, u);
    dy = 0;
    rot = lerp(-0.08, 0.12, u);
  } else {
    // Swing phase: lifted smoothly along semicircular arc from -strideAmp to +strideAmp
    const u = (p - 0.5) / 0.5;
    const s = Math.sin(u * Math.PI);
    dx = lerp(-strideAmp, strideAmp, 0.5 - 0.5 * Math.cos(u * Math.PI));
    dy = -s * liftAmp;
    rot = -s * 0.24;
  }
  return {
    dx: dx * movingBlend,
    dy: dy * movingBlend,
    rot: rot * movingBlend,
  };
}

// ============================================================================
// 1. BƠ — CHÚ RÁI CÁ NHỎ (Hierarchical Articulated Vector Rig)
// ============================================================================
export function drawOtterRig(ctx, state) {
  const {
    x = 0,
    y = 0,
    groundY = y,
    scale = 1.0,
    facing = 'right',
    time = 0,
    walkDist = 0,
    speed = 0,
    jumpHeight = 0,
    squashX = 1.0,
    squashY = 1.0,
    leanRad = 0,
    emotion = 'calm',     // calm | shock | worried | determined | wonder | joy | sleep
    pose = 'idle',        // idle | walk | hold_lantern | panicked | determined | crank | hammock
    mouthCue = 'X',
    rms = 0,
    lookX = 0.25,
    lookY = 0,
    windStrength = 0.25,
    rimColor = PALETTE.honeyGold,
    rimAlpha = 0.45,
    lanternGlow = 0.85,
    drawShadow = true,
  } = state;

  const dir = facing === 'left' ? -1 : 1;
  if (drawShadow && pose !== 'hammock') {
    drawContactShadow(ctx, x, groundY, 44 * scale, 11 * scale, jumpHeight, 0.38);
  }

  const moving = clamp(Math.abs(speed) / 90, 0, 1);
  const strideCycle = walkDist / (RIG_META.bo.stridePx * Math.max(0.5, scale));
  const fL = footKinematics(strideCycle, 19, 15, moving);
  const fR = footKinematics(strideCycle + 0.5, 19, 15, moving);

  // Breathing & secondary motion
  const breath = Math.sin(time * 2.35) * 0.018;
  const walkBob = moving * Math.abs(Math.sin(strideCycle * Math.PI * 2)) * -5.5;
  const talkNod = clamp(rms * 0.12, 0, 0.14) * Math.sin(time * 18);
  const blink = emotion === 'sleep' ? 1.0 : blinkAmount(time, 1.3);
  const mp = mouthParams(mouthCue, rms);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  // Apply squash & stretch strictly anchored at soles (0, 0) so feet NEVER leave groundY!
  ctx.scale(squashX * (1 - breath * 0.5), squashY * (1 + breath));

  // --- 1) OTTER TAIL (Hip Pivot) ---
  ctx.save();
  const tailSway = Math.sin(time * 3.1 - 0.6) * 0.10 + moving * Math.sin(strideCycle * Math.PI * 2 - 0.8) * 0.18;
  ctx.translate(-22, -32 + walkBob * 0.6);
  ctx.rotate(tailSway + leanRad * 0.5);
  const tailGrad = ctx.createLinearGradient(-68, 0, 10, 0);
  tailGrad.addColorStop(0, PALETTE.otterDark);
  tailGrad.addColorStop(0.65, PALETTE.otterFur);
  tailGrad.addColorStop(1, PALETTE.otterDark);
  ctx.fillStyle = tailGrad;
  ctx.beginPath();
  ctx.moveTo(4, -10);
  ctx.bezierCurveTo(-24, -16, -54, -4, -68, 10);
  ctx.bezierCurveTo(-72, 14, -66, 20, -56, 18);
  ctx.bezierCurveTo(-36, 14, -14, 14, 6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 2) BACK LEG (Hip Pivot -> Grounded Paw) ---
  if (pose !== 'hammock') {
    drawOtterLeg(ctx, -10 + fL.dx, fL.dy, fL.rot, PALETTE.otterDark);
  }

  // --- 3) TORSO GROUP (Hip Pivot with Lean) ---
  ctx.save();
  ctx.translate(0, -28 + walkBob);
  ctx.rotate(leanRad);

  // Back arm (behind torso)
  ctx.save();
  ctx.translate(14, -46);
  let backArmRot = -0.22 - moving * Math.sin(strideCycle * Math.PI * 2) * 0.45;
  if (pose === 'panicked') backArmRot = -2.15 + Math.sin(time * 16) * 0.08;
  else if (pose === 'determined') backArmRot = -0.6;
  else if (pose === 'crank') backArmRot = -1.15 + Math.sin(time * 6) * 0.12;
  ctx.rotate(backArmRot);
  drawOtterArm(ctx, PALETTE.otterDark, false);
  ctx.restore();

  // Torso body (plump editorial silhouette)
  const bodyGrad = ctx.createLinearGradient(-34, -64, 34, 6);
  bodyGrad.addColorStop(0, PALETTE.otterDark);
  bodyGrad.addColorStop(0.55, PALETTE.otterFur);
  bodyGrad.addColorStop(1, '#A56D4C');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-28, 6);
  ctx.bezierCurveTo(-34, -22, -28, -58, -14, -68);
  ctx.bezierCurveTo(0, -75, 22, -70, 28, -54);
  ctx.bezierCurveTo(35, -34, 32, -8, 24, 8);
  ctx.bezierCurveTo(10, 15, -14, 15, -28, 6);
  ctx.closePath();
  ctx.fill();

  // Soft cream otter belly
  ctx.fillStyle = PALETTE.otterBelly;
  ctx.beginPath();
  ctx.ellipse(9, -26, 17, 29, -0.06, 0, Math.PI * 2);
  ctx.fill();

  // Rim-light along front edge when lighthouse or fireflies illuminate Bơ
  if (rimAlpha > 0.02) {
    ctx.save();
    ctx.strokeStyle = hexRgba(rimColor, rimAlpha);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(22, -58);
    ctx.bezierCurveTo(33, -38, 32, -10, 24, 4);
    ctx.stroke();
    ctx.restore();
  }

  // --- 4) MUSTARD YELLOW SCARF (with dynamic trailing secondary inertia!) ---
  const scarfLag = clamp(-speed * 0.0045, -0.55, 0.55) + windStrength * 0.42;
  const flutter1 = Math.sin(time * 6.5) * (0.10 + windStrength * 0.20);
  const flutter2 = Math.sin(time * 6.5 - 1.1) * (0.14 + windStrength * 0.24);

  // Scarf trailing ribbon 1 (back)
  ctx.save();
  ctx.translate(-15, -59);
  ctx.rotate(scarfLag + flutter2);
  ctx.fillStyle = PALETTE.mustardDark;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-24, 6 + flutter2 * 18, -42, 20 + flutter1 * 14);
  ctx.lineTo(-34, 30 + flutter1 * 14);
  ctx.quadraticCurveTo(-16, 18, 4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Scarf trailing ribbon 2 (front)
  ctx.save();
  ctx.translate(-10, -56);
  ctx.rotate(scarfLag * 0.85 + flutter1);
  ctx.fillStyle = PALETTE.mustardScarf;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, 12 + flutter1 * 14, -30, 34 + flutter2 * 16);
  ctx.lineTo(-18, 38 + flutter2 * 16);
  ctx.quadraticCurveTo(-8, 18, 8, 8);
  ctx.closePath();
  ctx.fill();
  // Knitted fringe stripes
  ctx.strokeStyle = PALETTE.ivory;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-25, 29 + flutter2 * 14);
  ctx.lineTo(-16, 32 + flutter2 * 14);
  ctx.stroke();
  ctx.restore();

  // Scarf collar wrap
  const scGrad = ctx.createLinearGradient(-24, -68, 26, -50);
  scGrad.addColorStop(0, PALETTE.mustardDark);
  scGrad.addColorStop(0.5, PALETTE.mustardScarf);
  scGrad.addColorStop(1, '#F5C44B');
  ctx.fillStyle = scGrad;
  ctx.beginPath();
  ctx.roundRect(-24, -68, 49, 17, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 78, 10, 0.35)';
  ctx.lineWidth = 1.8;
  for (let sx = -14; sx <= 16; sx += 10) {
    ctx.beginPath();
    ctx.moveTo(sx, -67);
    ctx.lineTo(sx - 2, -52);
    ctx.stroke();
  }

  // --- 5) HEAD (Neck Pivot) ---
  ctx.save();
  ctx.translate(2, -68);
  const headPitch = talkNod + (emotion === 'worried' ? 0.08 : emotion === 'wonder' ? -0.14 : emotion === 'shock' ? -0.07 : 0);
  ctx.rotate(headPitch);

  // Back ear
  drawOtterEar(ctx, 18, -38, 0.25, PALETTE.otterDark);
  // Front ear (slight twitch)
  const earTwitch = Math.sin(time * 2.1) > 0.94 ? Math.sin(time * 36) * 0.12 : 0;
  drawOtterEar(ctx, -22, -36, -0.35 + earTwitch, PALETTE.otterFur);

  // Head silhouette (warm rounded otter skull)
  const headGrad = ctx.createRadialGradient(8, -26, 6, 0, -24, 44);
  headGrad.addColorStop(0, '#A66E4C');
  headGrad.addColorStop(0.7, PALETTE.otterFur);
  headGrad.addColorStop(1, PALETTE.otterDark);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.ellipse(2, -24, 33, 29, -0.04, 0, Math.PI * 2);
  ctx.fill();

  // Head rim highlight
  if (rimAlpha > 0.02) {
    ctx.strokeStyle = hexRgba(rimColor, rimAlpha * 1.1);
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.arc(3, -24, 31.5, -0.9, 0.65);
    ctx.stroke();
  }

  // Cream snout & cheeks
  ctx.fillStyle = PALETTE.otterBelly;
  ctx.beginPath();
  ctx.ellipse(14, -15, 20, 15, 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek blush
  ctx.fillStyle = 'rgba(225, 118, 108, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-2, -14, 7.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute otter nose
  ctx.fillStyle = '#332018';
  ctx.beginPath();
  ctx.ellipse(24, -19, 6.2, 4.5, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(25.5, -20.5, 2.2, 1.2, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Delicate whiskers
  ctx.strokeStyle = 'rgba(246, 241, 231, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  for (const [wy, ang] of [[-16, -0.15], [-13, 0.02], [-10, 0.18]]) {
    ctx.beginPath();
    ctx.moveTo(28, wy);
    ctx.quadraticCurveTo(38, wy + ang * 14, 46, wy + ang * 22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(4, wy);
    ctx.quadraticCurveTo(-8, wy + ang * 12, -16, wy + ang * 20);
    ctx.stroke();
  }

  // Articulated Eyes (both near & far eye in 3/4 view)
  drawOtterEye(ctx, 4, -28, 1.0, emotion, blink, lookX, lookY, rimColor);
  drawOtterEye(ctx, 22, -28, 0.86, emotion, blink, lookX, lookY, rimColor);

  // Articulated Mouth (synced to Rhubarb cue & emotion)
  drawOtterMouth(ctx, 18, -9, mp, emotion);

  ctx.restore(); // end head

  // --- 6) FRONT ARM (Shoulder Pivot) ---
  ctx.save();
  ctx.translate(-6, -48);
  let frontArmRot = 0.20 + moving * Math.sin(strideCycle * Math.PI * 2) * 0.48;
  if (pose === 'hold_lantern') frontArmRot = -0.95 + Math.sin(time * 4.5) * 0.06;
  else if (pose === 'panicked') frontArmRot = -1.95 - Math.sin(time * 16) * 0.09;
  else if (pose === 'determined') frontArmRot = -1.35 + Math.sin(time * 7) * 0.08;
  else if (pose === 'crank') frontArmRot = -0.92 + Math.sin(time * 6) * 0.14;
  else if (pose === 'hammock') frontArmRot = -0.45;
  ctx.rotate(frontArmRot);
  drawOtterArm(ctx, PALETTE.otterFur, true);

  // Optional brass hand-lantern hanging with physical pendulum swing
  if (pose === 'hold_lantern') {
    ctx.save();
    ctx.translate(4, 30);
    // Counter-rotate to hang downward + pendulum swing from acceleration
    const swing = -frontArmRot - leanRad + Math.sin(time * 5.2) * 0.14 - clamp(speed * 0.0018, -0.35, 0.35);
    ctx.rotate(swing);
    drawHandLantern(ctx, lanternGlow, time);
    ctx.restore();
  }
  ctx.restore(); // end front arm

  ctx.restore(); // end torso group

  // --- 7) FRONT LEG (Hip Pivot -> Grounded Paw) ---
  if (pose !== 'hammock') {
    drawOtterLeg(ctx, 11 + fR.dx, fR.dy, fR.rot, PALETTE.otterFur);
  }

  ctx.restore(); // end root
}

function drawOtterEar(ctx, x, y, rot, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D9A794';
  ctx.beginPath();
  ctx.ellipse(1, 1, 5.2, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOtterEye(ctx, x, y, sc, emotion, blink, lookX, lookY, glintCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sc, sc);
  if (emotion === 'sleep') {
    ctx.strokeStyle = '#2B1B14';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 2, 5.5, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (emotion === 'joy' && blink < 0.5) {
    ctx.strokeStyle = '#2B1B14';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 3, 5.8, Math.PI + 0.3, Math.PI * 2 - 0.3);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const openH = Math.max(0.08, 1 - blink);
  const r = emotion === 'shock' ? 6.8 : emotion === 'wonder' ? 6.5 : 5.6;

  // Sclera & dark warm iris
  ctx.save();
  ctx.scale(1, openH);
  ctx.fillStyle = '#241610';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Directional pupil glint
  const gx = clamp(lookX, -1, 1) * 1.8;
  const gy = clamp(lookY, -1, 1) * 1.4;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(gx + 1.8, gy - 1.8, r * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hexRgba(glintCol, 0.7);
  ctx.beginPath();
  ctx.arc(gx - 1.5, gy + 1.6, r * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Expressive eyebrow
  ctx.strokeStyle = PALETTE.otterDark;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (emotion === 'worried' || emotion === 'shock') {
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(0, -11, 6, -12);
  } else if (emotion === 'determined') {
    ctx.moveTo(-6, -11);
    ctx.lineTo(6, -7.5);
  } else {
    ctx.moveTo(-5, -10);
    ctx.quadraticCurveTo(0, -12, 5, -10);
  }
  ctx.stroke();
  ctx.restore();
}

function drawOtterMouth(ctx, x, y, mp, emotion) {
  ctx.save();
  ctx.translate(x, y);
  if (mp.openY > 0.08) {
    const rx = (4.2 + mp.openX * 4.5) * (1 - mp.round * 0.32);
    const ry = 2.5 + mp.openY * 6.5;
    ctx.fillStyle = '#5B2226';
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.35, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute tongue
    ctx.fillStyle = '#D96B6B';
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.78, rx * 0.65, ry * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3B1D16';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#3B1D16';
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (emotion === 'worried' || emotion === 'shock') {
      ctx.moveTo(-5, 2);
      ctx.quadraticCurveTo(0, -2, 5, 2);
    } else if (emotion === 'determined') {
      ctx.moveTo(-5, 0);
      ctx.lineTo(5, -1);
    } else {
      ctx.moveTo(-6, -1);
      ctx.quadraticCurveTo(0, 4.5, 6, -1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawOtterArm(ctx, col, isFront) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-6, -4, 13, 34, 6.5);
  ctx.fill();
  // Paw pad
  ctx.fillStyle = isFront ? '#6B422A' : '#52301D';
  ctx.beginPath();
  ctx.ellipse(1, 29, 7, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawOtterLeg(ctx, x, y, rot, col) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  // Ankle & thigh
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.roundRect(-8, -32, 16, 26, 7);
  ctx.fill();
  // Grounded otter paw — bottom touches EXACTLY y = 0!
  ctx.fillStyle = PALETTE.otterDark;
  ctx.beginPath();
  ctx.ellipse(4, -5.5, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHandLantern(ctx, glow, time) {
  // Handle ring
  ctx.strokeStyle = PALETTE.bronzeMid;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 4, 6, Math.PI, Math.PI * 2);
  ctx.stroke();

  // Warm lantern glow
  if (glow > 0.05) {
    const fl = 0.92 + Math.sin(time * 13) * 0.08;
    const rad = 44 * glow * fl;
    const g = ctx.createRadialGradient(0, 20, 2, 0, 20, rad);
    g.addColorStop(0, `rgba(255, 218, 120, ${(0.85 * glow).toFixed(2)})`);
    g.addColorStop(0.5, `rgba(255, 185, 80, ${(0.28 * glow).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255, 185, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 20, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brass cap & base
  ctx.fillStyle = PALETTE.bronzeDark;
  ctx.beginPath();
  ctx.roundRect(-9, 8, 18, 5, 2);
  ctx.roundRect(-10, 30, 20, 5, 2);
  ctx.fill();
  // Glass chamber
  ctx.fillStyle = glow > 0.1 ? 'rgba(255, 232, 160, 0.92)' : 'rgba(165, 195, 210, 0.45)';
  ctx.beginPath();
  ctx.roundRect(-7.5, 13, 15, 17, 3);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bronzeLight;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

// ============================================================================
// 2. BÁC HẢI ÂU (Gió) — Articulated 2-Segment Wings + Sailor Cap + Beak Rig
// ============================================================================
export function drawSeagullRig(ctx, state) {
  const {
    x = 0,
    y = 0,
    groundY = y,
    scale = 1.0,
    facing = 'right',
    time = 0,
    flying = false,
    wingPhase = 0,
    wingFold = 1.0,       // 0 = fully spread flying, 1 = neatly folded perched
    landingSquash = 0,    // 0..1 impact crouch on touchdown
    pitchRad = 0,
    mouthCue = 'X',
    rms = 0,
    emotion = 'warm',
    rimColor = PALETTE.honeyGold,
    rimAlpha = 0.25,
    drawShadow = true,
  } = state;

  const dir = facing === 'left' ? -1 : 1;
  const jumpH = Math.max(0, groundY - y);
  if (drawShadow && jumpH < 220) {
    drawContactShadow(ctx, x, groundY, 36 * scale, 8 * scale, jumpH, 0.34);
  }

  const blink = blinkAmount(time, 4.7);
  const mp = mouthParams(mouthCue, rms);
  const breath = Math.sin(time * 2.8) * 0.02;
  const sqX = 1 + landingSquash * 0.16;
  const sqY = 1 - landingSquash * 0.14;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.scale(sqX, sqY);
  ctx.rotate(pitchRad);

  // --- 1) LEGS (Grounded webbed feet at y=0 when perched, tucked back when flying) ---
  if (!flying) {
    drawGullLeg(ctx, -9, 0, '#D48329', landingSquash);
    drawGullLeg(ctx, 8, 0, PALETTE.gullBeak, landingSquash);
  } else {
    ctx.save();
    ctx.translate(-22, -16);
    ctx.rotate(0.85);
    drawGullLeg(ctx, 0, 20, '#D48329', 0);
    ctx.restore();
  }

  // --- 2) BACK ARTICULATED WING (2-segment shoulder + outer tip lag) ---
  if (wingFold < 0.92) {
    ctx.save();
    ctx.translate(4, -46);
    drawArticulatedGullWing(ctx, wingPhase + 0.22, 1 - wingFold, true);
    ctx.restore();
  }

  // --- 3) TAIL FEATHERS ---
  ctx.save();
  ctx.translate(-32, -32);
  ctx.rotate(-0.18 + Math.sin(time * 4.2) * 0.05);
  ctx.fillStyle = PALETTE.gullShadow;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(-28, -14);
  ctx.lineTo(-24, 4);
  ctx.lineTo(0, 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.gullSlate;
  ctx.beginPath();
  ctx.moveTo(-18, -11);
  ctx.lineTo(-28, -14);
  ctx.lineTo(-24, 4);
  ctx.lineTo(-16, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 4) PLUMP BODY ---
  ctx.save();
  ctx.translate(0, -34);
  ctx.scale(1 + breath, 1 - breath * 0.5);
  const bGrad = ctx.createLinearGradient(-34, -22, 24, 18);
  bGrad.addColorStop(0, PALETTE.gullWhite);
  bGrad.addColorStop(0.65, '#EFECE3');
  bGrad.addColorStop(1, PALETTE.gullShadow);
  ctx.fillStyle = bGrad;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 34, 22, -0.14, 0, Math.PI * 2);
  ctx.fill();

  // Sailor collar neckerchief (navy + white stripe)
  ctx.fillStyle = PALETTE.navyRibbon;
  ctx.beginPath();
  ctx.moveTo(4, -18);
  ctx.quadraticCurveTo(22, -16, 28, -4);
  ctx.quadraticCurveTo(14, 4, -2, -2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.ivory;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(5, -14);
  ctx.quadraticCurveTo(18, -11, 24, -4);
  ctx.stroke();

  // --- 5) HEAD + SAILOR CAP + ARTICULATED BEAK ---
  ctx.save();
  ctx.translate(22, -24);
  const nod = clamp(rms * 0.16, 0, 0.18) * Math.sin(time * 16);
  ctx.rotate(nod);

  // Neck & head
  ctx.fillStyle = PALETTE.gullWhite;
  ctx.beginPath();
  ctx.ellipse(0, -4, 19, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Articulated Lower Beak (opens dynamically with Rhubarb cue!)
  const jawOpen = clamp(mp.openY * 0.44 + rms * 0.18, 0, 0.46);
  ctx.save();
  ctx.translate(14, -2);
  ctx.rotate(jawOpen);
  ctx.fillStyle = '#D18228';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(24, 2);
  ctx.quadraticCurveTo(12, 8, -1, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Upper Beak (with tiny red gull spot)
  ctx.save();
  ctx.translate(14, -6);
  ctx.rotate(-jawOpen * 0.25);
  ctx.fillStyle = PALETTE.gullBeak;
  ctx.beginPath();
  ctx.moveTo(-1, -4);
  ctx.quadraticCurveTo(18, -5, 29, 2);
  ctx.quadraticCurveTo(28, 6, 22, 6);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.coralRed;
  ctx.beginPath();
  ctx.arc(20, 3.5, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Expressive Eye
  const openH = Math.max(0.08, 1 - blink);
  ctx.save();
  ctx.translate(6, -8);
  ctx.scale(1, openH);
  ctx.fillStyle = '#1B2A38';
  ctx.beginPath();
  ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(1.4, -1.4, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Warm expressive brow
  ctx.strokeStyle = PALETTE.gullSlate;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (emotion === 'urgent') {
    ctx.moveTo(1, -15);
    ctx.lineTo(12, -13);
  } else {
    ctx.moveTo(1, -15);
    ctx.quadraticCurveTo(6, -17.5, 11, -15);
  }
  ctx.stroke();

  // Cute Sailor Cap tilted jauntily on head
  ctx.save();
  ctx.translate(-3, -21);
  ctx.rotate(-0.18);
  ctx.fillStyle = PALETTE.gullWhite;
  ctx.beginPath();
  ctx.moveTo(-15, 2);
  ctx.quadraticCurveTo(-17, -11, 0, -12);
  ctx.quadraticCurveTo(17, -11, 15, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.gullShadow;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  // Navy band + fluttering ribbons
  ctx.fillStyle = PALETTE.navyRibbon;
  ctx.beginPath();
  ctx.roundRect(-14, -1, 28, 6, 2);
  ctx.fill();
  const ribWave = Math.sin(time * 7.5) * 4;
  ctx.strokeStyle = PALETTE.navyRibbon;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-13, 2);
  ctx.quadraticCurveTo(-22, 6 + ribWave, -28, 12 + ribWave);
  ctx.stroke();
  // Gold dot emblem
  ctx.fillStyle = PALETTE.honeyGold;
  ctx.beginPath();
  ctx.arc(2, 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore(); // end sailor cap

  ctx.restore(); // end head

  // --- 6) FRONT WING (Folded sleek slate wing OR 2-segment flapping wing) ---
  if (wingFold >= 0.92) {
    ctx.save();
    ctx.translate(-4, -4);
    ctx.rotate(Math.sin(time * 3.0) * 0.03 + rms * 0.12);
    const wGrad = ctx.createLinearGradient(-34, -8, 18, 14);
    wGrad.addColorStop(0, PALETTE.gullSlate);
    wGrad.addColorStop(0.6, '#7E96AB');
    wGrad.addColorStop(1, PALETTE.gullWhite);
    ctx.fillStyle = wGrad;
    ctx.beginPath();
    ctx.moveTo(16, -6);
    ctx.bezierCurveTo(6, -15, -20, -12, -36, 4);
    ctx.bezierCurveTo(-20, 14, 6, 12, 16, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate(-2, -10);
    drawArticulatedGullWing(ctx, wingPhase, 1 - wingFold, false);
    ctx.restore();
  }

  if (rimAlpha > 0.02) {
    ctx.strokeStyle = hexRgba(rimColor, rimAlpha);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -4, 30, -0.5, 0.7);
    ctx.stroke();
  }

  ctx.restore(); // end body
  ctx.restore(); // end root
}

function drawGullLeg(ctx, x, y, col, squash) {
  ctx.save();
  ctx.translate(x, y);
  const kneeBend = squash * 6;
  ctx.strokeStyle = col;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -24 + kneeBend);
  ctx.lineTo(-2 - kneeBend * 0.4, -12 + kneeBend * 0.5);
  ctx.lineTo(0, -2);
  ctx.stroke();
  // Webbed foot flat on groundY (y = 0)
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(12, 0);
  ctx.lineTo(8, -4);
  ctx.lineTo(-3, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Two-segment articulated wing with realistic elbow-to-wingtip phase lag!
function drawArticulatedGullWing(ctx, phase, spread, isBack) {
  const innerAngle = -0.35 + Math.sin(phase) * 0.82 * spread;
  // Outer wingtip lags inner wing by 0.65 rad for natural avian aerodynamics!
  const outerAngle = Math.sin(phase - 0.65) * 0.75 * spread;

  ctx.save();
  ctx.scale(spread, spread);
  ctx.rotate(innerAngle);

  // Inner wing (shoulder -> elbow)
  ctx.fillStyle = isBack ? '#8CA1B5' : PALETTE.gullWhite;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-22, -26, -48, -20);
  ctx.quadraticCurveTo(-34, 4, 0, 8);
  ctx.closePath();
  ctx.fill();

  // Outer wingtip (elbow pivot -> primary feathers)
  ctx.translate(-46, -18);
  ctx.rotate(outerAngle);
  const tipGrad = ctx.createLinearGradient(0, 0, -56, -14);
  tipGrad.addColorStop(0, isBack ? '#687E94' : '#BAC8D6');
  tipGrad.addColorStop(0.55, PALETTE.gullSlate);
  tipGrad.addColorStop(1, '#25384B');
  ctx.fillStyle = tipGrad;
  ctx.beginPath();
  ctx.moveTo(4, -2);
  ctx.quadraticCurveTo(-26, -18, -58, -10);
  ctx.lineTo(-50, -1);
  ctx.lineTo(-55, 5);
  ctx.lineTo(-42, 8);
  ctx.quadraticCurveTo(-18, 12, 4, 14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ============================================================================
// 3. CÁ VOI CON (Xanh) & CÁ VOI MẸ — Flexible 3-Segment Swim & Breach Rig
// ============================================================================
export function drawWhaleRig(ctx, state) {
  const {
    x = 0,
    y = 0,
    scale = 1.0,
    facing = 'right',
    pitchRad = 0,
    time = 0,
    isMother = false,
    emotion = 'worried',  // worried | joy | gentle
    mouthCue = 'X',
    rms = 0,
    swimSpeed = 1.0,
    rimColor = PALETTE.honeyGold,
    rimAlpha = 0.0,
    spoutStrength = 0.0,
  } = state;

  const dir = facing === 'left' ? -1 : 1;
  const blink = blinkAmount(time, isMother ? 8.1 : 2.9);
  const mp = mouthParams(mouthCue, rms);

  // Traveling wave along spine (peduncle -> fluke with phase lag!)
  const tail1 = Math.sin(time * (3.2 * swimSpeed)) * 0.22;
  const tail2 = Math.sin(time * (3.2 * swimSpeed) - 0.85) * 0.34;
  const finDrag = Math.sin(time * (2.6 * swimSpeed) - 0.5) * 0.16;

  const topCol = isMother ? PALETTE.whaleMom : PALETTE.whaleLight;
  const deepCol = isMother ? PALETTE.whaleMomDeep : PALETTE.whaleMid;
  const bellyCol = isMother ? '#BEE1F2' : PALETTE.whaleBelly;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(pitchRad);

  // --- 1) BACK PECTORAL FIN ---
  ctx.save();
  ctx.translate(22, 24);
  ctx.rotate(0.4 + finDrag * 0.8);
  ctx.fillStyle = deepCol;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-18, 22, -34, 24);
  ctx.quadraticCurveTo(-12, 8, -4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 2) FLEXIBLE TAIL STOCK + FLUKE (2-segment wave lag!) ---
  ctx.save();
  ctx.translate(-56, 2);
  ctx.rotate(tail1);

  const pedGrad = ctx.createLinearGradient(10, -24, -68, 12);
  pedGrad.addColorStop(0, topCol);
  pedGrad.addColorStop(1, deepCol);
  ctx.fillStyle = pedGrad;
  ctx.beginPath();
  ctx.moveTo(12, -24);
  ctx.quadraticCurveTo(-24, -22, -62, -6);
  ctx.lineTo(-62, 8);
  ctx.quadraticCurveTo(-24, 22, 12, 18);
  ctx.closePath();
  ctx.fill();

  // Tail fluke at end of peduncle
  ctx.translate(-60, 1);
  ctx.rotate(tail2);
  ctx.fillStyle = deepCol;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.bezierCurveTo(-6, -24, -34, -36, -44, -28);
  ctx.bezierCurveTo(-30, -14, -22, -4, -14, 0);
  ctx.bezierCurveTo(-22, 4, -30, 14, -44, 28);
  ctx.bezierCurveTo(-34, 36, -6, 24, 6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 3) MAIN WHALE BODY ---
  const bodyGrad = ctx.createLinearGradient(0, -48, 0, 42);
  bodyGrad.addColorStop(0, topCol);
  bodyGrad.addColorStop(0.68, deepCol);
  bodyGrad.addColorStop(1, '#234C6B');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-64, -22);
  ctx.bezierCurveTo(-30, -56, 48, -56, 76, -24);
  ctx.bezierCurveTo(92, -6, 92, 18, 72, 28);
  ctx.bezierCurveTo(36, 42, -24, 38, -64, 18);
  ctx.closePath();
  ctx.fill();

  // Scalloped soft cream ventral belly
  ctx.fillStyle = bellyCol;
  ctx.beginPath();
  ctx.moveTo(78, 12);
  ctx.bezierCurveTo(64, 34, 16, 40, -34, 24);
  ctx.quadraticCurveTo(18, 18, 78, 12);
  ctx.closePath();
  ctx.fill();

  // Subtle belly pleats
  ctx.strokeStyle = hexRgba(deepCol, 0.28);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(58 - i * 16, 17 + i * 2);
    ctx.quadraticCurveTo(34 - i * 16, 28 + i * 1.5, 4 - i * 14, 26 + i * 1.5);
    ctx.stroke();
  }

  // Rim light along whale back when illuminated by lighthouse beam
  if (rimAlpha > 0.02) {
    ctx.strokeStyle = hexRgba(rimColor, rimAlpha);
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -32);
    ctx.bezierCurveTo(-8, -54, 48, -50, 74, -24);
    ctx.stroke();
  }

  // --- 4) ARTICULATED MOUTH ---
  ctx.save();
  ctx.translate(64, 14);
  if (mp.openY > 0.08) {
    ctx.fillStyle = '#1E3C54';
    ctx.beginPath();
    ctx.ellipse(2, 2, 11 * mp.openX + 4, 7 * mp.openY + 2, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#17344A';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (emotion === 'worried') {
    ctx.moveTo(-14, 4);
    ctx.quadraticCurveTo(0, -1, 16, 3);
  } else {
    ctx.moveTo(-16, 1);
    ctx.quadraticCurveTo(2, 10, 18, -2);
  }
  ctx.stroke();
  ctx.restore();

  // --- 5) EXPRESSIVE EYE ---
  ctx.save();
  ctx.translate(46, -4);
  if (emotion === 'joy' && blink < 0.5) {
    ctx.strokeStyle = '#102436';
    ctx.lineWidth = 3.0;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 2, 6.2, Math.PI + 0.25, Math.PI * 2 - 0.25);
    ctx.stroke();
  } else {
    const openH = Math.max(0.08, 1 - blink);
    ctx.save();
    ctx.scale(1, openH);
    ctx.fillStyle = '#0F2233';
    ctx.beginPath();
    ctx.arc(0, 0, isMother ? 6.5 : 7.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(2.2, -2.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (emotion === 'worried') {
      ctx.fillStyle = 'rgba(180, 236, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(-2.0, 2.4, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  // Rosy cheek
  ctx.fillStyle = 'rgba(244, 154, 166, 0.30)';
  ctx.beginPath();
  ctx.ellipse(-6, 9, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- 6) FRONT PECTORAL FIN ---
  ctx.save();
  ctx.translate(10, 24);
  ctx.rotate(0.18 + finDrag);
  ctx.fillStyle = topCol;
  ctx.beginPath();
  ctx.moveTo(4, -6);
  ctx.bezierCurveTo(2, 16, -26, 32, -44, 24);
  ctx.bezierCurveTo(-24, 10, -14, -4, 4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // --- 7) SPARKLING BLOWHOLE WATER SPOUT ---
  if (spoutStrength > 0.02) {
    ctx.save();
    ctx.translate(38, -42);
    for (let s = -1; s <= 1; s += 2) {
      ctx.strokeStyle = hexRgba('#E6F9FF', 0.82 * spoutStrength);
      ctx.lineWidth = 4.2 * spoutStrength;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 14 * spoutStrength, -52 * spoutStrength, s * 42 * spoutStrength, -38 * spoutStrength);
      ctx.stroke();
    }
    // Sparkling water droplets
    for (let k = 0; k < 10; k++) {
      const p = ((time * 1.8 + k * 0.23) % 1);
      const side = k % 2 === 0 ? 1 : -1;
      const px = side * (8 + p * 46) * spoutStrength;
      const py = (-64 * p + 48 * p * p) * spoutStrength;
      ctx.fillStyle = k % 3 === 0 ? hexRgba(PALETTE.honeyGold, (1 - p) * spoutStrength) : hexRgba('#E8FBFF', (1 - p) * spoutStrength);
      ctx.beginPath();
      ctx.arc(px, py, (2.2 + (k % 3)) * spoutStrength, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore(); // end root
}
