import * as THREE from 'three';
import { group, ink } from './paper.js';

// Rhubarb mouth shape -> normalized voice emphasis amplitude
const RHUBARB_AMP = {
  X: 0.0,
  A: 0.08,
  B: 0.48,
  G: 0.52,
  H: 0.55,
  C: 0.78,
  E: 0.82,
  D: 1.0,
  F: 0.92,
};

/**
 * Loads sonca_01.json & cacban_01.json (via voice_timeline.json) plus voice_envelope.json,
 * returning speak(t) -> { speaker, id, code, amp, env, active }.
 */
export async function dialogue(read, timeline, envelope) {
  const tracks = await Promise.all(
    timeline.voices.map(async (v) => {
      const data = await read('../../' + v.cue_file);
      return { ...v, cues: data.mouthCues || [] };
    }),
  );
  const fps = envelope?.fps || 30;
  const envFrames = envelope?.frames || [];

  return function speak(t) {
    const fi = Math.max(0, Math.min(envFrames.length - 1, Math.floor(t * fps)));
    const env = envFrames.length ? envFrames[fi] : 0;
    for (const tr of tracks) {
      if (t >= tr.start && t <= tr.end) {
        const local = t - tr.start;
        let code = 'X';
        for (const c of tr.cues) {
          if (local >= c.start && local <= c.end) {
            code = c.value;
            break;
          }
        }
        const baseAmp = RHUBARB_AMP[code] ?? 0.4;
        const amp = Math.min(1, baseAmp * 0.75 + env * 0.35);
        return { speaker: tr.speaker, id: tr.id, code, amp, env, active: true };
      }
    }
    return { speaker: null, id: null, code: 'X', amp: 0, env, active: false };
  };
}

