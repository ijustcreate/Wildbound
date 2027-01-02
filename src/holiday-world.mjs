import {rejectGiantEntry} from './strange-mushroom.mjs';
import {holidayConfidence} from './holiday-confidences.mjs';
import {SANTA_APPEARANCE} from './christmas.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {SANTA_EQUIPMENT} from './christmas-items.mjs';
import {creatures} from './definitions.mjs';
import {count,give,take} from './items.mjs';
import {protectedItem} from './field-systems.mjs';
import {enableExpeditionLayers,withExpeditionLayer} from './expedition-player-layers.mjs';
import {spellTransition} from './portal-transition.mjs';
import {interactChicken,tickChickenCarry} from './chicken-carry.mjs';
import {EASTER_EGGS,HOLIDAY_ARRIVAL,HOLIDAY_DOORS,HOLIDAY_EXIT,holidayDoorArrival,holidayRoom,holidayWorldBlocked} from './holiday-layout.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {CHESS_SET,HOLIDAY_ITEMS,HOLIDAY_ITEM_USE,POCKET_CONSOLE} from './holiday-items.mjs';
import {openWildboundChess} from './wildbound-chess-ui.mjs';
import {EASTER_INTERACTIVE_PROPS,EASTER_NPC_ANCHORS} from './easter-wilds-layout.mjs';
import {EASTER_ORCHARD_BASKET,EASTER_RESIDENTS,interactEasterProp,nearbyEasterProp} from './easter-wilds-interactions.mjs';
import {holidayLayoutPoint,holidaySceneScale,holidayWorldPoint} from './holiday-size.mjs';
import {tickHolidayVisitors,holidayVisitorPose} from './holiday-routines.mjs';
import {CHRISTMAS_VISITORS,HALLOWEEN_VISITORS} from './holiday-visitors.mjs';
import {holidayStoryView,holidayStoryAction,nearbyStoryClue,discoverHolidayClue} from './holiday-stories.mjs';

const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const nearby = (items,p,radius) => items.map(item=>({item,range:distance(item,p)})).filter(entry=>entry.range<radius).sort((a,b)=>a.range-b.range)[0]?.item;
const NPCS = Object.freeze({
  'holiday-halloween': [
    {id:'ember-keeper',name:'Cinder',title:'Lantern keeper',x:7743,y:5071,skin:'#d39768',hairColor:'#5c394c',shirt:'#9e694f',line:'The lanterns light the way home. Friendly faces here, but mind the bats in the northern wood.'},
    {id:'cobweb-baker',name:'Nettle',title:'Mooncake baker',x:8084,y:5081,skin:'#a97968',hairColor:'#51415f',shirt:'#82618a',line:'The bats like the quiet after dark. I like the part before, when the ovens are warm.'},
    ...HALLOWEEN_VISITORS,
  ],
  'holiday-christmas': [
    {id:'holiday-santa',name:'Santa',title:'Christmas spirit',x:7900,y:5028,appearance:SANTA_APPEARANCE,equipment:SANTA_EQUIPMENT,line:'Ho, ho, ho! Come in from the snow. The elves are making gifts, and our friend Snowcap is keeping watch.'},
    {id:'ribbon-elf',name:'Ribbon',title:'Woodshop elf',x:7732,y:5095,skin:'#d09070',hairColor:'#b76754',shirt:'#5f9971',line:'I made a wooden train toy today. If its little whistle sounds uneven, that’s because it’s learning.'},
    {id:'fir-elf',name:'Fir',title:'Tree decorator',x:8033,y:5095,skin:'#97684e',hairColor:'#533b2a',shirt:'#58836e',line:'A little red ribbon makes the evergreen feel like home.'},
    {id:'snowcap',name:'Snowcap',title:'Friendly polar bear',x:8004,y:4920,figure:'polar',line:'Slow steps on the ice. The pond and I both prefer quiet mornings.'},
    ...CHRISTMAS_VISITORS,
  ],
  'holiday-thanksgiving': [
    {id:'rosemary',name:'Rosemary',title:'Vegetarian cook',x:7846,y:5075,figure:'turkey',line:'Please eat! We made tofurkey, herb stuffing and mushroom gravy. Nobody gets roasted in this village.'},
    {id:'tailor',name:'Bramble',title:'Rugmaker',x:8078,y:5100,figure:'turkey',line:'I buy wolf pelts for my floor. Look how nicely they go with the curtains. It’s a shame the wolves keep troubling our flock.'},
    {id:'scout',name:'Chestnut',title:'Trail watch',x:7792,y:4986,figure:'turkey',line:'Wolves are prowling beyond the cottages. Bring their pelts to Bramble and we can set dinner out on time.'},
  ],
  'holiday-easter': [
    {id:'easter-bunny',name:'The Easter Bunny',title:'Egg hunt host',x:7900,y:5016,skin:'#c18b7a',hairColor:'#9a6956',shirt:'#df9ab3',equipment:{head:'bunny_costume'},line:'I hid painted eggs in the pastel woods. Trade one for a chocolate I personally quality-tested. Bring more for a game or a bunny costume.'},
    ...EASTER_RESIDENTS.map(npc=>({...npc,...EASTER_NPC_ANCHORS[npc.id]})),
  ],
});
const spawnLayouts={
 'holiday-halloween': [['bat',7684,4790],['bat',7782,4801],['bat',8039,4779],['bat',8153,4820]],
 'holiday-thanksgiving': [['wolf',7658,4828],['wolf',7755,4804],['wolf',8038,4811],['wolf',8149,4883],['chicken',7765,5125],['chicken',7965,5132],['chicken',8060,5143],['chicken',8046,5198],['chicken',7834,5150]],
};

