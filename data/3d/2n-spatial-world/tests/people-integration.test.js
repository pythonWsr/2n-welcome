import {createGesturePlayback} from '../src/gesture-playback.js';
import {createPeopleScrollMotion} from '../src/people-distance.js';
import {echoWordmarkCue,ECHO_LIGHTS_FINISH} from '../src/road-story/echo.js';
import {ROAD_READING_STOPS} from '../src/road-story/path.js';
import * as manualEntry from '../src/manual-history-entry.js';
const {limitManualHistoryEntry,manualHistoryEntryEnd,limitManualParticleEnding,limitManualHistoryReverse}=manualEntry;
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createPeopleRoute,resizeCourtyard,sampleCourtyard} from '../src/people-courtyard.js';
const fixture={leaders:[{id:'ending',name:'Leader',role:'Role',intro:'Intro'}],members:Array.from({length:15},(_,i)=>`Member ${i}`)};
const metrics={members:Array.from({length:15},()=>({minX:0,minY:0,maxX:4,maxY:1,glyphs:[[0,0,1,1]]}))};
import * as THREE from 'three';
import {Text} from 'troika-three-text';
import {createPeopleGallery} from '../src/people-gallery.js';
import {normalizeHistory} from '../src/guild-history-data.js';
const historyData=JSON.parse(readFileSync(new URL('../content/history.json',import.meta.url)));
import {createAutoplay} from '../src/autoplay.js';
import {lookbackPose,STORY_UNITS} from '../src/lookback.js';
import {pose} from '../src/journey.js';
import {gardenPose} from '../src/garden-path.js';
import {oceanPose} from '../src/ocean-production.js';
import {junglePose} from '../src/jungle-production.js';
import {hellPose} from '../src/hell-production.js';
import {scrollProgress} from '../src/viewport.js';
import {createClosureView} from '../src/guild-closure-view.js';
import {createMonument} from '../src/monument.js';
import {historyTimeToDistance} from '../src/guild-history-route.js';
import {NEXT_UNITS,PARTICLE_ENDING_SECONDS,particleEndingEnabled} from '../src/guild-next-route.js';
import {renderMemoryPreview} from '../src/guild-memory-preview.js';

const api=await import('../src/people-story.js').catch(()=>({}));
const requireApi=()=>assert.equal(typeof api.sampleStoryPose,'function','appended story scheduler is missing');
const camera=()=>new THREE.PerspectiveCamera(48,414/896,.2,2400);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);

test('same physical scroll offset keeps every old camera shot and original 28-unit coordinate',()=>{
 requireApi();
 const oldCamera=camera(),nextCamera=camera();
 const samples=[
  [3,()=>pose(.5,oldCamera,true)],
  [10,()=>gardenPose(.5,oldCamera,true)],
  [17,()=>oceanPose(.5,oldCamera,true)],
  [22,()=>junglePose(.5,oldCamera)],
  [25,()=>hellPose(.25,oldCamera)],
  [41.2,()=>lookbackPose(.5,oldCamera)],
  [55.2,()=>lookbackPose(1,oldCamera)],
 ];
 for(const [units,oldPose] of samples){
  const progress=api.scrollToStory(units*896/(api.TOTAL_UNITS*896));
  near(progress,units/28);
  const old=oldPose(),next=api.sampleStoryPose(progress,nextCamera,true);
  for(const key of ['position','target'])old[key].forEach((v,i)=>near(next[key][i],v));
  assert.ok(nextCamera.quaternion.angleTo(oldCamera.quaternion)<1e-7);
 }
});

test('direct ending seek, reverse drag and portrait/landscape resize are absolute samples',()=>{
 requireApi();
 const cam=camera(),end=api.scrollToStory(1);
 near(api.chapterAt(end).peopleT,1);
 assert.equal(api.chapterAt(end).chapter,'next');
 const before=api.sampleStoryPose(api.scrollToStory(.88),cam,true);
 api.sampleStoryPose(end,cam,true);
 assert.deepEqual(api.sampleStoryPose(api.scrollToStory(.88),cam,true),before);
 const progress=api.scrollToStory(.88);
 const retained=api.storyToScroll(progress);
 cam.aspect=896/414;cam.updateProjectionMatrix();
 const landscape=api.sampleStoryPose(progress,cam,false);
 assert.ok(landscape.position.every(Number.isFinite));
 near(api.scrollToStory(retained),progress);
 cam.aspect=414/896;cam.updateProjectionMatrix();
 assert.deepEqual(api.sampleStoryPose(progress,cam,true),before);
 near(api.chapterAt(api.scrollToStory(55.2/api.TOTAL_UNITS)).peopleT,0);
 assert.equal(api.chapterAt(api.scrollToStory(55.2/api.TOTAL_UNITS)).chapter,'lookback');
});

test('paced autoplay preserves old speed and inverts every route reading window',()=>{
 const route=resizeCourtyard(createPeopleRoute(fixture),{width:414,height:896,glyphMetrics:metrics});
 assert.equal(typeof api.autoplayToScroll,'function');
 const duration=api.autoplayDuration(route),player=createAutoplay(duration);player.toggle(0,true);
 near(api.autoplayToScroll(player.advance(75),route)*api.TOTAL_UNITS,27.6);
 near(api.autoplayToScroll(player.advance(75),route)*api.TOTAL_UNITS,55.2);
 for(const w of route.windows){
  const seconds=(w.readEnd-w.readStart)*route.seconds;
  near(seconds,route.stations[w.stationIndex].readSeconds);
 }
 for(let i=0;i<=1000;i++)near(api.scrollToAutoplay(api.autoplayToScroll(i/1000,route),route),i/1000);
 near(api.autoplayToScroll(player.advance(route.seconds+36),route),api.NEXT_START_UNITS/api.TOTAL_UNITS);assert.equal(player.playing,true);
 near(api.autoplayToScroll(player.advance(16),route),1);assert.equal(player.playing,false);
});

test('semantic remap retains original member inside changed subwindow numbering',()=>{
 const base=createPeopleRoute(fixture),narrow=resizeCourtyard(base,{width:320,height:568}),wide=resizeCourtyard(base,{width:896,height:414,glyphMetrics:metrics});
 const i=narrow.stations.findIndex(s=>s.kind==='member'&&s.memberIndices.includes(6)),w=narrow.windows[i],t=w.readStart+(w.readEnd-w.readStart)*.37;
 const token=api.capturePeoplePosition(narrow,t);assert.ok(narrow.stations[i].memberIndices.includes(token.memberIndex));
 const next=api.restorePeoplePosition(wide,token),j=wide.windows.findIndex(w=>next>=w.start&&next<=w.end);
 assert.ok(wide.stations[j].memberIndices.includes(token.memberIndex));near((next-wide.windows[j].readStart)/(wide.windows[j].readEnd-wide.windows[j].readStart),.37);
});

