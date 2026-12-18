import * as P from 'papercraft/lib/paperkit-2d.js';
import { group, cut, ink } from './paper.js';
import { smootherstep as ease } from 'papercraft/lib/paper-motion.js';

// Crystal rain, willow green, flowering quince, russet cedar and late sun.
export const palette = { ice:'#acdbe2', snow:'#dbe6e4', spruce:'#36716d', willow:'#99b970',
  petal:'#eaa5a1', cedar:'#a86d45', amber:'#edb96e', ink:'#473842', mist:'#c2d6c5' };
export const light = {
  key:'#ffe6bd', keyDir:[-.89,.98,.68], keyIntensity:2.52, fill:'#e0eef3', fillIntensity:.89,
  sky:'#f3f6e4', ground:'#b39d78', skyIntensity:.72, leak:'#746142', mapSize:2048,
  shadowExtent:22, distance:68, softness:.34, maxPenumbra:1.37,
};
export const lens = {
  focusBand:.46,ramp:.32,maxBlur:17,depthWeight:.83,nearGain:1.8,farGain:.82,taps:24,
  exposure:.90,contrast:1.08,tint:[1,.995,.995],greenDesat:.11,saturation:1.03,
  ao:.87,aoRadius:1.04,aoTint:'#53403c',edgeLine:.13,edgeLineColor:'#9e7a57',
  shadowTint:'#524548',haze:palette.mist,hazeStart:16,hazeEnd:43,hazeAmount:.43,
  vignette:.055,vignetteColor:'#43344a',grain:.008,sharpen:.18,
};
export const moods = {
  frost:{key:'#d7ecff',ki:2.18,fill:'#c5ddee',fi:.97,sky:'#e0eff5',skyG:'#a1bed1',
    si:.81,leak:'#718eac',post:{haze:'#c7dceb',shadowTint:'#3d5879',aoTint:'#456585',hazeAmount:.52}},
  fire:{key:'#ffd2a0',ki:1.78,fill:'#e1c6bb',fi:.76,sky:'#ffddae',skyG:'#ac724c',
    leak:'#805031',lamp:7.6,glow:1.25,post:{hazeAmount:.1,aoTint:'#814227'}},
  honey:{key:'#ffbf78',ki:2.48,dir:[-.93,.55,.68],fill:'#f9d6ba',fi:.87,sky:'#ffdfad',
    skyG:'#c49766',leak:'#9d6444',post:{haze:'#f3d0a1',shadowTint:'#774647',aoTint:'#7e533c'}},
  dusk:{key:'#f6b382',ki:1.82,fill:'#cdbace',fi:.88,sky:'#ebbfa3',skyG:'#74677d',
    leak:'#765262',post:{haze:'#efba98',shadowTint:'#664d6f',vignette:.10}},
};

function bark(base) {
  return A => {
    ink(base)(A);
    const {x0,x1,y0,y1} = A.box;
    A.draw(g => {
      g.strokeStyle = '#552e244b';
      g.lineWidth = .024;
      for (let x=x0;x<x1;x+=.105+A.r()*.12) {
        g.beginPath();
        g.moveTo(x,y0);
        g.bezierCurveTo(x-.4*A.r(),y0+.53,x+.38*A.r(),y1-.83,x,y1);
        g.stroke();
      }
    });
  };
}

function foliage(color,flowers) {
  return A => {
    ink(color)(A);
    const {x0,y0,w,h} = A.box;
    A.layer(g => {
      for (let j=0;j<55;j++) {
        const x=x0+w*A.r(),y=y0+h*A.r();
        g.fillStyle=P.shade(color,A.r()*.46-.21);
        P.fillLeaf(g,x,y,.16+A.r()*.29,A.r()*3,.43);
      }
    },color,{depth:.36});
    if (flowers) A.layer(g => {
      for (let i=0;i<14;i++) {
        const x=x0+w*A.r(), y=y0+h*A.r();
        g.fillStyle=i%2?'#fff1cb':flowers;
        for (let j=0;j<5;j++) {
          const a=j*Math.PI*.4;
          g.beginPath();
          g.arc(x+.063*Math.cos(a),y+.063*Math.sin(a),.06,0,7);
          g.fill();
        }
        g.fillStyle='#da8837';
        g.beginPath(); g.arc(x,y,.049,0,7); g.fill();
      }
    },flowers,{depth:.31});
  };
}

