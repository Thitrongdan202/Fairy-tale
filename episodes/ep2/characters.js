// Custom 3D papercraft characters, flowers, apple tree & props for Episode 2: "Cậu bé mũi dài"
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, layeredCard } from 'papercraft/lib/paperkit-3d.js';

export const EP2_PALETTE = {
  ground: '#dae0bc',
  washA: '#c6d1a4',
  washB: '#e5e3c1',
  path: '#f1e5c8',
  pathEdge: '#bbc495',
  leafA: '#729c68',
  leafB: '#8eb174',
  leafC: '#648c5c',
  trunk: '#785036',
  ink: '#3d291c',

  sunPetal: '#f5be3d',
  sunPetalLight: '#fad86b',
  sunCenter: '#6b4228',

  roseRed: '#d64545',
  roseLight: '#eb7a75',
  carnationRed: '#e35b4f',
  carnationLight: '#f28b7e',

  appleRed: '#cf3832',
  appleLight: '#e8685c',

  skin: '#f7cfa8',
  hair: '#69432a',
  shirt: '#f0b85c',
  shirtStripe: '#e3963e',
  overalls: '#6b8fb3',
  overallsDark: '#4f7194',
  shoes: '#784e34',

  beeYellow: '#f5c842',
  beeStripe: '#473020',
  beeWing: '#fcf6e6',

  birdBrown: '#9c7456',
  birdCream: '#f3e6cc',
  birdBeak: '#e89243',
};

/**
 * Bé Mũi Dài: 3D layered paper puppet with a real protruding V-folded 3D paper nose,
 * swappable expressions ('normal' | 'grumpy' | 'surprised' | 'happy'), and crossed arms for grumpy beat.
 */
