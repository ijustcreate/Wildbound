import {dreamClearAt,dreamRealmSources,heldDreamember} from './iri-dream.mjs';
import {expeditionReality,expeditionRoom} from './expedition-player-layers.mjs';
import {TWILIGHT_MUMBLE} from './pixel-chat.mjs';
import {resolveDreamNpcIdentity,refreshDreamNpcIdentity} from './twilight-dream-dialogue-data.mjs';

// Only the recognition ledger is durable; a live pool of light is a
// transient encounter. Reloading or crossing a realm cannot preserve lucidity.
const live=new WeakMap();
export const DREAM_AWAKENING_FIRST_BEAT=.46,DREAM_AWAKENING_SECONDS=1.48;
const scene=(g,p)=>expeditionRoom(g,p)||null;
const lit=(g,p,npc)=>!!npc&&p.hp>0&&expeditionReality(g,p)&&heldDreamember(p)&&
  Number.isFinite(npc.x+npc.y)&&dreamClearAt(dreamRealmSources(g,[p]).filter(s=>s.kind==='lantern'&&s.owner===p.id),npc.x,npc.y,1);
const closeChoice={label:'Step away',action:'close'};
const ledger=(p,key)=>Number(p.npcQuests?.twilightLucidity?.[key]||0);
const mapFor=p=>{let map=live.get(p);if(!map){map=new Map();live.set(p,map);}return map;};
const bump=p=>{if(p.ui?.shop==='npc-dialogue')p.ui.revision=(p.ui.revision||0)+1;};
const phase=e=>e.age<DREAM_AWAKENING_FIRST_BEAT?0:e.age<DREAM_AWAKENING_SECONDS?1:2;
const portrait=(speaker,id)=>({
 name:id.name||speaker?.name,sprite:id.sprite||id.npc?.sprite||speaker?.sprite||'player',
 appearance:id.appearance||id.npc?.appearance||speaker?.appearance,equipment:id.equipment||id.npc?.equipment||speaker?.equipment,
 id:id.actorId??id.npc?.id??id.id??id.key,npcId:id.npcId||id.npc?.npcId,portraitKind:id.portraitKind,portraitNpcId:id.id,
});

function noticeRecognition(g,p,e){
 if(e.recognized)return;
 e.recognized=true;
 const saved=((p.npcQuests??={}).twilightLucidity??={});
 saved[e.identity.key]=Math.min(9999,ledger(p,e.identity.key)+1);
 g.persist?.();
}

export function beginDreamNpcConversation(g,p,speaker,ordinaryView){
 const ui=p.ui;
 if(!ui||ui.twilightLucidityAttempted)return null;
 ui.twilightLucidityAttempted=true;
 if(!expeditionReality(g,p)||ui.iriDream)return null;
 const identity=resolveDreamNpcIdentity(g,p,speaker,ordinaryView);
 // The same genuine NPC portrait is used in both its muted and lucid
 // presentation. Store only lightweight portrait metadata, never live actors.
 if(identity&&ui.twilightMumble)Object.assign(ui.twilightMumble,portrait(speaker,identity));
 if(!identity?.key||!identity.first||!identity.returned||!lit(g,p,identity))return null;
 const map=mapFor(p);
 let e=map.get(identity.key);
 if(e&&(e.room!==scene(g,p)||!lit(g,p,identity))){map.delete(identity.key);e=null;}
 if(!e){
  e={identity,room:scene(g,p),age:0,recognized:false,returning:ledger(p,identity.key)>0};
  map.set(identity.key,e);
 }else e.identity=identity;
 ui.twilightLucidityKey=identity.key;
 ui.twilightLucidityMode=phase(e)===2?'ongoing':e.returning?'returned':'first';
 if(ui.twilightMumble&&!ui.npcId)ui.npcId=identity.key;
 bump(p);
 return e;
}

export function tickTwilightLucidity(g,p,dt){
 const map=live.get(p);if(!map?.size)return;
 for(const [key,e]of map){
  const oldPhase=phase(e),active=p.ui?.twilightLucidityKey===key;
  // Even while the dialogue is closed, a moving resident may leave the
  // lantern's radius. The locator refreshes its actual live world position.
  const identity=expeditionReality(g,p)&&e.room===scene(g,p)&&heldDreamember(p)?refreshDreamNpcIdentity(g,p,e.identity):null;
  if(!identity||!lit(g,p,identity)){
   map.delete(key);if(active)bump(p);continue;
  }
  e.identity={...e.identity,...identity};
  e.age=Math.min(DREAM_AWAKENING_SECONDS,e.age+Math.max(0,Math.min(.1,dt||0)));
  if(phase(e)===2)noticeRecognition(g,p,e);
  if(active&&oldPhase!==phase(e))bump(p);
 }
 if(!map.size)live.delete(p);
}

export function dreamNpcConversationView(g,p,speaker,ordinaryView){
 const ui=p.ui;if(!ui)return null;
 if(!ui.twilightLucidityAttempted)beginDreamNpcConversation(g,p,speaker,ordinaryView);
 const e=live.get(p)?.get(ui.twilightLucidityKey);
 if(!e||e.room!==scene(g,p)||!lit(g,p,e.identity)){
  // A still-open panel cannot preserve old coherent speech after the light
  // goes out. The next actual interaction can establish a new encounter.
  if(e){live.get(p)?.delete(ui.twilightLucidityKey);bump(p);}
  return null;
 }
 const id=e.identity,npc={...speaker,...id.npc,...portrait(speaker,id)};
 const stage=phase(e),ongoing=ui.twilightLucidityMode==='ongoing';
 const text=stage===0?TWILIGHT_MUMBLE:stage===1?(id.waking||npc.name+' falls quiet, lifting their eyes toward the green flame.'):
  ongoing?(id.ongoing||(e.returning?id.returned:id.first)):e.returning?id.returned:id.first;
 return {npc,title:stage===2?'Dreamember recognition':'A voice comes into focus',text,
  choices:[closeChoice],twilightLucid:true,twilightAwakening:stage<2,twilightAwakeningStage:stage};
}
