// episodes/ep8/papercraft_fx.js
// True 3D Papercraft Tactile Effects Engine for Episode 8:
// 1. paper_cutout_edge     : Crisp 300gsm cream cardstock border (2.5-4px) + directional top highlight + dark underside bevel
// 2. per_layer_paper_grain : Cold-press cotton watercolor paper texture bound to each layer & character's local transform
// 3. depth_scaled_shadow   : Z-depth-proportional cast shadows aligned with key light (lighthouse lamp / moon)
// 4. popup_hinge           : Bottom-fold pop-up book tilt-up with perspective foreshortening + easeOutBack spring
// 5. paper_rim_light       : Warm golden/cyan specular paper-edge rim highlight when lighthouse beam sweeps across

import { clamp, lerp, easeOutBack, hexRgba } from './theme.js';

// ---- 1. Cold-Press Cotton Paper Texture Generator (World-Space Per-Layer Grain) ----
export function createCottonPaperCanvas(size = 384) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;

  // Deterministic LCG for crisp repeatable cold-press paper tooth
  let s = 294817;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Subtle woven cotton tooth + organic speckle
      const weave = Math.sin(x * 0.42) * Math.cos(y * 0.42) * 8;
      const tooth = (rnd() - 0.5) * 38;
      const base = clamp(Math.round(236 + weave + tooth), 185, 255);
      d[idx] = Math.min(255, base + 4);     // warm ivory R
      d[idx + 1] = base;                     // G
      d[idx + 2] = Math.max(170, base - 9);  // slightly cream B
      d[idx + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // Soft watercolor deckle mottling clouds
  for (let i = 0; i < 36; i++) {
    const cx = rnd() * size;
    const cy = rnd() * size;
    const r = 18 + rnd() * 44;
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, r);
    const warm = i % 2 === 0 ? 'rgba(225, 212, 188, 0.14)' : 'rgba(255, 252, 242, 0.12)';
    gr.addColorStop(0, warm);
    gr.addColorStop(1, 'rgba(240, 234, 220, 0)');
    g.fillStyle = gr;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  }

  // Fine physical cotton paper fibers
  g.lineCap = 'round';
  for (let k = 0; k < 140; k++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const len = 5 + rnd() * 14;
    const ang = rnd() * Math.PI * 2;
    g.strokeStyle = k % 3 === 0 ? 'rgba(130, 114, 92, 0.14)' : 'rgba(255, 252, 244, 0.22)';
    g.lineWidth = 0.7 + rnd() * 0.6;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(ang + 0.3) * len * 0.5, y + Math.sin(ang + 0.3) * len * 0.5, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }

  return c;
}

export function createCottonPattern(ctx, paperCanvas) {
  return ctx.createPattern(paperCanvas, 'repeat');
}

