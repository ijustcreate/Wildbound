import {enableExpeditionLayers,withExpeditionLayer} from './expedition-player-layers.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {startNightEvent} from './night-enemies.mjs';
import {spellTransition} from './portal-transition.mjs';
import {give,take,count} from './items.mjs';
import {spawnSmokeMonster} from './smoke-monster.mjs';
import {spawnBoneCarver} from './bone-carver.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {drawWildBoardCard} from './wild-board-cards.mjs';

const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
export function boardLanding(g,origin,minRadius=0){
 for(const radius of [minRadius,minRadius+36,minRadius+80,minRadius+144,minRadius+216,minRadius+320]){
  for(let i=0;i<(radius?16:1);i++){
   const a=i*Math.PI/8,x=Math.round(origin.x+Math.cos(a)*radius),y=Math.round(origin.y+Math.sin(a)*radius);
   if([[0,0],[13,0],[-13,0],[0,13],[0,-13]].every(([dx,dy])=>wildLandsSurfaceAt(g.trainTest.design,x+dx,y+dy)==='grass'&&!g.blocked(x+dx,y+dy,9)))return {x,y};
  }
 }
 return null;
}
function summon(g,quest){
 for(const [i,kind] of quest.card.actors.entries()){
  const angle=i*2.4,pool=quest.card.formation==='pond'&&wildHomestead(g.trainTest.design)?.pools[0];
  const origin=pool?{x:pool.x+pool.w/2,y:pool.y+pool.h+20}:quest;
  let point=boardLanding(g,{x:origin.x+Math.cos(angle)*(pool?25:135),y:origin.y+Math.sin(angle)*(pool?25:135)});
  const piano=quest.card.id==='piano-lion'&&wildHomestead(g.trainTest.design)?.furniture.find(f=>f.kind==='piano'&&!f.destroyed);
  const landing=piano&&boardLanding(g,{x:piano.x-32,y:piano.y+piano.h/2});
  if(landing)point={x:piano.x+piano.w*.65,y:piano.y+piano.h/2};
  if(kind==='crocodile')for(const radius of [100,155,210,270]){
   let water;
   for(let k=0;k<16&&!water;k++){
    const x=Math.round(quest.x+radius*Math.cos(k*Math.PI/8)),y=Math.round(quest.y+radius*Math.sin(k*Math.PI/8));
    if(wildLandsSurfaceAt(g.trainTest.design,x,y)==='water'&&!g.blocked(x,y,10,false,true))water={x,y};
   }
   if(water){point=water;break;}
  }
  if(!point)continue;
  if(kind==='bone_carver'){spawnBoneCarver(g);continue;}
  const actor=kind==='smoke_monster'?spawnSmokeMonster(g,point):spawnBoardCardActor(g,kind,point,quest.group,i);
  if(actor&&landing){
   actor.pianoPerch={...point,landing,depth:piano.y+piano.h+1,age:-(quest.card.perchDelay||0)};
   actor.stun=1.55-actor.pianoPerch.age;actor.faceX=-1;actor.faceY=0;
  }
  if(actor){actor.group=quest.group;actor.boardCardMember=i;
   if(quest.card.mechanic==='carriers')actor.boardKeepsake=true;
   if(kind==='dreadmane_lion'||kind==='scorpion_boss')actor.boss=true;
  }
  if(actor)startNightEvent(g,{kind},[actor]);
 }
}
export function inBoardRoom(g,room,callback){
 if((g.trainTest.design.activeRoom||null)===(room||null))return callback();
 enableExpeditionLayers(g);
 return withExpeditionLayer(g,room||null,callback);
}
export function beginBoardEncounter(g,s,card,origin,playerId,home){
 const group=g.nextId++,steps=card.steps.map((label,i)=>{
  const angle=i*2.4-.8;
  const offset=card.offsets?.[i]||[Math.cos(angle)*105,Math.sin(angle)*105];
  return {label,...(boardLanding(g,{x:origin.x+offset[0],y:origin.y+offset[1]})||origin)};
 });
 const quest={room:g.trainTest.design.activeRoom||null,group,card,steps,index:0,...origin,home,travelers:[playerId],time:0,done:false};
 if(['reflection','straps','tolls','shadow','impostor','melody','trade'].includes(card.mechanic)){
  quest.choices=Array.from({length:3},(_,i)=>boardLanding(g,{x:origin.x+(i-1)*75,y:origin.y+105})||steps[0]);
  quest.answer=Math.floor(g.random()*3);
 }
 if(card.mechanic==='harvest')quest.harvest=[0,1,2].map(i=>({x:origin.x-95+i*35,y:origin.y+100,claimed:false}));
 (s.quests??=[]).push(quest);
 if(card.mode!=='challenge')summon(g,quest);
 return quest;
}
export function boardQuestPoint(q){
 if(q.done)return q;
 const goal=q.steps[q.index]||q;
 if(q.choices&&q.index===0||q.card.mechanic==='melody'&&!q.done)return {...goal,...q.choices[q.card.pattern?.[q.index]??q.answer]};
 if(q.dropped)return {...q.dropped,label:'Pick up '+q.card.prop};
 if(q.card.mechanic==='toss')return {...goal,x:goal.x+Math.sin(q.time*1.8)*22,y:goal.y-Math.abs(Math.sin(q.time*2.5))*12};
 return goal;
}
export function boardHazard(q){
 if(!q.card.hazard||q.done)return null;
 const cycle=Math.floor(q.time/3),phase=q.time/3-cycle;
 const base=q.steps[cycle%q.steps.length],spread=q.card.hazard==='lightning'?0:18;
 return {x:base.x+Math.sin(cycle*2.4)*spread,y:base.y+Math.cos(cycle*2.4)*spread,phase,cycle};
}
function complete(g,q){
 q.done=true;
 g.message?.(q.card.id==='final-first-hunt'?'The pack falls silent. Find your own way home.':q.card.name+(q.card.site==='home'?' · Event complete.':' · Jump into the return ring.'));
 g.onSound?.('magic',q);g.persist?.();
}
function objectiveAction(g,q,p){
 const c=q.card;
 if(q.dropped){delete q.dropped;q.carrier=p.id;return false;}
 if(c.mode==='carry'){
  if(q.index%2===0)q.carrier=p.id;
  else if(q.carrier!==p.id)return false;
  else delete q.carrier;
 }
 if(c.mechanic==='rest'&&!q.index){
  if(!(q.rested??=[]).includes(p.id)){g.heal?.(p,12);give(p.inventory,'potion',1);q.rested.push(p.id);}
 }
 if(c.mechanic==='trade'){
  const choice=q.choices.findIndex(pt=>near(p,pt,35));
  if(choice===2){const s=g.trainTest.homesteadBoard;
   const preview=s.forecast||drawWildBoardCard(g,s,true);
   if(preview){s.forecast=preview;g.message?.('The next portal card is '+preview.name+'.');}
  }
  else give(p.inventory,choice===1?'stamina_potion':'potion',1);
 }
 if(c.mode==='challenge')summon(g,q);
 return true;
}
export function moveBoardTraveler(g,p,spot){
 if(g.trainTest.expeditionRoomActors)p.wildLandsRoom=spot.room||null;
 Object.assign(p,{x:spot.x,y:spot.y,room:null,swimming:false,underBridge:false,trainRide:null,trainDeck:false,trainGround:0,trainVisualLift:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,moving:false,walking:false,moveSpeed:0,diveDepth:0,ui:null});
 p.boardArrivalAt=g.trainTest.time;
 spellTransition(g,[p.id],{effect:'portkey'});
}
export function tickBoardEncounters(g,s,dt,inputs){
 if(!s.quests)return;
 for(const actor of g.enemies){
  const perch=actor.pianoPerch;if(!perch)continue;
  perch.age+=dt;
  const u=Math.min(1,Math.max(0,(perch.age-1.1)/.4));
  actor.x=perch.x+(perch.landing.x-perch.x)*u;
  actor.y=perch.y+(perch.landing.y-perch.y)*u;
  if(u===1)delete actor.pianoPerch;
 }
 for(const q of s.quests){
  if((q.room||null)!==(g.trainTest.design.activeRoom||null))continue;
  const travel=q.card.site!=='home',mode=q.card.mode;
  if(q.done){
   if(q.card.id==='final-first-hunt'){
    q.travelers=q.travelers.filter(id=>!g.players.some(p=>p.id===id&&near(p,q.home,110)));
    continue;
   }
   if(travel)for(const p of g.players){
    if(!q.travelers.includes(p.id)||p.hp<=0||!near(p,q,40)||!inputs[p.device]?.jump)continue;
    const dest=inBoardRoom(g,null,()=>boardLanding(g,q.home));if(!dest)continue;
    moveBoardTraveler(g,p,{...dest,room:null});q.travelers=q.travelers.filter(id=>id!==p.id);g.persist?.();
   }
   continue;
  }
  q.time+=dt;
  const hazard=boardHazard(q);
  if(hazard&&hazard.phase>.78&&q.lastStrike!==hazard.cycle){
   q.lastStrike=hazard.cycle;
   for(const p of g.players)if(p.hp>0&&near(p,hazard,26))g.hurt?.(p,3,hazard);
   if(q.card.hazard==='lightning'&&near(hazard,boardQuestPoint(q),24)&&g.players.some(p=>near(p,hazard,45))){
    q.index++;g.onSound?.('magic',hazard);if(q.index>=q.steps.length)complete(g,q);
   }
  }
  if(q.done)continue;
  const carrier=g.players.find(p=>p.id===q.carrier);
  if(q.carrier!=null){
   if(!carrier||carrier.hp<=0||inputs[carrier.device]?.dodge){q.dropped=carrier?{x:carrier.x,y:carrier.y}:{x:q.x,y:q.y};delete q.carrier;}
   else q.heldAt={x:carrier.x,y:carrier.y};
  }
  const actors=g.enemies.filter(e=>e.group===q.group&&e.hp>0),enemies=actors.length>0;
  const mech=q.card.mechanic;
  const active=g.players.filter(p=>p.hp>0&&!p.room&&(!travel||q.travelers.includes(p.id)));
  if(mech==='harvest'){
   const reaper=actors.find(e=>e.kind==='grim_reaper');
   for(const fruit of q.harvest||[]){
    if(fruit.claimed)continue;
    if(active.some(p=>near(p,fruit,22))){fruit.claimed=true;if(reaper)reaper.hp=Math.max(1,reaper.hp-reaper.maxHp*.16);g.onSound?.('pickup',fruit);}
    else if(reaper){const length=Math.max(1,Math.hypot(reaper.x-fruit.x,reaper.y-fruit.y));fruit.x+=(reaper.x-fruit.x)*dt*9/length;fruit.y+=(reaper.y-fruit.y)*dt*9/length;if(length<12)fruit.claimed=true;}
   }
  }
  if(mech==='decoy'&&active.some(p=>inputs[p.device]?.attack&&near(p,boardQuestPoint(q),100))&&q.time>(q.decoyUntil||0)){
   const point=boardQuestPoint(q);q.decoyUntil=q.time+2.5;
   for(const actor of actors){actor.stun=2.5;actor.faceX=Math.sign(point.x-actor.x);}
   g.onSound?.('hit',point);
  }
  if(mech==='offering'&&!enemies){complete(g,q);continue;}
  if(mech==='toss'&&q.card.site==='home'){
   const trader=active.find(p=>count(p,'fruit')>0&&actors.some(e=>near(e,p,32))&&inputs[p.device]?.interact);
   if(trader&&take(trader.inventory,'fruit',1)){complete(g,q);continue;}
  }
  if(mech==='hive'&&q.carrier!=null){
   const carrier=active.find(p=>p.id===q.carrier);
   if(carrier)for(const e of actors){e.targetId=carrier.id;e.faceX=Math.sign(carrier.x-e.x);}
  }
  if(q.card.mechanic==='carriers')for(const actor of actors){
   const item=q.steps[actor.boardCardMember];if(item&&actor.boardKeepsake){item.x=actor.x;item.y=actor.y;}
  }
  if(q.card.mechanic==='patrol')for(const actor of actors){
   if(g.players.some(p=>near(p,actor,70)))continue;
   const a=q.time*.45+actor.boardCardMember*Math.PI;
   g.moveActor?.(actor,(q.x+Math.cos(a)*100-actor.x)*dt,(q.y+Math.sin(a)*55-actor.y)*dt);
  }
  if(q.card.mechanic==='winch'&&q.index===1&&g.players.some(p=>!q.travelers.includes(p.id)&&near(p,q.home,65)&&inputs[p.device]?.interact)){
   q.index++;g.onSound?.('magic',q.home);g.message?.('The winch turns from the Homestead.');g.persist?.();
  }
  if(mode==='defeat'||mode==='survive'||mode==='challenge'&&q.index){
   if(!enemies||mode==='survive'&&q.time>=(q.card.limit||120)){
    if(mode==='survive')for(const actor of actors)actor.hp=0;
    complete(g,q);
   }
   continue;
  }
  if(mode==='mireheart'){if(g.trainTest.wildSlimeHollow?.cleared)complete(g,q);continue;}
  if(q.card.hazard==='lightning')continue;
  const point=boardQuestPoint(q),choices=q.choices&&(q.index===0||q.card.mechanic==='melody');
  for(const p of g.players){
   if(p.hp<=0||p.room||travel&&!q.travelers.includes(p.id))continue;
   const input=inputs[p.device];
   const pressed=!!input?.interact,held=(q.held??={})[p.id];q.held[p.id]=pressed;
   if(!pressed||held)continue;
   if(choices){
    const selected=q.choices.findIndex(pt=>near(p,pt,35));
    if(selected<0)continue;
    if(q.card.mechanic!=='trade'&&selected!==(q.card.pattern?.[q.index]??q.answer)){
     g.onSound?.('hit',p);if(q.card.mechanic==='melody'){q.index=0;summon(g,q);}continue;
    }
   }else if(!near(p,point,40))continue;
   if(q.card.mechanic==='carriers'){const thief=actors.find(e=>e.boardCardMember===q.index);if(thief)thief.boardKeepsake=false;}
   if(q.card.mechanic==='tribute'&&!q.index&&p.coins>=3&&input.use){p.coins-=3;complete(g,q);break;}
   if(!objectiveAction(g,q,p))continue;
   q.index++;g.onSound?.('magic',p);
   if(q.index>=q.steps.length)complete(g,q);else g.message?.(q.steps[q.index].label);
   g.persist?.();break;
  }
 }
 s.quests=s.quests.filter(q=>!q.done||q.card.site!=='home'&&(q.travelers.length||s.follow?.group===q.group));
}
