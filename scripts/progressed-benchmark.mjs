import {ITEMS,BACKPACK_SLOTS,refreshVitals} from '../src/items.mjs';

// Synthetic data only: never reads, copies or writes the player's profile.
export function equipProgressedBenchmark(player){
 Object.assign(player.equipment,{head:'greyhaven_starwatch_hat',chest:'album_merlin',
  pants:'hogwarts_trousers',feet:'ranger_boots',gloves:'gloves',hand1:'iron_sword',hand2:'iron_shield'});
 for(const type of Object.values(player.equipment).filter(Boolean))if(!ITEMS[type])throw Error('Unknown benchmark gear '+type);
 const types=Object.keys(ITEMS).filter(type=>ITEMS[type].stack>1&&!ITEMS[type].bag&&!type.startsWith('caught_'));
 const stack=i=>({type:types[i%types.length],qty:ITEMS[types[i%types.length]].stack});
 player.inventory=Array.from({length:BACKPACK_SLOTS},(_,i)=>stack(i));
 player.chests=Array.from({length:3},(_,j)=>Array.from({length:24},(_,i)=>stack(32+j*24+i)));
 Object.assign(player,{level:50,xp:25000,coins:100000});
 player.npcQuests=Object.fromEntries(Array.from({length:24},(_,i)=>['benchmark-history-'+i,
  {version:1,completed:Array.from({length:50},(_,j)=>'completed-'+j),active:null,encounters:75,lastRewardEncounter:74}]));
 Object.assign(player.field,{favorites:types.slice(0,24),loadouts:Array.from({length:8},(_,i)=>({name:'Benchmark '+i,equipment:{...player.equipment}})),
  totals:{kills:2500,damage:500000,healing:25000},overflow:Array.from({length:24},(_,i)=>stack(i+104))});
 refreshVitals(player);player.hp=player.maxHp;
 return {equipment:{...player.equipment},inventory:player.inventory.length,chests:player.chests.map(c=>c.length),
  completedHistory:Object.values(player.npcQuests).reduce((n,q)=>n+q.completed.length,0),level:player.level};
}