function field(p) { p.field??={};return p.field.holidayProgress??={eggs:[],rewards:[],wolfHelp:false}; }
const roomFor = g => holidayRoom(g.trainTest?.design.activeRoom);
const nextId = g => g.nextId++;

export function holidayResidents(g){
 const room=roomFor(g);
 return (NPCS[room?.id]||[]).flatMap(npc=>{
  const turkey=npc.figure==='turkey'&&(g.enemies||[]).find(actor=>actor.holidayTurkeyResident===npc.id);
  if(turkey?.carriedBy)return [];
  const pose=holidayVisitorPose(g,room.id,npc)??turkey;
  return [{...holidayWorldPoint(room.id,npc),...(pose?{x:pose.x,y:pose.y,
    step:pose.step,moving:pose.moving,holidayActivity:pose.holidayActivity,caroling:pose.caroling,say:pose.say,reactionAge:pose.reactionAge,holidayBusy:pose.busy}:{}),id:npc.id,npcId:npc.id,holidayCast:true,faction:'ally',hp:1,maxHp:1,
   invincible:true,unattackable:true,kind:'player',sprite:'player',faceX:pose?.faceX??0,faceY:pose?.faceY??1,
   animationAction:pose?.moving?null:'idle',appearance:npc.appearance||{skin:npc.skin||DEFAULT_APPEARANCE.skin,shirt:npc.shirt||DEFAULT_APPEARANCE.shirt,
    pants:'#53526b',shoes:'#514559',hair:'crop',hairColor:npc.hairColor||DEFAULT_APPEARANCE.hairColor,face:'classic'},
  }];
 });
}

export function visibleHuntEggs(p){
 const found=new Set(p?.field?.holidayProgress?.eggs||[]);
 return EASTER_EGGS.map(egg=>holidayWorldPoint('holiday-easter',egg))
  .filter(egg=>!found.has(egg.id)&&!holidayWorldBlocked('holiday-easter',egg.x,egg.y,5));
}

