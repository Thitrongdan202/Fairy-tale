// episodes/ep8/theme.js
// Editorial 2.5D Motion Graphics palette, easing, 2D gradient noise, ground solver,
// film/paper grain generator, and Hard Motion & Direction Constraints (Anti-Moonwalk, Eye-Line, Ground Lock).

export const PALETTE = {
  deepOcean: '#0E2439',
  nightTeal: '#1D4E68',
  midnightInk: '#081626',
  duskViolet: '#31335E',
  duskCoral: '#D67B68',
  duskGold: '#F4BC7A',
  ivory: '#F6F1E7',
  ivoryShade: '#DDD4C3',
  coralRed: '#D9534F',
  coralDark: '#A83835',
  honeyGold: '#FFD166',
  warmAmber: '#F4A236',
  fireflyCyan: '#7CE8FF',
  fireflyCore: '#E8FCFF',
  otterFur: '#8E5A3C',
  otterDark: '#633B25',
  otterBelly: '#EAD5BC',
  mustardScarf: '#E7A928',
  mustardDark: '#B87C14',
  gullWhite: '#F7F4EC',
  gullShadow: '#CED7E2',
  gullSlate: '#4C647B',
  gullBeak: '#ECA03B',
  navyRibbon: '#183454',
  whaleLight: '#6EB8DB',
  whaleMid: '#468BB5',
  whaleMom: '#2E6288',
  whaleMomDeep: '#1E4361',
  whaleBelly: '#D8EEF9',
  bronzeLight: '#F0C87B',
  bronzeMid: '#C5893D',
  bronzeDark: '#7C4F1E',
  woodWarm: '#6D4832',
  woodDark: '#472D1F',
  fogTint: '#B9D6E4',
};

// ---- 12 Principles of Animation Easing Curves (No linear character motion) ----
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));

export const easeInOutCubic = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
};

export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const easeInCubic = (t) => Math.pow(clamp(t), 3);

export const easeOutBack = (t, s = 1.70158) => {
  const u = clamp(t) - 1;
  return 1 + (s + 1) * u * u * u + s * u * u;
};

export const easeInOutQuart = (t) => {
  const u = clamp(t);
  return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2;
};

export const easeOutExpo = (t) => {
  const u = clamp(t);
  return u >= 1 ? 1 : 1 - Math.pow(2, -10 * u);
};

// Damped harmonic spring response (0 -> 1 with natural overshoot & settle)
export function dampedSpring(t, omega = 11.5, zeta = 0.58) {
  if (t <= 0) return 0;
  if (t >= 3.5) return 1;
  const wd = omega * Math.sqrt(Math.max(0.01, 1 - zeta * zeta));
  const env = Math.exp(-zeta * omega * t);
  return 1 - env * (Math.cos(wd * t) + (zeta * omega / wd) * Math.sin(wd * t));
}

// Anticipation dip before moving (returns negative dip in [0..0.18], then eases smoothly to 1)
export function anticipationEase(t, dip = 0.14) {
  const u = clamp(t);
  if (u < 0.18) {
    const p = u / 0.18;
    return -dip * Math.sin(p * Math.PI);
  }
  const q = (u - 0.18) / 0.82;
  return easeOutBack(q, 1.15);
}

// ---- Deterministic Smooth 2D Value/Gradient Noise (Perlin-style for fireflies, fog, drift) ----
function hash2(ix, iy) {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function noise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}

export function fbm2D(x, y) {
  return 0.65 * noise2D(x, y) + 0.35 * noise2D(x * 2.03 + 7.1, y * 2.07 - 3.4);
}

// ---- Asymmetric Natural Blinking (never robotic constant interval) ----
export function blinkAmount(time, seed = 1.0) {
  // Pseudo-random irregular periods between 2.6s and 4.4s
  const slot = Math.floor((time + seed * 3.17) / 3.4);
  const jitter = (hash2(slot, seed * 19.3) - 0.5) * 1.3;
  const center = slot * 3.4 + 1.7 + jitter - seed * 3.17;
  const d = Math.abs(time - center);
  const blinkHalf = 0.085;
  if (d < blinkHalf) return Math.cos((d / blinkHalf) * (Math.PI / 2));
  // Occasional cute double-blink
  if (hash2(slot + 7, seed * 5.7) > 0.78) {
    const d2 = Math.abs(time - (center + 0.22));
    if (d2 < 0.075) return Math.cos((d2 / 0.075) * (Math.PI / 2));
  }
  return 0;
}

// ---- Color Interpolation (supports both #rrggbb and rgb(r,g,b)) ----
function parseHex(col) {
  const s = String(col).trim();
  if (s.startsWith('rgb')) {
    const m = s.match(/\d+/g);
    if (m && m.length >= 3) return [Number(m[0]), Number(m[1]), Number(m[2])];
  }
  const h = s.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16) || 0,
    parseInt(h.slice(2, 4), 16) || 0,
    parseInt(h.slice(4, 6), 16) || 0,
  ];
}

