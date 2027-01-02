import {OLTHOI_FORGE_RECIPES} from './olthoi-forge-items.mjs';
import {REGIONAL_RECIPES,REGIONAL_CLUE} from './regional-exploration-rewards.mjs';
const FORGE_RECIPES=[...OLTHOI_FORGE_RECIPES,...REGIONAL_RECIPES];
import {brinebellBedFor} from './brinebell-bed-routines.mjs';
import {withStructureCollisionQueries} from './expansion.mjs';
import {householdStory} from './brinebell-room-stories.mjs';
import {tradeAction} from './brinebell-trade-motion.mjs';
import {ringBell,canRingBell} from './brinebell-bell.mjs';
import {wildClockHour} from './wild-clock.mjs';
import {startFiddle,tickFiddle,fiddlePlaying} from './brinebell-fiddle.mjs';
import {give,take,count,ITEMS} from './items.mjs';
import {DAY_LENGTH} from './night-cycle.mjs';
import {createResidentNavigation} from './resident-navigation.mjs';
import {BRINEBELL_CAST,BRINEBELL_ERRANDS,BRINEBELL_SETTINGS} from './brinebell-data.mjs';
import {openObservatory} from './observatory-ui.mjs';
import {brinebellBuildings,BRINEBELL_FIELD,BRINEBELL_GATE,BRINEBELL_APPLES,surveyPoint,BRINEBELL_LOST,BRINEBELL_DOCKS,brinebellAt,brinebellBlocked} from './brinebell-layout.mjs';
import {brinebellBoatChoices,startBrinebellVoyage,brinebellBoatPrompt,interactBrinebellBoat,tickBrinebellBoats} from './brinebell-boats.mjs';