// Stamps cold-press paper texture directly inside the current transformed world/layer space
// so the paper tooth slides naturally WITH each layer during parallax pans, zooms, and object motion!
export function applyLayerPaperGrain(ctx, pattern, x, y, w, h, alpha = 0.18, op = 'soft-light') {
  if (!pattern || alpha <= 0.005) return;
  ctx.save();
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// ---- 2. Depth-Scaled Shadow Parameters (Z-separation proportional to layer distance!) ----
export function depthShadowParams(zDelta, lightDir = [0.65, -0.76]) {
  const d = Math.max(0.05, zDelta);
  // Shadow projects opposite the primary light direction!
  return {
    dx: -lightDir[0] * (7 + d * 24),
    dy: -lightDir[1] * (5 + d * 18) + d * 8,
    blur: 6 + d * 22,
    alpha: clamp(0.46 - d * 0.12, 0.18, 0.48),
  };
}

// ---- 3. Bottom-Edge Pop-Up Book Hinge Tilt-Up Transform ----
export function applyPopupHinge(ctx, hingeX, hingeY, openProgress, { skewAmt = 0.16, drawCrease = true } = {}) {
  const u = clamp(openProgress, 0, 1);
  if (u >= 0.999) return;
  const k = easeOutBack(u, 1.38);
  const scaleY = Math.max(0.04, lerp(0.05, 1.0, k));
  const skewX = (1 - clamp(k, 0, 1)) * skewAmt;

  if (drawCrease && u > 0.03) {
    ctx.save();
    ctx.strokeStyle = `rgba(10, 22, 36, ${(0.38 * (1 - u * 0.4)).toFixed(2)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(hingeX - 180, hingeY);
    ctx.lineTo(hingeX + 180, hingeY);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(hingeX, hingeY);
  ctx.transform(1, 0, skewX, scaleY, 0, 0);
  ctx.translate(-hingeX, -hingeY);
}

// ---- 4. Reusable Offscreen 300gsm Hand-Cut Paper Cutout Compositor ----
// Renders ANY hierarchical vector rig or prop with:
//   - Crisp 300gsm cream cut border (paper_cutout_edge)
//   - Dark underside cardstock thickness bevel opposite key light
//   - Bright top-edge highlight + warm golden/cyan paper rim-light toward key light
//   - Local-space cold-press cotton paper grain locked onto the subject's own surface
//   - Z-depth-scaled soft drop shadow onto the layer behind it!
export function createCutoutCompositor(paperCanvas) {
  const artCvs = document.createElement('canvas');
  const matteCvs = document.createElement('canvas');
  const ringCvs = document.createElement('canvas');
  const artCtx = artCvs.getContext('2d');
  const matteCtx = matteCvs.getContext('2d');
  const ringCtx = ringCvs.getContext('2d');
  const localPaperPat = artCtx.createPattern(paperCanvas, 'repeat');

  function ensureSize(w, h) {
    const rw = Math.max(64, Math.ceil(w));
    const rh = Math.max(64, Math.ceil(h));
    if (artCvs.width < rw || artCvs.height < rh) {
      const nw = Math.max(artCvs.width, rw);
      const nh = Math.max(artCvs.height, rh);
      artCvs.width = matteCvs.width = ringCvs.width = nw;
      artCvs.height = matteCvs.height = ringCvs.height = nh;
    }
  }

  // Precomputed 12 evenly spaced unit angles for crisp smooth circular cardstock cut edge
  const ANGLES = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)];
  });

  function makeSolidMatte(w, h, color) {
    matteCtx.setTransform(1, 0, 0, 1, 0, 0);
    matteCtx.clearRect(0, 0, w, h);
    matteCtx.globalCompositeOperation = 'source-over';
    matteCtx.drawImage(artCvs, 0, 0, w, h, 0, 0, w, h);
    matteCtx.globalCompositeOperation = 'source-in';
    matteCtx.fillStyle = color;
    matteCtx.fillRect(0, 0, w, h);
    matteCtx.globalCompositeOperation = 'source-over';
  }

  /**
   * Renders a subject wrapped as a physical 300gsm hand-cut papercraft piece!
   * @param {CanvasRenderingContext2D} dstCtx  Target world-space context
   * @param {object} box  Local bounding box around anchor: { left, top, width, height } in world units
   * @param {object} opts Cutout styling & lighting parameters
   * @param {function} drawArtFn  Draws the subject into artCtx using exact world coordinates!
   */
  function drawCutout(dstCtx, box, opts, drawArtFn) {
    const {
      resScale = 1.0,            // internal pixel density (1.0 = world px; 1.25 for closeups)
      edgePx = 3.2,              // 300gsm cream cut border width in world units (2-4px)
      bevelPx = 2.6,             // physical paper thickness edge offset
      lightDir = [0.65, -0.76],  // unit vector pointing TOWARD primary light source
      zDelta = 0.35,             // depth distance to layer behind (controls shadow offset & blur)
      shadowOverride = null,     // optional custom { dx, dy, blur, alpha }
      edgeColor = '#F5EEDC',     // warm 300gsm ivory-cream paper stock
      bevelColor = '#93836C',    // shaded kraft paper thickness edge
      rimColor = '#FFD166',      // golden lighthouse or cyan firefly paper rim-light
      rimAlpha = 0.45,
      grainAlpha = 0.24,         // cold-press cotton texture strength bound to this cutout
      hingeY = null,             // optional pop-up fold hinge Y in world space
      hingeX = null,
      hingeOpen = 1.0,           // 0..1 pop-up tilt-up progress
    } = opts || {};

    const pad = Math.ceil((edgePx + bevelPx + 10) * resScale);
    const bw = Math.ceil(box.width * resScale) + pad * 2;
    const bh = Math.ceil(box.height * resScale) + pad * 2;
    ensureSize(bw, bh);

    const ox = -box.left * resScale + pad;
    const oy = -box.top * resScale + pad;

    // 1. Render articulated rig/prop into artCvs
    artCtx.setTransform(1, 0, 0, 1, 0, 0);
    artCtx.clearRect(0, 0, bw, bh);
    artCtx.save();
    artCtx.translate(ox, oy);
    artCtx.scale(resScale, resScale);
    drawArtFn(artCtx);
    artCtx.restore();

    // 2. Bind cold-press cotton paper grain directly to this cutout's pixels (moves WITH the rig!)
    if (grainAlpha > 0.01) {
      artCtx.save();
      artCtx.globalCompositeOperation = 'source-atop';
      // Soft multiply tooth + fiber highlights locked to local cutout coordinates
      artCtx.globalAlpha = grainAlpha;
      artCtx.fillStyle = localPaperPat;
      artCtx.fillRect(0, 0, bw, bh);
      artCtx.restore();
    }

    // 3. Build crisp expanded cream cardstock cutout border (12-angle dilation)
    const eScaled = edgePx * resScale;
    const bScaled = bevelPx * resScale;
    makeSolidMatte(bw, bh, edgeColor);

    ringCtx.setTransform(1, 0, 0, 1, 0, 0);
    ringCtx.clearRect(0, 0, bw, bh);
    for (const [ux, uy] of ANGLES) {
      ringCtx.drawImage(matteCvs, 0, 0, bw, bh, ux * eScaled, uy * eScaled, bw, bh);
    }
    ringCtx.drawImage(matteCvs, 0, 0, bw, bh, 0, 0, bw, bh);

    // 4. Composite onto dstCtx with optional Pop-Up Hinge fold transform!
    const dstX = box.left - pad / resScale;
    const dstY = box.top - pad / resScale;
    const dstW = bw / resScale;
    const dstH = bh / resScale;

    dstCtx.save();
    if (hingeY !== null && hingeOpen < 0.999) {
      applyPopupHinge(dstCtx, hingeX ?? (box.left + box.width * 0.5), hingeY, hingeOpen);
    }

    // 4a. Z-depth-scaled soft cast shadow onto background paper layer!
    const sh = shadowOverride || depthShadowParams(zDelta, lightDir);
    if (sh.alpha > 0.02) {
      makeSolidMatte(bw, bh, `rgba(6, 15, 28, ${sh.alpha.toFixed(3)})`);
      dstCtx.save();
      dstCtx.shadowColor = `rgba(5, 13, 24, ${sh.alpha.toFixed(3)})`;
      dstCtx.shadowBlur = sh.blur;
      dstCtx.shadowOffsetX = sh.dx;
      dstCtx.shadowOffsetY = sh.dy;
      dstCtx.drawImage(matteCvs, 0, 0, bw, bh, dstX, dstY, dstW, dstH);
      dstCtx.restore();
    }

    // 4b. Shaded 300gsm cardstock thickness bevel (opposite key light)
    makeSolidMatte(bw, bh, bevelColor);
    dstCtx.drawImage(
      matteCvs, 0, 0, bw, bh,
      dstX - lightDir[0] * (bevelPx + edgePx * 0.55),
      dstY - lightDir[1] * (bevelPx + edgePx * 0.55),
      dstW, dstH,
    );

    // 4c. Crisp 300gsm cream cut paper border (paper_cutout_edge)
    dstCtx.drawImage(ringCvs, 0, 0, bw, bh, dstX, dstY, dstW, dstH);

    // 4d. Bright top-edge highlight + warm golden/cyan paper rim-light facing light source!
    if (rimAlpha > 0.03) {
      makeSolidMatte(bw, bh, hexRgba(rimColor, clamp(rimAlpha * 1.15, 0, 0.95)));
      dstCtx.save();
      dstCtx.globalCompositeOperation = 'lighter';
      dstCtx.drawImage(
        matteCvs, 0, 0, bw, bh,
        dstX + lightDir[0] * (edgePx * 0.72),
        dstY + lightDir[1] * (edgePx * 0.72),
        dstW, dstH,
      );
      dstCtx.restore();
    }
    // Crisp specular cream paper bevel edge facing top-light
    makeSolidMatte(bw, bh, 'rgba(255, 253, 244, 0.52)');
    dstCtx.drawImage(
      matteCvs, 0, 0, bw, bh,
      dstX + lightDir[0] * 1.6,
      dstY + lightDir[1] * 1.6,
      dstW, dstH,
    );

    // 4e. Final textured, paper-grained character/prop artwork right on top!
    dstCtx.drawImage(artCvs, 0, 0, bw, bh, dstX, dstY, dstW, dstH);

    dstCtx.restore();
  }

  return { drawCutout, localPaperPat };
}
