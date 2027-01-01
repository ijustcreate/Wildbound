import {fishingCatchDetails} from './fishing-species.mjs';
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
const random01=random=>clip(Number(random())||0,0,.999999);
export function startFishingSkill(item,random=Math.random){
 const fish=fishingCatchDetails(item,random),d=fish.difficulty;
 const width=.43-.25*d;
 return {fish,age:0,width,center:.5+(random01(random)-.5)*(.52-width),phase:0.3+random01(random)*.38,
  speed:.40+d*.47,needed:2+Math.floor(d*2.8),caught:0,misses:0,maxMisses:2,limit:12,lock:0};
}
export function fishingSkillWindow(s){
 const half=s.width/2,center=clip(s.center+Math.sin(s.age*(1.3+s.fish.difficulty*.5)+s.phase*8)*(.035+s.fish.difficulty*.055),half+.04,1-half-.04);
 const triangle=(s.phase+s.age*s.speed)%2;
 return {left:center-half,right:center+half,marker:triangle<=1?triangle:2-triangle};
}
export function advanceFishingSkill(s,dt,press,random=Math.random){
 dt=Math.max(0,Number(dt)||0);s.age+=dt;s.lock=Math.max(0,s.lock-dt);
 if(s.age>=s.limit)return 'escaped';
 if(!press||s.lock>0)return 'active';
 const w=fishingSkillWindow(s);
 if(w.marker>=w.left&&w.marker<=w.right){
  s.caught++;s.lock=.22;
  if(s.caught>=s.needed)return 'caught';
  // Reposition to a different, visibly telegraphed green target. Bounded width
  // stays proportional to the species and its size throughout the encounter.
  s.center=.5+(random01(random)-.5)*(.76-s.width);
  return 'hit';
 }
 s.misses++;s.lock=.22;
 return s.misses>=s.maxMisses?'escaped':'miss';
}
