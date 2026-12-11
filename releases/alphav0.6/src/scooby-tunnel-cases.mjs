import {SCOOBY_CASES,scoobyCase} from './scooby-case-layout.mjs';
import {SCOOBY_PAW_LAYOUT,scoobyPawContains} from './scooby-paw-layout.mjs';
import {activeScoobyPet,callScoobyToPoint,SCOOBY_SNACK,scoobyArrivalPoint} from './scooby-pet.mjs';
import {MYSTERY_INC_PROFILES} from './mystery-inc.mjs';
import {give,ITEMS} from './items.mjs';
import {planWildGroundArrivals,placeWildTraveler} from './wrong-turn-travel.mjs';
import {switchWildLandsLayer} from './wild-lands-world.mjs';
import {spellTransition} from './portal-transition.mjs';
import {MYSTERY_MACHINE_KEY as keys} from './mystery-machine-items.mjs';

const hub=SCOOBY_PAW_LAYOUT,sniffRequests=new WeakMap();
const ids=Object.keys(SCOOBY_CASES),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const floor=g=>g.trainTest?.design?.activeRoom;
const thresholds=[
 {title:'The Midnight Knight',kind:'skeleton',hp:102,damage:10,speed:68,culprit:'The night curator',snacks:2,
  briefing:'An exhibit is walking around after closing, and the museum’s visiting historian has vanished. See what changed before the lights went out.',
  clues:{plate:'Someone replaced the keeper’s name on the placard. The back mentions a second exhibition copy.',grease:'Fresh grease runs along the pedestal track. The supposed apparition uses the service rail.',thread:'This stiff thread comes from a padded costume. It matches the cloth caught in the dressing room.'},
  theory:'The knight is a costume, and the pedestal moves the exhibit behind the scenes. We can catch the operator at the rail switch.',
  trap:'Trip the pedestal switch',reveal:'The night curator was switching the originals for copies and locked the historian in the records room. Fred found the key in the armor.'},
 {title:'The Fog Harbor Diver',kind:'skeleton_wizard',hp:138,damage:12,speed:64,culprit:'The dock superintendent',snacks:3,
  briefing:'A glowing diver has scared the night crews off the wharf. Three shipments disappeared with nobody watching the water.',
  clues:{manifest:'The manifest shows a small skiff taking delivery after the dock was supposed to close.',hose:'The hose was cut to a walking length. A suit used in deep water would need the rest of it.',brass:'The valve is warm and smells like the dock’s lamp fuel. It feeds the green light in the helmet.'},
  theory:'The diver is hauling crates from the sheltered slip. Shut the winch and the gang can cut off the route down the dock.',
  trap:'Lock the salvage winch',reveal:'The dock superintendent had been moving stolen cargo under cover of the fog. Daphne signaled the harbor patrol once the helmet came off.'},
 {title:'The Gullwatch Phantom',kind:'ghost',hp:172,damage:15,speed:78,culprit:'The keeper’s illusionist',snacks:4,
  briefing:'A white figure moves through the keep just before the lanterns go out. A hidden chamber is said to open under the stage.',
  clues:{wire:'A thin wire crosses the arch and runs directly to the catwalk. The figure had a route to disappear through.',lens:'The lantern lens is beveled to throw a second image across the stone wall.',mask:'The mask is marked with stage chalk. The chalk lines on the floor put the performer behind the false wall.'},
  theory:'Mirrors make the image go through a wall. The real performer has to come out by the stage if we reverse that beam.',
  trap:'Turn the stage mirror',reveal:'The keeper’s illusionist wanted the chamber to himself. Scooby found the real latch, and the records can finally leave the island.'},
];

