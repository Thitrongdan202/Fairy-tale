// Episode 3 Cutout Rigs (from assets_library/cutouts/ep3_cu_cai/) & Watercolor Cabbage Papercraft Props
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { imageCard, makeCard } from 'papercraft/lib/paperkit-3d.js';
import { EP3_PALETTE as C } from './theme.js';

const CUTOUT_BASE = '../../assets_library/cutouts/ep3_cu_cai/';
const CUTOUT_FILES = [
  'bunny_full', 'bunny_body_scarf', 'bunny_arm_l', 'bunny_arm_r',
  'bunny_leg_l', 'bunny_leg_r', 'bunny_tail',
  'bunny_head_normal', 'bunny_head_cold', 'bunny_head_surprised', 'bunny_head_happy',
  'bunny_face_sleep',
  'goat_full', 'goat_body_sweater', 'goat_head', 'goat_eyes_patch', 'goat_sleep_eyes',
  'deer_full',
  'radish_whole', 'radish_bitten', 'radish_leaf_1', 'radish_leaf_2',
];

export async function loadEp3Cutouts() {
  const entries = await Promise.all(CUTOUT_FILES.map((name) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve([name, img]);
    img.onerror = () => reject(new Error(`Failed to load cutout: ${name}.png`));
    img.src = `${CUTOUT_BASE}${name}.png`;
  })));
  return Object.fromEntries(entries);
}

const makeCut = (img, paper, { height = 2.0, thickness = 0.036, flipX = false, contact = 0.12, tooth = 0.24 } = {}) =>
  imageCard(img, {
    height,
    paper,
    thickness,
    back: 'mirror',
    flipX,
    contact,
    tooth,
    rim: 0, // sheet artwork already has crisp dark brown watercolor outlines
    alphaTest: 0.4,
  });

/**
 * 1. Bunny Puppet Rig ("Thỏ con"):
 * - 'walkR' / 'walkL': cohesive full silhouette wearing blue winter scarf facing right or left
 * - 'express': modular layered doll with articulated scarf body, hinged arms/legs, and 4 expressive heads
 *   (normal | cold | surprised | happy | sleep under quilt blanket!)
 */
export function createBunnyRig(H, cuts, { x = -8.8, z = 0.5, yaw = 0.1 } = {}) {
  const root = new THREE.Group();

  // Hopping full silhouettes (right & left)
  const walkR = makeCut(cuts.bunny_full, H.paper, { height: 2.05, thickness: 0.044, flipX: false });
  const walkL = makeCut(cuts.bunny_full, H.paper, { height: 2.05, thickness: 0.044, flipX: true });
  walkL.visible = false;

  // Modular expressive front/3-4 doll for close-ups & expressions (spaced >= 0.03 on Z!)
  const express = new THREE.Group();
  const body = makeCut(cuts.bunny_body_scarf, H.paper, { height: 0.94, thickness: 0.04, contact: 0.08 });
  body.position.set(0, 0.36, 0.0);

  const legL = makeCut(cuts.bunny_leg_l, H.paper, { height: 0.62, thickness: 0.032 });
  legL.position.set(-0.22, 0.0, -0.048);
  const legR = makeCut(cuts.bunny_leg_r, H.paper, { height: 0.62, thickness: 0.032 });
  legR.position.set(0.20, 0.0, 0.048);

  const armL = makeCut(cuts.bunny_arm_l, H.paper, { height: 0.45, thickness: 0.028, contact: 0 });
  armL.position.set(-0.34, 0.68, -0.048);
  const armR = makeCut(cuts.bunny_arm_r, H.paper, { height: 0.45, thickness: 0.028, contact: 0 });
  armR.position.set(0.32, 0.66, 0.048);

  const headNormal = makeCut(cuts.bunny_head_normal, H.paper, { height: 1.12, thickness: 0.034, contact: 0.04 });
  const headCold = makeCut(cuts.bunny_head_cold, H.paper, { height: 1.10, thickness: 0.034, contact: 0.04 });
  const headSurp = makeCut(cuts.bunny_head_surprised, H.paper, { height: 1.10, thickness: 0.034, contact: 0.04 });
  const headHappy = makeCut(cuts.bunny_head_happy, H.paper, { height: 1.02, thickness: 0.034, contact: 0.04 });

  [headNormal, headCold, headSurp, headHappy].forEach((hm) => hm.position.set(0.0, 1.02, 0.088));
  headCold.visible = headSurp.visible = headHappy.visible = false;

  // Sleeping eyes sticker mounted cleanly at z = +0.122 over headNormal's lower face area
  const sleepOverlay = makeCut(cuts.bunny_face_sleep, H.paper, { height: 0.36, thickness: 0.018, contact: 0 });
  sleepOverlay.position.set(-0.02, 1.14, 0.122);
  sleepOverlay.visible = false;

  express.add(legL, body, legR, armL, armR, headNormal, headCold, headSurp, headHappy, sleepOverlay);
  express.visible = false;

  root.add(walkR, walkL, express);
  const handle = H.popup(null, null, { node: root, height: 2.05, x, z, yaw, sway: 0.16 });

  const setPose = ({ mode = 'walkR', expr = 'normal', shiver = 0, waveArm = 0 } = {}) => {
    walkR.visible = mode === 'walkR';
    walkL.visible = mode === 'walkL';
    express.visible = mode === 'express';

    headNormal.visible = expr === 'normal' || expr === 'sleep';
    headCold.visible = expr === 'cold';
    headSurp.visible = expr === 'surprised';
    headHappy.visible = expr === 'happy';
    sleepOverlay.visible = expr === 'sleep';

    if (mode === 'express') {
      express.position.x = shiver;
      armL.rotation.z = waveArm;
      armR.rotation.z = -waveArm * 0.7;
    } else {
      express.position.x = 0;
    }
  };

  return { handle, root, setPose };
}

