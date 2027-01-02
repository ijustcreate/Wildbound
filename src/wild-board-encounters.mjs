import {applyTimedStatus} from './timed-status.mjs';
import {requestPartyTravel,togetherParty} from './party-travel.mjs';
import {FERN_GLADE_HUNT,isFernGladeHunt,summonFernGladePack,fernGladeActors,fernGladePackReady} from './fern-glade-pack.mjs';
import {isLightningRodQuest,ensureLightningRod,lightningRodPoint,interactLightningRod,tickLightningRod} from './homestead-lightning-rod.mjs';
import {enableExpeditionLayers,withExpeditionLayer} from './expedition-player-layers.mjs';
import {KITCHEN_MONKEY_CARD,kitchenBananaSpots,spawnKitchenMonkeys,tickKitchenMonkeys,finishKitchenMonkeys} from './kitchen-monkeys.mjs';
import {isDrySupplyQuest,initializeDrySupplies,tickDrySupplies,drySupplyPieces} from './dry-supply-event.mjs';
import {PLANT_INVASION_CARD,spawnPlantInvasion,tickPlantInvasion} from './plant-invasion.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {startNightEvent} from './night-enemies.mjs';
import {spellTransition} from './portal-transition.mjs';
import {give,take,count} from './items.mjs';
import {spawnSmokeMonster} from './smoke-monster.mjs';
import {spawnBoneCarver} from './bone-carver.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {homesteadWard} from './final-expedition.mjs';
import {HAZARD_EVENTS,startHazard} from './hazards.mjs';
import {canStampede,drawWildBoardCard,isRetiredLanternCard,retireLanternBoardState} from './wild-board-cards.mjs';