function pine(S,parent,x,z,height,tone) {
  const tree=group(parent,x,0,z);
  S.rect(tree,.44,height*.56,[0,0,0],bark('#745847'),{cross:true});
  for(let i=0;i<4;i++) {
    const w=height*(.237-i*.032), h=height*(.44-.038*i);
    const fan=[[-w,0],[-.65*w,.39*h],[-.81*w,.36*h],[-.39*w,.68*h],[-.49*w,.66*h],
      [0,h],[.49*w,.66*h],[.39*w,.68*h],[.82*w,.36*h],[.64*w,.39*h],[w,0],[.4*w,.055*h],[0,-.04*h],[-.4*w,.055*h]];
    S.sheet(tree,fan,[0,height*(.15+.18*i),.08+i*.13],A=>{
      ink(P.shade(tone,.056*i))(A);
      A.marks('tick',{size:.052,alpha:.36,color:'#cddfae',angle:.43});
      A.layer([[-w,0],[0,h],[.04*w,.41*h],[-.1*w,.31*h],[0,-.04*h]],'#d4dfc1',{alpha:.16,depth:.42});
    },{cross:true,pxPerUnit:24});
  }
  tree.rotation.y=.24*Math.sin(x*2);
  return tree;
}

function crown(S,parent,x,y,z,w,h,tone,flowers,seed) {
  const pts=P.shape.radial(P.rng(seed),{rx:w,ry:h,lobes:9,depth:.155,wobble:.046,n:76});
  return S.sheet(parent,pts,[x,y,z],foliage(tone,flowers),{pxPerUnit:62});
}

function bed(S,parent,x,z,size,index) {
  const bush=group(parent,x,.014,z);
  bush.scale.setScalar(size);
  const colors=['#6b9b71','#91ad61','#54856a','#749d64'];
  crown(S,bush,0,.31,0,.98,.53,colors[index%4],index%2?'#f68c7b':'#ffe196',256+index);
  crown(S,bush,.34,.18,.28,.73,.31,colors[(index+1)%4],'#ffbb80',891+index);
  const tuft=[[-.34,0],[-.58,.38],[-.22,.19],[-.32,.59],[-.07,.27],[.06,.68],[.14,.2],[.47,.47],[.31,0]];
  S.sheet(bush,tuft,[-.55,.01,.34],ink('#bbce75','#5f8d59'));
  return bush;
}

function treeTrunk(S,root) {
  const trunk=group(root,-3.94,0,-1.72);
  const outline=[[-2,0],[-1,.72],[-.64,2.13],[-.92,3.92],[-2.56,5.43],[-2.46,5.85],
    [-.76,4.91],[-.42,7.31],[.09,7.63],[.46,5.63],[1.85,6.31],[3.05,7.49],
    [3.36,7.3],[2.32,5.97],[3.71,6.06],[3.62,5.78],[1.97,5.27],[.58,4.68],
    [.52,2.5],[.94,.48],[2.16,.06],[1.34,-.02],[.35,.23],[-.12,.03]];
  S.sheet(trunk,outline,[0,0,0],bark('#946248'));
  S.sheet(trunk,[[-.9,0],[-.33,1.4],[-.18,5],[.48,5],[.36,1.12],[1.3,0]],
    [0,0,-.15],bark('#84523c')).rotation.y=1.48;
  for (const [x,y,r] of [[-.14,2.7,.45],[.13,1.63,.24]]) {
    S.oval(trunk,r*.66,r,[x,y,.06],'#b77c4c');
    S.oval(trunk,r*.46,r*.78,[x,y,.118],'#613c34');
  }
  const leaves=[];
  for(let i=0;i<11;i++) {
    leaves.push(crown(S,trunk,-3.5+i*.9,6.23+.6*Math.cos(i*2.4),.13*i,1.91,1.48,
      ['#8ca553','#aeb858','#6a9859','#b2be6b'][i%4],'#f7af9c',992+i));
  }
  return leaves;
}

