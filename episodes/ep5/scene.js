import * as THREE from 'three';
import { createHarness } from 'papercraft/harness.js';
import { polarCameraPos, smootherstep as ease, Spring } from 'papercraft/lib/paper-motion.js';
import { placeFocalOverlayCard } from 'papercraft/storybook-helpers.js';
import { read, group, loadPrints, workshop, ink } from './paper.js';
import { light,lens,moods,landscape,village,interior,effects } from './theme.js';
import { makeCast, dialogue } from './characters.js';

const [prints,timeline,srt,split,sounds] = await Promise.all([
  loadPrints(), read('./voice_timeline.json'),read('./subtitles_synced.srt','text'),
  read('./shorts_split.json'), read('./sfx_cue.json'), document.fonts.load('700 32px Baloo'),
]);
const speak=await dialogue(read,timeline);
const seconds=stamp=>stamp.replace(',','.').split(':').reduce((total,v)=>total*60+Number(v),0);
const lines=srt.trim().split(/\r?\n\s*\r?\n/).map(block=>{
  const [number,times,...text]=block.split(/\r?\n/);
  const [start,end]=times.split(' --> ').map(seconds);
  return {number:Number(number),start,end,text:text.join(' ')};
});
const beat=(n,f=0)=>THREE.MathUtils.lerp(lines[n-1].start,lines[n-1].end,f);
const sound=name=>sounds.find(c=>c.note===name).time;
const p1=new URLSearchParams(location.search).get('part')==='1';
const H=createHarness({bounds:{x0:-28,x1:28,z0:-29,z1:24},stock:'#fff7e7',ground:'#9eaf7c',
  view:{dist:27,pitch:46,target:[0,2,0],fov:28},light,lens,moods,roam:true,autoOpen:false});
const S=workshop(H,prints.art);
const woods=landscape(S,H.scene);
const house=village(S,woods.yard);
const hearth=interior(S,H,H.scene);
const cast=makeCast(S,H.scene,prints.shapes);
const fx=effects(S,H.scene);
const {sin,cos,PI}=Math;
const mix=THREE.MathUtils.lerp;
const slam=sound('door slams'),knock=sound('fox knocks');
const growl=sound('bear growls'),escape=sound('fox bolts through door');
const splitAt=split.end_sample/timeline.sample_rate;

function hangingCard(title,rows) {
  const root=group(H.scene),panel=group(root);
  const h=rows.length?2.32:1.18, w=7.5;
  for(const side of [-1,1]) S.rect(panel,.035,9,[side*2.64,-.34,-.16],'#c79762',{thickness:.018});
  S.round(panel,w+.11,h+.12,.42,[.032,-h-.093,-.087],'#4c837c');
  S.round(panel,w,h,.38,[0,-h,0],A=>{
    ink('#fff3ce','#f8dfad')(A);
    A.draw(g=>{
      g.lineWidth=.026;
      g.strokeStyle='#a97448';
      g.setLineDash([.082,.06]);
      g.beginPath();g.roundRect(-w*.5+.16,.16,w-.32,h-.32,.27);g.stroke();
      g.scale(1,-1);
      g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#30625f';
      g.font='700 .449px Baloo';
      g.fillText(title,0,-h+(rows.length ? .543 : h/2+.021),5.83);
      g.fillStyle='#53362c';
      g.font='700 .485px Baloo';
      rows.forEach((row,i)=>g.fillText(row,0,-h+1.18+.52*i,5.86));
    });
  },{pxPerUnit:145,thickness:.058});
  for (const side of [-1,1]) {
    const bloom=group(panel,side*3.2,-h*.50,.054);
    for(let i=0;i<5;i++) {
      const a=i*2*PI/5;
      S.oval(bloom,.095,.108,[cos(a)*.123,sin(a)*.123,.005*i],'#e38c67',{thickness:.017,edgeWidth:.009});
    }
    S.oval(bloom,.077,.077,[0,0,.037],'#ffd584',{thickness:.021,edgeWidth:.012});
  }
  root.traverse(node=>{node.castShadow=false;node.receiveShadow=false;});
  return {root,panel,h,w};
}
const words=lines[76].text.split(' ');
const question=hangingCard(lines[75].text,[words.slice(0,5).join(' '),words.slice(5).join(' ')]);
const heading=hangingCard(lines[75].text,[]);
const next=hangingCard('Xem tiếp Phần 2 nhé!',[]);
const title=hangingCard('Cáo, Thỏ và Gà Trống',[]);
const spring=new Spring({hz:2.02,zeta:.67});
function rise(age) {
  if(age>=1.18) return 1;
  spring.reset();spring.set(1);
  return spring.step(Math.max(0,age));
}
function signage(t,camera,target,dist,tall) {
  for(const card of [heading,question,next,title]) card.root.visible=false;
  const intro=t>beat(3) && t<beat(4);
  const part=p1 && t>=splitAt-2.33 && t<splitAt;
  if (!intro && !part && (t<beat(76) || t>=beat(78))) return;
  const card=intro?title:part?next:t<beat(77)?heading:question;
  const age=t-(intro?beat(3):part?splitAt-2.33:beat(76));
  const retreat=part?0:ease(-.39,0,t-(intro?beat(4):beat(78)));
  const distance=dist-1.2;
  const view=2*distance*Math.tan(camera.fov*PI/360);
  const width=view*camera.aspect*(tall?.81:card===question||card===heading?.50:.42);
  const k=width/card.w;
  const top=tall?.339:.445;
  const lift=(1-rise(age)+retreat)*(.21+card.h*k/view);
  card.root.visible=true;
  placeFocalOverlayCard(card.root,camera.position,target,{screenUp:(top+lift)*view,towardCam:1.2});
  card.root.quaternion.copy(camera.quaternion);
  card.root.scale.setScalar(k);
  card.panel.rotation.x=card===question?-.78*(1-rise(t-beat(77))):0;
}