/**
 * 2. Goat Puppet Rig ("Dê con mặc áo len vàng vá"):
 */
export function createGoatRig(H, cuts, { x = 0.6, z = -4.2, yaw = 0.0 } = {}) {
  const root = new THREE.Group();

  const walkR = makeCut(cuts.goat_full, H.paper, { height: 1.98, thickness: 0.044, flipX: false });
  const walkL = makeCut(cuts.goat_full, H.paper, { height: 1.98, thickness: 0.044, flipX: true });
  walkL.visible = false;

  // Expressive front-head modular closeup pose
  const express = new THREE.Group();
  const body = makeCut(cuts.goat_body_sweater, H.paper, { height: 1.32, thickness: 0.04, contact: 0.1 });
  body.position.set(0.15, 0.0, 0.0);
  const head = makeCut(cuts.goat_head, H.paper, { height: 1.15, thickness: 0.034, contact: 0.04 });
  head.position.set(-0.34, 0.72, 0.068);
  express.add(body, head);
  express.visible = false;

  root.add(walkR, walkL, express);
  const handle = H.popup(null, null, { node: root, height: 1.98, x, z, yaw, sway: 0.16 });

  const setPose = ({ mode = 'walkR', headNod = 0 } = {}) => {
    walkR.visible = mode === 'walkR';
    walkL.visible = mode === 'walkL';
    express.visible = mode === 'express';
    head.rotation.z = headNod;
  };

  return { handle, root, setPose };
}

/**
 * 3. Deer Puppet Rig ("Hươu con đeo khăn đỏ"):
 */
export function createDeerRig(H, cuts, { x = 9.4, z = 0.4, yaw = -0.1 } = {}) {
  const root = new THREE.Group();
  const walkR = makeCut(cuts.deer_full, H.paper, { height: 2.22, thickness: 0.044, flipX: false });
  const walkL = makeCut(cuts.deer_full, H.paper, { height: 2.22, thickness: 0.044, flipX: true });
  walkL.visible = false;

  root.add(walkR, walkL);
  const handle = H.popup(null, null, { node: root, height: 2.22, x, z, yaw, sway: 0.16 });

  const setPose = ({ facingRight = true } = {}) => {
    walkR.visible = !!facingRight;
    walkL.visible = !facingRight;
  };
  return { handle, root, setPose };
}

/**
 * 4. White Radish Prop ("Củ cải trắng nguyên" & "Củ cải trắng cắn dở"):
 */
export function createRadishProp(H, cuts, { bitten = false, height = 0.92 } = {}) {
  const img = bitten ? cuts.radish_bitten : cuts.radish_whole;
  const mesh = makeCut(img, H.paper, { height, thickness: 0.036, contact: 0.04, tooth: 0.22 });
  const group = new THREE.Group();
  group.add(mesh);
  H.scene.add(group);
  return { group, mesh };
}

/**
 * Foreground Snow Mound + 2 Planted Whole Radishes peeking leaf-tops from under snow:
 */
