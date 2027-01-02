// Sedge & Salve story shared between expedition realities, but conversations
// and visual light are scoped to the active player and camera. No general
// Void NPC, enemy or consumption rule is changed.
import {lanternGrowthScale,lanternLightRadius} from './lantern-growth.mjs';
import {redwoodLanternLift} from './redwood-lighting.mjs';
import {discoverFloo} from './floo-knowledge.mjs';
import {brinebellBuildings,IRI_TWILIGHT_HEARTH_ID} from './brinebell-layout.mjs';
import {BRINEBELL_CAST} from './brinebell-data.mjs';
import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {submergedEquipment} from './swim-equipment.mjs';
export const DREAMEMBER_LANTERN='dreamember_lantern';
export const DREAMEMBER_RADIUS=150;
export const dreamemberLightRadius=p=>lanternLightRadius(p,DREAMEMBER_RADIUS,'dreamember_lantern');
export function dreamemberLanternSource(p){return {kind:'lantern',x:p.x,y:p.y-15*lanternGrowthScale(p)-(p.jumpHeight||0)-(p.groundHeight||0)-redwoodLanternLift(p),groundX:p.x,groundY:p.y,radius:dreamemberLightRadius(p),owner:p.id};}
export const IRI_PRIMARY='brinebell_iri';
export const IRI_DOUBLE='brinebell_iri_dream';
const ordinarySpec=()=>BRINEBELL_CAST.find(s=>s.id===IRI_PRIMARY);
const validWorld=g=>!!g.trainTest?.design?.wildLands&&!g.trainTest.design.activeRoom;
const within=(f,x,y,pad=0)=>x>f.x+pad&&x<f.x+f.w-pad&&y>f.y+pad&&y<f.y+f.h-pad;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export const iriDreamDiscovered=g=>g.trainTest?.brinebell?.iriDream?.discovered===true;
export function iriDreamGeometry(g){
 if(!validWorld(g))return null;
 const house=brinebellBuildings(g.trainTest.design).find(h=>h.key==='herbs');if(!house)return null;
 const floor=house.floors[0],x=floor.x+floor.w*.60,y=floor.y+floor.h*.47;
 return {house,floor,candle:{x,y},primary:{x:x-28,y:y+12},alternate:{x:x+28,y:y+12},radius:Math.hypot(floor.w*.61,floor.h*.56)+18};
}
export function inIriHouse(g,p,geometry=iriDreamGeometry(g)){
 return !!geometry&&!!p&&!p.room&&!expeditionRoom(g,p)&&geometry.house.floors.some(f=>within(f,p.x,p.y,3));
}
export function iriDreamVisible(g,party=g.players||[],geometry=iriDreamGeometry(g)){
 return !!geometry&&(iriDreamDiscovered(g)||party.some(p=>expeditionReality(g,p)))&&party.some(p=>inIriHouse(g,p,geometry));
}
export function tickIriDream(g,state){
 if(!validWorld(g))return false;
 const geometry=iriDreamGeometry(g);
 const visitors=(g.players||[]).filter(p=>p.hp>0&&!p.trainRide&&!p.vehicleId&&!p.broomMount&&!p.wingHover&&expeditionReality(g,p)&&inIriHouse(g,p,geometry));
 // Journal and shared story discovery belong to the same saved update.
 let learned=false;for(const p of visitors)if(discoverFloo(null,p,IRI_TWILIGHT_HEARTH_ID))learned=true;
 if(state.iriDream?.discovered||!visitors.length){if(learned)g.persist?.();return false;}
 state.iriDream={version:1,discovered:true};
 g.persist?.();return true;
}
export function iriDreamActors(g,geometry=iriDreamGeometry(g)){
 if(!geometry||!iriDreamDiscovered(g)&&!g.trainTest.activeTwilightReality)return [];
 const spec=ordinarySpec();if(!spec)return [];
 return [geometry.primary,geometry.alternate].map((point,index)=>({
  ...point,id:index?IRI_DOUBLE:IRI_PRIMARY,name:index?'Iri Sedge · other Iri':spec.name,
  title:index?'The other village witch':spec.title,kind:'player',sprite:spec.id,hp:1,maxHp:1,
  appearance:spec.appearance,equipment:{},brinebellCostume:spec.key,brinebellSpec:spec,
  animationAction:'idle',walking:false,moving:false,step:0,faceX:index?-1:1,faceY:-.05,
  iriDreamResident:true,
 }));
}
export function nearIriDreamSpeaker(g,p,{allowUI=false}={}){
 if(!p||p.hp<=0||p.room||p.trainRide||p.vehicleId||p.brinebellBoat||p.broomMount||p.ui&&!allowUI)return null;
 const geometry=iriDreamGeometry(g);if(!geometry||!inIriHouse(g,p,geometry))return null;
 if(!iriDreamDiscovered(g)&&!expeditionReality(g,p))return null;
 const actors=iriDreamActors(g,geometry);
 return actors.filter(a=>dist(a,p)<(allowUI?96:57)).sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
}
export const iriDreamPrompt=(g,p)=>{const a=nearIriDreamSpeaker(g,p);return a?'TALK TO '+(a.id===IRI_DOUBLE?'THE OTHER IRI':'IRI SEDGE'):'';};
export function interactIriDream(g,p){
 const actor=nearIriDreamSpeaker(g,p);if(!actor)return false;
 if(expeditionReality(g,p)&&!iriDreamDiscovered(g)&&g.trainTest.brinebell)tickIriDream(g,g.trainTest.brinebell);
 p.ui={shop:'npc-dialogue',ownerDevice:p.device,npcId:actor.id,iriDream:{id:actor.id,twilight:expeditionReality(g,p),node:'root'},index:0};
 Object.assign(p,{consumeInput:true,interactUsed:true,charge:0,moving:false,menuRepeat:0});g.onSound?.('ui',p);return true;
}
export function validIriDreamDialogue(g,p){
 const u=p?.ui,geometry=iriDreamGeometry(g);
 return !!(u?.iriDream&&u.ownerDevice===p.device&&u.iriDream.twilight===expeditionReality(g,p)&&p.hp>0&&inIriHouse(g,p,geometry)&&
  iriDreamActors(g,geometry).some(a=>a.id===u.iriDream.id&&dist(a,p)<=96));
}
export const heldDreamember=p=>!!p&&!submergedEquipment(p)&&[p?.equipment?.hand1,p?.equipment?.hand2].includes(DREAMEMBER_LANTERN);
const existingDream=p=>Object.values(p.equipment||{}).includes(DREAMEMBER_LANTERN)||(p.inventory||[]).some(s=>s?.type===DREAMEMBER_LANTERN);
export function convertibleLantern(p){
 if(!p||existingDream(p))return null;
 const slot=['hand1','hand2'].find(s=>p.equipment?.[s]==='lantern');if(slot)return {slot};
 const index=(p.inventory||[]).findIndex(s=>s?.type==='lantern'&&(s.qty??1)===1);return index>=0?{index}:null;
}
export function replaceLanternFlame(p){
 const target=convertibleLantern(p);if(!target)return false;
 // Relight one existing item only. Socket/roll/identity, quantity, slot,
 // capacity, ownership and all unrelated gear remain exactly as they were.
 if(target.slot)p.equipment[target.slot]=DREAMEMBER_LANTERN;
 else p.inventory[target.index].type=DREAMEMBER_LANTERN;
 return true;
}
const close={label:'Leave them by the dream candle.',action:'close'};
const back={label:'Ask another question.',action:'dream:root'};
export function iriDreamDialogueView(g,p){
 const u=p.ui?.iriDream,npc=iriDreamActors(g).find(a=>a.id===u?.id);
 if(!npc||!validIriDreamDialogue(g,p))return {npc:npc||{name:'Iri Sedge'},text:'Their voices fade as you leave the candlelight.',choices:[close]};
 const other=u.id===IRI_DOUBLE;let text,choices=[];
 switch(u.node){
  case 'story':
   text=other?'I remember falling asleep with lavender under my pillow. I woke in darkness, and I could only make meaningless sounds. When she drew me beside her green candle, the words began to return. The more we talked within its light, the more I remembered who I was.':
    'Last night I dreamed I lit a green candle beside my bed. When I woke, it was actually burning. There was another me crouched nearby, mumbling sounds I could not make sense of. I kept her in the candlelight and talked until she remembered her own name.';
   choices=[{label:'Are your memories the same?',action:'dream:memories'},{label:'What if she leaves the circle?',action:'dream:leaving'},back];break;
  case 'memories':
   text=other?'I remember the same house, the same villagers, the same lavender… almost. In my memories the old mortar cracked during a winter storm, but hers is still whole. We are not copies. We are two lives that took nearly the same path.':
    'We remember the same childhood and the same people, with little differences. I remember repairing my mortar in spring; she remembers it breaking in winter. I do not think she is an illusion. She deserves a life of her own.';
   choices=[back,{label:'Why stay beside the candle?',action:'dream:leaving'}];break;
  case 'leaving':
   text=other?'Beyond the green light I lose the thread of my thoughts. Then my hands grow dim and I feel myself drifting away. I cannot risk leaving the circle. She has promised to stay with me. Here I can be myself.':
    'The moment she steps out of our light, her thoughts grow muddled. Then her shape becomes faint, as though the Void is trying to carry her away. I am staying beside her now. The village errands can wait; it is more important to keep her here.';
   choices=[back,{label:'Tell me about the green flame.',action:'dream:flame'}];break;
  case 'flame':
   text='I call this green flame Dreamember. It remembers the colours of our world. If you bring me your own trail lantern, I can replace its flame. Carry it lit in the Void and the ordinary world will show through within its light. It is only a light, not armour; the creatures and dangers remain.';
   choices=convertibleLantern(p)&&!other?[{label:'Relight my existing lantern.',action:'dream:relight'},back]:[back];
   if(existingDream(p))text+=' Your Dreamember Lantern already carries that flame.';
   else if(!convertibleLantern(p))text+=' Bring a trail lantern in your hand or backpack.';
   else if(other)text+=' Ask the Iri beside me to relight yours.';
   break;
  case 'hearth':
   text='The Floo hearth is still beside the lavender. A pinch of Floo Powder will carry you; choose Brinebell · Sedge & Salve to come home. I must stay beside her candle, but you are always welcome.';choices=[back];break;
  case 'relit':
   text='There. The same lantern, with a green Dreamember flame. Hold it in either hand to see the ordinary colours of Wildbound through the Void. The rim of its light will shimmer as the two realities meet.';choices=[back];break;
  default:
   text=other?'Thank you for coming close to the light. I can think clearly here. Outside it, I become the strange, wandering thing you hear in the Twilight.':
    'Please come in. I know what you must be thinking. Yes, that is me too. The candle has made a little place where we can both be ourselves. I cannot leave her now.';
   choices=[{label:'How did this happen?',action:'dream:story'},{label:'What happens outside the light?',action:'dream:leaving'},{label:'Tell me about the green flame.',action:'dream:flame'},{label:'Can I still use the Floo hearth?',action:'dream:hearth'}];
 }
 if(p.ui.notice)text=p.ui.notice;
 return {npc,text,choices:[...choices,close]};
}
export function iriDreamDialogueAction(g,p,action){
 const ui=p.ui;if(!ui?.iriDream)return false;
 if(!validIriDreamDialogue(g,p)){p.ui=null;p.consumeInput=true;return true;}
 const {choices}=iriDreamDialogueView(g,p);
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(['next','down','prev','up'].includes(action)){ui.index=(ui.index+(['next','down'].includes(action)?1:-1)+choices.length)%choices.length;return true;}
 if(!choices.some(c=>c.action===action))return true;
 const node=action.slice(6);
 if(node==='relight'){
  if(ui.iriDream.id===IRI_PRIMARY&&replaceLanternFlame(p)){ui.iriDream.node='relit';g.uiRevision=(g.uiRevision||0)+1;g.onSound?.('loot',p);g.persist?.();}
  else ui.notice='You need to bring your own trail lantern.';
 }else{delete ui.notice;ui.iriDream.node=node;}
 ui.index=0;return true;
}
// The light masks are render-only. No damage protection, NPC clarity effect
// outside Sedge & Salve, movement change or actor simulation is attached.
export function dreamRealmSources(g,party=g.players||[]){
 const result=[];for(const p of party)if(p.hp>0&&expeditionReality(g,p)&&heldDreamember(p)&&Number.isFinite(p.x+p.y)){
  result.push(dreamemberLanternSource(p));
 }
 const geom=iriDreamGeometry(g);
 if(geom&&g.trainTest.activeTwilightReality){
  if(iriDreamVisible(g,party,geom))result.push({kind:'candle',...geom.candle,radius:geom.radius,clip:{x:geom.floor.x-8,y:geom.floor.y-35,w:geom.floor.w+16,h:geom.floor.h+43}});
  else{
   // Same normalized facade window rule as drawHarborBuilding; small local
   // warm windows visible outside, not a broad second house-sized light pool.
   const floor=geom.floor,door=(geom.house.x-floor.x)/1.6;
   for(let k=20;k<floor.w/1.6-12;k+=47)if(Math.abs(k-door)>31){
    result.push({kind:'window',x:floor.x+k*1.6,y:floor.y+floor.h-20*1.6,radius:18});
   }
  }
 }
 return result.slice(0,12);
}
export function iriDreamCandleLights(g,party){
 const geom=iriDreamGeometry(g);if(!iriDreamVisible(g,party,geom))return [];
 return [{...geom.candle,height:25,radius:geom.radius,intensity:1,color:'#ffdf91',owner:'iri-dream-candle'}];
}
export function dreamClearAt(sources,x,y,inner=.84){
 return (sources||[]).some(s=>s.kind!=='window'&&(!s.clip||within(s.clip,x,y))&&Math.hypot(x-s.x,y-s.y)<=s.radius*inner);
}