function fencing(S,parent,x,z) {
  const rail=group(parent,x,.01,z);
  for(const y of [.35,.87]) S.round(rail,4.8,.19,.04,[0,y,0],ink('#c08d61'));
  for(let i=0;i<7;i++) {
    const post=S.sheet(rail,[[-.16,0],[-.16,1.12],[0,1.31],[.16,1.12],[.16,0]],
      [i*.75-2.25,0,.13],bark(i%2?'#c38e65':'#daaa78'));
    post.rotation.z=.05*Math.sin(i*1.7);
    S.oval(rail,.039,.039,[i*.75-2.25,.94,.182],'#6a493c',{thickness:.017});
  }
}

export function landscape(S,world) {
  const root=group(world);
  const rand=P.rng(5151);
  const sky=S.rect(root,88,38,[0,-4,-26],A=>{
    A.gradient('#f8e4bd','#84b7ca');
    A.marks('dab',{alpha:.08,color:'#fff4d6',size:.034});
  },{pxPerUnit:10});
  sky.castShadow=false;
  const sun=S.oval(root,2.1,2.1,[-6.2,10,-21],ink('#fff5c4','#ffc875'));
  for(let i=0;i<7;i++) {
    const cloud=S.sheet(root,P.shape.radial(P.rng(707+i),{rx:3.4,ry:.78,lobes:7,depth:.18,n:68}),
      [-17+i*5.7,9+rand()*4,-20+i*.28],ink('#fff6df','#e8e3d8'));
    cloud.castShadow=false;
  }
  for(let i=0;i<4;i++) S.sheet(root,P.shape.hill(rand,{w:65,h:7.2-i*.92,bumps:4+i}),
    [0,-.1,-19+i*2.25],['#98baba','#779c99','#658e83','#528075'][i],{pxPerUnit:14});
  for(let row=0;row<3;row++) for(let i=0;i<12;i++) {
    const x=(i-5.5)*3.1+rand()*.8;
    pine(S,root,x,-14+row*3.12+rand(),3.1+rand()*4.3+Math.min(2,Math.abs(x)*.14),
      ['#547e78','#416963','#315c55'][row]);
  }
  const floor=S.rect(root,48,40,[0,-.014,18],A=>{
    ink('#b8c780','#839c63')(A);
    A.marks('leaf',{color:'#719453',size:.17,units:true,alpha:.36,density:.18});
    A.layer(g=>{
      g.lineCap='round';
      g.strokeStyle='#e6c494';g.lineWidth=4.7;
      g.beginPath();g.moveTo(-1,0);g.bezierCurveTo(-10,12,9,13,.2,18);
      g.bezierCurveTo(-5,22,10,24,4,36);g.stroke();
    },'#d7b379',{depth:1.1});
    A.marks('dab',{size:.16,units:true,density:.12,alpha:.21,color:'#765d48'});
  },{pxPerUnit:21});
  floor.rotation.x=-Math.PI/2;
  const snow=S.rect(root,65,57,[0,.022,31],A=>{
    ink('#dce8e9','#bbd4dc')(A);
    A.marks('dab',{color:'#eafaff',size:.31,units:true,alpha:.36,density:.25});
  },{pxPerUnit:17,thickness:.022});
  snow.rotation.x=-Math.PI/2;
  const banks=group(root);
  for (let i=0;i<17;i++) {
    const node=S.oval(banks,1.6+rand()*1.45,.37+rand()*.39,[(i-8)*1.5,.08,-5+rand()*2],
      ink('#e8f2ee','#a6c6d5'));
    node.rotation.x=-.53;
  }
  const branches=[];
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) pine(S,root,side*(9.2+rand()*3),-5+i*1.86,6.7+rand()*4,'#467467');
    for(let i=0;i<7;i++) branches.push(bed(S,root,side*(4.44+rand()*4.7),i*1.34-3,1+rand(),i));
  }
  for (let i=0;i<12;i++) branches.push(bed(S,root,(i-5.5)*1.32,-4-rand()*1.33,1.13+rand(),i));
  const foreground=group(root);
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) bed(S,foreground,side*(2.18+i*1.7),4.16+i*.86,.77+rand()*.85,i);
  }
  const trail=group(root);
  const leaves=treeTrunk(S,trail);
  for(const x of [-4.9,-3.3,3.67,4.9]) bed(S,trail,x,-.8,1.04+rand()*.42,12+Math.round(x));
  const yard=group(root);
  fencing(S,yard,-5.8,-2.41);
  fencing(S,yard,9.26,-3.37);
  bed(S,yard,5.53,-1.68,1.44,2);
  bed(S,yard,6.56,-1.56,1.35,1);
  bed(S,yard,-4.1,-1.84,1.04,2);
  for(const side of [-1,1]) {
    for(let i=0;i<4;i++) bed(S,foreground,side*(2.2+i*1.32),10+i*1.67,1.4+.19*i,i+9);
  }
  const rain=group(root);
  const drops=[];
  const first=S.drop(rain,[0,0,0]);
  for(let i=0;i<146;i++) {
    const node=i?first.clone():first;
    rain.add(node);
    node.castShadow=false;
    node.rotation.z=-.19;
    const near=i%5===0;
    node.scale.setScalar(near?.95:.51+rand()*.36);
    drops.push({node,x:(rand()-.5)*23,phase:rand(),z:near?11+rand()*3.4:rand()*8-3,speed:.45+rand()*.45});
  }
  return {root,trail,yard,foreground,update(t,thaw) {
    snow.visible=thaw<.98;
    snow.position.z=31-57*ease(.01,.95,thaw);
    banks.position.y=-thaw*1.25;
    sun.position.y=6.61-2.7*thaw;
    rain.visible=t<8;
    if (rain.visible) for (const {node,x,phase,z,speed} of drops) {
      const u=(phase+t*speed)%1;
      node.visible=phase<1-ease(5,8,t);
      node.position.set(x-u*2,13-u*14,z);
    }
    branches.forEach((b,i)=>b.rotation.z=.025*Math.sin(1.24*t+i*1.37));
    leaves.forEach((l,i)=>l.rotation.z=.045*Math.sin(.92*t+i));
  }};
}

