import {mysteries} from './scooby-case-stories.mjs';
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
const progress=p=>p?.npcQuests?.scoobyTunnel;
const ownedProgress=p=>(p.npcQuests??={}).scoobyTunnel??={attuned:false,cases:{}};
const entry=(p,id)=>progress(p)?.cases?.[id];
const ensureEntry=(p,id)=>ownedProgress(p).cases[id]??={clues:[],stage:'briefing',claimed:false};
const hasFinished=(p,id)=>entry(p,id)?.stage==='solved'||entry(p,id)?.claimed===true;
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

const episode=room=>mysteries[room.theme];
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
 if(stage?.stage==='chase'&&room.theme!=='museum'){
  const [next]=episode(room).steps[stage.cue??0];
  for(const clue of room.clues){
   if(room.theme==='keep'||clue.id===next)targets.push({...clue,id:'cue:'+clue.id});
  }
 }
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
 if(target.id.startsWith('cue:'))return room.theme==='keep'?'PLAY CUE · '+target.name.toUpperCase():episode(room).steps[stage.cue??0][1].split(' · ')[0].toUpperCase();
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
   sniffRequests.delete(owner);
   for(const player of g.players)delete player.scoobyCaseLeader;
   g.persist?.();
  }
  return true;
 }
 if(target.id.startsWith('cue:')){
  const steps=episode(room).steps,index=stage.cue??0;
  if(target.id!=='cue:'+steps[index][0]){
   say(g,p,'The curtain sticks! Try again. '+steps[index][1]);return true;
  }
  if(index+1===steps.length)catchCostume(g,room,stage);
  else{
   stage.cue=index+1;
   say(g,p,steps[stage.cue][1]);g.persist?.();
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
  if(stage.stage==='ready'){stage.stage='chase';stage.cue=0;say(g,p,episode(room).steps[0][1]);g.persist?.();return true;}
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
 const {stage:phase,clues}=stage,complete=clues.length===room.clues.length;
 const missing=room.clues.findIndex(c=>!clues.includes(c.id));
 let text=caseData.briefing,title=room.name;
 if(phase==='solved'){
  text=caseData.reveal;
  if(id==='fred'&&entry(p,room.id)?.claimed===false)choices.push({label:'Collect your case reward',action:'reward'});
  if(id==='fred'&&p===leader(g,room)&&stage.claimed&&!g.players.some(q=>entry(q,room.id)?.stage==='solved'&&!entry(q,room.id).claimed)){
   choices.push({label:'Replay case · No repeat prizes',action:'replay'});
  }
 }else if(phase==='reveal')text=caseData.caught+' Go back to the trap to unmask the culprit.';
 else if(phase==='chase'||phase==='ready')text=caseData.plan;
 else if(id==='fred'){
  if(phase==='briefing')choices.push({label:'Start the investigation',action:'briefing'});
  if(phase==='search')text=complete?'Take the evidence to Velma.':caseData.briefing;
  if(phase==='theory'){
   text=caseData.plan;
   choices.push({label:'Set the trap',action:'prepare'});
  }
 }else if(id==='velma'){
  if(phase==='search'){
   const note=p.ui.note;
   if(clues.includes(note)){
    title=room.clues.find(c=>c.id===note).name;
    text=caseData.clues[note];
    choices.push({label:'Back to the case',action:'back'});
   }else if(p.ui.node==='question'&&complete){
    text=p.ui.feedback||caseData.question;
    caseData.options.forEach(([label,reason],i)=>choices.push({label,action:reason?'retry:'+i:'deduce'}));
    choices.push({label:'Review evidence',action:'back'});
   }else{
    text=complete?caseData.question:'I’ll keep your notes here. Ask Daphne where to look next.';
    if(complete)choices.push({label:'Test a theory',action:'question'});
    for(const key of clues)choices.push({label:room.clues.find(c=>c.id===key).name,action:'note:'+key});
   }
  }else text=phase==='theory'?caseData.theory:'Talk to Fred first. We need the facts before we start guessing.';
 }else if(id==='daphne'){
  text=missing<0?caseData.theory:caseData.hints[missing];
  if(phase==='search'&&complete)text='All three pieces are here. Take them to Velma.';
 }else text=caseData.witness;
 return {npc,title,text,choices:[...choices,close]};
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
 if(action==='question'||action==='back'||action.startsWith('note:')||action.startsWith('retry:')){
  const retry=action.startsWith('retry:');
  ui.node=retry?'question':action;
  ui.note=action.startsWith('note:')?action.slice(5):null;
  ui.feedback=retry?episode(room).options[Number(action.slice(6))][1]:null;
  ui.index=0;g.uiRevision=(g.uiRevision||0)+1;return true;
 }
 if(action==='briefing'){stage.stage='search';say(g,p,'Find three clues and show them to Velma.');}
 if(action==='deduce'){stage.stage='theory';say(g,p,episode(room).theory);}
 if(action==='prepare'){stage.stage='ready';say(g,p,`${episode(room).trap} to start the chase.`);}
 if(action==='reward'){
  if(claimCaseReward(g,p,room))ui.index=scoobyMysteryDialogue(g,p).choices.length-1;
  return true;
 }
 if(action==='replay'){
  stage.stage='briefing';stage.clues=[];delete stage.cue;
  sniffRequests.delete(p);
  ui.index=0;ui.notice='';g.uiRevision=(g.uiRevision||0)+1;g.persist?.();return true;
 }
 p.ui=null;p.consumeInput=true;g.persist?.();return true;
}

function clearChase(g,room){
 const foe=g.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
 if(!foe)return;
 g.enemies=g.enemies.filter(enemy=>enemy!==foe);
 g.arrows=g.arrows.filter(shot=>shot.owner!==foe.id);
}

// Only the live scene plays the catch. A restored reveal starts at rest.
const caughtAt=new WeakMap();
export function caseCatchProgress(g,state){
 const start=state&&caughtAt.get(state);
 return start==null?1:Math.max(0,Math.min(1,(g.trainTest.time-start)/.85));
}

function catchCostume(g,room,stage){
 clearChase(g,room);
 caughtAt.set(stage,g.trainTest.time);
 stage.stage='reveal';delete stage.cue;
 say(g,null,episode(room).caught);g.persist?.();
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
 if(existing&&(existing.hp<=0||(room.theme==='museum'&&distance(existing,room.clues[0])<48))){
  catchCostume(g,room,stage);return;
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
  delete stage.cue;clearChase(g,room);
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
 const data=episode(room);
 const text={briefing:'Find Fred · west',search:stage?.clues.length===3?'Take the evidence to Velma · west':
  `Evidence ${stage?.clues.length??0}/3 · Daphne has leads`,theory:'Plan the trap with Fred · west',
  ready:data.trap+(room.theme==='harbor'?' · NE':' · N'),chase:data.steps[stage?.cue??0]?.[1],
  reveal:'Return to the trap · Unmask',solved:g.players.some(p=>entry(p,room.id)?.claimed===false)?'Collect your reward from Fred':'Case closed · Exit south'}[stage?.stage]??'Find Fred';
 ctx.save();ctx.textAlign='center';ctx.font='650 10px system-ui';
 const width=Math.min(w-16,ctx.measureText(text).width+23);
 const left=w>width*2+32?(room.theme==='harbor'?w-width-12:12):(w-width)/2;
 ctx.fillStyle='#182422ee';ctx.fillRect(left,32,width,18);
 ctx.fillStyle='#ffdfa1';ctx.fillText(text,left+width/2,44,width-10);ctx.restore();
}