export function tickHolidayRoom(g,dt){
 const room=roomFor(g);
 if(!room)return false;
 const scale=holidaySceneScale(room.id);
 for(const p of g.players){
  if(p.wildLandsRoom!==room.id||p.holidaySceneScale===scale)continue;
  Object.assign(p,holidayWorldPoint(room.id,{x:p.x,y:p.y},p.holidaySceneScale));
  p.holidaySceneScale=scale;
 }
 for(const actor of g.enemies){
  if(actor.holidayTown!==room.id||actor.holidaySceneScale===scale)continue;
  {
   const home=holidayWorldPoint(room.id,{x:actor.homeX??actor.x,y:actor.homeY??actor.y},actor.holidaySceneScale);
   Object.assign(actor,holidayWorldPoint(room.id,{x:actor.x,y:actor.y},actor.holidaySceneScale),{homeX:home.x,homeY:home.y});
  }
  actor.holidaySceneScale=scale;
 }
 const seeded=g.trainTest.holidaySeeded??={};
 if(!seeded[room.id]){
  seeded[room.id]=true;
  for(const [kind,anchorX,anchorY] of spawnLayouts[room.id]||[]){
   const {x,y}=holidayWorldPoint(room.id,{x:anchorX,y:anchorY});
   const {hp,speed,damage}=creatures[kind].stats;
   g.enemies.push({id:nextId(g),kind,x,y,homeX:x,homeY:y,hp,maxHp:hp,speed,damage,
    state:kind==='chicken'?'graze':'hunt',faceX:0,faceY:1,cooldown:1,step:0,flash:0,attack:0,
    ...(kind==='chicken'?{name:'Turkey',holidayTurkey:true,wildlife:true,unattackable:true,faction:'neutral',wildLastHp:hp,wanderIn:1}:{}),
    holidayWolf:kind==='wolf',holidayTown:room.id,holidaySceneScale:scale});
  }
 }
 if(room.theme==='thanksgiving')for(const npc of NPCS[room.id]){
  if(g.enemies.some(actor=>actor.holidayTurkeyResident===npc.id))continue;
  const {x,y}=holidayWorldPoint(room.id,npc);
  g.enemies.push({id:nextId(g),kind:'chicken',name:npc.name,x,y,homeX:x,homeY:y,faceX:0,faceY:1,
   hp:35,maxHp:35,speed:30,step:0,state:'graze',holidayTurkey:true,holidayTurkeyResident:npc.id,
   holidayTown:room.id,holidaySceneScale:scale,unattackable:true,invincible:true,faction:'neutral',wildLastHp:35,wanderIn:2});
 }
 tickHolidayVisitors(g,room.id,NPCS[room.id],dt);
 for(const p of g.players)tickChickenCarry(g,p,dt);
 return true;
}

function nearDoor(g,p){
 if(!g.trainTest?.design.wildLands||inTwilightReality(g,p)||g.trainTest.wildLandsOverview||g.trainTest.design.activeRoom||p.trainRide||p.pirateRide||p.swimming||
  p.broomMount||p.wingHover||p.vehicleId||p.redwoodTier>0||p.jumpHeight>7)return null;
 let closest=null,reach=27;
 for(const door of HOLIDAY_DOORS){
  const gap=distance(door.threshold,p);
  if(gap<reach){closest=door;reach=gap;}
 }
 return closest;
}

