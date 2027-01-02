import {mapleChessDialogueView,mapleChessDialogueAction,validMapleChessTalk} from './maple-park-chess.mjs';
import {lemonadeDialogueView,lemonadeDialogueAction,validLemonadeTalk,mapleResidentDialogueView,mapleResidentDialogueAction,validMapleResidentTalk} from './maple-court-people.mjs';
import {BOARD_DISPLACEMENT_TEXT,dismissBoardDisplacementTutorial} from './board-displacement-tutorial.mjs';
import {arcadeFelixDialogueView,arcadeFelixDialogueAction} from './felix-arcade-resident.mjs';
import {cemeteryDialogueView,cemeteryDialogueAction,validCemeteryDialogue} from './cemetery-dialogue.mjs';
import {charonFerryView,charonFerryAction} from './charon-ferry.mjs';
import {whaleDialogueView,whaleDialogueAction} from './whale.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {inTwilightReality} from './twilight-reality.mjs';
import {openTwilightMumble,twilightMumbleAction,twilightMumbleView,twilightSpeaker,usesTwilightMumble} from './twilight-npc.mjs';
import {openBoneCarver,boneCarverView,boneCarverAction,tickBoneCarver,drawBoneCarver} from './bone-carver.mjs';
import {openVillagerDialogue,villagerDialogueView,villagerDialogueAction} from './villagers.mjs';
import {bellglassDialogueAction,bellglassDialogueView} from './divination.mjs';
import {geometryDialogueAction,geometryDialogueView} from './hogwarts-geometry-classroom.mjs';
import {divinationCrystalAction,divinationCrystalDialogue} from './hogwarts-divination-interactions.mjs';
import {getNpcQuestConfig} from './npc-quest-data.mjs';
import {ITEMS,give,take,refreshVitals} from './items.mjs';
import {museumDialogue,museumAction} from './museum-exhibits.mjs';
import {merchantSites} from './traveling-merchant.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {alanActor} from './alan-ally.mjs';
import {openSantaDialogue,santaDialogueView,santaDialogueAction,drawSanta} from './christmas.mjs';
import {holidayDialogueAction,holidayDialogueView} from './holiday-world.mjs';
import {trainStudentGiftAction,trainStudentGiftView} from './train-students.mjs';
import {hockeyCoachDialogueView,hockeyCoachDialogueAction} from './hockey-rink.mjs';
import {trainConductorDialogueAction,trainConductorDialogueView} from './train-conductor.mjs';
import {alleyResidentDialogueAction,alleyResidentDialogueView} from './diagon-residents.mjs';
import {nocturneSpiderAction,nocturneSpiderView,validNocturneSpiderTalk} from './nocturne-spider-merchant.mjs';
import {nocturneDarkWizardAction,nocturneDarkWizardView,validNocturneDarkWizardTalk} from './nocturne-dark-wizards.mjs';
import {quidditchDialogueAction,quidditchDialogueView} from './quidditch-dialogue.mjs';
import {trainTicketDialogueAction,trainTicketDialogueView} from './train-ticket-dialogue.mjs';
import {hogsmeadeDialogueAction,hogsmeadeDialogueView,validHogsmeadeDialogue} from './hogsmeade.mjs';
import {arenaBarAction,arenaBarView} from './diagon-arena.mjs';
import {ashenMenuAction,ashenMenuView} from './ashen-duel.mjs';
import {hogwartsDuelingMenuAction,hogwartsDuelingMenuView} from './hogwarts-duelling-club.mjs';
import {meridianClueAction,meridianClueView} from './diagon-meridian-clue.mjs';
import {gringottsAction,gringottsView} from './gringotts-dialogue.mjs';
import {bankLockboxAction,bankLockboxDialogue} from './gringotts-lockbox.mjs';
import {tideglassDialogueAction,tideglassDialogueView} from './tideglass-quest.mjs';
import {bayouGoblinDialogueAction,bayouGoblinDialogueView} from './bayou-goblin-hut.mjs';
import {patronusDialogueAction,patronusDialogueView} from './patronus-dialogue.mjs';
import {mysteryDialogue,mysteryDialogueAction} from './mystery-inc.mjs';
import {scoobyMysteryDialogue,scoobyMysteryAction} from './scooby-tunnel-cases.mjs';
import {castleResidentDialogue,castleResidentDialogueAction} from './wild-castle-residents.mjs';
import {hogwartsResidentDialogue,hogwartsResidentDialogueAction} from './hogwarts-cast.mjs';
import {hogwartsPortraitDialogue,hogwartsPortraitDialogueAction} from './hogwarts-portraits.mjs';
import {greyhavenCastDialogue,greyhavenCastDialogueAction} from './greyhaven-cast.mjs';
import {brinebellDialogue,brinebellDialogueAction} from './brinebell.mjs';
import {reedwatchDialogue,reedwatchDialogueAction} from './reedwatch.mjs';
import {lagoonMermaidDialogue,lagoonMermaidDialogueAction} from './lagoon-mermaids.mjs';
import {flooDialogueAction,flooDialogueView,flooInviteDialogueAction,flooInviteDialogueView} from './floo-travel.mjs';
import {currentExpeditionRoom,expeditionLayersActive,expeditionRoom,withExpeditionPlayer} from './expedition-player-layers.mjs';
import {nothingDialogueAction,nothingDialogueView} from './wildbound-twilight-lighthouse.mjs';
import {ALLEY_SHOP_HEARTH} from './diagon-alley.mjs';
import {lupinDialogueNpc} from './remus-lupin.mjs';
import {borginDialogueAction,borginDialogueView,validBorginDialogue} from './borgin-heart-dialogue.mjs';
import {openShadowTrackerDialogue,shadowTrackerAction,shadowTrackerView,validShadowTrackerDialogue} from './shadow-tracker.mjs';
import {pirateCrewDialogue,pirateCrewDialogueAction} from './pirate-crew.mjs';
import {drawWaterActor} from './actor-water-art.mjs';
import {quidditchCupReaction} from './quidditch-records.mjs';
import {openVoidMoonveil,voidMoonveilDialogueAction,voidMoonveilDialogueView} from './void-moonveil-quest.mjs';

