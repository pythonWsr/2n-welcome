import * as T from 'three';

// One shared world-space field for the light shaft, dust and metal illumination.
export const beamOrigin=new T.Vector3(-52,90,82);
export const beamTarget=new T.Vector3(-4,12,0);
export const beamDirection=beamTarget.clone().sub(beamOrigin).normalize();
export const beamLength=beamOrigin.distanceTo(beamTarget);
export const beamAngle=.105;
const smooth=T.MathUtils.smoothstep;
const sweep=new T.CatmullRomCurve3([
  [-22,-21,3],[-13,-15,4],[-9,6,4],[-9,29,5],[5,29,5],[23,37,4],[34,40,5]
].map(p=>new T.Vector3(...p)));
const guidePath=new T.CubicBezierCurve3(...[
  [34,37,7],[18,49,39],[37,-2,38],[99,-17,8]
].map(p=>new T.Vector3(...p)));

function createGuideDust(){
  const grains=Array.from({length:11},(_,i)=>({age:.032+i*.012,angle:i*2.3999632}));
  const geometry=new T.BufferGeometry();
  const positions=new T.Float32BufferAttribute(new Float32Array(grains.length*3),3).setUsage(T.DynamicDrawUsage);
  const opacity=new T.Float32BufferAttribute(new Float32Array(grains.length),1).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('aOpacity',opacity);
  const dust=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{uPixel:{value:Math.min(globalThis.devicePixelRatio??1,1.5)}},
    vertexShader:`attribute float aOpacity;uniform float uPixel;varying float vOpacity;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
        gl_PointSize=uPixel*clamp(95./max(1.,-p.z),1.65,3.4);vOpacity=aOpacity*smoothstep(1.,8.,-p.z);}`,
    fragmentShader:`varying float vOpacity;void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(1.,.69,.39,(1.-smoothstep(.08,.48,r))*vOpacity);}`
  }));
  dust.name='opening-guide-dust';dust.frustumCulled=false;
  const point=new T.Vector3(),tangent=new T.Vector3(),side=new T.Vector3(),up=new T.Vector3(0,1,0);
  return {dust,update(flight,strength){
    for(let i=0;i<grains.length;i++){
      const {age,angle}=grains[i],u=Math.max(0,flight-age);
      guidePath.getPointAt(u,point);
      guidePath.getTangentAt(u,tangent);
      side.crossVectors(up,tangent).normalize();
      const radius=.14+age*3.7;
      point.addScaledVector(side,Math.cos(angle+flight*3)*radius);
      point.y+=Math.sin(angle+flight*3)*radius;
      positions.setXYZ(i,point.x,point.y,point.z);
      opacity.setX(i,strength*smooth(flight-age,0,.09)*(1-smooth(age,.055,.174))*.65);
    }
    positions.needsUpdate=true;opacity.needsUpdate=true;
  }};
}

// A single pass, tied to timeline position so reverse scrubbing retraces it.
export function sampleRevealLight(progress,target,reduced=false){
  const hero=Math.min(1,progress*28/6);
  const flight=T.MathUtils.clamp((progress*28-5.38)/2.45,0,1);
  const release=1-smooth(hero,.83,.99);
  const sweepStrength=smooth(hero,.24,.42)*(1-smooth(hero,.69,.87));
  if(reduced)target.copy(beamTarget);
  else sweep.getPoint(smooth(hero,.20,.85),target);
  return {strength:release*(reduced?.45:.78+.48*sweepStrength),flight,
    guideOpacity:reduced?0:smooth(flight,0,.11)*(1-smooth(flight,.71,1))};
}