const progress=p=>p?.npcQuests?.scoobyTunnel;
const ownedProgress=p=>(p.npcQuests??={}).scoobyTunnel??={attuned:false,cases:{}};
const entry=(p,id)=>progress(p)?.cases?.[id];
const ensureEntry=(p,id)=>ownedProgress(p).cases[id]??={clues:[],stage:'briefing',claimed:false};
const hasFinished=(p,id)=>entry(p,id)?.stage==='solved';
const available=(p,index)=>index===0||hasFinished(p,ids[index-1]);
const validScooby=p=>{
 const pet=activeScoobyPet(p);
 return pet&&pet.hp>0&&!pet.room&&!pet.trainRide&&!pet.swimming&&!(pet.jumpHeight>3)?pet:null;
};

export function scoobyPawVisualState(g){
 if(floor(g)!==hub.room)return null;
 const owners=g.players.filter(p=>p.hp>0&&validScooby(p));
 const pawActive=owners.some(p=>{
  const dog=validScooby(p);
  return scoobyPawContains(dog.x,dog.y)&&distance(p,dog)<190;
 });
 return {pawActive,open:ids.map((id,index)=>owners.some(p=>progress(p)?.attuned&&available(p,index)))};
}

const episode=room=>thresholds[ids.indexOf(room.id)];
const leader=(g,room)=>g.players.find(p=>p.scoobyCaseLeader===room.id)||g.players[0];
const sceneStage=(g,room)=>entry(leader(g,room),room.id);
const close={label:'Step away',action:'close'};

function say(g,p,text){
 if(p?.ui)p.ui.notice=text;
 if(g.trainTest){g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+4.8;}
 g.message?.(text);
}

function moveParty(g,p,room,anchor){
 const travelers=[p,...g.players.filter(q=>q!==p)];
 const arrivals=planWildGroundArrivals(g,room,anchor,travelers,105);
 if(!arrivals){say(g,p,'Make room at the other side of the portal.');return false;}
 switchWildLandsLayer(g,room);
 for(const [index,player] of travelers.entries()){
  placeWildTraveler(g,player,{position:arrivals[index]});
  const pet=activeScoobyPet(player),spot=pet&&scoobyArrivalPoint(g,player);
  if(spot)Object.assign(pet,spot,{swimming:false,underBridge:false,trainRide:null});
 }
 g.scenery=[];g.trainTest.noticeUntil=0;spellTransition(g,travelers);
 g.persist?.();
 return true;
}

function roomNpc(room,id){
 const profile=MYSTERY_INC_PROFILES.find(npc=>npc.id===id);
 return {...profile,...room.friends[id],id:`scooby-${room.id}-${id}`,step:0,animationAction:'idle'};
}

export function scoobyCaseActors(g){
 const room=scoobyCase(floor(g));
 if(!room)return [];
 const gang=Object.keys(room.friends).map(id=>roomNpc(room,id));
 if(sceneStage(g,room)?.stage==='solved')gang.push({
  id:'scooby-revealed-'+room.id,name:episode(room).culprit,x:room.trap.x,y:room.trap.y-15,
  kind:'player',sprite:'player',hp:1,maxHp:1,faceX:0,faceY:1,animationAction:'idle',
  appearance:{hair:'crop',hairColor:'#89858b',shirt:'#715451',pants:'#373745',shoes:'#353034',skin:'#cfa88c'},equipment:{},
 });
 return gang;
}

export function scoobyCaseStage(g){
 const room=scoobyCase(floor(g));
 return room?sceneStage(g,room):null;
}

function nearestHub(p){
 const door=hub.doors.findIndex(candidate=>distance(p,candidate.approach.world)<=candidate.reach);
 if(door>=0)return {door};
 if(distance(p,hub.platform.world)<hub.platform.radius+15)return {paw:true};
 return null;
}

function nearestCase(p,room,stage){
 const targets=[{id:'return',...room.exit},{id:'trap',...room.trap},...Object.entries(room.friends).map(([id,point])=>({id,...point}))];
 if(stage?.stage==='search')targets.push(...room.clues.filter(clue=>!stage.clues.includes(clue.id)).map(clue=>({...clue,id:'clue:'+clue.id})));
 return targets.map(target=>({...target,distance:distance(p,target)})).sort((a,b)=>a.distance-b.distance).find(target=>target.distance<=42);
}

