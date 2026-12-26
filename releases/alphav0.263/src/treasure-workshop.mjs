import {wildHomestead} from './wild-homestead-layout.mjs';
import {ITEMS,give,take,count,forgeRoll,traitNames,rollText,refreshVitals,rollStat,gearStat} from './items.mjs';
import {caches} from './regional-caches.mjs';
import {salvageYield} from './salvage.mjs';
import {lootStageForParty,rollProgressionGear} from './loot-progression.mjs';

const owner=p=>p.profileId!=null?'profile:'+p.profileId:'player:'+p.id;
const relics=['stormcaller_blade','living_longbow','wanderer_steps','gravekeeper_light'];
export const openedRegions=t=>Object.keys(caches).filter(id=>t.wildExploration?.opened.has(id));
export const offerFor=(t,p)=>t.homeChest?.offers?.find(o=>o.owner===owner(p));
const owns=(p,type)=>Object.values(p.equipment||{}).includes(type)||
 [p.inventory,...(p.chests||[])].some(list=>list?.some(i=>i?.type===type));
export function awardHomeChest(g,party){
 const t=g.trainTest,prior=t.homeChest;
 const chest=t.homeChest={victoryChest:true,victoryRewards:prior?.victoryRewards||[],offers:prior?.offers||[]};
 const history=t.treasureHistory??={wins:0,misses:{},restored:[]};
 history.wins++;
 const marks=Math.min(5,t.homesteadBoard?.treasureMarks||0);
 for(const p of party){
  const id=owner(p),stage=lootStageForParty([p]),misses=history.misses[id]||0;
  const veteran=stage==='legendary'||stage==='unique';
  const chance=veteran ? Math.min(.5,(stage==='legendary' ? .20 : .05)+marks*.02+misses*.03) : 0;
  const legendary=chance>0&&g.random()<chance;
  if(veteran)history.misses[id]=legendary?0:misses+1;
  const tier=veteran||(stage==='rare'&&g.random()<.25+marks*.04) ? 'unique' : 'rare';
  const choices=[],exclude=[];
  if(legendary){
   const missing=relics.filter(type=>!owns(p,type)),pool=missing.length?missing:relics;
   choices.push({type:pool[Math.floor(g.random()*pool.length)],qty:1});
  }
  const random=()=>g.random();
  while(choices.length<3){
   const type=rollProgressionGear(random,{party:[p],minRarity:tier,exclude,avoidSlots:choices.map(i=>ITEMS[i.type].slot)});
   if(!type)break;
   exclude.push(type);
   if(owns(p,type)&&exclude.length<=6)continue;
   choices.push({type,qty:1,...forgeRoll(type,random,'Wildbound victory')});
  }
  chest.offers.push({owner:id,choices,marks,coins:3+marks});
 }
 // A single shared crafting bonus, regardless of party size.
 chest.bonus=(prior?.bonus||0)+1;
}

export function garageBench(h){
 const door=h?.doors?.find(d=>d.kind==='garage');
 const floor=h?.floors?.find(f=>f.garageBay)||door&&h.floors.find(f=>f.x<=door.x+door.w/2&&f.x+f.w>=door.x+door.w/2&&Math.abs(f.y+f.h-door.y)<40);
 return floor&&{x:floor.x+39,y:floor.y+100};
}
export function nearBench(g,p){
 const b=garageBench(wildHomestead(g.trainTest.design));
 return b&&Math.hypot(p.x-b.x,p.y-b.y)<43;
}
export function openWorkshop(g,p,prizes=false){
 const t=g.trainTest;
 if(prizes&&!offerFor(t,p)&&t.homeChest?.victoryRewards?.some(Boolean)){
  g.openInventory(p,'home-victory');return;
 }
 g.openInventory(p);
 Object.assign(p.ui,{shop:'treasure',panel:'treasure',index:0,mode:prizes?'prizes':'workshop',cursor:0,slot:null,gearKey:null,confirm:null,rootIndex:0,gearIndex:0});
 if(prizes)t.homeChest.victoryChestOpened=true;
}
const dormant=type=>({summit_crown:'gravekeeper_light',smuggler_coat:'wanderer_steps'})[type];
const compassReady=(t,p)=>openedRegions(t).length>=6&&t.treasureHistory?.wins&&
 !t.treasureHistory.restored?.includes(owner(p))&&!owns(p,'wildbound_compass');
