import * as THREE from 'three';
import { FILM_FPS, PUPPET_FPS, clay, fallingSnow, filmStudio, smooth, studioLights } from '../../shared_stopmotion/studio.js';
import { clayPuppet } from '../../shared_stopmotion/puppet.js';
import {
  cabin, fence, garden, groupAt, lantern, pinch, pine, pineBough, radish, snowHeight, winterBase, winterScenery, woodenCrate,
} from '../../shared_stopmotion/miniatures.js';
import { rabbitDiningRoom } from '../../shared_stopmotion/clay-room.js';
import { faceTracking, performance as expressionAt } from './performances.js';
import { cueDoor, dinnerBlocking, plantedSteps, porchHeight } from './actions.js';

const started = performance.now();
const query = new URLSearchParams(location.search);
const size = /^(\d+)x(\d+)$/.exec(query.get('size') ?? '');
const landscape = innerWidth >= innerHeight;
const width = size ? Number(size[1]) : landscape ? 1280 : 720;
const height = size ? Number(size[2]) : landscape ? 720 : 1280;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#9ebbd2');
scene.fog = new THREE.FogExp2('#a8c5dd', .024);
const studio = filmStudio({ scene, width, height });
const lighting = studioLights(scene);
const snow = fallingSnow(scene, { count: 515, span: 36 });
const dining = rabbitDiningRoom();
const foreground = pineBough(scene, 276);

const routes = [
  [[-4.89,-.14],[-4.64,.79],[-4.05,2.38],[-2.62,2.58],[-1.08,1.75],[.24,.55],[1.28,-1.19],[1.91,-3.49]],
  [[1.92,-3.60],[2.66,-3.03],[4.28,-2.29],[5.63,-1.55],[7.12,-1.67]],
  [[7.39,-1.73],[5.83,-.77],[3.29,.16],[.56,1.09],[-1.90,1.52],[-3.38,1.02],[-4.61,.22]],
];
winterBase(scene,routes);
winterScenery(scene);
const rabbitHome = cabin(scene, { x:-4.45,z:-2.25,yaw:.15,size:1.18,seed:8,width:3.59,depth:2.44,wall:2.22,slope:1.42,style:0,
  wood:['#986e52','#a97d5e','#90634d','#a27357'],roofColor:'#76574b',door:['#91564a','#965a47','#63423c'],wreath:'#a3534a' });
const goatHome = cabin(scene, { x:2.84,z:-5.37,yaw:-.19,size:1.11,seed:13,width:3.68,depth:2.6,wall:2.12,slope:.94,style:1,
  wood:['#a08063','#af8b69','#957359','#a48166'],roofColor:'#5a625a',door:['#657d6c','#758d74','#495d53'],wreath:'#b89359' });
const deerHome = cabin(scene, { x:7.85,z:-3.42,yaw:-.46,size:1.0,seed:23,width:2.83,depth:2.39,wall:2.36,slope:1.54,style:2,
  wood:['#957868','#a18473','#877063','#987d6e'],roofColor:'#545962',door:['#627782','#6e8290','#495860'],wreath:'#a27685' });
const cabins = [rabbitHome,goatHome,deerHome];
for(const {home} of cabins) home.position.y=snowHeight(home.position.x,home.position.z)-.023;

for (const [i,[x,z,h]] of [
  [-8.9,-2.4,3.4],[-9.2,-5.7,4.8],[-7.3,-6.7,3.4],[-5.6,-7.6,4.7],[-3.4,-7.6,4.2],[-.45,-8.7,5.3],
  [1.32,-9.1,3.3],[3.65,-8.9,4.6],[5.74,-7.6,4.1],[7.66,-7.8,4.7],[9.75,-6.7,3.68],[11.90,-3.79,4.29],
  [11.9,-.83,3.45],[12.8,3.2,3.4],[-8.6,1.03,2.58],[-8.48,4.09,2.78],[-7.08,5.91,2.14],
  [9.5,4.92,2.36],[-.47,-4.28,2.92],[5.7,-5.95,3.03],[-6.98,-2.34,3.04],
  [-13.8,-9.7,5.5],[-14.2,-14,4.5],[-10.9,-13.9,4.7],[-7.45,-15.8,6.5],[-4.93,-16.5,5.2],
  [-1.69,-15.6,6.9],[1.21,-17.7,6.1],[5.1,-16.5,5.3],[8.65,-14.8,6.5],[11.9,-12.8,6.1],[14.9,-10.49,5.4],
  [-19.8,-13.07,6.43],[15.3,-4.29,5.7],[-15.1,2.45,4.3],
].entries()) {
  const tree=pine(scene,x,z,h,i);
  tree.position.y=snowHeight(x,z)-.027;
}

