import * as THREE from 'three';
import { clay, fallingSnow, randomSource } from './studio.js';
import { bar, groupAt, lantern, pinch, pine, radish, saucer, table } from './miniatures.js';

const walnut = clay('#62463c',.92,1.1,1);
const honey = clay('#ad7b56',.91,1.23,1);
const apricot = clay('#94684d',.92,1.1,1);
const linen = clay('#dabe90', .92, 1.55);
const sage = clay('#7b9172', .90, 1.4);

export const diningSeats = {
  goat: { x:-1.41,z:.08,yaw:.18 },
  rabbit: { x:.04,z:-.57,yaw:0 },
  deer: { x:1.40,z:.08,yaw:-.18 },
};
export const chairSeatY = .482;
export const diningFloorY = .065;

function hearth(room) {
  const stove = groupAt(room, -1.96, 0, -1.79, .05);
  const slate = ['#7d635d','#a17b67','#907672','#685657'].map(color => clay(color, .92, 1.6));
  bar(stove, slate[3], 0,.089,.15,1.95,.19,1.05,.08);
  bar(stove, clay('#2b211f',.92),0,.60,-.20,1.21,1.13,.21,.10);
  for (let i=0;i<4;i++) for (const side of [-1,1]) {
    const stone = bar(stove,slate[(i+2+(side+1))%4],side*(.73-i*.018),.24+i*.234,.021,.39,.252,.48,.098);
    stone.rotation.z=(i-1)*.04*side;
  }
  for (let j=0;j<9;j++) {
    const a=Math.PI*j/8;
    const stone=bar(stove,slate[(j+1)%4],Math.cos(a)*.64,.91+Math.sin(a)*.49,.012,.31,.33,.48,.109);
    stone.rotation.z=a-Math.PI/2;
  }
  bar(stove, walnut,0,1.52,.077,1.89,.154,.62,.065);
  const soot = new THREE.MeshStandardMaterial({color:'#703721',emissive:'#e74210',emissiveIntensity:.34,roughness:.91});
  for (let i=0;i<8;i++) pinch(stove,soot,(i-3.5)*.091,.202+(i%3)*.055,.23-(i%2)*.16,.14,.068,.151,i*.58);
  const flames = [];
  for (let i=0;i<6;i++) {
    const hot = new THREE.MeshStandardMaterial({color:'#ffb648',emissive:i%2 ? '#ff7817' : '#fa3b0d',emissiveIntensity:2.3,roughness:.88});
    const flame = pinch(stove,hot,(i-2.5)*.129,.347+(i%3)*.04,.155,.099,.21+(i%3)*.041,.083,(i-2.5)*.13);
    flames.push({ flame, height:flame.scale.y });
  }
  const lamp = new THREE.PointLight('#ffab65', 8.5, 6.4, 2);
  lamp.position.set(-.019,.56,.58);
  stove.add(lamp);
  lantern(stove, -.65, 1.62, .21, .50);
  for (const [i,color] of [[0,'#a76049'],[1,'#87a094'],[2,'#d4a061']]) {
    const jar=pinch(stove, clay(color,.89,1.8), .22+i*.174,1.65+i*.018,.17,.073,.101+i*.019,.073,-.1+i*.12);
    pinch(stove,linen,jar.position.x,jar.position.y+.096+i*.012,.17,.035,.026,.036);
  }
  return t => {
    const practical=Math.floor(t*12)/12;
    lamp.intensity=8.8+.58*Math.sin(practical*3.7)+.31*Math.sin(practical*7.9);
    for(const [i,{flame,height}] of flames.entries())
      flame.scale.y=height*(1+.07*Math.sin(practical*6.9+i*.83)+.025*Math.sin(practical*9.6-i));
  };
}

function timberShell(room) {
  const planks=['#ab785a','#9e6e54','#a4755e','#ad8067','#91634f'].map(c=>clay(c,.92,1.12,1));
  const random = randomSource(991);
  for (let i=0; i<21; i++) {
    const y=.095+i*.221, mat=planks[i%planks.length];
    if (i>=6 && i<=14) {
      bar(room,mat,-2.99,y,-2.35,6.07,.242,.25,.10);
      bar(room,mat,4.47,y,-2.35,3.38,.242,.25,.10);
    } else {
      const log=bar(room,mat,.09,y,-2.35,12.36,.242,.25,.10);
      log.rotation.z=(random()-.5)*.012;
    }
    const side=bar(room,mat,-5.86,y,.55,.22,.241,5.67,.101);
    side.rotation.x=(random()-.5)*.023;
  }
  for (let i=0;i<24;i++) {
    const plank=bar(room,planks[i%planks.length],(i-11.5)*.51,-.119,1.63,.523,.241,9.1,.085);
    plank.rotation.y=(random()-.5)*.022;
  }
  for (const x of [-5.70, .08, 3.06, 5.72]) bar(room,walnut,x,2.44,-2.16,.16,4.88,.23,.070);
  bar(room,walnut,.09,3.98,-2.12,12.08,.224,.28,.10);
  bar(room,walnut,.05,4.70,1.27,12.3,.35,7.34,.12);
  for(const x of [-4.1,-2.06,0,2.20,4.25]) bar(room,apricot,x,4.60,.89,.212,.23,6.50,.091);
}