function describe(item){
 const def=ITEMS[item.type],base=def.damage?def.damage+' damage':def.armor?def.armor+' armor':'';
 return [base,rollText(item)||def.description].filter(Boolean).join(' · ');
}
// The bench only works on individual inventory gear, never equipped or
// reserved/dev items. Lock state and the actual backpack slot are rechecked
// before any mutation, so a stale UI cannot salvage another item.
export const workshopGearKey=item=>item?JSON.stringify(item):null;
export function workshopGearEligible(item,mode){
 const d=ITEMS[item?.type];
 if(!d||!(d.slot||d.mount)||d.devOnly||d.gmOnly||d.rarity==='mythical'||item.qty!==1||d.stack>1||item.starterStock||d.mountReservation||d.npcOnly)return false;
 return mode==='improve'?!!d.slot:mode==='salvage'?salvageYield(item.type,item).length>0:true;
}
const locked=(p,item)=>p.field?.favorites?.includes(item?.type)?'Unlock this item in Field Kit first.':'';
const cost=(type,qty)=>[{type,qty}];
const fmt=items=>items.map(i=>i.qty+' '+ITEMS[i.type].name).join(' + ');
const costsMissing=(p,items)=>items.filter(i=>count(p,i.type)<i.qty).map(i=>'Need '+i.qty+' '+ITEMS[i.type].name+' (have '+count(p,i.type)+')').join(' · ');
const capacity=(p,remove,consume,produce)=>{
 const bag=structuredClone(p.inventory);if(remove!=null)bag[remove]=null;
 if(!consume.every(i=>take(bag,i.type,i.qty)))return false;
 return produce.every(i=>give(bag,i.type,i.qty));
};
const gearRank=item=>Math.min(3,item?.roll?.rank||0);
export function workshopGearStats(item){
 if(!item)return null;const d=ITEMS[item.type];if(!d)return null;
 const rank=gearRank(item),key=d.damage?'damageBonus':'armor';
 const current=(d.damage?Number(d.damage)||0:0)+gearStat(item.type,item.sockets,key)+rollStat(item.type,item.roll,key);
 return {label:d.mount?'Mount':d.damage?'Damage':'Armor',current:d.mount?null:current,next:d.mount||rank>=3?null:current+1,rank,affixes:rollText(item),rarity:d.rarity||'common'};
}
export function workshopSalvageOutput(item){
 const output=[...salvageYield(item.type,item),...(item.sockets||[]).map(type=>({type,qty:1}))],group=new Map();
 for(const i of output)group.set(i.type,(group.get(i.type)||0)+i.qty);
 return [...group].map(([type,qty])=>({type,qty}));
}
const selectedGear=p=>{const u=p.ui,item=p.inventory[u.slot];return workshopGearKey(item)===u.gearKey?item:null;};
export const workshopSelectedGear=p=>selectedGear(p);
const choose=(p,mode)=>p.inventory.flatMap((item,slot)=>workshopGearEligible(item,mode)?[{item,slot,label:ITEMS[item.type].name,action:'gear',reason:locked(p,item),stat:workshopGearStats(item)}]:[]);
const details=(p,u,item)=>{
 if(!item||!workshopGearEligible(item,u.mode==='improve-detail'?'improve':'salvage'))return [{label:'Return to gear',action:'back',detail:'The selected item is no longer available.'}];
 const d=ITEMS[item.type],rank=gearRank(item),blocked=locked(p,item),rows=[];
 const add=(row)=>rows.push({...row,reason:blocked||row.reason||costsMissing(p,row.cost||[])});
 if(u.mode==='salvage-detail'){
  const output=workshopSalvageOutput(item);add({label:'Salvage '+d.name,detail:'Destroy this item and recover its materials.',action:'salvage',output,
   reason:capacity(p,u.slot,[],output)?'':'Make room for recovered materials.'});
 }else{
  if(rank<3)add({label:'Temper +'+(rank+1),action:'temper',cost:cost('relic_dust',(rank+1)*3),detail:'+1 '+(d.damage?'damage':'armor'),stat:workshopGearStats(item)});
  else rows.push({label:'Fully tempered +3',action:'noop',reason:'Maximum temper rank reached.',stat:workshopGearStats(item)});
  for(const trait of item.roll?.affixes||[])add({label:'Reroll '+trait,action:'reroll',trait,cost:cost('magic_essence',1),
   detail:'Replace '+(rollText({type:item.type,roll:{type:item.type,rank:0,affixes:[trait]}})||trait)+' with a random unused bonus.'});
  if(rank===3&&dormant(item.type))add({label:'Awaken '+ITEMS[dormant(item.type)].name,action:'awaken',cost:cost('legendary_essence',1),item:{type:dormant(item.type)},
   detail:'Permanently replace this item with the legendary.',reason:item.sockets?.length?'Remove trinkets first.':''});
 }
 return rows;
};
export function workshopRows(g,p){
 const t=g.trainTest,u=p.ui,rows=[];
 if(u.mode==='prizes'){
  for(const item of offerFor(t,p)?.choices||[])rows.push({item,label:ITEMS[item.type].name,detail:describe(item),action:'claim'});
  if(t.homeChest?.bonus)rows.push({item:{type:'magic_essence'},label:'Shared bonus · magic essence',detail:'One per victory for the whole party',action:'bonus'});
  return rows;
 }
 if(u.mode==='collection'){
  const opened=openedRegions(t);
  if(compassReady(t,p))rows.push({item:{type:'wildbound_compass'},label:'Restore the Wildbound Compass',detail:'One per explorer in this world',action:'compass'});
  for(const [id,[tier,place,type]] of Object.entries(caches)){
   rows.push({item:{type},label:(opened.includes(id)?'✓ ':'? ')+place,detail:tier+' · '+ITEMS[type].name,action:'collection-entry'});
  }
  return rows;
 }
 if(u.mode==='craft'){
  const consume=cost('relic_dust',2),produce=cost('arrow',6);
  return [{item:{type:'arrow'},label:'Craft 6 arrows',action:'arrows',cost:consume,output:produce,detail:'Make ammunition for your bow.',reason:costsMissing(p,consume)||(capacity(p,null,consume,produce)?'':'Make room for arrows.')}];
 }
 if(u.mode==='improve'||u.mode==='salvage'){
  return choose(p,u.mode);
 }
 if(u.mode==='improve-detail'||u.mode==='salvage-detail'){
  const item=selectedGear(p),actions=details(p,u,item);
  if(!u.confirm)return actions;
  const row=actions.find(r=>r.action===u.confirm.kind);
  return [{label:'Cancel',action:'cancel',detail:'Keep this item.'},
   {label:u.confirm.kind==='salvage'?'Confirm salvage':'Confirm awakening',action:'confirm',detail:u.confirm.kind==='salvage'?'Destroy the selected item':'Replace the selected item',cost:row?.cost,output:row?.output,reason:row?.reason||(!row?'The selected item changed. Cancel and choose again.':'')}];
 }
 return [
  {item:{type:'arrow'},label:'Craft',detail:'Make ammunition from materials',action:'open-craft'},
  {item:{type:'iron_sword'},label:'Improve',detail:'Temper, reroll or awaken gear',action:'open-improve'},
  {item:{type:'relic_dust'},label:'Salvage',detail:'Break down gear to reclaim materials',action:'open-salvage'},
  {item:{type:'wildbound_compass'},label:'Regional collection · '+openedRegions(t).length+'/'+Object.keys(caches).length,detail:'Compass: 6 discoveries + 1 victory',action:'collection',progression:true}
 ];
}