export function beamWeight(point){
  const delta=point.clone().sub(beamOrigin),axial=delta.dot(beamDirection);
  if(axial<=0||axial>beamLength+12)return 0;
  const radius=Math.max(.5,axial*Math.tan(beamAngle));
  const lateral=delta.addScaledVector(beamDirection,-axial).length()/radius;
  return (1-T.MathUtils.smoothstep(lateral,.55,1))*T.MathUtils.smoothstep(axial,5,25)*(1-T.MathUtils.smoothstep(axial,beamLength,beamLength+12));
}
export function createRevealLight(scene){
  const light=new T.SpotLight(0xe4e9ee,15000,beamLength+30,beamAngle,.75,2);
  light.position.copy(beamOrigin);light.target.position.copy(beamTarget);
  light.castShadow=false;scene.add(light,light.target);
  // Sparse longitudinal ribbons form one soft shaft, with no full-screen pass.
  const group=new T.Group();group.visible=false;group.position.copy(beamOrigin);
  group.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),beamDirection);
  const length=beamLength,radius=length*Math.tan(beamAngle);
  for(let i=0;i<3;i++){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-.2,0,0,.2,0,0,-radius,0,length,radius,0,length],3));
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2]);
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{strength:{value:0}},vertexShader:`varying vec2 vUv;varying float vDepth;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vDepth=-p.z;gl_Position=projectionMatrix*p;}`,fragmentShader:`uniform float strength;varying vec2 vUv;varying float vDepth;void main(){float edge=pow(max(0.,1.-abs(vUv.x*2.-1.)),3.);float endFade=smoothstep(.02,.22,vUv.y)*(1.-smoothstep(.70,1.,vUv.y));gl_FragColor=vec4(.52,.62,.73,edge*endFade*smoothstep(1.,18.,vDepth)*.048*strength);}`});
    const mesh=new T.Mesh(g,m);mesh.rotation.z=i*Math.PI/3;group.add(mesh);
  }
  scene.add(group);

  const guide=new T.Group();guide.name='opening-guide-light';guide.visible=false;scene.add(guide);
  const core=new T.Mesh(new T.SphereGeometry(.64,12,8),new T.MeshBasicMaterial({
    color:0xffead1,transparent:true,depthWrite:false,toneMapped:false,fog:false
  }));
  const glow=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 coords;void main(){coords=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float strength;varying vec2 coords;void main(){float r=length(coords-.5)*2.;gl_FragColor=vec4(1.,.64,.32,exp(-r*r*6.)*(1.-smoothstep(.65,1.,r))*.58*strength);}`
  }));
  const trail=new T.Mesh(new T.TubeGeometry(guidePath,64,.14,5),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{strength:{value:0},head:{value:0}},
    vertexShader:`varying float pathU;void main(){pathU=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float strength;uniform float head;varying float pathU;void main(){float age=head-pathU;if(age<0.||age>.22)discard;float fade=1.-smoothstep(0.,.22,age);gl_FragColor=vec4(1.,.72,.44,fade*fade*strength*.75);}`
  }));
  const wake=createGuideDust();
  guide.add(trail,glow,core,wake.dust);
  const direction=beamDirection.clone(),axis=new T.Vector3(0,0,1);
  const field={direction,length:beamLength,strength:0};
  return {update(progress,camera,reduced){
    const {strength,flight,guideOpacity}=sampleRevealLight(progress,light.target.position,reduced);
    field.length=direction.copy(light.target.position).sub(beamOrigin).length();
    direction.multiplyScalar(1/field.length);field.strength=strength;
    light.intensity=15000*strength;light.distance=field.length+30;
    group.visible=strength>.001;
    if(group.visible){
      group.quaternion.setFromUnitVectors(axis,direction);
      group.scale.setScalar(field.length/beamLength);
      for(const ribbon of group.children)ribbon.material.uniforms.strength.value=strength;
    }
    guide.visible=guideOpacity>.001;
    if(guide.visible){
      guidePath.getPointAt(flight,core.position);glow.position.copy(core.position);
      glow.quaternion.copy(camera.quaternion);
      core.material.opacity=guideOpacity;
      glow.material.uniforms.strength.value=guideOpacity;
      trail.material.uniforms.strength.value=guideOpacity;
      trail.material.uniforms.head.value=flight;
      wake.update(flight,guideOpacity);
    }
    return field;
  }};
}
