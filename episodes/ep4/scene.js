import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { createHarness } from 'papercraft/harness.js';
import { polarCameraPos, smootherstep } from 'papercraft/lib/paper-motion.js';
import { color, light, lens, moods, makeWorkshop, paintGround, forestSet, foregroundSet,
  interiorSet, bakerySet } from './theme.js';
import { loadArt, makeMother, makeKid, makeWolf, makeThoughts, voiceAt, animateThought, lean, paperRise } from './characters.js';

async function get(url, type = 'json') {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Cannot load ' + url);
  return response[type]();
}

const [art, timeline, srt] = await Promise.all([
  loadArt(), get('./voice_timeline.json'), get('./subtitles_synced.srt', 'text'),
]);
const voices = await Promise.all(timeline.voices.map(async line =>
  ({ ...line, cues: (await get('../../' + line.cue_file)).mouthCues })));
const stamp = value => {
  const [h, m, s] = value.replace(',', '.').split(':').map(Number);
  return (h * 60 + m) * 60 + s;
};
const captions = srt.trim().split(/\r?\n\s*\r?\n/).map(block => {
  const [line, bounds, ...lines] = block.split(/\r?\n/);
  const [start, end] = bounds.split(' --> ').map(stamp);
  return { line: Number(line), start, end, text: lines.join(' ') };
});
const beat = (line, fraction = 0) => {
  const { start, end } = captions[line - 1];
  return start + (end - start) * fraction;
};
const span = (t, line, end) => smootherstep(beat(line), beat(end), t);
const reach = (t, line, end) => t >= beat(line) && t < beat(end);
const lerp = THREE.MathUtils.lerp;

const H = createHarness({
  bounds: { x0: -40, x1: 40, z0: -39, z1: 34 }, ground: color.sage,
  // The harness sizes the ground from this overview; the shot table sets the film camera.
  stock: '#fff6e9', view: { pitch: 46, dist: 26, target: [0, 2.3, -.8], fov: 28, closer: 1.08 },
  light, lens, moods, roam: true, autoOpen: false,
});

await document.fonts.load('700 40px "Episode Baloo"');
const S = makeWorkshop(H, art);
paintGround(H);
const yard = S.group(H.scene);
const room = S.group(H.scene, [37, 0, 0]);
const shop = S.group(H.scene, [-37, 0, 0]);
const macro = S.group(H.scene, [0, 0, 33]);
const threshold = S.group(H.scene, [-37, 0, 33]);

const front = forestSet(S, H, yard);
const foreground = foregroundSet(S, yard);
const house = interiorSet(S, H, room);
const bakery = bakerySet(S, H, shop);
const outside = { mother: makeMother(S, yard, 3.62, true), kid: makeKid(S, yard, 2.56),
  wolf: makeWolf(S, yard, 3.78) };
const insideRig = S.group(room);
const inside = { mother: makeMother(S, insideRig), kid: makeKid(S, insideRig) };
const embraceAnchor = new THREE.Vector3(-.72, .081, -.46);
const embraceOffset = new THREE.Vector3();
const storeWolf = makeWolf(S, shop, 3.77);
const cutKid = makeKid(S, threshold, 2.55);
const cutWolf = makeWolf(S, threshold, 3.55);
const minds = makeThoughts(S, H.scene);


