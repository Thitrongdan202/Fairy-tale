import * as THREE from 'three';
import { clay, randomSource, sculpt } from './studio.js';
import { RoundedBoxGeometry } from './vendor/three/geometries/RoundedBoxGeometry.js';
import { SimplexNoise } from './vendor/three/math/SimplexNoise.js';

const noise = new SimplexNoise({ random: randomSource(594) });
function claySphere(segments, layers) {
  const geometry = new THREE.SphereGeometry(1, segments, layers);
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const thumb = 1 + .032 * noise.noise3d(x*2.1, y*2.1, z*2.1) + .014 * noise.noise3d(x*5., y*5., z*5.);
    p.setXYZ(i, x*thumb, y*thumb, z*thumb);
  }
  geometry.computeVertexNormals();
  return geometry;
}
const egg = claySphere(36, 25);
const softSphere = claySphere(19, 15);
const palette = {
  snow: clay('#d1e4f6', 0.92, 0.71),
  beam: clay('#63463a',.92,1.25,1), end: clay('#a27555',.92,1.1), bark: clay('#79635a',.92,1.1,2),
  trim: clay('#a57456',.91,1.13,1), grain: clay('#785a48',.92,1.29,1),
  pine: [clay('#335959'), clay('#3a645e'), clay('#507466'), clay('#2e544e')],
};

export function groupAt(parent, x = 0, y = 0, z = 0, yaw = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = yaw;
  parent.add(group);
  return group;
}

export function pinch(parent, material, x, y, z, w, h, d, angle = 0, detail = true) {
  const lump = sculpt(detail ? egg : softSphere, material, parent, x, y, z);
  lump.scale.set(w, h, d);
  lump.rotation.z = angle;
  return lump;
}

function stroke(parent, material, start, end, radius, radiusEnd = radius, segments = 12) {
  const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
  const center = a.clone().lerp(b, 0.5);
  const mesh = sculpt(new THREE.CylinderGeometry(radiusEnd, radius, a.distanceTo(b), segments, 1), material,
    parent, center.x, center.y, center.z);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  return mesh;
}

const rounded = new Map();
export function bar(parent, material, x, y, z, width, height, depth, bevel = 0.05, detail = 2) {
  const narrow = Math.min(width, height, depth);
  const radius = Math.max(narrow * 0.29, Math.min(bevel, narrow * 0.48));
  const key = [width, height, depth, radius, detail].map(n => n.toFixed(4)).join('/');
  let geometry = rounded.get(key);
  if (!geometry) {
    geometry = new RoundedBoxGeometry(width, height, depth, Math.max(detail, 3), radius);
    const a = geometry.attributes.position, n = geometry.attributes.normal;
    const strength = Math.min(narrow * .18, .075);
    for (let i = 0; i < a.count; i++) {
      const px = a.getX(i), py = a.getY(i), pz = a.getZ(i);
      const thumb = strength * (noise.noise3d(px*2.3 + width, py*3.1, pz*2.7) * .69 + noise.noise3d(px*5.4, py*6., pz*5.6) * .31);
      a.setXYZ(i, px+n.getX(i)*thumb, py+n.getY(i)*thumb, pz+n.getZ(i)*thumb);
    }
    rounded.set(key, geometry);
  }
  return sculpt(geometry, material, parent, x, y, z);
}