export function village(S,parent) {
  const cabin=group(parent,2.94,.035,-2.37);
  // Follow the last log, leaving the sill and the stage foundation in place.
  const wood=cut(S.art.wood_house,
    'M0 0H510V320L473 321Q472 324 467 326L453 327L438 331L420 335L403 337L384 342L364 346L344 348L324 354L316 363Q305 370 285 365Q265 376 259 364L244 360L219 356L202 352L189 366L113 361L103 348L79 344L62 345L48 344L42 339L0 336Z');
  const height=6.51, k=height/wood.height;
  const doorMask='M119 215H211V350L119 345Z';
  S.print(cabin,cut(wood,doorMask,true),height,[0,0,0],{thickness:.091});
  const hinge=group(cabin,(119-255)*k,0,.041);
  S.print(hinge,cut(wood,doorMask),height,[(255-119)*k,0,0],{thickness:.052});
  S.rect(cabin,1.73,2.45,[-1.48,.68,-.62],ink('#7d492e','#392934'));
  for (const side of [-1,1]) {
    const wall=S.rect(cabin,2.27,2.51,[-1.48+side*.79,.68,-1.17],bark('#955b41'));
    wall.rotation.y=Math.PI/2;
  }
  const deck=S.rect(cabin,2.17,2.8,[-1.48,.69,.38],bark('#c69060'));
  deck.rotation.x=-Math.PI/2;
  const steps=group(cabin,-1.48,0,.22);
  for (let i=0;i<3;i++) {
    const tread=S.round(steps,2.32-i*.12,1.04,.09,[0,.098+i*.195,.88-i*.32],ink('#cba97c'),
      {thickness:.186});
    tread.rotation.x=-Math.PI/2;
  }
  const chimney=group(cabin,3.2,0,-2.19);
  S.round(cabin,7.08,.81,.12,[.09,0,-.14],bark('#80533b'));
  for(let i=0;i<8;i++) {
    const side=i>=5;
    S.round(cabin,.885,side?1.43:.65,.09,[-2.96+.885*i,0,-.065],
      ink(i%2?'#976e52':'#8c644b','#59392e'));
  }
  S.rect(chimney,2,4.2,[0,.45,0],bark('#a77748')).rotation.y=Math.PI/2;
  const roof=S.rect(cabin,4.05,3.02,[-1.48,3.37,-3.18],bark('#89623f'));
  roof.rotation.x=1.46;
  const ice=group(parent,-4.26,.045,-2.12);
  const frost=S.art.ice_house;
  const solidIce=S.print(ice,frost,5.35,[0,0,0],{thickness:.074});
  const tiles=[];
  for(let i=0;i<4;i++) {
    const y=i*100;
    const piece=cut(frost,`M0 ${y}h508v109H0Z`);
    tiles.push(S.print(ice,piece,5.35,[0,0,.084*i],{thickness:.059}));
  }
  const beatDry=45;
  const pool=S.print(parent,'meltwater_ice',2.58,[-4.13,.09,-.37]);
  pool.rotation.x=-1.17;
  const trickles=Array.from({length:14},(_,i)=>S.drop(parent,[-6.52+(i%7)*.81,1,-1.80+(i%3)*.22],.82));
  return {cabin,ice,hinge,steps,update(t,melt) {
    solidIce.visible=melt===0;
    tiles.forEach((tile,i)=>{
      const u=ease(i*.159,.79+i*.069,melt);
      tile.position.y=-u*(5.4-i*1.3);
      tile.rotation.z=.024*Math.sin(u*5+i)*Math.sin(u*Math.PI);
      tile.visible=melt>0 && u<1;
    });
    ice.scale.setScalar(1-.43*melt);
    pool.visible=melt>.025 && t<beatDry;
    pool.position.y=.09-1.74*ease(37,45,t);
    pool.scale.setScalar(.08+1.04*ease(.02,.76,melt));
    trickles.forEach((drop,i)=>{
      const u=(t*1.33+i*.337)%1;
      drop.visible=melt>.09 && melt<.95;
      drop.position.y=.25+(1-u*u)*(1-melt)*3.9;
      drop.scale.setScalar(1.24*Math.sin(Math.PI*u)**.47);
    });
  }};
}