fence(scene,[-8.52,1.44],[-6.39,1.95],5,20);
fence(scene,[-6.42,1.95],[-5.90,4.12],5,21);
fence(scene,[-3.62,4.32],[-2.20,3.90],4,45);
fence(scene,[-2.18,3.86],[-1.62,2.82],3,46);
fence(scene,[3.92,-3.58],[5.85,-2.78],5,27);
fence(scene,[8.02,-.97],[9.47,-1.82],4,29);
fence(scene,[9.47,-1.82],[10.1,-3.07],4,34);
fence(scene,[-1.30,-2.22],[.88,-3.28],5,22);

const patch = garden(scene, -4.38, 3.0);
const firstRadish = radish(patch, 0.79);
firstRadish.position.set(-0.44, 0.23, -0.012);
firstRadish.rotation.z = -0.17;
const otherRadish = radish(patch, .85);
otherRadish.position.set(0.45, 0.215, 0.107);
otherRadish.rotation.z = 0.218;
woodenCrate(scene, -5.61, 2.88, 0.82);
woodenCrate(scene, 3.60, -3.45, 0.75);
woodenCrate(scene, 7.98, -1.86, 0.89);
woodenCrate(scene, -5.9, -0.30, 0.63);
const pathLantern = lantern(scene, 5.90, 0.075, -1.30, 0.83);
const porchLantern = lantern(scene, -3.10, 0.075, -0.39, 1.11);
const poses = new URL('../../assets_library/cutouts/ep3_stopmotion/', import.meta.url);
const response = await fetch(new URL('./voice-envelope.json',import.meta.url));
if (!response.ok) throw new Error('Voice amplitude data is unavailable');
const voice = await response.json();
const rabbit = await clayPuppet(scene, new URL('ep3_tho_con/', poses), 2.17, faceTracking.rabbit);
const goat = await clayPuppet(scene, new URL('ep3_de_con/', poses), 1.90, faceTracking.goat);
const deer = await clayPuppet(scene, new URL('ep3_huou_con/', poses), 1.96, faceTracking.deer);
const prop = groupAt(scene);
const gift = radish(prop, .85);
const cabbage = groupAt(scene);
const cabbageGreens = ['#476548', '#7a8c5c', '#6c8254', '#899368'].map(c => clay(c, 0.92, 2.2));
for (let i = 0; i < 7; i++) {
  const angle = i * 2.4;
  pinch(cabbage, cabbageGreens[i % 4], Math.cos(angle) * 0.098, 0.13 + i * 0.024, Math.sin(angle) * 0.095,
    0.21 - i * 0.012, 0.13, 0.19 - i * 0.007, angle / 4);
}

const blue = new THREE.Color('#a3bfd7'), blueLate = new THREE.Color('#829ac1');
const tint = { day:[.93,.965,1.015], blue:[.83,.91,1.018], warm:[1.045,.961,.85] };
const lerp = THREE.MathUtils.lerp;
const v = (eye, target, fov, focus, blur = 1) => ({ eye, target, fov, focus, blur });

