import {excaliburAway} from './excalibur.mjs';
import {give,take} from './items.mjs';
import {ARTHUR_CROWN,EXCALIBUR} from './museum-relic-items.mjs';
import {
 REDWOOD_ELDER,REDWOOD_LAKE,REDWOOD_OWL,REDWOOD_RELIC,REDWOOD_RESIDENT,REDWOOD_SHARDS,
} from './redwood-layout.mjs';
import {redwoodTier} from './redwood-traversal.mjs';
import {openTwilightMumble} from './twilight-npc.mjs';
import {inTwilightReality} from './twilight-reality.mjs';

const bit=shard=>1<<(shard.id-1);
const speech=new WeakMap();
const crystal='redwood_star_crystal',blank='redwood_mystic_staff',staff='redwood_starfall_staff';
const record=p=>p.npcQuests?.redwoodCanopy;
const phase=p=>record(p)?.phase||'unmet';
const members=[REDWOOD_ELDER,REDWOOD_OWL,REDWOOD_RESIDENT];
const count=p=>REDWOOD_SHARDS.filter(shard=>redwoodShardFound(p,shard)).length;

export const redwoodShardFound=(p,shard)=>!!((record(p)?.shards||0)&bit(shard));
export const redwoodRelicVisible=p=>phase(p)==='seek-frame';

function tell(g,p,person,text,persist=false,sound=null){
 const train=g.trainTest;
 const speaker=person==='Lady of the Lake'?REDWOOD_LAKE:members.find(member=>member.name===person);
 speech.set(p,{train,person,text,speaker,x:p.x,y:p.y,started:train.time,until:train.time+7});
 if(sound)g.onSound?.(sound,p);
 if(persist){g.uiRevision=(g.uiRevision||0)+1;g.persist?.();}
 return true;
}

export function redwoodSpeech(g,p){
 const entry=speech.get(p);
 if(entry?.train===g.trainTest&&entry.until>g.trainTest.time&&Math.hypot(p.x-entry.x,p.y-entry.y)<170)return entry;
 return null;
}

export function redwoodLadyVisible(g,p){
 return g.trainTest?.design.wildLands&&!g.trainTest.design.activeRoom&&p?.hp>0&&
  p.equipment?.head===ARTHUR_CROWN&&!redwoodTier(g.trainTest,p)&&!p.trainRide&&!p.pirateRide&&
  Math.hypot(p.x-REDWOOD_LAKE.x,p.y-REDWOOD_LAKE.y)<154;
}

export function redwoodLakePrompt(g,p){
 return redwoodLadyVisible(g,p)&&!p.swimming&&Math.hypot(p.x-REDWOOD_LAKE.x,p.y-REDWOOD_LAKE.y)<52?
  'TALK TO THE LADY OF THE LAKE':'';
}

export function interactRedwoodLake(g,p){
 if(!redwoodLakePrompt(g,p))return false;
 const name='Lady of the Lake';
 if(openTwilightMumble(g,p,{name}))return true;
 if(excaliburAway(g))return tell(g,p,name,'Excalibur is already abroad. Its light shines brightest at full strength.');
 if(p.npcQuests?.redwoodLady?.claimed)return tell(g,p,name,'Carry the sword with care. Its light follows a heart at full strength.');
 if(!give(p.inventory,EXCALIBUR))return tell(g,p,name,'Make room in your backpack. The sword has waited this long, and it can wait a little longer.');
 (p.npcQuests??={}).redwoodLady={claimed:true};
 return tell(g,p,name,'The lake remembers that crown. Take Excalibur. When your strength is whole, its edge will send a light ahead of you.',true,'loot');
}

function nearby(g,p){
 const train=g.trainTest,tier=redwoodTier(train,p);
 if(!tier||p.hp<=0||p.jumpHeight>14||p.redwoodFall||p.swimming)return null;
 const candidates=members.filter(member=>member.tier===tier);
 if(phase(p)==='seek-shards'){
  for(const shard of REDWOOD_SHARDS)if(shard.tier===tier&&!redwoodShardFound(p,shard))candidates.push(shard);
 }
 if(redwoodRelicVisible(p)&&REDWOOD_RELIC.tier===tier)candidates.push(REDWOOD_RELIC);
 let closest=null,reach=34;
 for(const target of candidates){
  const distance=Math.hypot(p.x-target.x,p.y-target.y);
  if(distance<reach){reach=distance;closest=target;}
 }
 return closest;
}

