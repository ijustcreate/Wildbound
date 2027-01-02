import {togetherParty} from './party-travel.mjs';
import {stationNear,starGlobeNear,stationPrompt,useStation,tunnelTrail} from './tunnel-secrets.mjs';
import {completed} from './case-circuits.mjs';
import {scentReached,actMuseum,museumSites,museumStaff,museumTalk,museumGoal,planOpen,courageGift,tickMuseumSearch,cancelMuseumOrder} from './museum-rescue.mjs';
import {triggerDiscovery,witnesses,witnessView,testDiscovery,fullProof,rewardText} from './case-discoveries.mjs';
import {mysteries} from './scooby-case-stories.mjs';
import {revealedSuspect} from './case-characters.mjs';
import {SCOOBY_CASES,scoobyCase} from './scooby-case-layout.mjs';
import {SCOOBY_PAW_LAYOUT,scoobyPawContains} from './scooby-paw-layout.mjs';
import {ownsScooby,useScoobyWhistle,SCOOBY_WHISTLE,finishScentOrder,activeScoobyPet,callScoobyToPoint,SCOOBY_SNACK,scoobyArrivalPoint} from './scooby-pet.mjs';
import {MYSTERY_INC_PROFILES} from './mystery-inc.mjs';
import {count,give,ITEMS} from './items.mjs';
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
  if(progress(p)?.attuned)return true;
  const dog=validScooby(p);
  return scoobyPawContains(dog.x,dog.y)&&distance(p,dog)<190;
 });
 return {pawActive,open:ids.map((id,index)=>owners.some(p=>progress(p)?.attuned&&available(p,index)))};
}

const calls=new WeakMap();
const gateNames=['Museum','Fog Harbor','Gullwatch'];
function chapter(p,i){
 const state=entry(p,ids[i]);
 if(!available(p,i))return 'Locked';
 if(state?.stage==='solved')return state.claimed?'Solved':'Reward';
 if(!state||state.stage==='briefing')return 'Start';
 return 'Resume';
}
function nextGate(p){
 const states=ids.map((_,i)=>chapter(p,i));
 for(const status of ['Reward','Resume','Start']){
  const i=states.indexOf(status);
  if(i>=0)return i;
 }
 return -1;
}
function canWhistle(p){
 return ownsScooby(p)&&!p.npcQuests.scoobyPet.active&&count(p,SCOOBY_WHISTLE)>0;
}
export function pawChamberView(g,party){
 const actor=party.find(p=>validScooby(p)&&progress(p)?.attuned)??party.find(validScooby)??party[0];
 if(!actor)return scoobyPawVisualState(g);
 const ready=!!(validScooby(actor)&&progress(actor)?.attuned);
 const stages=ids.map((_,i)=>chapter(actor,i));
 return {trail:tunnelTrail(g,actor),ready,open:stages.map(status=>ready&&status!=='Locked'),stages,
  pawActive:ready, next:ready?nextGate(actor):-1,near:nearestHub(actor)?.door};
}
function board(p){
 const next=nextGate(p);
 const choices=ids.map((id,i)=>({action:'gate:'+i,label:gateNames[i]+' - '+chapter(p,i)}));
 const state=entry(p,ids[next]);
 let text='All three mysteries solved. Visit an arch to question the culprit or ask Fred for a replay.';
 if(next>=0){
  const hint={search:(state?.clues.length||0)+'/3 clues collected',theory:'Follow the leads on the blue plan',ready:'Your trap is ready',chase:'Return to the chase',reveal:'Unmask the culprit',solved:'Collect your reward from Fred'};
  text=SCOOBY_CASES[ids[next]].name+' - '+(hint[state?.stage]||'Meet Fred to open the case.');
 }
 return {npc:activeScoobyPet(p),title:'Paw Chamber',text,choices:[...choices,close]};
}
function enterGate(g,p,i){
 if(togetherParty(g)){say(g,p,"This mystery gateway is unavailable in Shared screen only.");return true;}
 if(!validScooby(p)||!progress(p)?.attuned){say(g,p,'Bring your companion to the paw print first.');return true;}
 if(!available(p,i)){say(g,p,'Solve '+gateNames[i-1]+' to unlock '+gateNames[i]+'.');return true;}
 const room=SCOOBY_CASES[ids[i]];
 // Close other open ledgers before moving the party to a different layer.
 for(const q of g.players)if(q.ui?.scoobyMystery==='paw-board'){q.ui=null;q.consumeInput=true;}
 p.scoobyCaseLeader=room.id;
 const state=ensureEntry(p,room.id);
 if(!moveParty(g,p,room.id,room.arrival))delete p.scoobyCaseLeader;
 else say(g,p,room.name+' - '+(state.stage==='briefing'?episode(room).briefing:
  state.stage==='solved'?(state.claimed?'Question the culprit or ask Fred for a replay.':'Fred is holding your reward.'):'Investigation resumed.'));
 return true;
}