export function createSnowRadishPatch(H, cuts, { x = -0.4, z = 2.8 } = {}) {
  const root = new THREE.Group();
  root.position.set(x, 0.02, z);

  // Back & front soft snowdrift lips cradling the 2 radishes cleanly at different Z
  const moundPaint = (P) => {
    P.gradient('#ffffff', C.snowShadow, 0.16);
    P.felt(0.42);
    P.innerShade('#6c89a6', { alpha: 0.14, blurPx: 4 });
  };
  const backMound = makeCard(P2.shape.mound(P2.rng(3101), { w: 2.8, h: 0.65, lobes: 5, depth: 0.2 }), {
    paper: H.paper, paint: moundPaint, thickness: 0.05, edgeWidth: 0.045, folds: ['bottom'], seed: 3102,
  });
  backMound.position.set(0, 0, -0.14);

  const frontMound = makeCard(P2.shape.mound(P2.rng(3103), { w: 2.55, h: 0.56, lobes: 5, depth: 0.22 }), {
    paper: H.paper, paint: moundPaint, thickness: 0.05, edgeWidth: 0.045, folds: ['bottom'], seed: 3104,
  });
  frontMound.position.set(0, 0, 0.14);

  const r1 = makeCut(cuts.radish_whole, H.paper, { height: 1.5, thickness: 0.036, contact: 0.02 });
  r1.position.set(-0.55, -0.78, -0.02);
  r1.rotation.z = 0.08;

  const r2 = makeCut(cuts.radish_whole, H.paper, { height: 1.44, thickness: 0.036, contact: 0.02, flipX: true });
  r2.position.set(0.55, -0.76, 0.04);
  r2.rotation.z = -0.09;

  root.add(backMound, r1, r2, frontMound);
  const handle = H.popup(null, null, { node: root, height: 1.3, x, z, yaw: 0, sway: 0.08 });

  const setPull = (pullA = 0, pullB = 0, showA = true, showB = true) => {
    r1.visible = showA;
    r2.visible = showB;
    r1.position.y = -0.78 + pullA * 0.96;
    r2.position.y = -0.76 + pullB * 0.94;
  };
  return { handle, root, setPull };
}

/**
 * 5. Watercolor-Matched Green Cabbage Papercraft Prop (Whole & Half-Eaten for Goat foraging scene):
 */
export function createCabbageProp(H, { bitten = false, height = 0.72 } = {}) {
  const paintWhole = (P) => {
    const { g } = P;
    P.gradient('#b8d696', '#79a356', 0.22);
    P.felt(0.45);
    // Layered outer leaf scallops & cream central veins
    P.layer((lg) => {
      lg.fillStyle = '#9ac075';
      P2.draw2.ell(lg, -0.18, 0.28, 0.24, 0.26, 0.25);
      P2.draw2.ell(lg, 0.18, 0.28, 0.24, 0.26, -0.25);
      lg.fillStyle = '#cbe0ae';
      P2.draw2.ell(lg, 0, 0.35, 0.20, 0.22);
    }, '#9ac075', { shadow: 0.6, lip: 0.7 });
    P.draw(() => {
      g.strokeStyle = 'rgba(244,248,232,0.75)';
      g.lineWidth = 0.028;
      g.beginPath();
      g.moveTo(0, 0.06); g.quadraticCurveTo(-0.08, 0.26, -0.16, 0.44);
      g.moveTo(0, 0.06); g.quadraticCurveTo(0.08, 0.26, 0.16, 0.44);
      g.stroke();
    });
    P.innerShade('#3b4a26', { alpha: 0.22, blurPx: 4 });
  };

  const paintHalf = (P) => {
    const { g } = P;
    P.gradient('#b8d696', '#79a356', 0.2);
    P.felt(0.45);
    // Cream-white inner cabbage cross-section exposed on bitten right side!
    P.layer((lg) => {
      lg.fillStyle = '#f2f5e4';
      P2.draw2.ell(lg, 0.08, 0.30, 0.20, 0.22, -0.2);
      lg.fillStyle = '#d4e2ba';
      P2.draw2.ell(lg, 0.04, 0.28, 0.12, 0.14, -0.2);
    }, '#f2f5e4', { shadow: 0.45, lip: 0.6 });
    P.innerShade('#3b4a26', { alpha: 0.2, blurPx: 4 });
  };

  const pts = bitten
    ? P2.shape.fromDrawing((g) => {
        P2.draw2.ell(g, -0.10, 0.32, 0.26, 0.28);
        P2.draw2.ell(g, 0.08, 0.22, 0.22, 0.20);
      }, { w: 1.0, h: 0.9, res: 80, name: 'cabbage_half' })
    : P2.shape.fromDrawing((g) => {
        P2.draw2.ell(g, 0, 0.34, 0.34, 0.32);
        P2.draw2.ell(g, -0.16, 0.24, 0.22, 0.20);
        P2.draw2.ell(g, 0.16, 0.24, 0.22, 0.20);
      }, { w: 1.1, h: 0.9, res: 80, name: 'cabbage_whole' });

  const card = makeCard(pts, {
    paper: H.paper,
    paint: bitten ? paintHalf : paintWhole,
    thickness: 0.04,
    edgeWidth: 0.038,
    pxPerUnit: 88,
    effects: 1,
    seed: bitten ? 3210 : 3201,
    folds: [],
    back: 'mirror',
  });
  card.scale.setScalar(height / 0.68);
  const group = new THREE.Group();
  group.add(card);
  H.scene.add(group);
  return { group };
}
