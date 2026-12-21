import {X,Y} from './maple-court.mjs';
import {drawGreyhavenHorse} from './greyhaven-stable-art.mjs';
import {prairieWagon} from './maple-frontier.mjs';
import {carProject} from './car-projection.mjs';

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
 if(wagon)return {action:'leave',wagon,label:'LEAVE DRIVER SEAT'};
 const horse=s.horses.find(h=>h.id===p.mapleHorseId);
 if(horse)return {action:'dismount',horse,label:'DISMOUNT '+horse.name.toUpperCase()};
 if(p.ui||p.room||p.vehicleId||p.stableHorseId||p.hp<=0||p.jumpHeight)return null;
 const h=s.horses.filter(h=>h.rider==null&&dist(p,h)<36).sort((a,b)=>dist(a,p)-dist(b,p))[0];
 const w=s.wagons.find(w=>dist(w,p)<76);
 if(h&&dist(p,h)<26)return {action:'mount',horse:h,label:'RIDE '+h.name.toUpperCase()};
 if(w){
  if(w.horseId){
   if(!w.driver&&dist(p,offset(w,w.heading,-48))<24)
    return {action:'unhitch',horse:s.horses.find(h=>h.id===w.horseId),label:'UNHITCH HORSE'};
   return {action:'seat',wagon:w,label:w.driver?'DRIVER SEAT OCCUPIED':'SIT IN DRIVER SEAT'};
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
  if(w.driver!=null)return true;
  w.driver=p.id;p.mapleWagonId=w.id;Object.assign(p,offset(w,w.heading,78));
 }else if(t.action==='leave'){
  delete w.driver;delete p.mapleWagonId;w.speed=0;
  Object.assign(p,{x:w.x+45,y:w.y+15});
 }else if(t.action==='info')g.message?.('Stable notice · Mount a horse to ride. Hitch beside a wagon, then ride or take the driver seat. Attack to urge the team.');
 else g.message?.('Hitch a horse before driving.');
 g.persist?.();return true;
}
export function tickMapleTeam(g,p,input,old,dt){
 if(!p.mapleHorseId&&!p.mapleWagonId)return false;
 const s=state(g),h=s.horses.find(h=>h.id===p.mapleHorseId),w=s.wagons.find(w=>w.id===(p.mapleWagonId||h?.wagonId));
 if(!west(g,p)||p.hp<=0||(!h&&!w)){
  if(h)delete h.rider;if(w)delete w.driver;
  delete p.mapleHorseId;delete p.mapleWagonId;return false;
 }
 if(input.interact&&!old.interact){
  return useMapleTeam(g,p,{action:h?'dismount':'leave',horse:h,wagon:w});
 }
 const team=w?s.horses.find(q=>q.id===w.horseId):h;
 const gas=-(input.y||0),steer=input.x||0;
 const spur=input.horseSpur??input.attack,prev=old.horseSpur??old.attack;
 if(spur&&!prev)p.mapleSpur=1;
 p.mapleSpur=Math.max(0,(p.mapleSpur||0)-dt);
 const mover=w||h;
 if(!mover)return true;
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
 }
 const at=h||offset(w,w.heading,78);
 Object.assign(p,{x:at.x,y:at.y,faceX:dir.x,faceY:dir.y,moving:Math.abs(mover.speed)>1,
  walking:false,moveSpeed:Math.abs(mover.speed),step:(p.step||0)+Math.abs(mover.speed)*dt*.12});
 return true;
}
export function drawMapleRider(c,g,p,animator){
 if(!p.mapleHorseId&&!p.mapleWagonId)return false;
 const s=state(g),w=s.wagons.find(w=>w.id===p.mapleWagonId);
 if(w){
  c.save();c.translate(0,-43);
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
 queue(stable,pen=>drawMapleStable(pen,stable));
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
  prairieWagon(pen,w);
 });
}
function drawMapleStable(c,p){
 c.save();c.translate(p.x,p.y);
 const rect=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 rect('#35262b55',-90,-8,192,22);
 rect('#40292a',-88,-100,176,100);
 for(let y=-96;y<-5;y+=9){rect(y%2?'#925032':'#a7633b',-84,y,168,7);rect('#cf9555',-83,y,166,1);}
 for(let i=0;i<15;i++){const w=92-i*5;rect('#392b2a',-w,-101-i*4,2*w,5);rect(i%2?'#7b4934':'#96583a',-w,-101-i*4,2*w,3);}
 rect('#33252a',-25,-69,50,69);rect('#694331',-21,-65,42,65);
 for(let i=-18;i<20;i+=9)rect('#a36b42',i,-62,2,60);
 rect('#dfae65',-22,-34,44,4);rect('#3e2929',-47,-92,94,19);
 c.fillStyle='#ffe0a0';c.font='bold 13px monospace';c.textAlign='center';c.fillText('REED STABLE',0,-78);
 // Hitch rail with iron rings beside the stall.
 for(const x of [51,91,132]){
  rect('#392b2a',x-4,-35,9,42);rect('#9e633b',x-2,-34,5,39);
  rect('#e2ad68',x-4,-36,9,4);
 }
 rect('#392b2a',49,-28,88,9);rect('#a36b42',50,-27,86,5);
 for(const x of [59,99,127]){
  rect('#34333a',x,-22,7,7);rect('#c7a675',x+2,-20,3,3);
 }
 c.restore();
}