export function createLongNoseBoy(H, { x = -4.5, z = 0.8, yaw = 0.35 } = {}) {
  const C = EP2_PALETTE;
  const opts = H.cardOpts(x, z, 1);

  // Base body + overalls + head silhouette (no nose/face marks baked on, so expressions & 3D nose sit cleanly in front)
  const [bodyPts, bodyPaint] = P2.drawnPiece((g, ink) => {
    // Shoes & legs
    g.fillStyle = ink(C.shoes);
    P2.draw2.rect(g, -0.40, 0, 0.30, 0.24, 0.08);
    P2.draw2.rect(g, 0.10, 0, 0.30, 0.24, 0.08);
    g.fillStyle = ink(C.overallsDark);
    P2.draw2.rect(g, -0.36, 0.18, 0.24, 0.56, 0.06);
    P2.draw2.rect(g, 0.12, 0.18, 0.24, 0.56, 0.06);

    // Shirt shoulders & collar
    g.fillStyle = ink(C.shirt);
    P2.draw2.ell(g, 0, 1.15, 0.52, 0.42, 0);

    // Overalls bib & shorts
    g.fillStyle = ink(C.overalls);
    P2.draw2.rect(g, -0.42, 0.64, 0.84, 0.48, 0.14);
    P2.draw2.rect(g, -0.28, 0.96, 0.56, 0.44, 0.08);

    // Straps & brass buttons
    g.fillStyle = ink(C.overallsDark);
    P2.draw2.rect(g, -0.28, 1.05, 0.12, 0.38, 0.04);
    P2.draw2.rect(g, 0.16, 1.05, 0.12, 0.38, 0.04);
    g.fillStyle = ink('#f5cf6b', 'print');
    g.beginPath(); g.arc(-0.22, 1.12, 0.045, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0.22, 1.12, 0.045, 0, Math.PI * 2); g.fill();

    // Ears (left & right, slightly visible)
    g.fillStyle = ink(C.skin);
    P2.draw2.ell(g, -0.46, 1.88, 0.12, 0.15, 0);
    P2.draw2.ell(g, 0.46, 1.88, 0.12, 0.15, 0);

    // Rounded head
    g.fillStyle = ink(C.skin);
    P2.draw2.ell(g, 0, 1.92, 0.48, 0.46, 0);

    // Hair tuft cap
    g.fillStyle = ink(C.hair);
    P2.draw2.ell(g, 0, 2.28, 0.50, 0.24, 0);
    P2.fillLeaf(g, -0.12, 2.38, 0.32, 1.25, 0.35);
    P2.fillLeaf(g, 0.08, 2.40, 0.28, 0.85, 0.35);
  }, { w: 1.5, h: 2.8, res: 84, name: 'boy-body' });

  const bodyCard = makeCard(bodyPts, { ...opts, paint: bodyPaint, back: 'mirror', seed: 510 });

  // Open arms (connected across chest behind bib so fromDrawing keeps BOTH arms!) vs Crossed arms (grumpy)
  const makeArms = (crossed) => {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      if (!crossed) {
        g.fillStyle = ink(C.shirt);
        P2.draw2.rect(g, -0.45, 1.06, 0.90, 0.28, 0.08);
        P2.fillLeaf(g, -0.42, 1.30, 0.48, -2.28, 0.32);
        P2.fillLeaf(g, 0.42, 1.30, 0.48, -0.86, 0.32);
        g.fillStyle = ink(C.skin);
        P2.draw2.ell(g, -0.69, 0.94, 0.115, 0.115, 0);
        P2.draw2.ell(g, 0.69, 0.94, 0.115, 0.115, 0);
      } else {
        g.fillStyle = ink(C.shirt);
        P2.draw2.rect(g, -0.52, 1.02, 1.04, 0.26, 0.12);
        g.fillStyle = ink(C.shirtStripe);
        P2.draw2.rect(g, -0.38, 1.06, 0.76, 0.18, 0.08);
        g.fillStyle = ink(C.skin);
        P2.draw2.ell(g, -0.36, 1.15, 0.10, 0.09, 0);
        P2.draw2.ell(g, 0.36, 1.15, 0.10, 0.09, 0);
      }
    }, { w: 1.9, h: 1.6, res: 80, name: crossed ? 'arms-x' : 'arms-open' });
    const card = makeCard(pts, { ...opts, paint, back: 'mirror', seed: crossed ? 515 : 514, folds: [] });
    card.position.set(0, 0, crossed ? 0.09 : -0.05);
    return card;
  };
  const armsOpen = makeArms(false);
  const armsCrossed = makeArms(true);
  armsCrossed.visible = false;

  // Facial expressions on a clean cheek/eye/mouth oval card at z = +0.09 (never z-fights)
  const facePts = P2.shape.roundedRect(0.76, 0.66, 0.28);
  const makeFace = (mood) => {
    const card = makeCard(facePts, {
      ...opts,
      thickness: 0.03,
      edgeWidth: 0,
      contact: null,
      seed: 520 + mood.length,
      back: 'mirror',
      folds: [],
      paint: (P) => {
        const { g } = P;
        P.fill(C.skin);
        P.draw(() => {
          // Rosy cheeks
          g.fillStyle = '#f29e8e';
          g.beginPath(); g.ellipse(-0.24, 0.24, 0.09, 0.055, 0, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.ellipse(0.24, 0.24, 0.09, 0.055, 0, 0, Math.PI * 2); g.fill();

          // Eyes
          g.fillStyle = C.ink;
          if (mood === 'happy') {
            // Cheerful curved smiling eyes
            g.strokeStyle = C.ink; g.lineWidth = 0.045; g.lineCap = 'round';
            for (const ex of [-0.17, 0.17]) {
              g.beginPath(); g.arc(ex, 0.38, 0.075, 0.2, Math.PI - 0.2); g.stroke();
            }
          } else {
            const er = mood === 'surprised' ? 0.068 : 0.054;
            g.beginPath(); g.arc(-0.17, 0.40, er, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.arc(0.17, 0.40, er, 0, Math.PI * 2); g.fill();
            g.fillStyle = '#fff9ee';
            g.beginPath(); g.arc(-0.185, 0.42, 0.02, 0, Math.PI * 2); g.fill();
            g.beginPath(); g.arc(0.155, 0.42, 0.02, 0, Math.PI * 2); g.fill();
          }

          // Eyebrows
          g.strokeStyle = C.hair; g.lineWidth = 0.04; g.lineCap = 'round';
          if (mood === 'grumpy') {
            g.beginPath(); g.moveTo(-0.25, 0.53); g.lineTo(-0.08, 0.47); g.stroke();
            g.beginPath(); g.moveTo(0.25, 0.53); g.lineTo(0.08, 0.47); g.stroke();
          } else if (mood === 'surprised') {
            g.beginPath(); g.arc(-0.17, 0.49, 0.09, 0.4, Math.PI - 0.4); g.stroke();
            g.beginPath(); g.arc(0.17, 0.49, 0.09, 0.4, Math.PI - 0.4); g.stroke();
          }

          // Mouth
          g.strokeStyle = C.ink; g.fillStyle = '#d4635c'; g.lineWidth = 0.04;
          if (mood === 'grumpy') {
            g.beginPath(); g.arc(0, 0.09, 0.11, 0.35, Math.PI - 0.35); g.stroke();
          } else if (mood === 'surprised') {
            g.beginPath(); g.ellipse(0, 0.14, 0.065, 0.085, 0, 0, Math.PI * 2); g.fill();
          } else if (mood === 'happy') {
            g.beginPath(); g.arc(0, 0.19, 0.13, Math.PI + 0.2, Math.PI * 2 - 0.2); g.fill();
          } else {
            g.beginPath(); g.arc(0, 0.20, 0.11, Math.PI + 0.3, Math.PI * 2 - 0.3); g.stroke();
          }
        });
      },
    });
    card.position.set(0, 1.56, 0.09);
    return card;
  };
  const faces = {
    normal: makeFace('normal'),
    grumpy: makeFace('grumpy'),
    surprised: makeFace('surprised'),
    happy: makeFace('happy'),
  };
  Object.values(faces).forEach((f, i) => { f.visible = i === 0; });

  // True 3D protruding V-folded paper nose extending out along +Z (0.72 units long!)
  const noseLen = 0.72;
  const nosePts = [[0, 0], [noseLen, 0.06], [noseLen + 0.06, 0.13], [noseLen, 0.20], [0, 0.26]];
  const nosePaint = (P) => {
    P.gradient('#fad8b6', '#e6b184', 0.2);
    P.felt(0.35);
    P.draw(() => {
      P.g.fillStyle = 'rgba(240,145,125,0.45)';
      P.g.beginPath();
      P.g.ellipse(noseLen * 0.92, 0.13, 0.07, 0.05, 0, 0, Math.PI * 2);
      P.g.fill();
    });
  };
  const noseL = makeCard(nosePts, { ...opts, thickness: 0.05, edgeWidth: 0.04, paint: nosePaint, back: 'mirror', seed: 531, folds: ['left'] });
  const noseR = makeCard(nosePts, { ...opts, thickness: 0.05, edgeWidth: 0.04, paint: nosePaint, back: 'mirror', seed: 532, folds: ['left'] });
  // Angle two V-fold planes around Y to point straight forward (+Z) like a crisp folded paper cone/fin
  noseL.rotation.y = -Math.PI / 2 + 0.18;
  noseR.rotation.y = -Math.PI / 2 - 0.18;
  noseL.position.set(-0.02, 0, 0);
  noseR.position.set(0.02, 0, 0);
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 1.78, 0.11);
  noseGroup.add(noseL, noseR);

  // Side-profile card facing RIGHT (+X) for walking across the garden & climbing/bumping the apple tree (broad-side to camera!)
  const [profPts, profPaint] = P2.drawnPiece((g, ink) => {
    // Stepping / reaching legs
    g.fillStyle = ink(C.shoes);
    P2.draw2.rect(g, -0.36, 0, 0.34, 0.22, 0.08);
    P2.draw2.rect(g, 0.14, 0.08, 0.34, 0.22, 0.08);
    g.fillStyle = ink(C.overallsDark);
    P2.draw2.rect(g, -0.32, 0.18, 0.24, 0.56, 0.06);
    P2.draw2.rect(g, 0.12, 0.24, 0.24, 0.54, 0.06);

    // Back arm swinging
    g.fillStyle = ink(C.shirtStripe);
    P2.fillLeaf(g, -0.14, 1.32, 0.48, -2.35, 0.32);

    // Torso & overalls
    g.fillStyle = ink(C.shirt);
    P2.draw2.ell(g, 0.02, 1.18, 0.42, 0.42, 0);
    g.fillStyle = ink(C.overalls);
    P2.draw2.rect(g, -0.30, 0.66, 0.64, 0.52, 0.12);
    P2.draw2.rect(g, -0.18, 1.02, 0.48, 0.38, 0.08);

    // Reaching front arm (extended toward right)
    g.fillStyle = ink(C.shirt);
    P2.fillLeaf(g, 0.18, 1.28, 0.54, 0.25, 0.30);
    g.fillStyle = ink(C.skin);
    P2.draw2.ell(g, 0.72, 1.42, 0.12, 0.11, 0);

    // Side-profile head & LONG PROTRUDING NOSE pointing right (+X)!
    g.fillStyle = ink(C.skin);
    P2.draw2.ell(g, 0.04, 1.92, 0.44, 0.45, 0);
    P2.draw2.poly(g, [[0.36, 1.96], [1.24, 1.88], [1.28, 1.81], [1.22, 1.74], [0.36, 1.72]]);

    // Hair tuft & cap back
    g.fillStyle = ink(C.hair);
    P2.draw2.ell(g, -0.06, 2.26, 0.46, 0.22, 0.18);
    P2.draw2.ell(g, -0.30, 2.02, 0.22, 0.28, 0.2);
    P2.fillLeaf(g, 0.10, 2.38, 0.30, 0.85, 0.34);

    // Printed side eye, rosy cheek, nose tip blush, ear, button
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(0.24, 1.98, 0.055, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(0.26, 2.00, 0.018, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#f29e8e', 'print');
    g.beginPath(); g.ellipse(0.14, 1.78, 0.10, 0.06, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(1.18, 1.82, 0.08, 0.055, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink(C.skin, 'print');
    g.beginPath(); g.ellipse(-0.08, 1.88, 0.09, 0.12, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#f5cf6b', 'print');
    g.beginPath(); g.arc(0.16, 1.15, 0.045, 0, Math.PI * 2); g.fill();
  }, { w: 2.8, h: 2.8, res: 86, name: 'boy-profile' });
  const profileCard = makeCard(profPts, { ...opts, paint: profPaint, back: 'mirror', seed: 540 });
  profileCard.visible = false;

  const frontGroup = new THREE.Group();
  frontGroup.add(bodyCard, armsOpen, armsCrossed, faces.normal, faces.grumpy, faces.surprised, faces.happy, noseGroup);

  const root = new THREE.Group();
  root.add(frontGroup, profileCard);
  root.scale.setScalar(1.25);

  const handle = H.popup(null, null, { node: root, height: 2.55 * 1.25, x, z, yaw, solid: 0.7 });
  handle.setPose = (mood = 'normal') => {
    const isProfile = mood === 'profile';
    frontGroup.visible = !isProfile;
    profileCard.visible = isProfile;
    if (!isProfile) {
      for (const [k, f] of Object.entries(faces)) f.visible = k === mood;
      armsOpen.visible = mood !== 'grumpy';
      armsCrossed.visible = mood === 'grumpy';
    }
  };
  return handle;
}

/**
 * Chú ong vàng (Golden striped paper bee with fluttering cream wings).
 */
export function createBee(H, { x = 2.0, z = 1.0 } = {}) {
  const C = EP2_PALETTE;
  const opts = H.cardOpts(x, z, 1);

  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // Stinger tail
    g.fillStyle = ink(C.beeStripe);
    P2.draw2.poly(g, [[-0.52, 0.40], [-0.74, 0.46], [-0.52, 0.54]]);

    // Plump oval body
    g.fillStyle = ink(C.beeYellow);
    P2.draw2.ell(g, -0.05, 0.48, 0.52, 0.36, 0);

    // Stripes
    g.fillStyle = ink(C.beeStripe, 'print');
    g.fillRect(-0.34, 0.18, 0.13, 0.60);
    g.fillRect(-0.08, 0.13, 0.14, 0.70);

    // Friendly head & antennae
    g.fillStyle = ink(C.beeYellow);
    P2.draw2.ell(g, 0.44, 0.54, 0.28, 0.27, 0);
    g.fillStyle = ink(C.beeStripe);
    P2.fillLimb(g, 0.46, 0.76, 0.52, 0.96, 0.62, 1.02, 0.07, 0.04);

    // Eye & smile
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(0.52, 0.58, 0.048, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(0.535, 0.595, 0.016, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#ef8f86', 'print');
    g.beginPath(); g.ellipse(0.46, 0.44, 0.075, 0.045, 0, 0, Math.PI * 2); g.fill();
  }, { w: 1.6, h: 1.25, res: 90, name: 'bee' });

  const body = makeCard(pts, { ...opts, paint, back: 'mirror', seed: 550, folds: [] });

  const wingPts = P2.shape.radial(P2.rng(551), { cx: 0, cy: 0.28, rx: 0.20, ry: 0.30, lobes: 4, depth: 0.08 });
  const wingPaint = (P) => {
    P.gradient('#fffdf5', '#efe5cc', 0.2);
    P.innerShade('#8b7555', { alpha: 0.15, blurPx: 3 });
  };
  const wingFront = makeCard(wingPts, { ...opts, thickness: 0.04, edgeWidth: 0.04, paint: wingPaint, back: 'mirror', seed: 552, folds: ['bottom'] });
  const wingBack = makeCard(wingPts, { ...opts, thickness: 0.04, edgeWidth: 0.04, paint: wingPaint, back: 'mirror', seed: 553, folds: ['bottom'] });
  wingFront.position.set(-0.08, 0.74, 0.09);
  wingBack.position.set(0.06, 0.74, -0.09);

  const root = new THREE.Group();
  root.add(body, wingFront, wingBack);
  root.position.set(x, 2.0, z);
  root.scale.setScalar(1.18);
  root.visible = false;
  H.scene.add(root);

  const updateWings = (t) => {
    const fl = Math.sin(t * 28.0) * 0.42;
    wingFront.rotation.x = 0.25 + fl;
    wingBack.rotation.x = -0.25 - fl;
  };
  return { group: root, updateWings };
}

/**
 * Cô chim họa mi (Chestnut & cream songbird with hinged wings for flight & apple-branch perch).
 */
export function createNightingale(H, { x = 0, z = 0 } = {}) {
  const C = EP2_PALETTE;
  const opts = H.cardOpts(x, z, 1);

  const drawBird = (g, ink) => {
    // Tail feathers on right (songbird faces left toward boy when perched on apple tree!)
    g.fillStyle = ink('#7d5a42');
    P2.fillLeaf(g, 0.36, 0.42, 0.72, 0.38, 0.26);

    // Body
    g.fillStyle = ink(C.birdBrown);
    P2.draw2.ell(g, 0, 0.50, 0.48, 0.36, -0.15);

    // Cream breast
    g.fillStyle = ink(C.birdCream);
    P2.draw2.ell(g, -0.18, 0.42, 0.28, 0.25, -0.2);

    // Head & crest
    g.fillStyle = ink(C.birdBrown);
    P2.draw2.ell(g, -0.34, 0.80, 0.28, 0.26, 0);
    P2.fillLeaf(g, -0.22, 0.96, 0.24, 0.95, 0.32);

    // Beak facing left
    g.fillStyle = ink(C.birdBeak);
    P2.draw2.poly(g, [[-0.56, 0.84], [-0.82, 0.78], [-0.56, 0.71]]);

    // Eye & cheek
    g.fillStyle = ink(C.ink, 'print');
    g.beginPath(); g.arc(-0.40, 0.84, 0.048, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#fff8ea', 'print');
    g.beginPath(); g.arc(-0.415, 0.855, 0.016, 0, Math.PI * 2); g.fill();
    g.fillStyle = ink('#e8998e', 'print');
    g.beginPath(); g.ellipse(-0.30, 0.72, 0.075, 0.045, 0, 0, Math.PI * 2); g.fill();
  };

  const [ptsL, paintL] = P2.drawnPiece(drawBird, { w: 2.35, h: 1.55, res: 88, name: 'nightingale' });
  const [ptsR, paintR] = P2.drawnPiece((g, ink) => { g.save(); g.scale(-1, 1); drawBird(g, ink); g.restore(); }, { w: 2.35, h: 1.55, res: 88, name: 'nightingale-r' });

  const bodyL = makeCard(ptsL, { ...opts, paint: paintL, seed: 560, folds: [] });
  const bodyR = makeCard(ptsR, { ...opts, paint: paintR, seed: 561, folds: [] });
  bodyR.visible = false;

  const wingPts = [[0, 0], [0.48, 0.12], [0.56, 0.32], [0.18, 0.36], [-0.08, 0.18]];
  const wingPaint = (P) => {
    P.gradient('#b38b6b', '#876348', 0.2);
    P.felt(0.45);
    P.innerShade(C.ink, { alpha: 0.2, blurPx: 4 });
  };
  const wing = makeCard(wingPts, { ...opts, thickness: 0.04, edgeWidth: 0.04, paint: wingPaint, back: 'mirror', seed: 562, folds: ['left'] });
  wing.position.set(0.05, 0.56, 0.09);

  const root = new THREE.Group();
  root.add(bodyL, bodyR, wing);
  root.scale.setScalar(1.18);
  root.visible = false;
  H.scene.add(root);

  const setFacingRight = (isRight) => {
    bodyL.visible = !isRight;
    bodyR.visible = !!isRight;
    wing.scale.x = isRight ? -1 : 1;
    wing.position.x = isRight ? -0.05 : 0.05;
  };
  const updateWing = (t, amp = 0.28, hz = 16.0) => {
    wing.rotation.z = Math.sin(t * hz) * amp;
  };
  return { group: root, updateWing, setFacingRight };
}

/**
 * Cây táo giấy lớn (Slotted cross tree laden with plump crimson paper apples).
 */
export function createAppleTree(H, { x = 9.2, z = -1.8 } = {}) {
  const C = EP2_PALETTE;
  const rnd = P2.rng(570);
  const h = 7.4, w = 6.2;
  const pts = P2.roughen(
    P2.shape.radial(rnd, {
      cx: 0,
      cy: h * 0.62,
      rx: w * 0.48,
      ry: h * 0.36,
      lobes: 8,
      depth: 0.15,
      stalk: { w: w * 0.24, base: 0 },
    }),
    rnd
  ).map(([px, py]) => [px, py < 0.02 ? 0 : py]);

  const paint = (P) => {
    const { r } = P;
    P.gradient(P2.shade(C.leafA, 0.14), P2.shade(C.leafC, -0.14), 0.3);
    P.felt(0.7);
    // Fat tree trunk & branches
    P.layer((g) => {
      g.fillStyle = C.trunk;
      P2.fillLimb(g, 0, 0, 0, h * 0.28, 0, h * 0.58, w * 0.20, w * 0.08);
      P2.fillLimb(g, 0, h * 0.38, -w * 0.16, h * 0.50, -w * 0.26, h * 0.64, w * 0.08, w * 0.03);
      P2.fillLimb(g, 0, h * 0.42, w * 0.16, h * 0.53, w * 0.25, h * 0.66, w * 0.075, w * 0.03);
    }, C.trunk, { shadow: 0.9, lip: 0.8 });
    // Layered leaf clusters
    P.layer((g) => {
      const darkL = P2.shade(C.leafC, -0.18);
      const lightL = P2.mix(C.leafB, '#f7eec9', 0.32);
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2 + r() * 0.3;
        const rad = (0.14 + r() * 0.26) * w;
        g.fillStyle = i % 3 === 0 ? darkL : lightL;
        P2.fillLeaf(g, Math.cos(ang) * rad, h * 0.63 + Math.sin(ang) * rad * 0.72, w * 0.14, ang + 0.3, 0.34);
      }
    }, C.leafA, { shadow: 0.85, lip: 0.85 });
    // Plump crimson paper apples with tiny pale highlights & leaf stems
    const apples = [
      [-1.35, 4.35], [-0.45, 5.45], [0.85, 5.65], [1.45, 4.55],
      [-0.85, 3.85], [0.25, 4.45], [1.05, 3.75], [-1.65, 5.15], [0.15, 6.15],
    ];
    P.layer((g) => {
      for (const [ax, ay] of apples) {
        g.fillStyle = C.appleRed;
        g.beginPath(); g.arc(ax, ay, 0.32, 0, Math.PI * 2); g.fill();
        g.fillStyle = C.appleLight;
        g.beginPath(); g.arc(ax - 0.08, ay + 0.09, 0.11, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#557d44';
        P2.fillLeaf(g, ax + 0.02, ay + 0.26, 0.22, 0.65, 0.35);
      }
    }, C.appleRed, { shadow: 0.9, lip: 0.9 });
    P.innerShade(C.ink, { alpha: 0.24, blurPx: 8 });
  };

  return H.popup(pts, paint, { x, z, cross: true, sway: 0.5, solid: 0.9 });
}

/**
 * Hoa hướng dương (Golden sunflower cluster, tall back layer).
 */
export function createSunflower(H, rnd, { x, z, scale = 1 } = {}) {
  const C = EP2_PALETTE;
  const [pts, paint] = P2.drawnPiece((g, ink) => {
    // Leafy stem
    g.fillStyle = ink(C.leafB);
    P2.fillLimb(g, 0, 0, -0.08, 1.1, 0, 2.25, 0.24, 0.16);
    P2.fillLeaf(g, -0.05, 0.75, 0.75, 2.45, 0.34);
    P2.fillLeaf(g, 0.05, 1.15, 0.72, 0.65, 0.34);

    // Sun petals ring
    g.fillStyle = ink(C.sunPetal);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      P2.fillLeaf(g, Math.cos(a) * 0.24, 2.38 + Math.sin(a) * 0.24, 0.62, a, 0.32);
    }
    g.fillStyle = ink(C.sunPetalLight);
    for (let i = 0; i < 12; i++) {
      const a = ((i + 0.5) / 12) * Math.PI * 2;
      P2.fillLeaf(g, Math.cos(a) * 0.22, 2.38 + Math.sin(a) * 0.22, 0.52, a, 0.28);
    }

    // Rich cocoa center disc
    g.fillStyle = ink(C.sunCenter);
    P2.draw2.ell(g, 0, 2.38, 0.38, 0.38, 0);
    g.fillStyle = ink('#9c6b43', 'print');
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      g.beginPath(); g.arc(Math.cos(a) * 0.18, 2.38 + Math.sin(a) * 0.18, 0.036, 0, Math.PI * 2); g.fill();
    }
  }, { w: 2.1, h: 3.3, res: 76, name: 'sunflower' });

  return H.popup(pts, paint, { x, z, scale, sway: 0.9 });
}

/**
 * Hoa hồng & Hoa cẩm chướng đỏ tươi (Vibrant crimson layered rose & carnation flower bushes).
 */
export function createRedFlowerBush(H, rnd, { x, z, kind = 'rose', scale = 1 } = {}) {
  const C = EP2_PALETTE;
  const w = 2.6 + rnd() * 0.5, h = 1.65 + rnd() * 0.25;
  const outer = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 7, depth: 0.22 }), rnd);
  const inner = P2.roughen(P2.shape.mound(rnd, { w: w * 0.82, h: h * 0.82, lobes: 6, depth: 0.18 }), rnd);

  const paintOuter = (P) => {
    P.gradient(P2.shade(C.leafC, 0.12), P2.shade(C.leafC, -0.15), 0.2);
    P.felt(0.55);
    P.innerShade(C.ink, { alpha: 0.22, blurPx: 5 });
  };

  const mainCol = kind === 'rose' ? C.roseRed : C.carnationRed;
  const lightCol = kind === 'rose' ? C.roseLight : C.carnationLight;
  const paintInner = (P) => {
    P.gradient(P2.shade(C.leafB, 0.1), P2.shade(C.leafB, -0.1), 0.2);
    P.felt(0.5);
    const blooms = [[-w * 0.24, h * 0.36], [0, h * 0.56], [w * 0.24, h * 0.34]];
    P.layer((g) => {
      for (const [bx, by] of blooms) {
        g.fillStyle = mainCol;
        if (kind === 'rose') {
          g.beginPath(); g.arc(bx, by, 0.26, 0, Math.PI * 2); g.fill();
        } else {
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            g.beginPath(); g.arc(bx + Math.cos(a) * 0.14, by + Math.sin(a) * 0.14, 0.14, 0, Math.PI * 2); g.fill();
          }
        }
      }
    }, mainCol, { shadow: 0.8, lip: 0.85 });
    P.layer((g) => {
      for (const [bx, by] of blooms) {
        g.fillStyle = lightCol;
        g.beginPath(); g.arc(bx - 0.03, by + 0.04, 0.13, 0, Math.PI * 2); g.fill();
      }
    }, lightCol, { shadow: 0.5, lip: 0.8 });
    P.innerShade(C.ink, { alpha: 0.18, blurPx: 4 });
  };

  const node = layeredCard([
    { pts: outer, paint: paintOuter, z: 0 },
    { pts: inner, paint: paintInner, z: 0.28 },
  ], H.cardOpts(x, z, scale));
  return H.popup(null, null, { node, height: h, x, z, scale, sway: 0.95 });
}