// Each ratio is blocked with its own position, aiming point and lens. The drift stays in world space.
const shots = [
  { id: 'arrival', at: 0, wide: v([9.6,8.8,16.2],[-.48,.73,-.6],40,[-2,1,1.0],.76), tall: v([2.7,8.8,13.1],[-3.29,1.02,.20],46,[-3,1,1],.8), travel: [-1.45,-.75,-.62] },
  { id: 'garden', at: 25, wide: v([4.6,7.36,15.2],[-.14,1.14,-1.45],42,[-4.0,1.1,2.4],.84), tall: v([-2.54,4.60,10.27],[-4.24,1.26,.20],44,[-4.2,1.1,2.55],.82), travel: [-.76,-.36,-.52] },
  { id: 'find', at: 36.5, wide: v([-0.9,2.88,7.55],[-4.25,.97,2.55],31,[-4.17,.9,2.93]), tall: v([-3.06,3.22,7.75],[-4.34,1.03,2.55],40,[-4.17,.94,2.76]), travel: [-.25,-.18,-.37] },
  { id: 'rabbit-carry', at: 46.8, wide: v([3.35,2.20,7.63],[.14,1.10,1.33],33,[.12,1.2,1.42]), tall: v([1.19,3.16,7.34],[.13,1.22,1.40],40,[.12,1.14,1.42]), travel: [.39,-.06,-.38] },
  { id: 'goat-door', at: 61.35, wide: v([5.37,3.48,4.88],[2.38,1.62,-2.57],34,[2.2,1.15,-1.8]), tall: v([4.26,3.16,3.35],[2.39,1.92,-2.61],45,[2.2,1.29,-1.8]), travel: [-.20,-.17,-.44] },
  { id: 'goat-return', at: 69.5, wide: v([5.66,3.22,4.25],[2.42,1.52,-2.58],32,[2.21,1.12,-1.78]), tall: v([4.02,3.19,3.31],[2.21,1.71,-2.31],41,[2.2,1.12,-1.77]), travel: [-.31,.09,-.32] },
  { id: 'goat-carry', at: 93.5, wide: v([9.81,2.82,5.22],[5.80,1.26,-1.75],34,[5.7,1.15,-1.86]), tall: v([7.54,3.52,4.33],[5.89,1.52,-1.87],43,[5.7,1.15,-1.86]), travel: [.31,-.20,-.36] },
  { id: 'deer-door', at: 104.7, wide: v([10.35,3.20,2.45],[7.04,1.48,-4.06],33,[6.85,1.02,-3.38]), tall: v([8.93,3.49,1.22],[6.94,1.52,-4.06],45,[6.85,1.04,-3.38]), travel: [-.18,-.13,-.34] },
  { id: 'deer-decides', at: 113.5, wide: v([9.63,2.96,2.62],[6.97,1.52,-4.07],32,[6.9,1.18,-3.5]), tall: v([8.31,3.12,1.22],[6.86,1.57,-3.97],42,[6.9,1.18,-3.5]), travel: [-.31,.09,-.43] },
  { id: 'deer-carry', at: 132.45, wide: v([1.4,2.57,7.80],[-1.79,1.04,.83],32,[-1.78,1.14,.83]), tall: v([.25,3.08,6.42],[-1.89,1.12,.8],43,[-1.78,1.07,.84]), travel: [-.41,-.12,-.42] },
  { id: 'rabbit-door', at: 135.55, wide: v([-8.52,2.97,5.94],[-4.56,1.57,-1.36],33,[-4.82,1.05,-.34]), tall: v([-6.44,3.08,4.50],[-4.42,1.51,-.98],43,[-4.65,1.04,-.13]), travel: [.20,-.19,-.32] },
  { id: 'found-again', at: 147.45, wide: v([-7.46,3.22,5.51],[-4.60,1.42,-1.12],32,[-4.83,1.13,-.45]), tall: v([-5.87,3.74,4.17],[-4.69,1.36,-.94],43,[-4.83,1.09,-.46]), travel: [.15,-.12,-.42] },
  { id: 'supper', at: 164.4, wide: v([2.13,2.91,6.72],[-.11,1.44,-.57],41,[0,1.12,.24],.74), tall: v([1.12,3.05,7.21],[-.04,1.63,-.27],49,[0,1.14,.24],.74), travel: [-.20,-.19,-.44] },
];