// The GPU/text boundary is replaced; the actual entry script and scheduler run.
// This catches adding people to the original ready gate or seeking on retry.
function entry({floatBuffers=true,constructionError=false,preparationError=false,reduced=false,late=false,galleryFactory,data=fixture,openingFailure=false,historyFailure=false,preview=false,cacheWarmFrames=0,gestures=false,scrollQuantum=0,echo=false}={}){
 const classes=new Set(),events=new Map(),elements=new Map(),calls={distancePrepared:[],distanceCancelled:[],prepare:0,historyPrepare:0,history:[],next:[],captures:0,memory:[],people:[],companion:[],scroll:[],render:0,shots:[],routes:[]};
 const element=id=>{
  if(!elements.has(id))elements.set(id,{hidden:false,dataset:{},style:{setProperty(name,value){this[name]=value;}},classList:{add(){},remove(){}},textContent:'',setAttribute(){},querySelector(){return element(id+'-span');},addEventListener(type,fn){events.set(id+':'+type,fn);}});
  return elements.get(id);
 };
 let complete;
 let frame,resize,oldReady=false,now=0,scrollY=0,currentReduced=reduced,cacheTicks=0,applyScroll=null;
 const resource=()=>({group:new THREE.Group(),ready:true,prepare:async()=>{},update(){},resize(){},capture(){},install(){},prepared:7,displayPrepared:14});
 const companion=resource();companion.captureChain=()=>{calls.captures++;return [];};let openingAttempts=0;companion.prepare=async()=>{openingAttempts++;if(openingFailure&&openingAttempts===1)throw new Error('network interrupted');};companion.update=(...args)=>calls.companion.push(args);
 const gallery=galleryFactory?galleryFactory():resource();
 if(!galleryFactory){gallery.ready=false;gallery.error=null;
 gallery.glyphMetrics={members:[]};
 gallery.resize=(aspect,height=896)=>gallery.route=resizeCourtyard(gallery.route,{width:aspect*height,height,glyphMetrics:gallery.glyphMetrics});
 gallery.adoptRoute=route=>gallery.route=route||createPeopleRoute(data);
 gallery.prepare=gallery.retry=async()=>{calls.prepare++;if(late)await new Promise(resolve=>complete=resolve);if(preparationError){gallery.error=new Error('font timeout');throw gallery.error;}gallery.glyphMetrics=metrics;gallery.resize(gallery.route.viewport.width/gallery.route.viewport.height,gallery.route.viewport.height);gallery.ready=true;};
 gallery.update=(...args)=>calls.people.push(args);}
 const updateGallery=gallery.update;gallery.update=(...args)=>{calls.people.push(args);return updateGallery(...args);};
 const world={loading:{failures:{},counts:{}},groundStatus:'ready',prepare:async()=>{},update(){}};
 const view={width:414,height:896,range:api.TOTAL_UNITS*896};
 const roads={group:new THREE.Group(),ready:echo,install(){},captureEntry(){},prepare:async()=>{}};
 const echoView={group:new THREE.Group()};
 class Renderer{extensions={has:()=>floatBuffers};setClearColor(){}setPixelRatio(v){this.ratio=v;}getPixelRatio(){return this.ratio;}setSize(){}initTexture(){}render(scene,cam){calls.render++;calls.shots.push(cam.position.toArray());calls.routes.push(gallery.route);}setAnimationLoop(fn){frame=fn;}}
 const context={createGesturePlayback,ROAD_READING_STOPS,createGuildRoadStory:()=>({group:new THREE.Group(),ready:false,install(){},captureEntry(){},prepare:async()=>{}}),particleEndingEnabled,limitManualHistoryEntry,manualHistoryEntryEnd,limitManualParticleEnding,limitManualHistoryReverse,renderMemoryPreview,createMemoryScene:()=>({group:new THREE.Group(),assetCount:14,get particleEndingReady(){return cacheTicks>=cacheWarmFrames;},warmParticleEnding(){cacheTicks++;},prepareParticleEnding(){},invalidateParticleEnding(){cacheTicks=0;calls.invalidated=(calls.invalidated||0)+1;},setPreview(){},update(state,camera){calls.memory.push(state);camera.position.set(0,0,100);},shot:{target:[0,0,0]},install(){}}),URLSearchParams,location:{search:(preview?'?historyPreview=1&':'?')+'ending=classic&playback='+(gestures?'gesture':'legacy')},...api,THREE:{...THREE,WebGLRenderer:Renderer},oceanPose,createAutoplay,junglePose,hellPose,lookbackPose,RETURN_START:27.2/28,RETURN_UNITS:28,STORY_UNITS:55.2,pose,gardenPose,scrollProgress,
  createNextView(){const view=resource();view.readingBounds=new THREE.Box3();view.update=state=>calls.next.push(state);return view;},createMonument,normalizeHistory,historyData,createHistoryView(){const h=resource();h.ready=false;h.readingBounds=new THREE.Box3();h.update=state=>{if(Number.isFinite(state.historyT))calls.history.push(state);};h.prepare=async()=>{calls.historyPrepare++;if(historyFailure&&calls.historyPrepare===1)throw new Error('font unavailable');h.ready=true;};return h;},createLighting(){},createRevealLight(){return {update(){}};},atmosphere:()=>({update(){}}),createBiomes:()=>world,createCompanionship:()=>companion,createMapFlowers:resource,createRegionNames:resource,
  cancelPendingModelLoads(){},createLoadingIntro:()=>({update:({allReady})=>({locked:!allReady,speed:1})}),attachIntroInput(){},allBiomesReady:()=>oldReady,warmBiomeResources:async()=>{},prepareBiomePetals:async()=>{},
  createBiomePetalCatalog:()=>({update(){},loadedCount:0}),
  createPeopleRoute,resizeCourtyard,createPeopleScrollMotion,peopleData:data,createPeopleGallery(data,route){if(!galleryFactory)gallery.route=route||createPeopleRoute(data);if(constructionError)throw new Error('invalid record');return gallery;},
  preparePeopleDistance(route){calls.distancePrepared.push(route);return ()=>calls.distanceCancelled.push(route);},
  stableViewport(fn){resize=fn;fn(view,null);return()=>view;},
  document:{body:{append(){}},createElement:tag=>({...element(`preview-${tag}`),append(){},querySelectorAll(){return[];}}),querySelector:s=>element(s.slice(1)),documentElement:{classList:{toggle(name,on){if(on)classes.add(name);else classes.delete(name);},add(name){classes.add(name);},remove(name){classes.delete(name);}}},addEventListener(){}},
  matchMedia:query=>({get matches(){return query.includes('prefers-reduced-motion')&&currentReduced;}}),devicePixelRatio:1,performance:{now:()=>now},setTimeout:()=>1,clearTimeout(){},requestIdleCallback(){},window:{},
  addEventListener(type,fn){events.set(type,fn);},scrollTo({top}){const next=scrollQuantum?Math.floor(top/scrollQuantum)*scrollQuantum:top;if(applyScroll)applyScroll=()=>{scrollY=next;};else scrollY=next;calls.scroll.push(top);},get scrollY(){return scrollY;},
 };
 if(echo)Object.assign(context,{createGuildRoadStory:()=>roads,createFiveRealmEcho:()=>echoView,
  echoWordmarkCue,ECHO_LIGHTS_FINISH,NEXT_UNITS,PARTICLE_ENDING_SECONDS,location:{search:'?roadPreview=3'},
  renderRoadStory({chapter}){calls.shots.push(chapter);echoView.group.userData.time=chapter.nextT*PARTICLE_ENDING_SECONDS;}});
 vm.runInNewContext(readFileSync(new URL('../src/main.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,''),context);
 return {calls,gallery,elements,events,classes,get openingAttempts(){return openingAttempts;},complete(){complete();},setReduced(value){currentReduced=value;},async settle(){await new Promise(resolve=>setImmediate(resolve));},tick(){now+=20;frame(now);},open(){oldReady=true;},seek(p){scrollY=p*view.range;},move(pixels){scrollY=Math.max(0,Math.min(view.range,scrollY+pixels));},deferScroll(){applyScroll=()=>{};return ()=>{applyScroll();applyScroll=null;};},resize(height=414,width=896){const old={...view};view.width=width;view.height=height;view.range=api.TOTAL_UNITS*height;resize(view,old);}};
}

test('ready memory petals can show preview despite an unrelated opening resource failure',async()=>{
 const app=entry({preview:true,openingFailure:true});await app.settle();app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'memory-preview');
 assert.equal(app.elements.get('loading-status').hidden,true);
 assert.ok(app.calls.historyPrepare>0);
});

test('history survives orientation change, reversed seeks and five replays without rebuilding resources',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS-.05)/28,app.gallery.route));app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history');
 const t=Number(app.elements.get('world').dataset.historyProgress),prepared=app.calls.prepare;
 app.resize();app.tick();assert.equal(Number(app.elements.get('world').dataset.historyProgress),t);
 assert.equal(app.elements.get('replay').hidden,true);
 app.seek(1);app.tick();assert.equal(app.elements.get('replay').hidden,false);
 for(let i=0;i<5;i++){
  app.events.get('replay:click')({stopPropagation(){}});app.tick();
  assert.equal(app.elements.get('world').dataset.progress,'0.000');assert.equal(app.elements.get('replay').hidden,true);
  app.seek(api.storyToScroll((api.NEXT_START_UNITS-.05)/28,app.gallery.route));app.tick();assert.equal(app.elements.get('replay').hidden,true);
  app.seek(1);app.tick();assert.equal(app.elements.get('replay').hidden,false);
 }
 assert.equal(app.calls.prepare,prepared);
 app.seek(.85);app.tick();assert.equal(app.elements.get('replay').hidden,true);
 assert.equal(app.calls.companion.at(-1)[4],null);
});

