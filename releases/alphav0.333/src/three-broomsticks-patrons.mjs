import {block as b,shape as p} from './diagon-shop-brush.mjs';
import {drawTavernTankard} from './three-broomsticks-art.mjs';
import {HOGSMEADE_BUILDINGS,inHogsmeadeBuilding} from './hogsmeade-layout.mjs';
import {HOGWARTS_CAST} from './hogwarts-cast-schedule.mjs';
import {WIZARD_CARDS} from './wizard-cards.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {DAY_LENGTH} from './day-clock-phase.mjs';
import {expeditionPlayers,expeditionRoom,expeditionReality} from './expedition-player-layers.mjs';

const inn=HOGSMEADE_BUILDINGS[0];
const pubLook=(id)=>{const profile=HOGWARTS_CAST.find(p=>p.id===id),card=WIZARD_CARDS.find(c=>c.id===id);
 const equipment={...card?.equipment,...profile?.gear};delete equipment.hand1;delete equipment.hand2;
 return {residentId:id,name:profile?.name||card?.name,title:profile?.title,appearance:{...DEFAULT_APPEARANCE,...card?.appearance,...profile?.look},equipment,renderSize:profile?.size};};
const teachers={
 'tavern-flitwick':pubLook('filius_flitwick'),'tavern-albus':pubLook('albus_dumbledore'),
 'tavern-minerva':pubLook('minerva_mcgonagall'),'tavern-sprout':pubLook('pomona_sprout'),
 'tavern-pince':pubLook('madam_pince')
};
const seats=[{dx:-80,dy:49,faceX:0,faceY:-1,seat:'bench'},{dx:57,dy:22,faceX:0,faceY:1},{dx:78,dy:57,faceX:-.65,faceY:-1}];
const readerSeat={dx:-54,dy:25,faceX:-1,faceY:0,seat:'reader-stool'};
const lines={
 'tavern-aberforth':['The hearth does a better job than half the coats in this village.','I stop here for a meal when the other inn can spare me.'],
 'tavern-fudge':['A quiet table is a welcome change from an office full of papers.','It is nice to hear what people are actually talking about for once.'],
 'tavern-flitwick':['A splendid little place to put the lesson notes away.','I find that a good conversation needs rather less wand waving.'],
 'tavern-albus':['A warm drink and good company. A very sensible use of an evening.','There is always time to hear a new point of view.'],
 'tavern-minerva':['The school can wait until after this cup.','A quiet evening is a rare luxury. I intend to make the most of it.'],
 'tavern-sprout':['I have left the seedlings in more capable hands than mine for an hour.','The walk back should do me good after a long day in the greenhouse.'],
 'tavern-pince':['Even a librarian appreciates somewhere that is allowed to be noisy.','I brought no overdue notices with me. This is a social visit.']
};
export const THREE_BROOMSTICKS_PATRONS=[
 {id:'tavern-aberforth',name:'Aberforth Dumbledore',dx:-80,dy:49,faceX:0,faceY:-1,
  tavernPatron:'bite',beat:.8,seat:'bench',appearance:{hair:'waves',hairColor:'#c7b8a0',facialHair:'fullbeard',shirt:'#5c6150',pants:'#4a4548'}},
 {id:'tavern-fudge',name:'Cornelius Fudge',dx:57,dy:22,faceX:0,faceY:1,
  tavernPatron:'sip',beat:2.9,appearance:{hair:'sidepart',hairColor:'#675348',shirt:'#729572',pants:'#424743'}},
 {id:'tavern-flitwick',name:'Filius Flitwick',dx:78,dy:57,faceX:-.65,faceY:-1,
  tavernPatron:'sip',beat:4.9,renderSize:40,appearance:{hair:'sidepart',hairColor:'#d2c2ab',facialHair:'moustache',shirt:'#695b86',pants:'#474355'}},
].map(({dx,dy,...npc})=>({
 ...npc,...teachers[npc.id],x:inn.x+dx,y:inn.y+dy,building:inn.id,sprite:'player',kind:'player',hp:1,maxHp:1,
 equipment:teachers[npc.id]?.equipment||{},animationAction:'train_sit',
 appearance:teachers[npc.id]?.appearance||{skin:'#c79978',eyeColor:'#3f4945',...npc.appearance},line:lines[npc.id][0],topic:lines[npc.id][1]
}));

