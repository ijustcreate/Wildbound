import {MAPLE_CHESS_NPC,MAPLE_CHESS_START,MAPLE_CHESS_END} from './maple-park-chess-config.mjs';
import {openMapleChessTalk} from './maple-park-chess.mjs';
import {pioneers} from './maple-heritage.mjs';
import {give} from './items.mjs';
import {courtSpeech} from './maple-visits.mjs';
import {tickBellwood} from './maple-bellwood.mjs';
import {sharedGoal} from './maple-yard-play.mjs';
import {registerYardGuests} from './house-chair-seating.mjs';
import {returnSpeed,yardAt,yardVisit,playerInSeat} from './maple-yard-life.mjs';
import {queueSpots,currentTruck,truckAt} from './maple-visits.mjs';
import {atHome,routines} from './maple-court-home.mjs';
import {walkToward} from './maple-court-walk.mjs';
import {tickEarlyBirdOwner} from './early-bird-service.mjs';
import {X,Y,seats,cottages,lots,doorstep,inCottage,earlyBird,onCourt,parkChess} from './maple-court.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
const DAY_LENGTH=480; // Same cycle as the expedition clock.

// Each walk starts outside the front door and follows the same route home.
// The Reed children run the stall together while their mother gardens nearby.
const point=([x,y])=>({x:X(x),y:Y(y)});
const family=[[65,55],[65,78],[67,91]];
const reeds=[[97,216],[97,196],[107,177],[107,151],[97,129],[83,107]];
const roster=[
 [0,'Kit Vale','waves','#328794',false,[...family,[66,98]],"My daughters hired me to play the floor. Apparently I need more practice.","We built a fort out of sofa cushions. Now nobody can find the sofa."],
 [0,'Bea Vale','bob','#d66a4d',false,[...family,[69,97]],"The playground is a ship today. I'm in charge of snacks and minor mutinies.","Kit did the voices for bedtime. Even the lamp got a part."],
 [0,'Nell Vale','ponytail','#9775c8',true,[...family,[62,97]],"If your feet touch the grass you have to talk like a duck. Dad forgot twice!","Mum says captains have to put their own socks away."],
 [0,'Pip Vale','curls','#eab851',true,[...family,[59,97]],"I'm the tiny sea monster. You have to be scared very quietly.","I saved a cushion for the monster. It's shy."],
 [1,'Wes Park','crop','#914b44',false,[[193.4,36],[192,39],[186,41],[183.8,43],[183.5,51],[180,61],[174,66],[165,72],[160,77],[152,85],[136,106],[126,109]],"June timed my morning walk. I lost to a squirrel.","June put a stopwatch by the kettle. Tea is competitive now."],
 [1,'June Park','braids','#3c8880',false,[[193.4,36],[192,39],[186,41],[183.8,43],[183.5,51],[180,61],[174,66],[165,72],[160,77],[151,85],[134,106],[123,108]],"Wes insists he let the squirrel win. I have the splits.","Tomorrow we try doubles. I'm picking the squirrel."],
 [2,'Rafi Bell','afro','#c8803b',false,[[191,106],[157,106],[143,116],[139,119]],"I'm fixing that squeak in the swing. Right after I work out what key it's in.","I tuned the doorbell to the oven timer. Terrible mistake."],
 [3,'Sylvie Knox','pixie','#c6547b',false,[[195,155],[177,155],[147,162],[133,166]],"The bridge is a fine spot for a proposal. I keep a spare ring in case anyone asks.","My book club has six members. We've read one book and planned three weddings."],
 [4,'Ada Reed','braids','#758846',false,[...reeds,[82,105]],"I grow the mint. My kids won't tell me what my cut is.","I got paid in lemon peels. Good thing I make marmalade."],
 [4,'Sol Reed','crop','#eba42f',true,[...reeds,[79,100],[75,100]],"I squeeze the lemons. Tess keeps the books. Yesterday she charged me for a sample.","I counted the seeds. We'll have an orchard in about a hundred years."],
 [4,'Tess Reed','bob','#e36753',true,[...reeds,[79,100],[77,100]],"First cup is on us. Sol thinks that means he can wear it.","I put one coin aside for a bigger jug. The rest goes to our treehouse."],
 [5,'Moe Lin','sidepart','#465e93',false,[[135,219],[133,195],[122,176],[123,169]],"Sylvie thinks I'm writing a love poem. It's a complaint about the bins.","I rhymed recycling with bicycling. The council deserves my best work."],
 [6,'Inez Moss','curls','#df9765',false,[[49,255],[49,287],[51,310],[29,310],[29,306]],"I run Early Bird, our little French bakery café. My sourdough starter Bert gets up earlier than I do.","Bert needs his supper before I can go to bed. He's mostly flour and opinions."],
 [7,'Otis Finch','sidepart','#708ba1',false,[[32,165],[56,162],[72,159],[90,159],[94.357142857,159.428571429]],"I've seen forty kinds of birds here. Forty-one if you count that dad quacking.","I keep a list of birds and a shorter list of people who borrow my binoculars."]
];
const skin=['#c38861','#edb68a','#dda175','#cd9268','#945b44','#b87755','#804e39','#f0c3a4','#965c43','#ad7252','#ba7957','#ddaa7e','#ba7453','#e6b790'];
const hairColors=['#533830','#a1492f','#7a4532','#9c553e','#292432','#523027','#342733','#cdc2ac','#38282e','#392b2b','#543338','#25222b','#64342c','#afa398'];
export const neighbors=roster.map(([lot,name,hair,shirt,kid,points,day,evening],i)=>{
 const home=cottages[lot],route=[doorstep(home,22),lots[lot].gate,...points.map(point)];
 let distance=0;
 const walk=route.slice(1).map((p,j)=>{
  const a=route[j],dx=p.x-a.x,dy=p.y-a.y,length=Math.hypot(dx,dy),start=distance;
  distance+=length;
  return {a,dx,dy,length,start,end:distance};
 });
 const actor={id:'maple-'+i,kind:'player',sprite:'player',name,hp:1,maxHp:1,isPlayer:true,faction:'neutral',
  invincible:true,unattackable:true,equipment:{},size:kid?35:50,
  appearance:{...DEFAULT_APPEARANCE,skin:skin[i],shirt,hair,hairColor:hairColors[i],pants:i%2?'#504559':'#405067',face:kid?'freckles':'classic'}};
 const slot=[0,1,2,3,0,1,0,0,0,1,2,0,0,0][i];
 const familyRooms=lot===0?[[274,378],[476,315],[244,166],[361,163]]:
  lot===4?[[308,189],[45,131],[122,131]]:null;
 const indoor=familyRooms?{x:home.left+familyRooms[slot][0],y:home.top+familyRooms[slot][1]}:
  doorstep(home,lot===7?-36:-73,slot?24:-24);
 const departure=i===13?19:routines[lot][2]+slot*1.2,returnTime=i===13?MAPLE_CHESS_END:routines[lot][3];
 return {actor,home,walk,distance,lot,slot,day,evening,indoor,route,departure,returnTime};
});
export function standOpen(g){
 const t=(g.sky?.elapsed||0)%DAY_LENGTH;
 return t>=45&&t<207;
}
export function standBlocked(g,x,y,r){
 return !g.trainTest?.finalGame?.western&&Math.abs(x-X(76))<43+r&&Math.abs(y-Y(101))<7+r;
}
export function residentAt(n,t){
 const {walk,distance,actor,slot,lot}=n;
 const {departure,returnTime}=n;
 const back=t>=returnTime;
 const d=back?distance-(t-returnTime-slot*1.2)*returnSpeed:(t-departure)*72;
 if(d<0&&back){
  const yard=yardAt(n,t);
  if(yard)return {...actor,...yard,step:t*9};
 }
 if(d<0)return {...actor,...n.indoor,faceX:0,faceY:1,indoors:true};
 const moving=d<distance,seg=moving?walk.find(a=>a.end>d):walk.at(-1);
 const k=moving?(d-seg.start)/seg.length:1,dir=back?-1:1;
 let x=seg.a.x+seg.dx*k,y=seg.a.y+seg.dy*k;
 // Two children take turns racing across the lawn behind the swings.
 const race=lot===0&&slot>1&&!moving&&t>42&&t<180;
 const phase=(t-42)*Math.PI/3;
 if(race){x+=Math.sin(phase)*38;y-=Math.abs(Math.sin(phase))*20;}
 return {...actor,x,y,faceX:race?Math.sign(Math.cos(phase)):moving?dir*seg.dx/seg.length:0,
  faceY:race?0:moving?dir*seg.dy/seg.length:1,moving:moving||race,walking:moving||race,step:t*9};
}
const frames=new WeakMap();
const familySeats=['58:-1','58:1','59:-1','59:1'].map(id=>seats.find(s=>s.id===id));
const playTime=t=>t>=36&&t<84||t>=116&&t<166;
const conversation=[
 "Did you bring snacks?", "I brought two apples.", "And for the kids?", "Those WERE for the kids!",
 "Pirates again?", "Air traffic control.", "Am I cleared to land?", "Only if you do the dishes.",
 "Look at Pip go!", "She taught me that.", "You went that high?", "I meant the yelling."
];
function chat(actors,t){
 const [kit,bea]=actors;
 delete kit.speech;delete bea.speech;
 if(!kit.courtSeat||!bea.courtSeat)return;
 const beat=Math.floor(t/3);
 if(t%3<2.7)actors[beat%2].speech=conversation[beat%conversation.length];
}
function seatFor(g,i,t){
 if(i===13&&t>=MAPLE_CHESS_START&&t<MAPLE_CHESS_END){
  const seat=parkChess.chairs[0];return g.players?.some(p=>p.courtSeat===seat.id)?null:{...seat,approach:{x:seat.x,y:seat.y}};
 }
 const seat=familySeats[i];
 if(!seat||!playTime(t)||g.players?.some(p=>p.courtSeat===seat.id))return;
 return seat;
}
function sit(a,s){
 Object.assign(a,{courtSeat:s.id,parkFacing:s.swing?0:-s.side,faceX:0,faceY:1,walking:false,moving:false,step:0});
}
function snapshot(g,t){
 const actors=neighbors.map((n,i)=>{
  const a=residentAt(n,t),seat=seatFor(g,i,t);
  if(a.yardUse)Object.assign(a,sharedGoal(g,a));
  if(playerInSeat(g,a.yardUse))a.yardUse=null;
  if(seat){Object.assign(a,seat.approach);sit(a,seat);}
  return a;
 });
 chat(actors,t);
 const walkers=neighbors.map((n,i)=>{
  const back=t>=n.returnTime+n.slot*1.2;
  const d=back?n.distance-(t-n.returnTime-n.slot*1.2)*returnSpeed:(t-n.departure)*72;
  let j=n.walk.findIndex(s=>s.end>d);
  if(j<0)j=n.walk.length;
  return {back,index:back&&d<0?-1:back?Math.min(j,n.route.length-1):j+1};
 });
 for(const [i,a] of actors.entries())if(a.indoors)atHome(g,neighbors[i],a,walkers[i],t,0);
 const frame={t,actors,walkers};
 registerYardGuests(g,actors);
 frames.set(g,frame);return frame;
}
export function residents(g,west=g.trainTest?.finalGame?.western){
 if(west)return pioneers(g,neighbors);
 const t=(g.sky?.elapsed||0)%DAY_LENGTH;
 const frame=frames.get(g);
 return (!frame||Math.abs(frame.t-t)>1&&frame.t-t<DAY_LENGTH-1?snapshot(g,t):frame).actors;
}
export function advanceResidents(g,blocked){
 if(g.trainTest?.finalGame)tickBellwood(g);
 const t=(g.sky?.elapsed||0)%DAY_LENGTH;
 let frame=frames.get(g);
 // Dawn wraps while breakfast is underway. Keep walkers on their paths.
 let dt=frame?(t-frame.t+DAY_LENGTH)%DAY_LENGTH:Infinity;
 if(dt>1){frame=snapshot(g,t);dt=0;}
 else if(t<frame.t)for(const w of frame.walkers)w.back=false;
 frame.t=t;
 const visit=g.trainTest?currentTruck(g.trainTest):truckAt(t);
 for(const [i,n] of neighbors.entries()){
  const a=frame.actors[i],w=frame.walkers[i],route=n.route;
  const returning=t>=n.returnTime+n.slot*1.2;
  if(i===12&&!a.indoors&&dt>0&&w.index>=route.length&&tickEarlyBirdOwner(g,earlyBird,a,dt,blocked,standOpen(g)))continue;
  if(a.indoors){
   if(t<n.departure||returning){
    if(dt)atHome(g,n,a,w,t,dt);
    continue;
   }
   if(blocked(route[0].x,route[0].y))continue;
   a.homeUse=null;w.homeGoal=null;
   Object.assign(a,route[0],{indoors:false,step:0});w.index=1;
  }
  if(returning&&!w.back){
   w.back=true;w.index=Math.min(w.index-1,route.length-1);
  }
  const child=[2,3,9,10].indexOf(i);
  if(child>=0&&visit&&!g.trainTest?.finalGame?.playerTruck&&visit.age>=7&&visit.age<48&&!returning){
   delete a.courtSeat;delete a.parkFacing;
   if(visit.age<8||walkToward(a,w,queueSpots[child],dt*1.85,blocked)){
    Object.assign(a,{moving:false,walking:false,faceX:0,faceY:-1,speech:visit.age<8?'That song!':visit.age<25?'Mint, please!':''});
   }else delete a.speech;
   continue;
  }
  if(child>=0)delete a.speech;
  const seat=seatFor(g,i,t);
  if(a.courtSeat){
   if(seat)continue;
   delete a.courtSeat;delete a.parkFacing;
  }
  if(dt<=0)continue;
  if(w.index<0&&w.back){
   if(!yardVisit(g,n,a,w,t,dt,blocked))atHome(g,n,a,w,t,dt,true);
   continue;
  }
  if(w.index>=0&&w.index<route.length){
   let goal=route[w.index];
   // An intermediate marker may itself be underneath a parked vehicle.
   const next=w.index+(w.back?-1:1);
   if(w.index!==1&&next>=0&&next<route.length&&blocked(goal.x,goal.y)){
    w.index=next;goal=route[next];
   }
   if(walkToward(a,w,goal,w.back?dt*returnSpeed/72:dt,blocked)){
    w.index+=w.back?-1:1;
   }
  }else if(seat){
   if(walkToward(a,w,seat.approach,dt,blocked))sit(a,seat);
  }else{
   const goal=n.lot===0&&n.slot>1?Object.assign(w.race??={},residentAt(n,t)):route.at(-1);
   if(walkToward(a,w,goal,dt,blocked)&&!goal.moving)Object.assign(a,{moving:false,walking:false,faceX:0,faceY:1});
  }
 }
 chat(frame.actors,t);
}
const yardLines={
 grill:'The trick is to toast the buns on the cool side.',
 picnic:'I saved you a spot. Just watch out for the ball!',
 ride:'I can do the whole loop without putting a foot down!',
 bounce:'My record is thirty bounces. Count with me?',
 repair:'Hear that tick? One more turn and this wheel will run true.',
 read:'One more chapter. That was three chapters ago.',
 water:'Rub a leaf between your fingers. That’s the mint in our lemonade.',
 hop:'Two feet on the doubles. No stepping on the lines!',
 pick:'The heavy ones have the most juice.',
 write:'I needed a name for my detective. How do you feel about yours?',
 bake:'When the crust crackles, the bread is ready.',
 feed:'Stand still. The little red one is getting brave.'
};
function yardLine(a,n){
 if(a.yardUse.action==='rally')return n.slot?'That clipped the edge. My point!':'Best two out of three? Or five?';
 return yardLines[a.yardUse.action];
}
const sameBed=(a,b)=>a===b||!!(a?.courtKey&&a.courtKey===b?.courtKey);
// Resolve only live, scheduled residents assigned to this exact cottage bed.
// A recently woken resident reserves the bed until the native routine resumes.
export function residentBedOccupants(g,p,bed){
 const t=g.trainTest;
 if(!bed||bed.destroyed||bed.kind!=='bed'||!t?.finalGame?.neighborhood||t.finalGame.opened||t.design.activeRoom||p.mapleWest)return [];
 return residents(g,false).filter((a,i)=>a.indoors&&inCottage(neighbors[i].home,p)&&(
  a.homeUse?.kind==='sleep'&&sameBed(a.homeUse.f,bed)||a.residentWake&&sameBed(a.residentWake.bed,bed)));
}
export function wakeResidentInBed(g,p,bed){
 const occupants=residentBedOccupants(g,p,bed);
 const a=occupants.filter(a=>a.homeUse?.kind==='sleep').sort((a,b)=>{
  const ca=a.homeUse.anchor||a,cb=b.homeUse.anchor||b;
  return Math.hypot(ca.x-p.x,ca.y-p.y)-Math.hypot(cb.x-p.x,cb.y-p.y);
 })[0];
 if(!a)return false;
 // The actor already occupies the safe walkable bedside goal; only the sleep
 // presentation is cleared. No teleport, no player bed-rest or forced ejection.
 a.residentWake={bed:a.homeUse.f,until:g.time+8};a.homeUse=null;
 a.moving=a.walking=false;a.step=0;
 const dx=p.x-a.x,dy=p.y-a.y,dist=Math.hypot(dx,dy)||1;
 a.faceX=dx/dist;a.faceY=dy/dist;
 return courtSpeech(g,a,a.name+" — Why are you waking me up? Can you please get out of my house? I'm sleeping.");
}
export const lemonadeHours='08:15–16:21';
export function lemonadeServer(g){
 if(!onCourt(g.trainTest)||g.trainTest.finalGame.western||!standOpen(g))return null;
 return residents(g).find(a=>['maple-9','maple-10'].includes(a.id)&&!a.indoors&&Math.hypot(a.x-X(76),a.y-Y(100))<48)||null;
}
const lemonadeAt=p=>Math.abs(p.x-X(76))<=55&&Math.abs(p.y-Y(103))<=30;
export function validLemonadeTalk(g,p){
 return !!(p.ui?.mapleLemonade&&p.ui.ownerDevice===p.device&&g.players.includes(p)&&g.players.filter(q=>q.device===p.device).length===1&&p.hp>0&&!p.room&&lemonadeAt(p)&&lemonadeServer(g));
}
function openLemonadeTalk(g,p){
 if(!lemonadeServer(g)||!lemonadeAt(p)||p.ui||p.room||p.hp<=0)return false;
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,mapleLemonade:true,index:0};
 p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);return true;
}
export function lemonadeDialogueView(g,p){
 const npc=lemonadeServer(g),day=Math.floor(g.sky.elapsed/DAY_LENGTH),served=p.mapleLemonDay===day,tipped=p.mapleLemonTipDay===day;
 return {npc,title:'Sol & Tess · Lemonade stand',text:p.ui?.notice||'Fresh mint lemonade! One free cup a day, tips are optional.',choices:[
  {label:served?'Free cup already collected today':'Free lemonade · 0 gold',action:'lemonade:free',disabled:served},
  {label:tipped?'Already gave a tip today':'Give a tip · 1 gold',action:'lemonade:tip',disabled:tipped||!(p.coins>=1)},
  {label:'Goodbye',action:'close'}]};
}
export function lemonadeDialogueAction(g,p,action){
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(!validLemonadeTalk(g,p)){p.ui=null;return true;}
 const day=Math.floor(g.sky.elapsed/DAY_LENGTH);
 if(action==='lemonade:free'){
  if(p.mapleLemonDay===day)p.ui.notice='You already had your free cup today.';
  else if(!give(p.inventory,'maple_lemonade'))p.ui.notice='Make room in your backpack and we will pour you a cup.';
  else{p.mapleLemonDay=day;p.ui.notice='Mint lemonade added to your backpack!';g.onSound?.('loot',p);g.persist?.();}
 }else if(action==='lemonade:tip'){
  if(p.mapleLemonTipDay===day)p.ui.notice='You already tipped us today. Thank you!';
  else if(!(p.coins>=1))p.ui.notice='No tip needed! The lemonade is free.';
  else{p.coins--;p.mapleLemonTipDay=day;p.ui.notice='Thank you! This will help us buy a bigger jug.';g.onSound?.('purchase',p);g.persist?.();}
 }
 return true;
}
export function neighborTarget(g,p){
 const at=(u,v,w,h)=>Math.abs(p.x-X(u))<=w&&Math.abs(p.y-Y(v))<=h;
 if(!g.trainTest?.finalGame?.western&&at(76,103,44,21))return {service:'lemonade',label:lemonadeServer(g)?'LEMONADE · FREE':'LEMONADE · HOURS'};
 if(at(29,309,48,25))return {service:'bread',label:standOpen(g)?'FRESH BREAD · 1 COIN':'BAKERY HOURS'};
 let target=null,best=54;
 for(const [i,a] of residents(g).entries()){
  if(a.homeUse?.kind==='sleep')continue;
  const n=neighbors[i],anchor=a.homeUse?.anchor||a,d=Math.hypot(anchor.x-p.x,anchor.y-p.y);
  if(d>=best||!!a.indoors!==inCottage(n.home,p))continue;
  best=d;target={person:a,line:a.yardUse?yardLine(a,n):a.homeUse?.kind==='cook'?'Today we’re making '+routines[n.lot][6]+'!':a.homeUse?.kind==='watch'?'Come watch '+routines[n.lot][7]+' with us.':a.indoors?n.evening:n.day,label:'TALK · '+a.name.toUpperCase()};
 }
 return target;
}
function mapleTalkActor(g,p){
 const u=p.ui;if(!u?.mapleResident||!onCourt(g.trainTest)||!!u.mapleWest!==!!g.trainTest.finalGame.western)return null;
 return residents(g).find(a=>a.id===u.mapleResident)||null;
}
export function validMapleResidentTalk(g,p){
 const a=mapleTalkActor(g,p),anchor=a?.homeUse?.anchor||a;
 return !!(a&&p.ui?.ownerDevice===p.device&&g.players.includes(p)&&g.players.filter(q=>q.device===p.device).length===1&&p.hp>0&&!p.room&&Math.hypot(anchor.x-p.x,anchor.y-p.y)<=88&&a.homeUse?.kind!=='sleep');
}
function openMapleResidentTalk(g,p,target){
 if(!onCourt(g.trainTest)||p.ui||p.room||p.hp<=0)return false;
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,mapleResident:target.person.id,mapleWest:!!g.trainTest.finalGame.western,line:target.line,index:0};
 if(!validMapleResidentTalk(g,p)){p.ui=null;return false;}
 p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);return true;
}
export function mapleResidentDialogueView(g,p){
 const npc=mapleTalkActor(g,p);return {npc,title:npc?.name||'Maple Court',text:p.ui?.line||'Hello!',choices:[{label:'Goodbye',action:'close'}]};
}
export function mapleResidentDialogueAction(g,p,action){
 if(action==='close'||!validMapleResidentTalk(g,p)){p.ui=null;p.consumeInput=true;}
 return true;
}
export function visitNeighbor(g,p,target){
 const say=line=>courtSpeech(g,target.person||p,line);
 if(target.person){if(target.person.id===MAPLE_CHESS_NPC&&target.person.courtSeat===parkChess.chairs[0].id)return openMapleChessTalk(g,p);return openMapleResidentTalk(g,p,target);}
 if(target.service==='lemonade')return lemonadeServer(g)?openLemonadeTalk(g,p):say('Lemonade stand · '+lemonadeHours+' · Come back when Sol or Tess are here.');
 if(!standOpen(g))return say('Early Bird Bakery opens after sunrise and closes before dusk.');
 if(!(p.coins>=1))return say('Inez Moss - A warm roll costs one coin.');
 if(p.hp>=p.maxHp)return say('Inez Moss - Save that coin until you need a snack.');
 p.coins--;
 const amount=Math.min(p.maxHp-p.hp,45);
 p.hp+=amount;
 return say('Inez - Warm honey roll  +'+amount+' HP');
}
