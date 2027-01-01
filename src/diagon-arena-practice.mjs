// Borrowed ring equipment is a transient combat presentation, never a real
// inventory item. Gear is applied only within a synchronous arena simulation
// tick and always restored before save/profile callbacks, inventories or travel.
import {ITEMS} from './items.mjs';
import {inDiagonArena,ARENA_RACK} from './diagon-arena-layout.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
export const ARENA_PRACTICE_KITS=Object.freeze([
 {id:'sword',label:'Starter sword',hand1:'starter_sword',hand2:null},
 {id:'dagger',label:'Starter dagger',hand1:'starter_dagger',hand2:null},
 {id:'bow',label:'Starter bow',hand1:'starter_bow',hand2:'occupied',detail:'Uses your own arrows.'},
 {id:'wand',label:'Starter wand',hand1:'starter_wand',hand2:null},
 {id:'staff',label:'Ashen staff',hand1:'staff',hand2:null},
 {id:'boomerang',label:'Starter boomerang',hand1:'starter_boomerang',hand2:null},
 {id:'shield',label:'Sword and starter shield',hand1:'starter_sword',hand2:'starter_shield'},
 {id:'fists',label:'Unarmed practice',hand1:null,hand2:null}
].map(Object.freeze));
const loans=new WeakMap(),applied=new WeakMap();
export function arenaPracticeLoan(p){return loans.get(p)||null;}
const nearRack=p=>Math.hypot(p.x-ARENA_RACK.x,p.y-(ARENA_RACK.y+24))<=34;
export const arenaPracticeRackNear=(g,p)=>inDiagonArena(g)&&p.hp>0&&!p.room&&nearRack(p);
function trimHands(values){const v={...(values||{})};delete v.hand1;delete v.hand2;return v;}
function kitGear(p,k){return {equipment:{...p.equipment,hand1:k.hand1,hand2:k.hand2},equipmentRolls:trimHands(p.equipmentRolls),equipmentSockets:trimHands(p.equipmentSockets)};}
function restore(p){const o=applied.get(p);if(!o)return;for(const key of ['equipment','equipmentRolls','equipmentSockets']){if(o[key].exists)p[key]=o[key].value;else delete p[key];}applied.delete(p);}
function resetCombat(p){clearSwordPolish(p);p.attack=0;p.charge=0;p.bowAiming=false;for(const key of ['queuedAttack','swordStrike','swordFacing','swordDash','attackClip'])delete p[key];}
export function returnArenaPractice(g,p,notice=false){restore(p);if(!loans.delete(p))return false;resetCombat(p);if(notice)g.message?.('Practice gear returned. Your own loadout is restored.');return true;}
export function arenaPracticePose(p){const k=loans.get(p);return k&&!applied.has(p)?{...p,...kitGear(p,k)}:p;}
export function arenaPracticeSnapshotPlayer(p){const o=applied.get(p);if(!o)return p;const q={...p};for(const key of ['equipment','equipmentRolls','equipmentSockets']){if(o[key].exists)q[key]=o[key].value;else delete q[key];}return q;}
export function withArenaPractice(g,fn){
 const actors=g.players.filter(p=>p.hp>0&&!p.ui&&loans.has(p));
 if(!actors.length)return fn();
 const persist=g.persist,had=Object.hasOwn(g,'persist');let dirty=false,finished=false;
 // JS runs the entire simulation synchronously. The only profile/save callback
 // can therefore be deferred until every original real gear reference is back.
 if(persist)g.persist=()=>{dirty=true;};
 try{
  for(const p of actors){const k=loans.get(p);if(!k)continue;const original={};
   for(const key of ['equipment','equipmentRolls','equipmentSockets'])original[key]={exists:Object.hasOwn(p,key),value:p[key]};
   applied.set(p,original);Object.assign(p,kitGear(p,k));}
  const result=fn();finished=true;return result;
 }finally{
  for(const p of actors)restore(p);
  if(persist){if(had)g.persist=persist;else delete g.persist;if(dirty&&finished)persist.call(g);}
 }
}
export function arenaRackView(g,p){
 const leave={label:'Close rack',action:'close'};
 if(!arenaPracticeRackNear(g,p)||p.ui?.ownerDevice!==p.device)return {title:'Practice weapon chest',text:'Step up to the rack first.',choices:[leave]};
 const active=loans.get(p);
 return {title:'Practice weapon chest',text:p.ui.notice||(active?'Borrowed: '+active.label+'.':'Choose a practice loadout. It is never added to your backpack.'),choices:[
  ...ARENA_PRACTICE_KITS.filter(k=>(!k.hand1||ITEMS[k.hand1])&&(!k.hand2||k.hand2==='occupied'||ITEMS[k.hand2])).map(k=>({label:(active===k?'Borrowed · ':'Borrow · ')+k.label,detail:k.detail||'Arena use only. Your own equipment is kept safe.',action:'loan:'+k.id,disabled:active===k})),
  {label:'Return loan · use my own gear',action:'return',disabled:!active},leave
 ]};
}
export function arenaRackAction(g,p,action){
 const ui=p.ui,{choices}=arenaRackView(g,p);
 if(['next','prev','up','down'].includes(action)){ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(!choices.some(c=>c.action===action&&!c.disabled))return true;
 if(action==='return'){returnArenaPractice(g,p,true);p.ui=null;p.consumeInput=true;return true;}
 const k=ARENA_PRACTICE_KITS.find(k=>'loan:'+k.id===action);if(!k)return true;
 returnArenaPractice(g,p);loans.set(p,k);resetCombat(p);p.ui=null;p.consumeInput=true;g.message?.(k.label+' borrowed. Return at the rack, or open your backpack to use your gear.');g.onSound?.('ui',p);return true;
}