function snowTier(radius, height, offset, snow, seed) {
  const curve = snow ? [[.91,.25],[1,.29],[.94,.38],[.75,.55],[.39,.82],[.05,1.04],[0,1.045]]
    : [[0,.08],[.52,.07],[.83,.06],[1,.17],[.93,.32],[.70,.56],[.37,.8],[0,1.06]];
  const geometry = new THREE.LatheGeometry(curve.map(([r,y]) => new THREE.Vector2(r * radius, y * height)), 36);
  const a = geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i), angle = Math.atan2(z, x);
    const wobble = 1 + 0.075 * Math.cos(5 * angle + seed) + 0.048 * Math.sin(8 * angle + seed * 0.7);
    const scallop = 0.055 * height * Math.sin(7 * angle + seed) * Math.min(1, Math.hypot(x,z) / radius);
    a.setXYZ(i, x * wobble, y + scallop + offset, z * wobble);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function pine(parent, x, z, height, variant = 0) {
  const tree = groupAt(parent, x, 0, z, variant * 1.23);
  tree.scale.setScalar(height / 3);
  const random = randomSource(138+variant*111);
  stroke(tree, palette.bark, [0,-0.05,0], [0,2.45,0], 0.14, 0.065, 11);
  for (let level = 0; level < 5; level++) {
    const radius = .98 - level*.169, y = .59 + level*.435;
    const center = groupAt(tree, (random()-.5)*.10, y, (random()-.5)*.13, random()*1.9);
    sculpt(snowTier(radius*.73, .68, -.13, false, variant + level*2), palette.pine[(variant+level)%4], center);
    for (let lobe = 0; lobe < (level === 4 ? 4 : 7); lobe++) {
      const angle = lobe * 2 * Math.PI / (level === 4 ? 4 : 7) + (random()-.5)*.28;
      const branch = groupAt(center, Math.sin(angle)*radius*.38, (random()-.5)*.13, Math.cos(angle)*radius*.38, angle);
      branch.rotation.x = .30 + random()*.23;
      const span = radius*(.52 + random()*.21);
      pinch(branch, palette.pine[(variant+lobe+level)%4], 0, -.013, .09*radius, .26*radius, .145+radius*.067, span, .14, false);
      pinch(branch, palette.snow, -.037*radius, .117+radius*.05, .08*radius, .25*radius,.11+radius*.079,span*.89,-.16,false);
      if (level < 3 && lobe % 2 === 0) pinch(branch, palette.snow, .102*radius, .109, span*.53,
        .15*radius, .099, .23*radius, .20, false);
    }
  }
  const tip = pinch(tree, palette.snow, .08, 2.65, -.02, .23, .29, .18, -.18);
  tip.rotation.x = .17;
  return tree;
}

function roof(parent, width, depth, wall, slope, color, seed, contour) {
  const random = randomSource(seed);
  const shingle = [clay(color, .9, 1.3), clay(color, .89, .86), palette.beam];
  const rise = Math.atan2(slope, width / 2 + .17);
  const length = Math.hypot(slope, width / 2 + .42);
  for (const side of [-1, 1]) {
    const board = groupAt(parent, side*width/4, wall+slope/2+.07, -.015);
    board.rotation.z = -side*rise;
    bar(board, palette.beam, 0, -.015, 0, length+.13, .24, depth+.49, .105, 4);
    for (let i=0; i<12; i++) {
      const z=(i-5.5)*(depth+.38)/12;
      const tile=bar(board, shingle[i%3], side*length*.21, .082, z, length*.63, .12, (depth+.35)/11.6,.057);
      tile.rotation.z=(random()-.5)*.07;
    }
    // A continuous kneaded blanket curls down over the eave. Wobble is coherent along the fascia.
    const geo = new RoundedBoxGeometry(length+.28, .38, depth+.69, 14, .171);
    const p = geo.attributes.position;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i), u=2*x/(length+.28), v=2*z/(depth+.69);
      const brim=Math.pow(Math.max(0,side*u),5);
      const edge=.07*Math.sin(z*5.2+seed)+.04*noise.noise(z*4.+seed,side);
      const hand=.094*noise.noise3d(2.45*x+seed,3*y,1.9*z)+.032*Math.sin(4*x+6*z+seed)+.019*noise.noise(7.6*x+seed,7.0*z);
      p.setXYZ(i,x+side*brim*edge, y+.247+hand-brim*(.061+contour*.05+edge*.52),z+.038*noise.noise(5*x+seed,3*z));
    }
    // RoundedBoxGeometry has split triangles; blend vertex normals by position after shaping the snow.
    geo.computeVertexNormals();
    const n=geo.attributes.normal, sums=new Map(), keys=[];
    for (let i=0;i<p.count;i++) {
      const key=[p.getX(i),p.getY(i),p.getZ(i)].map(q=>q.toFixed(4)).join(',');
      keys.push(key);
      if (!sums.has(key)) sums.set(key,new THREE.Vector3());
      sums.get(key).add(new THREE.Vector3(n.getX(i),n.getY(i),n.getZ(i)));
    }
    for (let i=0;i<n.count;i++) {
      const normal=sums.get(keys[i]).normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);
    }
    sculpt(geo,palette.snow,board);
    for (const z of [-depth/2-.25,depth/2+.25]) {
      const fascia = bar(board,palette.trim,0,.006,z,length+.125,.18,.17,.071);
      fascia.rotation.y=side*.018;
    }
    for (let i=0; i<4; i++) {
      if (random()<.30) continue;
      const z=(random()-.5)*(depth+.25);
      pinch(board,palette.snow,side*(length*.53+.025),.066,z,.086+random()*.09,.10+random()*.10,.09+random()*.13,-side*.25);
    }
  }
  pinch(parent,palette.snow, .002,wall+slope+.225,0,.27,.16,depth*.5+.32,.06);
}

