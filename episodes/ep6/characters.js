import * as THREE from 'three';
import { group, ink } from './paper.js';

// Rhubarb mouth shape code -> normalized speech emphasis amplitude (0 = closed/rest, 1 = wide open)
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
 * Loads all 7 Rhubarb JSON files listed in voice_timeline.json plus voice_envelope.json,
 * returning a deterministic function `speak(t)` -> { speaker, id, code, amp, env }.
 */
export async function dialogue(read, timeline, envelope) {
  const tracks = await Promise.all(
    timeline.voices.map(async (v) => {
      // cue_file is e.g. "input/ep6_voices/sonduong_01.json", relative to project root
      const data = await read('../../' + v.cue_file);
      return {
        ...v,
        cues: data.mouthCues || [],
      };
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

/**
 * Subtle die-cut paper speech-wave arcs floating beside a speaking character's head,
 * pulsing strictly in sync with Rhubarb mouth shapes (B/C/D/E/F) — zero face overlap!
 */
function makeSpeechWaves(S, parent, height, color) {
  const root = group(parent, 0.92, height * 0.80, 0.09);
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
      root.position.x = side * 0.94;
      root.scale.x = side;
      arcs.forEach((arc, i) => {
        const thresh = 0.24 + i * 0.24;
        arc.visible = amp >= thresh;
        if (arc.visible) {
          const s = 0.86 + 0.22 * amp + 0.06 * Math.sin(t * 16 + i);
          arc.scale.setScalar(s);
        }
      });
    },
  };
}

/**
 * Full-body papercraft puppet: swaps intact hand-drawn full-body cards (zero cut heads/mouths!),
 * grounded at y = 0 with soft floor contact shadow, elastic squash & stretch on pose swaps,
 * rhythmic hop-walk cycle, and Rhubarb syllable talk bounce.
 */
function makeFullBodyActor(S, world, poseMap, { height = 2.25, waveColor = '#f4a698' } = {}) {
  const root = group(world);
  const body = group(root);

  // Soft paper contact shadow anchored strictly to floor (y = 0.018)
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#4e5d6b',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(height * 0.34, 28), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(1.15, 0.56, 1);
  shadow.position.set(0, 0.018, 0);
  root.add(shadow);

  // Load every full-body pose card intact (back: 'mirror' allows clean horizontal flip without paper edge loss)
  const cards = {};
  for (const [poseKey, cfg] of Object.entries(poseMap)) {
    const h = typeof cfg === 'number' ? cfg : cfg.h ?? height;
    const key = typeof cfg === 'string' ? cfg : cfg.art ?? poseKey;
    const card = S.print(body, key, h, [0, 0, 0], {
      thickness: 0.048,
      contact: 0.09,
    });
    card.visible = false;
    cards[poseKey] = card;
  }

  const waves = makeSpeechWaves(S, body, height, waveColor);

  // Track last pose switch time for smooth 0.16s paper pop squash-&-stretch (deterministic on timeline!)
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
      speakerId = null,
      waveSide = 1,
      shadowAlpha = 0.22,
      poseSince = null,
    } = {}) {
      root.visible = true;

      // Alternate idle <-> walk pose smoothly when walking!
      let chosen = pose;
      let stepBounce = 0;
      let stepTilt = 0;
      if (walk > 0.05 && walkPose && cards[walkPose]) {
        const phase = t * 7.8;
        chosen = Math.sin(phase) >= 0 ? walkPose : pose;
        stepBounce = Math.abs(Math.sin(phase)) * 0.14 * walk;
        stepTilt = Math.cos(phase) * 0.048 * walk;
      }

      if (!cards[chosen]) {
        throw new Error(`Unknown pose "${chosen}" for actor`);
      }
      for (const [k, card] of Object.entries(cards)) {
        card.visible = k === chosen;
      }

      // Deterministic squash & stretch impulse on pose swap
      let popX = 1;
      let popY = 1;
      let age = 99;
      if (poseSince !== null) {
        age = Math.max(0, t - poseSince);
      } else {
        if (chosen !== activePose) {
          activePose = chosen;
          switchTime = t;
        }
        age = Math.max(0, t - switchTime);
      }
      if (age < 0.22) {
        const p = Math.sin((age / 0.22) * Math.PI) * Math.exp(-age * 7.5);
        popY = 1 + 0.055 * p;
        popX = 1 - 0.042 * p;
      }

      // Rhubarb syllable talk bounce & subtle nod around feet pivot (y = 0)
      const isTalking = speakerId && spoken.active && spoken.speaker === speakerId;
      const amp = isTalking ? spoken.amp : 0;
      const talkY = 1 + 0.032 * amp;
      const talkX = 1 - 0.018 * amp;
      const talkTilt = isTalking ? Math.sin(t * 14.5) * 0.032 * amp : 0;
      const breathe = 1 + 0.008 * Math.sin(t * 2.4 + x);

      root.position.set(x + (shake ? Math.sin(t * 36) * 0.045 * shake : 0), 0, z);
      body.position.set(0, y + stepBounce + hop, 0);
      body.scale.set(
        scale * (flip ? -1 : 1) * popX * talkX,
        scale * popY * talkY * breathe,
        scale,
      );
      body.rotation.z = lean + stepTilt + talkTilt + (shake ? Math.sin(t * 28) * 0.04 * shake : 0);

      // Keep floor shadow grounded and shrink slightly during jumps/hops
      const lift = y + stepBounce + hop;
      shadow.scale.set(1.15 * scale * Math.max(0.65, 1 - lift * 0.22), 0.56 * scale * Math.max(0.65, 1 - lift * 0.22), 1);
      shadowMat.opacity = shadowAlpha * Math.max(0.45, 1 - lift * 0.35);

      waves.update(isTalking ? amp : 0, flip ? -waveSide : waveSide, t);
    },
  };
}

