import * as T from 'three';
import {pose} from './journey.js';
import {beamAngle,beamDirection,beamLength,beamOrigin} from './reveal-light.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(x,a,b)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function fogVisibility(progress) {
  const clarity=Math.pow(smooth(progress,.01,.72),1.18);
  return T.MathUtils.lerp(.065,.985,clarity);
}
export function fogDensity(distance,progress) {
  return Math.sqrt(-Math.log(fogVisibility(progress)))/Math.max(8,distance);
}
export function fogLayerOpacity(signedDistance,baseOpacity,progress) {
  const crossing=1-smooth(signedDistance,-55,18);
  const thinning=1-.42*smooth(progress,.06,.78);
  return baseOpacity*crossing*thinning;
}
export function dustData(mobile) {
  let seed=71821;
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const count=mobile?6200:11000, positions=new Float32Array(count*3), sizes=new Float32Array(count);
  const camera=new T.PerspectiveCamera(), point=new T.Vector3();
  for(let i=0;i<count;i++) {
    if(i<count*.48) {
      positions.set([(random()-.5)*210,(random()-.5)*180,random()*490-70],i*3);
      sizes[i]=.35+random()*.6;
    } else {
      // Bake dust around the flight corridor once. Never move/recycle it with camera.
      pose(random()*.82,camera,false);
      const close=i>count*.94;
      const radius=close?2+random()*5:8+Math.sqrt(random())*36;
      const angle=random()*Math.PI*2;
      point.set(Math.cos(angle)*radius,Math.sin(angle)*radius,-4-random()*30);
      point.applyQuaternion(camera.quaternion).add(camera.position);
      positions.set(point.toArray(),i*3);
      sizes[i]=close?1.1+random()*.5:.5+random()*.65;
    }
  }
  return {count,positions,sizes};
}
export function atmosphere(scene, mobile) {
  const {positions,sizes}=dustData(mobile);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('aSize',new T.BufferAttribute(sizes,1));
  const dust=new T.ShaderMaterial({transparent:true,depthWrite:false,
    uniforms:{uPixel:{value:Math.min(globalThis.devicePixelRatio??1,1.5)},uBeamOrigin:{value:beamOrigin},
      uBeamDirection:{value:beamDirection},uBeamLength:{value:beamLength},
      uBeamSlope:{value:Math.tan(beamAngle)},uBeamStrength:{value:0},uDustTime:{value:0},uDrift:{value:0}},
    vertexShader:`attribute float aSize;
      uniform float uPixel, uBeamSlope, uBeamLength, uBeamStrength;
      uniform float uDustTime, uDrift;
      uniform vec3 uBeamOrigin, uBeamDirection;
      varying float fade, brightness, opacity, lit;
      void main(){
        vec3 dustPosition=position;
        float seed=fract(sin(dot(position,vec3(.171,.243,.337)))*10943.37);
        float phase=6.2831853*seed;
        lit=0.;
        if(uBeamStrength>0.){
          vec3 delta=position-uBeamOrigin;
          float axial=dot(delta,uBeamDirection);
          vec3 offset=delta-uBeamDirection*axial;
          float lateral=length(offset)/max(.5,axial*uBeamSlope);
          lit=(1.-smoothstep(.55,1.,lateral))*smoothstep(5.,25.,axial)
             *(1.-smoothstep(uBeamLength,uBeamLength+12.,axial))*uBeamStrength;
          float nearMetal=smoothstep(.72,.94,axial/uBeamLength)*lit*uDrift;
          vec3 around=cross(uBeamDirection,offset)/max(2.,length(offset));
          float curl=.64+.3*sin(uDustTime*.66+phase);
          dustPosition+=around*nearMetal*curl+vec3(0.,.15*sin(uDustTime*.53+phase),0.)*nearMetal;
        }
        vec4 p=modelViewMatrix*vec4(dustPosition,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(aSize*165.*uPixel/max(1.,-p.z),1.35*uPixel,7.*uPixel);
        fade=smoothstep(.3,2.2,-p.z)*(1.-smoothstep(150.,320.,-p.z));
        brightness=mix(.30,.52,smoothstep(.7,1.5,aSize));
        float nearCamera=smoothstep(8.,22.,-p.z)*(1.-smoothstep(48.,125.,-p.z));
        float accent=smoothstep(.90,1.14,aSize);
        float breathWeight=min(1.,nearCamera*(.16+.72*accent)+.70*lit)*uDrift;
        // Nearby grains share some of their phase, with a small per-grain offset.
        float breathPhase=dot(position,vec3(.031,.053,.027))+.95*seed;
        float breath=.5+.5*sin(uDustTime*mix(1.65,2.18,seed)+breathPhase);
        brightness=clamp(brightness+.29*lit+breathWeight*(-.11+.35*breath),.16,.84);
        opacity=mix(mix(.52,.85,brightness),.27+.61*breath,breathWeight);
      }`,fragmentShader:`varying float fade, brightness, opacity, lit;
        void main(){vec2 p=(gl_PointCoord-.5)*vec2(1.,1.15);float r=length(p);
          float a=(1.-smoothstep(.12,.5,r))*opacity*fade;
          vec3 tint=mix(vec3(1.),vec3(.88,.95,1.04),min(1.,lit));
          gl_FragColor=vec4(tint*brightness,a);
        }`});
  const points=new T.Points(g,dust);points.name='opening-atmosphere-dust';scene.add(points);
  scene.fog=new T.FogExp2(0x11151a,.004);
  // Several world-fixed banks create one long passage. Each fades before the
  // near plane instead of disappearing when the camera crosses its polygon.
  const fogVertex=`varying vec2 uvW;void main(){uvW=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const fogFragment=`varying vec2 uvW;uniform float uOpacity;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}void main(){vec2 p=uvW*2.-1.;float edge=1.-smoothstep(.25,1.,length(p));float n=noise(uvW*5.)*.55+noise(uvW*14.)*.30+noise(uvW*37.)*.15;gl_FragColor=vec4(.19,.21,.23,edge*n*uOpacity);}`;
  const specs=mobile?[[0,0,235,.10],[-18,8,175,.13],[16,-5,120,.14],[-10,18,72,.11],[8,12,42,.08]]:[[0,0,255,.08],[-20,10,215,.10],[14,-8,175,.12],[-18,5,135,.14],[18,0,98,.13],[-12,20,66,.10],[8,12,40,.07]];
  const layers=specs.map(([x,y,z,base])=>{
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uOpacity:{value:base}},vertexShader:fogVertex,fragmentShader:fogFragment});
    const mesh=new T.Mesh(new T.PlaneGeometry(240,170),material);
    mesh.position.set(x,y,z);mesh.userData.baseOpacity=base;scene.add(mesh);return mesh;
  });
  const focus=new T.Vector3(4,8,0);
  return {update(camera,progress,field,dt=0){
    // Regional updates may tint this shared fog. Start every frame from the
    // original Hero air before the world applies its current regional palette.
    scene.fog.color.set(0x11151a);
    const distance=camera.position.distanceTo(focus);
    scene.fog.density=fogDensity(distance,progress);
    dust.uniforms.uBeamStrength.value=field?.strength??0;
    const motion=dt>0&&field?1-smooth(progress,.82,1):0;
    dust.uniforms.uDrift.value=motion;
    if(motion>0)dust.uniforms.uDustTime.value+=dt;
    if(field){
      dust.uniforms.uBeamDirection.value=field.direction;
      dust.uniforms.uBeamLength.value=field.length;
    }
    for(const layer of layers){
      const signedDistance=layer.position.z-camera.position.z;
      layer.material.uniforms.uOpacity.value=fogLayerOpacity(signedDistance,layer.userData.baseOpacity,progress);
    }
  }};
}