function windowPane(parent, x, y, z, scale = 1) {
  const unit = groupAt(parent, x, y, z);
  unit.scale.setScalar(scale);
  bar(unit, palette.beam, 0, 0, 0, 0.92, 1.04, 0.145, 0.069, 3);
  const amber = new THREE.MeshStandardMaterial({ color: '#ffba56', emissive: '#ff951f', emissiveIntensity: 1.25, roughness: 0.54 });
  const warm = new THREE.MeshStandardMaterial({ color: '#ffc768', emissive: '#ffab38', emissiveIntensity: 1.62, roughness: 0.58 });
  const frame = palette.trim;
  for (const ix of [-1, 1]) for (const iy of [-1, 1]) {
    const pane = bar(unit, ix === iy ? warm : amber, ix * 0.175, iy * 0.204, 0.095, 0.335, 0.389, 0.055, 0.023);
    pane.castShadow = false;
  }
  bar(unit, frame, 0, 0, 0.138, 0.77, 0.08, 0.075, 0.026);
  bar(unit, frame, 0, 0, 0.139, 0.074, 0.94, 0.075, 0.025);
  bar(unit, frame, 0, -0.50, 0.115, 1.02, 0.124, 0.32, 0.049);
  pinch(unit, palette.snow, -0.03, -0.43, 0.15, 0.52, 0.066, 0.181, -0.029);
  const glow = new THREE.PointLight('#ffab4c', 4.7, 3.3, 2);
  glow.position.set(0, -0.02, 0.44);
  unit.add(glow);
  return { glow, amber, warm };
}

export function lantern(parent, x, y, z, factor = 1) {
  const group = groupAt(parent, x, y, z);
  group.scale.setScalar(factor);
  const light = new THREE.MeshStandardMaterial({ color: '#ffba5a', emissive: '#ff9a2d', emissiveIntensity: 1.65, roughness: 0.58 });
  pinch(group, light, 0, 0.20, 0, 0.131, 0.20, 0.131);
  pinch(group, palette.beam, 0, 0.38, 0, 0.185, 0.071, 0.185);
  pinch(group, palette.beam, 0, 0.01, 0, 0.177, 0.048, 0.177);
  for (const i of [-1, 1]) for (const j of [-1, 1]) stroke(group, palette.beam,
    [i * 0.092, 0.036, j * 0.092], [i * 0.098, 0.36, j * 0.098], 0.018);
  const bulb = new THREE.PointLight('#ffad55', 4.2 * factor, 3.8, 2);
  bulb.position.y = 0.26;
  group.add(bulb);
  return bulb;
}

