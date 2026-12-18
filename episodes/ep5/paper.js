import * as THREE from 'three';
import * as P from 'papercraft/lib/paperkit-2d.js';
import { makeCard, imageCard, crossCard } from 'papercraft/lib/paperkit-3d.js';

const base = '../../assets_library/cutouts/ep5_cao_tho_ga_trong/';
export async function read(url, format = 'json') {
  const response = await fetch(url);
  if (!response.ok) throw new Error(url);
  return response[format]();
}

export async function loadPrints() {
  const manifest = await read(base + 'manifest.json');
  const art = {};
  const shapes = {};
  await Promise.all(Object.entries(manifest).map(async ([key, spec]) => {
    const img = new Image();
    img.src = base + key + '.png';
    await img.decode();
    if (img.width !== spec.width || img.height !== spec.height) throw new Error(key);
    art[key] = img;
    if (spec.rhubarb) {
      shapes[spec.speaker] ??= {};
      for (const code of spec.rhubarb) shapes[spec.speaker][code] = spec.pose;
    }
  }));
  return { art, shapes };
}

// Keep the original pixel registration when die-cutting a joint or doorway.
export function cut(source, path, inverse = false) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const g = canvas.getContext('2d');
  const stencil = new Path2D(path);
  if (inverse) stencil.rect(0, 0, canvas.width, canvas.height);
  g.clip(stencil, 'evenodd');
  g.drawImage(source, 0, 0);
  return canvas;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const node = new THREE.Group();
  parent.add(node);
  node.position.set(x, y, z);
  return node;
}

export function ink(color, shade = P.shade(color, -.17)) {
  return A => {
    A.gradient(shade, color, -.24);
    A.marks('dab', { color:'#fff2c8', size:.076, alpha:.105, density:.34 });
    A.innerShade('#5d3834', { alpha:.16, blurPx:4 });
  };
}

export function workshop(H, art) {
  let seed = 5037;
  function sheet(parent, pts, xyz, paint, opts = {}) {
    const build = opts.cross ? crossCard : makeCard;
    const obj = build(pts, { paper:H.paper, paint:typeof paint === 'string' ? ink(paint) : paint,
      seed:seed++, thickness:.062, edgeWidth:.036, folds:[], back:'mirror', pxPerUnit:42, ...opts });
    obj.position.set(...xyz);
    parent.add(obj);
    return obj;
  }
  const rect = (parent,w,h,xyz,paint,opts) => sheet(parent,P.shape.rect(w,h),xyz,paint,opts);
  const round = (parent,w,h,r,xyz,paint,opts) => sheet(parent,P.shape.roundedRect(w,h,r),xyz,paint,opts);
  function oval(parent,rx,ry,xyz,paint,opts) {
    return sheet(parent,P.shape.radial(P.rng(seed),{rx,ry,n:48,lobes:6,wobble:.015,depth:.02}),xyz,paint,opts);
  }
  function print(parent, source, height, xyz, options = {}) {
    const node = imageCard(typeof source === 'string' ? art[source] : source, {
      paper:H.paper, height, back:'mirror', tooth:.26, thickness:.046, contact:.105,
      alphaTest:.38, ...options });
    parent.add(node);
    node.position.set(...xyz);
    return node;
  }
  function drop(parent, xyz, size = 1) {
    const shape = [[0,.26],[-.078,.108],[-.089,.04],[-.059,-.024],[0,-.047],
      [.059,-.024],[.089,.04],[.075,.114]];
    const node = sheet(parent,shape,xyz,ink('#e1f9fa','#69bbd1'),{
      thickness:.018,edgeWidth:.012,pxPerUnit:120,contact:null });
    node.scale.setScalar(size);
    return node;
  }
  return { sheet, rect, oval, round, print, drop, art };
}

/** Retain source registration while blending the inside of a die-cut seam. */
export function softCut(source, path, feather) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext('2d');
  ctx.filter = 'blur(' + feather + 'px)';
  ctx.fill(new Path2D(path));
  ctx.filter = 'none';
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(source, 0, 0);
  return canvas;
}

export function copyPrint(source) {
  return cut(source, 'M0 0H' + source.width + 'V' + source.height + 'H0Z');
}
