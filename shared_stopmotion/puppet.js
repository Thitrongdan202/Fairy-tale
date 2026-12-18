import * as THREE from 'three';
import { clay, PUPPET_FPS, smooth } from './studio.js';
import { faceGLSL, facialPerformance } from './face.js';
import { groupAt, pinch } from './miniatures.js';

const turnAngles = [0, 42, 90, 180];
const lerp = THREE.MathUtils.lerp;

function armRig(root, colors) {
  const limbs=groupAt(root);
  const sleeve=clay(colors.sleeve,.9,1.6), skin=clay(colors.hand,.88,1.8);
  const upper=pinch(limbs,sleeve,0,0,0,.086,.2,.085);
  const lower=pinch(limbs,sleeve,0,0,0,.077,.2,.078);
  const hand=groupAt(limbs);
  pinch(hand,skin,0,0,0,.066,.074,.056);
  const fingers=colors.paw===false
    ? [[-.031,.057,.039,.031,.046],[.035,.055,.039,.031,.043]]
    : [[-.029,.048,.032,.029,.047],[.012,.056,.034,.024,.046],[.046,.035,.025,.022,.039]];
  for(const [x,y,z,w,h] of fingers) {
    const finger=pinch(hand,skin,x,y,z,w,h,w*.86,-x*4);
    finger.rotation.x=.22+x*2;
  }
  const shoulder=new THREE.Vector3(), elbow=new THREE.Vector3(), target=new THREE.Vector3(), direction=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  function segment(mesh,a,b) {
    mesh.position.copy(a).lerp(b,.5);
    direction.subVectors(b,a);
    mesh.scale.y=direction.length()*.65;
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  return (cue,yaw,height) => {
    limbs.visible=!!cue.hand && cue.reach>.035;
    if(!limbs.visible) return;
    const side=cue.reachSide ?? 1;
    const localShoulder=new THREE.Vector3(side*.232,height*colors.shoulder,.045);
    localShoulder.applyAxisAngle(up,yaw);
    shoulder.copy(localShoulder);
    target.copy(cue.hand).sub(root.position);
    const relaxed=new THREE.Vector3(side*.265,height*.26,.11).applyAxisAngle(up,yaw);
    target.lerpVectors(relaxed,target,cue.reach);
    elbow.copy(shoulder).lerp(target,.49).add(new THREE.Vector3(side*.054,-.077,.038).applyAxisAngle(up,yaw));
    segment(upper,shoulder,elbow);
    segment(lower,elbow,target);
    hand.position.copy(target);
    hand.quaternion.copy(lower.quaternion);
  };
}

async function loadSet(url) {
  const response = await fetch(new URL('poses.json', url));
  if (!response.ok) throw new Error(`Pose manifest unavailable: ${url}`);
  const { sequences } = await response.json();
  if (sequences?.length !== 3 || sequences.some(frames => !Array.isArray(frames) || frames.length < 3)) {
    throw new Error(`Three interpolated pose sequences are required: ${url}`);
  }
  const paths = [...new Set(sequences.flat())];
  const loader = new THREE.TextureLoader();
  const textures = await Promise.all(paths.map(async path => {
    const texture = await loader.loadAsync(new URL(path, url).href);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return [path, texture];
  }));
  const entries = new Map(textures);
  return sequences.map(frames => frames.map(path => entries.get(path)));
}

function legRig(root, design) {
  const legs=groupAt(root);
  const trouser=clay(design.leg,.91,.41), paw=clay(design.shoe,.87,.56);
  const parts=[-1,1].map(side => ({
    side, upper:pinch(legs,trouser,0,0,0,design.radius,.22,design.radius*.96),
    knee:pinch(legs,trouser,0,0,0,design.radius*.96,design.radius*.93,design.radius*.96),
    shin:pinch(legs,trouser,0,0,0,design.radius*.80,.16,design.radius*.77),
    foot:pinch(legs,paw,0,0,0,design.radius*.85,design.boot?.091:.063,design.boot?.132:.109),
  }));
  for(const {upper,knee,shin,foot} of parts) {
    for (const part of [upper,knee,shin,foot]) part.receiveShadow=false;
  }
  const hip=new THREE.Vector3(), knee=new THREE.Vector3(), ankle=new THREE.Vector3(), direction=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  function fit(mesh,a,b,radius) {
    mesh.position.copy(a).lerp(b,.5);
    direction.subVectors(b,a);
    mesh.scale.y=direction.length()*.50+radius*.65;
    mesh.quaternion.setFromUnitVectors(up,direction.normalize());
  }
  return (cue,height,yaw,shoeOffsets) => {
    legs.visible=cue.seat!==undefined;
    if(!legs.visible) return;
    const sit=cue.sit ?? 0;
    legs.rotation.y=lerp(yaw,cue.seatYaw ?? 0,sit);
    const standingHip=height*design.hip;
    for(const [index,{side,upper,knee:kneecap,shin,foot}] of parts.entries()) {
      const shoe=shoeOffsets[index];
      hip.set(side*design.spacing,lerp(standingHip+.054,cue.seat+.063,sit),lerp(0,.056,sit));
      knee.set(side*(design.spacing+.023*sit)+shoe.x*.38,
        lerp(standingHip*.49,cue.seat-.025,sit)+shoe.y*.64,lerp(.028,.334,sit)+shoe.z*.50);
      ankle.set(side*(design.spacing+.036*sit)+shoe.x,.106+shoe.y,
        lerp(.045,.407,sit)+shoe.z);
      fit(upper,hip,knee,design.radius);
      kneecap.position.copy(knee);
      fit(shin,knee,ankle,design.radius*.78);
      foot.position.set(ankle.x,(design.boot?.083:.058)+shoe.y,ankle.z+.05);
      foot.rotation.set(-shoe.y*2.3,side*.085,0);
    }
  };
}

function footShadow(parent) {
  const material = new THREE.ShaderMaterial({
    uniforms: { opacity: { value: 0.42 } },
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st; uniform float opacity; void main(){float r=length(st-.5)*2.;
      gl_FragColor=vec4(.065,.077,.10,opacity*exp(-r*r*4.6)*(1.-smoothstep(.73,1.,r)));}`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.54), material);
  disc.rotation.x = -Math.PI / 2;
  disc.renderOrder = 1;
  parent.add(disc);
  return disc;
}

export async function clayPuppet(parent, url, height, tracking) {
  const poses = await loadSet(url);
  const imageHeight = poses[0][0].image.height;
  const imageWidth = poses[0][0].image.width;
  const fullHeight = height * imageHeight / (imageHeight - 47);
  const width = fullHeight * imageWidth / imageHeight;
  const root = new THREE.Group();
  parent.add(root);
  const geometry = new THREE.PlaneGeometry(width, fullHeight, 17, 30);
  geometry.translate(0, fullHeight * (0.5 - 26 / imageHeight), 0);
  const neutral = new THREE.Color();
  const face = facialPerformance(tracking,imageWidth,imageHeight);
  const reachingArm=tracking?.limb ? armRig(root,tracking.limb) : null;
  const carryingArm=tracking?.limb ? armRig(root,tracking.limb) : null;
  const indoorLegs=tracking?.legs ? legRig(root,{...tracking.legs,hip:tracking.hip}) : null;
  const legMask={value:0};
  const armMask={value:new THREE.Vector2(0,0)};
  const material = new THREE.MeshBasicMaterial({ map: poses[0][0], side: THREE.DoubleSide, alphaTest: 0.36, color: neutral });
  const warmEdge = { value: 0.14 };
  const edgeSide = { value: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.warmEdge = warmEdge;
    shader.uniforms.edgeSide = edgeSide;
    shader.uniforms.armMask = armMask;
    shader.uniforms.legMask = legMask;
    Object.assign(shader.uniforms,face.uniforms);
    const faceSource=tracking ? faceGLSL : '';
    const faceSample=tracking ? 'clayFaceSample(map,vMapUv)' : 'texture2D(map,vMapUv)';
    shader.fragmentShader = `uniform float warmEdge, edgeSide, legMask; uniform vec2 armMask;\n${faceSource}\n${shader.fragmentShader}`.replace(
      '#include <map_fragment>', `
      #ifdef USE_MAP
        diffuseColor *= ${faceSample};
        diffuseColor.a *= smoothstep(legMask-.008,legMask+.013,vMapUv.y);
        float side=vMapUv.x-.5;
        float strength=side<0. ? armMask.x : armMask.y;
        float mask=smoothstep(.145,.226,abs(side))*smoothstep(.166,.232,vMapUv.y)*(1.-smoothstep(.380,.472,vMapUv.y));
        diffuseColor.a *= 1.-strength*mask;
        float inward=texture2D(map,vMapUv+vec2(edgeSide*.009,.006)).a;
        float edge=diffuseColor.a*(1.-smoothstep(.13,.87,inward));
        vec3 keyTint=mix(vec3(.88,.92,1.0),vec3(1.06,1.00,.91),smoothstep(.055,.91,vMapUv.y));
        diffuseColor.rgb*=keyTint;
        diffuseColor.rgb+=vec3(1.0,.57,.25)*warmEdge*edge*(.36+vMapUv.y*.52);
      #endif`);
  };
  material.customProgramCacheKey = () => tracking ? 'clay-puppet-face' : 'clay-puppet';
  const depthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: poses[0][0], alphaTest: 0.48, side: THREE.DoubleSide });
  depthMaterial.onBeforeCompile=shader=>{
    shader.uniforms.legMask=legMask;
    shader.fragmentShader=`uniform float legMask;\n${shader.fragmentShader}`.replace('#include <alphatest_fragment>',`
      #ifdef USE_MAP
        diffuseColor.a *= smoothstep(legMask-.008,legMask+.013,vMapUv.y);
      #endif
      #include <alphatest_fragment>`);
  };
  const actor = new THREE.Mesh(geometry, material);
  actor.castShadow = true;
  actor.customDepthMaterial = depthMaterial;
  actor.frustumCulled = false;
  root.add(actor);
  const shadowGroup = new THREE.Group();
  root.add(shadowGroup);
  const feet = [footShadow(shadowGroup), footShadow(shadowGroup)];
  const position = geometry.attributes.position;
  position.setUsage(THREE.DynamicDrawUsage);
  const original = position.array.slice();
  let previousTime = -1;
  let previousCue;
  return {
    root, actor,
    animate(cue, t, cameraPosition) {
      root.visible = !!cue;
      if (!cue) { previousCue = null; return; }
      const time = Math.floor((t + 0.000001) * PUPPET_FPS) / PUPPET_FPS;
      if (time === previousTime && cue.key === previousCue) return;
      previousTime = time;
      previousCue = cue.key;
      root.position.set(cue.x, cue.y ?? 0.012, cue.z);
      const yaw = Math.atan2(cameraPosition.x - cue.x, cameraPosition.z - cue.z);
      const angle = THREE.MathUtils.clamp(cue.turn ?? 0, -180, 180);
      const magnitude = Math.abs(angle);
      const segment = magnitude <= turnAngles[1] ? 0 : magnitude <= turnAngles[2] ? 1 : 2;
      const pct = (magnitude - turnAngles[segment]) / (turnAngles[segment + 1] - turnAngles[segment]);
      const map = poses[segment][Math.round(pct * (poses[segment].length - 1))];
      material.map = depthMaterial.map = map;
      face.pose(cue,segment,pct,time);
      material.color.setRGB(...(cue.tint ?? [0.93, 0.94, 1.02]));
      actor.rotation.y = yaw + THREE.MathUtils.degToRad(cue.planeOffset ?? 0);
      const stride = cue.walk ?? 0;
      const phase = (cue.phase ?? time*.96) * Math.PI * 2;
      const lift = .011*(1-Math.cos(phase*2))*stride;
      const stretch = 1 + .007*Math.sin(phase*2)*stride;
      const lean = (cue.lean ?? 0) + .016*Math.sin(phase)*stride;
      const talk=(cue.talk ?? 0)*.018*(cue.voice ?? 0);
      const flip = angle < 0 ? -1 : 1;
      armMask.value.set(0,0);
      for (const [side,weight] of [[cue.reachSide,cue.reach],[cue.carrySide,cue.carryWeight]]) {
        if(side && weight) {
          if(side*flip<0) armMask.value.x=Math.max(armMask.value.x,weight*.95);
          else armMask.value.y=Math.max(armMask.value.y,weight*.95);
        }
      }
      edgeSide.value = flip;
      warmEdge.value = cue.tint?.[2] < .85 ? .11 : .066;
      const bend = cue.bend ?? 0;
      const arm=(cue.grip ?? 0)*(cue.carryHand ? .16 : .8);
      const sitting=cue.sit ?? 0;
      const hip=height*(tracking?.hip ?? .32), knee=hip*.57, seat=cue.seat ?? .42;
      const feetAt=cue.feet ?? [{x:0,y:0,z:0},{x:0,y:0,z:0}];
      reachingArm?.(cue,yaw,height);
      carryingArm?.({hand:cue.carryHand,reach:cue.carryWeight,reachSide:cue.carrySide},yaw,height);
      legMask.value=cue.seat===undefined ? 0 : (tracking?.legs?.matte ?? 0);
      indoorLegs?.(cue,height,yaw,feetAt);
      for (let i = 0; i < position.count; i++) {
        const x = original[i * 3], y = original[i * 3 + 1];
        const yNorm = Math.max(0, y / height);
        const leg = 1 - smooth(.015,.325,yNorm);
        const head = smooth(0.43, 0.73, yNorm);
        const liveliness=(talk+.004*Math.sin(time*2.4))*head;
        const localX = x * flip;
        const shoe=feetAt[localX<0 ? 0 : 1];
        const legWeight=leg*smooth(.008,.095,Math.abs(localX));
        const reach = arm * smooth(0.31, 0.59, Math.abs(x) / (width / 2)) * smooth(0.15, 0.26, yNorm) * (1 - smooth(0.35, 0.47, yNorm));
        const clayRelief = Math.max(0, 1 - (localX / (width * 0.4)) ** 2) * 0.13 * Math.sin(Math.PI * Math.min(1, yNorm));
        const seatedY=y<knee ? y*(seat*.88/knee) : y<hip ? lerp(seat*.88,seat+.027,(y-knee)/(hip-knee)) : y+seat+.027-hip;
        const seatedZ=y<knee ? lerp(.465,.394,smooth(0,knee,y)) : y<hip ? lerp(.394,.072,smooth(knee,hip,y)) : .072;
        position.setXYZ(i, localX / Math.sqrt(stretch) + y * lean + head * liveliness - Math.sign(localX) * 0.124 * reach+legWeight*shoe.x+Math.sign(localX)*.023*leg*sitting,
          lerp(y*stretch+lift*(1-leg),seatedY,sitting) + legWeight*shoe.y + liveliness - yNorm**2*bend*.20 + .29*reach,
          clayRelief+bend*yNorm**2*.24+legWeight*shoe.z+seatedZ*sitting+.16*reach);
      }
      position.needsUpdate = true;
      shadowGroup.rotation.y = yaw;
      const footSpacing = magnitude > 65 && magnitude < 130 ? 0.12 : 0.22;
      for (const [i, foot] of feet.entries()) {
        const shoe=feetAt[i];
        foot.position.set((i ? 1 : -1)*footSpacing+shoe.x,.004+i*.0008,.025+shoe.z+.465*sitting);
        foot.material.uniforms.opacity.value = 0.63 - shoe.y * 3.8;
      }
    },
  };
}