export function cabin(parent, options) {
  const { x, z, yaw = 0, size = 1, wood, door, roofColor, seed,
    width = 3.38, depth = 2.37, wall = 2.23, slope = 1.24, wreath = '#9d4132', style = 0 } = options;
  const home = groupAt(parent, x, 0, z, yaw);
  home.scale.setScalar(size);
  const random = randomSource(seed);
  const woodMats = wood.map(value => clay(value,.92,1.21,1));
  const doorMats = door.map(value => clay(value,.92,1.38,2));
  bar(home,woodMats[0],0,wall/2+.09,-depth*.38,width-.20,wall+.09,depth*.24,.11);
  for (let i = 0; i < 9; i++) {
    const y = 0.19 + i * (wall - .25) / 8;
    const tone = woodMats[i % woodMats.length];
    for (const sign of [-1, 1]) {
      const jitter=(random()-.5)*.045;
      if(sign===1 && y<1.86) {
        for(const [a,b] of [[-width/2-.085,-1.15],[-.10,width/2+.085]]) {
          const rail=bar(home,tone,(a+b)/2,y,depth/2,b-a,.26,.27,.101);
          rail.rotation.z=jitter*.3;
        }
      } else {
        const rail=bar(home,tone,0,y,sign*depth/2,width+.17,.26,.27,.101);
        rail.rotation.z=jitter*.5;
      }
      for (const end of [-1, 1]) {
        const cap = pinch(home, palette.end, end * (width / 2 + 0.078), y, sign * depth / 2, 0.063, 0.099, 0.112);
        cap.rotation.x = i * 0.5;
      }
      const side = bar(home, tone, sign * width / 2, y + 0.097, 0, 0.242, 0.248, depth + 0.18, 0.094, 3);
      side.rotation.x = (random() - 0.5) * 0.024;
    }
  }
  for (let i = 0; i < 5; i++) {
    const y = wall + 0.065 + i * slope * .168;
    for (const sign of [-1, 1]) bar(home, woodMats[(i + 1) % woodMats.length], 0, y,
      sign * depth / 2 - 0.04, width * (1 - (y - wall) / slope), 0.243, 0.21, 0.082, 3);
  }
  roof(home, width, depth, wall, slope, roofColor, seed, style);
  const brick = [clay('#846061'), clay('#654a55'), clay('#976e65')];
  const chimneyX=style===1 ? -.90 : .73, chimneyY=wall+slope-.65, chimneyZ=style===2 ? -.78 : -.44;
  const chimney=groupAt(home,chimneyX,chimneyY,chimneyZ,.08*style);
  chimney.rotation.z=.057*(style-1);
  for (let i = 0; i < 5; i++) bar(chimney,brick[(i+style)%3],(i%2-.4)*.045,i*.178,0,.54,.208,.51,.089);
  bar(chimney,brick[1],.02,.855,0,.66,.17,.61,.078);
  pinch(chimney,palette.snow,-.026,.961,.021,.36,.107,.33,.033);
  const front = depth / 2 + 0.15;
  const window = windowPane(home, width*.257, 1.18 + style*.075, front, style === 2 ? .76 : .95);
  const sideWindow = groupAt(home, width / 2 + 0.11, 0, -0.08, Math.PI / 2);
  const sideGlow = windowPane(sideWindow, 0, 1.25, 0, 0.83);
  for(const x of [-1.20,-.057]) bar(home,palette.beam,x,.94,front,.165,1.86,.24,.069);
  bar(home,palette.beam,-.63,1.78,front,1.29,.165,.24,.071);
  const vestibule=clay('#46332e',.91,1.1);
  bar(home,vestibule,-.61,.87,front-.94,1.57,1.85,.23,.092);
  bar(home,palette.grain,-.61,.135,front-.53,1.27,.17,1.05,.07);
  const thresholdLight=new THREE.PointLight('#ffac5a',1.9,2.1,2);
  thresholdLight.position.set(-.69,1.37,front-.43);
  home.add(thresholdLight);
  const leaf=groupAt(home,-1.132,0,front+.028);
  for(let i=0;i<5;i++) {
    const distance=Math.abs(i-2)/2;
    bar(leaf,doorMats[i%doorMats.length],.108+i*.199,.94-distance*.028,
      .032,.215,1.57-distance*.056,.143,.062);
  }
  for(const y of [.39,1.42]) bar(leaf,doorMats.at(-1),.51,y,.102,.96,.132,.083,.035);
  const handle=pinch(leaf,clay('#b8823f',.85),.857,.91,.137,.063,.061,.063);
  const step = clay('#73808c', 0.93, 1.34);
  bar(home, step, -0.62, 0.095, front + 0.31, 1.42, 0.21, 0.79, 0.085, 4);
  bar(home, palette.snow, -0.64, 0.19, front + 0.42, 1.36, 0.084, 0.55, 0.03);
  for (let i=0;i<11;i++) {
    const angle=i*Math.PI*2/11;
    pinch(leaf,palette.pine[i%4],.48+.173*Math.cos(angle),1.25+.174*Math.sin(angle),.156,
      .084,.045,.043,angle+Math.PI/2,false);
  }
  const ribbon=clay(wreath,.91,1.8);
  for(const i of [-1,1]) {
    pinch(leaf,ribbon,.48+i*.072,1.14,.172,.087,.042,.041,i*.45);
    pinch(leaf,ribbon,.48+i*.043,1.075,.175,.028,.081,.026,-i*.31);
  }
  pinch(leaf,ribbon,.48,1.13,.194,.048,.042,.04);
  if (style===1) {
    const awning=bar(home,palette.pine[1],width*.26,1.91,front+.28,1.04,.103,.57,.041);
    awning.rotation.x=.16;
    pinch(home,palette.snow,width*.26,1.97,front+.292,.58,.082,.30,.034);
  }
  if (style===2) {
    for (const side of [-1,1]) {
      const shutter=bar(home,doorMats[2],width*.257+side*.43,1.31,front+.04,.24,.75,.128,.052);
      shutter.rotation.y=-side*.15;
      for (let j=0;j<4;j++) bar(shutter,doorMats[0],0,(j-1.5)*.157,.072,.216,.046,.036,.016);
    }
  }
  const lamp = lantern(home, -1.46, 1.20, front + 0.175, 0.86);
  for (const sign of [-1, 1]) for (let i = 0; i < 4; i++) pinch(home, palette.snow,
    sign * (1.64 + 0.12 * random()), 0.04, -1.03 + i * 0.69,
      0.22 + 0.15 * random(), 0.11 + 0.06 * random(), 0.33, 0, false);
  return { home, lamp, glow:[window.glow,sideGlow.glow], leaf, handle, front };
}

