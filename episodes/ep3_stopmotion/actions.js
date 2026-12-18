import * as THREE from 'three';
import { smooth } from '../../shared_stopmotion/studio.js';
import { chairSeatY, diningFloorY, diningSeats } from '../../shared_stopmotion/clay-room.js';
import { snowHeight } from '../../shared_stopmotion/miniatures.js';

const mix=THREE.MathUtils.lerp;
const local=new THREE.Vector3();

export function porchHeight(houses,x,z,soft=false) {
  const snow=snowHeight(x,z);
  for(const {home,front} of houses) {
    if(Math.hypot(home.position.x-x,home.position.z-z)>3.12) continue;
    home.worldToLocal(local.set(x,home.position.y,z));
    const lateral=Math.abs(local.x+.63);
    const forward=local.z-front;
    const onStep=soft ? (1-smooth(.58,.81,lateral))*smooth(.01,.14,forward)*(1-smooth(.63,.81,forward))
      : Number(lateral<.66 && forward>.06 && forward<.701);
    if(onStep>0) return mix(snow,home.position.y+.227*home.scale.y,onStep);
  }
  return snow;
}

export function plantedSteps(sample,time,yaw,amount,rate=.96) {
  const center=sample(time);
  const stance=.65;
  const cosine=Math.cos(yaw), sine=Math.sin(yaw);
  return [0,.5].map(shift => {
    const phase=THREE.MathUtils.euclideanModulo(time*rate+shift,1);
    const stamp=time+(stance*.5-phase)/rate;
    const prior=sample(stamp) ?? center, after=sample(stamp+1/rate) ?? center;
    const release=smooth(stance,1,phase);
    const dx=mix(prior.x,after.x,release)-center.x, dz=mix(prior.z,after.z,release)-center.z;
    const reach=Math.min(1,.264/Math.max(.264,Math.hypot(dx,dz)));
    const stepLength=Math.min(1,Math.hypot(after.x-prior.x,after.z-prior.z)/.39);
    const swing=phase<stance ? 0 : Math.sin(Math.PI*(phase-stance)/(1-stance))**1.4;
    return { x:(cosine*dx-sine*dz)*reach*amount, z:(sine*dx+cosine*dz)*reach*amount,
      y:.084*swing*stepLength*amount };
  });
}

const chairTiming={
  rabbit:{ start:164.4,reached:165.42,lined:165.76,end:166.61,dx:-.64,dz:.45,facing:7 },
  goat:{ start:164.59,reached:165.87,lined:166.44,end:167.44,dx:-.75,dz:.56,facing:33 },
  deer:{ start:164.90,reached:166.36,lined:166.98,end:168.02,dx:.78,dz:.52,facing:-29 },
};

export function dinnerBlocking(id,time) {
  const mark=diningSeats[id], timing=chairTiming[id];
  const approach=smooth(timing.start,timing.reached,time);
  const align=smooth(timing.reached,timing.lined,time);
  const sitIn=smooth(timing.lined+.11,timing.end,time);
  const sit=THREE.MathUtils.clamp(sitIn+.022*Math.sin(sitIn*Math.PI*2)*smooth(.17,.75,sitIn),0,1);
  const settle=Math.sin(Math.PI*sit);
  return {
    x:mark.x+timing.dx*(1-approach), z:mark.z+mix(timing.dz,.384,approach)*(1-sit), y:diningFloorY+.004,
    turn:mix(id==='deer' ? -52 : 52,timing.facing,smooth(timing.start+.27,timing.lined-.10,time)),
    walk:smooth(timing.start,timing.start+.16,time)*(1-smooth(timing.lined-.18,timing.lined,time)),
    lean:(id==='goat' ? .017 : -.013)*sit+.014*align*(1-sit),
    bend:.59*settle, sit, seat:chairSeatY-diningFloorY, seatYaw:mark.yaw, key:'supper',
  };
}

const doorBeats = {
  'goat-door': { home:1, actor:'rabbit', reach:62.88, contact:63.32, release:64.08, open:64.8, close:68.0, closed:69.1, side:1 },
  'goat-return': { home:1, actor:'goat', reach:79.15, contact:79.62, release:80.4, open:81.07, close:87.4, closed:89.2, side:-1 },
  'deer-door': { home:2, actor:'goat', reach:106.22, contact:106.67, release:107.32, open:108.17, close:112.02, closed:113.48, side:1 },
  'found-again': { home:0, actor:'rabbit', reach:148.57, contact:149.02, release:149.75, open:150.53, close:153.92, closed:154.7, side:1 },
};

export function cueDoor(blocking,shot,houses,time) {
  const cue=doorBeats[shot];
  for (const [index,house] of houses.entries()) {
    const opening=cue?.home===index ? smooth(cue.contact,cue.open,time)*(1-smooth(cue.close,cue.closed,time)) : 0;
    house.leaf.rotation.y=1.38*opening;
  }
  if(!cue || time<cue.reach || time>cue.release+.38) return;
  const role=blocking[cue.actor];
  if(!role) return;
  role.reach=smooth(cue.reach,cue.contact,time)*(1-smooth(cue.release,cue.release+.38,time));
  role.reachSide=cue.side;
  const house=houses[cue.home];
  const at=new THREE.Vector3();
  if(time>cue.release) {
    const swing=house.leaf.rotation.y;
    house.leaf.rotation.y=1.38*smooth(cue.contact,cue.open,cue.release);
    house.handle.getWorldPosition(at);
    house.leaf.rotation.y=swing;
  } else {
    house.handle.getWorldPosition(at);
  }
  // Put the palm on the near surface of the knob while the leaf swings inward.
  const knobOut=new THREE.Vector3(0,0,.055).applyAxisAngle(THREE.Object3D.DEFAULT_UP,
    house.home.rotation.y+house.leaf.rotation.y);
  role.hand=at.add(knobOut);
}
