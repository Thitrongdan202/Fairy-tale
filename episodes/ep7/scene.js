import * as THREE from 'three';
import { createHarness } from 'papercraft/harness.js';
import { polarCameraPos, smootherstep as ease, Spring } from 'papercraft/lib/paper-motion.js';
import { placeFocalOverlayCard } from 'papercraft/storybook-helpers.js';
import { read, group, loadPrints, workshop, ink } from './paper.js';
import {
  PALETTE,
  light,
  lens,
  moods,
  buildForestWorld,
  buildCottageInterior,
} from './theme.js';
import { makeCast, dialogue } from './characters.js';

const [prints, timeline, envelope, srt] = await Promise.all([
  loadPrints(),
  read('./voice_timeline.json'),
  read('./voice_envelope.json'),
  read('./subtitles_synced.srt', 'text'),
  document.fonts.load('700 32px Baloo'),
]);

const speak = await dialogue(read, timeline, envelope);

const parseStamp = (st) => st.replace(',', '.').split(':').reduce((acc, v) => acc * 60 + Number(v), 0);
const lines = srt.trim().split(/\r?\n\s*\r?\n/).map((blk) => {
  const [num, times, ...txt] = blk.split(/\r?\n/);
  const [start, end] = times.split(' --> ').map(parseStamp);
  return { number: Number(num), start, end, text: txt.join(' ') };
});
const beat = (n, frac = 0) => THREE.MathUtils.lerp(lines[n - 1].start, lines[n - 1].end, frac);

const H = createHarness({
  bounds: { x0: -26, x1: 26, z0: -26, z1: 22 },
  stock: '#fffef5',
  ground: '#d9ebb8',
  view: { dist: 25, pitch: 24, target: [0, 1.8, 0], fov: 28 },
  light,
  lens,
  moods,
  roam: true,
  autoOpen: false,
});

const S = workshop(H, prints.art);
const forest = buildForestWorld(S, H, H.scene);
const interior = buildCottageInterior(S, H, H.scene);
const cast = makeCast(S, H.scene);

const { sin, cos, PI } = Math;
const mix = THREE.MathUtils.lerp;

/**
 * Meadow Pastel Hanging Card with auto-fit Vietnamese text sizing & generous 4-side padding
 * so Intro and Outro plaques never clip or overflow on either 16:9 or 9:16!
 */
function hangingCard(header, rows, {
  backColor = '#8bc490',
  faceColor = '#fffef4',
  borderColor = '#eb9376',
  headerColor = '#4a8559',
  bodyColor = '#34473a',
  width = 8.0,
} = {}) {
  const root = group(H.scene);
  const panel = group(root);
  const h = rows.length >= 2 ? 2.60 : rows.length === 1 ? 1.98 : 1.40;
  const w = width;

  for (const side of [-1, 1]) {
    S.rect(panel, 0.032, 9.5, [side * (w * 0.34), -0.25, -0.14], '#d7c3a3', { thickness: 0.016 });
  }
  S.round(panel, w + 0.16, h + 0.16, 0.44, [0.03, -h - 0.09, -0.075], backColor, { thickness: 0.05 });

  S.round(panel, w, h, 0.38, [0, -h, 0], (A) => {
    ink(faceColor, '#f4f8ee', { edge: '#6d826e', edgeAlpha: 0.12 })(A);
    A.draw((g) => {
      g.lineWidth = 0.03;
      g.strokeStyle = borderColor;
      g.setLineDash([0.10, 0.07]);
      g.beginPath();
      g.roundRect(-w * 0.5 + 0.24, 0.22, w - 0.48, h - 0.44, 0.26);
      g.stroke();
      g.setLineDash([]);

      g.scale(1, -1);
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      const maxTextW = w - 1.45;
      const drawAutoFit = (text, yPos, startPx, minPx, color) => {
        let px = startPx;
        g.font = `700 ${px}px Baloo`;
        while (px > minPx && g.measureText(text).width > maxTextW) {
          px -= 0.02;
          g.font = `700 ${px}px Baloo`;
        }
        g.fillStyle = color;
        g.fillText(text, 0, yPos, maxTextW);
      };

      if (!rows.length) {
        drawAutoFit(header, -h * 0.50, 0.56, 0.34, bodyColor);
      } else {
        const headerY = rows.length >= 2 ? -h + 0.58 : -h + 0.54;
        drawAutoFit(header, headerY, 0.38, 0.28, headerColor);
        const startY = rows.length >= 2 ? -h + 1.24 : -h + 1.22;
        const stepY = 0.58;
        rows.forEach((row, idx) => {
          drawAutoFit(row, startY + idx * stepY, 0.46, 0.30, bodyColor);
        });
      }
    });
  }, { pxPerUnit: 150, thickness: 0.056 });

  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + PI / 2;
    const r = i % 2 === 0 ? 0.16 : 0.075;
    starPts.push([cos(a) * r, sin(a) * r]);
  }
  for (const side of [-1, 1]) {
    S.sheet(panel, starPts, [side * (w * 0.5 - 0.42), -h * 0.5, 0.05], side < 0 ? PALETTE.flowerButter : PALETTE.flowerPink, {
      thickness: 0.02, edgeWidth: 0.01,
    });
  }

  root.traverse((node) => { node.castShadow = false; node.receiveShadow = false; });
  return { root, panel, h, w };
}

