import {X,Y} from './maple-court.mjs';
import {drawGreyhavenHorse} from './greyhaven-stable-art.mjs';
import {prairieWagon} from './maple-frontier.mjs';
import {carProject} from './car-projection.mjs';
import {drawReedStable} from './maple-stable-art.mjs';
import {WAGON_FLOOR,wagonLocal,wagonSeat,wagonForRider,underWagonCover,carryWagon} from './maple-wagon.mjs';

// Ground anchors use the same heading convention as the street vehicles.
const forward=a=>({x:Math.sin(a),y:-Math.cos(a)});
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const offset=(p,a,n)=>({x:p.x+Math.sin(a)*n,y:p.y-Math.cos(a)*n});
const stable={x:X(117),y:Y(280)};
const horseNames=['Copper','Clover','Biscuit'];
function state(g){
 const s=g.trainTest.finalGame;
 return s.mapleTeams??={
  horses:horseNames.map((name,i)=>({id:'maple-horse-'+i,name,coat:['pinto','grey','pinto'][i],
   x:stable.x-55+i*44,y:stable.y+55,heading:0})),
  wagons:[{id:'maple-wagon',x:X(115),y:Y(297),heading:Math.PI/2,speed:0}]
 };
}
const west=(g,p)=>!!(p?.mapleWest??g.trainTest?.finalGame?.western)&&!!g.trainTest.finalGame.neighborhood&&!g.trainTest.design.activeRoom;
export function mapleTeamTarget(g,p){
 if(!west(g,p))return null;
 const s=state(g),wagon=s.wagons.find(w=>w.id===p.mapleWagonId);
 if(wagon)return {action:'leave',wagon,label:p.mapleWagonSeat==='passenger'?'LEAVE PASSENGER SEAT':'LEAVE DRIVER SEAT'};
 const bed=wagonForRider(g,p);
 if(bed)return {action:'rear',wagon:bed,riding:true,label:'STEP OUT OF WAGON'};
 const horse=s.horses.find(h=>h.id===p.mapleHorseId);
 if(horse)return {action:'dismount',horse,label:'DISMOUNT '+horse.name.toUpperCase()};
 if(p.ui||p.room||p.vehicleId||p.stableHorseId||p.hp<=0||p.jumpHeight)return null;
 const h=s.horses.filter(h=>h.rider==null&&dist(p,h)<36).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const w=s.wagons.find(w=>dist(w,p)<100);
 if(h&&dist(p,h)<26)return {action:'mount',horse:h,label:'RIDE '+h.name.toUpperCase()};
 if(w){
  const q=wagonLocal(w,p);
  if(q.along>25&&Math.abs(q.side)<46)return {action:'rear',wagon:w,label:'RIDE IN WAGON BED'};
  if(w.horseId){
   if(w.driver==null&&q.side<-30&&Math.abs(q.along)<24)
    return {action:'unhitch',horse:s.horses.find(h=>h.id===w.horseId),label:'UNHITCH HORSE'};
   const passenger=q.side>0&&q.along<-21||w.driver!=null;
   return {action:'seat',wagon:w,passenger,label:passenger?(w.passenger!=null?'PASSENGER SEAT OCCUPIED':'SIT IN PASSENGER SEAT'):'SIT IN DRIVER SEAT'};
  }
  const free=s.horses.find(h=>!h.wagonId&&!h.rider&&dist(h,offset(w,w.heading,105))<110);
  return {action:free?'hitch':'need',wagon:w,horse:free,label:free?'HITCH '+free.name.toUpperCase():'WAGON NEEDS A HORSE'};
 }
 if(h){
  return {action:'mount',horse:h,label:'RIDE '+h.name.toUpperCase()};
 }
 if(dist(p,stable)<68)return {action:'info',label:'READ STABLE NOTICE'};
 return null;
}
export function useMapleTeam(g,p,t){
 const s=state(g),{horse:h,wagon:w}=t;
 if(t.action==='hitch'){
  w.horseId=h.id;h.wagonId=w.id;Object.assign(h,offset(w,w.heading,105),{heading:w.heading});h.speed=0;
 }else if(t.action==='unhitch'){
  const wagon=s.wagons.find(v=>v.id===h.wagonId);
  if(wagon?.driver!=null||h.rider!=null){g.message?.('Dismount or leave the driver seat first.');return true;}
  if(wagon)delete wagon.horseId;delete h.wagonId;
 }else if(t.action==='mount'){
  h.rider=p.id;p.mapleHorseId=h.id;Object.assign(p,{x:h.x,y:h.y});
 }else if(t.action==='dismount'){
  delete h.rider;delete p.mapleHorseId;h.speed=0;
  const step=carProject({x:h.x,y:h.y,heading:h.heading},23,0);
  if(!g.blocked?.(step.x,step.y,8,false,false,false,0,0,false,p))Object.assign(p,step);
 }else if(t.action==='seat'){
  const seat=t.passenger?'passenger':'driver';
  if(w[seat]!=null)return true;
  w[seat]=p.id;p.mapleWagonId=w.id;p.mapleWagonSeat=seat;
  Object.assign(p,wagonSeat(w,t.passenger),{groundHeight:0,jumpHeight:0,jumpVelocity:0,moving:false,walking:false});
 }else if(t.action==='leave'){
  const passenger=p.mapleWagonSeat==='passenger',point=carProject(w,passenger?51:-51,-47);
  if(g.blocked?.(point.x,point.y,8,false,false,false,0,0,false,p)){g.message?.('There is no room to step out here.');return true;}
  delete w[passenger?'passenger':'driver'];delete p.mapleWagonId;delete p.mapleWagonSeat;
  if(!passenger)w.speed=0;
  Object.assign(p,point,{groundHeight:0,moving:false,walking:false});
 }else if(t.action==='rear'){
  if(Math.abs(w.speed||0)>18){g.message?.('Stop the wagon to get in or out.');return true;}
  const point=carProject(w,0,t.riding?88:43);
  if(g.blocked?.(point.x,point.y,8,false,false,false,0,t.riding?0:WAGON_FLOOR,false,p))return true;
  Object.assign(p,point,{groundHeight:t.riding?0:WAGON_FLOOR,jumpHeight:0,jumpVelocity:0,moving:false,walking:false});
 }else if(t.action==='info')g.message?.('Stable notice · Hitch beside a wagon, then ride or take the driver seat. Attack urges the team. Board at the rear to walk, aim and fire from the covered bed.');
 else g.message?.('Hitch a horse before driving.');
 g.persist?.();return true;
}
export function tickMapleTeam(g,p,input,old,dt){
 const bed=wagonForRider(g,p);
 if(bed&&input.interact&&!old.interact)return useMapleTeam(g,p,{action:'rear',wagon:bed,riding:true});
 if(!p.mapleHorseId&&!p.mapleWagonId)return false;
 const s=state(g),h=s.horses.find(h=>h.id===p.mapleHorseId),w=s.wagons.find(w=>w.id===(p.mapleWagonId||h?.wagonId));
 if(!west(g,p)||p.hp<=0||(!h&&!w)){
  if(h)delete h.rider;if(w)delete w[p.mapleWagonSeat==='passenger'?'passenger':'driver'];
  delete p.mapleHorseId;delete p.mapleWagonId;delete p.mapleWagonSeat;return false;
 }
 if(input.interact&&!old.interact){
  return useMapleTeam(g,p,{action:h?'dismount':'leave',horse:h,wagon:w});
 }
 if(w&&p.mapleWagonSeat==='passenger'){
  const dir=forward(w.heading);
  Object.assign(p,wagonSeat(w,true),{faceX:dir.x,faceY:dir.y,moving:false,walking:false});
  return true;
 }
 const team=w?s.horses.find(q=>q.id===w.horseId):h;
 const gas=-(input.y||0),steer=input.x||0;
 const spur=input.horseSpur??input.attack,prev=old.horseSpur??old.attack;
 if(spur&&!prev)p.mapleSpur=1;
 p.mapleSpur=Math.max(0,(p.mapleSpur||0)-dt);
 const mover=w||h;
 if(!mover)return true;
 const previous={...mover};
 const max= p.mapleSpur?155:90;
 mover.speed??=0;
 const powered=!w||!!team;
 const goal=powered?Math.max(-30,Math.min(max,gas*max)):0;
 mover.speed+=Math.max(-100*dt,Math.min(100*dt,goal-mover.speed));
 const heading=mover.heading+steer*Math.min(1,Math.abs(mover.speed)/45)*dt*1.9*Math.sign(mover.speed||1);
 const dir=forward(heading),nx=mover.x+dir.x*mover.speed*dt,ny=mover.y+dir.y*mover.speed*dt;
 const clear=(x,y)=>!g.blocked(x,y,w?27:12,false,false,false,0,0,false,p);
 const lead=w?offset({x:nx,y:ny},heading,105):{x:nx,y:ny};
 if(clear(nx,ny)&&(!w||clear(lead.x,lead.y))){
  Object.assign(mover,{x:nx,y:ny,heading});
 }else mover.speed=0;
 if(w){
  w.wheelRotation=(w.wheelRotation||0)+mover.speed*dt/20;
  if(team)Object.assign(team,offset(w,w.heading,105),{heading:w.heading,speed:mover.speed});
  carryWagon(g,w,previous);
 }
 const at=h||wagonSeat(w);
 Object.assign(p,{x:at.x,y:at.y,faceX:dir.x,faceY:dir.y,moving:Math.abs(mover.speed)>1,
  walking:false,moveSpeed:Math.abs(mover.speed),step:(p.step||0)+Math.abs(mover.speed)*dt*.12});
 return true;
}
export function drawMapleRider(c,g,p,animator){
 if(!p.mapleHorseId&&!p.mapleWagonId)return false;
 const s=state(g),w=s.wagons.find(w=>w.id===p.mapleWagonId);
 if(w){
  c.save();c.translate(0,-35);
  animator.draw(c,{...p,moving:false,walking:false,animationAction:p.mapleSpur?'attack':'broom_ride'},g.time,50);
  if(p.mapleSpur){
   const dx=p.faceX||0,dy=p.faceY||0;
   c.strokeStyle='#593323';c.lineWidth=3;c.beginPath();
   c.moveTo(p.x+5,p.y-25);c.lineTo(p.x+dx*19,p.y-42+dy*8);
   c.lineTo(p.x+dx*33,p.y-36+dy*10);c.stroke();
  }
  c.restore();
  return true;
 }
 const h=s.horses.find(h=>h.id===p.mapleHorseId);
 if(!h)return false;
 drawGreyhavenHorse(c,{...h,faceX:p.faceX,faceY:p.faceY,moving:p.moving,
  animationAction:p.moving?'walk':'idle'},g.time,h.coat,p,animator);
 return true;
}
export function drawMapleTeams(c,g,objects,bounds){
 if(!west(g))return;
 const s=state(g),visible=p=>p.x>bounds.left-250&&p.x<bounds.right+250&&p.y>bounds.top-250&&p.y<bounds.bottom+250;
 const queue=(p,paint)=>{if(visible(p))objects.push({depth:p.y,courtPaint:paint});};
 queue(stable,pen=>drawReedStable(pen,stable));
 for(const h of s.horses)if(h.rider==null)queue(h,pen=>{
  const d=forward(h.heading);
  drawGreyhavenHorse(pen,{...h,faceX:d.x,faceY:d.y,tacked:true,
   moving:Math.abs(h.speed||0)>1,animationAction:Math.abs(h.speed||0)>1?'walk':'idle'},g.time,h.coat);
 });
 for(const w of s.wagons)queue(w,pen=>{
  const h=s.horses.find(h=>h.id===w.horseId);
  if(h){
   const a=carProject(w,0,-64,24),b=offset(h,h.heading,-20);
   pen.strokeStyle='#704326';pen.lineWidth=4;pen.beginPath();pen.moveTo(a.x,a.y);pen.lineTo(b.x,b.y-25);pen.stroke();
  }
  prairieWagon(pen,w,{layer:'body'});
 });
 for(const w of s.wagons)if(visible(w)){
  objects.push({depth:w.y+.15,courtPaint:pen=>prairieWagon(pen,w,{layer:'rim'})});
  objects.push({depth:w.y+.2,courtPaint:pen=>{
  const occupied=(g.players||[]).some(p=>west(g,p)&&underWagonCover(w,p));
  prairieWagon(pen,w,{layer:'cover',occupied});
  }});
 }
}