export function fence(parent, a, b, posts, seed = 10) {
  const random = randomSource(seed);
  const [x0, z0] = a, [x1, z1] = b;
  const length = Math.hypot(x1 - x0, z1 - z0);
  const root = groupAt(parent, x0, 0, z0, -Math.atan2(z1 - z0, x1 - x0));
  for (let i = 0; i < posts; i++) {
    const x = length * i / (posts - 1), height = 0.73 + 0.13 * random();
    const post = groupAt(root, x, 0, random() * 0.07, random() * 0.15);
    post.rotation.z = (random() - 0.5) * 0.10;
    bar(post, i % 3 ? palette.grain : palette.trim, 0, height / 2, 0, 0.183, height, 0.18, 0.051, 3);
    pinch(post, palette.snow, 0.01, height + 0.003, 0.003, 0.113, 0.069, 0.106, 0, false);
    if (i === posts - 1) continue;
    const span = length / (posts - 1);
    for (const y of [0.26, 0.53]) {
      const rail = bar(root, palette.bark, x + span / 2, y + 0.01 * i, 0.061, span, 0.127, 0.11, 0.042);
      rail.rotation.z = (random() - 0.5) * 0.09;
      pinch(root, palette.snow, x + span / 2, y + 0.072 + 0.01 * i, 0.076, span * 0.46, 0.035, 0.068, rail.rotation.z, false);
    }
  }
}

