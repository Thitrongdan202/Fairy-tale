import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { makeCard, crossCard, imageCard } from 'papercraft/lib/paperkit-3d.js';

export const color = {
  peach: '#FBE8D3', sage: '#7FA67E', pine: '#2D4739', smoke: '#4A4E69',
  honey: '#D9A066', brick: '#C86D51', lime: '#F2DFB6', sunset: '#F4A261',
  violet: '#3D405B', bark: '#724C36', ink: '#442D2C',
  brass: '#D1A057', butter: '#FFDA90', cream: '#FFF3D7',
};

export const light = {
  key: color.peach, keyIntensity: 2.45, keyDir: [-.66, .82, .63],
  fill: '#f1dfd2', fillIntensity: .94, sky: '#fff1db', ground: '#9d8859',
  skyIntensity: .72, leak: '#775641', mapSize: 2048, shadowExtent: 23,
  softness: .45, maxPenumbra: 1.61, distance: 64,
};

export const lens = {
  focusBand: .40, ramp: .26, maxBlur: 20, nearGain: 1.85, farGain: .68,
  depthWeight: .77, taps: 24, falloff: .09, falloffTint: .03, edgeLine: .10,
  exposure: .91, contrast: 1.06, saturation: 1.03, greenDesat: .04,
  shadowTint: '#68494a', shadowLift: .05, aoRadius: 1.0, ao: .76, aoTint: '#644738',
  haze: '#e5d2a6', hazeStart: 14, hazeEnd: 50, hazeAmount: .31,
  vignette: .04, vignetteColor: '#513a36', grain: .007, sharpen: .18,
};

export const moods = {
  shadow: {
    key: '#c0bdd7', ki: 1.52, dir: [-.52, .74, .63], fill: '#a5baa7', fi: .77,
    sky: '#abb5ca', skyG: color.pine, si: .84, leak: '#395445',
    post: { exposure: .77, shadowTint: '#47506e', aoTint: '#35463d',
      haze: color.smoke, hazeAmount: .40, vignette: .09, vignetteColor: '#242735' },
  },
  lamplight: {
    key: '#ffe1b2', ki: 1.86, dir: [-.78, .64, .72], fill: '#e4cfbf', fi: .84,
    sky: '#d2bcc8', skyG: '#9f674c', si: .69, leak: '#84503c', lamp: 6.3, glow: 1.12,
    post: { exposure: .85, aoTint: '#71432d', hazeAmount: .12, vignette: .055 },
  },
  bakery: {
    key: '#ffdfac', ki: 2.2, dir: [-.63, .85, .66], fill: '#bfc4d1', fi: .84,
    sky: '#f5d9b9', skyG: '#9f7f69', si: .83, leak: '#75543f', lamp: 1.15, glow: .57,
    post: { exposure: .88, haze: '#bfa08c', hazeAmount: .15 },
  },
  sunset: {
    key: color.sunset, ki: 2.75, dir: [-.87, .36, .64], fill: '#e3b9c6', fi: .88,
    sky: '#c5a7bd', skyG: '#89707d', si: .85, leak: '#846064', glow: 1.22, lamp: 7,
    post: { exposure: .91, haze: '#daa8b7', hazeAmount: .29, shadowTint: color.violet },
  },
  bedtime: {
    key: '#edb284', ki: 1.49, dir: [-.87, .36, .72], fill: '#a9a0cf', fi: .88,
    sky: '#9a88a8', skyG: color.violet, si: .80, leak: '#715468', glow: 1.36, lamp: 8.3,
    post: { exposure: .76, haze: color.violet, hazeAmount: .30, shadowTint: color.violet,
      vignette: .10, vignetteColor: '#30243c' },
  },
};