function questionCard() {
  const root = S.group(H.scene);
  const width = 8;
  const [lead, rest] = captions[73].text.split(/,\s+/, 2);
  const words = rest.split(/\s+/);
  const lines = [lead + ',', words.slice(0, -3).join(' '), words.slice(-3).join(' ')];
  const make = (height, rows, fontSize, lineHeight, parent, y = 0) => {
    const title = rows.length === 1;
    const card = S.group(parent, [0, y, 0]);
    S.round(card, width, height, .20, [.061, -height-.065, -.035],
      S.plain(title ? '#9A553D' : '#C29462'), { thickness: .075 });
    S.round(card, width, height, .20, [0, -height, .024], A => {
      A.gradient(title ? '#F2CCA5' : '#FFF3D8', title ? '#D79D76' : '#EACDA0', .10);
      A.marks('speckle', { color: '#955D40', alpha: .24, size: .033 });
      A.innerShade('#9B5439', { alpha: .13, blurPx: 5 });
      A.draw(g => {
        const inset = .18;
        const half = width / 2 - inset;
        g.strokeStyle = title ? '#A9684E' : '#B78B60';
        g.lineWidth = .019;
        g.beginPath();
        g.roundRect(-half, inset, 2 * half, height - 2 * inset, .12);
        g.stroke();
        if (title) {
          // Small printed leaf flourishes echo the maple leaves in the opening.
          for (const side of [-1, 1]) {
            g.save();
            g.translate(side * (half - .48), height / 2);
            g.scale(side, 1);
            g.rotate(.41);
            g.fillStyle = '#9E5B44';
            g.beginPath();
            g.ellipse(0, 0, .135, .053, 0, 0, 2 * Math.PI);
            g.fill();
            g.restore();
          }
        }
        g.scale(1, -1);
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = title ? '#633B30' : '#473034';
        const maxWidth = width - 1.60;
        g.font = `700 ${fontSize}px "Episode Baloo", sans-serif`;
        const widest = Math.max(...rows.map(text => g.measureText(text).width));
        g.font = `700 ${fontSize * Math.min(1, maxWidth / widest)}px "Episode Baloo", sans-serif`;
        rows.forEach((text, row) => {
          const y = -.5 * height + (row - .5 * (rows.length - 1)) * lineHeight;
          g.fillText(text, 0, y, maxWidth);
        });
      });
    }, { thickness: .068, pxPerUnit: 128 });
    card.traverse(node => { if (node.isMesh) node.castShadow = false; });
    return card;
  };
  const heading = make(.91, [captions[72].text], .39, 0, root);
  const prompt = make(1.69, lines, .423, .377, heading, -.85);
  prompt.position.z = -.079;
  const headingRise = paperRise(2.45, .65);
  const promptRise = paperRise(2.65, .61);
  const forward = new THREE.Vector3(), upwards = new THREE.Vector3();
  root.visible = false;
  return (t, camera, distance) => {
    const exit = smootherstep(beat(74, 1), Math.min(beat(75), beat(74, 1) + .48), t);
    root.visible = t >= beat(73) && exit < 1;
    if (!root.visible) return;
    const tall = camera.aspect < 1;
    const depth = distance - .30;
    const viewHeight = 2 * depth * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.getWorldDirection(forward);
    upwards.set(0,1,0).applyQuaternion(camera.quaternion);
    root.position.copy(camera.position).addScaledVector(forward, depth)
      .addScaledVector(upwards, viewHeight * (tall ? .357 : .436));
    root.quaternion.copy(camera.quaternion);
    const open = headingRise(t - beat(73));
    const unfold = promptRise(t - beat(74));
    heading.rotation.x = -.82 * (1 - open) - .56 * exit;
    heading.position.y = -.23 * (1 - open) + .34 * exit;
    prompt.visible = t >= beat(74);
    prompt.rotation.x = -.98 * (1 - unfold) + .25 * exit;
    prompt.scale.y = Math.max(.001, unfold);
    root.scale.setScalar(viewHeight * camera.aspect * (tall ? .82 : .565) / width *
      Math.max(.001, (.81 + .19 * open) * smootherstep(0, .12, t - beat(73)) * (1 - exit)));
  };
}
const showQuestion = questionCard();

function closeSet() {
  const z = 33;
  const depth = S.group(macro);
  S.slice(depth, 19, 11, [0, -.048, 6], S.plain('#927353'), { thickness: .064 });
  S.round(depth, 10.6, 3.2, .15, [0, -.27, -1.18], S.plain('#444858', '#293a38'), { pxPerUnit: 27 });
  const backdrop = S.oval(depth, 2.9, .56, [-.82, .83, -1.07], S.plain('#737970'));
  backdrop.castShadow = false;
  S.slice(depth, 12, 4.18, [0, .025, .18], S.plain('#727c66', '#466052'));
  const props = [
    S.prop(depth, 'wolf_legs_black', 1.27, [0, .07, -.34]),
    S.prop(depth, 'wolf_legs_flour', 1.25, [.12, .07, -.39]),
    S.prop(depth, 'goat_legs_white', 1.30, [.02, .08, -.39]),
  ];
  const door = S.prop(depth, 'latched_door', 6.0, [0, .72, .41], { thickness: .20 });
  const pineWall = A => {
    A.gradient('#bf915f', '#794d37', .20);
    A.draw(g => {
      const { box, r: rnd } = A;
      for (let y = .07; y < box.y1; y += .51) {
        g.fillStyle = '#664737';
        g.fillRect(box.x0, y, box.w, .033);
        g.fillStyle = 'rgba(248,207,142,.36)';
        g.fillRect(box.x0, y + .04, box.w, .031);
        for (let j = 0; j < 18; j++) {
          const x = box.x0 + rnd() * box.w;
          const v = y + .09 + rnd() * .32;
          g.strokeStyle = j % 2 ? 'rgba(96,65,46,.26)' : 'rgba(221,176,115,.30)';
          g.lineWidth = .013; g.beginPath(); g.moveTo(x, v); g.quadraticCurveTo(x + .31, v + .038, x + .67, v); g.stroke();
        }
      }
    });
  };
  for (const side of [-1, 1]) {
    S.rect(depth, 5.6, 6.2, [5.0 * side, -.037, .35], pineWall);
    S.round(depth, .31, 5.1, .072, [2.03 * side, .04, .53], S.plain('#775340'));
  }
  S.round(depth, 5.23, .17, .06, [0, -.04, .62], S.plain('#a58361'), { thickness: .26 });
  H.lamp(.51, 2.16, z + 1.9, .37, 6.5);
  return { props, door };
}

