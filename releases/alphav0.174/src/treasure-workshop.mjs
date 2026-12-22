import {wildHomestead} from './wild-homestead-layout.mjs';
import {ITEMS,give,take,count,forgeRoll,traitNames,rollText,refreshVitals} from './items.mjs';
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
 Object.assign(p.ui,{shop:'treasure',panel:'treasure',index:0,mode:prizes?'prizes':'workshop',cursor:0});
 if(prizes)t.homeChest.victoryChestOpened=true;
}
const dormant=type=>({summit_crown:'gravekeeper_light',smuggler_coat:'wanderer_steps'})[type];
const compassReady=(t,p)=>openedRegions(t).length>=6&&t.treasureHistory?.wins&&
 !t.treasureHistory.restored.includes(owner(p))&&!owns(p,'wildbound_compass');
function describe(item){
 const def=ITEMS[item.type],base=def.damage?def.damage+' damage':def.armor?def.armor+' armor':'';
 return [base,rollText(item)||def.description].filter(Boolean).join(' · ');
}
export function workshopRows(g,p){
 const t=g.trainTest,u=p.ui,rows=[];
 if(u.mode==='prizes'){
  for(const item of offerFor(t,p)?.choices||[])rows.push({item,label:ITEMS[item.type].name,detail:describe(item),action:'claim'});
  if(t.homeChest?.bonus)rows.push({item:{type:'magic_essence'},label:'Shared bonus · magic essence',detail:'One per victory for the whole party',action:'bonus'});
  return rows;
 }
 if(u.mode==='collection'){
  const opened=openedRegions(t);
  for(const [id,[tier,place,type]] of Object.entries(caches)){
   rows.push({item:{type},label:(opened.includes(id)?'✓ ':'◇ ')+place,detail:tier+' · '+ITEMS[type].name,action:'back'});
  }
  return rows;
 }
 if(u.mode==='craft'){
  const item=p.inventory[u.slot],roll=item?.roll;
  if(!item)return [];
  const equipment=ITEMS[item.type]?.slot;
  const rank=roll?.rank||0;
  if(equipment&&rank<3)rows.push({label:'Temper +'+(rank+1),detail:(rank+1)*3+' relic dust · +1 '+(ITEMS[item.type].damage?'damage':'armor'),action:'temper'});
  if(equipment)for(const trait of roll?.affixes||[])rows.push({label:'Reroll '+trait,detail:'1 magic essence · replace only this bonus',action:'reroll',trait});
  const yields=salvageYield(item.type,item);
  if(yields.length)rows.push({label:'Salvage',detail:yields.map(i=>i.qty+' '+ITEMS[i.type].name).join(' + '),action:'salvage'});
  if(rank===3&&dormant(item.type))rows.push({label:'Awaken '+ITEMS[dormant(item.type)].name,detail:'Replace this item · 1 legendary essence',action:'awaken'});
  rows.push({label:'Back to gear',action:'back'});
  return rows;
 }
 rows.push({label:'Regional collection · '+openedRegions(t).length+'/'+Object.keys(caches).length,detail:'Restore the Compass with six discoveries and one victory',action:'collection'});
 if(compassReady(t,p))rows.push({item:{type:'wildbound_compass'},label:'Restore the Wildbound Compass',detail:'One per explorer in this world',action:'compass'});
 rows.push({label:'Craft 6 arrows',detail:'2 relic dust',action:'arrows'});
 for(const [slot,item] of p.inventory.entries()){
  const d=ITEMS[item?.type];
  if(!(d?.slot||d?.mount)||d.devOnly||d.gmOnly||d.rarity==='mythical'||item.qty!==1||d.stack>1||item.starterStock||d.mountReservation||d.npcOnly)continue;
  rows.push({item,slot,label:d.name,detail:d.mount?'Salvage only':describe(item),action:'craft'});
 }
 return rows;
}
export function workshopAction(g,p,action){
 const u=p.ui,t=g.trainTest,rows=workshopRows(g,p);
 const back=()=>{Object.assign(u,{mode:'workshop',index:u.cursor||0,confirm:null});};
 if(action==='close'){
  if(u.confirm)u.confirm=null;
  else if(['craft','collection'].includes(u.mode))back();
  else p.ui=null;
  return;
 }
 if(!rows.length)return;
 if(u.index>=rows.length)u.index=0;
 if(action.startsWith('select:')||['prev','next','up','down'].includes(action)){
  const n=action.startsWith('select:')?Number(action.slice(7)):u.index+(['prev','up'].includes(action)?-1:1);
  u.index=(n+rows.length)%rows.length;u.confirm=null;u.notice='';return;
 }
 if(action!=='use'||p.hp<=0||p.fate==='ghost')return;
 const row=rows[u.index];if(!row)return;
 const {item,slot,action:kind}=row;
 u.notice='';
 if(kind==='back'){back();return;}
 if(['craft','collection'].includes(kind)){
  Object.assign(u,{mode:kind,cursor:u.index,slot,index:0});return;
 }
 const fail=msg=>{u.notice=msg;};
 const bag=structuredClone(p.inventory);
 if(kind==='claim'||kind==='bonus'||kind==='compass'){
  if(!give(bag,item.type,1,undefined,item))return fail('Make space in your backpack first.');
  if(kind==='claim'){
   const offer=offerFor(t,p);
   p.coins=(p.coins||0)+offer.coins;
   t.homeChest.offers.splice(t.homeChest.offers.indexOf(offer),1);
   u.notice='Claimed '+ITEMS[item.type].name+' and '+offer.coins+' gold.';
  }else if(kind==='bonus'){t.homeChest.bonus--;u.notice='Shared essence collected.';}
  else{t.treasureHistory.restored.push(owner(p));u.notice='Compass restored. Equip it to find treasure.';}
  u.index=0;
 }else if(kind==='arrows'){
  if(!take(bag,'relic_dust',2))return fail('Need 2 relic dust.');
  if(!give(bag,'arrow',6))return fail('Make room for arrows.');
  u.notice='Crafted 6 arrows.';
 }else{
  const gear=bag[u.slot],d=ITEMS[gear?.type];
  if(!(d?.slot||kind==='salvage'&&d?.mount)||gear.qty!==1)return fail('Select gear or a broom.');
  if(p.field?.favorites?.includes(gear.type))return fail('Unlock this item in Field Kit first.');
  const roll=gear.roll??={type:gear.type,rank:0,affixes:[]};
  if(kind==='salvage'){
   if(u.confirm!==kind+gear.type){u.confirm=kind+gear.type;return fail('Destroy '+d.name+'? Confirm again or go back.');}
   bag[u.slot]=null;
   const output=[...salvageYield(gear.type,gear),...(gear.sockets||[]).map(type=>({type,qty:1}))];
   if(!output.every(i=>give(bag,i.type,i.qty)))return fail('Make room for recovered materials.');
   back();u.index=0;u.notice='Materials and trinkets recovered.';
  }else if(kind==='awaken'){
   if(gear.sockets?.length)return fail('Remove trinkets first.');
   if(u.confirm!==kind+gear.type){u.confirm=kind+gear.type;return fail('Replace '+d.name+' with the legendary? Confirm again.');}
   if(!take(bag,'legendary_essence',1))return fail('Need 1 legendary essence.');
   bag[u.slot]={type:dormant(gear.type),qty:1};
   back();u.notice='Ancient treasure awakened.';
  }else if(kind==='temper'){
   if(!take(bag,'relic_dust',(roll.rank+1)*3))return fail('Not enough relic dust.');
   roll.rank++;u.notice='Tempered to +'+roll.rank;u.index=0;
  }else if(kind==='reroll'){
   if(!take(bag,'magic_essence',1))return fail('Need 1 magic essence.');
   const pool=traitNames.filter(n=>!roll.affixes.includes(n));
   roll.affixes[roll.affixes.indexOf(row.trait)]=pool[Math.floor(g.random()*pool.length)];
   u.notice='Replaced '+row.trait+'.';
  }
 }
 p.inventory=bag;refreshVitals(p);g.uiRevision=(g.uiRevision||0)+1;
 g.onSound?.('magic',p);g.persist?.();
}