export function makeWorkshop(H, art) {
  let seed = 4021;
  const geo = new Map();
  const paper = (parent, points, xyz, paint, opts = {}) => {
    const mesh = makeCard(points, { paper: H.paper, paint, pxPerUnit: 40,
      thickness: .078, edgeWidth: .044, contact: { amount: .15, height: .36 },
      seed: seed++, back: 'mirror', folds: [], ...opts });
    mesh.position.set(...xyz);
    for (const surface of mesh.material) surface.normalScale?.multiplyScalar(.73);
    parent.add(mesh);
    return mesh;
  };
  const plain = (c, lower = P.shade(c, -.13)) => A => {
    A.gradient(c, lower, .12);
    A.marks('speckle', { color: P.shade(c, -.27), alpha: .10, size: .045 });
  };
  const rect = (parent, w, h, xyz, paint, opts) =>
    paper(parent, P.shape.rect(w, h), xyz, paint, opts);
  const round = (parent, w, h, r, xyz, paint, opts) =>
    paper(parent, P.shape.roundedRect(w, h, r), xyz, paint, opts);
  const slice = (parent, w, d, xyz, paint, opts) => {
    const mesh = rect(parent, w, d, xyz, paint, opts);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  const group = (parent, xyz = [0, 0, 0]) => {
    const node = new THREE.Group();
    node.position.set(...xyz);
    parent.add(node);
    return node;
  };
  const prop = (parent, name, h, xyz, opts = {}) => {
    const key = [name, h, JSON.stringify(opts)].join('/');
    if (!geo.has(key)) {
      geo.set(key, imageCard(art[name], { height: h, paper: H.paper, back: 'mirror',
        tooth: .31, thickness: .058, rim: .016, contact: .14, alphaTest: .35, ...opts }));
    }
    const node = geo.get(key).clone();
    node.position.set(...xyz);
    parent.add(node);
    return node;
  };
  const oval = (parent, rx, ry, xyz, paint, opts) => paper(parent,
    P.shape.radial(P.rng(seed), { rx, ry, lobes: 5, depth: .016, wobble: .018, n: 48 }),
    xyz, paint, opts);
  return { paper, rect, round, slice, group, prop, plain, oval };
}

function wood(c, pitch = .49, vertical = false, nails = false) {
  return A => {
    const { box, g, r: rnd } = A;
    A.gradient(P.shade(c, .15), P.shade(c, -.28), .09);
    A.draw(() => {
      if (vertical) g.transform(0, 1, 1, 0, 0, 0);
      const [x0, x1, y0, y1] = vertical
        ? [box.y0, box.y1, box.x0, box.x1] : [box.x0, box.x1, box.y0, box.y1];
      for (let y = y0; y < y1; y += pitch) {
        g.fillStyle = P.rgba(P.shade(c, (rnd() - .5) * .6), .67);
        g.fillRect(x0, y, x1 - x0, pitch);
        g.fillStyle = P.rgba(color.ink, .53);
        g.fillRect(x0, y, x1 - x0, .027);
        g.fillStyle = P.rgba(color.cream, .26);
        g.fillRect(x0, y + .029, x1 - x0, .023);
        for (let i = 0; i < Math.max(11, (x1 - x0) * 3); i++) {
          const x = x0 + rnd() * (x1 - x0);
          const yy = y + .082 + rnd() * (pitch - .092);
          const len = .08 + rnd() * 1.22;
          const s = (rnd() - .5) * .048;
          g.strokeStyle = P.rgba(i % 3 === 0 ? color.cream : color.ink, .07 + rnd() * .16);
          g.lineWidth = .007 + rnd() * .016;
          g.beginPath(); g.moveTo(x, yy);
          g.bezierCurveTo(x + len * .43, yy + s, x + len * .66, yy - s, x + len, yy + s * .3);
          g.stroke();
        }
        const kx = x0 + .3 + rnd() * Math.max(.1, x1 - x0 - .6);
        for (let j = 1; j <= 3; j++) {
          g.strokeStyle = P.rgba(color.ink, .09 + j * .025);
          g.lineWidth = .014;
          g.beginPath(); g.ellipse(kx, y + pitch * .54, j * .067, j * .018, .018, 0, Math.PI * 2); g.stroke();
        }
        if (nails) for (const nx of [x0 + .13, x1 - .13]) {
          g.fillStyle = P.rgba(color.ink, .53);
          g.beginPath(); g.arc(nx, y + pitch * .52, .024, 0, 7); g.fill();
        }
      }
      if (vertical) g.transform(0, 1, 1, 0, 0, 0);
    });
    A.innerShade('#5d3931', { alpha: .19, blurPx: 6 });
  };
}

function tile(c) {
  return A => {
    A.gradient(P.shade(c, .17), P.shade(c, -.27), .16);
    P.scallopTiles(A, A.box, { color: c, rows: Math.max(3, Math.round(A.box.h / .46)) });
    A.marks('speckle', { color: '#622e2e', size: .045, alpha: .15 });
    A.innerShade(color.ink, { alpha: .21, blurPx: 6 });
  };
}

export function paintGround(H) {
  H.printGround(({ washes, torn, bandOf, drifts, rnd, g }) => {
    washes(['#7fa67e', '#658e72', '#dbbd86', '#b3b583', '#907654']);
    const path = P.pathLine([[-1.6, -3.4], [.65, -.3], [.3, 2.5], [-2, 6], [-.25, 12]]).pts;
    torn(bandOf(path, 1.56), '#a28362', '#d7b788');
    torn(bandOf(path, 1.44), '#bd9c75', '#d8b992');
    drifts((x, y) => {
      const r = 1 + rnd() * 4;
      g.fillStyle = ['#775c42', '#e2bd7e', '#989965', '#c18b58'][Math.floor(rnd() * 4)];
      g.globalAlpha = .28 + .37 * rnd();
      g.beginPath(); g.ellipse(x, y, r * 1.6, r * .55, rnd() * Math.PI, 0, 7); g.fill();
      g.globalAlpha = 1;
    }, { n: 6600 });
  }, { ppu: 24, seed: 427 });
}

const segment = (w, h, x = 0, y = 0, r = .05) =>
  P.shape.roundedRect(w, h, r).map(([a, b]) => [a + x, b + y]);

function windowKit(S, H, parent, x, y, z, { size = 1, gingham = false, dusk = false } = {}) {
  const node = S.group(parent, [x, y, z]);
  node.scale.setScalar(size);
  const arch = P.shape.roundedRect(1.9, 2.02, .24);
  S.paper(node, arch, [0, 0, 0], wood('#8b5136', .36, true));
  const glow = S.round(node, 1.55, 1.68, .17, [0, .18, .06], A => {
    const { box, g } = A;
    A.gradient(dusk ? '#7b777f' : '#f7d38f', dusk ? '#e6a76a' : '#b5b885', .15);
    A.draw(() => {
      g.fillStyle = dusk ? '#777178' : '#b5aa70';
      g.beginPath(); g.moveTo(box.x0, .35); g.quadraticCurveTo(-.35, 1.04, .12, .57);
      g.quadraticCurveTo(.55, .39, box.x1, .81); g.lineTo(box.x1, 0); g.lineTo(box.x0, 0); g.fill();
      for (let i = 0; i < 8; i++) {
        const x0 = -.76 + i * .225;
        const top = .59 + .30 * Math.sin(i * 1.74);
        g.fillStyle = i % 2 ? '#8d8961' : '#9e986a';
        P.draw2.poly(g, [[x0 - .11, .12], [x0 + .11, .12], [x0, top]]);
      }
    });
    A.glow(g => { g.roundRect(-.775, 0, 1.55, 1.68, .17); g.fill(); });
  }, { glow: .45, glowColor: dusk ? '#ffba8d' : '#ffe3bb' });
  glow.userData.setGlow(.12);
  if (!dusk) H.glowing(glow);
  S.rect(node, .10, 1.70, [0, .17, .115], S.plain('#bd8054'));
  S.rect(node, 1.59, .10, [0, .99, .115], S.plain('#bd8054'));
  S.round(node, 2.07, .15, .055, [0, -.015, .14], wood('#a16440', .13));
  if (gingham) {
    for (const side of [-1, 1]) {
      const pts = [[side * .2, 1.9], [side * .95, 1.9], [side * .95, .14],
        [side * .58, .15], [side * .63, .78], [side * .48, 1.12]];
      S.paper(node, pts, [0, 0, .21], A => {
        const { box, g } = A;
        A.gradient('#e3b28e', '#b75c4c', .14);
        A.draw(() => {
          g.fillStyle = 'rgba(153,62,52,.54)';
          for (let v = box.y0; v < box.y1; v += .24) g.fillRect(box.x0, v, box.w, .114);
          for (let u = box.x0; u < box.x1; u += .24) g.fillRect(u, box.y0, .114, box.h);
          g.fillStyle = '#edc48b'; g.fillRect(box.x0, .72, box.w, .065);
        });
        A.innerShade('#863e3a', { alpha: .25, blurPx: 4 });
      });
    }
    S.round(node, 2.2, .075, .03, [0, 1.92, .23], S.plain('#845238'));
  }
  return node;
}

function roof(S, parent, width, base, front, depth, height, roofColor) {
  const run = depth / 2 + .43;
  const span = Math.hypot(run, height);
  const z = front + .43;
  const slope = S.rect(parent, width + .86, span, [0, base, z], tile(roofColor), { thickness: .10, pxPerUnit: 48 });
  slope.rotation.x = -Math.atan2(run, height);
  const far = S.rect(parent, width + .86, span, [0, base, z - 2 * run], tile(P.shade(roofColor, -.13)), { thickness: .09 });
  far.rotation.x = Math.atan2(run, height);
  S.round(parent, width + .94, .18, .07, [0, base - .15, z + .03], S.plain('#795746'));
  S.round(parent, width + .92, .20, .071, [0, base + height - .06, z - run], tile(P.shade(roofColor, .09)));
}

function arch(w, h, x, y, rise) {
  const pts = [[x - w / 2, y], [x + w / 2, y]];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24 * Math.PI;
    pts.push([x + Math.cos(t) * w / 2, y + h - rise + Math.sin(t) * rise]);
  }
  return pts;
}