const episode=room=>mysteries[room.theme];
const leader=(g,room)=>g.players.find(p=>p.scoobyCaseLeader===room.id)||g.players[0];
const sceneStage=(g,room)=>entry(leader(g,room),room.id);
const close={label:'Step away',action:'close'};

function say(g,p,text){
 if(p?.ui)p.ui.notice=text;
 if(g.trainTest){g.trainTest.notice=text;g.trainTest.noticeUntil=g.trainTest.time+Math.max(4.8,text.length/18);}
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
 if(room.annex)return museumStaff(room,sceneStage(g,room));
 const gang=Object.keys(room.friends).map(id=>roomNpc(room,id));
 if(sceneStage(g,room)?.stage==='solved')gang.push({
  id:'scooby-revealed-'+room.id,name:episode(room).culprit,x:room.trap.x,y:room.trap.y-15,
  ...revealedSuspect(room,g.time),hp:1,maxHp:1,faceX:0,faceY:1,step:0,animationAction:'idle',
 });
 return [...gang,...witnesses(room,sceneStage(g,room),g.trainTest.time)];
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

function nearestCase(p,room,stage,time){
 const targets=room.annex?[]:[{id:'return',...room.exit},...(['ready','reveal','solved'].includes(stage?.stage)?[{id:'trap',...room.trap}]:[]),...Object.entries(room.friends).map(([id,point])=>({id,...point}))];
 targets.push(...museumSites(room,stage));
 if(!room.annex&&['search','theory','ready'].includes(stage?.stage))for(const {id,name,x,y} of witnesses(room,stage,time))targets.push({id,name,x,y});
 if(stage?.stage==='search')targets.push(...room.clues.filter(clue=>!stage.clues.includes(clue.id)).map(clue=>({...clue,id:'clue:'+clue.id})));
 if(stage?.stage==='chase'&&room.theme!=='museum'){
  const [next]=episode(room).steps[stage.cue??0];
  for(const clue of room.clues){
   if(room.theme==='keep'||clue.id===next)targets.push({...clue,id:'cue:'+clue.id});
  }
 }
 return targets.map(target=>({...target,distance:distance(p,target)})).sort((a,b)=>a.distance-b.distance).find(target=>target.distance<=42);
}

const byShed=(g,p)=>floor(g)==='scooby-case-2'&&Math.abs(p.x-26136)<24&&p.y>=11060&&p.y<11093;
export function scoobyTunnelPrompt(g,p){
 if(p.ui||p.hp<=0)return '';
 const globe=starGlobeNear(g,p);
 if(globe)return stationPrompt(p,globe);
 if(byShed(g,p))return 'SEARCH SHED';
 if(floor(g)===hub.room){
  const station=stationNear(p);
  if(station)return stationPrompt(p,station);
  const at = nearestHub(p);
  if(!at)return '';
  if(!validScooby(p))return canWhistle(p)?'WHISTLE FOR SCOOBY':'INSPECT THE PAW SEAL';
  if(!progress(p)?.attuned)return 'CALL SCOOBY TO THE PAW PRINT';
  if(at.paw)return 'CHOOSE A MYSTERY';
  const i=at.door,status=chapter(p,i);
  if(status==='Locked')return gateNames[i].toUpperCase()+' LOCKED - SOLVE '+gateNames[i-1].toUpperCase();
  return (status==='Start'?'ENTER':status==='Resume'?'RESUME':'VISIT')+' '+SCOOBY_CASES[ids[i]].name.toUpperCase();
 }
 const room=scoobyCase(floor(g));
 if(!room)return '';
 const stage=sceneStage(g,room),target=nearestCase(p,room,stage,g.trainTest.time);
 if(!target)return '';
 if(target.id.startsWith('museum-'))return target.id==='museum-plan'&&planOpen(p,room)?'CLOSE BLUEPRINT':target.label.toUpperCase();
 if(target.id==='return')return 'RETURN TO THE PAW CHAMBER';
 if(target.id.startsWith('witness-'))return 'TALK TO '+target.name.toUpperCase();
 if(target.id.startsWith('cue:'))return room.theme==='keep'?'PLAY CUE · '+target.name.toUpperCase():episode(room).steps[stage.cue??0][1].split(' · ')[0].toUpperCase();
 if(target.id.startsWith('clue:'))return target.id===`clue:${room.clues.at(-1).id}`?
  `ASK SCOOBY TO SNIFF ${target.name.toUpperCase()}`:`EXAMINE ${target.name.toUpperCase()}`;
 if(target.id==='trap'&&stage?.stage==='solved')return 'QUESTION THE CULPRIT';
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
  if(member!==opener){
   state.clues=room.clues.map(clue=>clue.id);
   state.confirmed=[...(entry(opener,room.id).confirmed??[])];
  }
 }
 for(const member of g.players)claimCaseReward(g,member,room);
 const prize=entry(p,room.id)?.claimed;
 const ending=index===ids.length-1?'Keys secured. Check your pack.':'The next arch is open.';
 say(g,p,episode(room).reveal+' '+(!prize?'Bag full. Collect your reward from Fred.':ending));
 g.persist?.();
}