export function workshopAction(g,p,action){
 const u=p.ui,t=g.trainTest,rows=workshopRows(g,p);
 const set=(mode,index=0)=>Object.assign(u,{mode,index,confirm:null,notice:''});
 const back=()=>{
  if(u.confirm){u.confirm=null;u.index=0;u.notice='';return;}
  if(['improve-detail','salvage-detail'].includes(u.mode)){const mode=u.mode.split('-')[0];set(mode,u.gearIndex||0);u.slot=null;u.gearKey=null;}
  else if(u.mode!=='workshop'&&u.mode!=='prizes')set('workshop',u.rootIndex||0);
  else p.ui=null;
 };
 if(action==='close'){back();return;}
 if(!rows.length)return;
 if(u.index>=rows.length||u.index<0)u.index=0;
 if(action.startsWith('select:')||['prev','next','up','down'].includes(action)){
  const n=action.startsWith('select:')?Number(action.slice(7)):u.index+(['prev','up'].includes(action)?-1:1);
  if(Number.isInteger(n)){u.index=(n+rows.length)%rows.length;u.notice='';}return;
 }
 if(action!=='use'||p.hp<=0||p.fate==='ghost')return;
 const row=rows[u.index];if(!row)return;
 const {item,slot,action:kind}=row;
 u.notice='';
 const fail=msg=>{u.notice=msg;};
 if(row.reason)return fail(row.reason);
 if(kind==='back'){back();return;}
 if(kind==='cancel'){u.confirm=null;u.index=0;return;}
 if(kind==='collection-entry')return;
 if(kind.startsWith('open-')||kind==='collection'){
  u.rootIndex=u.index;set(kind==='collection'?'collection':kind.slice(5));return;
 }
 if(kind==='gear'){
  const selected=p.inventory[slot];if(!workshopGearEligible(selected,u.mode))return fail('Choose eligible gear from your backpack.');
  u.gearIndex=u.index;u.slot=slot;u.gearKey=workshopGearKey(selected);set(u.mode+'-detail');return;
 }
 const bag=structuredClone(p.inventory);
 if(kind==='claim'||kind==='bonus'||kind==='compass'){
  if(!give(bag,item.type,1,undefined,item))return fail('Make space in your backpack first.');
  if(kind==='claim'){
   const offer=offerFor(t,p);p.coins=(p.coins||0)+offer.coins;
   t.homeChest.offers.splice(t.homeChest.offers.indexOf(offer),1);
   u.notice='Claimed '+ITEMS[item.type].name+' and '+offer.coins+' gold.';
  }else if(kind==='bonus'){t.homeChest.bonus--;u.notice='Shared essence collected.';}
  else{(t.treasureHistory.restored??=[]).push(owner(p));u.notice='Compass restored. Equip it to find treasure.';}
  u.index=0;
 }else if(kind==='arrows'){
  if(!take(bag,'relic_dust',2))return fail('Need 2 relic dust.');
  if(!give(bag,'arrow',6))return fail('Make room for arrows.');
  u.notice='Crafted 6 arrows.';
 }else{
  const selected=selectedGear(p),gear=bag[u.slot],d=ITEMS[gear?.type];
  if(!selected||!workshopGearEligible(selected,u.mode==='improve-detail'?'improve':'salvage'))return fail('The selected gear changed. Go back and select it again.');
  if(locked(p,gear))return fail(locked(p,gear));
  const roll=gear.roll??={type:gear.type,rank:0,affixes:[]};
  if(kind==='salvage'||kind==='awaken'){
   // Default selection is Cancel. Confirmation binds to the exact current
   // slot and item fingerprint, not merely its type or the next button press.
   u.confirm={kind,slot:u.slot,key:u.gearKey};u.index=0;return;
  }
  if(kind==='confirm'){
   const confirm=u.confirm;
   if(!confirm||confirm.slot!==u.slot||confirm.key!==u.gearKey)return fail('The selected gear changed. Cancel and select it again.');
   if(confirm.kind==='salvage'){
    const output=workshopSalvageOutput(gear);bag[u.slot]=null;
    if(!output.every(i=>give(bag,i.type,i.qty)))return fail('Make room for recovered materials.');
    set('salvage');u.notice='Recovered '+fmt(output)+'.';
   }else if(confirm.kind==='awaken'){
    if(gear.sockets?.length)return fail('Remove trinkets first.');
    if(gearRank(gear)!==3||!dormant(gear.type)||!take(bag,'legendary_essence',1))return fail('Requires +3 temper and 1 legendary essence.');
    bag[u.slot]={type:dormant(gear.type),qty:1};set('improve');u.notice='Ancient treasure awakened.';
   }else return;
   u.gearKey=null;u.slot=null;
  }else if(kind==='temper'){
   if(gearRank(gear)>=3||!take(bag,'relic_dust',(gearRank(gear)+1)*3))return fail('Cannot temper: insufficient materials or maximum rank.');
   roll.rank=gearRank(gear)+1;u.notice='Tempered to +'+roll.rank;u.index=0;u.gearKey=workshopGearKey(gear);
  }else if(kind==='reroll'){
   if(!take(bag,'magic_essence',1))return fail('Need 1 magic essence.');
   const i=roll.affixes.indexOf(row.trait),pool=traitNames.filter(n=>!roll.affixes.includes(n));
   if(i<0||!pool.length)return fail('This bonus cannot be rerolled.');
   roll.affixes[i]=pool[Math.floor(g.random()*pool.length)];u.notice='Replaced '+row.trait+'.';u.gearKey=workshopGearKey(gear);
  }else return;
 }
 p.inventory=bag;refreshVitals(p);g.uiRevision=(g.uiRevision||0)+1;
 g.onSound?.('magic',p);g.persist?.();
}