export function radish(parent, scale = 1) {
  const root = groupAt(parent);
  root.scale.setScalar(scale);
  const white = clay('#f5e9d2', 0.82, 1.6), rootTip = clay('#e6d5b7', 0.88, 1.8);
  const profile = [[0,-.48],[.039,-.443],[.092,-.364],[.145,-.28],[.203,-.175],[.25,-.054],
    [.272,.075],[.247,.162],[.190,.23],[.093,.263],[0,.266]];
  const contour = new THREE.SplineCurve(profile.map(p => new THREE.Vector2(...p)));
  const bulb = new THREE.LatheGeometry(contour.getPoints(45).map(p => new THREE.Vector2(Math.max(0,p.x),p.y)), 52);
  const coords = bulb.attributes.position;
  for (let i = 0; i < coords.count; i++) {
    const [x, y, z] = [coords.getX(i), coords.getY(i), coords.getZ(i)];
    const az = Math.atan2(z, x);
    const marks = .024 * noise.noise3d(x*14., y*11., z*14.);
    const shape = 1 + .052*Math.cos(3*az+y*6) + .019*Math.sin(5*az) + marks;
    coords.setXYZ(i,x*shape + .11*Math.pow(Math.max(0,-y/.48),2), y+.031*Math.cos(3*az)*Math.hypot(x,z),z*shape);
  }
  bulb.computeVertexNormals();
  sculpt(bulb, white, root);
  stroke(root, rootTip, [.104,-.462,0], [.143,-.512,.014], .026, .012, 12);
  stroke(root, rootTip, [.141,-.509,.014], [.198,-.541,.020], .013, .003, 10);
  const greens=['#597049','#667d4d','#506c50','#748b55','#5e794a'].map(c=>clay(c,.90,2.5));
  const vein = clay('#88a253', 0.82, 4);
  for (let i = 0; i < 6; i++) {
    const turn = i * 2.39;
    const leaf = groupAt(root, 0, 0.20, 0, turn);
    const length = .39 + (i * 13 % 7) * .038;
    const width = .09 + (i % 4) * .014;
    const tip = i % 3 === 0 ? .17 : .33;
    const bladeY = v => length * (Math.sin(v * 1.9) - tip * v ** 4);
    const bladeZ = v => .03 + v ** 1.48 * length * (.69 + (i % 3) * .31);
    const geo = new THREE.PlaneGeometry(1, 1, 14, 24);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let p = 0; p < pos.count; p++) {
      const v = uv.getY(p), u = (uv.getX(p) - 0.5) * 2;
      const outline = Math.sin(Math.PI * v) ** 0.76 * (0.87 + 0.17 * Math.sin(v * 25 + (u > 0 ? 0.4 : 1.2)));
      const twist = u * width * Math.sin(4*v+i)*.61*outline;
      pos.setXYZ(p,u*width*outline+.073*Math.sin(v*2.5+i)*v,bladeY(v)+twist,bladeZ(v)+.047*u*u*outline);
    }
    const skin=geo.clone();
    const opposite=skin.attributes.position;
    for(let p=0;p<pos.count;p++) {
      const v=uv.getY(p), u=(uv.getX(p)-.5)*2;
      const dough=.019*Math.sin(Math.PI*v)*(1-Math.abs(u)**1.8);
      opposite.setZ(p,pos.getZ(p)+dough*.76);
      pos.setZ(p,pos.getZ(p)-dough*.39);
    }
    const indices=skin.index.array;
    for(let q=0;q<indices.length;q+=3) [indices[q+1],indices[q+2]]=[indices[q+2],indices[q+1]];
    geo.computeVertexNormals();
    skin.computeVertexNormals();
    sculpt(geo,greens[i%greens.length],leaf);
    sculpt(skin,greens[i%greens.length],leaf);
    for (let n = 1; n < 7; n++) {
      const a = (n - 1) / 6, b = n / 6;
      stroke(leaf, vein, [.073*Math.sin(a*2.5+i)*a,bladeY(a)+.007,bladeZ(a)+.016*Math.sin(a*Math.PI)],
        [.073*Math.sin(b*2.5+i)*b,bladeY(b)+.007,bladeZ(b)+.016*Math.sin(b*Math.PI)], .010 - n*.00125, .009 - n*.00125, 8);
    }
  }
  return root;
}

export function woodenCrate(parent, x, z, scale = 1) {
  const crate = groupAt(parent, x, 0.014, z, 0.15);
  crate.scale.setScalar(scale);
  bar(crate, palette.beam, 0, 0.11, 0, 0.76, 0.18, 0.61, 0.049);
  for (const sign of [-1, 1]) for (const y of [0.26, 0.43]) {
    bar(crate, palette.trim, 0, y, sign * 0.285, 0.80, 0.14, 0.083, 0.036);
    bar(crate, palette.grain, sign * 0.379, y, 0, 0.086, 0.14, 0.57, 0.035);
  }
  for (const x of [-0.334, 0.334]) for (const z of [-0.255, 0.255]) {
    bar(crate, palette.grain, x, 0.28, z, 0.10, 0.56, 0.11, 0.037);
  }
  return crate;
}