export function makeCast(S, world) {
  const actors = {
    bear: makeFullBodyActor(S, world, {
      idle: { art: 'bear_idle', h: 2.15 },
      eat: { art: 'bear_eat_sweets', h: 2.15 },
      cry: { art: 'bear_toothache_cry', h: 2.15 },
      surprised: { art: 'bear_surprised', h: 2.15 },
      shy: { art: 'bear_shy_sorry', h: 2.12 },
      brush: { art: 'bear_brush_teeth', h: 2.15 },
      bed: { art: 'bear_bed_candy', h: 2.85 },
      walk: { art: 'bear_walk_skip', h: 2.15 },
      pout: { art: 'bear_pout_refuse', h: 2.15 },
      jump: { art: 'bear_jump_joy', h: 2.22 },
    }, { height: 2.15, waveColor: '#f7b279' }),

    teacher: makeFullBodyActor(S, world, {
      point: { art: 'teacher_point', h: 2.95 },
      smile: { art: 'teacher_smile', h: 2.95 },
      demo: { art: 'teacher_demo_brush', h: 2.98 },
      wave: { art: 'teacher_wave_encourage', h: 2.95 },
    }, { height: 2.95, waveColor: '#7bc7b5' }),

    doctor: makeFullBodyActor(S, world, {
      examine: { art: 'doctor_examine', h: 2.95 },
      explain: { art: 'doctor_explain', h: 2.95 },
      advise: { art: 'doctor_advise', h: 2.95 },
      treat: { art: 'doctor_treat_lean', h: 2.90 },
      laugh: { art: 'doctor_laugh_step', h: 2.98 },
      goodbye: { art: 'doctor_wave_goodbye', h: 2.95 },
    }, { height: 2.95, waveColor: '#f4a698' }),

    mama: makeFullBodyActor(S, world, {
      worry: { art: 'mama_worry_lead', h: 2.88 },
      smile: { art: 'mama_smile_warm', h: 2.90 },
      walk: { art: 'mama_walk_lead', h: 2.88 },
      kneel: { art: 'mama_kneel_hug', h: 2.52 },
    }, { height: 2.88, waveColor: '#f5b5aa' }),
  };

  return {
    actors,
    reset() {
      Object.values(actors).forEach((a) => a.reset());
    },
    show(id, t, spoken, opts) {
      actors[id].show(t, spoken, { speakerId: id, ...opts });
    },
  };
}