function crossSet() {
  const scene = S.group(threshold);
  S.slice(scene, 5.65, 8.2, [-3.15, .034, 5], S.plain('#bc9268', '#986447'));
  S.slice(scene, 7.65, 8.2, [3.59, .012, 5], S.plain('#6f886d', '#43594d'));
  S.rect(scene, 6.52, 6.82, [-3.6, .03, -3.17], A => {
    A.gradient('#dda971', '#a16d50', .14);
    A.draw(g => {
      for (let y = .35; y < 6.8; y += .5) {
        g.fillStyle = '#ae7c55'; g.fillRect(-3.23, y, 6.46, .034);
        g.fillStyle = '#dcb284'; g.fillRect(-3.23, y + .041, 6.46, .022);
      }
    });
  });
  S.rect(scene, 8.83, 6.94, [4.7, .03, -3.10], S.plain('#526f5b', '#3c4356'));
  const border = S.group(scene, [0, .03, -.86]);
  border.rotation.y = -Math.PI * .32;
  S.rect(border, 2.4, 4.4, [0, 0, -.13], S.plain('#775741'), { thickness: .36 });
  S.prop(border, 'latched_door', 3.5, [0, .16, .08], { thickness: .14 });
  S.round(border, 2.61, .22, .08, [0, 3.65, .09], S.plain('#9f704c'));
  S.rect(border, .20, 4.45, [-1.19, 0, .10], S.plain('#b78961'), { thickness: .20 });
  S.rect(border, .19, 4.43, [1.24, 0, .04], S.plain('#674938'), { thickness: .25 });
  for (let i = 0; i < 6; i++) {
    const pts = [[-1.1, .12], [1.1, .12], [.52, 1.26], [.79, 1.13], [.28, 2.33], [.58, 2.08],
      [.02, 3.32], [-.6, 2.03], [-.31, 2.29], [-.86, 1.10], [-.54, 1.22]];
    S.paper(scene, pts, [1.79 + i * .91, 0, -2.45 + Math.sin(i) * .64],
      S.plain(i % 2 ? '#405949' : '#516955'), { pxPerUnit: 24 });
  }
  const rug = S.oval(scene, 1.49, 1.43, [-1.68, .087, .51], A => {
    A.gradient('#b66753', '#a5674c', .2); A.felt(.82);
    A.draw(g => {
      for (let j = 0; j < 10; j++) {
        g.strokeStyle = j % 2 ? '#ead1a4' : '#9a544c'; g.lineWidth = .020;
        g.beginPath(); g.arc(0, 0, 1.36 - j * .062, 0, 7); g.stroke();
      }
    });
  }, { thickness: .055 });
  rug.rotation.x = -Math.PI / 2;
  H.lamp(-38.5, 3.06, 33.2, 1.5, 9.0);
}
const feet = closeSet();
crossSet();

const lookingWolf = S.prop(room, 'wolf_low', 3.68, [1.57, .70, house.wallZ - .32], { contact: 0 });
lookingWolf.traverse(node => { if (node.material) node.material.color.multiplyScalar(.54); });
const lookingGoat = S.prop(room, 'mother_extras', 3.38, [2.09, .91, house.wallZ - .28], { contact: 0 });

const matteUniforms = {
  epPaper: { value: new THREE.CanvasTexture(H.paper.sheet) },
  epAperture: { value: 0 },
  epTurn: { value: 0 },
  epIris: { value: -1 },
  epCenter: { value: new THREE.Vector2(.5, .49) },
};
matteUniforms.epPaper.value.wrapS = matteUniforms.epPaper.value.wrapT = THREE.RepeatWrapping;

// Grade the cut edge on the WebGL canvas so the shared capture path includes it.
function applyMatte(post) {
  if (post.grade.uniforms.epIris) return;
  Object.assign(post.grade.uniforms, matteUniforms);
  post.grade.fragmentShader = post.grade.fragmentShader.replace('void main()', String.raw`
uniform sampler2D epPaper;
uniform float epAperture, epIris, epTurn;
uniform vec2 epCenter;
void main()`).replace('  gl_FragColor = vec4( clamp( col, 0.0, 1.0 ), 1.0 );', String.raw`
  vec2 shortAxis = uRes / min(uRes.x, uRes.y);
  if (epAperture > 0.0) {
    bool tall = shortAxis.y > 1.0;
    vec2 r = (vUv - vec2(0.5, 0.502)) * shortAxis;
    r /= tall ? vec2(0.447, 0.461) : vec2(0.665, 0.379);
    float a = atan(r.y, r.x + 0.00001);
    float wiggle = 1.0 + 0.063*sin(a*3.0 + 0.6) + 0.034*sin(a*7.0 - 0.9) + 0.024*cos(a*5.0);
    float cut = length(r) - wiggle * mix(1.48, 1.0, epAperture);
    float aa = max(fwidth(cut), 0.001);
    vec3 paper = texture2D(epPaper, vUv * shortAxis * 2.7).rgb;
    float tooth = dot(paper, vec3(0.33)) - 0.86;
    float fleck = hash12(floor(gl_FragCoord.xy * 0.57)) - 0.5;
    vec3 cover = vec3(0.106, 0.101, 0.129) + 0.32 * tooth + 0.019 * fleck;
    cover -= 0.027 * smoothstep(0.30, 1.4, length(r));
    float lip = (1.0 - smoothstep(0.003, 0.022, max(0.0, cut))) * (0.48 + 0.52*max(0.0, sin(a+0.4)));
    cover += lip * vec3(0.18, 0.137, 0.105);
    vec3 shaded = col * (1.0 - 0.41 * smoothstep(-0.047, 0.0, cut));
    col = mix(col, mix(shaded, cover, smoothstep(-aa, aa, cut)), epAperture);
  }
  col = mix(col, vec3(0.087, 0.061, 0.066), epTurn);
  if (epIris == 0.0) {
    col = vec3(0.0);
  } else if (epIris > 0.0) {
    float circle = length((vUv - epCenter) * shortAxis);
    float aa = max(fwidth(circle), 0.0007);
    col *= 1.0 - smoothstep(epIris - aa, epIris + aa, circle);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);`);
  post.grade.needsUpdate = true;
}