export function table(parent, x, z) {
  const base = groupAt(parent, x, 0, z, -0.13);
  for (const cx of [-0.48, 0.48]) for (const cz of [-0.29, 0.29]) stroke(base, palette.beam,
    [cx * 1.12, 0, cz * 1.16], [cx, 0.68, cz], 0.069, 0.082);
  for (let i = 0; i < 4; i++) bar(base, i % 2 ? palette.trim : palette.end, 0, 0.73, (i - 1.5) * 0.21,
    1.25, 0.135, 0.219, 0.052, 3);
  return base;
}

export function saucer(parent, x, y, z, color) {
  const dish = groupAt(parent, x, y, z);
  const surface = clay(color, 0.67, 2);
  pinch(dish, surface, 0, 0.021, 0, 0.195, 0.033, 0.195);
  const ring = sculpt(new THREE.TorusGeometry(0.154, 0.031, 9, 32), surface, dish, 0, 0.048, 0);
  ring.rotation.x = Math.PI / 2;
  return dish;
}

export function snowHeight(x, z) {
  const edge = THREE.MathUtils.smoothstep(Math.max(Math.abs(x)*.81, -z, .75*z), 5.0, 13.7);
  const hills = .52 + .66*noise.noise(x*.095,z*.10) + .44*Math.sin(z*.29+.2)*Math.sin(x*.21);
  return .012*noise.noise(x*.72,z*.68) + edge*(.31+Math.max(.07,hills));
}

function footprintMarks(routes) {
  const random = randomSource(4981);
  const grid = new Map();
  for (const path of routes) {
    let distance=0, index=0;
    for (let k=1;k<path.length;k++) {
      const [ax,az]=path[k-1], [bx,bz]=path[k];
      const length=Math.hypot(bx-ax,bz-az);
      const ux=(bx-ax)/length, uz=(bz-az)/length;
      for (;distance<length;distance+=.40+.065*random()) {
        index++;
        const side=(index%2 ? -1 : 1)*(.084+.028*random());
        const x=ax+distance*ux+side*uz, z=az+distance*uz-side*ux;
        const key=Math.floor(x)+','+Math.floor(z);
        if (!grid.has(key)) grid.set(key,[]);
        grid.get(key).push({ x,z,ux,uz, size:.88+.22*random(), depth:.024+.018*random() });
      }
      distance-=length;
    }
  }
  return (x,z) => {
    const gx=Math.floor(x), gz=Math.floor(z);
    let offset=0;
    for (let row=-1;row<=1;row++) for (let col=-1;col<=1;col++) {
      for (const print of grid.get((gx+col)+','+(gz+row)) ?? []) {
        const dx=x-print.x, dz=z-print.z;
        if (Math.abs(dx)>.24 || Math.abs(dz)>.24) continue;
        const along=(dx*print.ux+dz*print.uz)/(.151*print.size);
        const across=(dx*print.uz-dz*print.ux)/((.091+.015*along)*print.size);
        const r=Math.hypot(along,across);
        if (r>1.24) continue;
        offset += .012*Math.exp(-49*(r-.93)**2) - print.depth*(1-THREE.MathUtils.smoothstep(r,.23,.97));
      }
    }
    return offset;
  };
}

export function winterBase(scene, routes = []) {
  const base = groupAt(scene);
  const marks = footprintMarks(routes);
  const covers = [
    [0,0,34,24,480,344],[-32.5,0,31,24,38,36],[32.5,0,31,24,38,36],
    [0,-33,96,42,115,60],[0,33,96,42,115,60],
  ];
  for (const [x,z,w,h,sx,sz] of covers) {
    const geometry = new THREE.PlaneGeometry(w,h,sx,sz);
    geometry.rotateX(-Math.PI/2);
    geometry.translate(x,0,z);
    const p=geometry.attributes.position;
    const colors=new Float32Array(p.count*3);
    for (let i=0;i<p.count;i++) {
      const X=p.getX(i), Z=p.getZ(i), imprint=sx>200 ? marks(X,Z) : 0;
      p.setY(i,snowHeight(X,Z)+imprint);
      // Packed snow in the actual depression is slightly denser.
      const compaction=1+Math.min(0,imprint)*2.45;
      colors.set([compaction*.999,compaction,compaction],i*3);
    }
    geometry.computeVertexNormals();
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const snow=clay('#d1e4f6',.92,.71);
    snow.vertexColors=true;
    const surface=sculpt(geometry,snow,base);
    surface.castShadow=false;
  }
  return base;
}

