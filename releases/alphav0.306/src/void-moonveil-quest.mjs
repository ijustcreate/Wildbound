import {summonedSlotOccupied} from './pet-limits.mjs';
import {FOSSIL_HOLLOW,NOSE,CAMP,hollowArtSubjects,drawHollowArt,insideRibs} from './fossil-hollow-art.mjs';
import {drawCampsite,campsiteSubjects,campsitePrompt,interactCampsite} from './wild-campsite.mjs';
import {expeditionReality as inTwilightReality,expeditionRoom} from './expedition-player-layers.mjs';
import {ITEMS,give,take} from './items.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {fossilButterflySubjects,drawFossilButterfly} from './fossil-hollow-wildlife.mjs';
export {FOSSIL_HOLLOW};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const state=t=>t.voidMoonveilQuest??={stage:'unmet',awakened:false,fossilLit:false};
const surface=(g,p)=>g.trainTest?.design?.wildLands&&!expeditionRoom(g,p)&&!p.room&&!p.trainRide&&p.hp>0;
const camp=t=>t.fossilCamp??={...CAMP,fireUntil:0};
export function hollowCampPrompt(g,p){
 return surface(g,p)&&!inTwilightReality(g,p)?campsitePrompt(g,p,camp(g.trainTest),g.trainTest.time):'';
}
export function tendHollowCamp(g,p){
 return !!hollowCampPrompt(g,p)&&interactCampsite(g,p,camp(g.trainTest),g.trainTest.time);
}
export function drawFossilHollowGround(c,b){
 const {x,y}=FOSSIL_HOLLOW;
 if(x<b.left-500||x>b.right+500||y<b.top-360||y>b.bottom+360)return;
 c.save();c.translate(x,y);
 for(let i=0;i<175;i++){
  const dx=(i*137%747)-373,dy=(i*59%491)-245;
  if((dx/370)**2+(dy/235)**2>1)continue;
  c.fillStyle=['#8d825d32','#a6a27c3b','#484d493b','#c7bc8d57'][i%4];
  c.fillRect(dx,dy,5+(i*3)%18,3+i%4);
 }
 // Sandstone chips and tufts catch the light along the lip of the hollow.
 for(let i=0;i<68;i++){
  const a=i*2.39996, r=.68+.3*((i*13)%17)/17;
  const dx=Math.round(Math.cos(a)*345*r),dy=Math.round(Math.sin(a)*210*r);
  c.fillStyle='#474d3f';c.fillRect(dx,dy,5+i%8,4+i%3);
  c.fillStyle=i%4?'#a7a17c':'#d7c69d';c.fillRect(dx+1,dy-1,4+i%6,2);
  c.fillStyle='#707e4f';c.fillRect(dx-3,dy-4,2,6);c.fillRect(dx-6,dy-3,2,3);
 }
 c.restore();
}
// A broken tree line leaves the southeast approach and the rib opening visible.
const hollowBorder=[
 [-364,-95,82],[-312,-177,77],[-231,-208,122],[-40,-221,87],[70,-236,112],
 [192,-192,68],[320,-145,94],[379,-70,71],[-379,43,66],[-395,110,76],
 [-331,239,56],[365,200,55],[294,248,64]
].map(([dx,dy,size],i)=>{
 const x=FOSSIL_HOLLOW.x+dx,rootY=FOSSIL_HOLLOW.y+dy;
 const tree={id:'fossil-tree-'+i,kind:'tree',x,y:rootY-size*.35,rootY,size,seed:157+i*13,_biome:'forest',procedural:true};
 return {tree,depth:rootY};
});
export function fossilHollowSubjects(g,b,view,viewers,dt){
 const {x,y}=FOSSIL_HOLLOW,t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview||x<b.left-440||x>b.right+440||y<b.top-300||y>b.bottom+300)return [];
 const living=!!t.activeTwilightReality;
 const target=living?g.players.filter(p=>surface(g,p)&&inTwilightReality(g,p)).sort((a,b)=>distance(a,NOSE)-distance(b,NOSE))[0]:null;
 const parts=hollowArtSubjects(living,state(t),t.time,target,view,viewers,dt);
 if(!living){parts.push(...campsiteSubjects(camp(t)).map(subject=>({...subject,part:'camp',fossilHollow:true})));parts.push(...fossilButterflySubjects(g,b,t.time));}
 return [...hollowBorder,...parts];
}
export function drawFossilHollow(c,g,time,subject){
 const t=g.trainTest;
 if(subject.part==='butterfly'){drawFossilButterfly(c,subject);return;}
 if(subject.part==='camp'){drawCampsite(c,camp(t),time,g,false,subject.campPart,subject.index);return;}
 drawHollowArt(c,subject,time);
}
export function voidMoonveilPrompt(g,p){
 if(!surface(g,p)||!inTwilightReality(g,p)||distance(p,NOSE)>68)return '';
 return actionInputLabel(g,p,'interact')+(state(g.trainTest).awakened?' · TALK TO MOONVEIL':' · BOOP ITS BIG NOSE');
}
export function openVoidMoonveil(g,p){
 if(p.ui||!voidMoonveilPrompt(g,p))return false;
 const t=g.trainTest,q=state(t);
 if(!q.awakened){q.wakeAt=t.time;q.awakened=true;}
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,voidMoonveil:true,node:'greeting',index:0};
 p.consumeInput=true;p.interactUsed=true;p.charge=0;p.moving=false;g.onSound?.('ui',p);g.persist?.();return true;
}