export function redwoodQuestPrompt(g,p){
 const target=nearby(g,p);
 if(!target)return '';
 if(target===REDWOOD_RELIC)return 'OPEN THE MYSTIC’S CACHE';
 if(typeof target.id==='number')return 'GATHER FALLEN STAR SHARD';
 const name=target.name.toUpperCase();
 if(inTwilightReality(g,p))return 'Listen to '+target.name;
 if(target===REDWOOD_ELDER&&phase(p)==='seek-shards'&&count(p)===REDWOOD_SHARDS.length)return 'BRING THE SHARDS TO '+name;
 if(target===REDWOOD_ELDER&&phase(p)==='bring-frame')return 'COMPLETE THE STARFALL STAFF';
 return 'TALK TO '+name;
}

export function interactRedwoodQuest(g,p){
 const target=nearby(g,p);
 if(!target)return false;
 if(typeof target.id!=='number'&&target!==REDWOOD_RELIC&&openTwilightMumble(g,p,target))return true;
 if(target===REDWOOD_OWL)return tell(g,p,target.name,'I saw one star catch where the upper needles grow sparse. Follow the hollow above Bracken’s cottage.');
 if(target===REDWOOD_RESIDENT)return tell(g,p,target.name,'Bracken keeps the stories. I keep the ropes. Mind the light planks near the bend, and let the little red squirrel show you the way.');
 const state=((p.npcQuests??={}).redwoodCanopy??={phase:'unmet',shards:0});
 if(typeof target.id==='number'){
  state.shards|=bit(target);
  const total=count(p);
  return tell(g,p,'Fallen star',total+'/6 shards gathered'+(total===6?' · Return to Elder Bracken.':'.'),true,'loot');
 }
 if(target===REDWOOD_RELIC){
  if(!give(p.inventory,blank,1))return tell(g,p,'Mystic’s cache','Make room in your backpack for the ancient staff.');
  state.phase='bring-frame';
  return tell(g,p,'Mystic’s cache','The ancient staff is warm in your hands. Bring it back to Elder Bracken.',true,'loot');
 }
 if(state.phase==='unmet'){
  state.phase='seek-shards';
  return tell(g,p,target.name,'Last night, six pieces of a star drifted down among our branches. Could you see where they landed?',true);
 }
 if(state.phase==='seek-shards'){
  if(count(p)<REDWOOD_SHARDS.length)return tell(g,p,target.name,'You have found '+count(p)+' of the six. Look for their shimmer on the side branches and near the crown.');
  if(!give(p.inventory,crystal,1))return tell(g,p,target.name,'Make room in your backpack for the crystal, and I’ll set the pieces together.');
  state.phase='seek-frame';
  return tell(g,p,target.name,'The pieces make a crystal, but some of its light is missing. Our ancient mystics left a staff in the upper crown. Bring it here and I can fit the crystal to it.',true,'loot');
 }
 if(state.phase==='seek-frame')return tell(g,p,target.name,'Climb through the hollow behind the cottage. The mystics left their staff in a little box on the high outlook.');
 if(state.phase==='bring-frame'){
  const next=structuredClone(p.inventory);
  if(!take(next,crystal)||!take(next,blank))return tell(g,p,target.name,'Bring both the incomplete star crystal and the ancient staff in your backpack.');
  if(!give(next,staff,1))return tell(g,p,target.name,'Make room for the new staff in your backpack.');
  p.inventory=next;
  state.phase='complete';
  return tell(g,p,target.name,'The moon has found its light. Tap to call a star from the sky, or hold and aim to rain stars where you choose.',true,'loot');
 }
 return tell(g,p,target.name,'When you call down the stars, listen first. They sound a little like our bridges just before the wind.');
}
