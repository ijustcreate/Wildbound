import {X,Y,poles,lots,makeCourtCars} from './maple-court.mjs';

export const flavors=['Strawberry','Honey','Mint'];
export const scoops=['#ff8296','#ffc354','#72dcba'];
const melody=[0,4,7,12,9,7,4,null,2,5,9,7,4,2,0,null];
const parked=makeCourtCars();
export function truckAt(t){
 if(t<88||t>=148)return null;
 const stop=t>=100&&t<136;
 return {x:X(74-Math.max(0,100-t,t-136)*6.6),y:Y(64),stop,leaving:t>=136};
}
export const queueSpots=[-48,-16,16,48].map(dx=>({x:X(74)+dx,y:Y(64)+56}));
export const posters=poles.slice(1,-1).map(([x,y])=>({x:X(x),y:Y(y)}));
const garage=lots[1].garage;
export function hidingSpot(g,index){
 const car=g.trainTest.finalGame.courtCars?.[0]||parked[0];
 return [
  {x:car.x,y:car.y+32,hint:'under the car near the Park house'},
  {x:garage.x+garage.w/2,y:garage.y+garage.h-35,hint:'inside the Park garage'},
  {x:X(82),y:Y(81),lift:48,hint:'up the tree north of the lemonade stand'}
 ][index];
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const say=(g,text)=>{g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+6;};
export function tickVisits(g){
 const t=g.trainTest,f=t.finalGame,clock=g.sky.elapsed%480,truck=truckAt(clock);
 const beat=Math.floor(clock*3);
 if(truck&&f.truckBeat!==beat){
  f.truckBeat=beat;
  const note=melody[beat%melody.length];
  if(note!=null)g.onSound?.({synthesis:'lobby-bell',key:'ice-cream',gain:.18,rate:1.25*2**(note/12),
   fixedPitch:true,distance:1050,maxDuration:.38,polyphony:2},truck);
 }
 for(const p of g.players){
  if(p.cone&&p.cone.until<=t.time){delete p.cone;say(g,'The last of your ice cream drips off the cone.');}
 }
 for(const p of g.players){
  if(!p.moving||p.walking)delete p.courtRunStart;
  else p.courtRunStart??=t.time;
 }
 const cat=f.lostCat;
 if(!cat||cat.found||cat.until>t.time)return;
 const spot=hidingSpot(g,cat.index);
 if(g.players.some(p=>p.hp>0&&distance(p,spot)<82&&(p.dashTime>0||p.vehicleId||t.time-p.courtRunStart>.38))){
  cat.from=spot;cat.until=t.time+1.25;cat.index=(cat.index+1)%3;
  say(g,'Pudding bolted! Take small steps. Look '+hidingSpot(g,cat.index).hint+'.');
 }
}
export function visitTarget(g,p){
 const t=g.trainTest;if(!t?.finalGame)return;
 const cat=t.finalGame.lostCat;
 if(p.cone&&p.cone.until>t.time)return {visit:'eat',label:'EAT '+flavors[p.cone.flavor].toUpperCase()+' · '+Math.ceil(p.cone.until-t.time)+'s'};
 const truck=truckAt(g.sky.elapsed%480);
 if(truck?.stop&&Math.abs(p.x-truck.x+22)<66&&p.y>truck.y&&p.y<truck.y+76){
  const flavor=p.x<truck.x-37?0:p.x>truck.x-7?2:1;
  return {visit:'buy',flavor,label:flavors[flavor].toUpperCase()+' · 1 COIN · MOVE FOR FLAVORS'};
 }
 if(cat?.found)return;
 if(cat&&!(cat.until>t.time)&&distance(p,hidingSpot(g,cat.index))<49)return {visit:'cat',label:'COAX PUDDING HOME'};
 if(posters.some(o=>distance(p,o)<46))return {visit:'poster',label:'READ MISSING CAT POSTER'};
}
export function useVisit(g,p,target){
 const t=g.trainTest,f=t.finalGame;
 if(target.visit==='buy'){
  if(!(p.coins>=1))say(g,'One coin for a scoop!');
  else{
   p.coins--;p.cone={flavor:target.flavor,until:t.time+24};
   say(g,flavors[target.flavor]+' cone! Eat it before it melts.');
  }
 }else if(target.visit==='eat'){
  delete p.cone;p.hp=Math.min(p.maxHp,p.hp+30);say(g,'Sweet relief! Restored up to 30 HP.');
 }else if(target.visit==='poster'){
  const cat=f.lostCat??={index:Math.floor(Math.random()*3)};
  say(g,'Nell’s cat Pudding is missing! Take small steps. Try '+hidingSpot(g,cat.index).hint+'.');
 }else{
  f.lostCat.found=true;p.coins+=3;
  say(g,'Nell — Pudding came home! Here’s my allowance. +3 coins');
 }
 g.persist?.();return true;
}