const shot = (line, fraction, stage, wide, tall, label, opts = {}) =>
  ({ t: line === 0 ? 0 : beat(line, fraction), stage, wide, tall, label, ...opts });

// Six coordinates per frame: world target xyz, distance, pitch and azimuth.
const shots = [
  shot(0, 0, yard, [-1.9, 2.61, -.5, 22.2, 11, -13], [-1.05, 2.65, -.81, 23.7, 10, -8], 'opening',
    { endWide: [.20, 2.64, -.8, 20.9, 13, -5], endTall: [.15, 2.65, -.86, 23.8, 11, -4], move: 4.9 }),
  shot(5, .12, room, [-.66, 2.12, -.95, 12.4, 8, -5], [-.62, 2.10, -.8, 11.6, 8, -2], 'lesson'),
  shot(10, .45, room, [-.105, 1.65, -.49, 9.7, 8, 4], [-.11, 1.72, -.44, 10.4, 8, 5], 'question'),
  shot(12, .46, room, [-.69, 1.93, -.72, 12.4, 9, -6], [-.65, 1.98, -.66, 12.8, 8, -3], 'password'),
  shot(17, 0, yard, [.48, 1.89, -1.28, 14.5, 10, -18], [.32, 2.0, -1.11, 14.2, 9, -13], 'wolf',
    { endWide: [.71, 1.89, -1.49, 12.5, 9, -14], endTall: [.58, 1.99, -1.11, 13.15, 10, -11] }),
  shot(19, .52, yard, [.47, 1.91, -1.25, 12.7, 9, -16], [.47, 1.94, -1.25, 13.2, 10, -10], 'knock'),
  shot(22, 0, room, [.76, 1.54, -1.20, 12.9, 12, 5], [.85, 1.68, -1.28, 13.0, 10, 4], 'runInside'),
  shot(25, .15, room, [1.0, 1.62, -1.52, 8.4, 8.5, 7], [1.0, 1.70, -1.40, 10.5, 8, 5], 'listen'),
  shot(27, .05, threshold, [0, 1.92, -.33, 12.1, 9, 1], [-.04, 2.03, -.52, 13.4, 9, 0], 'across'),
  shot(29, .03, room, [1.0, 2.07, -1.35, 10.7, 9, 6], [1.01, 2.13, -1.39, 11.7, 9, 3], 'remember'),
  shot(32, 0, threshold, [.43, 1.92, -.58, 11.9, 8.4, 3], [.13, 2.0, -.55, 13.3, 9, 1], 'excuse'),
  shot(35, 0, room, [1.42, 1.25, -1.77, 8.1, 10, 8], [1.4, 1.17, -1.72, 10.2, 9, 6], 'kneel'),
  shot(36, .03, macro, [.01, .61, .05, 5.3, 8, -2], [.03, .59, .04, 5.15, 9, 0], 'blackFeet', { matte: true }),
  shot(37, 0, room, [1.16, 1.97, -1.61, 10.5, 9, 8], [1.06, 2.16, -1.54, 11.8, 9, 5], 'rejection'),
  shot(40, 0, yard, [.26, 1.89, -.77, 15.1, 10, -6], [.02, 2.00, -.65, 15.7, 11, -2], 'firstFlight'),
  shot(42, 0, shop, [-.76, 2.66, -.76, 17.5, 9, -6], [-.53, 2.78, -.70, 17.0, 9, -5], 'bakeryWide'),
  shot(43, .36, shop, [.45, 2.59, .19, 13.4, 17, -8], [.46, 2.56, .19, 13.7, 16, -6], 'powder'),
  shot(45, 0, yard, [.68, 1.92, -1.28, 13.5, 10, -11], [.79, 1.91, -1.25, 13.8, 9, -9], 'secondKnock'),
  shot(48, 0, room, [1.23, 1.21, -1.70, 9.0, 10, 5], [1.22, 1.30, -1.54, 10.8, 9, 6], 'kneel'),
  shot(49, .02, macro, [.08, .64, .035, 5.32, 7, -1], [.03, .62, .045, 5.34, 8, 1], 'flourFeet', { matte: true }),
  shot(50, .05, room, [1.12, 1.69, -1.42, 9.1, 8, 5], [1.11, 1.70, -1.32, 10.1, 8, 5], 'sniff'),
  shot(53, 0, room, [1.335, 2.37, -1.78, 12.2, 8, 10], [1.43, 2.46, -1.62, 12.4, 8, 10], 'stool'),
  shot(55, .56, room, [2.06, 4.19, -3.01, 5.8, 1, 1], [2.06, 4.22, -3.02, 5.61, 2, 1], 'wolfEars', { matte: true }),
  shot(56, 0, room, [1.38, 2.53, -1.96, 11.8, 8, 8], [1.37, 2.61, -1.75, 12.4, 8, 8], 'warning'),
  shot(60, 0, yard, [.33, 1.81, -.65, 15.4, 9.5, -8], [.29, 1.88, -.62, 16.0, 9, -7], 'lastFlight'),
  shot(62, 0, yard, [.21, 2.02, -1.09, 13.7, 8, -15], [.41, 2.06, -1.0, 13.9, 8, -13], 'return'),
  shot(65, 0, room, [1.08, 1.69, -1.67, 9.2, 8, 4], [1.1, 1.56, -1.7, 10.9, 8, 3], 'recognize'),
  shot(66, .17, macro, [.02, .60, .045, 5.38, 7, 2], [.04, .59, .045, 5.24, 8, 1], 'goatFeet', { matte: true }),
  shot(67, 0, room, [1.35, 2.43, -1.83, 12.7, 8, 9], [1.43, 2.49, -1.64, 12.7, 8, 8], 'stool'),
  shot(67, .61, room, [2.08, 4.18, -3.02, 5.84, 2, 0], [2.09, 4.18, -3.03, 5.77, 2, 0], 'goatEars', { matte: true }),
  shot(68, 0, room, [.83, 2, -1.73, 12.7, 9, 8], [.89, 2.14, -1.63, 13.2, 8, 5], 'reunite'),
  shot(70, 0, room, [-.61, 1.91, -.82, 11.7, 9, -8], [-.56, 1.96, -.72, 11.7, 8, -4], 'hug',
    { endWide: [-.57, 1.84, -.78, 10.3, 7.5, -5], endTall: [-.53, 1.90, -.71, 11.0, 7.5, -3], move: 10.1 }),
  shot(75, 0, room, [-.57, 1.84, -.78, 10.3, 7.5, -5], [-.53, 1.90, -.71, 11.0, 7.5, -3], 'iris'),
];

