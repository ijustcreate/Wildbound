// The key belongs to the character, not the transient yard or the race.
const record=p=>p?.npcQuests?.greyhavenStables;
const best=r=>Number.isFinite(r?.bestRace)&&r.bestRace>0?r.bestRace:Infinity;
export const hasStableAccess=p=>record(p)?.stableUnlocked===true||best(record(p))<Infinity;

// Older checkpoints must not erase a key already earned by this same hero.
// A winning record from an older release also proves the key was earned.
export function mergeStableAccess(target,source){
 const current=record(target),saved=record(source);
 if(!hasStableAccess(target)&&!hasStableAccess(source))return false;
 const next={...current,stableUnlocked:true,dayStep:Math.max(3,current?.dayStep||0,saved?.dayStep||0)};
 const time=Math.min(best(current),best(saved));
 if(time<Infinity)next.bestRace=time;
 if(JSON.stringify(current)===JSON.stringify(next))return false;
 (target.npcQuests??={}).greyhavenStables=next;
 return true;
}