function doorKit(S, parent, x, z, { h = 3.52, reverse = false, bottom = .22 } = {}) {
  const w = h * .655;
  const lintel = arch(w + .34, h + .27, 0, 0, .99);
  const opening = arch(w - .11, h - .15, 0, .105, .81);
  S.paper(parent, lintel, [x, .055, z - .02], wood('#945631', .34, true), { holes: [opening] });
  S.paper(parent, arch(w + .11, h + .18, 0, 0, .9), [x, .055, z + .011],
    S.plain('#5f3c2e', '#49302c'), { holes: [opening], thickness: .053 });
  const hinge = S.group(parent, [x - w * .47, bottom, z + .12]);
  S.prop(hinge, 'latched_door', h, [w * .47, -.026, 0], { flipX: reverse, thickness: .10 });
  S.round(parent, w + .64, .19, .045, [x, .015, z + .045], S.plain('#9d8265'));
  return hinge;
}

function pine(S, H, parent, x, z, size, hue, seed) {
  const r = P.rng(seed);
  const outline = [[-.13, 0], [.16, 0], [.18, .91], [1.28, .83], [.72, 1.74],
    [1.04, 1.54], [.48, 2.58], [.76, 2.49], [0, 4.02],
    [-.77, 2.35], [-.52, 2.45], [-1.09, 1.55], [-.79, 1.68], [-1.27, .85], [-.18, .91]];
  const tree = crossCard(outline, { paper: H.paper, thickness: .052, edgeWidth: .032,
    paint: A => {
      A.gradient(P.shade(hue, .05), P.shade(hue, -.28), .15);
      for (const [y, hw, ht] of [[.83, 1.33, 1.61], [1.55, 1.1, 1.47], [2.42, .79, 1.64]]) {
        const col = P.shade(hue, y * .064 - .12);
        A.layer(g => {
          g.beginPath(); g.moveTo(-hw, y); g.quadraticCurveTo(-hw * .5, y - .14, -.03, y + .12);
          g.quadraticCurveTo(hw * .45, y - .17, hw, y + .03);
          g.quadraticCurveTo(hw * .42, y + ht * .52, .025, y + ht); g.closePath(); g.fill();
        }, col, { shadow: .82, lip: .64 });
      }
      A.draw(g => {
        g.fillStyle = '#745640'; g.fillRect(-.15, 0, .3, .9);
        g.strokeStyle = P.rgba('#dbc997', .28); g.lineWidth = .032;
        for (let k = 0; k < 39; k++) {
          const y = .91 + r() * 2.82;
          const x = (r() - .5) * (3.9 - y) * .64;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x * 1.28, y - .12 - r() * .12); g.stroke();
        }
      });
    },
    pxPerUnit: 30, seed, back: 'mirror', contact: { height: .6, amount: .17 },
  });
  tree.position.set(x, 0, z);
  tree.rotation.y = .29 + r() * .41;
  tree.scale.setScalar(size);
  parent.add(tree);
  return tree;
}