const sets = [yard, room, shop, threshold, macro];
const finalCaption = captions.at(-1);
let currentIndex = 0, lastMoodKey = '', lastMoodMix = -1;
let lastStage = null;

function chooseShot(time) {
  let i = shots.length - 1;
  while (i > 0 && time < shots[i].t) i--;
  return i;
}

function shotEase(index, t) {
  const cut = shots[index];
  const duration = cut.move ?? (shots[index + 1]?.t ?? timeline.duration) - cut.t;
  return smootherstep(cut.t, cut.t + duration, t);
}

function shotPose(index, t, tall) {
  const cut = shots[index];
  const start = tall ? cut.tall : cut.wide;
  const end = (tall ? cut.endTall : cut.endWide) || start;
  const u = shotEase(index, t);
  return start.map((v, i) => lerp(v, end[i], u));
}

function colorScene(t, stage) {
  const recall = t >= beat(62);
  const indoors = stage === room || stage === threshold;
  let a = 'day', b = a, k = 0;
  if (recall) {
    a = 'sunset'; b = 'bedtime'; k = span(t, 68, 75);
  } else if (stage === shop) {
    a = b = 'bakery';
  } else if (indoors) {
    a = b = 'lamplight';
    if (t < beat(17)) {
      a = 'day'; k = .36;
    }
  } else {
    b = 'shadow'; k = smootherstep(beat(16, .52), beat(17, .39), t);
  }
  const moodKey = [a, b, stage.id].join(':');
  if (moodKey !== lastMoodKey || Math.abs(k - lastMoodMix) > .003 || k === 1 && lastMoodMix !== 1) {
    H.mixMood(a, b, k);
    lastMoodMix = k;
    lastMoodKey = moodKey;
    // The harness stores intensity for each practical light. Select the lights
    // belonging to the current stage while keeping its lighting shader stable.
    for (const lamp of H.lampLights) {
      const x = lamp.position.x, z = lamp.position.z;
      const belongs = stage === room ? x > 25 : stage === shop ? x < -25 && z < 15
        : stage === threshold ? x < -25 && z > 15 : stage === macro ? x > -20 && z > 15 : false;
      if (!belongs) lamp.intensity = 0;
    }
    H.scene.background.set(stage === room ? '#95694c' : stage === shop ? '#a98d72'
      : recall ? P.mix('#f4a77a', color.violet, k) : stage === yard ? P.mix('#e5ccb5', color.smoke, k * .89) : '#484a5c');
    front.sun.visible = stage === yard && (!k || recall);
  }
}

const milkAt = beat(7, .07);
const hoofAt = beat(31, .025);
const sackAt = beat(41, .31);
const hornOne = beat(38, .03);
const hornTwo = beat(59, .025);
const focusVec = new THREE.Vector3(), centerVec = new THREE.Vector3();
const thoughtVec = new THREE.Vector3();

function showThoughts(t, camera) {
  const place = (index, start, end, actor, x, y, z) => {
    thoughtVec.set(x, y, z);
    actor.localToWorld(thoughtVec);
    animateThought(minds[index], thoughtVec, camera, t - start, end - t);
  };
  place(0, milkAt, beat(8, .02), inside.mother.actor, .26, 4.18, -.02);
  place(1, hoofAt, beat(32), inside.kid.actor, -.27, 3.21, 0);
  place(2, sackAt, beat(42), outside.wolf.actor, .12, 4.36, .03);
  const first = t < hornTwo;
  place(3, first ? hornOne : hornTwo, first ? beat(39, .31) : beat(60), inside.kid.actor, -.86,
    first ? 3.51 : 3.60, 0);
}