import {iriDreamDiscovered,iriDreamGeometry,tickIriDream,IRI_PRIMARY} from './iri-dream.mjs';
export const FLEECE_DAYS=3;
export const FOLLOW_SECONDS=180;
const active=g=>g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&!g.trainTest.activeTwilightReality;
const identity=p=>String(p.characterId??p.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const notice=(g,text)=>{const t=g.trainTest;t.notice=text;t.noticeUntil=t.time+5;};
const records=p=>{const q=((p.npcQuests??={}).brinebell??={met:[],errands:{}});if(!Array.isArray(q.met))q.met=[];if(!q.errands||typeof q.errands!=='object')q.errands={};return q;};
const resident=n=>({id:n.id,x:n.work.x,y:n.work.y,step:0,faceX:0,faceY:1});
export function brinebellState(g){
  const t=g.trainTest;if(!t?.design.wildLands)return null;
  const existing=t.brinebell;
  const state=t.brinebell??={version:1,actors:BRINEBELL_CAST.map(resident),
    sheep:Array.from({length:9},(_,i)=>({id:'brinebell-sheep-'+i,x:BRINEBELL_FIELD.x+(i%4+.5)*BRINEBELL_FIELD.w/4,y:BRINEBELL_FIELD.y+(Math.floor(i/4)+.5)*BRINEBELL_FIELD.h/3,blackWool:i===7,step:0})),
    lost:{id:'brinebell-lost-sheep',...BRINEBELL_LOST,step:0},harvest:{},boats:[],returned:false};
  if(state.version===1){
    for(const [i,[u,v]] of [[121,110],[136,131]].entries()){
      const position=surveyPoint(u,v),id='orchard-ewe-'+i;
      if(!state.sheep.some(s=>s.id===id))state.sheep.push({id,...position,spawnX:position.x,spawnY:position.y,step:0});
    }
    state.version=2;
  }
  if(state.version===2){
    // Keep authored spawns and routes in world coordinates when loading an older flock.
    if(existing){
      const old=surveyPoint(-74,-60);
      for(const s of state.sheep){
        if(s.spawnX!=null||t.liveBrinebellRoutes?.[s.id]?.nodes?.length)continue;
        s.x+=BRINEBELL_FIELD.x-old.x;
        s.y+=BRINEBELL_FIELD.y-old.y;
      }
      if(state.returned)state.lost=state.sheep.find(s=>s.id===state.lost.id)??state.lost;
      const pip=state.actors.find(a=>a.id==='brinebell_pip');
      if(pip&&!t.liveBrinebellRoutes?.[pip.id]?.nodes?.length)Object.assign(pip,BRINEBELL_CAST.find(n=>n.id===pip.id).work);
    }
    state.version=3;
  }
  if(state.version===3||state.version===4){
    for(const n of BRINEBELL_CAST)if(!state.actors.some(a=>a.id===n.id))state.actors.push(resident(n));
    state.version=5;
  }
  for(const n of BRINEBELL_CAST)if(!state.actors.some(a=>a.id===n.id))state.actors.push(resident(n));
  return state;
}
export function brinebellActors(g){
  // Alternate selves are independent of the ordinary errands, sleep and
  // ferry crew. Iri has her own paired-candle presentation and is excluded.
  if(g.trainTest?.design.wildLands&&g.trainTest.activeTwilightReality&&!g.trainTest.design.activeRoom)
    return BRINEBELL_CAST.filter(spec=>spec.id!==IRI_PRIMARY).map(spec=>({...resident(spec),kind:'player',sprite:spec.id,name:spec.name,title:spec.title,
      hp:1,maxHp:1,moving:false,walking:false,animationAction:'idle',brinebellCostume:spec.key,appearance:spec.appearance,equipment:{},
      brinebellSpec:spec,twilightEcho:true}));
  const state=brinebellState(g);if(!state)return [];
  return BRINEBELL_CAST.map(spec=>{
    const a=state.actors.find(a=>a.id===spec.id);
    if(spec.id===IRI_PRIMARY&&iriDreamDiscovered(g)){const point=iriDreamGeometry(g)?.primary;if(point)Object.assign(a,point,{moving:false,walking:false,animationAction:'idle',faceX:1,faceY:0,activity:'keeping the dream candle lit'});delete a.sleepBedId;delete a.bedRest;delete a.sleepHouseId;}
    return Object.assign(a,{kind:'player',sprite:spec.id,name:spec.name,title:spec.title,hp:1,maxHp:1,
      fiddleHappy:(a.fiddleHappyUntil||0)>(g.sky?.elapsed??g.time),brinebellCostume:spec.key,appearance:spec.appearance,equipment:{},brinebellSpec:spec});
  });
}
export function sheepWool(g,s){
  return s.shornAt==null?1:Math.max(0,Math.min(1,((g.sky?.elapsed||0)-s.shornAt)/(DAY_LENGTH*BRINEBELL_SETTINGS.woolDays)));
}
export function brinebellSheep(g){
  const state=brinebellState(g);if(!state)return [];
  return [...state.sheep,...(!state.returned?[state.lost]:[])].map(s=>Object.assign(s,{kind:'sheep',sprite:s.blackWool?'brinebell_black_sheep':'brinebell_sheep',hp:1,
    woolGrowth:sheepWool(g,s),walking:!!s.moving,animationAction:s.eatingUntil>g.trainTest.time?'graze':s.moving?'walk':'freeze',faceX:s.faceX??0,faceY:s.faceY??1}));
}
const navigation=createResidentNavigation({width:4200,height:3400,spacing:24,hasStory:s=>s===1,transferGoals:()=>[],alternativeReach:32});
const walkers=new WeakMap(),collisions=new WeakMap();
function walkResident(g,a,target,dt){
  const d=g.trainTest.design;
  let collision=collisions.get(d);
  if(!collision){collision=(_story,x,y,r)=>brinebellBlocked(d,x+14500,y-5500,r);collisions.set(d,collision);}
  let local=walkers.get(a);if(!local){local={story:1,radius:7,speed:55};walkers.set(a,local);}
  Object.assign(local,{x:a.x-14500,y:a.y+5500,step:a.step});
  navigation.walk(local,{story:1,x:target.x-14500,y:target.y+5500},dt,collision);
  Object.assign(a,{x:local.x+14500,y:local.y-5500,step:local.step,moving:local.moving,walking:local.walking,faceX:local.faceX??a.faceX,faceY:local.faceY??a.faceY});
}
export function brinebellSchedule(g,npc){
  const spec=npc.brinebellSpec||BRINEBELL_CAST.find(n=>n.id===npc.id);
  if(spec.id===IRI_PRIMARY&&iriDreamDiscovered(g))return {...(iriDreamGeometry(g)?.primary||spec.home),activity:'keeping the dream candle lit'};
  const hour=wildClockHour(g);
  if(hour<5||hour>=22){const bed=brinebellBedFor(g.trainTest.design,spec);return bed?{...bed,activity:'sleeping'}:{...spec.home,activity:'resting at home'};}
  if(spec.key==='ena'&&(hour>=18||hour<7))return {...spec.work,activity:'tending the beacon'};
  if(spec.key==='pip')return {...spec.work,activity:hour<18?'watching the flock':'counting sheep'};
  if(spec.key==='tam')return {...spec.work,activity:'waiting for passengers'};
  if(spec.key==='rowan'||spec.key==='rowan_native'){
    if(hour<18)return {...spec.work,activity:'charting the tide'};
    return {...surveyPoint(spec.key==='rowan'?317:329,311),activity:'at the Copper Gull'};
  }
  if(hour>=18&&hour<22&& !['ena','tavin'].includes(spec.key))return {...surveyPoint(317+BRINEBELL_CAST.indexOf(spec)%5*17,287+Math.floor(BRINEBELL_CAST.indexOf(spec)/5)*8),activity:'at the Copper Gull'};
  if(hour>=11&&hour<13)return {...surveyPoint(460+BRINEBELL_CAST.indexOf(spec)%4*16,287+Math.floor(BRINEBELL_CAST.indexOf(spec)/4)*6),activity:'at Bell Square market'};
  return {...spec.work,activity:'working'};
}
function moveSheep(g,s,target,dt,speed){
  const gap=distance(s,target);s.moving=false;if(gap<12)return;
  const step=Math.min(gap,speed*dt),dx=(target.x-s.x)/gap,dy=(target.y-s.y)/gap;
  const x=s.x+dx*step,y=s.y+dy*step;
  if(!g.blocked?.(x,y,7,false,s)){s.x=x;s.y=y;s.faceX=dx;s.faceY=dy;s.step=(s.step||0)+step*14/12;s.moving=true;}
}
function tickVillage(g,state,dt,nearby){
  for(const a of brinebellActors(g)){
    if(a.id===IRI_PRIMARY&&iriDreamDiscovered(g))continue;
    const ferry=state.boats.find(b=>b.ferry);
    if(a.id==='brinebell_tam'&&(ferry?.route||ferry?.dock!=='brinebell')){a.moving=false;a.animationAction=ferry?.route?'scull_oar':'hold_oar';continue;}
    if(a.id==='brinebell_jory'&&fiddlePlaying(g,state)){a.moving=false;a.animationAction='play_violin';a.activity='playing a harbor reel';continue;}
    const speech=g.players.find(p=>p.ui?.brinebell===a.id);
    if(speech){a.moving=false;a.walking=false;a.animationAction='idle';delete a.sleepBedId;delete a.bedRest;a.faceX=speech.x-a.x;a.faceY=speech.y-a.y;continue;}
    const spec=a.brinebellSpec,route=g.trainTest.liveBrinebellRoutes?.[a.id]?.nodes;
    if(!nearby&&(!route?.length||!g.players.some(p=>distance(a,p)<1500)))continue;
    const target=route?.length?route[Math.floor(g.trainTest.time/12)%route.length]:brinebellSchedule(g,a);
    a.activity=target.activity||'walking an authored route';
    walkResident(g,a,target,dt);
    const task=tradeAction(spec.key),asleep=target.activity==='sleeping'&&target.bedId&&distance(a,target)<3;
    if(asleep){a.sleepBedId=target.bedId;a.bedRest=target.rest;a.sleepHouseId=target.houseId;a.bedRestAge=(a.bedRestAge||0)+dt;a.moving=false;a.walking=false;a.animationAction='sleep';}
    else{delete a.sleepBedId;delete a.sleepHouseId;delete a.bedRest;delete a.bedRestAge;if(target.activity==='sleeping')a.activity='heading to bed';
     a.animationAction=a.moving?'walk':target.activity==='working'&&Math.floor(g.time/4)%3===0?(task||'idle'):'idle';}
  }
  for(const [i,s] of state.sheep.entries()){
    const phase=Math.floor(g.trainTest.time/9)+i;
    const route=g.trainTest.liveBrinebellRoutes?.[s.id]?.nodes;
    if(!nearby&&(!route?.length||!g.players.some(p=>distance(s,p)<1500)))continue;
    const target=route?.length?route[Math.floor(g.trainTest.time/9)%route.length]:{x:BRINEBELL_FIELD.x+65+(Math.sin(phase*2.3+i)*.5+.5)*(BRINEBELL_FIELD.w-130),y:BRINEBELL_FIELD.y+55+(Math.cos(phase*1.7+i)*.5+.5)*(BRINEBELL_FIELD.h-110)};
    moveSheep(g,s,s.spawnX!=null?{x:s.spawnX+Math.sin(phase)*16,y:s.spawnY+Math.cos(phase)*16}:target,dt,17);
  }
}
export function tickBrinebell(g,dt){
  if(!g.trainTest?.design.wildLands)return;
  const state=brinebellState(g);
  tickIriDream(g,state);
  // The saved world clock grows fleece even while the party visits another room.
  tickBrinebellBoats(g,dt);
  tickFiddle(g,state);
  if(!active(g))return;
  // Remote boats, tunes and a following sheep can still finish their work.
  // Only the nearby village needs to plan resident and flock movement.
  const nearby=g.players.some(p=>brinebellAt(p.x,p.y,1500));
  if(nearby||g.trainTest.liveBrinebellRoutes)withStructureCollisionQueries(g,()=>tickVillage(g,state,dt,nearby));
  const lost=state.lost;
  if(!state.returned)lost.moving=false;
  if(!state.returned&&lost.following){
    const p=g.players.find(p=>identity(p)===lost.following&&p.hp>0&&!p.disconnected);
    if(!p||g.trainTest.time>=lost.followUntil){delete lost.following;notice(g,'The apple’s spell has worn off. Offer another apple to lead the sheep again.');}
    else{
      if(distance(lost,p)>47&&g.trainTest.time>(lost.eatingUntil||0))moveSheep(g,lost,p,dt,90);
      if(distance(lost,BRINEBELL_GATE)<105){
        state.returned=true;delete lost.following;lost.x=BRINEBELL_GATE.x;lost.y=BRINEBELL_GATE.y-60;state.sheep.push(lost);
        for(const q of g.players)if(records(q).lost==='active')records(q).lost='returned';
        notice(g,'The lost sheep is safely back in Pip’s field. Speak to Pip.');g.persist?.();
      }
    }
  }
}
const onFoot=(g,p)=>active(g)&&p.hp>0&&!p.ui&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&!p.brinebellBoat;
const nearbyNpc=(g,p)=>brinebellActors(g).filter(a=>!(a.id===IRI_PRIMARY&&iriDreamDiscovered(g))&&distance(a,p)<57).sort((a,b)=>distance(a,p)-distance(b,p))[0];
const echoOnFoot=(g,p)=>g.trainTest?.design.wildLands&&g.trainTest.activeTwilightReality&&!g.trainTest.design.activeRoom&&
  p.hp>0&&!p.ui&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.broomMount&&!p.vehicleId&&!p.brinebellBoat&&!p.swimming&&!p.wingHover;
export const brinebellEchoAt=(g,p)=>echoOnFoot(g,p)?nearbyNpc(g,p):null;
const nearbySheep=(g,p)=>brinebellSheep(g).filter(a=>distance(a,p)<48).sort((a,b)=>distance(a,p)-distance(b,p))[0];
export const canShear=p=>[p.equipment?.hand1,p.equipment?.hand2].some(id=>id==='brinebell_shears'||id==='dagger'||ITEMS[id]?.base==='dagger');
function nearBeaconScope(g,p){
  const house=brinebellBuildings(g.trainTest.design).find(h=>h.key==='beacon');
  const f=house?.furniture.find(o=>o.brinebellPart==='starScope'&&!o.destroyed);
  return f&&p.x>house.base.x&&p.x<house.base.x+house.base.w&&p.y>house.base.y&&p.y<house.base.y+house.base.h&&
    Math.hypot(p.x-f.x-f.w/2,p.y-f.y-f.h/2)<56;
}
export function brinebellPrompt(g,p){
  if(g.trainTest?.activeTwilightReality){if(echoOnFoot(g,p)&&canRingBell(g,p))return 'RING THE HARBOR BELL';const npc=brinebellEchoAt(g,p);return npc?'TALK TO '+npc.name.toUpperCase():'';}
  if(p.brinebellBoat)return p.brinebellBoat==='brinebell-ferry'?'ABOARD THE REEDWAKE':'SAILING · move to steer · interact near a pier or sandy island to moor';
  if(!onFoot(g,p))return '';
  if(nearBeaconScope(g,p))return 'USE TELESCOPE';
  if(canRingBell(g,p))return 'RING THE HARBOR BELL';
  const npc=nearbyNpc(g,p);if(npc)return 'TALK TO '+npc.name.toUpperCase();
  const sheep=nearbySheep(g,p);
  if(sheep){
    if(sheep===brinebellState(g).lost&&!brinebellState(g).returned)return records(p).lost==='active'?'OFFER THE SHEEP AN APPLE':'A LOST SHEEP · ASK PIP';
    return sheepWool(g,sheep)>=1&&canShear(p)?'SHEAR SHEEP':'SHEEP · '+Math.round(sheepWool(g,sheep)*100)+'% FLEECE';
  }
  if(distance(p,BRINEBELL_APPLES)<130)return 'PICK AN APPLE';
  return brinebellBoatPrompt(g,p);
}
export function interactBrinebell(g,p){
  if(g.trainTest?.activeTwilightReality){
    if(echoOnFoot(g,p)&&ringBell(g,p))return true;
    const npc=brinebellEchoAt(g,p);if(!npc)return false;
    p.ui={shop:'npc-dialogue',ownerDevice:p.device,twilightMumble:{id:npc.id,name:npc.name,sprite:npc.sprite,appearance:npc.appearance,equipment:npc.equipment,x:npc.x,y:npc.y},index:0};
    Object.assign(p,{consumeInput:true,interactUsed:true,charge:0,moving:false,menuRepeat:0});g.onSound?.('ui',p);return true;
  }
  if(p.brinebellBoat)return interactBrinebellBoat(g,p);
  if(!onFoot(g,p))return false;
  if(nearBeaconScope(g,p))return openObservatory(g,p);
  if(ringBell(g,p))return true;
  const npc=nearbyNpc(g,p);
  if(npc){
    const q=records(p),key=npc.brinebellSpec.key;if(!q.met.includes(key))q.met.push(key);
    p.ui={shop:'npc-dialogue',brinebell:npc.id,npcId:npc.id,ownerDevice:p.device,index:0};p.consumeInput=true;p.moving=false;g.persist?.();return true;
  }
  const sheep=nearbySheep(g,p);
  if(sheep){
    const state=brinebellState(g);
    if(sheep===state.lost&&!state.returned){
      if(records(p).lost!=='active')notice(g,'Pip at the sheep field is looking for this lamb.');
      else if(sheep.following&&sheep.following!==identity(p))notice(g,'The sheep is following another explorer.');
      else if(!take(p.inventory,'apple',1))notice(g,'You need an apple. Ask Fenna or pick one at the orchard.');
      else{sheep.following=identity(p);sheep.followUntil=g.trainTest.time+BRINEBELL_SETTINGS.followSeconds;sheep.eatingUntil=g.trainTest.time+2;notice(g,'The sheep eats the apple and will follow for three minutes. Lead it to Pip’s field.');g.persist?.();}
      return true;
    }
    if(!canShear(p))notice(g,'Hold a dagger or Pip’s shears to shear a fully grown fleece.');
    else if(sheepWool(g,sheep)<1)notice(g,'This fleece needs more time. Wool regrows over three in-game days.');
    else if(!give(p.inventory,sheep.blackWool?'brinebell_black_wool':'brinebell_wool',1))notice(g,'Make room in your backpack for the fleece.');
    else{sheep.shornAt=g.sky?.elapsed||0;sheep.woolGrowth=0;notice(g,'A clean trim. The sheep’s fleece will grow back over three days.');g.persist?.();}
    return true;
  }
  if(distance(p,BRINEBELL_APPLES)<130){
    const state=brinebellState(g),id=identity(p),day=Math.floor((g.sky?.elapsed||0)/DAY_LENGTH);
    const harvest=state.harvest[id];
    if(harvest?.day===day&&harvest.count>=6)notice(g,'Leave the remaining apples to ripen. Come back tomorrow or ask Fenna.');
    else if(give(p.inventory,'apple',1)){state.harvest[id]={day,count:(harvest?.day===day?harvest.count:0)+1};notice(g,'Picked a fresh apple.');g.persist?.();}
    else notice(g,'Make room for an apple.');return true;
  }
  return interactBrinebellBoat(g,p);
}
const repairSteps=[
  {label:'Sister the broken keel',item:'brinebell_timber',hint:'Dessa can season timber for the split keel.'},
  {label:'Fasten the new hull planks',item:'brinebell_fittings',hint:'Ask Bram to forge the hull fittings.'},
  {label:'Step the foremast and mainmast',hint:'Help Ada lift the two spars into their sockets.'},
  {label:'Bend on the triangular sails',item:'brinebell_canvas',hint:'Nella can weave sailcloth from three white fleeces.'},
  {label:'Launch the schooner and sign the deed',hint:'Make a space in your pack for the deed.'},
];
const goodbye={label:'See you around Brinebell.',action:'close'};
function reward(g,p,item,qty,cost){
  if(item==='gold'){if(cost&&!take(p.inventory,cost.item,cost.qty))return false;p.gold=(p.gold||0)+qty;return true;}
  const draft=structuredClone(p.inventory);
  if(cost&&!take(draft,cost.item,cost.qty))return false;
  if(!give(draft,item,qty)){notice(g,'Make room in your backpack, then speak to me again.');return false;}
  p.inventory=draft;return true;
}
export function validBrinebellDialogue(g,p){return !!(p.ui?.brinebell&&!(p.ui.brinebell===IRI_PRIMARY&&iriDreamDiscovered(g))&&active(g)&&brinebellActors(g).some(a=>a.id===p.ui.brinebell&&distance(a,p)<=95));}
export function brinebellDialogue(g,p){
  const npc=brinebellActors(g).find(a=>a.id===p.ui?.brinebell),q=records(p);
  if(!npc||!validBrinebellDialogue(g,p))return {npc:npc||{name:'Brinebell resident',title:'Brinebell'},text:'The conversation has ended.',choices:[goodbye]};
  const key=npc.brinebellSpec.key,choices=[],errand=BRINEBELL_ERRANDS[key];
  let text={
    rowan_native:'I mark the deep water in blue. Those little crosses are rocks I found the hard way. Ask the boatwright how much a new keel costs.',
    rowan:'See the little hook of sand by the beacon? It was on the other side of the channel last spring. I’ve worn a hole in my chart rubbing it out.',
    fenna:'The apples are sweetest after a sea breeze. Pip always forgets his lunch when he’s counting sheep… If you see him, would you take him one? Don’t tell him I asked.',
    pip:q.lost==='done'?'You brought our wanderer home! Fenna sent an apple too? I ought to thank her at the market.':
      'One of my sheep slipped out northwest, near the woodland. Ask Fenna for an apple, offer it to the lost sheep, and lead it back within three minutes. My flock is ready for a trim.',
    iri:'I tie three knots in each lavender bundle. One for sleep, one for a steady crossing, and one to lead a lost traveller home. My hearth is on the Floo network.',
    ada:q.ship==='owned'?'Your schooner is seaworthy. Board at the pier where you last tied up. Steer with movement, then interact alongside a pier or near the four sandy islands to moor.':
      'See those ribs on the slips? She lost her planks in a squall. Help me repair her from the keel up, and I’ll sign her over to you.',
    tam:'Three landings today. Westhaven is on the other continent, Islebell is on the middle island, and Southbank is on the southern shore. I’ll sail you there and wait at the dock for your return.',
  }[key]||errand?.text||'Welcome to Brinebell.';
  if(key==='nella'){
    choices.push({label:'Ask about Vixen’s Cowl',action:'fox-cowl-info'});
    if(count(p,'vixen_hide')>=1)choices.push({label:'Craft Vixen’s Cowl · 1 Vixen Hide',action:'fox-cowl-craft'});
  }
  if(key==='bram')choices.push({label:'Ask about lost regional relics',action:'regional-relic-clues'});
  if(key==='bram')for(const r of FORGE_RECIPES)if(count(p,r.material)>=1)choices.push({label:r.label,action:r.action});
  if(key==='fenna')choices.push({label:'May I have an apple?',action:'apple'},{label:'Take an apple to Pip',action:'crush'});
  if(key==='pip'){
    if(!q.lost&&!brinebellState(g).returned)choices.push({label:'I’ll recover your lost sheep',action:'lost'});
    if(q.lost==='returned'||!q.lost&&brinebellState(g).returned)choices.push({label:'The sheep is safely home',action:'lost-reward'});
    if(!q.shears)choices.push({label:'May I borrow your shears?',action:'shears'});
    if(q.crush==='carrying')choices.push({label:'Fenna sent you an apple',action:'deliver-apple'});
  }
  if(key==='ada'){
    if(!q.ship)choices.push({label:'Help rebuild the wreck on the slip',action:'ship-start'});
    else if(q.ship==='repair'){
      const stage=q.repairStage||0,step=repairSteps[stage];
      choices.push({label:(stage+1)+'/5 · '+step.label,action:'ship-repair-'+stage});text=step.hint;
    }else if(q.ship==='owned'&&!count(p,'brinebell_deed'))choices.push({label:'May I have a copy of my deed?',action:'ship-deed'});

  }
  if(key==='iri')choices.push({label:'How do I use your hearth?',action:'witch-hearth'});
  if(key==='jory'&&!fiddlePlaying(g,brinebellState(g)))choices.push({label:'Would you play us a fiddle tune?',action:'fiddle'});
  if(key==='tam')choices.push(...brinebellBoatChoices(g,p));
  if(errand){
    const status=q.errands[key];
    if(!status)choices.push({label:errand.name,action:'errand-start'});
    if(status==='active'){
      const ready=errand.item?count(p,errand.item)>=errand.qty:(errand.visits||[errand.visit]).every(id=>q.met.includes(id));
      choices.push({label:ready?'Complete '+errand.name:'Remind me about '+errand.name,action:ready?'errand-finish':'errand-remind'});
    }
    if(status==='done')text='Thank you for helping. '+({nella:'The sails are holding well.',bram:'Your fittings will stand a proper sea.',dessa:'Ada has good timber to work with.'}[key]||'It’s good to see a familiar face.');
  }
  if(npc.activity==='sleeping')text={
    rowan_native:'The ink’s still wet. Give me till first light and I’ll have the new soundings for you.',
    rowan:'Mind the ink. I left the chart out to dry. If you need a bearing, find me east of the bell in the morning.',
    fenna:'Mind the loose board. I left the biggest apple on the sill for Pip.',
    pell:'The starter will rise without my watching it. Come back when you smell the first batch.',
    iri:'The lavender over the lintel is for sleep. Take a sprig if the sea keeps you awake.',
    orra:'A petition after dark? Slip it under the blue ledger. I read them with my breakfast.',
    jory:'That last tune woke the cook. Shall we try a softer one?',
    dessa:'Hear that ticking? New staves settling into their hoops.',
    nella:'By lamplight I can hardly tell one family’s red twine from another. Daylight will do.',
    bram:'The coals are banked till morning. The hammer can have a quiet night too.',
    ada:'Leave wet planks on the rack. I’ll sight along the keel when the light comes up.',
    veska:'First catch is hours away. The salt has the night shift.',
    tavin:'If there is a sailor on your mind, there is room for one more candle.',
    ena:'I trimmed the wick before bed. Call me if you see the light falter.',
    tam:'Listen to that tide against the piles. It’ll be turning by breakfast.',
    pip:'Nine in the croft and two at Fenna’s. I count them again when I can’t sleep.',
    siv:'Boots on the step, please. I’ve had enough marsh in this hut for one day.',
  }[key];
  if(householdStory(key,q))choices.push({label:'Tell me about your home',action:'household-story'});
  if(npc.brinebellSpec.greeting)text=npc.brinebellSpec.greeting;
  if(p.ui.notice)text=p.ui.notice;
  return {npc,text,choices:[...choices,goodbye]};
}
export function brinebellDialogueAction(g,p,action){
  const ui=p.ui,{npc,choices}=brinebellDialogue(g,p);
  if(action==='use')action=choices[ui.index]?.action;
  if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
  if(!npc||!validBrinebellDialogue(g,p)||ui.ownerDevice!==p.device||action==='close'){p.ui=null;p.consumeInput=true;return true;}
  if(['next','down','prev','up'].includes(action)){ui.index=(ui.index+(['next','down'].includes(action)?1:-1)+choices.length)%choices.length;return true;}
  // Only actions offered by this dialogue can change inventory or progression.
  if(!choices.some(c=>c.action===action))return true;
  const q=records(p),errand=BRINEBELL_ERRANDS[npc.brinebellSpec.key];
  delete ui.notice;
  if(action==='fox-cowl-info')ui.notice='Vixen Queen prowls the woods southwest of Castle Greyhaven. Bring me one Vixen Hide and I’ll sew a fox-head hood with a short cape: +20% running speed and twice-as-fast dash recharge.';
  if(action==='fox-cowl-craft'&&reward(g,p,'vixen_cowl',1,{item:'vixen_hide',qty:1})){
    q.foxCowlCrafted=true;ui.notice='Vixen’s Cowl is ready. Equip it in the head slot for Master Movement: +20% running speed and twice-as-fast dash recharge.';
    g.onSound?.('loot',p);
  }
  if(action==='regional-relic-clues'&&npc.brinebellSpec.key==='bram')ui.notice=REGIONAL_CLUE;
  const forge=npc.brinebellSpec.key==='bram'&&FORGE_RECIPES.find(r=>r.action===action);
  if(forge&&reward(g,p,forge.item,1,{item:forge.material,qty:1})){ui.notice=forge.notice;g.onSound?.('loot',p);}
  if(action==='household-story')ui.notice=householdStory(npc.brinebellSpec.key,q);
  if(action==='fiddle'){startFiddle(g,npc,brinebellState(g));p.ui=null;}
  if(action==='apple'&&reward(g,p,'apple',1))ui.notice='A fresh apple. Pip’s sheep love them.';
  if(action==='crush'){
    if(q.crush==='done')ui.notice='He liked it? Oh. That’s… good. Tell him there are more here.';
    else if(!q.crush&&reward(g,p,'apple',1)){q.crush='carrying';ui.notice='For Pip. I saved him the reddest one.';}
  }
  if(action==='deliver-apple'&&take(p.inventory,'apple',1)){q.crush='done';ui.notice='She picked this for me? I’ll bring her the first lamb’s wool scarf when the nights turn cold.';}
  if(action==='lost'){q.lost='active';ui.notice='Look northwest of the croft. An apple will persuade the sheep to follow for three minutes. You can offer another if it stops.';}
  if(action==='lost-reward'&&reward(g,p,'brinebell_wool',2)){q.lost='done';ui.notice='Safe at last. Take these fleeces as thanks!';}
  if(action==='shears'&&reward(g,p,'brinebell_shears',1)){q.shears=true;ui.notice='Hold these in either hand. Interact with a fully fluffy sheep to shear it. White and black fleeces grow back over three days.';}
  if(action==='witch-hearth')ui.notice='Step onto the hearthstone under my lavender bundles with a pinch of Floo Powder. On the way back, choose Brinebell · Sedge & Salve.';
  if(action==='ship-start'){q.ship='repair';q.repairStage=0;ui.notice=repairSteps[0].hint;}
  if(action==='ship-deed'&&reward(g,p,'brinebell_deed',1))ui.notice='Here is a certified copy. Your boat is still at her last berth.';
  if(action.startsWith('ship-repair-')){
    const stage=q.repairStage||0,step=repairSteps[stage];
    if(step.item&&!take(p.inventory,step.item,1))ui.notice=step.hint;
    else if(stage===4){
      if(reward(g,p,'brinebell_deed',1)){q.repairStage=5;q.ship='owned';ui.notice='Signed and sealed. Your schooner is alongside the western pier.';}
    }else{q.repairStage=stage+1;ui.notice=['The keel is straight and the replacement ribs are bolted in.','She has a sound hull and a dry deck.','Both masts are stepped. Time for canvas.','She’s afloat for fitting out. One last inspection before she sails.'][stage];}
  }
  if(action==='errand-start'){q.errands[npc.brinebellSpec.key]='active';ui.notice=errand.text;}
  if(action==='errand-remind')ui.notice=errand.text;
  if(action==='errand-finish'&&reward(g,p,errand.reward,errand.amount,errand.item?{item:errand.item,qty:errand.qty}:null)){
    q.errands[npc.brinebellSpec.key]='done';ui.notice='Thank you. '+errand.name+' is complete.';
  }
  if(action.startsWith('ferry:')){p.ui=null;startBrinebellVoyage(g,p,action.slice(6));}
  if(p.ui)p.ui.index=0;
  g.persist?.();return true;
}