function maple(S, parent, x, z, scale, palette, seed) {
  const r = P.rng(seed);
  const tree = S.group(parent, [x, 0, z]);
  tree.scale.setScalar(scale);
  const trunk = [[-.30, 0], [.32, 0], [.19, 2.15], [.42, 2.95], [.86, 3.56], [.73, 3.89],
    [.11, 3.20], [-.02, 4.14], [-.30, 4.2], [-.24, 3.14],
    [-.95, 3.70], [-1.19, 3.55], [-.57, 2.87], [-.25, 2.04]];
  S.paper(tree, trunk, [0, 0, 0], wood('#8c5c43', .17, true));
  const branch = S.paper(tree, trunk, [0, 0, 0], wood('#85614b', .19, true), { pxPerUnit: 23 });
  branch.rotation.y = Math.PI / 2;
  for (const [xx, yy, zz, rx, ry] of [
    [-1.15, 3.72, -.13, 1.14, .88], [1.14, 3.78, -.28, 1.34, .9],
    [0, 4.5, -.12, 1.25, 1.10], [-.20, 3.73, .33, 1.25, .82],
    [.56, 4.28, .45, .98, .76],
  ]) {
    const c = palette[Math.floor(r() * palette.length)];
    const crown = S.paper(tree, P.shape.radial(r, { rx, ry, lobes: 12, depth: .15, wobble: .04, n: 83 }),
      [xx, yy, zz], A => {
        A.gradient(P.shade(c, .22), P.shade(c, -.26), .16);
        for (let i = 0; i < 25; i++) {
          const angle = i * 2.4, radius = Math.sqrt((i + .2) / 25) * .88;
          const x0 = Math.cos(angle) * rx * radius, y0 = Math.sin(angle) * ry * radius;
          const leafC = palette[i % palette.length];
          A.layer(g => P.fillLeaf(g, x0, y0, .18 + r() * .27, angle - .68, .44),
            P.mix(c, leafC, .64), { shadow: .52, lip: .52 });
        }
        A.marks('speckle', { color: '#692f38', alpha: .19, size: .048 });
      }, { pxPerUnit: 31 });
    crown.rotation.y = (r() - .5) * .8;
  }
  return tree;
}

function greenery(S, parent, x, z, seed, size = .8, flowers = true) {
  const r = P.rng(seed);
  const leaves = ['#788f56', '#566c47', '#a8a369', '#a5ae76', '#798b5e'];
  const petals = ['#eecb88', '#f4e0af', '#b97355'];
  const stems = Array.from({ length: 13 }, (_, i) => {
    const xx = (r() - .5) * 1.9 * size, yy = (.22 + r() * .79) * size;
    return [xx, yy, leaves[i % leaves.length]];
  });
  const [outline, paint] = P.drawnPiece((g, ink) => {
    g.fillStyle = ink('#64764c');
    P.draw2.ell(g, 0, .03, size * .53, .061);
    stems.forEach(([xx, yy, c], i) => {
      g.fillStyle = ink(c);
      if (flowers && i % 4 === 1) {
        P.fillLimb(g, xx * .30, .038, xx * .60, yy * .55, xx, yy, .058, .039);
        g.fillStyle = ink(petals[i % petals.length]);
        for (let j = 0; j < 5; j++) {
          const angle = j * 2 * Math.PI / 5;
          P.draw2.ell(g, xx + .048 * Math.cos(angle), yy + .048 * Math.sin(angle), .071, .048, angle);
        }
        g.fillStyle = ink('#b87739');
        P.draw2.ell(g, xx, yy, .039, .037);
      } else {
        P.fillLeaf(g, xx * .5, .048, Math.hypot(xx * .5, yy), Math.atan2(yy, xx * .50), .27);
      }
    });
  }, { w: size * 2.42, h: size * 1.6 + .11, res: 61, name: 'forest herbs' });
  return S.paper(parent, outline, [x, .015, z], paint, { pxPerUnit: 42, thickness: .042 });
}

