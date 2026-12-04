// Map physical scroll distance to people chapter time so reading stops and transitions share one route.
import {sampleCourtyardView} from './people-courtyard.js';
const tables=new WeakMap();
const clamp=t=>Math.max(0,Math.min(1,t));
// Add a small, uniform cost per scroll unit, including nearly still shots.
const scrollWeight=900;
const smooth=u=>u*u*u*(10+u*(-15+6*u));
const integratedSmoothstep=u=>u*u*u*(1-.5*u);
const pending=new WeakMap();
function builder(route){
 const finalMember=route.stations.findLastIndex(s=>s.kind==='member');
 const budget=index=>index===finalMember ? .55 : route.stations[index].kind==='ending' ? .22 : (route.stations[index].scrollRead??.45);
 const times=[0],distances=[0],travelDistances=[0],aspect=route.viewport?route.viewport.width/route.viewport.height:414/896;
 const intervals=route.windows.flatMap((window,index)=>{
  const density=budget(index)/route.stations[index].readSeconds;
  const reading={lo:window.readStart,hi:window.readEnd,density,densityChange:0,transferBudget:0};
  const next=route.windows[index+1];
  if(!next)return [reading];
  const lo=window.readEnd,hi=next.readStart;
  return [reading,{lo,hi,density,densityChange:budget(index+1)/route.stations[index+1].readSeconds-density,transferBudget:.45}];
 });
 let previous=sampleCourtyardView(route,0,aspect).position,distance=0,travelDistance=0,j=0,i=1;
 return {step(){
  if(j>=intervals.length)return false;
  const {lo,hi,density,densityChange,transferBudget}=intervals[j];
  const u=.5-.5*Math.cos(Math.PI*i/256),v=.5-.5*Math.cos(Math.PI*(i-1)/256),t=i===256?hi:lo+(hi-lo)*u;
  const p=sampleCourtyardView(route,t,aspect).position;
  const travel=Math.hypot(...p.map((value,axis)=>value-previous[axis]));
  const budgetUsed=density*(u-v)+densityChange*(integratedSmoothstep(u)-integratedSmoothstep(v));
  distance+=(hi-lo)*route.seconds*budgetUsed+transferBudget*(smooth(u)-smooth(v))+travel/600;
  travelDistance+=travel;
  times.push(t);distances.push(distance);travelDistances.push(travelDistance);previous=p;
  if(++i>256){i=1;j++;}return j<intervals.length;
 },finish(){const normalized=distances.map(d=>d/distance);const result={times,distances:normalized,travelDistances:travelDistances.map((d,i)=>d+normalized[i]*scrollWeight)};tables.set(route,result);return result;}};
}
const idleScheduler={
 schedule(fn){return typeof requestIdleCallback==='function'?requestIdleCallback(fn):setTimeout(()=>fn({timeRemaining:()=>2}),16);},
 cancel(id){if(typeof cancelIdleCallback==='function')cancelIdleCallback(id);else clearTimeout(id);}
};
// Each slice samples at most 64 points, checking a 2ms budget between samples. No timeout
// forces work into a busy animation frame. First use can finish this same builder.
export function preparePeopleDistance(route,scheduler=idleScheduler){
 if(!route||tables.has(route))return ()=>{};
 if(pending.has(route))return pending.get(route).cancel;
 const job={build:null,id:null,cancel(){if(pending.get(route)!==job)return;scheduler.cancel(job.id);pending.delete(route);}};
 pending.set(route,job);
 function run(deadline){
  if(pending.get(route)!==job)return;
  const start=performance.now();let more=true;
  for(let n=0;n<64&&deadline.timeRemaining()>0&&performance.now()-start<2;n++){
   job.build??=builder(route);more=job.build.step();if(!more)break;
  }
  if(!more){job.build.finish();pending.delete(route);}
  else job.id=scheduler.schedule(run);
 }
 job.id=scheduler.schedule(run);return job.cancel;
}
function table(route){
 if(tables.has(route))return tables.get(route);
 const job=pending.get(route),build=job?.build??builder(route);
 if(job)job.cancel();
 while(build.step()){}return build.finish();
}
function interpolate(value,from,to){
 let lo=0,hi=from.length-1;value=Math.max(from[lo],Math.min(from[hi],value));
 while(hi-lo>1){const m=(lo+hi)>>1;if(from[m]<=value)lo=m;else hi=m;}
 return to[lo]+(to[hi]-to[lo])*(value-from[lo])/(from[hi]-from[lo]);
}
export function peopleTimeToDistance(t,route){if(!route)return clamp(t);const {times,distances}=table(route);return interpolate(t,times,distances);}
export function peopleDistanceToTime(t,route){if(!route)return clamp(t);const {times,distances}=table(route);return interpolate(t,distances,times);}

// Extend the motion coordinate past either seam so the spring can carry its
// velocity into and out of the courtyard. Within it, use the camera arc length.
function convertMotion(value,from,to,edgeSlope){
 if(value<0)return value*edgeSlope;
 if(value>from.at(-1))return to.at(-1)+(value-from.at(-1))*edgeSlope;
 return interpolate(value,from,to);
}
const response=19;
const maxLead=30;
export function createPeopleScrollMotion(){
 let velocity=0;
 return {
  reset(){velocity=0;},
  accept(route,current,goal,delta){
   const {distances,travelDistances}=table(route);
   // A reversal brakes from the pose on screen. Nothing from the other
   // direction remains in the target after this input sample.
   const origin=(goal-current)*delta<0?current:goal;
   const position=convertMotion(current,distances,travelDistances,scrollWeight);
   const requested=convertMotion(origin+delta,distances,travelDistances,scrollWeight);
   const bounded=position+Math.max(-maxLead,Math.min(maxLead,requested-position));
   return convertMotion(bounded,travelDistances,distances,1/scrollWeight);
  },
  advance(route,from,to,dt){
   const {distances,travelDistances}=table(route);
   const position=convertMotion(from,distances,travelDistances,scrollWeight);
   const target=convertMotion(to,distances,travelDistances,scrollWeight);
   const offset=target-position;
   if(Math.abs(offset)<.015&&Math.abs(velocity)<.15){velocity=0;return to;}
   // Exact critically damped step, with a finite input horizon.
   const decay=Math.exp(-response*dt);
   const impulse=(velocity-response*offset)*dt;
   const next=position+offset+(-offset+impulse)*decay;
   velocity=(velocity-response*impulse)*decay;
   return convertMotion(next,travelDistances,distances,1/scrollWeight);
  }
 };
}