export function scoobyTunnelPrompt(g,p){
 if(p.ui||p.hp<=0)return '';
 if(floor(g)===hub.room){
  const at=nearestHub(p);
  if(!at)return '';
  if(at.paw)return 'CALL SCOOBY TO THE PAW PRINT';
  return validScooby(p)&&progress(p)?.attuned&&available(p,at.door)?`ENTER ${SCOOBY_CASES[ids[at.door]].name.toUpperCase()}`:'INSPECT THE SEALED ARCH';
 }
 const room=scoobyCase(floor(g));
 if(!room)return '';
 const stage=sceneStage(g,room),target=nearestCase(p,room,stage);
 if(!target)return '';
 if(target.id==='return')return 'RETURN TO THE PAW CHAMBER';
 if(target.id.startsWith('clue:'))return target.id===`clue:${room.clues.at(-1).id}`?
  `ASK SCOOBY TO SNIFF ${target.name.toUpperCase()}`:`EXAMINE ${target.name.toUpperCase()}`;
 if(target.id==='trap')return stage?.stage==='reveal'?'UNMASK THE COSTUME':stage?.stage==='ready'?episode(room).trap.toUpperCase():'';
 return `TALK TO ${roomNpc(room,target.id).name.toUpperCase()}`;
}

function claimCaseReward(g,p,room){
 const state=entry(p,room.id);
 if(state?.stage!=='solved'||state.claimed)return false;
 const inventory=structuredClone(p.inventory),final=room.id===ids.at(-1),reward=episode(room).snacks;
 if(!give(inventory,SCOOBY_SNACK,reward)||(final&&!inventory.some(item=>item?.type===keys)&&(!ITEMS[keys]||!give(inventory,keys)))){
  say(g,p,'Make room in your backpack. Fred is holding your reward.');return false;
 }
 p.inventory=inventory;state.claimed=true;g.uiRevision=(g.uiRevision||0)+1;
 say(g,p,final?`Received ${reward} Scooby Snacks and the Mystery Machine keys.`:`Received ${reward} Scooby Snacks.`);
 g.persist?.();return true;
}

function finishCase(g,p,room){
 const opener=leader(g,room),index=ids.indexOf(room.id);
 for(const member of g.players){
  if(member!==opener&&!available(member,index))continue;
  const state=ensureEntry(member,room.id);
  state.stage='solved';
  if(member!==opener)state.clues=room.clues.map(clue=>clue.id);
 }
 for(const member of g.players)claimCaseReward(g,member,room);
 say(g,p,episode(room).reveal);
 g.persist?.();
}

function addClue(g,p,room,stage,id){
 if(stage.clues.includes(id))return;
 stage.clues.push(id);
 say(g,p,`${episode(room).clues[id]} · ${stage.clues.length}/${room.clues.length} clues`);
 g.persist?.();
}

