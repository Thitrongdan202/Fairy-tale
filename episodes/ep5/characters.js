import { group, cut, softCut } from './paper.js';
import * as THREE from 'three';
import { registeredMouths } from './mouths.js';

// Pixel coordinates in the original, untrimmed prints. The neck is the hinge.
// Muzzles rotate and mirror with the head, including the replacement expressions.
const cast = {
  rabbit: { key:'rabbit_full', height:2.84, neck:[189,360], nose:[246,298],
    line:'M0 0H355V344L248 350Q195 376 112 342H0Z' },
  fox: { key:'fox_full', height:3.18, neck:[174,262], nose:[88,218],
    line:'M0 0H485V250L235 246Q150 250 115 259H0Z' },
  bear: { key:'bear_full', height:3.86, neck:[229,206], nose:[232,153],
    line:'M0 0H458V166H369Q335 236 248 243Q140 248 94 169H0Z' },
  dog_spotted: { key:'dog_spotted_full', height:2.95, neck:[129,161], nose:[67,138],
    line:'M0 0H394V167H189Q91 220 43 181H0Z' },
  dog_golden: { key:'dog_golden_full', height:3.02, neck:[134,171], nose:[67,143],
    line:'M0 0H439V149H213Q110 228 43 182H0Z' },
  rooster: { key:'rooster_with_scythe', height:3.33, neck:[402,333], nose:[435,239],
    line:'M286 88H580V316L481 320L483 351Q404 383 318 335L267 259Z' },
};
const faces = {
  crying: ['rabbit_head_crying', 188, 350, 1.17, 230, 201, 228, 292],
  happy: ['rabbit_head_happy', 188, 353, 1.49, 186, 349, 186, 443],
  scared: ['fox_head_scared', 174, 261, 1.28, 205, 167, 205, 264],
};
const sockets = {
  rabbit: [[186,49],[187,54],[193,49],[181,51]],
  fox: [[277,101],[283,96],[281,86],[263,80]],
};
const wingCut = 'M186 574Q254 395 365 399Q419 425 395 490Q360 567 186 593Z';
const shaft = 'M0 0H655V100L345 137L382 201L348 248L204 123H0Z M471 304L529 353L520 384L467 336Z M579 398L655 466V540L564 449L583 440Z';

function muzzle(S, head, species, x, y, size) {
  const socket = group(head,x,y,.036);
  const prints = {};
  const mirrored = species === 'fox';
  const sizes = { rabbit:.00162, fox:.00223 };
  sockets[species].forEach(([nx,ny],i) => {
    const pose = ['closed','mid','wide','round'][i];
    const art = S.art[species + '_mouth_' + pose];
    const k = sizes[species] * size;
    const stencil = {
      fox:pose==='round'
        ? 'M72 83 Q168 76 225 77 L244 52 L287 52 L297 84 L271 152 L265 232 H153 L121 161 Q54 123 72 83Z'
        : 'M108 109Q131 90 201 78L267 54L322 63L337 110L278 237H153Z',
      rabbit:'M69 63Q157 3 249 34L286 80L244 200H85Z',
    }[species];
    const image = stencil ? softCut(art, stencil, 4) : art;
    const px = (art.width / 2 - nx) * k * (mirrored ? -1 : 1);
    const print = S.print(socket,image,k*art.height,[px,(ny-art.height)*k,0],
      { flipX:mirrored, thickness:0, contact:0, tooth:.16, alphaTest:.018 });
    print.traverse(m => {
      if (!m.isMesh) return;
      m.castShadow = false;
      if (stencil) {
        // Keep the front and back ink. The opaque cardstock core would undo the blend.
        if (m.material.side===THREE.DoubleSide) m.visible=false;
        else {
          m.renderOrder=3;
          m.material.transparent=true;
          m.material.depthWrite=false;
        }
      }
    });
    prints[pose] = print;
  });
  return pose => {
    socket.visible = !!pose;
    for (const [name,print] of Object.entries(prints)) print.visible = name === pose;
  };
}