function nearRoomObject(g,p){
 const room=roomFor(g);
 if(!room)return null;
 if(distance(HOLIDAY_EXIT,p)<34*Math.sqrt(holidaySceneScale(room.id)))return {return:true};
 if(room.theme==='thanksgiving'&&p.heldChickenId)return {turkey:true};
 const npc=nearby(holidayResidents(g),p,52);
 if(room.theme==='easter'){
  const eggs=visibleHuntEggs(p);
  const egg=nearby(eggs,p,26);
  const found=!p.broomMount&&!p.wingHover&&!p.swimming&&!p.vehicleId?nearbyEasterProp(holidayLayoutPoint(room.id,p),EASTER_INTERACTIVE_PROPS):null;
  if(found?.id===EASTER_ORCHARD_BASKET){
   found.prizeEggs=easterPrizeShortfall(p,eggs.length);
   if(found.prizeEggs)found.prompt='Sort the orchard basket for spare prize eggs';
  }
  const prop=found&&holidayWorldPoint(room.id,found);
  const easter=nearby([npc,egg,prop].filter(Boolean),p,52);
  if(!easter)return null;
  return easter===npc?{npc}:easter===egg?{egg}:{prop};
 }
 const clue=nearbyStoryClue(room,p);
 if(clue&&(!npc||distance(npc,p)>25))return {clue};
 const turkey=room.theme==='thanksgiving'?nearby(g.enemies.filter(e=>e.holidayTurkey&&!e.holidayTurkeyResident&&e.hp>0&&!e.carriedBy),p,32):null;
 if(turkey&&(!npc||distance(turkey,p)<distance(npc,p)))return {turkey:true};
 return npc?{npc}:null;
}

export function holidayPrompt(g,p){
 const door=nearDoor(g,p);
 if(door)return door.room?`Open door · ${holidayRoom(door.room).name}`:'Look at sealed hollow';
 const object=nearRoomObject(g,p);
 if(object?.clue)return object.clue.prompt;
 return object?.return?'Return to Redwood Forest':object?.egg?'Pick up painted egg':object?.npc?`Talk to ${object.npc.name}`:
  object?.turkey?p.heldChickenId?'Put down turkey':'Pick up turkey':object?.prop?.prompt||'';
}

function relocate(g,p,room,location){
 enableExpeditionLayers(g);
 p.wildLandsRoom=room;
 p.holidaySceneScale=holidaySceneScale(room);
 Object.assign(p,{x:location.x,y:location.y,ui:null,consumeInput:true,swimming:false,underBridge:false,trainDeck:false,trainGround:0,
  groundHeight:0,jumpHeight:0,jumpVelocity:0,wingHover:false,charge:0,attack:0});
 g.trainTest.wildLandsOverview=false;
 spellTransition(g,p);
 g.onSound?.('door',p);
 g.persist?.();
}

import {requestPartyTravel} from './party-travel.mjs';
export function interactHoliday(g,p,agreed=false){
 if(p.hp<=0||p.ui||p.room||p.consumeInput)return false;
 const door=nearDoor(g,p);
 if(door){
  if(door.room){
   if(rejectGiantEntry(g,p))return true;
   if(!agreed&&requestPartyTravel(g,p,'holiday:'+door.id,'enter the seasonal world',()=>interactHoliday(g,p,true)))return true;
   g.trainTest.holidayDoorMotion={id:door.id,until:g.trainTest.time+.85};
   for(const [i,q] of (agreed?g.players:[p]).entries()){q.holidayDoor=door.id;const point=holidayWorldPoint(door.room,HOLIDAY_ARRIVAL);relocate(g,q,door.room,{...point,x:point.x+i*16});}
   withExpeditionLayer(g,door.room,()=>tickHolidayRoom(g,0));
  }else g.message?.('This old hollow is sealed.');
  return true;
 }
 const object=nearRoomObject(g,p);
 if(object?.return){
  const returnDoor=HOLIDAY_DOORS.find(entry=>entry.id===p.holidayDoor)||HOLIDAY_DOORS.find(entry=>entry.room===roomFor(g)?.id);
  if(!returnDoor)return false;
  if(!agreed&&requestPartyTravel(g,p,'return-holiday:'+returnDoor.id,'return from the seasonal world',()=>interactHoliday(g,p,true)))return true;
  for(const [i,q] of (agreed?g.players:[p]).entries()){if(q.heldChickenId)interactChicken(g,q);delete q.holidayDoor;const point=holidayDoorArrival(returnDoor);relocate(g,q,null,{...point,x:point.x+i*16});}
  return true;
 }
 if(object?.turkey){
  const holding=p.heldChickenId;
  if(interactChicken(g,p)&&!holding){
   const turkey=g.enemies.find(e=>e.id===p.heldChickenId);
   if(turkey?.holidayTurkey){turkey.holidayProtestUntil=g.time+2.2;g.message?.('Put me down, put me down!');}
  }
  return true;
 }
 if(object?.egg){
  if(!give(p.inventory,'easter_egg',1)){
   g.message?.('Make space in your backpack to pick up the egg.');return true;
  }
  field(p).eggs.push(object.egg.id);
  g.onSound?.('loot',p);g.message?.(`Painted Easter egg · ${count(p,'easter_egg')} in your backpack.`);g.persist?.();
  return true;
 }
 if(object?.clue){
  discoverHolidayClue(g,roomFor(g),p);
  return true;
 }
 if(object?.prop){
  const used=interactEasterProp(g,p,object.prop);
  if(used)discoverHolidayClue(g,roomFor(g),p,object.prop.id);
  return used;
 }
 if(object?.npc){
  p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:object.npc.id,holidayNpc:object.npc.id,index:0};
  p.consumeInput=true;p.interactUsed=true;p.charge=0;g.onSound?.('ui',p);
  return true;
 }
 return false;
}