test('history and replay remain available when people font preparation failed',async()=>{
 const app=entry({reduced:true,preparationError:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});app.seek(api.storyToScroll(api.NEXT_START_UNITS/28,app.gallery.route));app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history');
 assert.equal(app.elements.get('people-status').hidden,true);
 app.events.get('replay:click')({stopPropagation(){}});app.tick();assert.equal(app.elements.get('world').dataset.progress,'0.000');
});

test('people font failure cannot lock original opening; retry and resize do not reset camera progress',async()=>{
 requireApi();
 const app=entry({preparationError:true});
 assert.equal(app.calls.prepare,0,'font work competes with opening preparation');
 await app.settle();
 assert.equal(app.calls.prepare,1);
 app.open();app.tick();
 assert.equal(app.elements.get('world').dataset.loadingIntro,'false');
 app.events.get('pointerdown')({target:{closest:()=>false}});
 const readingTarget=(api.LEGACY_TOTAL_UNITS-1)/28;
 app.seek(api.storyToScroll(readingTarget,app.gallery.route));for(let i=0;i<680;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'people');
 const before=Number(app.elements.get('world').dataset.progress);
 assert.equal(before,Number(readingTarget.toFixed(3)));
 app.events.get('retry-people:click')({stopPropagation(){}});await app.settle();
 app.tick();near(Number(app.elements.get('world').dataset.progress),before);
 app.resize();app.tick();near(Number(app.elements.get('world').dataset.progress),before);
 app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 const playing=app.elements.get('autoplay').textContent;assert.equal(playing,'暂停播放');
 const scrollCalls=app.calls.scroll.length;
 app.events.get('retry-people:click')({stopPropagation(){}});await app.settle();assert.equal(app.calls.scroll.length,scrollCalls,'retry seeks during playback');
 app.events.get('pointerdown')({target:{closest:selector=>selector.includes('#retry-people')}});app.tick();
 assert.equal(app.elements.get('autoplay').textContent,'暂停播放','retry pointer unexpectedly takes story control');
 app.events.get('wheel')({type:'wheel',target:{closest:selector=>selector.includes('#retry-people')}});app.tick();
 assert.equal(app.elements.get('autoplay').textContent,'自动播放','wheel over status must immediately pause');
 app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 app.events.get('touchstart')({target:{closest:()=>false}});app.tick();
 assert.equal(app.elements.get('autoplay').textContent,'自动播放');
 app.gallery.ready=true;app.gallery.error=null;app.tick();
 assert.equal(app.elements.get('people-status').hidden,true,'late sync recovery leaves stale failure');
 assert.ok(app.calls.render>0);
});

test('invalid people content preserves the original scene and intro',async()=>{
 requireApi();
 const app=entry({constructionError:true});await app.settle();app.open();app.tick();
 assert.equal(app.elements.get('world').dataset.loadingIntro,'false');
 assert.ok(app.calls.render>0);
});

test('reduced motion reaches appended ending while gallery and companion receive no drift time',async()=>{
 requireApi();
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'next');
 assert.equal(app.elements.get('world').dataset.peopleProgress,'1.000');
 const companion=app.calls.companion.at(-1),gallery=app.calls.people.at(-1);
 near(companion[0],1);near(companion[1],0);near(companion[2],1);
 near(gallery[0],1);near(gallery[2],0);assert.equal(gallery[3],true);
});

test('reduced-motion manual input reads forward and backward without smoothing or forced ending',async()=>{
 requireApi();
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 for(const scroll of [.88,.4,.93]){
  app.seek(scroll);app.tick();
  near(Number(app.elements.get('world').dataset.progress),Number(api.scrollToStory(scroll,app.calls.routes.at(-1)).toFixed(3)));
  near(app.calls.companion.at(-1)[1],0);
 }
 const before=app.elements.get('world').dataset.progress;
 app.setReduced(false);app.tick();assert.equal(app.elements.get('world').dataset.progress,before);
 app.setReduced(true);app.tick();assert.equal(app.elements.get('world').dataset.progress,before);
});

test('turning reduced motion on mid-opening holds the current shot rather than jumping to ending',async()=>{
 requireApi();
 const app=entry();await app.settle();app.open();for(let i=0;i<50;i++)app.tick();
 const before=app.elements.get('world').dataset.progress;
 app.setReduced(true);app.tick();assert.equal(app.elements.get('world').dataset.progress,before);
 for(let i=0;i<50;i++)app.tick();assert.equal(app.elements.get('world').dataset.progress,before);
});

test('late glyph completion retains actual camera pose and shared route during people reading',async()=>{
 const app=entry({late:true,reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});const readingScroll=api.storyToScroll((55.2+api.PEOPLE_UNITS*.9)/28,app.gallery.route);app.seek(readingScroll);app.tick();
 const pose=app.calls.shots.at(-1),route=app.calls.routes.at(-1);
 const physical=sampleCourtyard(route,api.chapterAt(api.scrollToStory(readingScroll,route)).peopleT,414/896);
 pose.forEach((v,i)=>near(v,physical.position[i]));
 app.complete();await app.settle();app.tick();
 assert.deepEqual(app.calls.shots.at(-1),pose);assert.equal(app.calls.routes.at(-1),route);
 assert.equal(app.calls.companion.at(-1)[3],route);
 app.resize();app.tick();assert.notEqual(app.calls.routes.at(-1),route);
 assert.equal(app.calls.companion.at(-1)[3],app.calls.routes.at(-1));
});

test('missing route preserves old ending for every requested people sample',()=>{
 const old=lookbackPose(1,camera());
 for(const t of [.1,.5,1])assert.deepEqual(api.sampleStoryPose((55.2+api.PEOPLE_UNITS*t)/28,camera(),true),old);
});

test('base route namespaces route-owned IDs while preserving original person IDs',()=>{
 const route=createPeopleRoute({leaders:[{id:'entry',name:'A',role:'R'},{id:'ending',name:'B',role:'R'},{id:'members-0',name:'C',role:'R'}],members:['M']});
 assert.equal(new Set(route.stations.map(s=>s.id)).size,route.stations.length);
 assert.deepEqual(route.stations.filter(s=>s.kind==='leader').map(s=>s.personId),['entry','ending','members-0']);
});

test('entry toggle and resize preserve reading member and active time mapping',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});app.seek(.91);app.tick();
 const route=app.calls.routes.at(-1),t=Number(app.elements.get('world').dataset.peopleProgress);
 const token=api.capturePeoplePosition(route,t);
 const before=Number(app.elements.get('world').dataset.progress);
 app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 const step=Number(app.elements.get('world').dataset.progress)-before;assert.ok(step>=0&&step<.01);
 app.resize();app.tick();
 assert.equal(app.elements.get('autoplay').textContent,'暂停播放');
 const next=app.calls.routes.at(-1),actual=api.capturePeoplePosition(next,Number(app.elements.get('world').dataset.peopleProgress));
 assert.equal(actual.kind,token.kind);assert.equal(actual.sourceStationId,token.sourceStationId);
 if(token.kind==='member')assert.ok(next.stations.some(s=>s.memberIndices.includes(token.memberIndex)&&s.sourceStationId===actual.sourceStationId));
 for(const type of ['pointerdown','keydown']){
  app.events.get(type)({type,key:'PageDown',target:{closest:()=>false}});app.tick();
  assert.equal(app.elements.get('autoplay').textContent,'自动播放');
  app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 }
});

test('actual gallery late measurement publishes on the existing route before first ready frame',async()=>{
 const sync=Text.prototype.sync;let release,held=false;
 Text.prototype.sync=function(){
  const publish=()=>{this._textRenderInfo={glyphBounds:new Float32Array([0,-.5,4,.5])};this.dispatchEvent({type:'synccomplete'});};
  if(this.text==='Member 0'&&!held){held=true;release=publish;}else publish();
 };
 let app;
 try{
  app=entry({reduced:true,galleryFactory:()=>createPeopleGallery(fixture,createPeopleRoute(fixture))});
  await app.settle();assert.equal(typeof release,'function');app.open();app.tick();
  app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
  const w=app.gallery.route.windows[app.gallery.route.stations.findIndex(s=>s.kind==='member'&&s.memberIndices.includes(6))];
  app.seek(api.storyToScroll((55.2+api.PEOPLE_UNITS*(w.readStart+w.readEnd)/2)/28,app.gallery.route));app.tick();
  const route=app.calls.routes.at(-1),pose=app.calls.shots.at(-1);
  release();await app.settle();assert.equal(app.gallery.ready,true);
  app.tick();assert.equal(app.gallery.route,route);assert.deepEqual(app.calls.shots.at(-1),pose);
  app.tick();await app.settle();app.tick();
  assert.equal(app.gallery.route,route);assert.deepEqual(app.calls.shots.at(-1),pose);
  const t=app.calls.companion.at(-1)[2],station=route.stations[route.windows.findIndex(w=>t>=w.start&&t<=w.end)];
  assert.equal(station.kind,'member');const visible=[];app.gallery.group.traverse(o=>{if(o instanceof Text&&o.visible&&o.userData.memberIndex!==undefined)visible.push(o.userData.memberIndex);});
  assert.ok(visible.includes(station.memberIndices[0]),'ready member pool never publishes on deferred route');
 }finally{app?.gallery.dispose();Text.prototype.sync=sync;}
});

