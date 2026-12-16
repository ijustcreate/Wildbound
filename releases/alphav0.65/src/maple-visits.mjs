import {X,Y,poles,lots,makeCourtCars} from './maple-court.mjs';

export const flavors=['Strawberry','Honey','Mint'];
export const scoops=['#ff8296','#ffc354','#72dcba'];
const melody=[0,4,7,12,9,7,4,null,2,5,9,7,4,2,0,null];
const parked=makeCourtCars();
// The expedition clock survives saves and does not wrap at dawn.
const stopX=X(74),stopY=Y(67.5),radius=49,road=stopX-X(-25);
export const queueSpots=[-43,-12,19,50].map(dx=>({x:stopX+dx,y:stopY+82}));
export function truckAt(time){
 if(time<88)return null;
 // 12s approach, 300s service, 3s walk, 3s turn, 12s drive, 300s away.
 const age=(time-88)%630;
 if(age>=330)return null;
 const turn=Math.max(0,Math.min(1,(age-315)/3))*Math.PI;
 const approach=Math.min(1,age/12),exit=Math.max(0,(age-318)/12);
 const walked=Math.min(1,Math.max(0,(age-312)/3));
 return {id:'maple-sundae',iceCream:true,courtCar:true,w:96,h:208,seats:{},sink:0,age,
  x:stopX-road*(1-approach+exit)+radius*Math.sin(turn),y:stopY-radius*(1-Math.cos(turn)),
  heading:Math.PI/2-turn,wheelRotation:(road*(approach+exit)+radius*turn)/10,
  wheelAngle:age>=315&&age<318?-.44:0,braking:age>=11&&age<315,
  stop:age>=12&&age<312,walking:age>=312&&age<315,driverX:stopX-82+walked*149};
}
export function currentTruck(t){
 return truckAt((t?.time||0)-(t?.finalGame?.truckDelay||0));
}
export function truckBlocks(t,x,y,r,from){
 // Keep the lane clear for a player already standing in the bay at arrival.
 if(Math.abs(x-stopX)>=100+r||Math.abs(y-stopY)>=43+r)return false;
 if(from&&Math.abs(from.x-stopX)<100+r&&Math.abs(from.y-stopY)<43+r)return false;
 const v=currentTruck(t);
 return !!v&&(v.stop||v.walking);
}
export function tickShop(g,p,input,use,dt){
 if(!p.scoopShop)return false;
 const v=currentTruck(g.trainTest);
 if(!v?.stop||!g.trainTest.finalGame?.neighborhood||g.trainTest.finalGame.opened||p.hp<=0){
  delete p.scoopShop;delete p.scoopTalk;p.y=stopY+63;return false;
 }
 const dx=input.x||0,dy=input.y||0,dist=Math.hypot(dx,dy),speed=74*dt/Math.max(1,dist);
 p.x=Math.max(stopX-91,Math.min(stopX+12,p.x+dx*speed));
 p.y=Math.max(stopY+4,Math.min(stopY+30,p.y+dy*speed));
 p.moving=p.walking=dist>.1;
 if(p.moving){p.faceX=dx/dist;p.faceY=dy/dist;p.step=(p.step||0)+dist*speed/8;}
 if(use)useVisit(g,p,visitTarget(g,p));
 return true;
}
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
export function tickVisits(g,dt=0){
 const t=g.trainTest,f=t.finalGame,clock=t.time;
 if(g.players.some(p=>p.scoopShop&&p.hp>0)){
  const prev=truckAt(clock-(f.truckDelay||0)-dt);
  if(prev?.stop&&prev.age+dt>=312)f.truckDelay=(f.truckDelay||0)+dt;
 }
 const truck=currentTruck(t);
 const beat=Math.floor(clock*3);
 if(truck&&(!truck.stop||truck.age<17)&&f.truckBeat!==beat){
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
 if(p.scoopShop&&p.x<stopX-68)return {visit:'leave',label:'STEP OUTSIDE'};
 if(p.cone&&p.cone.until>t.time)return {visit:'eat',label:'EAT '+flavors[p.cone.flavor].toUpperCase()+' · '+Math.ceil(p.cone.until-t.time)+'s'};
 const truck=currentTruck(t);
 if(p.scoopShop){

  if(!p.scoopTalk)return {visit:'talk',label:'TALK TO MAISIE'};
  const flavor=p.x<stopX-39?0:p.x<stopX-12?1:2;
  return {visit:'buy',flavor,label:flavors[flavor].toUpperCase()+' · 1 COIN · MOVE FOR FLAVORS'};
 }
 if(truck?.stop&&Math.hypot(p.x-(truck.x-87),p.y-truck.y-49)<52)
  return {visit:'enter',label:'ENTER ICE CREAM SHOP'};
 if(cat?.found)return;
 if(cat&&!(cat.until>t.time)&&distance(p,hidingSpot(g,cat.index))<49)return {visit:'cat',label:'COAX PUDDING HOME'};
 if(posters.some(o=>distance(p,o)<46))return {visit:'poster',label:'READ MISSING CAT POSTER'};
}
export function useVisit(g,p,target){
 const t=g.trainTest,f=t.finalGame;
 if(target.visit==='enter'||target.visit==='leave'){
  const enter=target.visit==='enter';
  Object.assign(p,{scoopShop:enter,scoopTalk:false,x:stopX-(enter?61:87),y:stopY+(enter?21:65),
   faceX:0,faceY:enter?-1:1,moving:false,walking:false,dashTime:0,jumpHeight:0});
  g.onSound?.('doorOpen',p);
  if(enter)say(g,'Maisie — Come on in! The steps on the left lead back outside.');
 }else if(target.visit==='talk'){
  p.scoopTalk=true;
  say(g,'Maisie — Strawberry, honey or mint? Stand by a tub. One coin a scoop!');
 }else if(target.visit==='buy'){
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
