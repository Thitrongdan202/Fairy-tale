import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { Spring, smootherstep } from 'papercraft/lib/paper-motion.js';

const cutouts = '../../assets_library/cutouts/ep4_de_con/';

const WOLF_ART = ['wolf_low', 'wolf_rising'];
const LIP_POSES = ['closed', 'mid', 'wide', 'round'];
const SPEAKING_ART = ['mother_standing', 'mother_extras', 'kid_full', 'wolf_low', 'wolf_rising'];
const KID_POSES = ['worried', 'happy', 'look_up', 'look_down'].map(pose => 'kid_full_pose_' + pose);
const lipAssets = name => LIP_POSES.map(pose => name + '_lip_' + pose);

const MOODS = {
  A: 0, X: 0, B: 1, C: 1, D: 2, E: 3, F: 3, G: 1, H: 1,
};

export async function loadArt() {
  const res = await fetch(cutouts + 'manifest.json');
  if (!res.ok) throw new Error('Run extract_cutouts.py before opening the episode.');
  const manifest = await res.json();
  const flour = WOLF_ART.map(name => name + '_floured');
  const keys = [...Object.keys(manifest), ...KID_POSES, ...SPEAKING_ART.flatMap(lipAssets),
    'mother_hug_sleeve', ...flour, ...flour.flatMap(lipAssets)];
  const pairs = await Promise.all(keys.map(async key => {
    const art = new Image();
    art.src = cutouts + key + '.png';
    await art.decode();
    return [key, art];
  }));
  return Object.fromEntries(pairs);
}

function findCue(cues, time) {
  let lo = 0, hi = cues.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (cues[mid].end <= time) lo = mid + 1;
    else hi = mid;
  }
  return cues[lo]?.start <= time ? (MOODS[cues[lo].value] ?? 0) : 0;
}

export function voiceAt(windows, time) {
  const window = windows.find(({ start, end }) => time >= start && time < end);
  return window ? { speaker: window.speaker, mouth: findCue(window.cues, time - window.start) } : null;
}

// Every print in one rig has the same full-size canvas and pitch. Swap the
// whole paper face so a viseme never covers the eyes or doubles the old jaw.
function registeredCard(S, parent, name, height, position, options) {
  const prints = [name, ...lipAssets(name)].map(key => S.prop(parent, key, height, position, options));
  show(prints, 0);
  return mouth => show(prints, mouth + 1);
}

function show(mouths, index) {
  mouths.forEach((m, i) => { m.visible = i === index; });
}

export function makeMother(S, root, height = 3.62, alternate = false) {
  const actor = S.group(root), pose = S.group(actor);
  const art = alternate ? 'mother_standing' : 'mother_extras';
  const mouth = registeredCard(S, pose, art, height, [0, 0, 0]);
  const arm = alternate ? null : S.group(pose, [-.29, 2.37, .23]);
  if (arm) {
    S.prop(arm, 'mother_hug_sleeve', height, [.29, -2.37, 0],
      { thickness: .022, alphaTest: .38, contact: 0, rim: 0 });
    arm.visible = false;
  }
  return { actor, pose, arm, height, mouth };
}

export function makeKid(S, root, height = 2.53) {
  const actor = S.group(root), pose = S.group(actor);
  const home = [0, 0, 0];
  const neutral = S.group(pose);
  const poses = [neutral, ...KID_POSES.map(key => S.prop(pose, key, height, home))];
  const mouth = registeredCard(S, neutral, 'kid_full', height, home);
  show(poses, 0);
  return {
    actor, pose, height,
    face(expression, spoken) {
      show(poses, expression);
      mouth(spoken);
    },
  };
}