function fence(S, parent, x, z, num, slope) {
  const fence = S.group(parent, [x, 0, z]);
  fence.rotation.y = slope;
  for (const y of [.27, .63]) S.rect(fence, num * .56, .13, [0, y, -.048], wood('#aa7c52', .11), { pxPerUnit: 26 });
  for (let i = 0; i < num; i++) {
    const px = (i - (num - 1) / 2) * .56;
    const post = S.paper(fence, [[-.12, 0], [.12, 0], [.12, .9], [.006, 1.02], [-.12, .90]],
      [px, 0, 0], wood(i % 2 ? '#aa7950' : '#b28a5d', .10, true, true), { pxPerUnit: 24 });
    post.rotation.z = Math.sin(i * 12) * .047;
  }
}

export function forestSet(S, H, root) {
  const fn = P.rng(4041);
  const forest = S.group(root);
  const skyline = S.group(forest, [0, 0, -23]);
  const sky = S.rect(skyline, 70, 35, [0, -2, -4], A => {
    A.gradient('#c8b1b0', '#edd4aa', .08);
    A.marks('dab', { color: '#fff0d1', alpha: .075, size: .52, density: .4 });
  }, { pxPerUnit: 9, effects: 0, thickness: .07 });
  sky.castShadow = false;
  for (const [x, y, w, h, seed] of [[6.0, 13.05, 5.6, .93, 4032], [13.4, 15.14, 8.2, 1.32, 4033], [-16.9, 11.3, 6.1, 1.25, 4034]]) {
    const cloud = S.paper(skyline, P.shape.radial(P.rng(seed), { rx: w, ry: h, lobes: 9, depth: .15, n: 78 }),
      [x, y, -2.5], S.plain('#efd9b8', '#d1b8ac'), { pxPerUnit: 10, effects: 0, thickness: .042 });
    cloud.castShadow = false;
  }
  const sun = S.oval(skyline, 3.4, 3.4, [-7.1, 11, .01], A => {
    A.gradient('#fee9ae', '#f9bd7e', .09);
    A.glow(g => { g.arc(0, 0, 3.40, 0, 7); g.fill(); });
  }, { glow: .23, glowColor: '#ffe0a0', pxPerUnit: 23, thickness: .055 });
  sun.castShadow = false;
  for (let i = 0; i < 4; i++) {
    S.paper(forest, P.shape.hill(P.rng(i + 3), { w: 64, h: 8.0 - i * .95, bumps: 2.5 + i, n: 102 }),
      [(i - 1.5) * 1.7, -.15, -24 + i * 3.1], S.plain(['#aec3a6', '#8fa989', '#688977', '#527469'][i]),
      { pxPerUnit: 9, thickness: .086, effects: 0 });
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 3.62 + (fn() - .5) * 2.05;
    const z = -17.5 + row * 4.15 + fn() * 1.6;
    pine(S, H, forest, x, z, .94 + fn() * .93, ['#597968', '#436b59', '#3c6250', '#507960'][Math.floor(fn() * 4)], 4100 + row * 10 + i);
  }
  const maples = [
    [-7.1, -4.1, 1.51, ['#d59048', '#edb96b', '#bc6c44', '#e8a752']],
    [6.8, -2.9, 1.70, ['#cf7e4d', '#b45942', '#e6a65a', '#e7b274']],
    [-11, -8.5, 1.23, ['#bd795a', '#d8a15c', '#e5b66b', '#c68b5f']],
    [11.7, -6.7, 1.61, ['#ae664f', '#d79557', '#e9b16c', '#b5784c']],
  ];
  maples.forEach(([x, z, scale, palette], i) => maple(S, forest, x, z, scale, palette, 4200 + i));
  const house = S.group(root, [0, 0, -2.5]);
  S.rect(house, 8.35, 4.35, [0, .04, 0], wood(color.honey, .43, false, true), {
    holes: [arch(2.17, 3.39, 1.36, .119, .80), segment(1.70, .44, 1.47, 3.89, .09)],
  });
  S.paper(house, [[-4.22, 0], [4.22, 0], [3.7, .46], [1.94, 1.88], [.18, 2.36],
    [-1.58, 1.79], [-3.53, .56]], [0, 4.31, -.02], wood('#c6915d', .35, true));
  for (const sign of [-1, 1]) {
    const side = S.rect(house, 4.6, 4.31, [sign * 4.14, .04, -2.28], wood('#ac784e', .43));
    side.rotation.y = Math.PI / 2;
    S.round(house, .35, 4.55, .07, [sign * 4.12, .055, .14], wood('#885032', .26, true, true));
  }
  S.round(house, 8.42, .27, .07, [0, 4.29, .16], wood('#a06841', .2));
  roof(S, house, 8.35, 4.48, .07, 4.57, 2.06, '#8b6052');
  const chimney = S.rect(house, .95, 1.55, [-2.56, 5.37, -1.35], A => {
    A.gradient('#aa7d69', '#845644', .14);
    A.marks('brick', { color: '#5f3e32', alpha: .46, size: .17 });
  }, { thickness: .30 });
  chimney.rotation.y = -.1;
  S.round(house, 1.07, .22, .03, [-2.56, 6.84, -1.26], S.plain('#6a4942'), { thickness: .40 });
  windowKit(S, H, house, -2.15, 1.31, .14, { size: 1.22 });
  windowKit(S, H, house, -.33, 4.79, .11, { size: .53 });
  const rail = doorKit(S, house, 1.36, .033);
  S.round(house, 1.90, .58, .092, [1.48, 3.85, .094], wood('#925d3a', .18, true), {
    holes: [segment(1.36, .33, 0, .13, .08)],
  });
  S.round(house, 1.86, .49, .10, [1.48, 3.87, -.17], S.plain('#443c3a'));
  S.prop(house, 'vegetable_basket', .66, [-1.05, .035, .55]);
  S.round(house, 2.63, .145, .048, [1.33, .015, .55], S.plain('#c5ab85'), { thickness: .43 });
  fence(S, root, -5.87, .41, 6, -.17);
  fence(S, root, 5.84, .58, 6, .20);
  const spots = [[-6.6, 2.3], [-4.96, 1.40], [4.65, 1.35], [5.9, 2.93], [-3.9, 3.6],
    [3.52, 3.47], [-6.8, -1.4], [5.42, -.55], [7.5, .25], [-2.7, -.41], [2.0, 5.1],
    [-5.9, 5.59], [8.2, 5.17], [3.58, 6.92], [-4.15, 6.58], [5.22, 8.21]];
  spots.forEach(([x, z], i) => greenery(S, root, x, z, 4400 + i, .67 + fn() * .56));
  // Stepped sheets beneath the roof and on the sill catch the oblique key.
  S.round(house, 8.51, .11, .035, [0, 4.32, .256], wood('#be8857', .16), { thickness: .099 });
  S.round(house, 2.71, .052, .022, [1.33, .126, .79], S.plain('#d5b488'), { thickness: .095 });
  return { sun, rail, forest };
}