const rewardOptions={
 chocolate:{id:'easter_chocolate',price:1,repeat:true,caption:'Trade 1 egg for Easter chocolate'},
 chess:{id:CHESS_SET,price:10,caption:'Trade 10 eggs for a chess set'},
 console:{id:POCKET_CONSOLE,price:20,caption:'Trade 20 eggs for a pocket game console'},
 bunny:{id:'bunny_costume',price:5,caption:'Trade 5 eggs for a pink bunny costume'},
 feast:{choices:['tofurkey','herb_stuffing','mushroom_gravy'],caption:'Take a vegetarian dinner plate'},
};
const easterPrizeKeys=['chess','console','bunny'];
const easterPrizeEggs=p=>p.field?.easterPrizeEggs||0;
const easterPrizeClue='Ask Ada at the orchard basket for spare prize eggs.';
function easterPrizeShortfall(p,remainingHuntEggs){
 const claimed=p.field?.holidayProgress?.rewards||[];
 const price=easterPrizeKeys.reduce((sum,key)=>sum+(claimed.includes(key)?0:rewardOptions[key].price),0);
 const basketEgg=p.field?.easterPropGifts?.[EASTER_ORCHARD_BASKET]?0:1;
 const available=count(p,'easter_egg')+easterPrizeEggs(p)+remainingHuntEggs+basketEgg;
 return Math.max(0,price-available);
}
const action=(label,key)=>({label,action:key});

function thanksgivingWoodsClear(g){
 return !!g.trainTest?.holidaySeeded?.['holiday-thanksgiving']&&!g.enemies.some(actor=>actor.holidayWolf&&actor.hp>0);
}

function grantTurkeyCostume(p,progress){
 if(progress.rewards.includes('tailor'))return 'You already received your Turkey Costume.';
 if(!give(p.inventory,'turkey_costume',1))return 'Your Turkey Costume is waiting here. Make room in your backpack and come back.';
 progress.rewards.push('tailor');
 return 'Turkey Costume added to your backpack.';
}