const clone=x=>structuredClone(x),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const key=p=>p.profileId||String(p.id);
const scene=g=>g.questSceneToken||=(globalThis.crypto?.randomUUID?.()||`${Date.now()}:${g.seed}:${g.nextId++}`);
export function npcQuestState(p,id=getNpcQuestConfig().id){
  p.npcQuests||={};
  return p.npcQuests[id]||=( {version:1,completed:[],active:null,encounters:0,lastRewardEncounter:-1} );
}
export function ensureRescueExplorer(g,o){
  if(!o||o.kind!=='rescue')return null;
  o.id??=g.objectiveCount??g.nextId;
  const npcs=g.questNpcs||=[];
  let npc=npcs.find(n=>n.rescueExplorer&&n.objectiveId===o.id);
  if(npc)return npc;
  const npcId=`rescue:${o.id??g.objectiveCount??g.nextId}`;
  npc={id:g.nextId++,npcId,rescueExplorer:true,objectiveId:o.id,name:'Lost Explorer',title:'Stranded Adventurer',sprite:'player',
    x:o.x,y:o.y,campX:o.x,campY:o.y,hp:1,maxHp:1,faction:'ally',invincible:true,unattackable:true,
    faceX:0,faceY:1,moving:false,step:0,equipment:{},appearance:clone(DEFAULT_APPEARANCE),rescueReward:'potion'};
  npcs.push(npc);o.rescueNpcId=npcId;return npc;
}
export function completeRescueExplorer(g,o){
  const npc=ensureRescueExplorer(g,o);if(!npc)return null;
  npc.rescueReady=true;npc.animationAction=null;npc.moving=false;npc.thankYouAvailable=true;
  return npc;
}
function currentStage(p,config){const s=npcQuestState(p,config.id);return config.stages.find(stage=>!s.completed.some(c=>c.stageId===stage.id));}
function meet(p,npc){const s=npcQuestState(p,npc.npcId);if(s.seenEncounter!==npc.encounter){s.seenEncounter=npc.encounter;s.encounters++;}return s;}
function freeSites(g,p,npc){return merchantSites(g).filter(a=>distance(a,npc)>100&&distance(a,p)>90);}
function establishObjective(g,p,npc){
  const s=npcQuestState(p,npc.npcId),a=s.active;if(!a)return;
  const world=scene(g);
  if(a.world!==world){a.world=world;a.target=null;a.spawned=0;}
  if(a.contract.objective.type==='collect')return;
  if(!a.target){const sites=freeSites(g,p,npc);a.target=sites[Math.min(sites.length-1,Math.floor(sites.length*.3))]||null;}
  if(a.contract.objective.type!=='defeat'||!a.target)return;
  const goal=a.contract.objective;
  const live=(g.enemies||[]).filter(e=>e.questOwner===key(p)&&e.questStage===a.stageId&&e.questNpc===npc.npcId&&e.hp>0).length;
  const missing=Math.max(0,goal.count-a.progress-live),capacity=Math.max(0,12-(g.enemies||[]).filter(e=>e.questNpc&&e.hp>0).length);
  let spawned=0;
  for(let n=0;n<Math.min(missing,capacity);n++){
    let position=null;
    for(let i=0;i<16;i++){const angle=(n+i)*2.4,r=20+i*8,x=a.target.x+Math.cos(angle)*r,y=a.target.y+Math.sin(angle)*r;
      if(!g.blocked(x,y,12,false,false,false,0)&&!g.players.some(q=>distance({x,y},q)<70)){position={x,y};break;}}
    if(!position)continue;
    const e={id:g.nextId++,kind:goal.kind,skin:goal.kind,...position,group:`quest:${key(p)}:${a.stageId}`,hp:goal.kind==='bat'?32:65,maxHp:goal.kind==='bat'?32:65,
      speed:goal.kind==='bat'?76:52,damage:9,state:'hunt',timer:1,cooldown:1,flash:0,step:0,faceX:0,faceY:1,dx:0,dy:0,
      equipment:goal.kind==='skeleton'?{hand1:'sword'}:{},temperament:'patient',orbit:1,tacticTime:2,eventBound:false,
      questOwner:key(p),questNpc:npc.npcId,questStage:a.stageId};
    g.configureCreature?.(e,false);g.enemies.push(e);spawned++;
  }
  a.spawned=(a.spawned||0)+spawned;
}
export function spawnQuestNpc(g){
  const config=getNpcQuestConfig(),existing=(g.questNpcs||[]).find(n=>n.npcId===config.id);
  if(!existing&&(g.questNpcs||[]).length>=4)return false;
  const sites=merchantSites(g),position=sites[Math.floor(Math.max(0,Math.min(.999,g.random?.()??.5))*sites.length)];
  if(!position&&!existing){g.message?.('The wayfarer could not find a safe campsite.');return false;}
  const npc=existing||{id:g.nextId++,npcId:config.id,sprite:'player',...position,campX:position.x,campY:position.y,hp:1,maxHp:1,faction:'ally',invincible:true,unattackable:true,
    faceX:0,faceY:1,moving:false,step:0,equipment:clone(config.equipment),appearance:clone(config.appearance||DEFAULT_APPEARANCE),name:config.name,title:config.title};
  npc.encounter=`${scene(g)}:${g.nextId++}`;
  if(!existing)(g.questNpcs||=[]).push(npc);
  for(const p of g.players){meet(p,npc);establishObjective(g,p,npc);}
  g.reveal={x:npc.x,y:npc.y,life:4};g.message?.(`${config.name} has made camp. Approach and interact to talk.`);g.persist?.();return npc;
}
export function openNpcDialogue(g,p){
  if(p.fate)return false;
  if(openVoidMoonveil(g,p))return true;
  if(inTwilightReality(g,p))return openTwilightMumble(g,p,twilightSpeaker(g,p));
  if(openBoneCarver(g,p))return true;
  if(openSantaDialogue(g,p))return true;
  if(openVillagerDialogue(g,p))return true;
  if(p.ui||p.room||p.hp<=0||g.phase!=='play')return false;
  if(openShadowTrackerDialogue(g,p))return true;
  const alan=alanActor(g);
  if(alan&&!alan.dialogueResolved&&distance(alan,p)<=68){
    p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:'alan',node:'story',index:0};
    p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);return true;
  }
  const npc=(g.questNpcs||[]).filter(n=>!n.imperio&&distance(n,p)<=68).sort((a,b)=>distance(a,p)-distance(b,p))[0];if(!npc)return false;
  if(npc.rescueExplorer){
    if(!npc.rescueReady||npc.fleeing)return false;
    npc.talked=true;npc.moving=false;
    p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:npc.npcId,node:'rescue-thanks',index:0};
    p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);return true;
  }
  const config=getNpcQuestConfig();meet(p,npc);establishObjective(g,p,npc);
  npc.talked=true;npc.animationAction='sit';npc.moving=false;
  p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:npc.npcId,node:config.dialogue.start,index:0};
  p.consumeInput=true;p.charge=0;p.interactUsed=true;p.menuRepeat=0;g.onSound?.('ui',p);g.persist?.();return true;
}
const carried=(p,item)=>(p.inventory||[]).reduce((n,s)=>n+(s?.type===item?s.qty||1:0),0);
function progress(p,a){return a.contract.objective.type==='collect'?Math.min(a.contract.objective.count,carried(p,a.contract.objective.item)):a.progress||0;}
function choicesForNode(config,node){const def=config.dialogue.nodes[node];return (def?.choices||[]).map(c=>({label:c.label,action:'node:'+c.next}));}
import {alienCaveDialogueView,alienCaveDialogueAction} from './frozen-alien-cave.mjs';
import {wardrobeLucyDialogueView,wardrobeLucyDialogueAction} from './wardrobe-lucy.mjs';
import {wardrobeTumnusDialogueView,wardrobeTumnusDialogueAction} from './wardrobe-wilds-site.mjs';
import {partyTravelView,partyTravelAction} from "./party-travel.mjs";
import {libraryDialogueView,libraryDialogueAction} from './library-dialogue.mjs';
import {iriDreamDialogueView,iriDreamDialogueAction} from './iri-dream.mjs';
export function npcDialogueView(g,p){
  if(p.ui?.boardDisplacementTutorial)return {title:'Away from the board',text:BOARD_DISPLACEMENT_TEXT,choices:[{label:'Continue',action:'board-displacement:continue'}]};
  if(p.ui?.mapleChess)return mapleChessDialogueView(g,p);
  if(p.ui?.mapleLemonade)return lemonadeDialogueView(g,p);
  if(p.ui?.mapleResident)return mapleResidentDialogueView(g,p);
  if(p.ui?.arcadeFelix)return arcadeFelixDialogueView(g,p);
  if(p.ui?.iriDream)return withExpeditionPlayer(g,p,()=>iriDreamDialogueView(g,p));
  if(p.ui?.arcadePrizeBooth)return {title:'Prize Booth',text:'Coming Soon',choices:[{label:'Close',action:'close'}]};
  if(p.ui?.cemeteryResident)return cemeteryDialogueView(g,p);
  if(p.ui?.charonFerry)return charonFerryView(g,p);
  if(p.ui?.librarySite)return libraryDialogueView(g,p);
  if(p.ui?.partyTravel)return partyTravelView(g,p);
  if(p.ui?.whale)return whaleDialogueView(g,p);
  if(p.ui?.voidMoonveil)return voidMoonveilDialogueView(g,p);
  if(p.ui?.twilightMumble)return twilightMumbleView(p,null,g);
  if(p.ui?.flooInvite)return flooInviteDialogueView(g,p);
  if(expeditionLayersActive(g)&&(expeditionRoom(g,p)!==currentExpeditionRoom(g)||inTwilightReality(g,p)!==inTwilightReality(g)))
    return withExpeditionPlayer(g,p,()=>npcDialogueView(g,p));
  if(p.ui?.alienCaveVisitor)return alienCaveDialogueView(g,p);
  if(p.ui?.wardrobeLucy)return wardrobeLucyDialogueView(g,p);
  if(p.ui?.wardrobeTumnus)return wardrobeTumnusDialogueView(g,p);
  const view=ordinaryDialogueView(g,p);
  return quidditchCupReaction(p,usesTwilightMumble(g,p)?twilightMumbleView(p,view?.npc,g,view):view);
}

