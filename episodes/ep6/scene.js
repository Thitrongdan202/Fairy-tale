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
  classroomStage,
  kitchenStage,
  bedroomStage,
  clinicStage,
  cutawayStage,
  bathroomStage,
} from './theme.js';
import { makeCast, dialogue } from './characters.js';

const [prints, timeline, envelope, srt, split] = await Promise.all([
  loadPrints(),
  read('./voice_timeline.json'),
  read('./voice_envelope.json'),
  read('./subtitles_synced.srt', 'text'),
  read('./shorts_split.json'),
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

const params = new URLSearchParams(location.search);
const isPart1 = params.get('part') === '1';
const splitAt = split.end_sample / timeline.sample_rate;

const H = createHarness({
  bounds: { x0: -26, x1: 26, z0: -26, z1: 22 },
  stock: '#fffdf8',
  ground: '#eef6f8',
  view: { dist: 24, pitch: 26, target: [0, 1.8, 0], fov: 28 },
  light,
  lens,
  moods,
  roam: true,
  autoOpen: false,
});

const S = workshop(H, prints.art);
const rooms = {
  classroom: classroomStage(S, H.scene),
  kitchen: kitchenStage(S, H.scene),
  bedroom: bedroomStage(S, H, H.scene),
  clinic: clinicStage(S, H.scene),
  cutaway: cutawayStage(S, H.scene),
  bathroom: bathroomStage(S, H.scene),
};
const cast = makeCast(S, H.scene);

const { sin, cos, PI } = Math;
const mix = THREE.MathUtils.lerp;

/**
 * Nordic Pastel Hanging Paper Plaque with auto-fit text sizing & generous 4-side padding
 * so Vietnamese headlines and questions never overflow in either 16:9 or 9:16!
 */
function hangingCard(header, rows, {
  backColor = PALETTE.mintDeep,
  faceColor = '#fffdf7',
  borderColor = PALETTE.coralAccent,
  headerColor = '#3f7f78',
  bodyColor = '#324252',
  width = 7.8,
} = {}) {
  const root = group(H.scene);
  const panel = group(root);
  const h = rows.length >= 2 ? 2.55 : rows.length === 1 ? 1.95 : 1.38;
  const w = width;

  // Two thin pale-birch hanging cords extending cleanly above top frame edge
  for (const side of [-1, 1]) {
    S.rect(panel, 0.032, 9.5, [side * (w * 0.34), -0.25, -0.14], '#d7c3a3', { thickness: 0.016 });
  }
  // Offset pastel backing shadow plate
  S.round(panel, w + 0.16, h + 0.16, 0.44, [0.03, -h - 0.09, -0.075], backColor, { thickness: 0.05 });

  // Main painted cotton cardstock face with auto-fitted Baloo text
  S.round(panel, w, h, 0.38, [0, -h, 0], (A) => {
    ink(faceColor, '#f4f7f5', { edge: '#8fa3a8', edgeAlpha: 0.12 })(A);
    A.draw((g) => {
      // Stitched pastel dashed inner border with generous 4-side margin
      g.lineWidth = 0.03;
      g.strokeStyle = borderColor;
      g.setLineDash([0.10, 0.07]);
      g.beginPath();
      g.roundRect(-w * 0.5 + 0.22, 0.20, w - 0.44, h - 0.40, 0.26);
      g.stroke();
      g.setLineDash([]);

      g.scale(1, -1);
      g.textAlign = 'center';
      g.textBaseline = 'middle';

      const maxTextW = w - 1.35; // generous left/right padding inside border & badges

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

  // Nordic pastel star & sparkle accents on left/right edges
  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * PI) / 5 + PI / 2;
    const r = i % 2 === 0 ? 0.16 : 0.075;
    starPts.push([cos(a) * r, sin(a) * r]);
  }
  for (const side of [-1, 1]) {
    S.sheet(panel, starPts, [side * (w * 0.5 - 0.42), -h * 0.5, 0.05], side < 0 ? PALETTE.lemon : PALETTE.coralAccent, {
      thickness: 0.02, edgeWidth: 0.01,
    });
  }

  root.traverse((node) => { node.castShadow = false; node.receiveShadow = false; });
  return { root, panel, h, w };
}

// 1. Intro Title Card (Single line title)
const cardIntro = hangingCard('Chuyện Kể Cho Bé Mì', ['Gấu Con Bị Sâu Răng'], {
  backColor: '#98d6c8',
  faceColor: '#fffdf8',
  borderColor: PALETTE.coralAccent,
  headerColor: '#48887f',
  bodyColor: '#2d3e4f',
  width: 7.9,
});

// 2. Shorts Part 1 Cliffhanger Card
const cardPart2 = hangingCard('Xem tiếp Phần 2 nhé!', [], {
  backColor: '#f4a698',
  faceColor: '#fffcf7',
  borderColor: '#7ec9b8',
  bodyColor: '#2f4554',
  width: 7.4,
});

// 3. Outro Question Card (exact match to synced lines 48–50!)
const cardQuestion = hangingCard(
  lines[47].text, // "Câu hỏi cho Mì nè:"
  ['Mì có đánh răng trước khi đi ngủ', 'và mỗi sáng sớm thức dậy không?'],
  {
    backColor: '#8ad3e3',
    faceColor: '#ffffff',
    borderColor: '#f4a698',
    headerColor: '#3a8494',
    bodyColor: '#293d4d',
    width: 8.2,
  },
);

const plaqueSpring = new Spring({ hz: 2.1, zeta: 0.70 });
function springRise(age) {
  if (age <= 0) return 0;
  if (age >= 1.15) return 1;
  plaqueSpring.reset();
  plaqueSpring.set(1);
  return plaqueSpring.step(age);
}

function updateSignage(t, camera, target, dist, tall) {
  for (const c of [cardIntro, cardPart2, cardQuestion]) c.root.visible = false;

  const introActive = t >= 0.75 && t < beat(4, 1) - 0.15;
  const part1Active = isPart1 && t >= splitAt - 2.35 && t <= splitAt + 0.05;
  const questActive = t >= beat(48) - 0.15 && t < beat(51) + 0.05;

  if (!introActive && !part1Active && !questActive) return;

  const card = introActive ? cardIntro : part1Active ? cardPart2 : cardQuestion;
  const age = introActive ? (t - 0.75) : part1Active ? (t - (splitAt - 2.35)) : (t - (beat(48) - 0.15));
  const retreat = introActive
    ? ease(beat(4, 1) - 0.65, beat(4, 1) - 0.15, t)
    : questActive
      ? ease(beat(51) - 0.55, beat(51) + 0.02, t)
      : 0;

  const focusDist = dist - 1.35;
  const viewH = 2 * focusDist * Math.tan((camera.fov * PI) / 360);
  const fracW = tall ? 0.84 : (card === cardQuestion ? 0.54 : 0.46);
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

/**
 * Smooth circular black iris-out closing around Little Bear & Mama Bear on the goodnight line (L51).
 */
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

  const startIris = beat(51) - 0.10;
  const endIris = timeline.duration - 0.25;
  if (t < startIris) {
    mat.uniforms.endingRadius.value = -1;
    return;
  }
  // Center iris smoothly around Bear & Mama Bear standing together in morning bathroom
  const focusWorld = new THREE.Vector3(-0.05, 1.45, 0.15).project(camera);
  const cx = 0.5 + 0.5 * focusWorld.x;
  const cy = 0.5 + 0.5 * focusWorld.y;
  mat.uniforms.endingCenter.value.set(cx, cy);
  const maxR = Math.hypot(Math.max(1, aspect) * Math.max(cx, 1 - cx), Math.max(1, 1 / aspect) * Math.max(cy, 1 - cy));
  const closing = 1 - ease(startIris, endIris, t);
  mat.uniforms.endingRadius.value = closing <= 0.001 ? 0.0 : (maxR + 0.02) * closing;
}

/**
 * Dual-Aspect Camera Shot Table
 * Each entry: [startTime, roomKey, tx, ty, tz, visHeight16x9, visWidth9x16, pitchDeg, yawDeg]
 * Notice 9:16 sets an independent portrait visible width & FOV so characters are NEVER squished!
 */
const SHOTS = [
  // 01. Intro in bright peach-and-mint sweet kitchen
  [0.00, 'kitchen', 0.15, 2.05, -0.55, 6.95, 7.60, 12, -5],
  // 02. Close-up bear eating honey & cupcakes
  [beat(5), 'kitchen', 0.25, 1.55, -0.25, 5.15, 5.55, 10, 4],
  // 03. Nighttime lavender bedroom — bear in bed with lollipop
  [beat(9), 'bedroom', -0.25, 1.55, -0.45, 5.35, 5.65, 13, -6],
  // 04. Sudden toothache crying in moonlight bedroom
  [beat(10), 'bedroom', -0.25, 1.55, -0.20, 4.95, 5.45, 11, 5],
  // 05. Back in kitchen — surrounded by sweets but crying in pain
  [beat(12), 'kitchen', -0.15, 1.55, -0.15, 5.35, 5.75, 10, -4],
  // 06. Classroom flashback — Teacher Mountain Goat pointing at chalkboard
  [beat(15), 'classroom', 0.10, 1.95, -0.55, 6.25, 6.90, 11, -5],
  // 07. Teacher demonstrates toothbrush (sonduong_01)
  [beat(17), 'classroom', 0.55, 1.85, -0.50, 5.35, 5.70, 10, 5],
  // 08. Bear pouting & refusing to brush (gaucon_01)
  [beat(20), 'classroom', -0.45, 1.65, -0.20, 5.15, 5.50, 10, -7],
  // 09. Bedroom/Home — Toothache crying, Mama kneels to hug & leads to clinic (Shorts P1 split at 74.65s!)
  [beat(23) - 0.80, 'bedroom', 0.05, 1.65, -0.15, 5.40, 5.75, 11, 3],
  // 10. Dental clinic — Dr. Elephant examining Bear (bacsi_01)
  [beat(24), 'clinic', 0.10, 1.72, -0.35, 5.75, 6.15, 11, -5],
  // 11. Bear surprised question (gaucon_02)
  [beat(26), 'clinic', -0.20, 1.62, -0.20, 5.15, 5.55, 10, 4],
  // 12. Dr. Elephant laughing & explaining (bacsi_02 part 1)
  [beat(29), 'clinic', 0.35, 1.72, -0.30, 5.45, 5.85, 10, -6],
  // 13. Organic Paper Vignette Cutaway — Inside tooth with cavity bug! (bacsi_02 part 2)
  [beat(33) - 0.15, 'cutaway', 0.45, 1.85, -0.20, 5.25, 5.35, 6, 0],
  // 14. Back to clinic — Bear shy & sorry (L37–L38)
  [beat(37) + 0.15, 'clinic', -0.15, 1.65, -0.25, 5.35, 5.75, 10, 5],
  // 15. Dr. Elephant gently treating & advising with toothbrush (L39–L45, bacsi_03)
  [beat(39), 'clinic', 0.15, 1.72, -0.30, 5.65, 6.05, 10, -4],
  // 16. Bright Morning Aqua Bathroom — Brushing teeth with rainbow bubbles chasing bug away!
  [beat(46) - 0.20, 'bathroom', 0.35, 1.65, -0.25, 5.45, 5.75, 10, -4],
  // 17. Joyful clean morning finale + Question Card + Iris-out (L48–L51)
  [beat(48) - 0.25, 'bathroom', 0.00, 1.85, -0.20, 6.15, 6.45, 10, 3],
].map(([time, room, tx, ty, tz, h16, w9, pitch, yaw], idx) => ({
  idx, time, room, tx, ty, tz, h16, w9, pitch, yaw,
}));

function shotAt(t) {
  for (let i = SHOTS.length - 1; i >= 0; i--) {
    if (t >= SHOTS[i].time) return SHOTS[i];
  }
  return SHOTS[0];
}

function updateStage(t, shot, spoken) {
  // Toggle visibility of the 5 Nordic Pastel stages cleanly
  for (const [key, st] of Object.entries(rooms)) {
    st.root.visible = key === shot.room;
  }

  // Apply scene-specific Nordic lighting mood
  if (shot.room === 'bathroom') H.mixMood('morning');
  else H.mixMood(shot.room);

  cast.reset();

  // ---- STAGE 1 & 5: SWEET KITCHEN (L1–L8, L12–L14) ----
  if (shot.room === 'kitchen') {
    rooms.kitchen.update(t);
    if (t < beat(9)) {
      // Intro walk-skip into kitchen, then happily eating sweets beside table!
      const arrive = ease(1.2, 6.5, t);
      const eating = t >= beat(5) + 1.2;
      const bx = mix(-2.75, -0.85, arrive);
      cast.show('bear', t, spoken, {
        pose: eating ? 'eat' : 'idle',
        walkPose: 'walk',
        walk: eating ? 0 : sin(arrive * PI),
        x: bx,
        z: 0.15,
        hop: eating ? Math.abs(sin(t * 4.2)) * 0.06 : 0,
        poseSince: eating ? beat(5) + 1.2 : 0,
      });
    } else {
      // L12–L14: Can't eat the delicious sweets because of toothache; Mama Bear worries beside him
      cast.show('bear', t, spoken, {
        pose: 'cry',
        x: -0.65,
        z: 0.20,
        shake: 0.75,
        poseSince: beat(12),
      });
      cast.show('mama', t, spoken, {
        pose: 'worry',
        x: -2.45,
        z: -0.10,
        lean: 0.04,
      });
    }
    return;
  }

  // ---- STAGE 2 & 9: NIGHTTIME LAVENDER BEDROOM (L9–L11, L23) ----
  if (shot.room === 'bedroom') {
    let painPos = null;
    let painStr = 0;

    if (t < beat(10)) {
      // L9: Sleeping in bed still sucking lollipop
      cast.show('bear', t, spoken, {
        pose: 'bed',
        x: -0.45,
        z: -0.35,
        shadowAlpha: 0.26,
      });
    } else if (t < beat(12)) {
      // L10–L11: Wakes up crying in pain with soft coral pain waves; Mama enters kneeling to hug!
      const mamaEnter = ease(beat(11) + 0.15, beat(11, 1), t);
      cast.show('bear', t, spoken, {
        pose: 'cry',
        x: 0.35,
        z: 0.10,
        shake: 1.0,
        poseSince: beat(10),
      });
      painPos = [0.35, 1.62, 0.22];
      painStr = 1.0;
      if (mamaEnter > 0.02) {
        cast.show('mama', t, spoken, {
          pose: mamaEnter > 0.72 ? 'kneel' : 'worry',
          walkPose: 'walk',
          walk: mamaEnter <= 0.72 ? sin(mamaEnter * PI) : 0,
          x: mix(-3.6, -1.35, mamaEnter),
          z: 0.05,
          poseSince: mamaEnter > 0.72 ? beat(11) + 1.6 : beat(11),
        });
      }
    } else {
      // L23 (70.5s – 74.65s): Mama comforts crying Bear (kneel_hug) then leads him off to clinic (walk_lead)!
      const leadStart = beat(23) + 0.95;
      const walkOut = ease(leadStart, splitAt - 0.15, t);
      const isWalking = walkOut > 0.02;
      const bearX = mix(0.65, 2.35, walkOut);
      const mamaX = mix(-1.25, 0.65, walkOut);
      cast.show('bear', t, spoken, {
        pose: 'cry',
        walkPose: 'walk',
        walk: isWalking ? 0.85 : 0,
        x: bearX,
        z: 0.15,
        shake: isWalking ? 0.35 : 0.9,
        poseSince: beat(23) - 0.8,
      });
      cast.show('mama', t, spoken, {
        pose: isWalking ? 'worry' : 'kneel',
        walkPose: 'walk',
        walk: isWalking ? 1.0 : 0,
        x: mamaX,
        z: -0.05,
        poseSince: isWalking ? leadStart : beat(23) - 0.8,
      });
      painPos = [bearX, 1.62, 0.26];
      painStr = 1.0 - walkOut * 0.55;
    }

    rooms.bedroom.update(t, painPos, painStr);
    return;
  }

  // ---- STAGE 3: SKY-BLUE & BIRCH CLASSROOM (L15–L22) ----
  if (shot.room === 'classroom') {
    rooms.classroom.update(t);

    // Teacher pose arc: point (L15–L16) -> demo_brush (L17–L18) -> wave_encourage (L19) -> smile (L20–L22)
    let tPose = 'point';
    let tSince = beat(15);
    if (t >= beat(20)) {
      tPose = 'smile'; tSince = beat(20);
    } else if (t >= beat(19)) {
      tPose = 'wave'; tSince = beat(19);
    } else if (t >= beat(17)) {
      tPose = 'demo'; tSince = beat(17);
    }
    cast.show('teacher', t, spoken, {
      pose: tPose,
      x: 1.05,
      z: -0.65,
      flip: tPose === 'point' || tPose === 'demo' ? true : false,
      waveSide: -1,
      poseSince: tSince,
    });

    // Bear pose arc: idle listening -> pout_refuse stubbornly shaking head at L20–L22 (gaucon_01!)
    const refuse = t >= beat(20);
    cast.show('bear', t, spoken, {
      pose: refuse ? 'pout' : 'idle',
      x: -1.45,
      z: 0.15,
      lean: refuse ? sin(t * 7.5) * 0.065 : 0,
      waveSide: 1,
      poseSince: refuse ? beat(20) : beat(15),
    });
    return;
  }

  // ---- STAGE 4: WHITE & MINT DENTAL CLINIC (L24–L32, L37–L45) ----
  if (shot.room === 'clinic') {
    const examFocus = (t < beat(26) || (t >= beat(39) && t < beat(40))) ? 1 : 0.35;
    rooms.clinic.update(t, examFocus);

    // Doctor pose arc: treat_lean -> examine (bacsi_01) -> laugh_step ("Cậu bé ngốc ơi!") -> explain -> treat_lean (L39) -> advise (bacsi_03) -> wave_goodbye!
    let dPose = 'treat';
    let dSince = beat(24);
    if (t >= beat(45, 1) + 0.25) {
      dPose = 'goodbye'; dSince = beat(45, 1) + 0.25;
    } else if (t >= beat(40) - 0.15) {
      dPose = 'advise'; dSince = beat(40) - 0.15;
    } else if (t >= beat(39) - 0.10) {
      dPose = 'treat'; dSince = beat(39) - 0.10;
    } else if (t >= beat(31)) {
      dPose = 'explain'; dSince = beat(31);
    } else if (t >= beat(29)) {
      dPose = 'laugh'; dSince = beat(29);
    } else if (t >= beat(25) - 0.20) {
      dPose = 'examine'; dSince = beat(25) - 0.20;
    }

    // Bear pose arc: cry (L24–L25) -> surprised (L26–L30) -> shy_sorry (L37–L38) -> idle (L39–L45) -> jump_joy (goodbye!)
    let bPose = 'cry';
    let bSince = beat(24);
    if (t >= beat(45, 1) + 0.25) {
      bPose = 'jump'; bSince = beat(45, 1) + 0.25;
    } else if (t >= beat(39) - 0.10) {
      bPose = 'idle'; bSince = beat(39) - 0.10;
    } else if (t >= beat(37)) {
      bPose = 'shy'; bSince = beat(37);
    } else if (t >= beat(26) - 0.10) {
      bPose = 'surprised'; bSince = beat(26) - 0.10;
    }

    // Mama pose arc: worry -> warm smile once treatment succeeds (L40+)
    const mSmile = t >= beat(40) - 0.15;

    cast.show('mama', t, spoken, {
      pose: mSmile ? 'smile' : 'worry',
      x: -2.35,
      z: -0.25,
      poseSince: mSmile ? beat(40) - 0.15 : beat(24),
    });

    cast.show('bear', t, spoken, {
      pose: bPose,
      x: -0.45,
      z: 0.25,
      shake: bPose === 'cry' ? 0.55 : 0,
      hop: bPose === 'jump' ? Math.abs(sin(t * 6.5)) * 0.24 : 0,
      waveSide: 1,
      poseSince: bSince,
    });

    cast.show('doctor', t, spoken, {
      pose: dPose,
      x: 1.85,
      z: -0.10,
      flip: dPose === 'treat' || dPose === 'examine',
      hop: dPose === 'laugh' ? Math.abs(sin(t * 7.2)) * 0.12 : 0,
      waveSide: -1,
      poseSince: dSince,
    });
    return;
  }

  // ---- STAGE 5A: INSIDE-TOOTH CUTAWAY (L33–L36) ----
  if (shot.room === 'cutaway') {
    // Cutaway props update inside direct() so mask tracks camera cleanly
    return;
  }

  // ---- STAGE 5B: MORNING AQUA BATHROOM FINALE (L46–L51) ----
  if (shot.room === 'bathroom') {
    const brushEnd = beat(48) + 0.30;
    const isBrushing = t < brushEnd;
    const fleeProgress = ease(beat(47) + 1.35, beat(47, 1) + 2.65, t);
    const toothReveal = ease(beat(47) + 1.45, beat(47) + 2.65, t) * (1 - ease(beat(48) + 0.10, beat(48) + 0.95, t));
    const bubblePower = isBrushing
      ? ease(beat(46), beat(46) + 0.8, t)
      : 0.42 * (1 - ease(beat(50), beat(51), t));

    rooms.bathroom.update(t, {
      bubblePower,
      bubbleOrigin: [-0.45, 1.92, -0.06],
      fleeProgress,
      toothReveal,
      toothPos: [1.65, 2.35, -0.45],
    });

    if (isBrushing) {
      cast.show('bear', t, spoken, {
        pose: 'brush',
        x: -0.45,
        z: 0.25,
        hop: Math.abs(sin(t * 8.2)) * 0.08,
        lean: sin(t * 10.5) * 0.045,
        waveSide: -1,
        poseSince: beat(46),
      });
    } else {
      // Joyful finale: Bear jumping happily beside warm smiling Mama Bear in bright morning light!
      const mamaArrive = ease(brushEnd, brushEnd + 1.35, t);
      const jumpBounce = Math.abs(sin(t * 5.2)) * 0.22 * (1 - ease(beat(51) - 0.5, beat(51) + 0.5, t));
      cast.show('bear', t, spoken, {
        pose: 'jump',
        x: -0.95,
        z: 0.25,
        hop: jumpBounce,
        poseSince: brushEnd,
      });
      cast.show('mama', t, spoken, {
        pose: 'smile',
        walkPose: 'walk',
        walk: sin(mamaArrive * PI) * 0.8,
        x: mix(2.85, 1.05, mamaArrive),
        z: 0.05,
        poseSince: brushEnd,
      });
    }
  }
}

function direct(t, shot, ctx) {
  const { camera, post, target, fitShadow, lights, frame } = ctx;
  const tall = frame.aspect < 1;
  const local = Math.max(0, t - shot.time);
  const u = ease(0, shot.idx === 0 ? 7.5 : 5.0, local);

  // Lift camera slightly when Intro or Outro hanging card is visible so card clears character heads cleanly
  const introBoard = ease(0.6, 1.5, t) * (1 - ease(beat(4, 1) - 0.7, beat(4, 1), t));
  const outroBoard = ease(beat(48) - 0.6, beat(48) + 0.3, t) * (1 - ease(beat(51) - 0.5, beat(51) + 0.1, t));
  const partBoard = isPart1 ? ease(splitAt - 2.6, splitAt - 2.0, t) : 0;
  const board = Math.max(introBoard, outroBoard, partBoard);

  // Subtle gentle breathing drift & slow push-in (never jarring)
  const zoom = shot.room === 'cutaway' ? (1 - 0.04 * u) : (1 - 0.032 * u);
  const viewH = (tall ? shot.w9 / frame.aspect : shot.h16) * zoom + board * (tall ? 0.85 : 0.72);
  const fov = tall ? 42 : 28;
  const dist = viewH / (2 * Math.tan((fov * PI) / 360));

  if (camera.near !== 0.22 || camera.fov !== fov) {
    camera.near = 0.22;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }

  const panX = shot.room === 'cutaway' ? 0 : sin(t * 0.38) * 0.09;
  target.set(
    shot.tx + panX,
    shot.ty + board * (tall ? 0.58 : 0.44) + (tall ? -0.18 : 0),
    shot.tz,
  );

  const azimRad = ((shot.yaw + u * (shot.room === 'cutaway' ? 0 : 2.2)) * PI) / 180;
  camera.position.set(...polarCameraPos({
    target: target.toArray(),
    dist,
    pitchDeg: shot.pitch,
    azim: azimRad,
    time: t,
    drift: shot.room === 'cutaway' ? 0.012 : 0.025,
  }));
  camera.lookAt(target);
  camera.updateMatrixWorld();

  if (shot.room === 'cutaway') {
    rooms.cutaway.update(t, camera, target, tall);
  }

  post.focus.copy(target);
  post.o.focusBand = mix(tall ? 0.52 : 0.56, 0.74, board);
  post.o.maxBlur = shot.room === 'cutaway' ? 7 : 12;
  post.o.depthWeight = shot.room === 'cutaway' ? 0.45 : 0.72;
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

// Deterministic capture hook matching ep5 convention
const clock = window.__papercraft;
let firstStep = true;
window.__ep6Capture = {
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
window.__ep6 = { shots: SHOTS, speak, shotAt, splitAt };
