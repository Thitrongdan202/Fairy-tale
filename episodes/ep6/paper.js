import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { makeCard, imageCard, crossCard } from 'papercraft/lib/paperkit-3d.js';

const BASE = '../../assets_library/cutouts/ep6_gau_con_bi_sau_rang/';

export async function read(url, format = 'json') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url} (${response.status})`);
  return response[format]();
}

export async function loadPrints() {
  const manifest = await read(BASE + 'manifest.json');
  const art = {};
  await Promise.all(Object.entries(manifest).map(async ([key, spec]) => {
    const img = new Image();
    img.src = BASE + key + '.png';
    await img.decode();
    if (img.width !== spec.width || img.height !== spec.height) {
      throw new Error(`Dimension mismatch for ${key}: ${img.width}x${img.height} vs ${spec.width}x${spec.height}`);
    }
    art[key] = img;
  }));
  return { art, manifest };
}

export function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

/** Nordic pastel watercolor-on-cotton-paper ink fill. */
export function ink(color, shade = P.shade(color, -0.10), opts = {}) {
  return (A) => {
    A.gradient(shade, color, -0.18);
    A.marks('dab', { color: opts.dab || '#ffffff', size: 0.08, alpha: opts.dabAlpha ?? 0.08, density: 0.28 });
    A.innerShade(opts.edge || '#5d6b7a', { alpha: opts.edgeAlpha ?? 0.11, blurPx: 4 });
  };
}

export function workshop(H, art) {
  let seed = 6109;

  function sheet(parent, pts, xyz, paint, opts = {}) {
    const build = opts.cross ? crossCard : makeCard;
    const obj = build(pts, {
      paper: H.paper,
      paint: typeof paint === 'string' ? ink(paint) : paint,
      seed: seed++,
      thickness: 0.056,
      edgeWidth: 0.032,
      folds: [],
      back: 'mirror',
      pxPerUnit: 46,
      ...opts,
    });
    obj.position.set(...xyz);
    parent.add(obj);
    return obj;
  }

  const rect = (parent, w, h, xyz, paint, opts = {}) =>
    sheet(parent, P.shape.rect(w, h), xyz, paint, opts);

  const round = (parent, w, h, r, xyz, paint, opts = {}) =>
    sheet(parent, P.shape.roundedRect(w, h, r), xyz, paint, opts);

  function oval(parent, rx, ry, xyz, paint, opts = {}) {
    return sheet(
      parent,
      P.shape.radial(P.rng(seed), { rx, ry, n: 48, lobes: 6, wobble: 0.012, depth: 0.014 }),
      xyz,
      paint,
      opts,
    );
  }

  function print(parent, source, height, xyz = [0, 0, 0], options = {}) {
    const img = typeof source === 'string' ? art[source] : source;
    if (!img) throw new Error(`Unknown cutout key: ${source}`);
    const node = imageCard(img, {
      paper: H.paper,
      height,
      back: 'mirror',
      tooth: 0.22,
      thickness: 0.044,
      contact: 0.11,
      rim: 0,
      alphaTest: 0.36,
      ...options,
    });
    parent.add(node);
    node.position.set(...xyz);
    return node;
  }

  return { sheet, rect, round, oval, print, art };
}