const cardIntro = hangingCard('Chuyện Kể Cho Bé Mì', ['Lợn Con Sạch Lắm Rồi'], {
  backColor: '#8cc68f',
  faceColor: '#fffef5',
  borderColor: '#ea9577',
  headerColor: '#4c8756',
  bodyColor: '#364a3b',
  width: 8.2,
});

// Lines 19–20 exact question text requested by user:
const cardQuestion = hangingCard('Câu hỏi cho Mì nè:', ['Lợn con có thói quen xấu gì?', 'Suy nghĩ Mì nhé!'], {
  backColor: '#7eb2dc',
  faceColor: '#ffffff',
  borderColor: '#f3a3ad',
  headerColor: '#386f99',
  bodyColor: '#273a4f',
  width: 8.2,
});

const plaqueSpring = new Spring({ hz: 2.1, zeta: 0.70 });
function springRise(age) {
  if (age <= 0) return 0;
  if (age >= 1.15) return 1;
  plaqueSpring.reset();
  plaqueSpring.set(1);
  return plaqueSpring.step(age);
}

function updateSignage(t, camera, target, dist, tall) {
  cardIntro.root.visible = false;
  cardQuestion.root.visible = false;

  const introActive = t >= 0.85 && t < beat(1, 1) - 0.25;
  const questActive = t >= beat(19) - 0.15 && t < beat(20) + 1.25;
  if (!introActive && !questActive) return;

  const card = introActive ? cardIntro : cardQuestion;
  const age = introActive ? (t - 0.85) : (t - (beat(19) - 0.15));
  const retreat = introActive
    ? ease(beat(1, 1) - 0.75, beat(1, 1) - 0.25, t)
    : ease(beat(20) + 0.50, beat(20) + 1.20, t);

  const focusDist = dist - 1.35;
  const viewH = 2 * focusDist * Math.tan((camera.fov * PI) / 360);
  const fracW = tall ? 0.84 : (card === cardQuestion ? 0.54 : 0.48);
  const desiredW = viewH * camera.aspect * fracW;
  const sc = desiredW / card.w;
  const topFrac = tall ? 0.355 : 0.445;
  const lift = (1 - springRise(age) + retreat) * (0.20 + (card.h * sc) / viewH);

  card.root.visible = true;
  placeFocalOverlayCard(card.root, camera.position, target, {
    screenUp: (topFrac + lift) * viewH,
    towardCam: 1.35,
  });
  card.root.quaternion.copy(camera.quaternion);
  card.root.scale.setScalar(sc);
  card.panel.rotation.z = sin(t * 1.45) * 0.012;
}