test('invalid content route cannot prevent reduced old world return or start playback',async()=>{
 const app=entry({reduced:true,data:{leaders:[{id:'bad',name:'',role:'R'}],members:[]}});
 await app.settle();app.open();app.tick();
 assert.equal(app.elements.get('world').dataset.loadingIntro,'false');
 assert.equal(app.elements.get('autoplay').textContent,'自动播放');
 assert.deepEqual(app.calls.shots.at(-1),lookbackPose(1,camera()).position);
 assert.equal(app.calls.companion.at(-1)[3],null);
});

test('reverse courtyard seeks restore pristine historical camera orientation and up in every old chapter',()=>{
 const route=createPeopleRoute(fixture);
 for(const peopleT of [.5,1])for(const units of [3,10,17,22,25,41.2,55.2]){
  const shared=camera(),pristine=camera();
  api.sampleStoryPose((55.2+api.PEOPLE_UNITS*peopleT)/28,shared,true,route);
  const expected=api.sampleStoryPose(units/28,pristine,true);
  const actual=api.sampleStoryPose(units/28,shared,true,route);
  assert.deepEqual(actual,expected);assert.deepEqual(shared.up.toArray(),pristine.up.toArray());
  assert.ok(shared.quaternion.angleTo(pristine.quaternion)<1e-7,`old orientation changed at ${units}`);
 }
 const shared=camera(),pristine=camera();
 api.sampleStoryPose((55.2+9)/28,shared,true,route);
 assert.deepEqual(api.sampleStoryPose(api.LEGACY_TOTAL_UNITS/28,shared,true),lookbackPose(1,pristine));
 assert.deepEqual(shared.up.toArray(),pristine.up.toArray());
 assert.ok(shared.quaternion.angleTo(pristine.quaternion)<1e-7);
});

test('entry applies manual distance inverse, and play/pause retain the rendered shot',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 for(const scroll of [.81,.91,.99,.87]){
  app.seek(scroll);app.tick();const route=app.calls.routes.at(-1);
  const expected=api.sampleStoryPose(api.scrollToStory(scroll,route),camera(),true,route);
  const displayed=['history','next'].includes(app.elements.get('world').dataset.biome)?[0,0,100]:expected.position;
  app.calls.shots.at(-1).forEach((v,i)=>near(v,displayed[i]));
  const t=app.calls.companion.at(-1)[2];
  app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
  near(app.calls.companion.at(-1)[2],Math.min(1,t+.02/route.seconds));
  const playingPose=app.calls.shots.at(-1);
  app.events.get('wheel')({type:'wheel',target:{closest:()=>false}});app.tick();
  app.calls.shots.at(-1).forEach((v,i)=>near(v,playingPose[i]));
 }
});


test('entry prepares only adopted routes and cancels previous preparation through late readiness and resize',async()=>{
 const app=entry({reduced:true,late:true});await app.settle();
 assert.equal(app.calls.distancePrepared.at(-1),app.gallery.route);
 app.open();app.tick();app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(.9);app.tick();const route=app.calls.routes.at(-1),count=app.calls.distancePrepared.length;
 app.complete();await app.settle();app.tick();
 assert.equal(app.calls.routes.at(-1),route);assert.equal(app.calls.distancePrepared.length,count);
 app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 app.resize();assert.equal(app.calls.distancePrepared.at(-1),app.gallery.route);
 assert.deepEqual(app.calls.distanceCancelled,app.calls.distancePrepared.slice(0,-1));
 app.tick();assert.equal(app.elements.get('autoplay').textContent,'暂停播放');
});


test('opening failure retry button starts a fresh settled preparation without reloading the page',async()=>{
 const app=entry({openingFailure:true});await app.settle();app.tick();
 const button=app.elements.get('retry-models');assert.equal(button.hidden,false);assert.equal(button.disabled,false);
 assert.equal(app.openingAttempts,1);assert.equal(app.calls.prepare,0);
 app.events.get('retry-models:click')({stopPropagation(){}});app.tick();assert.equal(button.disabled,true);
 await app.settle();app.open();app.tick();
 assert.equal(app.openingAttempts,2);assert.equal(button.hidden,true);
 assert.equal(app.elements.get('world').dataset.loadingIntro,'false');assert.equal(app.calls.prepare,1);
});


 test('history failure retries in place while preceding world remains unlocked',async()=>{
 const app=entry({reduced:true,historyFailure:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});app.seek(api.storyToScroll(api.NEXT_START_UNITS/28,app.gallery.route));app.tick();
 assert.equal(app.elements.get('world').dataset.loadingIntro,'false');assert.equal(app.elements.get('history-status').hidden,false);
 const before=app.elements.get('world').dataset.progress;app.events.get('retry-history:click')({stopPropagation(){}});await app.settle();app.tick();
 assert.equal(app.calls.historyPrepare,2);assert.equal(app.elements.get('history-status').hidden,true);assert.equal(app.elements.get('world').dataset.progress,before);
 app.events.get('autoplay:click')({stopPropagation(){}});app.events.get('replay:click')({stopPropagation(){}});app.tick();assert.equal(app.elements.get('autoplay').textContent,'自动播放');assert.equal(app.elements.get('world').dataset.progress,'0.000');
 });

 test('normal website entry uses all three memory stages after members without preview mode',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 for(const [t,stage] of [[.14,0],[.52,1],[.86,2]]){
 app.seek((api.LEGACY_TOTAL_UNITS+6.4*historyTimeToDistance(t))/api.TOTAL_UNITS);app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history');
 assert.equal(app.calls.memory.at(-1).eventIndex,stage);assert.equal(app.calls.memory.at(-1).showText,true);
 }
 });

test('manual fling lands on first history text and clears the old far scroll target',async()=>{
 const app=entry();await app.settle();app.open();app.tick();
 await atNativePosition(app,(api.LEGACY_TOTAL_UNITS-.1)/28);
 app.seek(1);for(let i=0;i<240;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history');const t=Number(app.elements.get('world').dataset.historyProgress);assert.ok(t>=.21&&t<=.24,`must land at first text instead of distant target (${t})`);
 app.seek(api.storyToScroll((api.LEGACY_TOTAL_UNITS+6.4*.55)/28,app.gallery.route));for(let i=0;i<160;i++)app.tick();assert.ok(Number(app.elements.get('world').dataset.historyProgress)>.5,'new manual scroll can continue after landing');
});

test('particle ending limits manual flings, retains the page-end target and accepts a reverse gesture',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 const seek=t=>app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*t)/28,app.gallery.route));
 seek(.3);app.tick();const before=app.calls.memory.at(-1).nextT;
 app.setReduced(false);seek(1);app.tick();
 const after=app.calls.memory.at(-1).nextT;
 assert.ok(after>before&&after-before<=.02/18+1e-10,'one fast fling is capped at the normal timeline rate');
 app.events.get('touchend')({touches:[]});
 const writes=app.calls.scroll.length;
 for(let i=0;i<150;i++)app.tick();
 const held=app.calls.memory.at(-1).nextT;
 assert.ok(held-after>.15,'released input keeps its requested progress instead of discarding the ending');
 assert.equal(app.calls.scroll.length,writes,'settling never pulls the native page away from the requested endpoint');
 seek(0);app.tick();const reverse=app.calls.memory.at(-1).nextT;
 assert.ok(reverse<held&&held-reverse<=1.35*.02/18+1e-10,'a new reverse gesture must not wait behind old overshoot');
 assert.equal(app.elements.get('replay').hidden,true);
 for(let i=0;i<1000;i++){seek(1);app.tick();}
 assert.ok(app.calls.memory.at(-1).nextT>1-1e-7,'continued manual input still reaches the final frame');
 assert.equal(app.elements.get('replay').hidden,false,'the guard must not strand the final replay button');
 app.setReduced(true);seek(1);app.tick();assert.equal(app.calls.memory.at(-1).nextT,1,'reduced motion still reads directly');
 app.events.get('replay:click')({stopPropagation(){}});app.tick();assert.equal(app.elements.get('world').dataset.progress,'0.000');
});