const setShift = {
  'goat-door':[.28,-1.57], 'goat-return':[.28,-1.57],
  'deer-door':[.38,1.67], 'deer-decides':[.41,1.67],
};
const pickShot = (t) => shots.findLastIndex(shot => shot.at <= t);
function cameraAt(t, index) {
  const shot = shots[index];
  const base = studio.vertical ? shot.tall : shot.wide;
  const fixed=['goat-door','goat-return','deer-door','rabbit-door','supper'].includes(shot.id);
  const k=fixed ? .24 : .58*smooth(shot.at,shots[index+1]?.at??179.8,t);
  const drift = base.eye.map((x, i) => x + shot.travel[i] * k);
  const target = base.target.map((x, i) => x + shot.travel[i] * k * 0.24);
  const focus = [...base.focus];
  if (setShift[shot.id]) {
    const [x,z]=setShift[shot.id];
    for(const p of [drift,target,focus]) { p[0]+=x; p[2]+=z; }
  }
  if (shot.id==='goat-door' && studio.vertical) target[0]-=.21;
  if (shot.id === 'rabbit-carry' || shot.id === 'goat-carry') {
    const hero = shot.id === 'rabbit-carry' ? 'rabbit' : 'goat';
    const cue = blocking(shot.id, t)[hero];
    const [x, z] = shot.id === 'rabbit-carry' ? [.2, 1.15] : [5.74, -1.83];
    drift[0] += (cue.x-x)*.57;
    drift[2] += (cue.z-z)*.53;
    target[0] += (cue.x-x)*.70;
    target[2] += (cue.z-z)*.66;
    focus[0] = cue.x;
    focus[2] = cue.z;
  }
  return { ...base, eye: drift, target, focus };
}