/** Smooth circular black iris-out closing around happy clean Piglet & friends at goodnight line (L20). */
function updateIrisOut(post, t, aspect, camera) {
  const mat = post.grade;
  if (!mat.uniforms.endingRadius) {
    mat.uniforms.endingRadius = { value: -1 };
    mat.uniforms.endingCenter = { value: new THREE.Vector2(0.5, 0.5) };
    const marker = '  gl_FragColor = vec4( clamp( col, 0.0, 1.0 ), 1.0 );';
    if (!mat.fragmentShader.includes(marker)) throw new Error('Papercraft grade shader marker missing');
    mat.fragmentShader = mat.fragmentShader
      .replace('void main()', `
        uniform float endingRadius;
        uniform vec2 endingCenter;
        void main()`)
      .replace(marker, `
        if (endingRadius >= 0.0) {
          float r = length((vUv - endingCenter) * uRes / min(uRes.x, uRes.y));
          float aa = max(fwidth(r), 0.0008);
          col *= endingRadius == 0.0 ? 0.0 : 1.0 - smoothstep(endingRadius - aa, endingRadius + aa, r);
        }
        ${marker}`);
    mat.needsUpdate = true;
  }

  const startIris = beat(20) + 1.15;
  const endIris = timeline.duration - 0.25;
  if (t < startIris) {
    mat.uniforms.endingRadius.value = -1;
    return;
  }
  const focusWorld = new THREE.Vector3(0.0, 1.35, -0.3).project(camera);
  const cx = 0.5 + 0.5 * focusWorld.x;
  const cy = 0.5 + 0.5 * focusWorld.y;
  mat.uniforms.endingCenter.value.set(cx, cy);
  const maxR = Math.hypot(Math.max(1, aspect) * Math.max(cx, 1 - cx), Math.max(1, 1 / aspect) * Math.max(cy, 1 - cy));
  const closing = 1 - ease(startIris, endIris, t);
  mat.uniforms.endingRadius.value = closing <= 0.001 ? 0.0 : (maxR + 0.02) * closing;
}

/**
 * Dual-Aspect Camera Shot Table
 * [startTime, sceneMode ('forest' | 'interior'), tx, ty, tz, visH16, visW9, pitchDeg, yawDeg]
 */