export function foregroundSet(S, root) {
  const limbs = S.group(root);
  for (const side of [-1, 1]) {
    const branch = S.group(limbs, [side * 2.8, 0, side * .48]);
    const shape = [[-.21, 0], [.24, 0], [.11, 1.07], [.3, 1.75], [.89, 2.56],
      [.79, 2.69], [.30, 2.12], [.16, 2.38], [-.13, 2.89], [-.20, 2.79], [-.04, 2.18], [-.14, 1.53]];
    S.paper(branch, shape, [0, 0, 0], S.plain('#825741'));
    const r = P.rng(4463 + side);
    const colors = ['#d8904a', '#e9ac56', '#ad593d', '#af733c', '#e9bc77'];
    for (let i = 0; i < 17; i++) {
      const y = .62 + r() * 2.06, x = (r() - .48) * 1.18 + (y - 1.32) * .14;
      const outline = [[-.033, -.52], [.01, -.38], [-.42, -.26], [-.30, -.13], [-.50, .20],
        [-.35, .19], [-.32, .40], [-.12, .27], [.007, .58], [.15, .30], [.35, .45],
        [.35, .20], [.5, .23], [.31, -.10], [.43, -.23], [.07, -.35], [.027, -.52]];
      const leafColor = colors[i % colors.length];
      const leaf = S.paper(branch, outline, [x, y, (i % 3) * .21 + r() * .19], A => {
        A.gradient(leafColor, P.shade(leafColor, -.25), .20);
        A.draw(g => {
          g.strokeStyle = P.rgba('#ffe0a6', .51); g.lineWidth = .022;
          for (const [vx, vy] of [[-.39, .14], [-.27, .33], [.005, .47], [.25, .33], [.35, .15]]) {
            g.beginPath(); g.moveTo(.011, -.37); g.quadraticCurveTo(vx * .49, -.08, vx, vy); g.stroke();
          }
        });
      }, { pxPerUnit: 34, edgeWidth: .028, thickness: .048 });
      leaf.rotation.z = r() * 1.72 - .91;
      leaf.rotation.y = Math.sin(i * 2.4) * .24;
    }
    branch.rotation.z = side * .63;
  }
  return limbs;
}

function rug(S, parent, x, z, radius, carpet = '#a25349') {
  const rug = S.oval(parent, radius, radius * .79, [x, .093, z], A => {
    A.gradient('#ae7a58', carpet, .11); A.felt(.74);
    A.draw(g => {
      const stripes = ['#f6d7a5', '#6d695a', '#c88c6c', '#f0bd89'];
      for (let i = 1; i < 22; i++) {
        g.strokeStyle = stripes[i % stripes.length];
        g.globalAlpha = i % 4 === 0 ? .83 : .53; g.lineWidth = i % 4 === 0 ? .045 : .018;
        g.setLineDash(i % 3 ? [.028, .022] : []);
        g.beginPath(); g.ellipse(0, 0, radius * i / 22, radius * i / 22 * .79, 0, 0, 7); g.stroke();
      }
      g.setLineDash([]); g.globalAlpha = 1;
    });
  }, { thickness: .027, edgeWidth: .028 });
  rug.rotation.x = -Math.PI / 2;
}

