// Episode 2 v2 Multi-Layer Puppet Characters (imageCard cutouts from ep2_sheet.png, >= 0.03 Z-spacing)
import * as THREE from 'three';
import { imageCard } from 'papercraft/lib/paperkit-3d.js';

const CUTOUT_BASE = '../../assets_library/cutouts/ep2_mui_dai/';
const CUTOUT_FILES = [
  'boy_full', 'boy_torso', 'boy_arm_l', 'boy_arm_r', 'boy_leg_l', 'boy_leg_r',
  'head_pout_longnose', 'head_shock_nonose', 'head_sad_nonose', 'head_happy_longnose',
  'bee_body', 'bee_wing_top', 'bee_wing_bottom',
  'bird_closed', 'bird_open', 'bird_wing',
  'apple', 'sunflower', 'flower_cluster',
];

export async function loadEp2V2Cutouts() {
  const entries = await Promise.all(CUTOUT_FILES.map((name) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve([name, img]);
    img.onerror = () => reject(new Error(`Failed to load cutout: ${name}.png`));
    img.src = `${CUTOUT_BASE}${name}.png`;
  })));
  return Object.fromEntries(entries);
}

const makeCut = (img, paper, { height = 2.0, thickness = 0.036, flipX = false, contact = 0.1, tooth = 0.22 } = {}) =>
  imageCard(img, {
    height,
    paper,
    thickness,
    back: 'mirror',
    flipX,
    contact,
    tooth,
    rim: 0, // sheet has clean hand-drawn watercolor outlines
    alphaTest: 0.4,
  });

/**
 * 1. Bé Mũi Dài Multi-Layer Cutout Puppet:
 * - 'walkR' / 'walkL': coherent full-body cardstock silhouette
 * - 'express': articulated torso + swinging arms + alternating legs + 4 distinct head cards at z=+0.095:
 *   'pout' (long nose angry) | 'shock' (no nose!) | 'sad' (no nose sad) | 'happy' (long nose joyful)
 */
export function createBoyRig(H, cuts, { x = -3.4, z = -0.8, yaw = 0.05 } = {}) {
  const root = new THREE.Group();

  const walkR = makeCut(cuts.boy_full, H.paper, { height: 2.45, thickness: 0.044, flipX: false });
  const walkL = makeCut(cuts.boy_full, H.paper, { height: 2.45, thickness: 0.044, flipX: true });
  walkL.visible = false;

  const express = new THREE.Group();

  // Legs with independent hip pivots for playful stomping / stepping
  const legLCard = makeCut(cuts.boy_leg_l, H.paper, { height: 0.88, thickness: 0.03 });
  const legLPivot = new THREE.Group();
  legLPivot.position.set(-0.17, 0.0, -0.045);
  legLPivot.add(legLCard);

  const legRCard = makeCut(cuts.boy_leg_r, H.paper, { height: 0.88, thickness: 0.03 });
  const legRPivot = new THREE.Group();
  legRPivot.position.set(0.16, 0.0, 0.038);
  legRPivot.add(legRCard);

  // Shirt + Olive shorts torso (spans z [-0.021, +0.021])
  const torso = makeCut(cuts.boy_torso, H.paper, { height: 1.12, thickness: 0.042, contact: 0.06 });
  torso.position.set(0.0, 0.62, 0.0);

  // Articulated arms hinged at shoulders (y_shoulder ~ 1.44)
  const armLCard = makeCut(cuts.boy_arm_l, H.paper, { height: 0.84, thickness: 0.028, contact: 0 });
  armLCard.position.set(-0.05, -0.78, 0);
  const armLPivot = new THREE.Group();
  armLPivot.position.set(-0.22, 1.44, -0.048);
  armLPivot.add(armLCard);

  const armRCard = makeCut(cuts.boy_arm_r, H.paper, { height: 0.84, thickness: 0.028, contact: 0 });
  armRCard.position.set(0.05, -0.78, 0);
  const armRPivot = new THREE.Group();
  armRPivot.position.set(0.22, 1.44, 0.048);
  armRPivot.add(armRCard);

  // 4 Expressive Heads spaced >= 0.047 units clear in front of front arm layer!
  const hPout = makeCut(cuts.head_pout_longnose, H.paper, { height: 0.98, thickness: 0.034, contact: 0.03 });
  const hShock = makeCut(cuts.head_shock_nonose, H.paper, { height: 0.98, thickness: 0.034, contact: 0.03 });
  const hSad = makeCut(cuts.head_sad_nonose, H.paper, { height: 0.98, thickness: 0.034, contact: 0.03 });
  const hHappy = makeCut(cuts.head_happy_longnose, H.paper, { height: 0.98, thickness: 0.034, contact: 0.03 });

  const headPivot = new THREE.Group();
  headPivot.position.set(0.0, 1.56, 0.095);
  headPivot.add(hPout, hShock, hSad, hHappy);

  express.add(legLPivot, torso, legRPivot, armLPivot, armRPivot, headPivot);
  express.visible = false;

  root.add(walkR, walkL, express);
  const handle = H.popup(null, null, { node: root, height: 2.45, x, z, yaw, sway: 0.14 });

  const setPose = ({ mode = 'walkR', expr = 'happy', armLAngle = 0, armRAngle = 0, legStomp = 0, headTilt = 0 } = {}) => {
    walkR.visible = mode === 'walkR';
    walkL.visible = mode === 'walkL';
    express.visible = mode === 'express';

    hPout.visible = expr === 'pout';
    hShock.visible = expr === 'shock';
    hSad.visible = expr === 'sad';
    hHappy.visible = expr === 'happy';

    armLPivot.rotation.z = armLAngle;
    armRPivot.rotation.z = armRAngle;
    legLPivot.position.y = Math.max(0, legStomp);
    legRPivot.position.y = Math.max(0, -legStomp);
    headPivot.rotation.z = headTilt;
  };

  return { handle, root, setPose };
}