function stageActors(time, cut, spoken) {
  const t = time;
  const mouth = name => spoken?.speaker === name ? spoken.mouth : -1;
  const doorEnter = span(t, 68, 69);
  const hugMove = smootherstep(beat(69, .20), beat(70, .15), t);

  if (cut.stage === yard) {
    const { mother, kid, wolf } = outside;
    const early = t < beat(17);
    const recall = t >= beat(62);
    mother.actor.visible = early || recall;
    kid.actor.visible = early;
    wolf.actor.visible = !early && !recall;
    const out = recall ? 0 : smootherstep(beat(15, .59), beat(17), t);
    mother.actor.position.set(recall ? -.28 : -1.34 - 4.0 * out, .025, recall ? -.44 : .73);
    mother.actor.rotation.y = recall ? .08 : -.06;
    kid.actor.position.set(.50, .024, .78);
    kid.actor.rotation.y = .12;
    lean(mother, t, 0, out); lean(kid, t);
    mother.mouth(mouth('deme')); kid.face(0, mouth('decon'));
    const sneak = smootherstep(beat(17, .28), beat(19, .83), t);
    const first = cut.label === 'firstFlight';
    const second = cut.label === 'lastFlight';
    const departure = first ? smootherstep(beat(40), beat(42), t)
      : second ? smootherstep(beat(60), beat(62), t) : 0;
    const returning = cut.label === 'secondKnock';
    const returnWalk = smootherstep(beat(45), beat(45, .54), t);
    const wolfX = first || second ? lerp(-.20, -6.8, departure)
      : returning ? lerp(-2.95, -.23, returnWalk) : lerp(-2.88, -.26, sneak);
    wolf.actor.position.set(wolfX, .028, lerp(-.94, -1.37, sneak) + departure * .85);
    wolf.actor.rotation.y = -.04 + (first || second ? departure * .25 : Math.sin(t * 1.2) * .05);
    lean(wolf, t, 0, first || second ? Math.sin(departure * Math.PI) : returning ? 1 - returnWalk : 0);
    wolf.face(first || second ? 1 : 0, mouth('soi'), returning || second);
    front.rail.rotation.y = 0;
  }

  if (cut.stage === room) {
    const { mother, kid } = inside;
    const teaching = t < beat(17);
    const together = reach(t, 68, 75) || t >= beat(75);
    const hugging = t >= beat(70);
    const embrace = smootherstep(beat(70) - .25, beat(70) + .69, t);
    insideRig.rotation.z = .012 * Math.sin((t - beat(70)) * 1.2) * embrace;
    insideRig.position.copy(embraceAnchor)
      .sub(embraceOffset.copy(embraceAnchor).applyQuaternion(insideRig.quaternion));
    insideRig.position.y += .007 * Math.sin((t - beat(70)) * 1.7) * embrace;
    let kidX = 1.14, kidY = .081, kidZ = -1.65, turn = -.07, gait = 0, lookingUp = false;
    const stoolBeat = reach(t, 53, 56) || reach(t, 67, 68);
    const crouch = reach(t, 35, 37) || reach(t, 48, 50) || reach(t, 66, 67);
    const approach = cut.label === 'runInside' || cut.label === 'kneel' && reach(t, 48, 49);
    house.stool.visible = !teaching && (t >= beat(53) && t < beat(69));
    const shift = smootherstep(beat(53, .14), beat(53, .83), t);
    // The edge-on stool has a physical paper seat. The two soles share its y plane.
    house.stool.position.x = lerp(2.7, 1.33, shift);
    house.stool.position.z = lerp(-.65, -1.71, shift);
    if (teaching) {
      kidX = .49; kidZ = -.44; turn = -.07;
    } else if (approach) {
      const run = cut.label === 'runInside' ? smootherstep(beat(22), beat(22, .67), t)
        : smootherstep(beat(48), beat(48, .67), t);
      kidX = lerp(-1.50, 1.11, run); kidZ = lerp(.20, -1.64, run);
      gait = Math.sin(run * Math.PI);
    } else if (stoolBeat) {
      const first = t < beat(56);
      const climb = first ? smootherstep(beat(53, .62), beat(54, .14), t)
        : smootherstep(beat(67), beat(67, .31), t);
      kidX = lerp(.71, house.stool.position.x, climb);
      kidY = lerp(.081, house.stool.position.y + 1.002, climb);
      kidZ = lerp(-1.06, house.stool.position.z - .020, climb);
      lookingUp = climb > .66;
      turn = climb * .11;
    } else if (together) {
      kidX = lerp(1.11, -.415, hugMove);
      kidZ = lerp(-1.65, -.39, hugMove);
    } else if (t >= beat(56) && t < beat(60)) {
      const down = smootherstep(beat(56), beat(56, .63), t);
      kidX = lerp(1.33, .63, down);
      kidY = lerp(1.064, .081, down);
      kidZ = lerp(-1.71, -1.16, down);
    }
    if (crouch) {
      kidX = 1.34; kidZ = -1.85; turn = .12;
    }
    const squat = crouch ? .80 : 1;
    kid.actor.visible = cut.label !== 'wolfEars' && cut.label !== 'goatEars';
    kid.actor.position.set(kidX, kidY, kidZ);
    kid.actor.rotation.y = turn;
    kid.pose.scale.setScalar(squat);
    lean(kid, t, 0, gait, 1 - embrace);
    if (crouch) kid.pose.rotation.z -= .22;
    kid.pose.rotation.z += .065 * embrace;
    const neutralSpeak = mouth('decon') >= 0;
    const expression = neutralSpeak ? 0 : hugging ? 2 : lookingUp ? 3 : crouch ? 4
      : teaching || together ? 0 : t >= beat(25) && t <= beat(57) ? 1 : 0;
    kid.face(expression, mouth('decon'));

    mother.actor.visible = teaching || together;
    mother.actor.position.set(teaching ? -1.31 : lerp(2.08, -1.02, hugMove),
      .081, teaching ? -.66 : lerp(-3.17, -.53, Math.max(hugMove, .72 * doorEnter)));
    mother.actor.rotation.y = teaching ? -.055 : -.10;
    lean(mother, t, 0, 0, 1 - embrace);
    mother.pose.rotation.z -= .052 * embrace;
    mother.pose.scale.setScalar(teaching ? 1 : lerp(.90, 1, Math.max(doorEnter, hugMove)));
    mother.mouth(mouth('deme'));
    const reachArm = smootherstep(.43, 1, embrace);
    mother.arm.visible = embrace > .43 && hugMove > .90;
    mother.arm.rotation.y = -.32 * (1 - reachArm);
    mother.arm.position.z = kidZ - mother.actor.position.z + lerp(-.14, .091, reachArm);
    lookingWolf.visible = t >= beat(54, .22) && t < beat(57, .05);
    lookingGoat.visible = reach(t, 67, 68);
    lookingWolf.position.y = .70 + Math.sin(t * 1.45) * .023;
    house.door.rotation.y = -1.1 * doorEnter * (1 - smootherstep(beat(69, .06), beat(69, .76), t));
  }

  if (cut.stage === shop) {
    const approach = smootherstep(beat(42), beat(43, .24), t);
    const descend = smootherstep(beat(43, .35), beat(43, .81), t);
    const climb = smootherstep(beat(44, .34), beat(44, .89), t);
    const leaving = smootherstep(beat(44, .88), beat(45), t);
    // The two planted hind paws move with the same body: up across the lip,
    // down into the powder, then back out over the rim after the coating binds.
    const x = lerp(3.24, 1.65, approach) - 1.34 * descend + 1.31 * climb + .68 * leaving;
    const z = lerp(-.27, -.075, approach) + .675 * descend - .50 * climb;
    const height = .065 + .25 * (descend - climb) +
      .96 * Math.sin(Math.PI * descend) + 1.02 * Math.sin(Math.PI * climb);
    storeWolf.actor.position.set(x, height, z);
    storeWolf.actor.rotation.y = -.085;
    lean(storeWolf, t, 0, Math.sin(approach * Math.PI) * (1 - descend));
    storeWolf.pose.rotation.z += .085 * Math.sin(Math.PI * descend) - .078 * Math.sin(Math.PI * climb);
    storeWolf.face(1, -1, t >= beat(44, .18));
    const landed = beat(43, .77);
    const secondPuff = beat(44, .57);
    const cloud = t - (t < secondPuff ? landed : secondPuff);
    for (const { flake, x, y, z, phase, s } of bakery.particles) {
      const age = (cloud - .12 * phase) / (1.18 + .29 * phase);
      flake.visible = age > 0 && age < 1;
      if (!flake.visible) continue;
      const spread = (1 - Math.exp(-3.1 * age)) / (1 - Math.exp(-3.1));
      const drift = Math.sin(age * 4 + phase * 7) * .09 * spread;
      flake.position.set(x * (.10 + .51 * spread) + drift,
        .79 + y * .82 * spread + .28 * age - .24 * age * age,
        (z - .55) * .58 * spread + .18 * age);
      flake.scale.setScalar(s * smootherstep(0, .21, age) * (1 - smootherstep(.54, 1, age)));
      flake.rotation.z = 4.5 * spread + phase;
    }
  }

  if (cut.stage === macro) {
    const p = cut.label === 'blackFeet' ? 0 : cut.label === 'flourFeet' ? 1 : 2;
    feet.props.forEach((part, i) => { part.visible = i === p; });
    const local = time - cut.t;
    feet.props[p].position.z = -.89 + .60 * smootherstep(0, 1.15, local);
    feet.props[p].rotation.z = Math.sin(1.5 * local) * .032;
  }

  if (cut.stage === threshold) {
    cutKid.actor.position.set(-1.38, .078, .66);
    cutKid.actor.rotation.y = .18;
    lean(cutKid, t);
    cutKid.face(mouth('decon') >= 0 ? 0 : 1, mouth('decon'));
    cutWolf.actor.position.set(1.80, .037, -.19);
    cutWolf.actor.rotation.y = -.15;
    cutWolf.face(1, mouth('soi'));
    lean(cutWolf, t);
  }
}