function iris(post,t,aspect,camera) {
  const mat=post.grade;
  if (!mat.uniforms.endingRadius) {
    mat.uniforms.endingRadius={value:-1};
    mat.uniforms.endingCenter={value:new THREE.Vector2()};
    const marker='  gl_FragColor = vec4( clamp( col, 0.0, 1.0 ), 1.0 );';
    if(!mat.fragmentShader.includes(marker)) throw new Error('Papercraft grade hook missing');
    mat.fragmentShader=mat.fragmentShader.replace('void main()',`
      uniform float endingRadius;
      uniform vec2 endingCenter;
      void main()`).replace(marker,`
        if (endingRadius >= 0.0) {
          float r = length((vUv-endingCenter) * uRes / min(uRes.x,uRes.y));
          float aa = max(fwidth(r), 0.00068);
          col *= endingRadius == 0.0 ? 0.0 : 1.0 - smoothstep(endingRadius-aa,endingRadius+aa,r);
        }
        ${marker}`);
    mat.needsUpdate=true;
  }
  const radius=mat.uniforms.endingRadius;
  if(t<beat(78)) { radius.value=-1; return; }
  const center=new THREE.Vector3(-.31,1.69,.06).project(camera);
  const x=.5+.5*center.x,y=.5+.5*center.y;
  mat.uniforms.endingCenter.value.set(x,y);
  const far=Math.hypot(Math.max(1,aspect)*Math.max(x,1-x),Math.max(1,1/aspect)*Math.max(y,1-y));
  radius.value=(far+.014)*ease(beat(78,1)+.39,beat(78),t);
}