function blocking(id, t) {
  const line = (from, to, a, b) => lerp(from, to, smooth(a, b, t));
  const bob = (a, b) => smooth(a, a + 0.35, t) * (1 - smooth(b - 0.35, b, t));
  const pose = (x, z, turn, extra = {}) => ({ x, z, turn, key: id, ...extra });
  const walk = (x, z, turn, extra = {}) => pose(x, z, turn, { walk: 1, ...extra });
  const carry = (x, z, turn, extra = {}) => walk(x, z, turn, { grip: 1, ...extra });
  const porchGift = { x:-4.965, y:.534, z:-.265, roll:-.91 };
  switch (id) {
    case 'arrival': return { rabbit:pose(-4.56,-.37,18),goat:pose(2.15,-2.15,-15),deer:pose(6.52,-3.83,-30) };
    case 'garden': return { rabbit: walk(line(-4.96,-3.60,28.3,36.5),line(-.45,2.54,28.3,36.5),line(25,54,28.3,36.5),{walk:bob(28,36.7)}) };
    case 'find': {
      const pluck=smooth(44.57,45.64,t), taking=t>=44.14;
      return { rabbit:pose(-3.91,line(2.35,2.50,42.0,44.4),line(-20,-37,40,46.7),
        {bend:bob(41.70,46.25)*.88*(1-.77*pluck),talk:bob(38.4,44.4),grip:taking ? .72 : 0}),
        ...(taking ? {holder:'rabbit',fromGarden:pluck,handEngage:smooth(44.14,44.55,t)} : {}) };
    }
    case 'rabbit-carry': return { rabbit: carry(line(-3.24,1.68,46.8,61.35),line(2.40,-.52,48.8,61.35),line(29,47,50.3,58.8),{talk:bob(51,59.7)}), holder: 'rabbit' };
    case 'goat-door': return { rabbit: carry(line(1.62,1.78,61.35,63.18),line(-1.04,-1.65,61.35,63.18),line(40,60,61.35,63.31),{walk:bob(61.35,63.22),bend:bob(64.5,67.54)*.62,grip:t<67.27 ? 1 : 0}),
      gift:{x:2.18,y:.64,z:-1.89,roll:-.50}, ...(t<67.66 ? {holder:'rabbit',place:smooth(65.98,67.10,t),handEngage:1-smooth(67.17,67.66,t)} : {}) };
    case 'goat-return': return { goat: pose(line(3.12,2.13,78,79.45),line(-1.20,-1.61,78,79.45),line(-48,-12,79.6,85.2),{walk:bob(78,79.55),bend:bob(82.4,85.1)*.38,talk:bob(86.42,90.42)}),
      gift: {x:2.69,y:.66,z:-2.10,roll:-.26}, cabbage: t < 79 };
    case 'goat-carry': return { goat: carry(line(2.99,7.13,94.2,104.7),line(-3.13,-1.68,94.2,104.7),line(18,42,96.9,103.4),{talk:bob(94,100.95)}), holder: 'goat' };
    case 'deer-door': return { goat: pose(line(6.68,7.07,104.7,106.62),line(-2.63,-3.39,104.7,106.62),line(49,55,105.1,107.4),{walk:bob(104.7,106.6),bend:bob(107.7,112)*.57,grip:t<110.6 ? 1 : 0}),
      gift:{x:7.07,y:.69,z:-3.60,roll:.49}, ...(t<111.03 ? {holder:'goat',place:smooth(109.1,110.46,t),handEngage:1-smooth(110.55,111.03,t)} : {}) };
    case 'deer-decides': return { deer: pose(line(7.53,6.78,113.5,118),line(-2.7,-3.59,113.5,118),line(-38,-15,114.5,121),{walk:bob(113.5,118.1),talk:bob(123.42,132.42),bend:bob(116.7,120)*.54}),gift:{x:7.05,y:.68,z:-3.69,roll:.17} };
    case 'deer-carry': return { deer: carry(line(.02,-3.56,132.45,135.55),line(1.27,.36,132.45,135.55),line(-47,-75,132.45,135.55)), holder:'deer' };
    case 'rabbit-door': {
      const exiting = smooth(143.8,147.4,t);
      const deerCue = pose(line(-4.10,-4.51,135.55,139.6)+exiting*.79,line(.68,.38,135.55,139.6)+exiting*1.1,
        line(-33,-58,142.5,145.6),{walk:bob(135.55,139.8)+exiting*.8,bend:bob(139,143.65)*.98,grip:t < 142.25 ? 1 : 0});
      if (t < 141.05) return { deer:deerCue,holder:'deer' };
      if (t < 142.78) return { deer:deerCue,holder:'deer',gift:porchGift,place:smooth(141.05,142.24,t),handEngage:1-smooth(142.33,142.78,t) };
      return { deer:deerCue,gift:porchGift };
    }
    case 'found-again': return { rabbit:pose(line(-4.29,-4.94,147.45,149),line(.90,.30,147.45,149),line(-47,-24,149,155),{walk:bob(147.45,149),lean:-.031,talk:Math.max(bob(150.42,153.42),bob(154.42,157.42)),bend:bob(150.2,152.1)*.54}),gift:porchGift };
    case 'supper': return {
      rabbit:dinnerBlocking('rabbit',t), goat:dinnerBlocking('goat',t), deer:dinnerBlocking('deer',t), supper:true,
    };
    default: throw new Error(`Unknown storyboard shot ${id}`);
  }
}