export function makeWolf(S, root, height = 3.73) {
  const actor = S.group(root), pose = S.group(actor);
  const forms = WOLF_ART.map(() => S.group(pose));
  const cards = WOLF_ART.map((name, i) => {
    const dry = S.group(forms[i]), dusted = S.group(forms[i]);
    return { dry, dusted,
      normal: registeredCard(S, dry, name, height, [0, 0, 0]),
      flour: registeredCard(S, dusted, name + '_floured', height, [0, 0, 0]) };
  });
  return {
    actor, pose, height,
    face(stance, spoken, floured = false) {
      show(forms, stance);
      const card = cards[stance];
      card.dry.visible = !floured;
      card.dusted.visible = floured;
      (floured ? card.flour : card.normal)(spoken);
    },
  };
}

export function makeThoughts(S, world) {
  const designs = [
    ['milk_bottle', .99, '#e8ba82'],
    ['goat_legs_white', .90, '#e4be8f'],
    ['flour_sack', .93, '#b69972'],
    ['mother_horns', .67, '#e1a57b'],
  ];
  return designs.map(([name, h, edge], i) => {
    const root = S.group(world);
    const cloud = P.shape.radial(P.rng(5701 + i), {
      rx: 1.26, ry: .79, lobes: 9, depth: .16, wobble: .016, n: 94,
    });
    S.paper(root, cloud, [.036, -.046, -.038], S.plain(edge), { thickness: .085, edgeWidth: .028 });
    S.paper(root, cloud, [0, 0, .019], A => {
      A.gradient('#fff7de', '#e7c68f', .16);
      A.marks('speckle', { color: '#a77954', alpha: .31, size: .040 });
      A.innerShade('#976f52', { alpha: .14, blurPx: 5 });
      A.draw(g => {
        g.strokeStyle = P.rgba('#795759', .19); g.lineWidth = .025; g.setLineDash([.041, .034]);
        g.beginPath(); g.ellipse(0, .005, 1.044, .599, 0, 0, 7); g.stroke(); g.setLineDash([]);
      });
    }, { thickness: .056, edgeWidth: .035 });
    const art = S.prop(root, name, h, [0, -h * .49, .129], { thickness: .027, contact: 0 });
    for (let j = 0; j < 3; j++) {
      const radius = .139 - j * .027;
      S.oval(root, radius, radius * .82, [-.45 - j * .164, -.74 - j * .153, .043],
        S.plain(j % 2 ? '#ebcf9c' : '#fff0cc'), { thickness: .036, pxPerUnit: 42 });
    }
    root.visible = false;
    return { root, art, height: h };
  });
}

// Evaluate the shared spring from rest so scrubbing and parallel capture agree.
export function paperRise(hz, zeta) {
  const spring = new Spring({ hz, zeta });
  return elapsed => {
    if (elapsed <= 0) return 0;
    if (elapsed >= 1.25) return 1;
    spring.reset();
    spring.set(1);
    return spring.step(elapsed);
  };
}

const thoughtRise = paperRise(2.3, .57);

export function animateThought(thought, position, camera, elapsed, remaining) {
  thought.root.visible = elapsed >= 0 && remaining > 0;
  if (!thought.root.visible) return;
  const open = thoughtRise(elapsed);
  const release = smootherstep(0, .25, remaining);
  thought.root.position.copy(position);
  thought.root.position.y -= (1 - Math.min(1, open)) * .35 + (1 - release) * .17;
  thought.root.lookAt(camera.position);
  thought.root.scale.setScalar(Math.max(.001, open * release));
  thought.root.rotateX(-.26 * (1 - open * release));
  thought.root.rotateZ(Math.sin(elapsed * 2.3) * .026);
  thought.art.rotation.z = Math.sin(elapsed * 3.0) * .12;
  thought.art.position.y = -thought.height * .49 + Math.sin(elapsed * 2.3) * .051;
}

export function lean(actor, t, lift = 0, gait = 0, weight = 1) {
  const stride = Math.sin(t * 8.4);
  actor.pose.position.y = lift + weight * gait * .073 * stride * stride;
  actor.pose.rotation.z = weight * (Math.sin(t * 1.25) * .013 + gait * stride * .042);
  actor.pose.rotation.y = weight * Math.sin(t * 1.04) * .038;
}