export function voidMoonveilDialogueView(g,p){
 const q=state(g.trainTest),hasShard=(p.inventory||[]).some(i=>i?.type==='void_moonshard'&&(i.qty||1)>0);
 const choices=[];let text;
 if(p.ui.node==='heartbeat'){
  text='You rest your cheek against the giant. Between two slow heartbeats you hear rain falling through an empty ribcage, an ocean away. Your strength returns.';
  choices.push({label:'Lift my head.',action:'void:repeat'},{label:'Goodnight.',action:'close'});
 }else if(p.ui.node==='story'){
  text='“In your world I am only the enormous bones around you. Here, on the other side, I still breathe. My little one was pulled away when the dark flame rose from Moonveil Circle. The bones can hold the door open if the Cinder Wraith is defeated in their ribcage.”';
  choices.push({label:'I understand. Tell me the steps again.',action:'void:repeat'},{label:'I will return later.',action:'close'});
 }else if(q.stage==='unmet'){
  text='A huge nose twitches beneath your hand. Turquoise eyes open and follow you. “You found me in the quiet side of my own bones. My small self is lost between realities. The Moonveil stones can call it home again.”';
  choices.push({label:'Tell me what to do.',action:'void:quest',detail:'The tiny familiar is trapped in the Cinder Wraith’s dark flame.'},{label:'Why do you look like the bones in the other world?',action:'void:story'},{label:'I will think about it.',action:'close'});
 }else if(q.stage==='hunt'){
  text='“At Moonveil Circle, lay my small self to rest by ending its life. The Cinder Wraith will rise from the stones. Lead it all the way to my skeleton here, inside the ribcage, and defeat it there. Bring me the shard it leaves.”';
  choices.push({label:'I will bring the Wraith to the ribcage.',action:'void:repeat'},{label:'Tell me why the bones answer in the Void.',action:'void:story'},{label:'Rest now. I will return.',action:'close'});
 }else if(q.stage==='waiting_wraith'){
  text='“That smoke has your scent. Lead it north, across the water to Northwind Harbor. Draw its heart between my ribs at Fossil Hollow before you strike the last blow.”';
  choices.push({label:'I will lead it to your bones.',action:'close'});
 }else if(q.stage==='return'&&!hasShard){
  text='“I felt the light. Look between my ribs in daylight. Pick up the shard where the Wraith fell and bring it to my nose.”';
  choices.push({label:'I will fetch the shard.',action:'close'});
 }else if(q.stage==='return'&&hasShard){
  text='The giant lowers its nose to the shard. “That is the piece of shadow that kept my little one from crossing over. You have brought it all the way home.”';
  choices.push({label:'Return the shard and meet your little one.',action:'void:reward',detail:`Receive the ${ITEMS.void_crystal.name} to summon the Moonveil Kit.`},{label:'I will keep it a little longer.',action:'close'});
 }else if(q.stage==='done'){
  text='“My little one will travel beside you now. The crystal will call it whenever you need a friend.”';
  choices.push({label:'Tell me about the bones.',action:'void:story'},{label:'Goodbye, old friend.',action:'close'});
 }else{
  text='“Moonveil Circle first. Wake the Wraith there, lead it to my empty ribcage in the other reality, then bring back the shard.”';
  choices.push({label:'I understand.',action:'void:repeat'},{label:'Goodbye.',action:'close'});
 }
 if(!['heartbeat','story'].includes(p.ui.node))choices.splice(-1,0,{label:'Rest against the giant and listen to its heartbeat.',action:'void:rest'});
 return {npc:{name:'The Moonveil Familiar',title:'The sleeping giant',kind:'graveyard_cat',runeboundCat:true},title:'A nose in the bones',text,choices,quest:q.stage==='done'||p.ui.node==='heartbeat'?null:{title:'Bring the little one home',description:q.stage==='unmet'?'Ask the giant what happened.':'Lure the Cinder Wraith from Moonveil Circle to the giant skeleton in the ordinary world.',progress:q.stage==='return'||q.stage==='done'?1:0,target:1,ready:q.stage==='return'&&hasShard,reward:ITEMS.void_crystal.name},stage:1,totalStages:1};
}