function winterWindow(room) {
  const window = groupAt(room, 1.49, 2.31, -2.13);
  for(const i of [-1,1]) {
    bar(window,walnut,i*1.22,0,0,.23,2.16,.32,.103);
    bar(window,honey,0,i*1.013,-.012,2.65,.224,.363,.099);
  }
  bar(window,honey,0,0,-.045,.113,1.96,.19,.051);
  bar(window,honey,0,.021,-.044,2.40,.093,.19,.041);
  bar(window,apricot,0,-1.02,.133,2.70,.161,.553,.072);
  const dusk = new THREE.MeshBasicMaterial({ color:'#819fc7' });
  const snow = new THREE.MeshBasicMaterial({ color:'#849fbf' });
  const cold = new THREE.MeshBasicMaterial({ color:'#3b5b72' });
  const view=groupAt(room,1.55,0,-4.89);
  bar(view,dusk,0,2.17,-1.7,10.1,6.5,.20,.085).castShadow=false;
  pinch(view,snow,.2,.58,.24,5.5,.65,1.41,.06).castShadow=false;
  for (const [i,x,y,z,h] of [[0,-1.65,.65,-.25,2.55],[1,.06,.58,-.39,2.3],[2,1.37,.61,.03,2.67],[3,2.7,.59,-.3,2.13]]) {
    const tree=pine(view,x,z,h,i+19);
    tree.position.y=y;
    tree.traverse(obj=>{
      if (!obj.isMesh) return;
      obj.material=obj.material.color.g>.45 ? snow : cold;
      obj.castShadow=false;
    });
  }
  const curtain=clay('#af6056',.92,1.42);
  bar(window,walnut,.03,1.15,.17,2.86,.10,.16,.046);
  for (const side of [-1,1]) for(let pleat=0;pleat<4;pleat++) {
    const x=side*(.98+pleat*.084);
    pinch(window,curtain,x,.43-pleat*.025,.185,.102,.67+pleat*.077,.079,side*(.085+pleat*.036));
  }
  const cool = new THREE.PointLight('#8bb9ff',8.0,6,2);
  cool.position.set(0,.31,.54);
  window.add(cool);
}

export function rabbitDiningRoom() {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#58372e');
  timberShell(room);
  winterWindow(room);
  const animateFire = hearth(room);
  const animateSnow = fallingSnow(room,{count:72,seed:139,span:10});
  const exteriorSnow = room.children.at(-1);
  exteriorSnow.position.set(1.38, -.63, -7.36);
  const rug = clay('#925952',.92,1.36);
  pinch(room, rug, -.05,.014,.72,2.70,.031,1.60,.015);
  pinch(room, linen, -.05,.034,.72,2.54,.020,1.48,.015);
  pinch(room, rug, -.05,.045,.72,2.43,.016,1.38,.015);
  const dining = table(room,0,.87);
  dining.scale.set(1.54,1.17,1.22);
  for (const [x,z,color] of [[-.37,.13,'#658887'],[.34,.13,'#b16d5b'],[.003,-.22,'#889e73']]) {
    const dish = saucer(dining,x,.81,z,color);
    for(let i=0;i<3;i++) pinch(dish,linen,(i-1)*.058,.071+i*.012,(i%2)*.045-.024,.071,.025,.055,-.30+i*.27);
  }
  const mainDish=saucer(dining,-.007,.818,.047,'#e4bd84');
  const root=radish(mainDish,.48);
  root.position.set(.004,.130,-.036);
  root.rotation.set(.16,.37,-1.41);
  lantern(dining,.44,.825,-.225,.46);
  for (const {x,z,yaw} of Object.values(diningSeats)) {
    const stool=groupAt(room,x,diningFloorY,z,yaw);
    bar(stool,honey,0,chairSeatY-diningFloorY-.051,-.15,.68,.102,.365,.048);
    for(const x of [-.22,.22]) for (const z of [-.272,-.039]) {
      const leg=bar(stool,walnut,x,.19,z,.108,.376,.113,.047);
      leg.rotation.z=x*.38;
    }
    for(const x of [-.25,.25]) {
      const back=bar(stool,walnut,x,.59,-.29,.105,.48,.108,.045);
      back.rotation.x=-.10;
    }
    bar(stool,honey,0,.765,-.311,.65,.19,.14,.061).rotation.z=.022;
  }
  const hanging = groupAt(room, -.1, 3.08,.86);
  for(let i=0;i<11;i++) pinch(hanging,walnut,.024*Math.sin(i*.85),.36+i*.127,0,.034,.088,.034,.10*Math.cos(i));
  lantern(hanging,0,-.04,0,1.0);
  const light=new THREE.DirectionalLight('#ffe8d4',1.85);
  light.position.set(-3.8,6,4.5);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-7,right:7,bottom:-6,top:6,far:22});
  light.shadow.radius=4.3;
  light.shadow.intensity=.78;
  light.shadow.normalBias=.025;
  room.add(light,new THREE.HemisphereLight('#f2e0cd','#a7826d',1.03));
  const rim=new THREE.PointLight('#ffcf9d',3.65,5.5,2);
  rim.position.set(-.33,2.92,-1.15);
  room.add(rim);
  // A shelf of earthenware gives the open side of the room the same handmade scale as the hearth.
  bar(room,walnut,3.69,1.29,-1.86,1.15,.121,.54,.058);
  for (const [i,m] of [sage,linen,apricot].entries()) {
    pinch(room,m,3.34+i*.34,1.47+i*.033,-1.82,.104,.17+i*.022,.105,i*.08-.08);
    pinch(room,m,3.34+i*.34,1.63+i*.049,-1.82,.074,.066,.075,i*.04);
  }
  return { scene:room, animate(t,height) { animateFire(t); animateSnow(t,height); } };
}