test('a held particle swipe advances without any frame writing back to the native scroll position',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.08)/28,app.gallery.route));app.tick();app.setReduced(false);
 const before=app.calls.memory.at(-1).nextT,writes=app.calls.scroll.length;
 for(let i=0;i<150;i++){app.seek(1);app.tick();}
 assert.equal(app.calls.scroll.length,writes,'programmatic rewrites must not compete with an active native touch gesture');
 assert.ok(app.calls.memory.at(-1).nextT>before+.15,'a held swipe must keep progressing through the particle animation');
});

test('restoring a lost WebGL context invalidates GPU-only particle history before rendering resumes',async()=>{
 const app=entry();await app.settle();app.open();app.tick();
 app.events.get('world:webglcontextlost')({preventDefault(){}});
 app.events.get('world:webglcontextrestored')();
 assert.equal(app.calls.invalidated,1,'lost GPU snapshot contents must be regenerated, not reused as ready');
 app.tick();assert.ok(app.calls.render>0);
});

test('entry warms particle history behind the readiness gate and waits again after context restoration',async()=>{
 const app=entry({reduced:true,cacheWarmFrames:5});await app.settle();app.open();
 for(let i=0;i<4;i++){app.tick();assert.equal(app.calls.memory.at(-1).nextT,undefined,'incomplete snapshots cannot become a visible particle ending');}
 app.tick();assert.equal(app.calls.memory.at(-1).nextT,1);
 app.events.get('world:webglcontextrestored')();
 for(let i=0;i<4;i++){app.tick();assert.equal(app.calls.memory.at(-1).nextT,undefined);}
 app.tick();assert.equal(app.calls.memory.at(-1).nextT,1,'a fully regenerated cache becomes visible without a further gesture');
});

test('one released fling to the physical bottom completes the ending without another swipe',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(1);app.tick();const writes=app.calls.scroll.length;
 assert.equal(typeof app.events.get('touchend'),'function','gesture completion must be tracked independently from frame limiting');
 app.events.get('touchend')({touches:[]});
 for(let i=0;i<12;i++){app.seek(1+i*.00001);app.tick();}
 assert.equal(app.calls.scroll.length,writes,'native rubber-band movement beyond the page end is still scrolling');
 for(let i=0;i<6;i++)app.tick();
 assert.equal(app.calls.scroll.length,writes,'a brief gap between native updates is not scroll completion');
 for(let i=0;i<12;i++)app.tick();
 assert.equal(app.calls.scroll.length,writes,'quiet input cannot discard the bottom target');
 const held=app.calls.memory.at(-1).nextT;
 for(let i=0;i<1000;i++)app.tick();
 assert.equal(app.calls.scroll.length,writes);assert.ok(app.calls.memory.at(-1).nextT>1-1e-7);
 assert.equal(app.elements.get('replay').hidden,false,'the final action becomes reachable with no additional gesture');
});

test('reversing an active particle swipe responds before the queued overshoot settles',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(1);app.tick();const before=app.calls.memory.at(-1).nextT,writes=app.calls.scroll.length;
 app.seek(.999);app.tick();const reverse=app.calls.memory.at(-1).nextT;
 assert.ok(reverse<before,'the current frame must follow reverse input even while native scroll is far ahead');
 assert.equal(app.calls.scroll.length,writes,'reversal must be reconciled without a native scroll write');
 app.seek(1);app.tick();assert.ok(app.calls.memory.at(-1).nextT>reverse,'changing direction again must immediately move forward');
 for(let i=0;i<1000;i++)app.tick();
 assert.ok(app.calls.memory.at(-1).nextT>1-1e-7,'reaching the physical page end must still allow the visual timeline to finish');
});

test('a pending reverse swipe can leave the particle section without resurrecting its old forward target',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.005)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(1);app.tick();
 for(let i=0;i<20;i++){app.seek(.999-i*.0001);app.tick();}
 assert.equal(app.elements.get('world').dataset.biome,'history','reversing should cross back through the story boundary');
 app.events.get('touchend')({touches:[]});for(let i=0;i<80;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history','settling must not restore the discarded forward target');
});

test('resizing during a capped particle gesture is not interpreted as reverse input',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(.999);app.tick();const before=app.calls.memory.at(-1).nextT;
 app.resize();app.tick();
 assert.ok(app.calls.memory.at(-1).nextT>=before,'resizing must not synthesize a reverse gesture');
});

test('semantic people resize clears a particle offset after a long reverse gesture',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(1);app.tick();app.seek(.999);app.tick();app.seek(.8);app.tick();
 for(let i=0;i<2200;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'people');
 app.resize();app.tick();const retained=app.elements.get('world').dataset.progress;
 for(let i=0;i<100;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.progress,retained,'semantic remapping must reconcile the old logical offset');
});

test('the original history landing reconciles a carried particle input offset',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(1);app.tick();app.seek(.999);app.tick();app.seek(.8);app.tick();
 for(let i=0;i<2200;i++)app.tick();
 app.seek(.999);let landed=false;
 for(let i=0;i<500;i++){
  const writes=app.calls.scroll.length;app.tick();
  if(app.calls.scroll.length>writes){
   const position=Number(app.elements.get('world').dataset.progress);
   for(let j=0;j<10;j++)app.tick();
   assert.ok(Number(app.elements.get('world').dataset.progress)>=position,'the existing landing must not reapply an obsolete reverse offset');
   landed=true;break;
  }
 }
 assert.equal(landed,true,'the original first-history-text landing is retained');
});

test('shift-space reverses pending particle lag in the same direction as native keyboard scrolling',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.2)/28,app.gallery.route));app.tick();
 app.events.get('touchend')({touches:[]});app.setReduced(false);app.seek(1);app.tick();
 const before=app.calls.memory.at(-1).nextT;
 app.events.get('keydown')({type:'keydown',key:' ',shiftKey:true});app.seek(.999);app.tick();
 assert.ok(app.calls.memory.at(-1).nextT<before);
});

test('particle manual protection leaves the legacy ending and autoplay clock unchanged',async()=>{
 const app=entry({floatBuffers:false,reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.3)/28,app.gallery.route));app.tick();
 app.setReduced(false);app.seek(1);app.tick();
 assert.ok(app.calls.memory.at(-1).nextT>.31,'the legacy ending keeps its existing damping without the new cap');
 const particle=entry({reduced:true});await particle.settle();particle.open();particle.tick();
 particle.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 particle.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.3)/28,particle.gallery.route));particle.tick();particle.setReduced(false);
 const before=particle.calls.memory.at(-1).nextT;
 particle.events.get('autoplay:click')({stopPropagation(){}});
 for(let i=0;i<60;i++)particle.tick();
 assert.ok(Math.abs(particle.calls.memory.at(-1).nextT-before-1.2/18)<1e-8,'autoplay still advances by its original eighteen-second timeline');
});

 test('next ending has only replay and hides autoplay, while replay restores normal controls',async()=>{
 const app=entry({reduced:true});app.open();await app.settle();app.tick();await app.settle();for(let i=0;i<10;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'next');
 assert.equal(app.calls.memory.at(-1).nextT,1);assert.equal(app.calls.next.at(-1).nextOpacity,1);
 assert.equal(app.elements.get('replay').hidden,false);
 assert.equal(app.elements.get('autoplay').hidden,true);
 assert.equal(app.events.has('return-world:click'),false);
 const captures=app.calls.captures;for(let i=0;i<5;i++)app.tick();assert.equal(app.calls.captures,captures);
 app.events.get('replay:click')({stopPropagation(){}});app.tick();
 assert.equal(app.elements.get('world').dataset.progress,'0.000');assert.equal(app.elements.get('autoplay').hidden,false);
 });
 test('next ending replay resets progress and keeps controls out of the takeover gesture',async()=>{
 const app=entry({reduced:true});app.open();await app.settle();app.tick();await app.settle();app.tick();
 app.events.get('replay:click')({stopPropagation(){}});app.tick();assert.equal(app.calls.scroll.at(-1),0);assert.equal(app.elements.get('replay').hidden,true);
 });

 test('replay appears only after the final ending, and reverse scrolling hides it again',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();await app.settle();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 for(const nextT of [0,.5,14/16,15.99/16,1,.9,1]){
  app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*nextT)/28,app.gallery.route));app.tick();
  assert.equal(app.elements.get('replay').hidden,nextT!==1,`replay visibility at nextT=${nextT}`);
 }
 });

 test('unsupported float buffers retain a complete legacy ending and replay',async()=>{
 const app=entry({floatBuffers:false,reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 app.seek(1);app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'next');
 assert.equal(app.elements.get('replay').hidden,false);
 assert.ok(app.calls.memory.some(state=>Number.isFinite(state.nextT)&&state.particleEnding===false));
 });

test('one reverse fling plays through all story events after particles instead of skipping history',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart'});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.3)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(.8);app.tick();app.events.get('touchend')({touches:[]});
 const writes=app.calls.scroll.length,visits=[0,0,0];let entered=false,prior=1;
 for(let i=0;i<2200;i++){
  app.tick();const state=app.calls.memory.at(-1);
  if(app.elements.get('world').dataset.biome!=='history')continue;
  const t=app.calls.history.at(-1).historyT;
  assert.equal(app.calls.scroll.length,writes,'camera writes must not interrupt history playback');
  if(!entered){assert.ok(t>.999,'reverse must first show the final story frame');entered=true;}
  if(t>.23)assert.ok(prior-t<=1.35*.02/36+1e-9,`history jumped from ${prior} to ${t}`);
  if(state.eventIndex>=0)visits[state.eventIndex]++;
  prior=t;
 }
 assert.ok(entered);assert.ok(visits.every(n=>n>100),`each story event must be visible: ${visits}`);
});