const near=(a,b,r)=>Math.hypot(a.x-b.x,a.y-b.y)<=r;
export function boardLanding(g,origin,minRadius=0,accept=null){
 for(const radius of [minRadius,minRadius+36,minRadius+80,minRadius+144,minRadius+216,minRadius+320]){
  for(let i=0;i<(radius?16:1);i++){
   const a=i*Math.PI/8,x=Math.round(origin.x+Math.cos(a)*radius),y=Math.round(origin.y+Math.sin(a)*radius);
   if(accept&&!accept({x,y}))continue;
   if([[0,0],[13,0],[-13,0],[0,13],[0,-13]].every(([dx,dy])=>wildLandsSurfaceAt(g.trainTest.design,x+dx,y+dy)==='grass'&&!g.blocked(x+dx,y+dy,9)))return {x,y};
  }
 }
 return null;
}
import {releaseZombies} from './zombie-horde.mjs';
import {initializeHouseRaid,tickHouseRaid} from './zombie-house-raid.mjs';
function summon(g,quest){
 if(quest.card.id===PLANT_INVASION_CARD){spawnPlantInvasion(g,quest);return;}
 if(isFernGladeHunt(quest)){summonFernGladePack(g,quest,boardLanding,true);return;}
 if(quest.card.id===KITCHEN_MONKEY_CARD){spawnKitchenMonkeys(g,quest);return;}
 if(quest.card.siege){quest.horde=quest.card.siege;delete quest.card.siege;releaseZombies(g,quest);return;}
 if(quest.card.id==='wild-4'){initializeHouseRaid(g,quest);return;}
 for(const [i,kind] of quest.card.actors.entries()){
  const angle=i*2.4,pool=quest.card.formation==='pond'&&wildHomestead(g.trainTest.design)?.pools[0];
  const origin=pool?{x:pool.x+pool.w/2,y:pool.y+pool.h+20}:quest;
  let point=boardLanding(g,{x:origin.x+Math.cos(angle)*(pool?25:135),y:origin.y+Math.sin(angle)*(pool?25:135)});
  const piano=quest.card.id==='piano-lion'&&wildHomestead(g.trainTest.design)?.furniture.find(f=>f.kind==='piano'&&!f.destroyed);
  const landing=piano&&boardLanding(g,{x:piano.x-54,y:piano.y+piano.h/2});
  if(landing)point={x:piano.x+piano.w/2,y:piano.y+piano.h/2};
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
  if(actor&&landing)Object.assign(actor,{stun:0,faceX:-1,faceY:0,groundHeight:32,pianoPerch:{...point,landing,age:0}});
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
// Keep the route relative to the actual arrival, even when a site was obstructed.
function objectiveLayout(g,s,card,origin){
 const house=card.site==='home'&&wildHomestead(g.trainTest.design);
 const room=g.trainTest.design.activeRoom||null;
 const used=[origin];
 for(const q of s.quests||[])if(!q.done&&q.room===room)used.push(...(availablePieces(q)||[boardQuestPoint(q)]),...(q.choices||[]));
 const at=(dx,dy,base=origin)=>({x:base.x+dx,y:base.y+dy});
 function place(target){
  const spot=boardLanding(g,target,0,p=>used.every(other=>!near(p,other,72)))
   ||boardLanding(g,target)||boardLanding(g,origin)||origin;
  used.push(spot);return spot;
 }
 function nearest(items){
  return items.filter(b=>!b.destroyed).map(b=>at((b.w||0)/2,b.h||0,b))
   .sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))[0];
 }
 const pool=house&&house.pools[0];
 const door=house&&nearest(house.doors.filter(d=>d.kind!=='garage'));
 const tree=house&&nearest(house.trees);
 const choiceOrigin=card.mechanic==='trade'&&tree?at(0,-64,tree):origin;
 const choices=['reflection','straps','tolls','shadow','impostor','melody','trade'].includes(card.mechanic)
  ?[-92,0,92].map((x,i)=>place(at(x,i===1?132:108,choiceOrigin))):null;
 const harvest=card.mechanic==='harvest'?[-82,0,82].map(x=>({...place(at(x,108)),claimed:false})):null;
 const steps=[];
 const bananas=card.id===KITCHEN_MONKEY_CARD?kitchenBananaSpots(g):[];
 for(const [i,label] of card.steps.entries()){
  let target;
  if(card.offsets?.[i])target=at(...card.offsets[i]);
  else if(pool&&card.formation==='pond')target=at(pool.w/2,pool.h+40,pool);
  else if(door&&card.prop==='lantern')target=at(0,196-i*82,door);
  else if(tree&&card.mechanic==='hive'&&i===1)target=at(0,36,tree);
  else if(card.prop==='eye')target=at([-116,116,0][i],-88);
  else if(card.prop==='crate')target=i%2?at(0,-96):at((i/2-1)*105,116);
  else if(card.prop==='rope')target=at(i?140:-100,80);
  else if(card.prop==='ward')target=at(i%2?65:-65,-85-i*64);
  else target=at((i-(card.steps.length-1)/2)*112,i%2?-158:-90);
  const point=bananas[i]|| (choices&&(i===0||card.mechanic==='melody')?choices[card.pattern?.[i]??1]
   :harvest?harvest[1]:card.prop==='crate'&&i>1&&i%2?steps[1]:place(target));
  steps.push({x:point.x,y:point.y,label});
 }
 return {steps,choices,harvest};
}
export function beginBoardEncounter(g,s,card,origin,playerId,home){
 if(isRetiredLanternCard(card))return null;
 if(card.id===FERN_GLADE_HUNT){const existing=s.quests?.find(isFernGladeHunt);if(existing){if(!existing.travelers.includes(playerId))existing.travelers.push(playerId);return existing;}}
 if(card.id==='wild-4'&&!card.siege){const existing=s.quests?.find(q=>q.card.id==='wild-4'&&!q.done&&!q.horde);if(existing)return existing;}
 if(card.id==='wild-8'){const existing=s.quests?.find(q=>isLightningRodQuest(q)&&!q.done);if(existing)return existing;}
 if(card.site==='home'&&card.hazard==='stampede'){
  const t=g.trainTest;
  if(!canStampede(t))return null;
  const piano=wildHomestead(t.design)?.furniture.find(f=>f.kind==='piano');
  const {left,right}=homesteadWard;
  const direction=piano&&piano.x+piano.w/2<(left+right)/2?1:-1;
  const lane=piano?piano.y+piano.h/2:home.y;
  startHazard(g,HAZARD_EVENTS.find(e=>e.type==='stampede'),{
   direction,lane,start:direction>0?left-64:right+64,exit:direction>0?right+64:left-64,
  });
  return null;
 }
 const group=g.nextId++,{steps,choices,harvest}=card.id==='wild-6'?{steps:[{...origin,label:card.steps[0]}],choices:null,harvest:null}:objectiveLayout(g,s,card,origin);
 const quest={room:g.trainTest.design.activeRoom||null,group,card,steps,index:0,...origin,home,travelers:[playerId],time:0,done:false};
 if(choices){
  quest.choices=choices;
  quest.answer=Math.floor(g.random()*3);
 }
 if(harvest)quest.harvest=harvest;
 if(isDrySupplyQuest(quest))initializeDrySupplies(g,s,quest,boardLanding);
 (s.quests??=[]).push(quest);
 if(isLightningRodQuest(quest))ensureLightningRod(g,quest);
 if(card.mode!=='challenge')summon(g,quest);
 return quest;
}
// Preserve the completed prefix of older, sequential saves on first interaction.
function independentCount(q){
 if(q.done)return 0;
 if(q.card.mechanic==='mirrors')return q.index<2?2:0;
 if(q.card.id===KITCHEN_MONKEY_CARD)return q.steps.length;
 return q.card.mechanic==='carriers'||q.card.id==='wild-24'?q.steps.length:0;
}
export function availablePieces(q){
 if(isDrySupplyQuest(q))return q.done?[]:drySupplyPieces(q);
 const n=independentCount(q);
 if(!n)return null;
 return q.steps.slice(0,n).filter((pt,i)=>q.claimedPieces?!q.claimedPieces.includes(i):i>=q.index);
}
export function boardQuestPoint(q){
 if(isLightningRodQuest(q)&&!q.done)return lightningRodPoint(q);
 const pieces=availablePieces(q);
 if(pieces?.length)return pieces[0];
 if(q.done)return q;
 const goal=q.steps[q.index]||q;
 if(q.harvest)return {...goal,...(q.harvest.find(f=>!f.claimed)||q)};
 if(q.choices&&q.index===0||q.card.mechanic==='melody'&&!q.done)return {...goal,...q.choices[q.card.pattern?.[q.index]??q.answer]};
 if(q.dropped)return {...q.dropped,label:'Pick up '+q.card.prop};
 if(q.card.mechanic==='toss')return {...goal,x:goal.x+Math.sin(q.time*1.8)*22,y:goal.y-Math.abs(Math.sin(q.time*2.5))*12};
 return goal;
}
export function boardHazard(q){
 if(!q.card.hazard||q.done||isLightningRodQuest(q))return null;
 const cycle=Math.floor(q.time/3),phase=q.time/3-cycle;
 const base=q.steps[cycle%q.steps.length],spread=q.card.hazard==='lightning'?0:18;
 return {x:base.x+Math.sin(cycle*2.4)*spread,y:base.y+Math.cos(cycle*2.4)*spread,phase,cycle};
}
function complete(g,q){
 if(q.done)return;
 q.done=true;
 if(q.card.id===KITCHEN_MONKEY_CARD)finishKitchenMonkeys(g,q);
 const board=g.trainTest?.homesteadBoard;
 if(board&&(board.treasureMarks||0)<5){
  board.treasureMarks=(board.treasureMarks||0)+1;
  g.effects?.push({x:q.x,y:q.y-24,text:'Victory mark '+board.treasureMarks+'/5',color:'#ffe59b',life:2});
 }
 g.message?.(q.card.id==='final-first-hunt'?'The pack falls silent. Find your own way home.':q.card.name+(q.card.site==='home'?' · Event complete.':' · Jump into the return ring.'));
 g.onSound?.('magic',q);g.persist?.();
}
export function interactBoardLightningRod(g,p){return interactLightningRod(g,p,complete);}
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
 if(retireLanternBoardState(s))g.persist?.();
 if(!s.quests)return;
 // Retire saved gate objectives without launching a surprise herd on load.
 if(!g.trainTest.design.activeRoom&&s.quests.some(q=>q.card.id==='wild-14'&&q.card.mode==='trail')){
  const retired=new Set(s.quests.filter(q=>q.card.id==='wild-14'&&q.card.mode==='trail').map(q=>q.group));
  g.enemies=g.enemies.filter(e=>!retired.has(e.group));
  s.quests=s.quests.filter(q=>!retired.has(q.group));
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
    if(togetherParty(g)){
     if(p.ui)continue;
     requestPartyTravel(g,p,'board-return:'+q.group,'return to the Homestead',party=>{
      const positions=inBoardRoom(g,null,()=>party.reduce((arr,hero,i)=>{if(!arr)return null;const pos=i===0?dest:boardLanding(g,dest,32,at=>arr.every(other=>!near(other,at,22)));return pos?[...arr,pos]:null;},[]));
      if(!positions)return;
      party.forEach((hero,i)=>moveBoardTraveler(g,hero,{...positions[i],room:null}));q.travelers=q.travelers.filter(id=>!party.some(hero=>hero.id===id));g.persist?.();
     },{auto:true});continue;
    }
    moveBoardTraveler(g,p,{...dest,room:null});q.travelers=q.travelers.filter(id=>id!==p.id);g.persist?.();
   }
   continue;
  }
  q.time+=dt;
  if(isLightningRodQuest(q)){tickLightningRod(g,q);continue;}
  if(q.card.id===KITCHEN_MONKEY_CARD)tickKitchenMonkeys(g,q);
  if(q.card.id===PLANT_INVASION_CARD){if(tickPlantInvasion(g,q))complete(g,q);continue;}
  if(isDrySupplyQuest(q)){if(tickDrySupplies(g,s,q,boardLanding))complete(g,q);continue;}
  const hazard=boardHazard(q);
  if(hazard&&hazard.phase>.78&&q.lastStrike!==hazard.cycle){
   q.lastStrike=hazard.cycle;
   for(const p of g.players)if(p.hp>0&&near(p,hazard,26))g.hurt?.(p,3,hazard);

  }
  if(q.done)continue;
  const carrier=g.players.find(p=>p.id===q.carrier);
  if(q.carrier!=null){
   if(!carrier||carrier.hp<=0||inputs[carrier.device]?.dodge){q.dropped=carrier?{x:carrier.x,y:carrier.y}:{x:q.x,y:q.y};delete q.carrier;}
   else q.heldAt={x:carrier.x,y:carrier.y};
  }
  if(q.homeRaid){if(tickHouseRaid(g,q))complete(g,q);continue;}
  if(isFernGladeHunt(q)&&summonFernGladePack(g,q,boardLanding))g.persist?.();
  const actors=isFernGladeHunt(q)?fernGladeActors(g,q):g.enemies.filter(e=>e.group===q.group&&e.hp>0),enemies=actors.length>0;
  if(q.horde){
   const h=q.horde;
   if(h.sent<h.total&&(q.time>=h.next||!h.retry&&!enemies&&h.sent===h.size*h.wave)){
    releaseZombies(g,q);g.persist?.();continue;
   }
   q.steps[0].label='Wave '+h.wave+'/'+Math.ceil(h.total/h.size)+' · '+(h.sent-actors.length)+'/'+h.total+' defeated'+
     (h.sent<h.total?' · Next in '+Math.ceil(h.next-q.time)+'s':'');
   if(h.sent<h.total)continue;
  }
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
   for(const actor of actors){applyTimedStatus(actor,'stun',2.5,true);actor.faceX=Math.sign(point.x-actor.x);}
   g.onSound?.('hit',point);
  }
  if(mech==='offering'&&!enemies){complete(g,q);continue;}
  if(mech==='toss'&&q.card.site==='home'&&q.card.id!==KITCHEN_MONKEY_CARD){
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
   if(isFernGladeHunt(q)&&!fernGladePackReady(q))continue;
   if(!enemies||mode==='survive'&&q.time>=(q.card.limit||120)){
    if(mode==='survive')for(const actor of actors)actor.hp=0;
    complete(g,q);
   }
   continue;
  }
  if(mode==='mireheart'){if(g.trainTest.wildSlimeHollow?.cleared)complete(g,q);continue;}

  const pieces=availablePieces(q);
  if(pieces){
   for(const p of active){
    const pressed=!!inputs[p.device]?.interact,held=(q.held??={})[p.id];
    q.held[p.id]=pressed;
    if(!pressed||held||p.ui)continue;
    const index=pieces.findIndex(pt=>near(p,pt,40));if(index<0)continue;
    const [pt]=pieces.splice(index,1),i=q.steps.indexOf(pt);
    q.claimedPieces??=Array.from({length:q.index},(_,k)=>k);
    q.claimedPieces.push(i);
    const thief=actors.find(e=>e.boardCardMember===i);
    if(thief)thief.boardKeepsake=false;
    q.index++;g.onSound?.('magic',pt);
    if(q.index===q.steps.length){complete(g,q);break;}
    g.message?.(q.card.name+' · '+q.index+'/'+q.steps.length);
    g.persist?.();
   }
   continue;
  }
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
   if(q.card.mechanic==='tribute'&&!q.index&&p.coins>=3&&input.use){p.coins-=3;complete(g,q);break;}
   if(!objectiveAction(g,q,p))continue;
   q.index++;g.onSound?.('magic',p);
   if(q.index>=q.steps.length)complete(g,q);else g.message?.(q.steps[q.index].label);
   g.persist?.();break;
  }
 }
 s.quests=s.quests.filter(q=>!q.done||q.card.site!=='home'&&(q.travelers.length||s.follow?.group===q.group));
}