function addClue(g,p,room,stage,id){
 if(!triggerDiscovery(stage,id,g.trainTest.time))return;
 say(g,p,`${episode(room).clues[id]} · ${stage.clues.length}/${room.clues.length} clues`);
 g.persist?.();
}

export function interactScoobyTunnel(g,p){
 if(p.ui||p.hp<=0||p.jumpHeight>3||p.broomMount||p.vehicleId)return false;
 const globe=starGlobeNear(g,p);
 if(globe)return useStation(g,p,globe,say);
 if(byShed(g,p)){say(g,p,'Behind the door you find diving fins, a spare air tank and an empty hook for a brass valve. Look along the water’s edge.');return true;}
 if(floor(g)===hub.room){
  const station=stationNear(p);
  if(station)return useStation(g,p,station,say);
  const at = nearestHub(p);
  if(!at)return false;
  if(canWhistle(p))useScoobyWhistle(g,p);
  if(!validScooby(p)){
   say(g,p,!ownsScooby(p)?'Offer Scooby a Scooby Snack at Smugglers\' Hollow, then bring him to this paw.':
    'Return any other active pet and call Scooby with his whistle.');
   return true;
  }
  if(!progress(p)?.attuned){
   if(callScoobyToPoint(g,p,hub.platform.world)){
    calls.set(p,g.time+12);say(g,p,'Stand just off the paw to give Scooby room.');
   }else say(g,p,'Release direct control so Scooby can reach the paw.');
   return true;
  }
  if(!at.paw)return enterGate(g,p,at.door);
  p.ui={shop:'npc-dialogue',scoobyMystery:'paw-board',ownerDevice:p.device,index:Math.max(0,nextGate(p))};
  p.consumeInput=true;p.moving=false;return true;
 }
 const room=scoobyCase(floor(g));
 if(!room)return false;
 const owner=leader(g,room),stage=ensureEntry(owner,room.id),target=nearestCase(p,room,stage,g.trainTest.time);
 if(!target)return false;
 if(target.id.startsWith('museum-')){
  if(togetherParty(g)){say(g,p,'Museum travel is unavailable in Shared screen only.');return true;}
  actMuseum(g,p,room,stage,owner,target,{say,travel:link=>{
   const destination=scoobyCase(link.to);
   const landing=destination.sites.find(site=>site.id==='museum-'+link.landing);
   if(!moveParty(g,p,link.to,landing))return false;
   sniffRequests.delete(owner);
   if(link.express){say(g,p,'The tracks dive behind the mirror. You roll into the gallery under the nose of the knight!');return true;}
   say(g,p,destination.title+' · '+(museumGoal(destination,stage)||'Read the plan at the blue directory.'));
   return true;
  }});
  return true;
 }
 if(target.id==='return'){
  if(togetherParty(g)){say(g,p,'Turn Dynamic back on to use this mystery gateway.');return true;}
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
  if(index+1===steps.length||(fullProof(stage)&&index+2===steps.length))catchCostume(g,room,stage);
  else{
   stage.cue=index+1;
   const beat=room.theme==='keep'?(stage.cue===1?'Two shadows bow. Give them a face.':'The mask hangs in midair. Lift the wall!'):steps[stage.cue][1];
   say(g,p,beat);g.persist?.();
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
  if(stage.stage==='ready'){stage.stage='chase';stage.cue=0;
   say(g,p,fullProof(stage)?rewardText[room.theme]:room.theme==='keep'?'Replay the three cues. A missed cue gives a hint.':episode(room).steps[0][1]);g.persist?.();return true;}
  if(stage.stage==='reveal'){finishCase(g,p,room);return true;}
  if(stage.stage!=='solved')return false;
 }
 p.ui={shop:'npc-dialogue',scoobyMystery:target.id,ownerDevice:p.device,index:0};
 p.consumeInput=true;p.moving=false;return true;
}

export function scoobyMysteryDialogue(g,p){
 const room=scoobyCase(floor(g)),id=p.ui?.scoobyMystery;
 if(id==='paw-board'&&floor(g)===hub.room)return board(p);
 if(room&&id?.startsWith('museum-'))return museumTalk(room,sceneStage(g,room),p,id);
 if(room&&id==='trap'&&sceneStage(g,room)?.stage==='solved'){
  const npc=scoobyCaseActors(g).find(n=>n.id==='scooby-revealed-'+room.id);
  const {challenge,confession,epilogue}=episode(room);
  return {npc,title:room.name,text:p.ui.node==='confession'?confession:epilogue,
   choices:p.ui.node==='confession'?[close]:[{label:challenge,action:'confession'},close]};
 }
 if(room&&id?.startsWith('witness-')){
  const state=sceneStage(g,room);
  const npc=witnesses(room,state,g.trainTest.time).find(n=>n.id===id);
  return npc?witnessView(npc,state,p.ui,close):{choices:[close]};
 }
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
 else if(phase==='chase'||phase==='ready')text=fullProof(stage)?rewardText[room.theme]:caseData.plan;
 else if(id==='fred'){
  if(phase==='briefing')choices.push({label:'Start the investigation',action:'briefing'});
  if(phase==='search')text=complete?'Take the evidence to Velma.':caseData.briefing;
  if(phase==='theory'){
   text=fullProof(stage)?rewardText[room.theme]:caseData.plan;
   if(!completed(room,stage))text=museumGoal(room,stage)+'. Check the blue directory for the route.';
   else choices.push({label:'Set the trap',action:'prepare'});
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
 const ledger=ui.scoobyMystery==='paw-board'&&floor(g)===hub.room;
 if((!room&&!ledger)||ui.ownerDevice!==p.device)return false;
 if(['next','prev','down','up'].includes(action)){
  ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;
 }
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(!choices.some(choice=>choice.action===action))return true;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(ledger){ui.notice='';return enterGate(g,p,Number(action.slice(5)));}
 const stage=sceneStage(g,room);
 if(action==='courage-feed'||action==='courage-pack'){
  courageGift(g,p,action==='courage-feed',room);g.uiRevision=(g.uiRevision||0)+1;return true;
 }
 if(action==='confession'){ui.node=action;ui.index=0;g.uiRevision=(g.uiRevision||0)+1;return true;}
 if(action.startsWith('try:')){
  testDiscovery(room,stage,ui,Number(action.slice(4)));
  g.uiRevision=(g.uiRevision||0)+1;g.persist?.();return true;
 }
 if(action==='question'||action==='back'||action.startsWith('note:')||action.startsWith('retry:')){
  const retry=action.startsWith('retry:');
  ui.node=retry?'question':action;
  ui.note=action.startsWith('note:')?action.slice(5):null;
  ui.feedback=retry?episode(room).options[Number(action.slice(6))][1]:null;
  ui.index=0;g.uiRevision=(g.uiRevision||0)+1;return true;
 }
 if(action==='briefing'){
  stage.stage='search';
  say(g,p,episode(room).hints[0]+' Bring the three clues to Velma.');
 }
 if(action==='deduce'){
  stage.stage='theory';
  say(g,p,completed(room,stage)?'That fits the evidence. Take the plan to Fred.':episode(room).theory+' '+museumGoal(room,stage));
 }
 if(action==='prepare'){stage.stage='ready';say(g,p,`${episode(room).trap} to start the chase.`);}
 if(action==='reward'){
  if(claimCaseReward(g,p,room))ui.index=scoobyMysteryDialogue(g,p).choices.length-1;
  return true;
 }
 if(action==='replay'){
  cancelMuseumOrder(p,stage);delete stage.rescue;stage.stage='briefing';stage.clues=[];delete stage.confirmed;delete stage.cue;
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

function museumTripwire(g,room,stage,boss){
 const plate=room.clues[0],d=distance(boss,plate);
 if(d<(fullProof(stage)?80:48))return true;
 // A guarding companion can intercept the knight before he reaches the plate.
 // Let that close encounter trip the restored carriage cable from the plate.
 return stage.rescue?.bell&&d<105&&g.players.some(p=>{
  const dog=validScooby(p);
  return dog&&distance(p,plate)<30&&distance(dog,plate)<78&&distance(dog,boss)<40;
 });
}

export function tickScoobyTunnel(g){
 if(floor(g)===hub.room){
  for(const p of g.players){
   const pet=validScooby(p);
   if(calls.get(p)<=g.time){
    calls.delete(p);
    if(!progress(p)?.attuned&&nearestHub(p))say(g,p,'Step off the seal and call Scooby again.');
   }
   if(!pet||progress(p)?.attuned||!scoobyPawContains(pet.x,pet.y)||distance(p,pet)>=190)continue;
   calls.delete(p);finishScentOrder(p,hub.platform.world);
   ownedProgress(p).attuned=true;
   g.onSound?.('magic',pet);say(g,p,'The museum is open! Use the paw to choose a case or walk to a lit arch.');g.persist?.();
  }
  return;
 }
 const room=scoobyCase(floor(g)),stage=room&&sceneStage(g,room);
 if(room?.annex){tickMuseumSearch(g,leader(g,room),room,stage,say);return;}
 if(stage?.stage==='search'){
  const owner=leader(g,room),request=sniffRequests.get(owner),dog=request&&validScooby(request.handler);
  if(request&&(request.until<=g.time||request.room!==room.id||!dog)){
   sniffRequests.delete(owner);
   if(request.room===room.id)say(g,request.handler,'The scent faded. Stand beside the clue and call your companion again.');
  }
  else if(request&&scentReached(g,request,dog)){
   finishScentOrder(request.handler,request.target);
   sniffRequests.delete(owner);addClue(g,request.handler,room,stage,request.id);
  }
 }
 if(stage?.stage!=='chase')return;
 const existing=g.enemies.find(enemy=>enemy.scoobyCaseBoss===room.id);
 if(existing&&(existing.hp<=0||(room.theme==='museum'&&museumTripwire(g,room,stage,existing)))){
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
 const [arrival]=planWildGroundArrivals(g,room.layer??room.id,room.arrival,[p],80)||[room.arrival];
 placeWildTraveler(g,p,{position:arrival});p.invuln=1.5;
 say(g,p,'The gang pulled you back to the portal. You can return or reset the trap.');g.persist?.();
 return true;
}

export function drawScoobyCaseStatus(ctx,g,w,h){
 const room=scoobyCase(floor(g));
 if(!room)return;
 const stage=sceneStage(g,room);
 const data=episode(room);
 if(g.players.some(p=>planOpen(p,room)))return;
 const text=museumGoal(room,stage)||({briefing:'Find Fred · west',search:stage?.clues.length===3?'Take the evidence to Velma · west':
  `Evidence ${stage?.clues.length??0}/3 · Daphne has leads`,theory:'Plan the trap with Fred · west',
  ready:data.trap+(room.theme==='harbor'?' · NE':' · N'),chase:room.theme==='keep'?'Stage cues · '+(stage?.cue??0)+'/'+(fullProof(stage)?2:3):data.steps[stage?.cue??0]?.[1],
  reveal:'Return to the trap · Unmask',solved:g.players.some(p=>entry(p,room.id)?.claimed===false)?'Collect your reward from Fred':'Question the culprit or exit south'}[stage?.stage]??'Find Fred');
 const progressText=room.annex?room.title:stage?.stage==='search'&&stage.clues.length?'Witnesses '+(stage.confirmed?.length||0)+'/3 · '+(fullProof(stage)?'Trap upgraded':'Optional help'):'';
 ctx.save();ctx.textAlign='center';ctx.font='650 10px system-ui';
 const width=Math.min(w-16,Math.max(ctx.measureText(text).width,ctx.measureText(progressText).width)+23);
 const left=w>width*2+32?(room.theme==='harbor'?w-width-12:12):(w-width)/2;
 ctx.fillStyle='#182422ee';ctx.fillRect(left,32,width,progressText?33:18);
 if(progressText){ctx.fillStyle='#aff4e4';ctx.fillText(progressText,left+width/2,58,width-10);}
 ctx.fillStyle='#ffdfa1';ctx.fillText(text,left+width/2,44,width-10);ctx.restore();
}