function roosterParts(S, body, original, pivot) {
  const arm = pivot(body,382,447,.051);
  S.print(arm,cut(original,wingCut),3.33,pivot.offset(382,447));
  const tool = pivot(body,548,389,-.061);
  // The spare print runs from lower left to upper right. Rotate about its grip.
  const pole = group(tool);
  pole.rotation.z = 1.55;
  const k = .00519;
  S.print(pole,cut(S.art.scythe,'M173 205L184 174L247 221L227 248Z',true),339*k,[(223.5-106)*k,(245-339)*k,0]);
  const glint = S.sheet(pole,[[0,.16],[.035,.036],[.14,0],[.035,-.036],[0,-.16],
    [-.035,-.036],[-.14,0],[-.035,.036]],[(411-106)*k,(245-149)*k,.064],
    '#fff1b2',{thickness:.012,edgeWidth:.012,pxPerUnit:95});
  return (t,flap) => {
    arm.rotation.z = -.025 - flap * (.16 + .18*Math.sin(t*13));
    tool.rotation.z = -.13 * flap + .012*Math.sin(t*2);
    glint.visible = flap > .08;
    glint.scale.setScalar(flappulse(t,flap));
    glint.rotation.z = t*3;
  };
}
function flappulse(t,flap) {
  return flap * (.35 + Math.sin(t*5)**4);
}

function foxCoatPoses(S, body, standingHeight) {
  // Keep the scale of the two illustrations consistent and register each
  // full-body print at the hips so the tail does not shift the actor's path.
  const unit=standingHeight/S.art.fox_coat_stand.height;
  const poses={
    stand:{key:'fox_coat_stand', hips:324, feet:[[188,1248],[512,1267]]},
    run:{key:'fox_coat_run', hips:692, feet:[[257,1109],[870,1162]]},
  };
  for (const pose of Object.values(poses)) {
    const source=S.art[pose.key];
    const height=source.height*unit;
    const x=(source.width/2-pose.hips)*unit;
    pose.print=S.print(body,source,height,[x,0,0],{contact:.075,thickness:.041});
    pose.soles=pose.feet.map(([px,py])=>[(px-pose.hips)*unit,(source.height-py)*unit]);
  }
  return poses;
}

function blendCollar(print, order) {
  print.traverse(mesh=>{
    if (!mesh.isMesh) return;
    if (mesh.material.side===THREE.DoubleSide) mesh.visible=false;
    else {
      mesh.material.transparent=true;
      mesh.material.depthWrite=false;
      mesh.renderOrder=order;
    }
  });
}

function contact(parent,radius) {
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(2*radius,1.08),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,
    uniforms:{strength:{value:.52}},
    vertexShader:`varying vec2 coords;
      void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 coords;
      uniform float strength;
      void main(){float d=length((coords-.5)*2.);
        gl_FragColor=vec4(.092,.044,.028,strength*(1.-smoothstep(.05,1.,d)));}`,
  }));
  plane.rotation.x=-Math.PI/2;
  parent.add(plane);
  return plane;
}