H.setCameraController((time, dt, { camera, target, post, frame, fitShadow, lights }) => {
  const t = Math.min(time, timeline.duration);
  const index = chooseShot(t), cut = shots[index];
  if (cut.stage !== lastStage) {
    for (const group of sets) group.visible = group === cut.stage;
    lastStage = cut.stage;
  }
  colorScene(t, cut.stage);
  const tall = frame.aspect < 1;
  const u = shotEase(index, t);
  let coords = shotPose(index, t, tall);
  const previous = shots[index - 1], next = shots[index + 1];
  if (previous?.stage === cut.stage && !previous.matte && !cut.matte && t < cut.t + .47) {
    const blend = smootherstep(cut.t, cut.t + .47, t);
    coords = shotPose(index - 1, t, tall).map((v, i) => lerp(v, coords[i], blend));
  }
  const origin = cut.stage.position;
  target.set(coords[0] + origin.x, coords[1], coords[2] + origin.z);
  const boardFraming = smootherstep(beat(73) - .62, beat(73) + .48, t) *
    (1 - smootherstep(beat(74, 1) - .06, beat(75) + .22, t));
  target.y += boardFraming * (tall ? .60 : 1.11);
  const dist = coords[3] + boardFraming * (tall ? .86 : 2.20);
  const desiredFov = tall ? 44 : 28;
  if (camera.near !== .28 || camera.fov !== desiredFov) {
    camera.near = .28;
    camera.fov = desiredFov;
    camera.updateProjectionMatrix();
  }
  camera.position.set(...polarCameraPos({ target: target.toArray(), dist, pitchDeg: coords[4],
    azim: THREE.MathUtils.degToRad(coords[5]), time: t, drift: .028 }));
  camera.lookAt(target);
  camera.updateMatrixWorld();
  if (index !== currentIndex || lastShadow.distanceToSquared(target) > 4.0) {
    fitShadow(lights, target);
    lastShadow.copy(target);
    currentIndex = index;
  }
  focusVec.copy(target);
  if (cut.label === 'opening') focusVec.set(.15, 2.44, -.28);
  if (cut.label === 'powder') focusVec.set(origin.x + .53, 1.63, -.12);
  post.focus.copy(focusVec);
  post.o.depthWeight = cut.label === 'opening' ? .92 : .75;
  post.o.maxBlur = cut.label === 'opening' && t < 5.5 ? 46 : cut.matte ? 11 : 20;
  post.o.focusBand = lerp(cut.label === 'opening' ? .44 : cut.matte ? .56 : .49, .70, boardFraming);
  foreground.visible = cut.label === 'opening' && t < 6.4;
  if (foreground.visible) {
    foreground.position.set(-1.94 - u * 3.8, 2.94 + u * .40, 13.4 - u * 1.9);
    foreground.rotation.y = -.19;
    foreground.rotation.z = -.10 + .072 * Math.sin(t * .53);
  }
  stageActors(t, cut, voiceAt(voices, t));
  if (cut.stage === room) insideRig.updateWorldMatrix(true, true);
  showThoughts(t, camera);
  showQuestion(t, camera, dist);
  applyMatte(post);
  matteUniforms.epAperture.value = cut.matte ? smootherstep(cut.t, cut.t + .34, t) : 0;
  const arriving = previous && (previous.stage !== cut.stage || !!previous.matte !== !!cut.matte)
    ? 1 - smootherstep(cut.t, cut.t + .22, t) : 0;
  const leaving = next && (next.stage !== cut.stage || !!next.matte !== !!cut.matte)
    ? smootherstep(next.t - .22, next.t, t) : 0;
  matteUniforms.epTurn.value = .22 * Math.max(arriving, leaving);
  if (cut.label === 'iris') {
    const hug = centerVec.set(-.56, 1.95, -.46).applyMatrix4(insideRig.matrixWorld).project(camera);
    const cx = hug.x * .5 + .5, cy = hug.y * .5 + .5;
    matteUniforms.epCenter.value.set(cx, cy);
    const radius = Math.hypot(Math.max(cx, 1 - cx) * Math.max(1, frame.aspect),
      Math.max(cy, 1 - cy) * Math.max(1, 1 / frame.aspect)) + .015;
    const closed = smootherstep(finalCaption.start, Math.min(timeline.duration - .38, finalCaption.end + .30), t);
    matteUniforms.epIris.value = radius * (1 - closed);
  } else {
    matteUniforms.epIris.value = -1;
  }
});