export function pineBough(parent, seed) {
  const bough=groupAt(parent);
  const r=randomSource(seed);
  for (let i=0; i<7; i++) {
    const x=(i-3)*.167, y=-.05+i*.037, z=(r()-.5)*.26;
    const shoot=groupAt(bough,x,y,z,.60*r());
    shoot.rotation.z=-.50+i*.17;
    pinch(shoot,palette.pine[i%4],0,0,0,.17,.165,.39,-.1);
    pinch(shoot,palette.snow,-.016,.123,-.021,.165,.112,.39,.11);
  }
  return bough;
}

export function winterScenery(scene) {
  const storm=clay('#b0b9c0',.92,.53);
  const cloud=clay('#d0d4d1',.92,.52);
  const random=randomSource(1470);
  for(const [x,y,z,span] of [[-16,7.9,-24,4.7],[-7,8.8,-25,5.4],[3.7,9.8,-29,6.2],[14,8.2,-24,5.8]]) {
    const bank=groupAt(scene,x,y,z);
    for(let i=0;i<15;i++) {
      const along=i/14-.5;
      const above=.36*Math.sin((along+.5)*Math.PI)+random()*.24;
      const tuft=pinch(bank,i%4 ? cloud : storm,span*along,above,(random()-.5)*.38,
        .46+random()*.47,.23+random()*.48,.37+random()*.24,(random()-.5)*.42);
      tuft.castShadow=false;
    }
  }
  const stone=[clay('#85827c',.92,1.22),clay('#a39b8c',.92,1.15),clay('#777d7b',.92,.92)];
  const sprig=[clay('#75837a',.91,1.3),clay('#a19773',.92,1.23)];
  for(const [x,z] of [[-6.10,.25],[-7.42,3.73],[-5.87,3.70],[-2.02,2.52],[1.39,-1.72],[3.76,-2.86],[5.47,-1.93],[7.87,-.79],[-3.34,-.61],[8.59,-2.54],[-7.95,-1.13]]) {
    const drift=groupAt(scene,x,snowHeight(x,z),z,random()*5);
    for(let i=0;i<4;i++) {
      const size=.09+random()*.16, dx=(random()-.5)*.64, dz=(random()-.5)*.40;
      pinch(drift,stone[i%3],dx,.013+i*.004,dz,size,size*.64,size*.70,(random()-.5)*.44);
      if(i%2===0) pinch(drift,palette.snow,dx+.017,size*.55,dz-.013,size*.96,size*.27,size*.71,.13);
    }
    for(let i=0;i<3;i++) {
      const angle=random()*6.28, lean=.11+random()*.09, y=.13+random()*.15;
      stroke(drift,sprig[i%2],[.09,.022,.13],[.09+Math.sin(angle)*lean,y,.13+Math.cos(angle)*lean],.014,.004,8);
    }
  }
}

export function garden(parent, x, z) {
  const garden = groupAt(parent, x, 0, z, -0.17);
  const earth = clay('#7a5956', 0.95, 1.22);
  const twig = clay('#a28a70', 0.94, 1.5);
  const random = randomSource(98);
  pinch(garden, earth, 0, 0.04, 0, 1.47, 0.10, 0.81);
  for (let i = 0; i < 16; i++) {
    const angle = i * (Math.PI * 2 / 16);
    pinch(garden, palette.snow, Math.cos(angle) * 1.35, 0.033, Math.sin(angle) * 0.72,
      0.28 + random() * 0.14, 0.082 + 0.05 * random(), 0.19 + random() * 0.14, 0, false);
  }
  for (let i = 0; i < 12; i++) {
    const x = (random() - 0.5) * 2.25, z = (random() - 0.5) * 0.89;
    pinch(garden, i % 2 ? earth : twig, x, 0.122, z, 0.085, 0.029, 0.048, random(), false);
  }
  return garden;
}