function furniture(S, node) {
  const table = S.group(node, [-3.35, .075, -1.65]);
  for (const x of [-.69, .69]) for (const z of [-.51, .08]) {
    S.round(table, .18, 1.07, .054, [x, 0, z], wood('#905c3e', .10, true));
  }
  const top = S.slice(table, 1.86, .92, [0, 1.07, .22], wood('#bc8d5e', .20), { thickness: .12 });
  top.receiveShadow = true;
  S.round(table, 1.86, .17, .053, [0, .96, .22], wood('#99603f', .15));
  S.prop(table, 'milk_bottle', .62, [.15, 1.15, -.23]);
  S.prop(table, 'vegetable_basket', .49, [-.46, 1.15, -.15]);
  const jug = S.paper(table, P.shape.roundedRect(.31, .40, .13), [.62, 1.12, -.23],
    A => { A.gradient('#c18361', '#945039', .11); A.marks('speckle', { color: '#f8dbac', alpha: .53, size: .068 }); });
  jug.rotation.y = .06;
}

export function interiorSet(S, H, root) {
  S.slice(root, 15, 14, [0, .026, 7.8], wood('#bd8a5b', .53), { thickness: .064 });
  const wallZ = -3.11;
  S.rect(root, 15, 7.6, [0, .015, wallZ], wood(color.honey, .52, false, true), {
    holes: [arch(2.17, 3.39, 2.10, .119, .80), segment(1.74, .62, 2.08, 3.87, .10)],
    pxPerUnit: 41,
  });
  S.rect(root, 15, .17, [0, .03, wallZ + .067], wood('#875639', .16));
  S.rect(root, 15, .23, [0, 4.68, wallZ + .09], wood('#ac7746', .15));
  for (const x of [-6.6, -.87, 4.63, 6.6]) {
    S.round(root, .18, 7.6, .035, [x, .04, wallZ + .08], wood('#ae784b', .16, true));
  }
  windowKit(S, H, root, -3.50, 1.62, wallZ + .09, { size: 1.26, gingham: true, dusk: true });
  const door = doorKit(S, root, 2.1, wallZ + .05, { reverse: true });
  S.round(root, 1.95, .76, .10, [2.08, 3.80, wallZ + .10], wood('#925634', .17, true), {
    holes: [segment(1.61, .53, 0, .12, .08)],
  });
  S.round(root, 3.7, 1.12, .15, [2.1, 3.63, wallZ - .52], S.plain('#45495b', '#282d45'));
  S.round(root, 3.9, 1.06, .12, [2.1, -.09, wallZ - .64], S.plain('#536258', '#302f39'));
  rug(S, root, -.62, -.72, 2.48);
  furniture(S, root);
  const stool = S.prop(root, 'wood_stool', 1.10, [1.71, .062, -1.45], { thickness: .10 });
  const seat = S.slice(stool, .92, .46, [0, 1.025, .23], wood('#c28f57', .19), { thickness: .037 });
  seat.castShadow = false;
  for (const [x, y] of [[-1.7, 2.95], [4.15, 2.24]]) {
    S.round(root, .14, .69, .045, [x, y, wallZ + .15], wood('#79513c', .12, true));
    const lamp = S.paper(root, [[-.25, .02], [.26, .02], [.34, .39], [.19, .58], [-.14, .58], [-.34, .39]],
      [x, y + .34, wallZ + .27], A => {
        A.gradient('#ffe6a6', '#d5a065', .21);
        A.draw(g => {
          g.fillStyle = '#8c6250';
          g.fillRect(-.29, .025, .58, .055); g.fillRect(-.019, .035, .038, .52); g.fillRect(-.18, .50, .36, .07);
        });
        A.glow(g => { g.roundRect(-.22, .09, .44, .40, .08); g.fill(); });
      }, { glowColor: '#ffd28c', glow: .85 });
    H.glowing(lamp);
  }
  H.lamp(root.position.x - 2.1, 3.3, -.42, 1.36, 10);
  H.lamp(root.position.x + 3.63, 3.4, -1.75, .66, 7.1);
  for (const [x, w] of [[-3.27, 8.46], [5.40, 4.20]]) {
    S.round(root, w, .064, .026, [x, .159, wallZ + .135], wood('#9a623b', .15), { thickness: .072 });
  }
  S.round(root, 15, .088, .028, [0, 4.86, wallZ + .17], wood('#c78e57', .18), { thickness: .080 });
  return { door, stool, wallZ };
}

function loaf(S, parent, x, y, z, width, height, c, tilt = 0, depth = .1) {
  const loaf = S.oval(parent, width / 2, height / 2, [x, y + height / 2, z], A => {
    A.gradient(P.shade(c, .24), P.shade(c, -.25), .19);
    A.draw(g => {
      for (let j = -1; j <= 1; j++) {
        g.fillStyle = '#8e5438';
        P.fillLeaf(g, j * width * .19 - .035, -height * .17, height * .68, 1.19, .23);
        g.fillStyle = '#f2cb8a';
        P.fillLeaf(g, j * width * .19 - .023, -height * .151, height * .6, 1.19, .20);
      }
    });
    A.marks('speckle', { color: '#fff5d3', alpha: .52, size: .035 });
  }, { thickness: depth, pxPerUnit: 36 });
  loaf.rotation.z = tilt;
  return loaf;
}

