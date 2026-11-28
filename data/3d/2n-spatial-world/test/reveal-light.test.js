import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {beamWeight,beamOrigin,beamDirection,createRevealLight,sampleRevealLight} from '../src/reveal-light.js';
import {atmosphere,dustData} from '../src/atmosphere.js';
import {pose} from '../src/journey.js';
import {gardenPose} from '../src/garden-path.js';
test('one fixed light field reveals only a small minority of world dust',()=>{
  assert.equal(beamWeight(beamOrigin.clone().addScaledVector(beamDirection,60)),1);
  assert.equal(beamWeight(new Vector3(200,200,200)),0);
  for(const mobile of [true,false]){
    const {positions,count}=dustData(mobile);let illuminated=0;
    for(let i=0;i<count;i++)if(beamWeight(new Vector3().fromArray(positions,i*3))>.1)illuminated++;
    assert.ok(illuminated>50&&illuminated/count<.025);
  }
});

test('only the opening advances the dust breath and the reduced view holds it still',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera();
  const rig=atmosphere(scene,true),reveal=createRevealLight(scene);
  const uniforms=scene.getObjectByName('opening-atmosphere-dust').material.uniforms;
  rig.update(camera,.45,reveal.update(2.7/28,camera,false),.02);
  assert.equal(uniforms.uDustTime.value,.02);
  assert.equal(uniforms.uDrift.value,1);
  rig.update(camera,.88,reveal.update(5.28/28,camera,false),.02);
  assert.equal(uniforms.uDustTime.value,.04);
  assert.ok(uniforms.uDrift.value>0&&uniforms.uDrift.value<1);
  rig.update(camera,.45,reveal.update(2.7/28,camera,true),0);
  assert.equal(uniforms.uDrift.value,0);
  rig.update(camera,1,reveal.update(9/28,camera,false),.02);
  assert.equal(uniforms.uDustTime.value,.04);
  assert.equal(uniforms.uDrift.value,0);
});

test('the metal sweep hands a depth-tested light to Garden and retraces on reverse',()=>{
  const scene=new Scene(),reveal=createRevealLight(scene),target=new Vector3();
  const early=sampleRevealLight(2/28,target).strength;assert.ok(target.x<0);
  sampleRevealLight(5.3/28,target);assert.ok(target.x>30&&early>0);
  const guide=scene.getObjectByName('opening-guide-light'),core=guide.children[2];
  const wake=scene.getObjectByName('opening-guide-dust');
  assert.ok(guide.children.every(o=>o.material.depthTest));
  for(const [aspect,portrait] of [[390/844,true],[320/760,true],[896/414,false]]){
    const camera=new PerspectiveCamera(48,aspect,.2,2400);
    const samples=[];
    for(let frame=0;frame<=100;frame++){
      const units=5.38+2.45*frame/100;
      if(units<6)pose(units/6,camera,portrait);else gardenPose((units-6)/8,camera,portrait);
      camera.updateMatrixWorld();
      reveal.update(units/28,camera,false);
      const p=core.position.clone().project(camera);
      if(core.material.opacity>.12&&guide.visible)assert.ok(Math.abs(p.x)<.99&&Math.abs(p.y)<.8&&Math.abs(p.z)<1,`guide leaves ${aspect} frame at ${units}`);
      samples.push([guide.visible,...core.position.toArray()]);
    }
    for(let frame=99;frame>0;frame--){
      const units=5.38+2.45*frame/100;
      reveal.update(units/28,camera,false);
      if(guide.visible)assert.deepEqual([guide.visible,...core.position.toArray()],samples[frame]);
    }
    reveal.update(6.5/28,camera,true);assert.equal(guide.visible,false);
    reveal.update(6.65/28,camera,false);
    const positions=Array.from(wake.geometry.getAttribute('position').array);
    const opacities=Array.from(wake.geometry.getAttribute('aOpacity').array);
    assert.equal(opacities.length,11);
    assert.ok(opacities.every(opacity=>opacity>0&&opacity<.66));
    for(let i=0;i<positions.length;i+=3)assert.ok(core.position.distanceTo(new Vector3().fromArray(positions,i))<20);
    reveal.update(7.1/28,camera,false);reveal.update(6.65/28,camera,false);
    assert.deepEqual(Array.from(wake.geometry.getAttribute('position').array),positions);
    assert.equal(reveal.update(9/28,camera,false).strength,0);
    assert.equal(guide.visible,false);
  }
});
