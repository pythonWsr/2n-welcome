// Normalized story progress; hidden tabs do not advance because their render loop stops.
export function createAutoplay(duration=150){
 let playing=false,position=0;
 return {get playing(){return playing;},toggle(current,ready){
  if(!ready)return;position=Math.max(0,Math.min(1,current));playing=!playing&&position<1;
 },pause(){playing=false;},advance(dt){
  if(playing){
   position+=Math.max(0,dt)/duration;
   // Summed fractions can land a few ulps below the exact end of the timeline.
   if(position>=1-4*Number.EPSILON){position=1;playing=false;}
  }
  return position;
 }};
}