import {shrineVisitorDialogue,shrineVisitorAction,validShrineVisitorDialogue} from './shadow-reliquary-art.mjs';
function ordinaryDialogueView(g,p){
  if(p.ui?.shrineVisitor||['bartok','rasputin'].includes(p.ui?.npcId))return shrineVisitorDialogue(g,p);
  if(p.ui?.nothingIslandNpc)return nothingDialogueView(g,p);
  if(p.ui?.holidayNpc)return holidayDialogueView(g,p);
  if(p.ui?.shadowTracker)return shadowTrackerView(g,p);
  if(p.ui?.borginHeart)return borginDialogueView(g,p);
  if(p.ui?.flooHearth)return flooDialogueView(g,p,ALLEY_SHOP_HEARTH);
  if(p.ui?.mysteryVisitor)return mysteryDialogue(g,p);
  if(p.ui?.scoobyMystery)return scoobyMysteryDialogue(g,p);
  if(p.ui?.castleResident)return castleResidentDialogue(g,p);
  if(p.ui?.hogwartsResident)return hogwartsResidentDialogue(g,p);
  if(p.ui?.hogwartsPortrait)return hogwartsPortraitDialogue(g,p);
  if(p.ui?.geometryClass)return geometryDialogueView(g,p);
  if(p.ui?.hogwartsCrystal)return divinationCrystalDialogue(p);
  if(p.ui?.brinebell)return brinebellDialogue(g,p);
  if(p.ui?.reedwatch)return reedwatchDialogue(g,p);
  if(p.ui?.greyhavenCast)return greyhavenCastDialogue(g,p);
  if(p.ui?.lagoonMermaid)return lagoonMermaidDialogue(g,p);
  if(p.ui?.pirateCrew)return pirateCrewDialogue(g,p);
  if(p.ui?.lupin)return patronusDialogueView(g,p);
  if(p.ui?.tideglassSurveyor)return tideglassDialogueView(g,p);
  if(p.ui?.bayouGoblin)return bayouGoblinDialogueView(g,p);
  if(p.ui?.gringotts)return gringottsView(g,p);
  if(p.ui?.bankLockbox)return bankLockboxDialogue(g,p);
  if(Number.isInteger(p.ui?.museumExhibit))return museumDialogue(g,p);
  if(p.ui?.bellglassDivination)return bellglassDialogueView(g,p);
  if(p.ui?.meridianClerk)return meridianClueView(g,p);
  if(p.ui?.arenaBar)return arenaBarView(g,p);
  if(p.ui?.ashenDuelMenu)return ashenMenuView(g,p);
  if(p.ui?.hogwartsDuelMenu)return hogwartsDuelingMenuView(g,p);
  if(p.ui?.hogsmeadeNpc)return hogsmeadeDialogueView(g,p);
  if(p.ui?.hockeyCoach)return hockeyCoachDialogueView(g,p);
  if(p.ui?.trainTicketStation)return trainTicketDialogueView(g,p);
  if(p.ui?.trainConductor)return trainConductorDialogueView(g,p);
  if(p.ui?.quidditchTalk)return quidditchDialogueView(g,p);
  if(p.ui?.nocturneSpiderMerchant)return nocturneSpiderView(g,p);
  if(p.ui?.nocturneDarkWizard)return nocturneDarkWizardView(g,p);
  if(p.ui?.trainStudentGift)return trainStudentGiftView(g,p);
  if(p.ui?.alleyResident)return alleyResidentDialogueView(g,p);
  if(p.ui?.npcId==='bone_carver')return boneCarverView(g,p);
  if(p.ui?.npcId==='santa')return santaDialogueView(g,p);
  if(p.ui?.villagerId)return villagerDialogueView(g,p);
  if(p.ui?.npcId==='alan'){
    const alan=alanActor(g),following=alan?.allyMode==='follow',you=following&&alan.allyOwner===p.id;
    return {npc:alan?{...alan,name:'Alan',title:'The Wilderness Man',sprite:'alan'}:null,title:'Alan · The Wilderness Man',
      text:p.ui.node==='story'?"I've been trapped in Wildbound for years. The forest changes its paths, but I learned to listen. I can keep the monsters off this board—or walk beside you.":
        you?'I have your trail. Lead on; I will keep the creatures back.':following?'I am following another adventurer. I can take your trail instead.':'I will circle the board and keep the monsters away.',
      choices:[{label:'Follow me, Alan.',action:'alan:follow',detail:'Alan follows this player and fights nearby monsters.'},
        {label:'Keep patrolling and protect the board.',action:'alan:patrol',detail:'Alan guards the board and hunts nearby monsters.'},
        {label:'Tell me how you survived.',action:'alan:story'},
        {label:'Stay safe out there.',action:'alan:leave'}],stage:1,totalStages:1,notice:p.ui.notice||'',quest:null};
  }
  if(String(p.ui?.npcId||'').startsWith('rescue:')){
    const npc=(g.questNpcs||[]).find(n=>n.npcId===p.ui.npcId),claimed=!!npc?.rewardClaimed;
    return {npc:npc?{...npc,name:'Lost Explorer',title:'Stranded Adventurer'}:null,title:'A grateful explorer',
      text:claimed?'Thank you again. I’ll get back to the trail while it’s clear.':"You found me! I thought I was lost for good. Please, take this health potion for helping me get home.",
      choices:claimed?[{label:'Safe travels!',action:'close'}]:[{label:'Accept the explorer’s reward · Health potion',action:'rescue:claim',detail:'Adds one health potion to your backpack, or drops it beside the party if your pack is full.'},{label:'I’m glad you’re safe.',action:'close'}],
      stage:1,totalStages:1,notice:p.ui.notice||'',quest:claimed?null:{title:'Rescue reward',description:'A health potion for the road.',progress:0,target:0,reward:'potion'}};
  }
  const config=getNpcQuestConfig(),u=p.ui||{},npc=(g.questNpcs||[]).find(n=>n.npcId===u.npcId);
  const s=npcQuestState(p,config.id),stage=currentStage(p,config),a=s.active;
  const view={npc:{...npc,name:config.name,title:config.title,equipment:config.equipment,appearance:config.appearance},title:config.title,text:'',choices:[],
    stage:Math.min(s.completed.length+1,config.stages.length),totalStages:config.stages.length,notice:u.notice||'',quest:null};
  if(a){const value=progress(p,a);view.quest={title:a.contract.title,description:a.contract.description,progress:value,target:a.contract.objective.count,ready:value>=a.contract.objective.count,reward:a.reward};}
  if(u.node==='quests'){
    if(a){view.text=view.quest.ready?(a.contract.completion||'You kept your word. Let me give you something for the road.'):`${a.contract.description} Return when the work is done.`;
      view.choices=view.quest.ready?[{label:`Turn in quest · receive ${ITEMS[a.reward]?.name||a.reward}`,action:'claim',detail:'Claim your completed Keeper quest and receive the reward.'}]:[{label:'Show me the route again.',action:'route'}];
      view.choices.push({label:'Tell me about your expedition.',action:'node:'+ (config.dialogue.nodes.story?'story':config.dialogue.start)},{label:'I’ll return soon.',action:'close'});
    }else if(!stage){view.text='Every piece of this kit has a story. Now it has yours. You have earned the full Keeper set—and a friend on every road.';view.choices=[{label:'Until our next adventure.',action:'close'}];}
    else if(s.lastRewardEncounter===s.encounters){view.text='One promise at a time. Keep that piece safe. When our paths cross again, I’ll have another task for you.';view.choices=[{label:'Tell me more about yourself.',action:'node:'+(config.dialogue.nodes.story?'story':config.dialogue.start)},{label:`Safe travels, ${config.name}.`,action:'close'}];}
    else {view.title=stage.title;view.text='There is more than one way to help. Which road suits you?';view.choices=stage.branches.map((b,n)=>({label:b.label,detail:b.description,action:'offer:'+n}));view.choices.push({label:'Perhaps another time.',action:'close'});}
  }else if(u.node==='offer'&&stage&&!a){const b=stage.branches[u.offerBranch];
    if(b){view.title=b.title;view.text=b.description;view.quest={title:b.title,description:b.description,progress:0,target:b.objective.count,ready:false,reward:stage.reward};view.choices=[{label:'I accept. You have my word.',action:'accept'},{label:'Tell me about the other path.',action:'node:quests'},{label:'I’m not ready yet.',action:'close'}];}
  }else {const node=config.dialogue.nodes[u.node]?u.node:config.dialogue.start,def=config.dialogue.nodes[node];view.text=def?.text||config.greeting;view.choices=choicesForNode(config,node);
    if(view.quest?.ready&&!view.choices.some(c=>c.action==='claim'))view.choices.unshift({label:`Turn in completed quest · receive ${ITEMS[a.reward]?.name||a.reward}`,action:'claim',detail:'Claim your completed Keeper quest and receive the reward.'});
  }
  if(!view.choices.length)view.choices=[{label:'Goodbye.',action:'close'}];
  return view;
}
function validTalk(g,p){const u=p.ui,npc=u?.npcId==='alan'?alanActor(g):(g.questNpcs||[]).find(n=>n.npcId===u?.npcId);return u?.shop==='npc-dialogue'&&u.ownerDevice===p.device&&g.players.filter(q=>q.device===p.device).length===1&&npc&&!npc.imperio&&!(npc.kind==='alan'&&npc.dialogueResolved)&&!npc.fled&&!p.room&&p.hp>0&&distance(npc,p)<=110;}
import {dialogueChoice} from './dialogue-mouth.mjs';
export function npcDialogueAction(g,p,action){
  if(p.ui?.boardDisplacementTutorial)return dismissBoardDisplacementTutorial(g,p,action);
  if(p.ui?.mapleChess)return mapleChessDialogueAction(g,p,action);
  if(p.ui?.mapleLemonade)return lemonadeDialogueAction(g,p,action);
  if(p.ui?.mapleResident)return mapleResidentDialogueAction(g,p,action);
  if(p.ui?.arcadeFelix){dialogueChoice(p,action);return arcadeFelixDialogueAction(g,p,action);}
  if(p.ui?.iriDream)return withExpeditionPlayer(g,p,()=>iriDreamDialogueAction(g,p,action));
  if(p.ui?.arcadePrizeBooth){if(['close','use','choice:0'].includes(action)){p.ui=null;p.consumeInput=true;}return true;}
  if(p.ui?.cemeteryResident)return cemeteryDialogueAction(g,p,action);
  if(p.ui?.charonFerry)return charonFerryAction(g,p,action);
  if(p.ui?.librarySite)return libraryDialogueAction(g,p,action);
  if(p.ui?.partyTravel)return partyTravelAction(g,p,action);
  if(p.ui?.whale)return whaleDialogueAction(g,p,action);
  dialogueChoice(p,action);
  if(p.ui?.voidMoonveil)return voidMoonveilDialogueAction(g,p,action);
  if(action==='quidditch-cup:reaction'){p.ui.quidditchCupReaction=true;p.ui.notice='';return true;}
  if(action==='quidditch-cup:reaction-back'){delete p.ui.quidditchCupReaction;p.ui.index=0;return true;}
  if(twilightMumbleAction(g,p,action))return true;
  if(p.ui?.shop==='npc-dialogue'&&p.ui.flooInvite)return flooInviteDialogueAction(g,p,action);
  if(p.ui?.shop==='npc-dialogue'&&expeditionRoom(g,p)!==currentExpeditionRoom(g))
    return withExpeditionPlayer(g,p,()=>npcDialogueAction(g,p,action));
  if(p.ui?.alienCaveVisitor)return alienCaveDialogueAction(g,p,action);
  if(p.ui?.wardrobeLucy)return wardrobeLucyDialogueAction(g,p,action);
  if(p.ui?.wardrobeTumnus)return wardrobeTumnusDialogueAction(g,p,action);
  if(villagerDialogueAction(g,p,action))return true;
  const u=p.ui;if(u?.shop!=='npc-dialogue')return false;
  if(u.shrineVisitor||['bartok','rasputin'].includes(u.npcId))return shrineVisitorAction(g,p,action);
  if(u.nothingIslandNpc)return nothingDialogueAction(g,p,action,give);
  if(u.holidayNpc)return holidayDialogueAction(g,p,action);
  if(u.shadowTracker)return shadowTrackerAction(g,p,action);
  if(u.borginHeart)return borginDialogueAction(g,p,action);
  if(u.flooHearth)return flooDialogueAction(g,p,ALLEY_SHOP_HEARTH,action);
  if(u.mysteryVisitor)return mysteryDialogueAction(g,p,action);
  if(u.scoobyMystery)return scoobyMysteryAction(g,p,action);
  if(u.castleResident)return castleResidentDialogueAction(g,p,action);
  if(u.hogwartsResident)return hogwartsResidentDialogueAction(g,p,action);
  if(u.hogwartsPortrait)return hogwartsPortraitDialogueAction(g,p,action);
  if(u.geometryClass){dialogueChoice(p,action);return geometryDialogueAction(g,p,action);}
  if(u.hogwartsCrystal)return divinationCrystalAction(g,p,action);
  if(u.brinebell)return brinebellDialogueAction(g,p,action);
  if(u.reedwatch)return reedwatchDialogueAction(g,p,action);
  if(u.greyhavenCast)return greyhavenCastDialogueAction(g,p,action);
  if(u.lagoonMermaid)return lagoonMermaidDialogueAction(g,p,action);
  if(u.pirateCrew)return pirateCrewDialogueAction(g,p,action);
  if(u.lupin)return patronusDialogueAction(g,p,action);
  if(u.tideglassSurveyor)return tideglassDialogueAction(g,p,action);
  if(u.bayouGoblin)return bayouGoblinDialogueAction(g,p,action);
  if(u.bellglassDivination)return bellglassDialogueAction(g,p,action);
  if(u.hockeyCoach)return hockeyCoachDialogueAction(g,p,action);
  if(u.trainTicketStation)return trainTicketDialogueAction(g,p,action);
  if(u.trainConductor)return trainConductorDialogueAction(g,p,action);
  if(u.hogsmeadeNpc)return hogsmeadeDialogueAction(g,p,action,give);
  if(u.arenaBar)return arenaBarAction(g,p,action,give);
  if(u.ashenDuelMenu)return ashenMenuAction(g,p,action);
  if(u.hogwartsDuelMenu)return hogwartsDuelingMenuAction(g,p,action);
  if(u.meridianClerk)return meridianClueAction(g,p,action);
  if(u.gringotts)return gringottsAction(g,p,action,take,give);
  if(u.bankLockbox)return bankLockboxAction(g,p,action);
  if(Number.isInteger(u.museumExhibit))return museumAction(g,p,action,{give,take,refreshVitals});
  if(u.quidditchTalk)return quidditchDialogueAction(g,p,action);
  if(u.nocturneSpiderMerchant)return nocturneSpiderAction(g,p,action);
  if(u.nocturneDarkWizard)return nocturneDarkWizardAction(g,p,action);
  if(u.trainStudentGift)return trainStudentGiftAction(g,p,action);
  if(u.alleyResident)return alleyResidentDialogueAction(g,p,action);
  if(!validTalk(g,p)){p.ui=null;p.consumeInput=true;return true;}
  if(u.npcId==='bone_carver')return boneCarverAction(g,p,action);
  if(u.npcId==='santa')return santaDialogueAction(g,p,action);
  if(u.npcId==='alan'){
    const view=npcDialogueView(g,p),alan=alanActor(g);
    if(['next','prev','down','up'].includes(action)){u.index=(Math.max(0,u.index||0)+(['next','down'].includes(action)?1:-1)+view.choices.length)%view.choices.length;return true;}
    if(action==='use')action=view.choices[u.index||0]?.action;
    if(action?.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
    if(action==='alan:follow'){alan.allyMode='follow';alan.allyOwner=p.id;alan.dialogueResolved=true;g.message?.(`Alan is following ${p.name}.`);p.ui=null;p.consumeInput=true;g.persist?.();}
    else if(action==='alan:patrol'){alan.allyMode='patrol';alan.allyOwner=null;alan.dialogueResolved=true;g.message?.('Alan is patrolling the board.');p.ui=null;p.consumeInput=true;g.persist?.();}
    else if(action==='alan:story'){u.node='story';u.notice='';}
    else if(action==='alan:leave'){alan.dialogueResolved=true;p.ui=null;p.consumeInput=true;g.persist?.();}
    else if(action==='close'){p.ui=null;p.consumeInput=true;}
    u.index=0;return true;
  }
  if(String(u.npcId||'').startsWith('rescue:')){
    const npc=(g.questNpcs||[]).find(n=>n.npcId===u.npcId);
    const view=npcDialogueView(g,p);
    if(['next','prev','down','up'].includes(action)){u.index=(Math.max(0,u.index||0)+(['next','down'].includes(action)?1:-1)+view.choices.length)%view.choices.length;return true;}
    if(action==='use')action=view.choices[u.index||0]?.action;
    if(action?.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
    if(action==='rescue:claim'&&!npc.rewardClaimed){
      const reward=npc.rescueReward||'potion',inventory=p.inventory||(p.inventory=[]);
      if(give(inventory,reward,1,32)){u.notice=`Health potion added to ${p.name}’s backpack.`;}
      else {g.dropLoot?.(p.x+18,p.y+8,reward,1,'Explorer’s thanks',true);u.notice='Your backpack is full. The health potion was dropped beside the party.';}
      npc.rewardClaimed=true;npc.fleeAfterDialogue=true;u.node='rescue-thanks';u.index=0;g.onSound?.('loot',p);g.persist?.();return true;
    }
    if(action==='close'){
      if(npc?.rescueReady)npc.fleeing=true;
      p.ui=null;p.consumeInput=true;return true;
    }
    return true;
  }
  const config=getNpcQuestConfig(),s=npcQuestState(p,config.id),view=npcDialogueView(g,p),npc=(g.questNpcs||[]).find(n=>n.npcId===u.npcId);
  if(['next','prev','down','up'].includes(action)){u.index=(Math.max(0,u.index||0)+(['next','down'].includes(action)?1:-1)+view.choices.length)%view.choices.length;return true;}
  if(action==='use')action=view.choices[u.index||0]?.action;
  if(action==='turnIn')action='claim';
  if(action?.startsWith('choice:'))action=view.choices[Number(action.slice(7))]?.action;
  if(!view.choices.some(c=>c.action===action&&!c.disabled))return true;
  if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
  if(action.startsWith('node:')){u.node=action.slice(5);u.index=0;delete u.notice;}
  else if(action.startsWith('offer:')){u.offerBranch=Number(action.slice(6));u.node='offer';u.index=0;}
  else if(action==='accept'){
    const stage=currentStage(p,config),branch=stage?.branches[u.offerBranch];if(!branch||s.active||s.lastRewardEncounter===s.encounters)return true;
    if(!ITEMS[stage.reward]){u.notice='This quest reward is not configured yet.';return true;}
    s.active={stageId:stage.id,branchId:branch.id,contract:clone(branch),reward:stage.reward,progress:0,acceptedAt:g.time||0};
    establishObjective(g,p,npc);u.node='quests';u.index=0;u.notice='Quest accepted. Your choice is recorded in your character journal.';g.message?.(`${p.name}: ${branch.title} accepted.`);g.onSound?.('questAccept',p);g.persist?.();
  }else if(action==='claim'){
    const a=s.active;if(!a||progress(p,a)<a.contract.objective.count||s.completed.some(c=>c.stageId===a.stageId))return true;
    if(!ITEMS[a.reward]){u.notice='The saved reward item is unavailable. Progress has been kept.';return true;}
    let slot=p.inventory.findIndex(i=>!i);if(slot<0&&p.inventory.length>=32){u.notice='Free one backpack slot. Your reward will stay with me.';return true;}if(slot<0)slot=p.inventory.length;
    if(a.contract.objective.type==='collect'){let left=a.contract.objective.count;for(let n=0;n<p.inventory.length&&left>0;n++){const item=p.inventory[n];if(item?.type!==a.contract.objective.item)continue;const take=Math.min(left,item.qty||1);left-=take;item.qty=(item.qty||1)-take;if(item.qty<=0)p.inventory[n]=null;}}
    emitGameplayFx(g,'quest',p,{targetId:p.id});
    p.inventory[slot]={type:a.reward,qty:1};s.completed.push({stageId:a.stageId,branchId:a.branchId,reward:a.reward});s.lastRewardEncounter=s.encounters;s.active=null;
    u.node='quests';u.index=0;u.notice=`${ITEMS[a.reward].name} received. We’ll continue when our paths cross again.`;g.onSound?.('questUpdate',p);g.onSound?.('loot',p);g.persist?.();
  }else if(action==='route'){if(s.active?.target)g.reveal={...s.active.target,life:6};u.notice=s.active?.contract.objective.type==='collect'?'Gather the supplies listed in your quest, then bring them back.':'Follow the teal quest marker. Your party can help with this task.';}
  return true;
}
export function recordNpcQuestKill(g,e){
  if(e.faction==='ally'||e.faction==='neutral'||e.questCounted)return;
  let changed=false;
  for(const p of g.players){const config=getNpcQuestConfig(),s=p.npcQuests?.[config.id],a=s?.active;
    if(!a||a.contract.objective.type!=='defeat'||a.contract.objective.kind!==e.kind)continue;
    const credit=e.questOwner===key(p)&&e.questStage===a.stageId||g.players.some(q=>q.id===e.killedBy);
    if(credit&&a.progress<a.contract.objective.count){a.progress++;changed=true;g.uiRevision=(g.uiRevision||0)+1;if(a.progress===a.contract.objective.count)g.message?.(`${p.name}: ${a.contract.title} complete. Return to ${config.name}.`);}
  }
  e.questCounted=true;
  if(changed)g.persist?.();
}
export function tickNpcQuests(g,dt){
  if(g.phase!=='play')return;
  for(const npc of g.questNpcs||[]){
    if(npc.imperio)continue;
    if(npc.boneCarver){tickBoneCarver(g,npc,dt);continue;}
    const talk=g.players.find(p=>p.ui?.shop==='npc-dialogue'&&p.ui.npcId===npc.npcId);
    if(npc.rescueExplorer){
      if(talk){npc.moving=false;const d=distance(talk,npc)||1;npc.faceX=(talk.x-npc.x)/d;npc.faceY=(talk.y-npc.y)/d;continue;}
      if(npc.rescueReady&&!npc.fleeing)npc.moving=false;
      if(npc.fleeing){
        npc.fleeElapsed=(npc.fleeElapsed||0)+dt;npc.moving=true;
        const group=(g.players||[]).filter(p=>p.hp>0&&!p.room),nearest=group.sort((a,b)=>distance(a,npc)-distance(b,npc))[0];
        if(nearest){let dx=npc.x-nearest.x,dy=npc.y-nearest.y,d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
          const beforeX=npc.x,beforeY=npc.y;g.moveActor?.(npc,dx*82*dt,dy*82*dt);
          if(Math.hypot(npc.x-beforeX,npc.y-beforeY)<.1){for(const angle of [1.1,-1.1,2.2,-2.2,Math.PI]){const a=Math.atan2(dy,dx)+angle,x=Math.cos(a)*82*dt,y=Math.sin(a)*82*dt;if(g.moveActor?.(npc,x,y)>.01)break;}}
          npc.faceX=dx;npc.faceY=dy;npc.step=(npc.step||0)+82*dt;
          if(group.every(p=>distance(p,npc)>520)&&npc.fleeElapsed>1.5)npc.fled=true;
        }else if(npc.fleeElapsed>2)npc.fled=true;
      }else npc.moving=false;
      continue;
    }
    npc.moving=false;if(talk){const d=distance(talk,npc)||1;npc.faceX=(talk.x-npc.x)/d;npc.faceY=(talk.y-npc.y)/d;}
  }
  g.questNpcs=(g.questNpcs||[]).filter(n=>!n.fled);
  for(const p of g.players){if(p.ui?.shop==='npc-dialogue'&&!p.ui.villagerId&&!p.ui.partyTravel){
    const u=p.ui,valid=u.hogsmeadeNpc?validHogsmeadeDialogue:u.mapleChess?validMapleChessTalk:u.mapleLemonade?validLemonadeTalk:u.mapleResident?validMapleResidentTalk:u.cemeteryResident?validCemeteryDialogue:(u.shrineVisitor||['bartok','rasputin'].includes(u.npcId))?validShrineVisitorDialogue:u.shadowTracker?validShadowTrackerDialogue:u.borginHeart?validBorginDialogue:u.lupin?lupinDialogueNpc:u.nocturneDarkWizard?validNocturneDarkWizardTalk:u.nocturneSpiderMerchant?validNocturneSpiderTalk:validTalk;
    if(!valid(g,p))p.ui=null;
  }
    for(const state of Object.values(p.npcQuests||{})){
      // Companion preferences also live in npcQuests and can have an active flag.
      const quest=state?.active,objective=quest?.contract?.objective;
      if(objective?.type!=='visit'||p.hp<=0||p.room)continue;
      if(quest.world===scene(g)&&quest.target&&distance(p,quest.target)<36&&quest.progress<objective.count){
        quest.progress=objective.count;
        g.message?.(`${p.name}: route surveyed. Return to the wayfarer.`);
        g.persist?.();
      }
    }
  }
  g.questSpawnTimer=(g.questSpawnTimer||0)-dt;
  if(g.questSpawnTimer<=0){g.questSpawnTimer=1;for(const npc of g.questNpcs||[])for(const p of g.players)if(p.npcQuests?.[npc.npcId]?.active)establishObjective(g,p,npc);}
}
export function drawQuestNpc(c,g,npc,animator){
  const paint=actor=>drawWaterActor(c,g,actor,48,pose=>animator.draw(c,pose,g.time,48));
  if(npc.shadowTracker){
    paint(npc);
    c.save();c.textAlign='center';c.font='bold 10px sans-serif';c.fillStyle='#d5c8ed';c.fillText(npc.name,npc.x,npc.y-51);
    if(g.players.some(p=>p.hp>0&&!p.room&&!p.ui&&distance(npc,p)<=64)){
      c.font='9px sans-serif';c.fillStyle='#efd5a1';c.fillText('Interact · Talk',npc.x,npc.y+17);
    }
    c.restore();return;
  }
  if(npc.boneCarver){drawBoneCarver(c,g,npc,animator);return;}
  if(npc.santa){drawSanta(c,g,npc,animator);return;}
  if(npc.rescueExplorer){
    const actor={...npc,sprite:'player',equipment:npc.equipment||{},appearance:npc.appearance||DEFAULT_APPEARANCE,
      animationAction:npc.rescueReady?(npc.moving?'run':'idle'):npc.animationAction};
    paint(actor);
    c.save();c.textAlign='center';c.font='bold 10px sans-serif';c.fillStyle=npc.rescueReady?'#b6e8d6':'#e8d2a0';c.fillText(npc.rescueReady?'Explorer · Safe': 'Lost Explorer',npc.x,npc.y-46);
    if(npc.rescueReady){c.font='9px sans-serif';c.fillStyle='#efd5a1';c.fillText('Interact · Thank',npc.x,npc.y+18);c.fillStyle='#ead090';c.fillRect(npc.x-1,npc.y-59,3,7);c.fillRect(npc.x-1,npc.y-49,3,2);}
    c.restore();return;
  }
  const config=getNpcQuestConfig();paint({...npc,sprite:'player',equipment:config.equipment,appearance:config.appearance});
  c.save();c.textAlign='center';c.font='bold 10px sans-serif';c.fillStyle='#b6e8d6';c.fillText(config.name,npc.x,npc.y-94);
  c.font='9px sans-serif';c.fillStyle='#efd5a1';c.fillText(npc.talked?'Talked to':'Interact · Talk',npc.x,npc.y+18);c.fillStyle='#ead090';c.fillRect(npc.x-1,npc.y-110,3,7);c.fillRect(npc.x-1,npc.y-100,3,2);c.restore();
}
export function drawNpcQuestMarkers(c,g,visible=()=>true){
  c.save();for(const p of g.players){const s=p.npcQuests?.[getNpcQuestConfig().id],a=s?.active;if(!a?.target||a.world!==g.questSceneToken||a.contract.objective.type==='collect'||!visible(a.target))continue;
    const t=a.target;c.strokeStyle='#79d9c0';c.lineWidth=2;c.beginPath();c.ellipse(t.x,t.y,24,12,0,0,Math.PI*2);c.stroke();c.fillStyle='#d5f5df';c.textAlign='center';c.font='9px sans-serif';c.fillText(`${p.name} · ${a.contract.title}`,t.x,t.y-27);
  }c.restore();
}

// Only quest-exclusive possessions travel with the contract. Other world-local
// supplies, HP and positions retain the existing house-world snapshot rules.
export function preserveQuestGear(source,target){
  const special=i=>!!ITEMS[typeof i==='string'?i:i?.type]?.questReward;
  const lists=p=>({pack:p.inventory,...Object.fromEntries((p.chests||[]).map((a,i)=>['chest:'+i,a])),starter:p.starterChest,robot:p.robotStock,overflow:p.field?.overflow});
  const old=Object.fromEntries(Object.entries(lists(source)).map(([k,a])=>[k,Array.isArray(a)?a.map(i=>special(i)?clone(i):null):null]));
  target.field||={};target.field.overflow||=[];target.inventory||=[];
  const push=item=>{const index=target.inventory.findIndex(i=>!i);if(index>=0)target.inventory[index]=item;else if(target.inventory.length<24)target.inventory.push(item);else target.field.overflow.push(item);};
  for(const a of Object.values(lists(target)))if(Array.isArray(a))for(let i=0;i<a.length;i++)if(special(a[i]))a[i]=null;
  const destinations=lists(target);
  for(const [k,items]of Object.entries(old))for(let i=0;i<(items?.length||0);i++){const item=items[i];if(!item)continue;const a=destinations[k];if(Array.isArray(a)&&!a[i])a[i]=item;else push(item);}
  target.equipment||={};target.equipmentSockets||={};
  for(const slot of Object.keys(target.equipment))if(special(target.equipment[slot])){target.equipment[slot]=null;delete target.equipmentSockets[slot];}
  for(const [slot,id]of Object.entries(source.equipment||{}))if(special(id)){
    if(target.equipment[slot])push({type:target.equipment[slot],qty:1,...(target.equipmentSockets[slot]?.length?{sockets:clone(target.equipmentSockets[slot])}:{})});
    target.equipment[slot]=id;target.equipmentSockets[slot]=clone(source.equipmentSockets?.[slot]||[]);
  }
}