export function interactScoobyTunnel(g,p){
 if(p.ui||p.hp<=0||p.jumpHeight>3||p.broomMount||p.vehicleId)return false;
 if(floor(g)===hub.room){
  const at=nearestHub(p);
  if(!at)return false;
  if(!validScooby(p)){say(g,p,'Bring Scooby-Doo here and let him stand on the paw print.');return true;}
  if(at.paw){
   if(callScoobyToPoint(g,p,hub.platform.world))say(g,p,'Scooby, over here!');
   return true;
  }
  if(!progress(p)?.attuned){say(g,p,'Scooby has to step onto the paw print first.');return true;}
  if(!available(p,at.door)){say(g,p,'This arch opens when you solve the previous mystery.');return true;}
  const room=SCOOBY_CASES[ids[at.door]];
  p.scoobyCaseLeader=room.id;
  ensureEntry(p,room.id);
  if(!moveParty(g,p,room.id,room.arrival))delete p.scoobyCaseLeader;
  return true;
 }
 const room=scoobyCase(floor(g));
 if(!room)return false;
 const owner=leader(g,room),stage=ensureEntry(owner,room.id),target=nearestCase(p,room,stage);
 if(!target)return false;
 if(target.id==='return'){
  if(moveParty(g,p,hub.room,hub.returnStand.world)){
   for(const player of g.players)delete player.scoobyCaseLeader;
   g.persist?.();
  }
  return true;
 }
 if(target.id.startsWith('clue:')){
  const id=target.id.slice(5);
  if(id===room.clues.at(-1).id){
   const handler=g.players.find(player=>validScooby(player)&&distance(player,target)<160);
   if(!handler){say(g,p,'Call Scooby with his whistle so he can check this clue.');return true;}
   const dog=validScooby(handler);
   if(distance(dog,target)<=25){addClue(g,p,room,stage,id);return true;}
   if(callScoobyToPoint(g,handler,target)){
    sniffRequests.set(owner,{room:room.id,id,target,handler,until:g.time+12});
    say(g,p,'Scooby is checking the scent.');
   }
   return true;
  }
  addClue(g,p,room,stage,id);return true;
 }
 if(target.id==='trap'){
  if(stage.stage==='ready'){stage.stage='chase';say(g,p,`${episode(room).title} is here. Keep Scooby close!`);g.persist?.();return true;}
  if(stage.stage==='reveal'){finishCase(g,p,room);return true;}
  return false;
 }
 p.ui={shop:'npc-dialogue',scoobyMystery:target.id,ownerDevice:p.device,index:0};
 p.consumeInput=true;p.moving=false;return true;
}

export function scoobyMysteryDialogue(g,p){
 const room=scoobyCase(floor(g)),id=p.ui?.scoobyMystery;
 if(!room||!room.friends[id])return {choices:[close]};
 const stage=sceneStage(g,room),caseData=episode(room),npc=roomNpc(room,id),choices=[];
 let text;
 if(id==='fred'){
  text=stage.stage==='solved'?caseData.reveal:stage.stage==='theory'?'Velma found the trick. Let’s set the trap together.':caseData.briefing;
  if(stage.stage==='briefing')choices.push({label:'Start the investigation',action:'briefing'});
  if(stage.stage==='theory')choices.push({label:'Plan the trap',action:'prepare'});
  if(stage.stage==='solved'&&entry(p,room.id)?.claimed===false)choices.push({label:'Collect your case reward',action:'reward'});
 }else if(id==='velma'){
  text=stage.clues.length===3?caseData.theory:`We have ${stage.clues.length} of three clues. Look around the side rooms, then bring Scooby back here.`;
  if(stage.stage==='search'&&stage.clues.length===3)choices.push({label:'Put the clues together',action:'deduce'});
 }else if(id==='daphne'){
  text=stage.stage==='ready'?`I checked the way around. When you get there, ${caseData.trap.toLowerCase()}.`:'I’ll cover this side. Look for something recently moved, repaired, or hidden in plain sight.';
 }else text='Like, let Scoob take a sniff when you find something suspicious. The portal behind me leads back whenever you need it.';
 return {npc,title:room.name,text:p.ui.notice||text,choices:[...choices,close]};
}

export function scoobyMysteryAction(g,p,action){
 const room=scoobyCase(floor(g)),ui=p.ui,{choices}=scoobyMysteryDialogue(g,p);
 if(!room||ui.ownerDevice!==p.device)return false;
 if(['next','prev','down','up'].includes(action)){
  ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;
 }
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!choices.some(choice=>choice.action===action))return true;
 const stage=sceneStage(g,room);
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action==='briefing'){stage.stage='search';say(g,p,'Find three clues and show them to Velma.');}
 if(action==='deduce'){stage.stage='theory';say(g,p,'Talk to Fred to set a trap.');}
 if(action==='prepare'){stage.stage='ready';say(g,p,`${episode(room).trap} to start the chase.`);}
 if(action==='reward'){claimCaseReward(g,p,room);return true;}
 p.ui=null;p.consumeInput=true;g.persist?.();return true;
}