function makeSpeechWaves(S, parent, height, color) {
  const root = group(parent, 0.88, height * 0.80, 0.09);
  const arcs = [0, 1, 2].map((i) => {
    const r = 0.14 + i * 0.12;
    const pts = [];
    for (let k = 0; k <= 10; k++) {
      const a = -0.68 + (k / 10) * 1.36;
      pts.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    for (let k = 10; k >= 0; k--) {
      const a = -0.68 + (k / 10) * 1.36;
      pts.push([Math.cos(a) * (r - 0.042), Math.sin(a) * (r - 0.042)]);
    }
    const card = S.sheet(root, pts, [0, 0, i * 0.008], ink(color), {
      thickness: 0.016,
      edgeWidth: 0.008,
      pxPerUnit: 110,
    });
    card.castShadow = false;
    return card;
  });
  root.visible = false;
  return {
    root,
    update(amp, side = 1, t = 0) {
      root.visible = amp > 0.24;
      if (!root.visible) return;
      root.position.x = side * 0.90;
      root.scale.x = side;
      arcs.forEach((arc, i) => {
        arc.visible = amp >= 0.24 + i * 0.24;
        if (arc.visible) {
          arc.scale.setScalar(0.86 + 0.22 * amp + 0.06 * Math.sin(t * 16 + i));
        }
      });
    },
  };
}

/**
 * Intact Full-Body Papercraft Puppet — grounded contact shadow, deterministic squash & stretch on pose swaps,
 * walking bounce, exercise rhythm, and Rhubarb syllable talk motion!
 */
function makeFullBodyActor(S, world, poseMap, { height = 2.0, waveColor = '#f4a698', speakerGroup = null } = {}) {
  const root = group(world);
  const body = group(root);

  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#3f5140',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(height * 0.34, 28), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.15, 0.56, 1);
  shadow.position.set(0, 0.018, 0);
  root.add(shadow);

  const cards = {};
  for (const [poseKey, cfg] of Object.entries(poseMap)) {
    const h = typeof cfg === 'number' ? cfg : cfg.h ?? height;
    const key = typeof cfg === 'string' ? cfg : cfg.art ?? poseKey;
    const card = S.print(body, key, h, [0, 0, 0], { thickness: 0.048, contact: 0.09 });
    card.visible = false;
    cards[poseKey] = card;
  }

  const waves = makeSpeechWaves(S, body, height, waveColor);
  let activePose = null;
  let switchTime = -99;

  return {
    root,
    body,
    reset() {
      root.visible = false;
      activePose = null;
      switchTime = -99;
    },
    show(t, spoken, {
      pose,
      x = 0,
      y = 0,
      z = 0,
      scale = 1,
      flip = false,
      walk = 0,
      walkPose = null,
      lean = 0,
      shake = 0,
      hop = 0,
      exercise = 0,
      waveSide = 1,
      shadowAlpha = 0.22,
      poseSince = null,
      showWaves = true,
    } = {}) {
      root.visible = true;

      let chosen = pose;
      let stepBounce = 0;
      let stepTilt = 0;
      if (walk > 0.05 && walkPose && cards[walkPose]) {
        const phase = t * 8.0;
        chosen = Math.sin(phase) >= 0 ? walkPose : pose;
        stepBounce = Math.abs(Math.sin(phase)) * 0.14 * walk;
        stepTilt = Math.cos(phase) * 0.048 * walk;
      }
      if (!cards[chosen]) throw new Error(`Unknown pose "${chosen}"`);
      for (const [k, card] of Object.entries(cards)) card.visible = k === chosen;

      let popX = 1;
      let popY = 1;
      let age = 99;
      if (poseSince !== null) age = Math.max(0, t - poseSince);
      else {
        if (chosen !== activePose) { activePose = chosen; switchTime = t; }
        age = Math.max(0, t - switchTime);
      }
      if (age < 0.22) {
        const p = Math.sin((age / 0.22) * Math.PI) * Math.exp(-age * 7.5);
        popY = 1 + 0.055 * p;
        popX = 1 - 0.042 * p;
      }

      // Exercise bounce (synchronized joyful calisthenics)
      const exPhase = t * 5.6 + x * 0.5;
      const exHop = exercise * Math.abs(Math.sin(exPhase)) * 0.22;
      const exLean = exercise * Math.cos(exPhase) * 0.06;

      // Rhubarb speech syllable sync (`lark` for Chị Sơn Ca, `friends` chorus for the 5 friends)
      const isTalking = speakerGroup && spoken.active && spoken.speaker === speakerGroup;
      const amp = isTalking ? spoken.amp : 0;
      const talkY = 1 + 0.032 * amp;
      const talkX = 1 - 0.018 * amp;
      const talkTilt = isTalking ? Math.sin(t * 14.5 + x) * 0.034 * amp : 0;
      const breathe = 1 + 0.008 * Math.sin(t * 2.4 + x);

      root.position.set(x + (shake ? Math.sin(t * 36) * 0.04 * shake : 0), 0, z);
      body.position.set(0, y + stepBounce + hop + exHop, 0);
      body.scale.set(
        scale * (flip ? -1 : 1) * popX * talkX,
        scale * popY * talkY * breathe,
        scale,
      );
      body.rotation.z = lean + stepTilt + talkTilt + exLean + (shake ? Math.sin(t * 28) * 0.035 * shake : 0);

      const lift = y + stepBounce + hop + exHop;
      const shScale = Math.max(0.62, 1 - lift * 0.22);
      shadow.scale.set(1.15 * scale * shScale, 0.56 * scale * shScale, 1);
      shadowMat.opacity = shadowAlpha * Math.max(0.42, 1 - lift * 0.35);

      waves.update(isTalking && showWaves ? amp : 0, flip ? -waveSide : waveSide, t);
    },
  };
}

export function makeCast(S, world) {
  const actors = {
    pig: makeFullBodyActor(S, world, {
      sleep: { art: 'pig_dirty_sleep', h: 1.95 },
      run: { art: 'pig_dirty_run', h: 2.38 },
      sad: { art: 'pig_dirty_sad', h: 2.18 },
      bath: { art: 'pig_bath', h: 2.12 },
      clean: { art: 'pig_clean_idle', h: 2.25 },
      exercise: { art: 'pig_exercise', h: 2.28 },
    }, { height: 2.2, waveColor: '#f5a9a2', speakerGroup: null }),

    lark: makeFullBodyActor(S, world, {
      fly: { art: 'lark_fly', h: 1.68 },
      talk: { art: 'lark_talk', h: 1.65 },
    }, { height: 1.65, waveColor: '#ffd478', speakerGroup: 'lark' }),

    bear: makeFullBodyActor(S, world, {
      play: { art: 'friend_bear_play', h: 2.15 },
      flee: { art: 'friend_bear_flee', h: 2.12 },
      cheer: { art: 'friend_bear_cheer', h: 2.18 },
    }, { height: 2.15, waveColor: '#9ed77b', speakerGroup: 'friends' }),

    rabbit: makeFullBodyActor(S, world, {
      play: { art: 'friend_rabbit_play', h: 2.22 },
      flee: { art: 'friend_rabbit_flee', h: 2.15 },
      cheer: { art: 'friend_rabbit_cheer', h: 2.25 },
    }, { height: 2.22, waveColor: '#f7a5b3', speakerGroup: 'friends' }),

    monkey: makeFullBodyActor(S, world, {
      play: { art: 'friend_monkey_play', h: 2.02 },
    }, { height: 2.02, waveColor: '#83c5ee', speakerGroup: 'friends' }),

    goat: makeFullBodyActor(S, world, {
      play: { art: 'friend_goat_play', h: 2.12 },
    }, { height: 2.12, waveColor: '#f7ba7c', speakerGroup: 'friends' }),

    puppy: makeFullBodyActor(S, world, {
      play: { art: 'friend_puppy_play', h: 1.95 },
    }, { height: 1.95, waveColor: '#f28b7d', speakerGroup: 'friends' }),
  };

  return {
    actors,
    reset() {
      Object.values(actors).forEach((a) => a.reset());
    },
    show(id, t, spoken, opts) {
      actors[id].show(t, spoken, opts);
    },
  };
}