const SHOTS = [
  // L1 (0.00): Sunny meadow panorama + Intro Card
  [0.00, 'forest', -0.2, 2.15, -0.75, 7.60, 8.60, 12, -5],
  // L2 (9.03): Introducing 5 clean forest friends playing on meadow
  [beat(2), 'forest', 1.25, 1.65, -0.35, 6.20, 7.20, 11, 5],
  // L3 (22.84): Pan toward Piglet's cottage vs clean friends
  [beat(3), 'forest', -1.85, 1.75, -0.80, 6.40, 7.00, 11, -6],
  // L4 (29.56): Interior close-up — Piglet sleeping & snoring on blue pillow
  [beat(4), 'interior', -0.45, 1.35, -0.25, 4.95, 5.45, 11, -4],
  // L5 (36.28): Outside sunny morning — 5 friends playing cheerfully
  [beat(5), 'forest', 1.45, 1.60, -0.30, 5.80, 6.90, 11, 4],
  // L6 (41.46): Piglet wakes up & peeks out through open wooden cottage window!
  [beat(6), 'forest', -3.15, 1.78, -1.45, 4.90, 5.35, 8, -8],
  // L7–L9 (48.64): Cottage door opens, Piglet runs out -> Bear & Rabbit hold noses & flee!
  [beat(7), 'forest', 0.05, 1.65, -0.30, 6.30, 7.15, 11, -3],
  // L10 (64.86): Piglet left all alone crying sadly on meadow
  [beat(10), 'forest', -0.25, 1.55, -0.15, 5.00, 5.55, 10, 5],
  // L11–L12 (72.90): Chị Sơn Ca swoops down from oak branch & advises Piglet (sonca_01!)
  [beat(11), 'forest', 0.35, 1.72, -0.25, 5.45, 6.05, 10, -5],
  // L13 part A (85.26): Cottage interior — Piglet scrubbing joyfully in soapy bath tub!
  [beat(13), 'interior', -0.45, 1.45, -0.25, 5.15, 5.65, 10, 4],
  // L13 part B & L14 (91.40): Moonlit forest night — friends gather under oak & hide-and-seek behind flower bushes!
  [beat(13, 0.65), 'forest', 1.15, 2.05, -0.65, 6.75, 7.35, 11, -5],
  // L15 (99.19): Moonlit meadow — Sparkling clean Piglet steps out; Bear & Rabbit run happily to invite him!
  [beat(15), 'forest', 0.25, 2.05, -0.25, 6.50, 7.95, 10, 4],
  // L16–L18 (106.48): Fresh morning sunshine — Piglet + 5 friends exercising & cheering together (cacban_01!)
  [beat(16), 'forest', 0.05, 1.75, -0.30, 6.25, 8.05, 11, -3],
  // L19–L20 (132.27): Outro question card + warm goodnight iris-out
  [beat(19) - 0.20, 'forest', 0.05, 1.95, -0.30, 6.55, 8.15, 11, 3],
].map(([time, mode, tx, ty, tz, h16, w9, pitch, yaw], idx) => ({
  idx, time, mode, tx, ty, tz, h16, w9, pitch, yaw,
}));

function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (t >= SHOTS[i].time) return SHOTS[i];
  }
  return SHOTS[0];
}