export function voidMoonveilDialogueAction(g,p,action){
 if(!p.ui?.voidMoonveil)return false;
 const q=state(g.trainTest);
 const choices=voidMoonveilDialogueView(g,p).choices;
 if(['down','next','up','prev'].includes(action)){
  p.ui.index=((p.ui.index||0)+(['down','next'].includes(action)?1:-1)+choices.length)%choices.length;
  return true;
 }
 if(action==='use')action=choices[p.ui.index||0]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action!=='close'&&!choices.some(choice=>choice.action===action))return true;
 p.ui.index=0;p.ui.notice='';
 if(action==='void:quest'){q.stage='hunt';q.rearm=true;p.ui.node='offer';p.ui.notice='Quest accepted. The Cinder Wraith must die inside the great ribcage in the ordinary world.';g.persist?.();return true;}
 if(action==='void:rest'){p.hp=p.maxHp;p.ui.node='heartbeat';g.onSound?.('magic',p);g.persist?.();return true;}
 if(action==='void:story'){p.ui.node='story';p.ui.notice='“The bones are one shape. Here in the Void, I am that shape awake. My child was torn away when darkness took my other self.”';return true;}
 if(action==='void:repeat'){p.ui.node='offer';return true;}
 if(action==='void:reward'){
  if(q.stage!=='return'||!take(p.inventory,'void_moonshard')){p.ui.notice='Bring the Cinder Shard from inside my other self’s ribcage.';return true;}
  if(!give(p.inventory,'void_crystal',1)){give(p.inventory,'void_moonshard',1);p.ui.notice=`Make room in your backpack for the ${ITEMS.void_crystal.name}.`;return true;}
  q.stage='done';p.ui.node='done';p.ui.notice=`The kit curls into the ${ITEMS.void_crystal.name}. It is yours.`;g.persist?.();return true;
 }
 if(action==='close'||action==='use'){p.ui=null;p.consumeInput=true;return true;}
 return true;
}

export function voidMoonveilKill(g,actor){
 const t=g.trainTest;
 if(!t?.design?.wildLands||t.activeTwilightReality||t.design.activeRoom)return;
 const q=state(t);
 if(q.stage==='hunt'&&actor.runeboundCat&&actor.id===t.moonveilSanctuary?.catId){
  q.stage='waiting_wraith';q.rearm=false;g.persist?.();return;
 }
 if(q.stage!=='waiting_wraith'||actor.smokeMonsterSource!=='sanctuary'||actor.smokeMonsterRole!=='core')return;
 if(!insideRibs(actor)){
  q.stage='hunt';q.rearm=true;
  g.message?.('The shadow slips away. Return to Moonveil Circle to call it again.');
 }else{
  q.fossilLit=true;q.stage='return';
  g.dropLoot(actor.x,actor.y,'void_moonshard',1,'Moonveil ribcage',true);
  g.message?.('Light runs along the ribs. A shard rests where the shadow fell.');g.onSound?.('magic',actor);
 }
 g.persist?.();
}
export function useVoidCrystal(g,p){
 if(p.hunterPet){if(p.hunterPet.voidFamiliar){p.hunterPet=null;g.message?.('The young Moonveil Cat returns to its crystal.');g.persist?.();return true;}return false;}
 if(summonedSlotOccupied(g,p))return false;
 const pet={id:g.nextId++,kind:'graveyard_cat',runeboundCat:true,voidFamiliar:true,name:'Moonveil Kit',owner:p.id,ownerProfileId:p.profileId,
  x:p.x-24,y:p.y+24,hp:90,maxHp:90,speed:128,damage:14,state:'idle',faction:'ally',hunterPet:true,moving:false,step:0,faceX:p.faceX||0,faceY:p.faceY||1,cooldown:0,equipment:{},inventory:[]};
 p.hunterPet=pet;g.message?.(`The ${ITEMS.void_crystal.name} opens. Your Moonveil Kit follows you.`);g.onSound?.('magic',p);g.persist?.();return true;
}


