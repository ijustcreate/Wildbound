import {ITEMS} from './items.mjs';
import {REEDWATCH_OUTFITS} from './reedwatch-gear.mjs';
import {REEDWATCH_CAST,REEDWATCH_WARDS} from './reedwatch-layout.mjs';

export const dressed=p=>Object.entries(REEDWATCH_OUTFITS.ventress).every(([slot,id])=>p.equipment?.[slot]===id);
const carriesBlade=item=>item&&(ITEMS[item.type]?.energyBlade||item.contents?.some(carriesBlade));
export function canEnterTemple(p){
 return Boolean(ITEMS[p.equipment?.hand1]?.energyBlade||ITEMS[p.equipment?.hand2]?.energyBlade||
  p.inventory?.some(carriesBlade)||(p.npcQuests?.reedwatch?.opened&&dressed(p)));
}
export const altarDoor={x:13646,y:2349};
export const progress=p=>((p.npcQuests??={}).reedwatch??={});
export const reedwatchOwner=p=>p.profileId!=null?'profile:'+p.profileId:'player:'+p.id;
export function joinReedwatchRun(g,p){
 const owners=g.trainTest?.reedwatch?.runOwners;
 // Legacy checkpoints retain their flags. Newly created worlds also reset
 // a returning character who joins after the initial party has departed.
 if(!owners||owners.includes(reedwatchOwner(p)))return;
 if(p.npcQuests)delete p.npcQuests.reedwatch;
 owners.push(reedwatchOwner(p));
}
const [west,mill,east]=REEDWATCH_WARDS;
const task=(at,label)=>({...at,label});
export const lessons=[
 ['chest','talia','The unlit path','My watch ends at dawn. Others walk home in the dark. Trim the west wick, then the mill wick.',
  [task(west,'Trim the west wick'),task(mill,'Trim the mill wick')],
  'You lit a path you had already walked. That is what it means to keep watch.'],
 ['feet','archer','Soft feet','The heron knows which boards creak. Stand still at the mill lamp for three breaths and listen.',
  [task(mill,'Listen at the mill lamp')],
  'I heard the heron land beside you. A hunter knows when to be still.'],
 ['pants','lakesis','A name in the reeds','They call her the drowned keeper. Her name was Veya. Tie my ribbon where she fell, south of Daka.',
  [task({x:13570,y:2541},'Tie Veya’s ribbon')],
  'A title tells us what she did for us. Her name reminds us she had a life of her own.'],
 ['hand1','merrin','The borrowed flame','Draw a spark from the shrine lamp. Carry it to the west lamp, then return what remains to the shrine.',
  [task(east,'Borrow a spark'),task(west,'Share the spark'),task(east,'Return the flame')],
  'Both lamps burn. Remember that when someone tells you power must be taken.'],
 ['hand2','daka','The empty hand','Lay down both blades. With empty hands, gather ash at the mill and scatter it at the shrine lamp.',
  [task(mill,'Gather ash'),task(east,'Scatter the ash')],
  'You had to let go before you could carry anything. Leave room in your grip for a sister’s hand.'],
].map(([slot,id,title,line,steps,ending])=>({item:REEDWATCH_OUTFITS.ventress[slot],mentor:REEDWATCH_CAST.find(a=>a.id===id),title,line,steps,ending}));
export const nextLesson=p=>lessons.find(l=>!p.npcQuests?.reedwatch?.gear?.[l.item]);
export function lessonStep(p){
 const state=p.npcQuests?.reedwatch,l=nextLesson(p);
 return l&&state?.lesson===l.item?l.steps[state.step]:null;
}
export function stepMessage(p){
 const l=nextLesson(p);
 return lessonStep(p)?.label||'Return to '+l.mentor.name;
}
export function performStep(p,time){
 const s=progress(p),l=nextLesson(p);
 if(l.mentor.id==='daka'&&(p.equipment?.hand1||p.equipment?.hand2))return 'Unequip both hands first.';
 if(l.mentor.id==='archer'){
  if(s.listenAt==null){s.listenAt=time;return 'Hold still for three seconds, then listen again.';}
  if(time-s.listenAt<3)return 'Wait for the heron…';
  delete s.listenAt;
 }
 s.step++;
 return stepMessage(p);
}