function updateStage(t, shot, spoken) {
  const isInt = shot.mode === 'interior';
  forest.root.visible = !isInt;
  interior.root.visible = isInt;
  cast.reset();

  // ---- INTERIOR SHOTS (L4 Sleep & L13A Soap Bubble Bath) ----
  if (isInt) {
    H.mixMood('interior');
    const isBath = t >= beat(13) - 0.5;
    interior.update(t, { bathActive: isBath });
    if (!isBath) {
      cast.show('pig', t, spoken, {
        pose: 'sleep',
        x: -0.45,
        z: -0.25,
        hop: sin(t * 1.9) * 0.025, // gentle snoring chest rise
        poseSince: beat(4),
      });
    } else {
      cast.show('pig', t, spoken, {
        pose: 'bath',
        x: -0.45,
        z: -0.20,
        hop: Math.abs(sin(t * 5.2)) * 0.06,
        lean: sin(t * 3.8) * 0.04,
        poseSince: beat(13),
      });
    }
    return;
  }

  // ---- OUTDOOR FOREST LIGHTING MOOD ARC ----
  const nightStart = beat(13, 0.55);
  const morningStart = beat(16, 0.35);
  let nightAmt = 0;
  if (t >= nightStart && t < morningStart) {
    nightAmt = ease(nightStart, nightStart + 1.5, t);
    H.mixMood('moonlight');
  } else if (t >= morningStart) {
    nightAmt = 0;
    H.mixMood('morning');
  } else {
    H.mixMood('meadow');
  }

  const doorOpen = (t >= beat(7) && t < beat(10)) ? ease(beat(7), beat(7) + 0.5, t) : 0;
  forest.update(t, { nightAmt, doorOpen });

  // ---- FRIEND PLACEMENT PER STORY BEAT ----
  const cleanGroupPos = [
    ['bear', -1.8, -0.3, 0],
    ['rabbit', -0.4, -0.7, 0.8],
    ['monkey', 1.1, -0.1, 1.5],
    ['goat', 2.4, -0.8, 2.2],
    ['puppy', 3.7, -0.2, 2.9],
  ];

  // L1–L3 & L5: Forest friends playing merrily on meadow; Piglet messy/sad near cottage in L3!
  if (t < beat(6)) {
    for (const [id, fx, fz, ph] of cleanGroupPos) {
      cast.show(id, t, spoken, {
        pose: 'play',
        x: fx + sin(t * 1.1 + ph) * 0.25,
        z: fz,
        hop: Math.abs(sin(t * 4.4 + ph)) * 0.14,
        flip: id === 'puppy' ? cos(t * 1.1 + ph) < 0 : false,
      });
    }
    if (t >= beat(3) && t < beat(5)) {
      cast.show('pig', t, spoken, {
        pose: 'sad',
        x: -3.25,
        z: -0.45,
        lean: sin(t * 2.2) * 0.03,
        poseSince: beat(3),
      });
    }
    // Chị Sơn Ca perched high on oak branch
    const [ox, oy, oz] = forest.oakPerchWorld;
    cast.show('lark', t, spoken, {
      pose: 'talk', x: ox, y: oy, z: oz, flip: true, shadowAlpha: 0, showWaves: false,
    });
    return;
  }

  // L6 (41.46–48.54): Piglet peeks his face cleanly through center of open cottage window while friends play outside!
  if (t < beat(7)) {
    cast.show('pig', t, spoken, {
      pose: 'run',
      x: -3.15,
      y: -0.06 + Math.abs(sin(t * 4.5)) * 0.05,
      z: -1.78,
      scale: 0.78,
      shadowAlpha: 0,
      poseSince: beat(6),
    });
    for (const [id, fx, fz, ph] of cleanGroupPos) {
      cast.show(id, t, spoken, {
        pose: 'play', x: fx + 0.6, z: fz, hop: Math.abs(sin(t * 4.2 + ph)) * 0.12,
      });
    }
    return;
  }

  // L7–L9 (48.64–64.68): Piglet bursts out door (`pig_dirty_run` with stink lines!) -> Bear & Rabbit hold noses & flee right!
  if (t < beat(10)) {
    const rushOut = ease(beat(7), beat(7, 1) - 0.6, t);
    const pigX = mix(-4.85, -1.25, rushOut);
    cast.show('pig', t, spoken, {
      pose: 'run',
      x: pigX,
      z: mix(-1.45, 0.15, rushOut),
      hop: rushOut < 0.98 ? Math.abs(sin(t * 9.0)) * 0.14 : 0,
      poseSince: beat(7),
    });

    const flee = ease(beat(8) + 0.35, beat(9, 1) - 0.3, t);
    const scatterDist = flee * 8.5;
    if (flee < 0.95) {
      cast.show('bear', t, spoken, {
        pose: flee > 0.05 ? 'flee' : 'play',
        x: 0.35 + scatterDist,
        z: 0.10,
        hop: flee > 0.05 ? Math.abs(sin(t * 10.5)) * 0.18 : 0,
        poseSince: flee > 0.05 ? beat(8) + 0.35 : beat(7),
      });
      cast.show('rabbit', t, spoken, {
        pose: flee > 0.05 ? 'flee' : 'play',
        x: 1.55 + scatterDist * 1.05,
        z: -0.35,
        hop: flee > 0.05 ? Math.abs(sin(t * 11.2 + 0.8)) * 0.20 : 0,
        poseSince: flee > 0.05 ? beat(8) + 0.35 : beat(7),
      });
      cast.show('monkey', t, spoken, {
        pose: 'play', x: 2.55 + scatterDist * 1.1, z: -0.1, flip: flee > 0.05, hop: flee > 0.05 ? Math.abs(sin(t * 10)) * 0.15 : 0,
      });
      cast.show('goat', t, spoken, {
        pose: 'play', x: 3.35 + scatterDist * 1.15, z: -0.7, flip: flee > 0.05,
      });
      cast.show('puppy', t, spoken, {
        pose: 'play', x: 4.15 + scatterDist * 1.2, z: -0.2, flip: flee > 0.05,
      });
    }
    return;
  }

  // L10–L12 (64.86–84.06): Lonely Piglet crying (`pig_dirty_sad`), Chị Sơn Ca swoops down (`lark_fly` -> `lark_talk`)!
  if (t < beat(13)) {
    cast.show('pig', t, spoken, {
      pose: 'sad',
      x: -0.95,
      z: 0.10,
      shake: t < beat(12) ? 0.55 : 0.18,
      poseSince: beat(10),
    });

    const [ox, oy, oz] = forest.oakPerchWorld;
    const swoop = ease(beat(11), beat(11, 1) - 0.15, t);
    const landed = swoop >= 0.98;
    cast.show('lark', t, spoken, {
      pose: landed ? 'talk' : 'fly',
      x: mix(ox, 1.15, swoop),
      y: mix(oy, 0.0, swoop) + (swoop > 0.05 && swoop < 0.98 ? sin(swoop * PI) * 0.95 : 0),
      z: mix(oz, 0.12, swoop),
      waveSide: -1,
      shadowAlpha: landed ? 0.22 : 0.10,
      poseSince: landed ? beat(11, 1) - 0.15 : beat(11),
    });
    return;
  }

  // L13B–L15 (91.40–106.11): Moonlit Night! Friends play hide-and-seek around tree & bushes -> clean Piglet joins!
  if (t < morningStart) {
    // Friends gathered cleanly without covering each other's faces under moonlight
    cast.show('monkey', t, spoken, { pose: 'play', x: 1.55 + sin(t * 2.2) * 0.12, z: -1.15, flip: true });
    cast.show('goat', t, spoken, { pose: 'play', x: 2.55, z: -1.25, hop: Math.abs(sin(t * 3.5)) * 0.08 });
    cast.show('puppy', t, spoken, { pose: 'play', x: 3.45, z: -0.45, flip: true, hop: Math.abs(sin(t * 4.2 + 1)) * 0.1 });

    // Clean Piglet arrives from left with sparkles!
    const pigArrive = ease(beat(15), beat(15, 0.65), t);
    if (t >= beat(15) - 0.35) {
      cast.show('pig', t, spoken, {
        pose: 'clean',
        x: mix(-4.2, -1.95, pigArrive),
        z: 0.25,
        hop: pigArrive < 0.98 ? Math.abs(sin(t * 7.5)) * 0.14 : sin(t * 2.5) * 0.04,
        poseSince: beat(15),
      });
    }

    // Bear & Rabbit run eagerly toward clean Piglet (cleanly left of Monkey/Goat)!
    const rushFriend = ease(beat(15, 0.35), beat(15, 1), t);
    cast.show('bear', t, spoken, {
      pose: 'play',
      x: mix(0.45, -0.65, rushFriend),
      z: 0.10,
      flip: true,
      hop: Math.abs(sin(t * 6.5)) * 0.14,
    });
    cast.show('rabbit', t, spoken, {
      pose: 'play',
      x: mix(1.45, 0.45, rushFriend),
      z: -0.20,
      flip: true,
      hop: Math.abs(sin(t * 7.0 + 0.9)) * 0.16,
    });
    return;
  }

  // L16–L20 (106.48–146.08): Fresh Sunny Morning — Every friend cleanly visible in both 16:9 and 9:16!
  const exAmt = (t < beat(19)) ? 1.0 : 0.45 * (1 - ease(beat(20), beat(20, 1), t));
  cast.show('pig', t, spoken, {
    pose: t >= beat(19) + 1.0 ? 'clean' : 'exercise',
    x: -0.15,
    z: 0.35,
    exercise: exAmt,
    poseSince: beat(16, 0.4),
  });
  cast.show('bear', t, spoken, {
    pose: 'cheer',
    x: -1.35,
    z: -0.05,
    exercise: exAmt,
    waveSide: 1,
    poseSince: beat(16, 0.4),
  });
  cast.show('rabbit', t, spoken, {
    pose: 'cheer',
    x: 0.95,
    z: -0.05,
    exercise: exAmt,
    waveSide: -1,
    poseSince: beat(16, 0.4),
  });
  cast.show('monkey', t, spoken, {
    pose: 'play',
    x: -2.45,
    z: -0.55,
    exercise: exAmt * 0.85,
    showWaves: false,
  });
  cast.show('goat', t, spoken, {
    pose: 'play',
    x: 1.95,
    z: -0.65,
    flip: true,
    exercise: exAmt * 0.85,
    showWaves: false,
  });
  cast.show('puppy', t, spoken, {
    pose: 'play',
    x: 2.95,
    z: -0.15,
    flip: true,
    exercise: exAmt * 0.85,
    showWaves: false,
  });

  // Chị Sơn Ca cheering perched happily on oak branch overhead!
  const [ox, oy, oz] = forest.oakPerchWorld;
  cast.show('lark', t, spoken, {
    pose: 'talk', x: ox, y: oy, z: oz, flip: true, shadowAlpha: 0, showWaves: false,
  });
}

