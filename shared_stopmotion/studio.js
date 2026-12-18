import * as THREE from 'three';

export const FILM_FPS = 24;
export const PUPPET_FPS = 12;
export const smooth = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);

export function randomSource(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function clay(color, roughness = 0.9, textureScale = 1, grainAxis = 0) {
  const material = new THREE.MeshPhysicalMaterial({
    color, roughness:THREE.MathUtils.clamp(roughness+.025,.88,.92),
    specularIntensity:.23, specularColor:'#e3d4c1', ior:1.42, clearcoat:0,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clayScale = { value: textureScale };
    shader.uniforms.clayGrainAxis = { value: grainAxis };
    shader.vertexShader = `varying vec3 clayPosition;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nclayPosition = position;');
    shader.fragmentShader = `varying vec3 clayPosition;
      uniform float clayScale,clayGrainAxis;
      float clayHash(vec3 p) { return fract(sin(dot(p,vec3(17.13, 71.77, 51.51)))*13758.5453); }
      float clayNoise(vec3 p) {
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        float a=mix(clayHash(i),clayHash(i+vec3(1,0,0)),f.x);
        float b=mix(clayHash(i+vec3(0,1,0)),clayHash(i+vec3(1,1,0)),f.x);
        float c=mix(clayHash(i+vec3(0,0,1)),clayHash(i+vec3(1,0,1)),f.x);
        float d=mix(clayHash(i+vec3(0,1,1)),clayHash(i+vec3(1,1,1)),f.x);
        return mix(mix(a,b,f.y),mix(c,d,f.y),f.z);
      }
      float thumbprint(vec2 uv) {
        vec2 tile=floor(uv), p=fract(uv)-vec2(.53,.46);
        float seed=clayHash(vec3(tile,4.61)), angle=6.28*seed;
        mat2 rot=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
        p=(rot*p)*vec2(1.25,.79);
        float radius=length(p+vec2(.015*sin(p.y*23.),.016*sin(p.x*20.)));
        float band=(1.-smoothstep(.18,.37,radius))*smoothstep(-.35,-.02,p.y+.34*p.x);
        float waves=sin(radius*142.+2.3*p.y+.33*sin(15.*p.x));
        return band*waves*smoothstep(.42,.82,seed)*(1.-smoothstep(.25,1.20,fwidth(radius)*24.));
      }\n${shader.fragmentShader}`.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 clayP=clayPosition*clayScale;
        float clayPixel=max(length(dFdx(clayP)),length(dFdy(clayP)));
        float worked=clayNoise(clayP*4.4), tint=clayNoise(clayP*vec3(2.4,4.7,2.1));
        float pores=smoothstep(.69,.95,clayNoise(clayP*71.))*(1.-smoothstep(.003,.015,clayPixel));
        diffuseColor.rgb*=0.78 + 0.23*worked + 0.13*tint - 0.049*pores;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.065,1.016,.92),.22*tint);
        float grain=0.;
        if(clayGrainAxis>.5) {
          vec3 timber=clayGrainAxis>1.5 ? clayP.yxz : clayP;
          float carved=clayNoise(timber*vec3(.97,5.6,6.2));
          float path=(timber.y+timber.z*.87+.088*sin(timber.x*3.3)+.175*carved)*77.;
          grain=smoothstep(.28,.9,sin(path))*(1.-smoothstep(.44,2.,fwidth(path)));
          diffuseColor.rgb*=1.-.106*grain;
        }
      `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 dx=dFdx(vViewPosition), dy=dFdy(vViewPosition);
        vec3 axis=normalize(abs(cross(dFdx(clayPosition),dFdy(clayPosition)))+vec3(.00001));
        axis=pow(axis,vec3(3.)); axis/=dot(axis,vec3(1.));
        float prints=dot(axis,vec3(thumbprint(clayP.yz*1.6),thumbprint(clayP.xz*1.6),thumbprint(clayP.xy*1.6)));
        float relief=.0075*clayNoise(clayP*6.5)+.00130*prints-.00112*pores-.0019*grain;
        vec3 u=cross(dy,normal), v=cross(normal,dx);
        float volume=dot(dx,u);
        normal=normalize(max(abs(volume), 0.0000001)*normal+sign(volume)*(dFdx(relief)*u+dFdy(relief)*v));
      `);
  };
  return material;
}

export function sculpt(geometry, material, parent, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function studioLights(scene) {
  const sky = new THREE.HemisphereLight('#d9e7f2', '#947d78', 1.24);
  scene.add(sky);
  const key = new THREE.DirectionalLight('#ffe4c9', 2.34);
  key.position.set(-6.4, 10.5, 6.7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 0.4, far: 38 });
  key.shadow.normalBias = 0.026;
  key.shadow.bias = -0.00017;
  key.shadow.radius = 3.9;
  key.shadow.intensity = .76;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffd4ac', .95);
  rim.position.set(8, 5.5, -9);
  scene.add(rim);
  const bounce = new THREE.DirectionalLight('#b3cee8', .52);
  bounce.position.set(5, 2, 8);
  scene.add(bounce);
  return { sky, key, rim, bounce };
}

export function fallingSnow(scene, { count = 530, seed = 178, span = 30 } = {}) {
  const random = randomSource(seed);
  const positions = new Float32Array(3 * count);
  const flakes = Array.from({ length: count }, () => [
    span * (random() - 0.5), random() * 10, span * (random() - 0.5),
    .17 + random()*.47, random()*15, .39 + random()*.89,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('flakeSize', new THREE.Float32BufferAttribute(flakes.map(flake => flake[5]), 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { viewHeight: { value: 900 } },
    transparent: true, depthWrite: true,
    vertexShader: `attribute float flakeSize; uniform float viewHeight; varying float clarity;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(viewHeight*.034*flakeSize/max(.6,-p.z),1.,13.);
      clarity=.66-smoothstep(9.,25.,-p.z)*.43; }`,
    fragmentShader: `varying float clarity; void main(){ float d=length(gl_PointCoord-.5);
      if(d>.49) discard; gl_FragColor=vec4(.83,.91,1.,clarity*(1.-smoothstep(.06,.49,d))); }`,
  });
  const snow = new THREE.Points(geometry, material);
  snow.frustumCulled = false;
  snow.renderOrder = 9;
  scene.add(snow);
  return (t, height) => {
    material.uniforms.viewHeight.value = height;
    for (let i = 0; i < flakes.length; i++) {
      const [x, y, z, speed, phase] = flakes[i];
      const drift=.075*t+.39*Math.sin(t*.51+phase)+.14*Math.sin(t*1.6+phase*2);
      positions.set([THREE.MathUtils.euclideanModulo(x + drift + span / 2, span) - span / 2,
        THREE.MathUtils.euclideanModulo(y-t*speed+.12*Math.sin(t*.82+phase),10),z+.27*Math.cos(t*.38+phase)],i*3);
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

function macroLens(renderer, width, height, camera) {
  const target = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(width, height, THREE.UnsignedIntType);
  const material = new THREE.ShaderMaterial({
    uniforms: {
      plate: { value: target.texture }, sceneDepth: { value: target.depthTexture },
      pixel: { value: new THREE.Vector2(1 / width, 1 / height) }, focus: { value: 7 },
      clip: { value: new THREE.Vector2(camera.near, camera.far) }, strength: { value: 1 },
    },
    vertexShader: `varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st; uniform sampler2D plate, sceneDepth;
      uniform vec2 pixel, clip; uniform float focus, strength;
      float depth(vec2 uv){float z=texture2D(sceneDepth,uv).r;return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));}
      float coc(float d, vec2 uv){float band=focus+(uv.y-.49)*focus*.17;
        float delta=(d-band)/max(d,1.); float up=delta<0.?25.:13.;
        return strength*min(up,max(abs(delta)-.105,0.)*up*1.48);}
      void main(){float d=depth(st), blur=coc(d,st);
        vec3 sum=2.0*texture2D(plate,st).rgb; float weight=2.0;
        for(int i=0;i<27;i++){
          float j=float(i)+.5, ang=j*2.3999632;
          vec2 p=clamp(st+vec2(cos(ang),sin(ang))*sqrt(j/27.)*pixel*blur,.0,1.);
          float other=depth(p); vec3 color=texture2D(plate,p).rgb;
          float w=(0.9-smoothstep(.025,.35,abs(other-d)/max(d,1.))*.65)*(1.+.17*smoothstep(1.,3.,max(max(color.r,color.g),color.b)));
          sum+=color*w; weight+=w;
        }
        vec2 v=(st-.5)*vec2(1.03,1.13); float edge=1.-.17*smoothstep(.27,.70,length(v));
        gl_FragColor=vec4(sum*edge/weight,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float value=dot(gl_FragColor.rgb,vec3(.2126,.7152,.0722));
        vec3 saturation=mix(vec3(value),gl_FragColor.rgb,1.08);
        gl_FragColor.rgb=clamp(saturation-(1.-smoothstep(.18,.54,value))*.025,0.,1.);
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
        gl_FragColor.rgb+=grain*.010*(1.-smoothstep(.24,.90,dot(gl_FragColor.rgb,vec3(.299,.587,.114))));
      }`,
    depthTest: false, depthWrite: false,
  });
  const screen = new THREE.Scene();
  screen.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  const flat = new THREE.Camera();
  return (scene, settings) => {
    material.uniforms.focus.value = settings.focus;
    material.uniforms.strength.value = settings.blur ?? 1;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(screen, flat);
  };
}

export function filmStudio({ scene, width, height }) {
  const camera = new THREE.PerspectiveCamera(33, width / height, 0.12, 95);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = 1.02;
  document.body.append(renderer.domElement);
  const lens = macroLens(renderer, width, height, camera);
  const anchor = new THREE.Vector3();
  const focus = new THREE.Vector3();
  return {
    camera, renderer, vertical: height > width,
    draw(view, stage = scene) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
      camera.position.fromArray(view.eye);
      anchor.fromArray(view.target);
      camera.lookAt(anchor);
      camera.updateMatrixWorld();
      focus.fromArray(view.focus ?? view.target).applyMatrix4(camera.matrixWorldInverse);
      lens(stage, { focus: Math.max(camera.near, -focus.z), blur: view.blur });
    },
  };
}