function puppet(S, world, id, shapes) {
  const spec = cast[id], species = id.startsWith('dog') ? 'dog' : id;
  const original = S.art[spec.key], k = spec.height / original.height;
  const foot = group(world), body = group(foot);
  const shadow=contact(foot,id==='bear'?1.21:.89);
  const pivot = (node,x,y,z) => group(node,(x-original.width/2)*k,(original.height-y)*k,z);
  pivot.offset = (x,y) => [(original.width/2-x)*k,(y-original.height)*k,0];
  const [cx,cy] = spec.neck;
  const head = pivot(body,cx,cy,.052);
  let stock = original;
  if (id==='rooster') stock=cut(original,shaft,true);
  if (id==='fox') stock=cut(original,'M59 400Q65 393 74 388Q87 404 89 434L81 444Q70 428 59 400Z',true);
  let torso = cut(stock,spec.line,true);
  let shoulder, elbow;
  if (id==='fox') {
    const sleeve='M0 270H106Q77 321 73 356L75 391L62 400L84 437Q64 461 49 498L0 494Z';
    const wrist='M0 357L29 362Q42 380 69 389L61 402L84 437Q64 461 49 498L0 494Z';
    const arm=cut(torso,sleeve);
    shoulder=pivot(body,85,288,.021);
    S.print(shoulder,cut(arm,wrist,true),spec.height,pivot.offset(85,288),{thickness:.022,contact:0});
    elbow=group(shoulder,(46-85)*k,(288-379)*k,.009);
    S.print(elbow,cut(arm,wrist),spec.height,pivot.offset(46,379),{thickness:.022,contact:0});
    S.oval(shoulder,.063,.061,[(46-85)*k,(288-379)*k,.001],'#ae6133',
      {thickness:.012,edgeWidth:.008});
    torso=cut(torso,sleeve,true);
  }
  const ears=[];
  let face = cut(stock,spec.line);
  if(species==='dog') {
    const paths=id==='dog_spotted'
      ? ['M0 0H69L52 41L37 104L0 125Z','M177 25L263 15L298 160L218 170L186 113Z']
      : ['M0 0H80L60 40L27 93L0 80Z','M170 31L273 21L266 112L223 133L199 65Z'];
    paths.forEach((path,index)=>{
      face=cut(face,path,true);
      const x=index?198:46;
      const joint=group(head,(x-cx)*k,(cy-49)*k,.043);
      S.print(joint,cut(stock,path),spec.height,pivot.offset(x,49),{thickness:.012,contact:0});
      ears.push(joint);
    });
  }
  const bareBody = S.print(body,torso,spec.height,[0,0,0]);
  const base = group(head);
  const collarFur = id==='rabbit' ? 'M145 346Q187 337 228 350L238 371Q236 393 210 400Q181 400 159 382Z'
    : id==='fox' ? 'M134 243Q172 238 223 247L218 273Q183 283 143 266Z' : null;
  if (collarFur) {
    const foxFur=id==='fox';
    const fur=S.print(body,softCut(stock,collarFur,foxFur?5:2.8),spec.height,[0,0,.026],
      {contact:0,thickness:.009,alphaTest:foxFur?.04:.18});
    if (foxFur) blendCollar(fur,1);
  }
  const pivotOffset = pivot.offset(cx,cy);
  let normalLips;
  if (id==='rabbit' || id==='fox') {
    if (id==='fox') face=softCut(face,
      'M0 0H485V210H307Q278 222 234 241Q222 251 203 254Q159 269 120 251L96 250H0Z',2.4);
    const headPrint=S.print(base,face,spec.height,pivotOffset,
      {contact:0,thickness:.018,alphaTest:id==='fox'?.045:.38});
    if (id==='fox') blendCollar(headPrint,2);
    normalLips=muzzle(S,base,species,(spec.nose[0]-cx)*k,(cy-spec.nose[1])*k,1);
  } else {
    normalLips=registeredMouths(S,base,face,pivotOffset,spec.height,id);
  }
  const variants = {normal:{node:base,lips:normalLips}};
  for (const [expression,[key,x,y,h,nx,ny,ax,ay]] of Object.entries(faces)) {
    if (!key.startsWith(species+'_')) continue;
    const node = group(head,(x-cx)*k,(cy-y)*k,0);
    const img = S.art[key], scale = h/img.height;
    const placement=[(img.width/2-ax)*scale,(ay-img.height)*scale,0];
    let lips;
    if (expression==='scared') {
      const trimmed=softCut(img,'M0 0H411V248H273Q267 263 259 270Q223 298 188 294Q162 290 144 273L137 253H0Z',2.5);
      lips=registeredMouths(S,node,trimmed,placement,h,expression);
    } else {
      // Clip the bib-length tuft to the neckline, tapering into the shirt fur.
      const outline = expression==='crying'
        ? 'M0 0H451V274H305Q287 279 277 295Q228 329 182 297Q169 282 144 276H0Z'
        : 'M0 0H368V401H279Q264 424 245 443Q188 470 135 445Q108 431 90 411H0Z';
      const headPrint=softCut(img,outline,2.6);
      if (expression==='crying') {
        lips=registeredMouths(S,node,headPrint,placement,h,expression);
      } else {
      const print = S.print(node,headPrint,h,placement,
        {contact:0, thickness:.013, alphaTest:.08});
      print.traverse(m=>{
        if (!m.isMesh) return;
        if (m.material.side===THREE.DoubleSide) m.visible=false;
        else { m.renderOrder=2; m.material.transparent=true; m.material.depthWrite=false; }
      });
      lips=muzzle(S,node,species,(nx-ax)*scale,(ay-ny)*scale,.9);
      }
    }
    variants[expression] = {node,lips};
  }
  const flapWing = id === 'rooster' ? roosterParts(S,body,original,pivot) : null;
  const coatPoses = id==='fox' ? foxCoatPoses(S,body,spec.height) : null;
  const paws = {
    rabbit:[[126,767],[283,734]], fox:[[62,743],[274,770]],
    rooster:[[287,799],[431,754]], bear:[[94,815],[359,815]],
    dog_spotted:[[138,original.height-4],[230,original.height-9]],
    dog_golden:[[138,original.height-4],[251,original.height-9]],
  }[id].map(([px,py])=>[(px-original.width/2)*k,(original.height-py)*k]);
  function perform(t,voice,{x,z=0,ground=0,y=ground,face='normal',flip=false,walk=0,lean=0,
      tremble=0,flap=0,coatPose,turn=0,scale=1,droop=0,reach=0}) {
    const speaking = voice?.actors.includes(id);
    const mood = variants[face];
    const stride = Math.sin(t*(id==='bear'?5.8:9.3));
    const breath = Math.sin(1.64*t+cx);
    const sob = face==='crying' ? Math.sin(t*11)*.013 : 0;
    foot.visible = true;
    body.rotation.z = lean + .013*breath + walk*stride*.060 + tremble*.028*Math.sin(t*32);
    const a = body.rotation.z;
    const dressed = coatPoses?.[coatPose];
    const sole = Math.min(...(dressed?.soles ?? paws).map(([px,py]) =>
      px*Math.sin(a)+py*Math.cos(a)));
    const lift = Math.max(0,y-ground) + walk*stride**2*.065;
    foot.position.set(x,ground-sole*scale+lift,z);
    foot.rotation.y = turn;
    foot.scale.set(flip?-scale:scale,scale,scale);
    shadow.position.set(0,(ground+.009-foot.position.y)/scale,.019);
    shadow.visible=lift<.85;
    shadow.material.uniforms.strength.value=.52*Math.max(0,1-lift/1.10);
    head.rotation.z = .023*Math.sin(2*t+cy) + sob + (speaking?.026*Math.sin(t*6):0)
      + tremble*.023*Math.cos(t*25) + flap*.074;
    for (const variant of Object.values(variants)) variant.node.visible = variant === mood;
    mood.lips(speaking ? shapes[species][voice.code] : null);
    ears.forEach((ear,i)=>ear.rotation.z=(i?-1:1)*droop*.34);
    if (flapWing) flapWing(t,flap);
    if (elbow) {
      // Fixed-length forearm and upper arm. Shoulder movement follows the lean.
      const reachAmount=Math.min(reach,1.08);
      shoulder.rotation.z=-.28*reachAmount;
      elbow.rotation.z=-1.66*reachAmount;
    }
    if (coatPoses) {
      bareBody.visible=shoulder.visible=head.visible=!dressed;
      for (const pose of Object.values(coatPoses)) pose.print.visible=pose===dressed;
    }
  }
  return {foot, body, head, perform};
}

export async function dialogue(read,timeline) {
  const voices = await Promise.all(timeline.voices.map(async v => ({
    ...v, cues:(await read('../../'+v.cue_file)).mouthCues,
  })));
  return t => {
    const v = voices.find(line => t>=line.start && t<line.end);
    if (!v) return null;
    const dt = t-v.start;
    const cue = v.cues.find(c => dt>=c.start && dt<c.end);
    return {actors:v.actors,code:cue?.value ?? 'X'};
  };
}

export function makeCast(S, world, shapes) {
  const actors = Object.fromEntries(Object.keys(cast).map(id=>[id,puppet(S,world,id,shapes)]));
  return {
    reset() { for (const actor of Object.values(actors)) actor.foot.visible = false; },
    show(id,time,voice,pose) { actors[id].perform(time,voice,pose); },
  };
}