test('forward input during queued reverse history playback cancels the old backward target immediately',async()=>{
 const app=entry({reduced:true});await app.settle();app.open();app.tick();
 app.events.get('touchstart')({type:'touchstart'});
 app.seek(api.storyToScroll((api.NEXT_START_UNITS+3.2*.02)/28,app.gallery.route));app.tick();app.setReduced(false);
 app.seek(.8);for(let i=0;i<100;i++)app.tick();
 assert.equal(app.elements.get('world').dataset.biome,'history');
 const before=app.calls.history.at(-1).historyT;
 app.seek(.801);app.tick();
 assert.ok(app.calls.history.at(-1).historyT>before,'a downward gesture must not wait for queued story reversal');
});


const wheelEvent=deltaY=>({type:'wheel',deltaY,target:{closest:()=>false},preventDefault(){this.prevented=true;}});
async function atNativePosition(app,progress){
 assert.ok(Number.isFinite(progress));
 app.setReduced(true);app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false},touches:[{clientY:500}]});
 app.seek(api.storyToScroll(progress,app.gallery.route));app.tick();app.setReduced(false);
}

const galleryData=JSON.parse(readFileSync(new URL('../content/people.json',import.meta.url)));
const peopleStory=t=>(STORY_UNITS+api.PEOPLE_UNITS*t)/28;
const readingCentre=(route,i)=>(route.windows[i].readStart+route.windows[i].readEnd)/2;
const sceneProgress=app=>Number(app.elements.get('world').dataset.progress);
const peopleTime=app=>app.calls.people.at(-1)[0];
function startPeopleTouch(app,clientY=720){
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false},touches:[{clientY}]});
}

test('small drags move each of the early people shots during the gesture and settle at the native offset',async()=>{
 const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
 const route=app.gallery.route;
 for(const index of [1,2,3,4]){
  const start=readingCentre(route,index),scroll=api.storyToScroll(peopleStory(start),route);
  await atNativePosition(app,peopleStory(start));startPeopleTouch(app);
  const writes=app.calls.scroll.length,before=peopleTime(app);
  for(let i=0;i<5;i++){app.move(26);app.tick();}
  assert.ok(peopleTime(app)>before+.0005,'the reading shot begins moving in the first 100ms');
  for(let i=0;i<25;i++)app.tick();
  const expected=api.chapterAt(api.scrollToStory(scroll+130/(896*api.TOTAL_UNITS),route)).peopleT;
  assert.ok(Math.abs(peopleTime(app)-expected)<.0002,'a small pan keeps its native destination');
  assert.equal(app.calls.scroll.length,writes,'an unclipped drag does not reposition the viewport');
 }
});

test('sustained fast scrolling advances through early transfers without releasing old energy after the last delta',async()=>{
 const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
 const route=app.gallery.route,first=readingCentre(route,1),third=readingCentre(route,3);
 await atNativePosition(app,peopleStory(first));
 app.events.get('autoplay:click')({stopPropagation(){}});app.tick();
 assert.equal(app.elements.get('autoplay').textContent,'暂停播放');
 startPeopleTouch(app);
 const writes=app.calls.scroll.length;
 let prior=peopleTime(app),maxStep=0,previous=new THREE.Vector3(...app.calls.shots.at(-1));
 for(let i=0;i<100;i++){
  if(i===32||i===67)startPeopleTouch(app);
  app.move(280);app.tick();
  const t=peopleTime(app);
  assert.ok(t>prior,'every fresh sample moves the camera through the previous hold points');
  prior=t;
  const point=new THREE.Vector3(...app.calls.shots.at(-1));maxStep=Math.max(maxStep,point.distanceTo(previous));previous=point;
 }
 assert.ok(prior>third,'sustained input reaches later people without an artificial landing');
 assert.ok(maxStep<5.8,`camera travelled ${maxStep} world units in one 20ms frame`);
 assert.equal(app.calls.scroll.length,writes,'the viewport is not rewritten during the moving burst');
 assert.equal(app.elements.get('autoplay').textContent,'自动播放');
 for(let i=0;i<30;i++)app.tick();
 const settled=peopleTime(app);
 for(let i=0;i<150;i++)app.tick();
 near(peopleTime(app),settled);
 assert.equal(app.calls.scroll.length,writes+1,'one reconciliation restores future native scroll range');
});

test('one fast fling from lookback continues into the courtyard without planting an old target on a later card',async()=>{
 const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
 const seam=STORY_UNITS/28,route=app.gallery.route;
 await atNativePosition(app,seam-.017);startPeopleTouch(app);
 const writes=app.calls.scroll.length;
 for(let i=0;i<24;i++){app.move(440);app.tick();}
 const during=peopleTime(app);
 assert.ok(during>route.windows[0].readStart,'ongoing movement crosses the seam before release');
 assert.equal(app.calls.scroll.length,writes);
 for(let i=0;i<32;i++)app.tick();
 const settled=peopleTime(app);
 assert.ok(settled<route.windows[2].readStart,'a single fast pass did not store a later card');
 for(let i=0;i<100;i++)app.tick();
 near(peopleTime(app),settled);
 for(let i=0;i<8;i++){app.move(32);app.tick();}
 assert.ok(peopleTime(app)>settled,'another pan can continue without touchend');
});

test('a fast burst at the physical bottom discards excess even when native scroll acknowledgement is late',async()=>{
 for(const index of [1,2,3]){
  const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
  const route=app.gallery.route,start=readingCentre(route,index);
  await atNativePosition(app,peopleStory(start));startPeopleTouch(app);
  const writes=app.calls.scroll.length,applyLanding=app.deferScroll();
  app.seek(1);for(let i=0;i<30;i++)app.tick();
  const settled=peopleTime(app);
  assert.ok(settled>start&&settled<route.windows[index+1].readEnd,'only a local move remains');
  assert.equal(app.calls.scroll.length,writes+1);
  applyLanding();app.tick();
  near(peopleTime(app),settled);
  for(let i=0;i<30;i++)app.tick();
  near(peopleTime(app),settled);
  for(let i=0;i<12;i++){app.move(32);app.tick();}
  assert.ok(peopleTime(app)>settled,'the next drag can move after the native page reached its edge');
  assert.equal(app.calls.scroll.length,writes+1);
 }
});