export function mixHex(c1, c2, t) {
  const [r1, g1, b1] = parseHex(c1);
  const [r2, g2, b2] = parseHex(c2);
  const u = clamp(t);
  const r = clamp(Math.round(lerp(r1, r2, u)), 0, 255);
  const g = clamp(Math.round(lerp(g1, g2, u)), 0, 255);
  const b = clamp(Math.round(lerp(b1, b2, u)), 0, 255);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function hexRgba(hex, alpha) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r},${g},${b},${clamp(alpha, 0, 1).toFixed(3)})`;
}

// ---- Procedural Tileable Paper & Film Grain Overlay ----
export function createGrainPattern(ctx, size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const d = img.data;
  let s = 133791;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = 0; i < d.length; i += 4) {
    const n = rnd();
    // Warm subtle editorial paper speckling
    const v = Math.floor(110 + (n - 0.5) * 90);
    d[i] = Math.min(255, v + 6);
    d[i + 1] = v;
    d[i + 2] = Math.max(0, v - 8);
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  // Subtle fiber strokes
  g.strokeStyle = 'rgba(255,248,234,0.12)';
  g.lineWidth = 0.7;
  for (let k = 0; k < 48; k++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const len = 4 + rnd() * 12;
    const ang = rnd() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  return ctx.createPattern(c, 'repeat');
}

// ---- Unified Deterministic Ground Height Function (Step 4 — Ground Lock) ----
// Coordinates are in world design space (1920x1080 virtual stage, origin top-left)
export function getGroundY(x, surface = 'balcony', time = 0) {
  switch (surface) {
    case 'balcony':
      return 506; // Lighthouse upper balcony wooden deck
    case 'balcony_rail':
      return 456; // Top of wooden/iron balcony railing (where Bác Hải Âu perches)
    case 'cliff': {
      // Gentle coastal rocky knoll around lighthouse base (x ~ 520)
      const dx = (x - 520) / 380;
      return 748 + dx * dx * 32 + Math.sin(x * 0.012) * 5;
    }
    case 'spiral_stairs': {
      // Ascending helical staircase deck in Shot 6 (rising right-to-left or left-to-right smoothly)
      // Stair runs continuously from (x=660, y=820) up to (x=1260, y=380)
      const u = clamp((x - 620) / 680, 0, 1);
      return lerp(825, 390, u);
    }
    case 'lantern_room':
      return 760; // Interior floor of the upper lantern glass dome
    case 'hammock_room':
      return 845; // Cozy cottage room floor beneath hammock
    case 'ocean_surface':
      return 720 + Math.sin(x * 0.0085 - time * 1.45) * 14 + Math.cos(x * 0.018 + time * 0.85) * 6;
    default:
      return 760;
  }
}

// ---- Hard Motion & Direction Constraint Guard (Step 4) ----
// Guarantees:
// 1. Anti-Moonwalk Lock: |vx| > 2 px/s => facing === (vx > 0 ? 'right' : 'left') unless allowBackstep === true
// 2. Eye-Line Match: dialogue partners strictly face each other (left -> right, right -> left)
// 3. Ground Lock: grounded characters sit strictly at getGroundY(x, surface) within <= 1px
export function resolveActorMotion({
  id,
  x,
  prevX,
  dt,
  surface,
  jumpHeight = 0,
  desiredFacing = 'right',
  allowBackstep = false,
  eyePartnerX = null,
  grounded = true,
  time = 0,
}) {
  const vx = dt > 1e-5 ? (x - prevX) / dt : 0;
  let facing = desiredFacing;

  // Rule 1: Anti-Moonwalk Lock
  if (Math.abs(vx) > 2.0 && !allowBackstep) {
    facing = vx > 0 ? 'right' : 'left';
  }

  // Rule 2: Eye-Line Match (only when stationary/conversing, overrides idle default)
  if (eyePartnerX !== null && Math.abs(vx) <= 2.0) {
    facing = eyePartnerX >= x ? 'right' : 'left';
  }

  // Rule 3: Ground Lock
  const groundY = getGroundY(x, surface, time);
  const y = grounded ? groundY - Math.max(0, jumpHeight) : groundY - jumpHeight;

  return {
    id,
    x,
    y,
    groundY,
    vx,
    facing,
    allowBackstep,
    eyePartnerX,
    grounded,
    jumpHeight: Math.max(0, jumpHeight),
    footGapPx: grounded && jumpHeight <= 0.01 ? Math.abs(y - groundY) : 0,
  };
}