// One shared rotating visit, never one copy per player. School actors are
// only rendered in their active castle layer; the pub only in the surface layer.
const pool=new Map(THREE_BROOMSTICKS_PATRONS.map(n=>[n.id,n]));
for(const [id,look] of Object.entries(teachers))if(!pool.has(id))pool.set(id,{id,...look,building:inn.id,sprite:'player',kind:'player',hp:1,maxHp:1,
 animationAction:'train_sit',tavernPatron:'sip',beat:1.8,line:lines[id][0],topic:lines[id][1]});
export const TAVERN_PATRON_POOL=Object.freeze([...pool.values()]);
const rotations=[
 ['tavern-aberforth','tavern-fudge','tavern-flitwick'],
 ['tavern-sprout','tavern-fudge','tavern-pince'],
 ['tavern-albus','tavern-flitwick','tavern-minerva'],
 ['tavern-aberforth','tavern-sprout','tavern-albus'],
 ['tavern-minerva','tavern-fudge','tavern-flitwick'],
 ['tavern-pince','tavern-sprout','tavern-fudge'],
 ['tavern-albus','tavern-minerva','tavern-pince'],
 ['tavern-aberforth','tavern-flitwick','tavern-sprout']
];
const exchanges=[
 ['The fire feels good tonight.','It certainly beats standing outside.'],
 ['Another round of tea?','That sounds like a splendid idea.'],
 ['Did you enjoy the walk here?','Yes. The lanes are much quieter now.'],
 ['It is nice to sit for a while.','No one is in a hurry at this table.'],
 ['That pie smells wonderful.','Rosmerta has a very good oven.'],
 ['The windows are steaming up.','A sign that we chose the right seat.']
];
const runtime=new WeakMap(),clock=g=>Number(g.trainTest?.time??g.time)||0;
const inside=(g,p)=>p.hp>0&&!p.room&&!p.trainRide&&!expeditionRoom(g,p)&&!expeditionReality(g,p)&&inHogsmeadeBuilding(inn,p.x,p.y,-2);
const partyInside=g=>expeditionPlayers(g).filter(p=>inside(g,p));
const castleBusy=g=>expeditionPlayers(g).some(p=>p.hp>0&&String(expeditionRoom(g,p)||'').startsWith('hogwarts-'));
const slot=g=>Math.floor(Math.max(0,g.sky?.elapsed??clock(g))/(DAY_LENGTH/4));
function place(n,seat,index){return {...n,x:inn.x+seat.dx,y:inn.y+seat.dy,faceX:seat.faceX,faceY:seat.faceY,seat:seat.seat,
 beat:(n.beat||0)+index*.3,animationAction:'train_sit',moving:false,walking:false};}