test('an ongoing native pan keeps moving after a small first step across the lookback seam',async()=>{
 const app=entry({gestures:true,scrollQuantum:1});await app.settle();app.open();app.tick();
 const seam=STORY_UNITS/28,route=app.gallery.route;
 await atNativePosition(app,seam-.006);startPeopleTouch(app);
 const progress=()=>Number(app.elements.get('world').dataset.progress);
 app.seek(api.storyToScroll(seam+.004,route));
 for(let i=0;i<35;i++)app.tick();
 assert.ok(progress()>seam);
 const firstStep=progress();
 app.seek(api.storyToScroll(seam+.045,route));
 for(let i=0;i<45;i++)app.tick();
 assert.ok(progress()>firstStep+.008);
 app.events.get('touchend')({touches:[]});
});

test('native-only motion can travel back into lookback when WebView sends no touchend',async()=>{
 const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
 const seam=STORY_UNITS/28,route=app.gallery.route;
 await atNativePosition(app,peopleStory(readingCentre(route,1)));startPeopleTouch(app);
 const writes=app.calls.scroll.length;
 const canvas=app.elements.get('world');
 for(let i=0;i<55;i++){app.move(-95);app.tick();}
 assert.equal(canvas.dataset.biome,'lookback');
 assert.equal(app.calls.scroll.length,writes,'native events alone carry the reverse movement');
 const before=sceneProgress(app);
 for(let i=0;i<39;i++){app.move(100);app.tick();}
 assert.ok(sceneProgress(app)>before,'the next forward pan uses new deltas immediately');
});

test('a quick reverse brakes the existing velocity and follows the new direction without waiting for a landing',async()=>{
 const app=entry({gestures:true,data:galleryData});await app.settle();app.open();app.tick();
 const route=app.gallery.route,start=readingCentre(route,2);
 await atNativePosition(app,peopleStory(start));startPeopleTouch(app);
 const writes=app.calls.scroll.length;
 for(let i=0;i<9;i++){app.move(360);app.tick();}
 const sample=i=>app.calls.people.at(1-2*i)[0];
 const before=sample(1),forwardStep=before-sample(2);
 app.move(-35);app.tick();
 const braking=peopleTime(app)-before;
 assert.ok(braking>=0&&braking<forwardStep,`one braking frame carries part of the outgoing velocity (${braking} from ${forwardStep})`);
 for(let i=0;i<15;i++){app.move(-32);app.tick();}
 assert.ok(peopleTime(app)<before,'a short reverse responds before any viewport rebase');
 assert.equal(app.calls.scroll.length,writes);
 for(let i=0;i<32;i++)app.tick();
 const settled=peopleTime(app);for(let i=0;i<100;i++)app.tick();
 near(peopleTime(app),settled);
});

test('continuous people input hands one segment to the road and reversing hands native travel back',async()=>{
 const app=entry({gestures:true,data:galleryData,scrollQuantum:1});await app.settle();app.open();app.tick();
 const seam=api.LEGACY_TOTAL_UNITS/28,target={closest:()=>false};
 await atNativePosition(app,seam-.015);startPeopleTouch(app);
 for(let i=0;i<25&&!app.classes.has('gesture-playback');i++){app.move(180);app.tick();}
 const canvas=app.elements.get('world');
 assert.equal(app.classes.has('gesture-playback'),true);
 const move=y=>app.events.get('touchmove')({target,touches:[{clientY:y}],preventDefault(){}});
 for(let i=0;i<510;i++){if(i%6===0)move(700-i);app.tick();}
 near(Number(canvas.dataset.playbackSeconds),9.3);
 near(Number(canvas.dataset.playbackTarget),9.3);
 app.events.get('touchend')({touches:[]});
 startPeopleTouch(app,260);move(310);
 for(let i=0;i<490;i++)app.tick();
 assert.equal(app.classes.has('gesture-playback'),false);
 assert.ok(Math.abs(sceneProgress(app)-seam)<.001);
 for(let i=0;i<20;i++)app.tick();
 assert.ok(Math.abs(sceneProgress(app)-seam)<.001,'old input never pulls the reverse handoff away');
 startPeopleTouch(app,260);
 for(let i=0;i<20;i++){app.move(-44);app.tick();}
 assert.ok(sceneProgress(app)<seam-.005,'fresh reverse movement drives the final people shot');
});

test('default control restores native scrolling throughout hero and five regions',async()=>{
 const actual=entry({gestures:true}),original=entry();await actual.settle();await original.settle();actual.open();original.open();actual.tick();original.tick();
 for(const p of [3,10,17,22,25.5,33,49].map(units=>units/api.TOTAL_UNITS)){
  const a=wheelEvent(8000),b=wheelEvent(8000);actual.events.get('wheel')(a);original.events.get('wheel')(b);
  assert.equal(a.prevented,undefined,'original sections must retain native wheel scrolling');
  actual.seek(p);original.seek(p);for(let i=0;i<15;i++){actual.tick();original.tick();assert.equal(actual.elements.get('world').dataset.progress,original.elements.get('world').dataset.progress);}
  assert.equal(actual.classes.has('gesture-playback'),false);
 }
});

test('people reading keeps the original distance mapping with scoped controls enabled',async()=>{
 const actual=entry({gestures:true}),original=entry();await actual.settle();await original.settle();actual.open();original.open();actual.tick();original.tick();
 const p=(STORY_UNITS+api.PEOPLE_UNITS*.45)/28;await atNativePosition(actual,p);await atNativePosition(original,p);assert.equal(actual.elements.get('world').dataset.biome,'people');
 for(const [delta,t] of [[2000,.55],[-2000,.38]]){
  const event=wheelEvent(delta);actual.events.get('wheel')(event);original.events.get('wheel')(wheelEvent(delta));assert.equal(event.prevented,undefined);
  const target=api.storyToScroll((STORY_UNITS+api.PEOPLE_UNITS*t)/28,actual.gallery.route);actual.seek(target);original.seek(target);
  for(let n=0;n<80;n++){actual.tick();original.tick();assert.equal(actual.elements.get('world').dataset.progress,original.elements.get('world').dataset.progress);}
 }
 assert.equal(actual.classes.has('gesture-playback'),false);
});

test('road section alone ignores gesture magnitude and native scroll distance',async()=>{
 const a=entry({gestures:true}),b=entry({gestures:true});await a.settle();await b.settle();a.open();b.open();a.tick();b.tick();
 const p=(api.LEGACY_TOTAL_UNITS+.4*6.4)/28;await atNativePosition(a,p);await atNativePosition(b,p);
 const small=wheelEvent(12),large=wheelEvent(18000);a.events.get('wheel')(small);b.events.get('wheel')(large);assert.equal(small.prevented,true);assert.equal(large.prevented,true);
 for(let i=0;i<100;i++){if(i%3===0)b.events.get('wheel')(wheelEvent(18000));a.tick();b.tick();}
 assert.equal(a.elements.get('world').dataset.playbackSeconds,b.elements.get('world').dataset.playbackSeconds);assert.equal(a.elements.get('world').dataset.playbackTarget,b.elements.get('world').dataset.playbackTarget);
 const before=Number(a.elements.get('world').dataset.playbackSeconds);a.seek(1);a.tick();near(Number(a.elements.get('world').dataset.playbackSeconds)-before,.02);
 a.events.get('wheel')(wheelEvent(-10000));a.tick();near(Number(a.elements.get('world').dataset.playbackSeconds),before);
 a.resize();a.tick();near(Number(a.elements.get('world').dataset.playbackSeconds),before-.02);
});

test('road touch reversal is immediate and each gesture selects just one reading stop',async()=>{
 const app=entry({gestures:true});await app.settle();app.open();app.tick();await atNativePosition(app,(api.LEGACY_TOTAL_UNITS+.4*6.4)/28);const target={closest:()=>false};
 app.events.get('touchstart')({type:'touchstart',target,touches:[{clientY:500}]});const move=y=>app.events.get('touchmove')({target,touches:[{clientY:y}],preventDefault(){}});
 move(480);for(let i=0;i<30;i++){move(470-i*9);app.tick();}const first=Number(app.elements.get('world').dataset.playbackSeconds);move(230);app.tick();assert.ok(Number(app.elements.get('world').dataset.playbackSeconds)<first);
});