export function tickScoobyTunnel(g){
 if(floor(g)===hub.room){
  for(const p of g.players){
   const pet=validScooby(p);
   if(!pet||progress(p)?.attuned||!scoobyPawContains(pet.x,pet.y)||distance(p,pet)>=190)continue;
   ownedProgress(p).attuned=true;
   g.onSound?.('magic',pet);say(g,p,'Scooby’s paw opened the first arch.');g.persist?.();
  }
  return;
 }
 const room=scoobyCase(floor(g)),stage=room&&sceneStage(g,room);
 if(stage?.stage==='search'){
  const owner=leader(g,room),request=sniffRequests.get(owner),dog=request&&validScooby(request.handler);
  if(request&&(request.until<=g.time||request.room!==room.id||!dog))sniffRequests.delete(owner);
  else if(request&&distance(dog,request.target)<=25){
   sniffRequests.delete(owner);addClue(g,request.handler,room,stage,request.id);
  }
 }
 if(stage?.stage!=='chase')return;
 const existing=g.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
 if(existing?.hp<=0){
  stage.stage='reveal';g.enemies=g.enemies.filter(enemy=>enemy!==existing);
  say(g,null,'The costume is caught. Return to the trap and unmask it.');g.persist?.();return;
 }
 if(existing)return;
 const data=episode(room),origin=room.trap;
 const actor={id:g.nextId++,kind:data.kind,skin:data.kind,name:data.title,hp:data.hp,maxHp:data.hp,damage:data.damage,speed:data.speed,
  ...origin,homeX:origin.x,homeY:origin.y,faceX:0,faceY:1,aggro:true,faction:'enemy',state:'hunt',cooldown:.8,scoobyCaseBoss:room.id};
 g.configureCreature?.(actor,false);
 g.enemies.push(actor);
}

export function scoobyCaseKnockout(g,p){
 const room=scoobyCase(floor(g));
 if(!room||!g.players.includes(p))return false;
 const stage=sceneStage(g,room);
 if(stage?.stage==='chase'){
  stage.stage='ready';
  const foe=g.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
  if(foe){g.enemies=g.enemies.filter(enemy=>enemy!==foe);g.arrows=g.arrows.filter(shot=>shot.owner!==foe.id);}
 }
 p.hp=Math.max(1,Math.ceil((p.maxHp||100)*.3));
 const [arrival]=planWildGroundArrivals(g,room.id,room.arrival,[p],80)||[room.arrival];
 placeWildTraveler(g,p,{position:arrival});p.invuln=1.5;
 say(g,p,'The gang pulled you back to the portal. You can return or reset the trap.');g.persist?.();
 return true;
}

export function drawScoobyCaseStatus(ctx,g,w,h){
 const room=scoobyCase(floor(g));
 if(!room)return;
 const stage=sceneStage(g,room);
 const text={briefing:'Find Fred',search:`Find the clues · ${stage?.clues.length??0}/3`,theory:'Talk to Fred',ready:episode(room).trap,
  chase:episode(room).title,reveal:'Unmask the costume',solved:'Mystery solved'}[stage?.stage]??'Find Fred';
 ctx.save();ctx.textAlign='center';ctx.font='650 10px system-ui';
 const width=Math.min(w-16,ctx.measureText(text).width+23);
 ctx.fillStyle='#182422ee';ctx.fillRect((w-width)/2,32,width,18);
 ctx.fillStyle='#ffdfa1';ctx.fillText(text,w/2,44,width-10);ctx.restore();
}