export function interior(S,H,world) {
  const room=group(world);
  const boards=A=>{
    ink('#cb9059','#965635')(A);
    A.layer(g=>{
      for(let j=0;j<20;j++) {
        const y=.56*j;
        g.fillStyle=['#cb925f','#d69862','#c28958'][j%3];
        g.fillRect(-11,y,22,.531);
        g.strokeStyle='#6a352832'; g.lineWidth=.021;
        for(let q=0;q<5;q++) {
          g.beginPath();g.moveTo(-11,y+.103*q);
          g.bezierCurveTo(-3,y+.13*q,1,y+.075*q,11,y+.1*q);
          g.stroke();
        }
        const x=7*Math.sin(19*j);
        g.beginPath(); g.ellipse(x,y+.22,.29,.085,0,0,7); g.stroke();
      }
    },'#ad7549',{depth:.59});
  };
  S.rect(room,22,19,[0,.007,11],boards).rotation.x=-Math.PI/2;
  S.rect(room,21,12,[0,0,-3.21],boards,{holes:[[[2.26,1.55],[5.22,1.55],[5.22,4.73],[2.26,4.73]]]});
  for(const x of [-6.1,-4.5,1.77,5.64]) S.round(room,.28,10,.048,[x,0,-3.1],bark('#8e5336'));
  S.rect(room,21,.32,[0,.02,-3.05],bark('#834931'));
  S.rect(room,22,12,[3,0,-10],A=>A.gradient('#fbde95','#89b9c8'));
  for(let i=0;i<5;i++) pine(S,room,1.8+i*1.28,-8+i*.38,3.1+i%3,'#789567');
  fencing(S,room,3.8,-4.5);
  for (const x of [2.26,3.74,5.22]) S.round(room,.13,3.4,.05,[x,1.48,-3.04],bark('#864031'));
  for (const y of [1.44,3.08,4.71]) S.round(room,3.37,.16,.06,[3.74,y,-2.98],ink('#9b5337'));
  for (const x of [2.35,5.16]) {
    S.sheet(room,[[-.48,0],[-.39,1.18],[-.53,3.54],[.56,3.54],[.23,1.14],[.49,0]], [x,1.42,-2.85],
      A=>{ink('#508d87')(A);A.marks('stripe',{color:'#f5d8a7',size:.1,alpha:.38});});
    S.round(room,.83,.18,.07,[x,2.32,-2.77],'#dfad5b');
  }
  const rug=S.oval(room,3.75,2.19,[.32,.044,.65],A=>{
    ink('#a4503e')(A);
    A.draw(g=>{
      for(let i=0;i<10;i++) {
        g.strokeStyle=['#f2bd75','#6b4553','#e68855'][i%3];
        g.lineWidth=i%3?.038:.083;
        g.beginPath();g.ellipse(0,0,3.51-.122*i,2.04-.093*i,0,0,7);g.stroke();
      }
    });
  },{thickness:.019});
  rug.rotation.x=-Math.PI/2;
  const stone=group(room,-1.34,.04,-1.84);
  S.print(stone,'fireplace_lit',4.23,[0,0,0],{thickness:.11});
  S.round(stone,5.61,.24,.06,[0,3.93,.1],bark('#865132'),{thickness:.46});
  S.round(stone,5.78,.18,.04,[0,.06,.21],ink('#9d7c68'),{thickness:.51});
  for (let i=0;i<4;i++) S.rect(stone,.97,4.5,[-1.53+i*1.02,4.09,-.35],
    A=>{ink('#b48b6d')(A);A.marks('brick',{size:.42,alpha:.36,color:'#704232'});});
  // Folded stone apron with individual paving caps in front of the fire.
  S.round(stone,6.55,.29,.048,[.39,.005,2.05],ink('#ac866a','#80604d'));
  for(let i=0;i<7;i++) {
    const x=.39+(i-3)*.937;
    const cap=S.round(stone,.935,1.94,.05,[x,.32,2.1],ink(i%2?'#e0bb8e':'#edc399','#b68b69'),
      {thickness:.073});
    cap.rotation.x=-Math.PI/2;
    S.round(stone,.907,.209,.043,[x,.032,2.079],ink('#bd9878','#815941'));
  }
  const flames=[];
  for (let i=0;i<8;i++) {
    const tips=[[0,0],[-.3,.17],[-.34,.55],[-.19,.91],[-.12,.55],[.15,1.39],
      [.24,.68],[.33,.85],[.37,.45],[.29,.15]];
    const sheet=S.sheet(stone,tips,[-.69+(i%4)*.46,1.17,.133+i*.034],
      ink(i<4?'#ffb243':'#fff48d',i<4?'#e0552c':'#ff9a2c'),{thickness:.026,edgeWidth:.019});
    sheet.castShadow=false;
    flames.push(sheet);
  }
  for(let i=0;i<3;i++) {
    const log=S.round(stone,1.55,.195,.07,[-.51+i*.49,.89+i*.076,.48+i*.08],bark('#885035'));
    log.rotation.z=i===1?-.17:.1;
  }
  H.lamp(-1.46,1.77,-.72,1.21,6.34);
  H.lamp(3.49,3.4,-2.73,.58,6.37);
  return {root:room,update(t) {
    flames.forEach((f,i)=>{
      f.rotation.z=.18*Math.sin(t*5.7+i*1.07);
      f.scale.y=(i<4?1:.62)*(.89+.19*Math.sin(8*t+i*3.7)+.16*Math.sin(4*t+i));
    });
    if(H.lampLights?.length) H.lampLights[0].intensity*=1+.061*Math.sin(9*t);
  }};
}