const lastShadow = new THREE.Vector3(Infinity, 0, 0);
H.onRestart(() => {
  lastStage = null;
  lastMoodKey = '';
  currentIndex = -1;
});

const preview = [
  { name: '01_la_thu', time: 2.0 },
  { name: '02_loi_dan', time: beat(7, .54) },
  { name: '03_soi_rinh_cua', time: beat(18, .64) },
  { name: '04_chan_soi', time: beat(36, .64) },
  { name: '05_tiem_banh', time: beat(43, .93) },
  { name: '06_khe_tuong', time: beat(55, .24) },
  { name: '07_sung_de_me', time: beat(59, .52) },
  { name: '08_om_con', time: beat(71, .36) },
  { name: '08_iris_out', time: beat(75, .67), wideOnly: true },
];
window.__ep4 = { preview, duration: timeline.duration,
  shotAt: t => shots[chooseShot(t)].label,
  inspect: () => ({ shot: shots[currentIndex]?.label, thought: minds.map(m => m.root.visible),
    kidOnStool: Math.abs(inside.kid.actor.position.y - house.stool.position.y - 1.002) < .007,
    iris: matteUniforms.epIris.value, cameraAspect: H.camera.aspect, fov: H.camera.fov }),
};
H.start();
const paperClock = window.__papercraft;
let pendingFirstFrame = true;
window.__ep4Capture = {
  ...paperClock,
  restart() {
    pendingFirstFrame = true;
    paperClock.restart();
  },
  step(seconds, fps) {
    if (pendingFirstFrame && fps && seconds > 0 && seconds <= 1 / fps + 1e-9) {
      pendingFirstFrame = false;
      return paperClock.step(0, fps);
    }
    return paperClock.step(seconds, fps);
  },
};