function visit(g){const key=g.trainTest;if(!key?.design?.wildLands)return null;
 let state=runtime.get(key),wanted=slot(g),party=partyInside(g),busy=castleBusy(g);
 if(!state||state.busy!==busy||(!party.length&&wanted!==state.slot)){
  const set=busy?['tavern-aberforth','tavern-fudge']:rotations[wanted%rotations.length],rare=!busy&&wanted%7===5;
  state={slot:wanted,busy,actors:set.map((id,i)=>place(pool.get(id),busy?seats[i+1]:i===0&&rare?readerSeat:seats[i],i)),inside:false,entered:clock(g),chat:null,nextChat:Infinity,exchange:0};
  runtime.set(key,state);
 }
 return state;
}
export function tavernPatrons(g){return visit(g)?.actors||[];}
export function tickTavernPatrons(g,dt=0){
 const t=g.trainTest;if(!t?.design?.wildLands||t.design.activeRoom||expeditionReality(g))return;
 const state=visit(g),party=partyInside(g),time=clock(g);
 if(!party.length){state.inside=false;state.chat=null;state.nextChat=Infinity;return;}
 if(!state.inside){state.inside=true;state.entered=time;state.nextChat=time+9+(state.slot%4)*2;}
 const engaged=party.some(p=>p.ui?.hogsmeadeNpc);
 if(engaged){
  state.chat=null;state.nextChat=Math.max(state.nextChat,time+9);
  if(party.some(p=>p.ui?.hogsmeadeNpc==='tavern-tarot-witch')){
   const reader=state.actors.find(a=>a.seat==='reader-stool');
   if(reader){reader.seat='leaving-reader';reader.animationAction='walk';reader.moving=reader.walking=true;reader.routeStep=0;}
  }
 }
 for(const a of state.actors)if(a.seat==='leaving-reader'){
  // Withdraw around the drinks table, not through its tabletop. The
  // opposite chair becomes free as soon as a player requests a reading.
  const points=[{x:inn.x-54,y:inn.y+51},{x:inn.x-80,y:inn.y+49}],goal=points[a.routeStep],dx=goal.x-a.x,dy=goal.y-a.y,d=Math.hypot(dx,dy);
  if(d<=1){if(++a.routeStep===points.length)Object.assign(a,place(a,seats[0],0),{routeStep:undefined});}
  else {const step=Math.min(d,Math.max(0,dt)*45);a.x+=dx/d*step;a.y+=dy/d*step;a.faceX=dx/d;a.faceY=dy/d;a.step=(a.step||0)+step;}
 }
 if(engaged)return;
 if(state.chat&&time>=state.chat.start+4.8)state.chat=null;
 if(time>=state.nextChat&&!state.chat){
  const left=state.actors.at(-2),right=state.actors.at(-1);
  if(left&&right&&Math.hypot(left.x-right.x,left.y-right.y)<55){
   const lines=exchanges[(state.slot+state.exchange++)%exchanges.length];
   state.chat={left,right,lines,start:time};
  }
  state.nextChat=time+26+(state.slot+state.exchange)%9;
 }
}
export function tavernSpeech(g){
 const s=visit(g),time=clock(g),chat=s?.chat;
 if(!chat||time>=chat.start+4.8||partyInside(g).some(p=>p.ui?.hogsmeadeNpc))return null;
 const i=time-chat.start<2.4?0:1;return {npc:i?chat.right:chat.left,text:chat.lines[i],elapsed:time-chat.start-i*2.4};
}

export function tavernGesture(actor,time){
 if(actor.moving||actor.speechMouth||actor.tavernPatron==='tarot'&&actor.animationAction!=='train_sit')return 0;
 const cycle=((time+actor.beat)%6.8+6.8)%6.8;
 if(cycle>1.8)return 0;
 const ease=t=>t*t*(3-2*t);
 if(cycle<.55)return ease(cycle/.55);
 if(cycle>1.18)return ease((1.8-cycle)/.62);
 return 1;
}

export function poseTavernPatron(pose,actor,time){
 const amount=tavernGesture(actor,time);
 if(!amount)return false;
 const mouth=pose.mouth,hand=pose.handR,elbow=pose.elbowR;
 const aim=actor.tavernPatron==='tarot'?[hand[0]-1.4,hand[1]+7,hand[2]+1.2]:[mouth[0]+3,mouth[1]+1.6,mouth[2]-(actor.tavernPatron==='sip'?2.7:0)];
 pose.handR=hand.map((v,i)=>v+(aim[i]-v)*amount);
 pose.elbowR=[elbow[0]+amount,elbow[1]+amount*1.5,elbow[2]+amount*1.8];
 return true;
}

export function drawPatronService(c,actor,hand,time){
 if(actor.tavernPatron==='tarot'||tavernGesture(actor,time)<.09)return;
 const {x,y}=hand;
 if(actor.tavernPatron==='sip')drawTavernTankard(c,x+1,y+2);
 else{
  b(c,x-3,y-3,6,3,'#855337');b(c,x-2,y-4,4,2,'#dbac70');b(c,x+1,y-3,1,1,'#f0c286');
 }
}

export function drawTavernPatronStool(c,npc){
 const {x,y}=npc;
 b(c,x-8,y+3,16,2,'#33282955');
 for(const dx of [-5,4]){
  b(c,x+dx,y-4,3,8,'#49362f');b(c,x+dx+1,y-3,1,6,'#926c4d');
 }
 p(c,'#473631',[[x-9,y-6],[x-5,y-10],[x+6,y-10],[x+9,y-5],[x+6,y-3],[x-7,y-3]]);
 b(c,x-6,y-9,12,3,'#ad8057');b(c,x-6,y-7,13,1,'#d1a272');b(c,x-7,y-5,15,1,'#6d4940');
}