export function bakerySet(S, H, root) {
  const z = -3.70;
  S.slice(root, 22, 19, [0, .028, 12], A => {
    A.gradient('#c8a686', '#957964', .15);
    A.marks('brick', { color: '#725b54', alpha: .36, size: .54 });
  });
  S.rect(root, 14, 5.63, [0, .07, z], A => {
    A.gradient(color.lime, '#caa986', .20);
    A.marks('speckle', { color: '#987157', alpha: .22, size: .076 });
    A.innerShade('#8e674d', { alpha: .27, blurPx: 11 });
  }, { pxPerUnit: 35 });
  roof(S, root, 12.73, 5.15, z + .12, 4.55, 1.67, '#b75f48');
  const stall = S.group(root, [-1.35, .65, z + .17]);
  S.round(stall, 5.95, 4.03, .70, [0, 0, 0], wood('#9a6244', .38, true), {
    holes: [segment(5.38, 3.54, 0, .25, .50)],
  });
  S.round(stall, 5.37, 3.60, .51, [0, .24, -.045], wood('#63463d', .42));
  for (const [y, count] of [[.78, 6], [1.71, 5], [2.55, 6]]) {
    S.round(stall, 4.99, .16, .053, [0, y, .11], wood('#aa754b', .14), { thickness: .23 });
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * .74;
      loaf(S, stall, x, y + .12, .14, .58 + .14 * (i % 3), .31 + .07 * (i % 2),
        ['#d5a05a', '#c48945', '#d8a46b'][i % 3], Math.sin(i + y) * .15, .08);
    }
  }
  const counter = S.group(stall, [0, -.51, .71]);
  S.round(counter, 5.88, 1.33, .13, [0, 0, .08], wood('#aa7852', .34, true, true), { thickness: .14 });
  S.slice(counter, 6.02, .77, [0, 1.32, .16], wood('#c09164', .26), { thickness: .13 });
  for (let i = 0; i < 3; i++) loaf(S, counter, 1.28 + i * .53, 1.36, -.22, .62, .27, '#d7a35b', -.15);
  const emblem = S.oval(root, .47, .53, [-1.38, 4.88, z + .46], S.plain('#e1b477'), { thickness: .09 });
  emblem.rotation.z = -.09;
  loaf(S, root, -1.38, 4.71, z + .55, .65, .36, '#b98048', .31);
  windowKit(S, H, root, 4.14, 1.84, z + .11, { size: 1.14 });
  const flour = S.group(root, [.12, .042, .60]);
  const width = 1.15, depth = .83, tubH = .91;
  const rimContour = (w, d) => Array.from({ length: 40 }, (_, i) => {
    const a = i * Math.PI * 2 / 40;
    return [Math.cos(a) * w, Math.sin(a) * d];
  });
  for (let i = 0; i < 14; i++) {
    const a = i * Math.PI * 2 / 14;
    const x = Math.sin(a), z = Math.cos(a);
    const panel = Math.hypot(width * z, depth * x) * .46;
    const rimY = tubH - .026 + .023 * Math.sin(i * 2.13);
    const slat = S.paper(flour, [[-panel*.43,0],[panel*.43,0],[panel*.51,rimY],[-panel*.51,rimY]],
      [x * (width - .082), 0, z * (depth - .082)],
      wood(i % 3 === 0 ? '#9a6442' : '#ae794f', .155, true),
      { thickness: .054, edgeWidth: .018 });
    slat.rotation.y = Math.atan2(x / width, z / depth);
  }
  for (const [y, widthFactor] of [[tubH - .041, 1], [.19, .961]]) {
    const ring = S.paper(flour, rimContour(width * widthFactor, depth * widthFactor), [0, y, 0],
      wood('#8c6446', .11), { thickness: .083, holes: [rimContour(width - .15, depth - .15)] });
    ring.rotation.x = -Math.PI / 2;
  }
  const powder = S.oval(flour, width - .16, depth - .16, [0, .747, 0], A => {
    A.gradient('#fff0ce', '#dbbf98', .21);
    A.marks('speckle', { color: '#755e4e', alpha: .21, size: .035 });
    A.innerShade('#806654', { alpha: .29, blurPx: 7 });
  }, { thickness: .055 });
  powder.rotation.x = -Math.PI / 2;
  S.prop(root, 'flour_sack', 1.23, [1.33, .064, 1.3]);
  S.prop(root, 'flour_sack', .76, [1.96, .07, .92]).rotation.z = -.10;
  greenery(S, root, -4.8, -1, 4810, .74);
  H.lamp(root.position.x - 2.82, 3, -2.15, 1.0, 6.5);
  const particles = [];
  const template = S.oval(flour, .038, .032, [0, 0, 0], S.plain('#fff0d0'),
    { pxPerUnit: 120, edgeWidth: 0, thickness: .007 });
  template.visible = false;
  const random = P.rng(4971);
  for (let i = 0; i < 43; i++) {
    const flake = template.clone();
    flour.add(flake);
    flake.castShadow = false;
    particles.push({ flake, x: (random() - .5) * 2.5, y: .15 + random() * 1.9,
      z: random() * 1.49, phase: random(), s: .30 + random() ** 2 * 1.54 });
  }
  for (const y of [.78, 1.71, 2.55]) {
    S.round(stall, 5.02, .065, .025, [0, y + .096, .244], wood('#bb8a59', .14),
      { thickness: .059 });
  }
  S.round(counter, 5.97, .093, .028, [0, 1.205, .59], wood('#906545', .16), { thickness: .092 });
  return { flour, particles };
}