function placeGift(state, view, t, shotId) {
  prop.visible = Boolean(state.gift || state.holder);
  if (!prop.visible) return;
  let mark=state.gift, yaw=state.gift?.yaw ?? .05;
  if(state.holder) {
    const carrier=state[state.holder];
    const doorCarry=shotId==='goat-door' || shotId==='deer-door';
    const side=state.holder==='deer' || doorCarry ? -1 : 1;
    const bodyFacing=Math.atan2(view.x-carrier.x,view.z-carrier.z);
    yaw=bodyFacing+THREE.MathUtils.clamp((carrier.turn ?? 0)*.004,-.22,.22);
    const phase=t*2*Math.PI*.96, weight=carrier.walk ?? 0;
    const offset=side*(.255+(doorCarry ? .06 : 0));
    const ahead=.338;
    const source={
      x:carrier.x+Math.sin(bodyFacing)*ahead+Math.cos(bodyFacing)*offset,
      y:carrier.y+(state.holder==='rabbit' ? .91 : .82)+Math.sin(2*phase)*weight*.012-(carrier.bend??0)*.14-(doorCarry ? .10 : 0),
      z:carrier.z+Math.cos(bodyFacing)*ahead-Math.sin(bodyFacing)*offset,
      roll:-side*.49+Math.sin(phase)*weight*.044,
    };
    mark=source;
    if (state.fromGarden!==undefined) {
      const initial=otherRadish.getWorldPosition(new THREE.Vector3());
      const pull=state.fromGarden;
      mark={ x:lerp(initial.x,source.x,pull),y:lerp(initial.y,source.y,pull),z:lerp(initial.z,source.z,pull),
        roll:lerp(otherRadish.rotation.z,source.roll,pull) };
      yaw=lerp(patch.rotation.y,yaw,pull);
    } else if (state.place!==undefined) {
      mark=Object.fromEntries(Object.keys(source).map(name=>[name,lerp(source[name],state.gift[name],state.place)]));
      yaw=lerp(yaw,state.gift.yaw??.05,state.place);
    }
    carrier.carrySide=side;
    carrier.carryWeight=state.handEngage ?? 1;
  }
  prop.position.set(mark.x,mark.y,mark.z);
  prop.rotation.y=yaw;
  gift.rotation.set(.085,.105,mark.roll);
  if(state.holder) {
    const carrier=state[state.holder];
    carrier.carryHand=gift.localToWorld(new THREE.Vector3(-carrier.carrySide*.186,-.095,.125));
  }
}