function direct(t, shot, ctx) {
  const { camera, post, target, fitShadow, lights, frame } = ctx;
  const tall = frame.aspect < 1;
  const local = Math.max(0, t - shot.time);
  const u = ease(0, shot.idx === 0 ? 7.5 : 5.0, local);

  const introBoard = ease(0.7, 1.5, t) * (1 - ease(beat(1, 1) - 0.8, beat(1, 1) - 0.1, t));
  const outroBoard = ease(beat(19) - 0.6, beat(19) + 0.3, t) * (1 - ease(beat(20) + 0.5, beat(20) + 1.2, t));
  const board = Math.max(introBoard, outroBoard);

  const zoom = 1 - 0.032 * u;
  const viewH = (tall ? shot.w9 / frame.aspect : shot.h16) * zoom + board * (tall ? 0.90 : 0.75);
  const fov = tall ? 42 : 28;
  const dist = viewH / (2 * Math.tan((fov * PI) / 360));

  if (camera.near !== 0.22 || camera.fov !== fov) {
    camera.near = 0.22;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  target.set(
    shot.tx + sin(t * 0.36) * 0.08,
    shot.ty + board * (tall ? 0.58 : 0.45) + (tall ? -0.18 : 0),
    shot.tz,
  );

  const azimRad = ((shot.yaw + u * 2.2) * PI) / 180;
  camera.position.set(...polarCameraPos({
    target: target.toArray(),
    dist,
    pitchDeg: shot.pitch,
    azim: azimRad,
    time: t,
    drift: 0.025,
  }));
  camera.lookAt(target);
  camera.updateMatrixWorld();

  post.focus.copy(target);
  post.o.focusBand = mix(tall ? 0.52 : 0.56, 0.74, board);
  post.o.maxBlur = 12;
  post.o.depthWeight = 0.76;
  fitShadow(lights, target);

  updateSignage(t, camera, target, dist, tall);
  updateIrisOut(post, t, frame.aspect, camera);
}

H.setCameraController((time, dt, ctx) => {
  const t = Math.min(timeline.duration, Math.max(0, time));
  const shot = shotAt(t);
  updateStage(t, shot, speak(t));
  direct(t, shot, ctx);
});

H.start();

const clock = window.__papercraft;
let firstStep = true;
window.__ep7Capture = {
  ...clock,
  restart() {
    firstStep = true;
    clock.restart();
  },
  step(seconds, fps) {
    if (firstStep && fps && seconds > 0 && seconds <= 1 / fps + 1e-9) {
      firstStep = false;
      return clock.step(0, fps);
    }
    return clock.step(seconds, fps);
  },
};
window.__ep7 = { shots: SHOTS, speak, shotAt };