// Each shot specifies an independent vertical framing and an azimuth.
// Values are target x/y/z, visible height at focus, portrait width, pitch, yaw.
const shots=[
  [0,'rain',-.36,2.65,-1.6,11.1,17.8,16,-5],
  [4,'homes',-.39,2.46,-1.55,9.53,16.3,13,4],
  [6,'melt',-2.14,2.17,-1.65,8.55,12.7,17,-8],
  [7,'cabin',1.78,2.35,-1.5,8.85,10.7,12,6],
  [8,'knock',.86,1.79,-1.29,5.76,5.96,9,-10],
  [9,'take',.63,1.79,-1.27,6.29,6.68,10,4],
  [11,'dogs',-.23,1.68,-.11,6.21,7.39,11,-9],
  [14,'tears',-.44,1.39,.16,4.63,7.26,8,-4],
  [18,'promise',-.11,1.68,-.13,5.63,7.19,10,7],
  [20,'bark',.1,1.64,-.28,6.15,7.21,11,-7],
  [22,'fire',-.1,1.99,-.87,6.47,7.42,9,-6],
  [23,'threat',.56,1.97,-.53,5.04,5.13,8,5],
  [24,'dogsRun',-.12,1.69,-.23,6.54,7.48,11,-4],
  [25,'oak',-.57,1.84,.04,6.78,6.92,12,9],
  [28,'plea',-.52,1.78,.08,5.96,5.87,9,6],
  [30,'bear',-.19,1.91,.06,6.12,6.31,10,-8],
  [35,'growl',.24,1.93,-.24,6.44,6.85,10,-11],
  [37,'fire',-.09,1.99,-.87,6.26,6.84,9,5],
  [38,'threat',.58,1.94,-.41,5.19,5.16,8,-6],
  [39,'bearRun',-.19,1.87,-.28,6.9,7.06,11,4],
  [40,'lonely',-1.31,1.59,.13,5.18,5.09,10,-8],
  [41,'arrival',-.15,1.73,-.21,6.62,7.12,13,-6],
  [44,'rooster',-.07,1.76,.03,5.71,6.37,9,6],
  [46,'recall',-.05,2.16,-.16,6.97,6.68,9,4],
  [48,'plan',-.12,1.7,-.04,5.58,6.27,8,-5],
  [53,'resolve',-.22,1.72,.08,5.86,6.35,10,7],
  [55,'march',.34,1.89,-.59,7.02,7.62,12,-10],
  [57,'call1',.14,1.78,-.1,5.87,6.32,9,-7],
  [60,'search',.12,1.94,-.67,5.71,6.68,9,-5],
  [62,'call2',.04,1.75,-.12,5.53,6.27,8,5],
  [66,'coat',.19,1.88,-.56,5.73,6.06,9,4],
  [68,'call3',.05,1.86,-.08,5.48,6.13,9,-8],
  [72,'flight',.41,1.94,-.42,6.86,8.46,12,4],
  [74,'friends',-.29,1.77,.04,6.09,6.03,10,-5],
  [76,'goodnight',-.27,1.77,.04,6.09,6.03,10,-5],
].map(([n,label,...cam])=>({n,label,cam,time:n?beat(n):0}));
const rooms=['fire','threat','search','coat'];
function shotAt(t) { return shots.findLast(s=>s.time<=t) || shots[0]; }
function direct(t,shot,ctx) {
  const {camera,post,target,fitShadow,lights,frame}=ctx;
  const tall=frame.aspect<1;
  const [x,y,z,height,width,pitch,yaw]=shot.cam;
  const local=t-(shot.n===76?beat(74):shot.time);
  const follow=shot.n===9?ease(beat(10),beat(10,.82),t):0;
  const u=ease(0,shot.n===0?8:5.3,local);
  const board=ease(beat(76)-.7,beat(76)+.4,t)*ease(beat(78)+.22,beat(78)-.55,t);
  const shake=Math.exp(-Math.abs(t-growl)*5)*.067*sin(t*46);
  const flight=shot.n===72?ease(escape+.58,escape+3.27,t):0;
  const wide=shot.n===0?1-.115*u:1-.031*u;
  const movement=shot.n===0?.46*u:.104*sin(t*.47);
  const view=(tall?width/frame.aspect:height)*wide+board*(tall?.77:1.62);
  const fov=tall?43:28;
  const dist=view/(2*Math.tan(fov*PI/360));
  if(camera.near!==.23 || camera.fov!==fov) {
    camera.near=.23;camera.fov=fov;camera.updateProjectionMatrix();
  }
  target.set(x+movement+shake+2.35*flight-follow*1.28,y+board*(tall?.57:1.05)+shake*.56+(tall?-.12:0),z);
  camera.position.set(...polarCameraPos({target:target.toArray(),dist,pitchDeg:pitch,
    azim:(yaw+u*(shot.n===0?7:2.8))*PI/180,time:t,drift:.031}));
  camera.lookAt(target);
  camera.updateMatrixWorld();
  post.focus.copy(target);
  post.o.focusBand=mix(tall?.46:.48,.73,board);
  post.o.maxBlur=t<6?28:16;
  post.o.depthWeight=t<6?.99:.82;
  fitShadow(lights,target);
  signage(t,camera,target,dist,tall);
  iris(post,t,frame.aspect,camera);
}