/**
 * 2. Yellow Bee Rig ("Chú Ong Vàng") with continuous fluttering dual paper wings:
 */
export function createBeeRig(H, cuts, { x = 4.5, y = 1.85, z = -1.6 } = {}) {
  const root = new THREE.Group();

  const buildSide = (flipX) => {
    const g = new THREE.Group();
    const s = flipX ? -1 : 1;
    const body = makeCut(cuts.bee_body, H.paper, { height: 0.78, thickness: 0.034, flipX, contact: 0 });
    body.position.y = -0.38;

    const wingTop = makeCut(cuts.bee_wing_top, H.paper, { height: 0.36, thickness: 0.02, flipX, contact: 0 });
    wingTop.position.set(-0.08 * s, 0.02, 0);
    const wtPivot = new THREE.Group();
    wtPivot.position.set(-0.08 * s, 0.14, 0.042);
    wtPivot.add(wingTop);

    const wingBot = makeCut(cuts.bee_wing_bottom, H.paper, { height: 0.28, thickness: 0.02, flipX, contact: 0 });
    wingBot.position.set(-0.10 * s, 0.02, 0);
    const wbPivot = new THREE.Group();
    wbPivot.position.set(-0.10 * s, 0.08, -0.042);
    wbPivot.add(wingBot);

    g.add(wbPivot, body, wtPivot);
    return { g, wtPivot, wbPivot };
  };

  const right = buildSide(false);
  const left = buildSide(true);
  right.g.visible = false;
  root.add(left.g, right.g);
  root.position.set(x, y, z);
  H.scene.add(root);

  const update = (facingRight, wingBeat) => {
    right.g.visible = !!facingRight;
    left.g.visible = !facingRight;
    const cur = facingRight ? right : left;
    cur.wtPivot.rotation.z = wingBeat;
    cur.wbPivot.rotation.z = -wingBeat * 0.85;
  };
  return { group: root, update };
}

/**
 * 3. Nightingale Rig ("Cô Họa Mi") with perched/singing open-beak toggle & articulated wing flap:
 */
export function createNightingaleRig(H, cuts, { x = 6.2, y = 2.0, z = -2.0 } = {}) {
  const root = new THREE.Group();

  const buildSide = (facingRight) => {
    const g = new THREE.Group();
    const s = facingRight ? 1 : -1;
    // bird_closed faces left natively (flipX = facingRight); bird_open faces right natively (flipX = !facingRight)
    const closed = makeCut(cuts.bird_closed, H.paper, { height: 0.78, thickness: 0.036, flipX: facingRight, contact: 0 });
    const open = makeCut(cuts.bird_open, H.paper, { height: 0.80, thickness: 0.036, flipX: !facingRight, contact: 0 });
    open.visible = false;

    const wingCard = makeCut(cuts.bird_wing, H.paper, { height: 0.46, thickness: 0.022, flipX: !facingRight, contact: 0 });
    wingCard.position.set(-0.18 * s, -0.18, 0);
    const wingPivot = new THREE.Group();
    wingPivot.position.set(0.02 * s, 0.46, 0.045);
    wingPivot.add(wingCard);

    g.add(closed, open, wingPivot);
    return { g, closed, open, wingPivot };
  };

  const left = buildSide(false);
  const right = buildSide(true);
  right.g.visible = false;
  root.add(left.g, right.g);
  root.position.set(x, y, z);
  H.scene.add(root);

  const update = ({ facingRight = false, singing = false, wingFlap = 0 } = {}) => {
    right.g.visible = !!facingRight;
    left.g.visible = !facingRight;
    const cur = facingRight ? right : left;
    cur.closed.visible = !singing;
    cur.open.visible = !!singing;
    cur.wingPivot.rotation.z = wingFlap;
  };
  return { group: root, update };
}