test('particle ending retains original native targets and forward/reverse rates',async()=>{
 const actual=entry({gestures:true}),original=entry();await actual.settle();await original.settle();actual.open();original.open();actual.tick();original.tick();
 const p=(api.NEXT_START_UNITS+1.2)/28;await atNativePosition(actual,p);await atNativePosition(original,p);
 for(const [delta,destination] of [[8000,1],[-8000,api.storyToScroll((api.NEXT_START_UNITS+.1)/28,actual.gallery.route)]]){
  const a=wheelEvent(delta);actual.events.get('wheel')(a);original.events.get('wheel')(wheelEvent(delta));assert.equal(a.prevented,undefined);
  actual.seek(destination);original.seek(destination);for(let i=0;i<200;i++){actual.tick();original.tick();assert.equal(actual.elements.get('world').dataset.progress,original.elements.get('world').dataset.progress);}
  assert.equal(actual.classes.has('gesture-playback'),false);
 }
});

test('flings enter the road at either boundary and exiting hands native scrolling back',async()=>{
 const app=entry({gestures:true});await app.settle();app.open();app.tick();
 await atNativePosition(app,(api.LEGACY_TOTAL_UNITS-.01)/28);app.events.get('wheel')(wheelEvent(20000));app.seek(1);app.tick();
 for(let i=0;i<75&&!app.classes.has('gesture-playback');i++)app.tick();
 near(Number(app.elements.get('world').dataset.playbackSeconds),0);assert.equal(app.classes.has('gesture-playback'),true);
 for(let i=0;i<480;i++)app.tick();near(Number(app.elements.get('world').dataset.playbackSeconds),9.3);
 for(const count of [460,530,380]){app.events.get('wheel')(wheelEvent(100));for(let i=0;i<count;i++)app.tick();}
 assert.equal(app.classes.has('gesture-playback'),false);const down=wheelEvent(1000);app.events.get('wheel')(down);assert.equal(down.prevented,undefined);app.seek(1);for(let i=0;i<100;i++)app.tick();assert.equal(app.elements.get('world').dataset.biome,'next');
 app.events.get('wheel')(wheelEvent(-20000));app.seek(.1);let entered=false;
 for(let i=0;i<1000;i++){app.tick();if(app.classes.has('gesture-playback')){entered=true;break;}}assert.equal(entered,true);near(Number(app.elements.get('world').dataset.playbackSeconds),36);
 // The existing upward fling has already triggered a single reverse road segment.
 for(let i=0;i<380;i++)app.tick();near(Number(app.elements.get('world').dataset.playbackSeconds),28.6);
 for(const count of [530,460,480]){app.events.get('wheel')(wheelEvent(-100));for(let i=0;i<count;i++)app.tick();}
 assert.equal(app.classes.has('gesture-playback'),false);const up=wheelEvent(-1000);app.events.get('wheel')(up);assert.equal(up.prevented,undefined);app.seek(.1);for(let i=0;i<20;i++)app.tick();assert.notEqual(app.elements.get('world').dataset.biome,'history');
});

test('rounded native scroll cannot reverse a completed road exit while the finger is resting',async()=>{
 for(const [quantum,floatBuffers] of [[1,true],[.5,true],[1/3,true],[1,false]]){
  const app=entry({gestures:true,scrollQuantum:quantum,floatBuffers});await app.settle();app.open();app.tick();
  await atNativePosition(app,(api.LEGACY_TOTAL_UNITS+6.4*.75)/28);
  app.events.get('wheel')(wheelEvent(100));for(let i=0;i<100;i++)app.tick();near(Number(app.elements.get('world').dataset.playbackSeconds),28.6);
  const target={closest:()=>false};app.events.get('touchstart')({type:'touchstart',target,touches:[{clientY:500}]});app.events.get('touchmove')({target,touches:[{clientY:470}],preventDefault(){}});for(let i=0;i<380;i++)app.tick();app.events.get('touchend')({touches:[]});
  assert.equal(app.classes.has('gesture-playback'),false,'exit remains at the boundary after native rounding');
  for(let i=0;i<200;i++)app.tick();
  near(Number(app.elements.get('world').dataset.playbackSeconds),36);
  assert.equal(app.classes.has('gesture-playback'),false,'idle must not synthesize a reverse road gesture');
  const down=wheelEvent(1000);app.events.get('wheel')(down);assert.equal(down.prevented,undefined);
  app.seek(1);for(let i=0;i<100;i++)app.tick();assert.equal(app.elements.get('world').dataset.biome,'next');
 }
});

test('viewport remap retains the completed road boundary side after native rounding',async()=>{
 for(const height of [412,417]){
  const app=entry({gestures:true,scrollQuantum:1});await app.settle();app.open();app.tick();await atNativePosition(app,(api.LEGACY_TOTAL_UNITS+6.4*.9)/28);
  app.events.get('wheel')(wheelEvent(100));for(let i=0;i<200;i++)app.tick();
  assert.equal(app.classes.has('gesture-playback'),false);
  app.resize(height);for(let i=0;i<120;i++)app.tick();
  assert.equal(app.classes.has('gesture-playback'),false,'resizing must not move the completed native landing inside the road');
  near(Number(app.elements.get('world').dataset.playbackSeconds),36);
  app.events.get('wheel')(wheelEvent(1000));app.seek(1);for(let i=0;i<100;i++)app.tick();assert.equal(app.elements.get('world').dataset.biome,'next');
 }
});

test('one touch gesture carries the default road through the visible Echo handoff',async()=>{
 const app=entry({echo:true,scrollQuantum:1});
 await app.settle();app.open();app.tick();
 const canvas=app.elements.get('world'),target={closest:()=>false};
 near(Number(canvas.dataset.playbackSeconds),28.6);
 app.events.get('touchstart')({type:'touchstart',target,touches:[{clientY:500}]});
 app.events.get('touchmove')({target,touches:[{clientY:450}],preventDefault(){}});
 app.events.get('touchend')({touches:[]});
 let last=28.6,crossed=0;
 for(let i=0;i<820;i++){
  app.tick();
  const seconds=Number(canvas.dataset.playbackSeconds);
  if(last>35.84&&seconds<36.2){near(seconds-last,.02);crossed++;}
  if(seconds>36.08&&seconds<41.98)near(seconds-last,.02);
  last=seconds;
 }
 assert.ok(crossed>10);
 assert.equal(canvas.dataset.biome,'next');
 assert.equal(canvas.dataset.playbackScope,'native');
 near(Number(canvas.dataset.playbackSeconds),36+ECHO_LIGHTS_FINISH);
 const down=wheelEvent(1000);app.events.get('wheel')(down);
 assert.equal(down.prevented,undefined);
 app.seek(1);for(let i=0;i<125;i++)app.tick();
 app.events.get('wheel')(wheelEvent(-1000));app.seek(.4);
 let reversed=0;
 for(let i=0;i<840;i++){
  const before=Number(canvas.dataset.playbackSeconds);app.tick();
  if(before>35.8&&before<36.1){
   const after=Number(canvas.dataset.playbackSeconds);
   assert.ok(before-after>=.0199&&before-after<.0207);
   reversed++;
  }
 }
 assert.ok(reversed>8);
 near(Number(canvas.dataset.playbackSeconds),28.6);
});

test('Echo ends with a reversible 2n signature and no replay control',async()=>{
 const app=entry({echo:true,reduced:true});await app.settle();app.open();app.tick();
 const mark=app.elements.get('echo-wordmark'),replay=app.elements.get('replay');
 const at=seconds=>{
  app.seek((api.NEXT_START_UNITS+NEXT_UNITS*seconds/PARTICLE_ENDING_SECONDS)/api.TOTAL_UNITS);
  app.tick();
 };
 app.events.get('touchstart')({type:'touchstart',target:{closest:()=>false}});
 at(14);assert.equal(mark.hidden,true);
 at(15.85);assert.equal(mark.hidden,false);
 assert.ok(mark.style.opacity>.49&&mark.style.opacity<.51);
 const halfway=mark.style['--echo-sheen'];
 assert.ok(parseFloat(halfway)>90&&parseFloat(halfway)<100);
 assert.equal(mark.style['--echo-reveal'],mark.style.opacity);
 at(16.14);assert.ok(parseFloat(mark.style['--echo-sheen'])<parseFloat(halfway));
 assert.equal(replay.hidden,true);
 at(16.5);assert.equal(mark.style.opacity,1);
 at(18);assert.equal(mark.style.opacity,1);assert.equal(mark.style['--echo-sheen'],'0%');assert.equal(replay.hidden,true);
 at(15.85);assert.equal(mark.style['--echo-sheen'],halfway);
 at(14);assert.equal(mark.hidden,true);assert.equal(replay.hidden,true);
});
