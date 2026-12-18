import * as THREE from 'three';
import { smooth } from './studio.js';

const lerp = THREE.MathUtils.lerp;

export function facialPerformance(tracking, width, height) {
  const eyes = [new THREE.Vector4(), new THREE.Vector4()];
  const lips = new THREE.Vector4();
  const acting = new THREE.Vector4();
  const controls = new THREE.Vector4();
  const chew = {value:0};
  return {
    uniforms: { clayEyes: { value: eyes }, clayLips: { value: lips },
      clayActing: { value: acting }, clayFace: { value: controls }, clayChew:chew },
    pose(cue, segment, blend, t) {
      if (!tracking) return;
      const from = tracking.poses[Math.min(2, segment)];
      const to = tracking.poses[Math.min(2, segment + 1)];
      const coordinates = ([ax, ay, ar, ah], [bx, by, br, bh], output) =>
        output.set(lerp(ax,bx,blend)/width, 1-lerp(ay,by,blend)/height, lerp(ar,br,blend)/width, lerp(ah,bh,blend)/height);
      for (let i=0; i<2; i++) coordinates(from[i], to[i], eyes[i]);
      coordinates(from[2], to[2], lips);
      const mood = cue.expression ?? {};
      const cycle = THREE.MathUtils.euclideanModulo(t + tracking.blinkOffset, tracking.blinkPeriod);
      const blink = Math.max(0, 1 - Math.abs(cycle-.14)/.14);
      const talking = (cue.talk ?? 0) * tracking.speech;
      const cadence = cue.voice ?? Math.max(0, .33 + Math.sin(t*13.7+tracking.blinkOffset)*.34 + Math.sin(t*22.3)*.37);
      const opening = THREE.MathUtils.clamp((mood.open ?? 0) + talking*cadence,0,1);
      const fade = segment===2 ? 1-smooth(.06,.38,blend) : 1;
      acting.set(Math.min(1,blink*1.32), mood.alert ?? 0, mood.smile ?? .19, opening);
      controls.set(fade, mood.look ?? 0, mood.lookY ?? 0, mood.wink ?? 0);
      chew.value=(mood.chew ?? 0)*fade;
    },
  };
}

export const faceGLSL = `
  uniform vec4 clayEyes[2], clayLips, clayActing, clayFace;
  uniform float clayChew;
  vec2 clayEyeWarp(vec2 uv, vec4 eye, float wink) {
    if(eye.z<.001) return uv;
    vec2 p=(uv-eye.xy)/max(eye.zw,vec2(.001));
    float envelope=(1.-smoothstep(.64,1.84,length(p)))*clayFace.x;
    float shutter=clamp(max(clayActing.x,wink),0.,1.);
    float gaze = clayFace.y*.13;
    float y=p.y+(p.y-.15)*shutter*2.4-(clayActing.y*.22)*p.y-clayFace.z*.17;
    return uv+vec2(-gaze,y-p.y)*eye.zw*envelope;
  }
  vec4 clayFaceSample(sampler2D plate,vec2 uv) {
    if(clayFace.x<.001) return texture2D(plate,uv);
    vec2 warped=clayEyeWarp(uv,clayEyes[0],clayFace.w);
    warped+=clayEyeWarp(uv,clayEyes[1],0.)-uv;
    vec2 p=(uv-clayLips.xy)/max(clayLips.zw,vec2(.001));
    float around=1.-smoothstep(.52,1.67,length(p));
    float grin=clayActing.z*clayFace.x;
    warped.x-=p.x*clayLips.z*.20*grin*around;
    warped.y-=(.36*grin*p.x*p.x-.063*grin)*clayLips.w*around;
    warped.y+=.16*clayChew*clayLips.w*around;
    warped.x+=.096*clayChew*clayLips.z*around*p.x;
    vec4 color=texture2D(plate,warped);
    float speaking=clayActing.w*clayFace.x;
    vec2 m=vec2(p.x/(.57+.30*speaking+.23*grin),(p.y+.11-.26*p.x*p.x*grin)/(.062+.59*speaking));
    float cavity=(1.-smoothstep(.77,1.,length(m)))*smoothstep(.14,.35,speaking)*color.a;
    vec3 lip=mix(vec3(.095,.034,.026),vec3(.043,.015,.012),smoothstep(-.07,.69,m.y));
    float tongue=(1.-smoothstep(.56,.94,length(vec2(m.x*1.22,(m.y+.50)*2.3))))*.52;
    lip=mix(lip,vec3(.31,.103,.085),tongue);
    color.rgb=mix(color.rgb,lip,cavity);
    return color;
  }
`;