// The top face of each cardstock tread is at centre Y plus half its thickness.
function doorstep(z) {
  if (z<=-1.99) return .756;
  if (z<=-1.91) return .616;
  if (z<=-1.59) return .421;
  if (z<=-1.27) return .226;
  return .001;
}
function stage(t,shot,spoken) {
  const room=rooms.includes(shot.label);
  const encounter=(t>=beat(11)&&t<beat(20))||(t>=beat(25)&&t<beat(35))||(t>=beat(40)&&t<beat(55));
  woods.root.visible=!room;
  woods.trail.visible=encounter;
  woods.yard.visible=!encounter;
  hearth.root.visible=room;
  const melt=ease(beat(6),beat(6,1),t);
  if(room) {
    H.mixMood('fire');
    hearth.update(t);
  } else {
    if(t<beat(8)) H.mixMood('frost','day',ease(beat(5,.78),beat(6,.78),t));
    else if (t<beat(74)) H.mixMood('day','honey',ease(beat(53),beat(56),t));
    else H.mixMood('honey','dusk',ease(beat(75),beat(78,1),t));
    woods.update(t,melt);
    house.update(t,melt);
  }
  cast.reset(); fx.reset();
  const show=(id,x,props={})=>cast.show(id,t,spoken,{x,...props});
  const rabbit=(x,face,props={})=>show('rabbit',x,{face,...props});
  const fox=(x,props={})=>show('fox',x,props);
  const opening=ease(40.21,41.46,t)*ease(slam+.02,slam-.42,t);
  const exit=ease(escape-.58,escape+.17,t)*ease(escape+2.1,escape+1.56,t);
  const impact=Math.max(0,t-slam);
  house.hinge.rotation.y=1.49*(opening+exit);
  house.cabin.position.x=2.94+.097*sin(impact*57)*Math.exp(-impact*6);
  if(room) {
    const scared=t>=beat(60);
    const coatPose=t>=beat(67)?'stand':undefined;
    fox(.64+(scared?.09*sin(t*6):0),{face:scared?'scared':'normal',coatPose,
      ground:.397,z:-.57,tremble:scared?1:0,lean:scared?-.064*sin(t*6):-.03});
    return;
  }
  if(t<beat(11)) {
    const approach=ease(beat(7,.08),beat(8,.43),t);
    const enter=ease(41.19,42.71,t);
    const press=ease(beat(10,.04),beat(10,.78),t);
    const tap=ease(knock-.31,knock,t)*ease(knock+1.32,knock+.89,t);
    const push=ease(beat(10)-.44,beat(10,.21),t)*ease(beat(10,.54),beat(10,.29),t);
    const withdraw=ease(slam-.59,slam-.12,t);
    const foxX=mix(-2.45,.31,approach)+1.26*enter+.075*tap*sin(t*19)-.27*push;
    const foxZ=mix(.32,-1.01,approach)-.96*enter-2.36*withdraw;
    if(t<slam) fox(foxX,{
      z:foxZ,flip:enter<.51,
      reach:tap*(.93+.13*sin(t*19))+push,
      ground:foxX>.51?doorstep(foxZ):.001,walk:sin(approach*PI),tremble:approach*(1-enter),lean:.135*push});
    const shift=ease(40.24,42.04,t);
    rabbit(1.61+.86*ease(38.22,39.71,t)-2.48*shift-2.42*press,press>.43?'crying':'normal',{
      flip:press>.23 || shift<.41,z:-.24+.49*press,y:.29*sin(PI*press),walk:sin(PI*press),lean:.15*sin(PI*press)});
    return;
  }
  if(encounter) {
    const dogs=t<beat(20), bear=t>=beat(25)&&t<beat(35);
    const happy=dogs?t>=beat(19):bear?(t>=beat(30)&&t<beat(31))||t>=beat(33):
      (t>=beat(48)&&t<beat(49))||t>=beat(53);
    const arrive=dogs?ease(beat(11,.32),beat(12),t):bear?ease(beat(26),beat(27),t):ease(beat(41),beat(42),t);
    rabbit(dogs?-1.84:-1.45,happy?'happy':'crying',{z:.14,lean:happy?-.04:.045});
    const walk=sin(PI*arrive);
    if(dogs) {
      show('dog_spotted',.53+(1-arrive)*5.72,{walk,z:.025});
      show('dog_golden',2.14+(1-arrive)*6.49,{walk,z:-.46});
    } else if(bear) show('bear',1.12+(1-arrive)*5.45,{walk,lean:.047,z:-.11});
    else show('rooster',1.12+(1-arrive)*5.42,{flip:true,walk,flap:walk*.72});
    if(shot.n===46) fx.recall(t);
    return;
  }
  if(t<beat(40)) {
    const dogs=t<beat(25);
    const runAt=dogs?sound('dogs flee'):sound('bear flees');
    const scare=ease(runAt-1.34,runAt-.56,t);
    const run=ease(runAt-.33,runAt+1.44,t);
    const step=dogs?ease(beat(20),beat(20,.51),t):ease(beat(35),beat(35,.5),t);
    const bark=ease(beat(21)-.12,beat(21)+.24,t)*ease(beat(21,1),beat(21,.82),t);
    const march=sin(PI*step)+sin(PI*run);
    const x=.52-2.41*(1-step)-7.19*run;
    const hop=sin(PI*scare);
    rabbit(-2.23,scare>.2?'crying':'normal',{z:-.9,lean:.057});
    if(dogs) {
      const lunge=bark*(.12+.07*cos(t*16));
      show('dog_spotted',x-.63,{flip:scare<.64,droop:scare,walk:march,lean:-lunge+.21*hop,z:.33,
        y:.051+.26*hop+.11*bark*sin(t*8)**2});
      show('dog_golden',x+.77,{flip:scare<.57,droop:scare,walk:march,lean:-lunge+.21*hop,z:-.24,
        y:.05+.34*hop+.11*bark*cos(t*8)**2});
      if(bark>.18) fx.call(t,2.63,2.57,.37);
    } else {
      show('bear',x,{walk:march,lean:-.089*sin((t-growl)*8)*ease(growl+3,growl,t)*ease(growl-.34,growl,t)+.18*hop,
        y:.06+.42*hop,z:.08,turn:.22+2.66*scare});
      if(t>=growl && t<beat(36,1)) fx.call(t,1.77,3.04,.33);
    }
    fx.trail(t-runAt,.34,-1);
    return;
  }
  const arrive=ease(beat(55),beat(56),t);
  const call=shot.n===57?1:shot.n===62?2:shot.n===68?3:0;
  let flap=0;
  if(call) {
    const start=beat([57,63,69][call-1]);
    flap=(.53+.15*call)*ease(start-.69,start+.18,t)*ease(start+3.3,start+.72,t);
    const last=beat([59,65,71][call-1]);
    const accent=ease(last-.22,last+.25,t)*ease(last+2.13,last+1.65,t);
    flap+=accent*(.28+.171*call)*(.87+.13*cos(7*t));
    if(flap>.44) fx.call(t,1.56,2.73,.34);
  }
  if(t<beat(74)) {
    const clear=ease(beat(72),escape-.12,t);
    rabbit(-1.98-3*(1-arrive)-1.11*clear,'normal',{z:-.58,walk:sin(PI*arrive)});
    show('rooster',.14-3.04*(1-arrive)-.58*clear,{walk:sin(PI*arrive),flap,
      lean:.04+.067*flap,z:.02});
    if(t>=escape-.37) {
      const jumpAt=sec=>ease(escape-.37,escape+1.25,sec);
      const runAt=sec=>ease(escape+1.01,beat(73,1),sec);
      const path=sec=>[
        1.41+.77*jumpAt(sec)+9.46*runAt(sec),
        -2.13+2.87*jumpAt(sec)-3.22*runAt(sec),
      ];
      const jump=jumpAt(t), run=runAt(t);
      const [foxX,foxZ]=path(t);
      const ground=jump<.58?doorstep(foxZ):.001;
      // This full print already leans forward and faces the direction of travel.
      fox(foxX,{z:foxZ,coatPose:'run',ground,
        y:Math.max(ground,.756*(1-jump)+1.05*sin(jump*PI)),
        walk:sin(PI*run),lean:.047*jump});
      fx.trail(t-escape-.59,1.84,1,delay=>path(escape+.59+delay));
    }
  } else {
    const settle=ease(beat(74),beat(74,.75),t);
    rabbit(-1.48-.79*(1-settle),'happy',{walk:sin(PI*settle),z:.20,lean:-.037});
    show('rooster',.74,{flip:true,flap:.41*sin(PI*settle),lean:.027,z:-.03});
  }
}

H.setCameraController((time,dt,ctx)=>{
  const t=Math.min(timeline.duration,time);
  const shot=shotAt(t);
  stage(t,shot,speak(t));
  direct(t,shot,ctx);
});
H.start();
const clock=window.__papercraft;
let first=true;
window.__ep5Capture={
  ...clock,
  restart(){first=true;clock.restart();},
  step(seconds,fps) {
    if(first && fps && seconds>0 && seconds<=1/fps+1e-9) {
      first=false;
      return clock.step(0,fps);
    }
    return clock.step(seconds,fps);
  },
};
window.__ep5={shots:shots.map(({time,label})=>({time,label})),speak,shotAt};