/**
 * Đám mây xám nhỏ cắt giấy (Frustrated grey cloud hovering above boy's head).
 */
export function createGrumpCloud(H) {
  const C = EP2_PALETTE;
  const pts = P2.shape.cloud(P2.rng(580), { w: 2.3, h: 1.15, puffs: 4 });
  const card = makeCard(pts, {
    paper: H.paper,
    paint: (P) => {
      P.gradient('#b8bec7', '#8b93a1', 0.15);
      P.felt(0.5);
      P.innerShade('#3b424f', { alpha: 0.24, blurPx: 5 });
    },
    thickness: 0.06,
    edgeWidth: 0.055,
    seed: 581,
    folds: [],
    back: 'mirror',
  });
  card.position.y = -0.55;
  const pivot = new THREE.Group();
  pivot.add(card);
  const root = new THREE.Group();
  root.add(pivot);
  root.visible = false;
  H.scene.add(root);
  return { group: root, pivot };
}

/**
 * Nốt nhạc giấy nhỏ bay lên khi cô họa mi giải thích về tai.
 */
export function createMusicNotes(H) {
  const notes = [0, 1, 2].map((idx) => {
    const [pts, paint] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink(idx === 1 ? '#ffe484' : '#ffd0c4');
      P2.draw2.ell(g, -0.10, 0.20, 0.18, 0.14, -0.35);
      P2.draw2.rect(g, 0.03, 0.22, 0.10, 0.56, 0.03);
      P2.fillLeaf(g, 0.08, 0.72, 0.30, -0.45, 0.36);
    }, { w: 0.95, h: 1.15, res: 80, name: `note-${idx}` });
    const card = makeCard(pts, {
      paper: H.paper,
      paint,
      thickness: 0.05,
      edgeWidth: 0.045,
      seed: 590 + idx,
      folds: [],
      back: 'mirror',
    });
    card.visible = false;
    H.scene.add(card);
    return card;
  });
  return notes;
}