export function holidayDialogueView(g,p){
 const npc=holidayResidents(g).find(resident=>resident.id===p.ui?.holidayNpc);
 if(!npc)return {npc:null,choices:[],text:'',title:''};
 const progress=field(p),claimed=key=>progress.rewards.includes(key),choices=[];
 let quest=null;
 if(npc.id==='easter-bunny'){
  for(const key of ['chocolate',...easterPrizeKeys])if(!claimed(key))choices.push(action(rewardOptions[key].caption,key));
  const reserved=easterPrizeEggs(p),remainingHuntEggs=visibleHuntEggs(p).length;
  const clue=easterPrizeShortfall(p,remainingHuntEggs)?` ${easterPrizeClue}`:'';
  const reserve=reserved?` Ada has set aside ${reserved} for prizes.`:'';
  quest={title:'The pastel egg hunt',description:`${count(p,'easter_egg')} painted eggs and ${count(p,'easter_chocolate')} chocolates in your backpack.${reserve}${clue}`,
   progress:progress.eggs.length,target:visibleHuntEggs().length,reward:CHESS_SET};
 }
 if(npc.id==='rosemary'&&!claimed('feast'))choices.push(action(rewardOptions.feast.caption,'feast'));
 if(['tailor','scout'].includes(npc.id)&&!claimed('flock')){
  const pelts=count(p,'thanksgiving_wolf_pelt');
  const woodsClear=thanksgivingWoodsClear(g);
  const ready=woodsClear||pelts>=2;
  const description=woodsClear&&pelts<2?'The northern woods are clear. Let Bramble know the flock is safe.':
   'Find the hostile wolves in the northern forest, then bring two pelts to Bramble.';
  quest={title:'Keep the flock safe',description,progress:ready?2:pelts,target:2,reward:'turkey_costume',ready};
  if(!progress.wolfHelp)choices.push(action(woodsClear?'I’ll let the flock know.':'I’ll check the woods.','help'));
  if(npc.id==='tailor'&&progress.wolfHelp&&ready)choices.push(action(pelts>=2?'Turn in 2 pelts · Help the flock':'Report that the woods are clear','flock'));
 }
 if(npc.id==='tailor'){
  if(claimed('flock')&&!claimed('tailor'))choices.push(action('Collect your Turkey Costume','tailor'));
  choices.push(action('Sell a Thanksgiving wolf pelt · 12 gold','sell'));
 }
 if(npc.figure==='turkey'&&distance(npc,p)<42)choices.push(action('Pick up '+npc.name,'pick-turkey'));
 for(const topic of npc.topics||[])choices.push(action(topic.label,topic.action));
 const story=holidayStoryView(roomFor(g),p,npc);
 if(story.decision)choices.unshift(...story.choices);
 else choices.push(...story.choices);
 const confidence=holidayConfidence(npc.id);
 if(confidence)choices.push(action(confidence.label,confidence.action));
 choices.push(action('Goodbye.','close'));
 return {npc,title:`${npc.name} · ${npc.title}`,text:story.text,choices,quest,notice:p.ui?.notice||''};
}

function tradeHoliday(g,p,key){
 const reward=rewardOptions[key],progress=field(p),inPack=p.inventory;
 const copy=structuredClone(inPack);
 const usesPrizeEggs=easterPrizeKeys.includes(key);
 const reserved=usesPrizeEggs?Math.min(reward.price,easterPrizeEggs(p)):0;
 const painted=(reward.price||0)-reserved;
 if(painted&&!take(copy,'easter_egg',painted)){
  const clue=usesPrizeEggs&&easterPrizeShortfall(p,visibleHuntEggs(p).length)?` ${easterPrizeClue}`:'';
  return `Bring ${painted} painted ${painted===1?'egg':'eggs'}.${clue}`;
 }
 const types=reward.choices||[reward.id];
 if(!types.every(item=>give(copy,item,1)))return 'Make a little space in your backpack first.';
 inPack.splice(0,inPack.length,...copy);
 if(reserved)p.field.easterPrizeEggs-=reserved;
 if(!reward.repeat)progress.rewards.push(key);
 g.persist?.();g.onSound?.('loot',p);
 return types.length===1?`${HOLIDAY_ITEMS[types[0]].name} added to your backpack.`:'A vegetarian plate is packed for the road.';
}