const warmPos = new THREE.PointLight('#ffc081', 10.0, 8, 2);
warmPos.position.set(-4.03, 2.74, 0.72);
scene.add(warmPos);
const palette = new THREE.Color();
function render(t) {
  t = THREE.MathUtils.clamp(t, 0, 179.96);
  const filmTime = Math.round(t * FILM_FPS) / FILM_FPS;
  const puppetTime = Math.floor(t * PUPPET_FPS + 1e-6) / PUPPET_FPS;
  const index = pickShot(filmTime);
  const active = shots[index];
  const camera = cameraAt(filmTime, index);
  const puppetCamera = cameraAt(puppetTime, index);
  const view = new THREE.Vector3(...puppetCamera.eye);
  const cue = blocking(active.id, puppetTime);
  if (setShift[active.id]) {
    const [x,z]=setShift[active.id];
    for (const k of ['rabbit','goat','deer','gift']) if(cue[k]) { cue[k].x+=x; cue[k].z+=z; }
  }
  const evening = smooth(90, 162, filmTime);
  const finale = cue.supper ? 1 : 0;
  const warm = finale || ['rabbit-door','found-again'].includes(active.id);
  const duskGrade = finale ? tint.warm : evening > .45 ? tint.blue : tint.day;
  const stage = finale ? dining.scene : scene;
  cueDoor(cue,active.id,cabins,puppetTime);
  const cast={rabbit,goat,deer};
  for (const id of Object.keys(cast)) {
    const role=cue[id];
    if(!role) continue;
    if(!finale) role.y=porchHeight(cabins,role.x,role.z,true)+.005;
    const yaw=Math.atan2(view.x-role.x,view.z-role.z);
    const sample=t=>blocking(active.id,t)[id];
    const before=sample(puppetTime-.10)??role,after=sample(puppetTime+.10)??role;
    const speed=Math.hypot(after.x-before.x,after.z-before.z)/.20;
    role.walk=(role.walk ?? 0)*smooth(.013,.13,speed);
    const pace=active.id==='deer-carry' ? 1.42 : .96;
    role.phase=puppetTime*pace;
    role.feet=plantedSteps(sample,puppetTime,yaw,role.walk,pace);
    if(!finale) for(const [i,foot] of role.feet.entries()) {
      const c=Math.cos(yaw),s=Math.sin(yaw),lateral=foot.x+(i===0?-.18:.18);
      const x=role.x+lateral*c+foot.z*s,z=role.z+foot.z*c-lateral*s;
      foot.y+=porchHeight(cabins,x,z)-role.y+.006;
    }
  }
  placeGift(cue,view,puppetTime,active.id);
  const signal=(voice.amplitude[Math.round(puppetTime*voice.fps)] ?? 0)/100;
  const vowel=smooth(.25,.94,signal);
  for (const [id,actor] of Object.entries(cast)) {
    if(actor.root.parent!==stage) stage.add(actor.root);
    const role=cue[id];
    actor.animate(role && {...role,tint:duskGrade,expression:expressionAt(id,active.id,puppetTime),voice:vowel},puppetTime,view);
  }
  const field = filmTime < 46.8;
  firstRadish.visible = field || filmTime > 69.5;
  otherRadish.visible = field && cue.fromGarden===undefined;
  cabbage.visible = !!cue.cabbage;
  if (cue.cabbage) cabbage.position.set(cue.goat.x - .36, .66, cue.goat.z + .35);
  palette.copy(blue).lerp(blueLate, evening);
  scene.fog.color.copy(palette);
  scene.background.copy(palette);
  lighting.key.intensity=lerp(2.57,1.96,evening);
  lighting.sky.intensity=lerp(1.28,1.13,evening);
  lighting.rim.intensity=lerp(.86,1.12,evening);
  warmPos.intensity=warm ? 4.1 : .42;
  porchLantern.intensity=1.27+evening*2.35;
  pathLantern.intensity=1.8+evening*1.65;
  for (const [i, house] of cabins.entries()) {
    for(const light of house.glow) light.intensity=2.23+evening*2.32+i*.045;
    house.lamp.intensity=1.84+evening*1.11;
  }
  if (finale) {
    dining.animate(filmTime,height);
  } else {
    snow(filmTime, height);
    const stageCamera=cameraAt(lerp(active.at,shots[index+1]?.at??179.8,.51),index);
    const direction=new THREE.Vector3().fromArray(stageCamera.target).sub(new THREE.Vector3().fromArray(stageCamera.eye)).normalize();
    const right = direction.clone().cross(new THREE.Vector3(0,1,0)).normalize();
    const up = right.clone().cross(direction);
    const dist=studio.vertical ? 2.53 : 2.20;
    const span = Math.tan(THREE.MathUtils.degToRad(camera.fov)*.5)*dist;
    const sign = ['garden','goat-door','rabbit-door'].includes(active.id) ? 1 : -1;
    const high = active.id==='garden' || active.id==='rabbit-door';
    foreground.position.fromArray(stageCamera.eye).addScaledVector(direction,dist)
      .addScaledVector(right,sign*span*width/height*(studio.vertical ? 1.31 : 1.11))
      .addScaledVector(up,span*(high ? .94 : -.96));
    foreground.rotation.set(high ? .58 : -.13, .64+sign*.3, sign*.62);
    foreground.scale.setScalar(studio.vertical ? .40 : .58);
  }
  studio.draw(camera, stage);
}

let time = 0;
let live = !query.has('capture');
const hook = {
  ready: false, hasHero: false, pieces: 0, buildMs: 0, frame: { w: width, h: height },
  restart() { time = 0; live = false; },
  step(seconds) { live = false; time += seconds; render(time); },
  seek(seconds) { live = false; time = seconds; render(time); },
};
window.__papercraft = window.__stopmotion = hook;
const initial = Number(query.get('t') ?? 0);
time = Number.isFinite(initial) ? initial : 0;
render(time);
scene.traverse(object => { if (object.isMesh) hook.pieces++; });
hook.buildMs = Math.round(performance.now() - started);
hook.ready = true;
if (live) {
  const baseline = performance.now() - time * 1000;
  let last = -1;
  const tick = (now) => {
    if (!live) return;
    const next = Math.floor(((now - baseline) / 1000) * FILM_FPS);
    if (next !== last) { render((next / FILM_FPS) % 179.96); last = next; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