export function effects(S,world) {
  const dust=group(world);
  const rand=P.rng(6731);
  const puffs=Array.from({length:17},(_,i)=>{
    const shape=P.shape.radial(rand,{rx:.42,ry:.28,lobes:7,depth:.22,n:55});
    return S.sheet(dust,shape,[0,0,0],i%3?'#f4d7a4':'#f7ebcb',{edgeWidth:.022,thickness:.027});
  });
  const waves=group(world);
  for(let i=0;i<3;i++) {
    const slash=S.round(waves,.094,.43,.045,[i*.18,0,0],'#ffdb79',{edgeWidth:.012,pxPerUnit:92});
    slash.rotation.z=-.29-i*.46;
    slash.position.y=.19-i*.234;
  }
  const thought=group(world);
  const cloud=P.shape.radial(rand,{rx:1.35,ry:.83,lobes:10,depth:.14,n:80});
  S.sheet(thought,cloud,[0,0,0],'#f9eaca');
  S.print(thought,'wood_house',1.22,[0,-.61,.10],{contact:0,thickness:.028});
  for(let i=0;i<2;i++) S.oval(thought,.14-.04*i,.12-.04*i,[-.39-.21*i,-.82-.23*i,0],'#f9eaca');
  return {
    reset(){ dust.visible=waves.visible=thought.visible=false; },
    trail(age,origin,dir,foxTrack) {
      dust.visible=true;
      puffs.forEach((puff,i)=>{
        const u=(age-i*.079)/1.09;
        puff.visible=u>0&&u<1;
        if(!puff.visible) return;
        if (foxTrack) {
          const [x,z]=foxTrack(i*.079);
          puff.position.set(x-.69-.40*u,.10+.27*u+.085*Math.sin(i*4)**2,z-.24+.10*Math.cos(i));
        } else {
          puff.position.set(origin+dir*(i*.27-.26*u),.18+.58*u+.29*Math.sin(i*4)**2,.84+.18*Math.cos(i));
        }
        const size=foxTrack?.77:1;
        puff.scale.setScalar(size*(.64+.56*Math.sin(i*3.8)**2)*Math.sin(Math.PI*u)**.52);
      });
    },
    call(t,x,y,z) {
      waves.visible=true;
      waves.position.set(x,y,z);
      waves.scale.setScalar(.94+.21*Math.cos(17*t));
    },
    recall(t) {
      const open=ease(181.02,181.38,t)*ease(183.14,182.88,t);
      thought.visible=open>0;
      thought.position.set(-.47,3.68+.06*Math.sin(4*t),.32);
      thought.rotation.z=.065*Math.sin(3*t);
      thought.rotation.x=1.52*(1-open);
    },
  };
}