export function holidayDialogueAction(g,p,key){
 const u=p.ui,view=holidayDialogueView(g,p);
 if(!view.npc||distance(view.npc,p)>96||p.hp<=0){p.ui=null;return true;}
 if(['next','prev','up','down'].includes(key)){
  u.index=(u.index+(['next','down'].includes(key)?1:-1)+view.choices.length)%view.choices.length;return true;
 }
 if(key==='use')key=view.choices[u.index]?.action;
 if(key?.startsWith('choice:'))key=view.choices[Number(key.slice(7))]?.action;
 if(!view.choices.some(choice=>choice.action===key))return true;
 const progress=field(p);
 if(key==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(key.startsWith('story-')){
  holidayStoryAction(g,roomFor(g),p,key);
  return true;
 }
 if(key==='pick-turkey'){
  const turkey=g.enemies.find(actor=>actor.holidayTurkeyResident===view.npc.id&&!actor.carriedBy);
  if(!turkey)return true;
  p.ui=null;
  if(interactChicken(g,p,turkey)){
   turkey.holidayProtestUntil=g.time+2.2;
   g.persist?.();
  }
  p.consumeInput=true;
  return true;
 }
 if(key==='help'){
  progress.wolfHelp=true;
  u.notice=thanksgivingWoodsClear(g)?'The woods are clear. Let Bramble know it’s safe to set the table.':'The tracks lead north. Watch the treeline.';
  g.persist?.();
 }else if(key==='flock'){
  if(!take(p.inventory,'thanksgiving_wolf_pelt',2)&&!thanksgivingWoodsClear(g))return true;
  p.coins=(p.coins||0)+24;
  progress.rewards.push('flock');
  u.notice=`The flock can eat in peace again. 24 gold earned. ${grantTurkeyCostume(p,progress)}`;
  g.persist?.();g.onSound?.('loot',p);
 }else if(key==='tailor'){
  u.notice=grantTurkeyCostume(p,progress);
  if(progress.rewards.includes('tailor')){g.persist?.();g.onSound?.('loot',p);}
 }else if(key==='sell'){
  if(take(p.inventory,'thanksgiving_wolf_pelt',1)){
   p.coins=(p.coins||0)+12;
   u.notice='Sold a pelt for 12 gold.';
   g.persist?.();g.onSound?.('loot',p);
  }else u.notice='Bring a pelt from the wolves beyond town.';
 }else if(key==='confidence'){
  u.notice=holidayConfidence(view.npc.id).reply;
  u.holidayReactionAt=performance.now()/1000;
 }else if(rewardOptions[key])u.notice=tradeHoliday(g,p,key);
 else {
  const topic=view.npc.topics?.find(entry=>entry.action===key);
  if(topic)u.notice=topic.reply;
 }
 u.index=0;g.uiRevision=(g.uiRevision||0)+1;
 return true;
}

export function dropHolidayWolfLoot(g,enemy){
 if(!enemy.holidayWolf)return false;
 g.dropLoot(enemy.x,enemy.y,'thanksgiving_wolf_pelt',1,'Thanksgiving forest',true);
 g.dropXP?.(enemy.x,enemy.y,10);
 return true;
}

export function useHolidayItem(g,p,index){
 const type=p.inventory?.[index]?.type;
 if(!Object.hasOwn(HOLIDAY_ITEM_USE,type))return false;
 if(p.hp<=0)return true;
 const notice=message=>{if(p.ui)p.ui.notice=message;else g.message?.(message);};
 if(type===CHESS_SET){if(!openWildboundChess(g,p))notice('The chess set cannot be opened here.');return true;}
 if(type===POCKET_CONSOLE){
  if(!g.onPlacePocketConsole?.(p))notice('Put the console on dry, clear ground.');return true;
 }
 if(protectedItem(p,type)){notice('Unlock this item in Field Kit first.');return true;}
 if(p.hp>=p.maxHp){notice('You are already at full health.');return true;}
 if(take(p.inventory,type,1)){
  p.hp=Math.min(p.maxHp,p.hp+HOLIDAY_ITEMS[type].heal);
  notice(`${HOLIDAY_ITEMS[type].name} restored some health.`);g.onSound?.('heal',p);g.persist?.();
 }
 return true;
}
